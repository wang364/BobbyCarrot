// Canvas 2D renderer. Artwork is drawn procedurally and optionally replaced by
// the bundled textures, so the game ships without third-party assets.

const engine = require('./engine.js');
const assets = require('./assets.js');
const TILE = engine.TILE;

const COLORS = {
  bgTop: '#1a3325',
  bgBottom: '#0b1710',
  grassA: '#4f9b56',
  grassB: '#55a55c',
  grassEdge: '#3d8248',
  tuft: 'rgba(35, 96, 48, 0.55)',
  hedgeDark: '#14361f',
  hedge: '#245c37',
  hedgeLight: '#3b8a52',
  ice: '#c8e8f8',
  iceDeep: '#a6d4ee',
  iceShine: '#f3fbff',
  spikeBase: 'rgba(16, 24, 18, 0.45)',
  spike: '#d3dce3',
  spikeDark: '#8fa0ab',
  wood: '#8a5a2b',
  woodDark: '#5d3a17',
  woodLight: '#aa7439',
  hole: '#1d1610',
  carrotBody: '#f29423',
  carrotDark: '#cf7013',
  carrotLight: '#ffbd63',
  leaf: '#49b558',
  leafDark: '#2e8a3d',
  // Light cream HUD that matches the outdoor artwork; all text and icons use
  // dark brown ink so they stay legible on the pale bar.
  hudTopCol: '#fffaf0',
  hudBottomCol: '#f4e8d0',
  hudBorder: 'rgba(126, 96, 48, 0.24)',
  hudText: '#4a3a24',
  hudDim: '#8a7654',
  hudIcon: '#5a4526',
  hudGold: '#b0640a',
  hudBtn: 'rgba(255, 255, 255, 0.55)',
  hudBtnBorder: 'rgba(126, 96, 48, 0.26)',
  hintBg: 'rgba(255, 249, 236, 0.88)',
  hintBorder: 'rgba(126, 96, 48, 0.22)',
  hintText: '#54432a',
  hintGold: '#8a5a05',
  text: '#f4f7f5',
  textDim: '#9fb3a6',
  white: '#fbfbf8',
  pink: '#f6aebd',
  ink: '#23262b',
  enemyBody: '#9a6bf0',
  enemyLight: '#b58cff',
  enemyDark: '#6f42cf',
  gold: '#ffd34e',
  outline: 'rgba(12, 30, 18, 0.35)',
  stone: '#6c7f8f',
  stoneDark: '#485866',
  stoneLight: '#93a6b4',
  gate: '#3fd0c9',
  belt: '#3b4652',
  beltDark: '#232b34',
  beltLight: '#8fa3b4',
  bump: '#7a4f2a',
  bumpDark: '#4d2f14',
  bumpLight: '#a86f3d',
  switchOn: '#e0554d',
  switchOff: '#7d8b7f',
  switchBase: '#2f3a33',
  holeRim: '#0a110c',
  stonePlate: '#7d8c9b',
  stonePlateDark: '#4f5d6b',
  stonePlateLight: '#a9b8c4',
  stoneGroove: '#2f3944',
  buttonBase: '#3a464f',
  buttonLive: '#4fd0b0',
  buttonDead: '#6d7a84',
  keyRed: '#e0554d',
  keyYellow: '#ffd34e',
  keySilver: '#cfdae3',
  keyDark: '#2b3238',
  dpadBg: 'rgba(10, 22, 15, 0.55)',
  dpadOn: 'rgba(255, 211, 78, 0.30)'
};

const STEP_MS_DEATH = 850;
// Player motion tuning. Only the bunny sprite moves; the board, camera and HUD
// never shift, so long walks cannot produce screen-level sway.
const PLAYER_EASE_MS = 60; // position interpolation time constant (ms)
const WALK_LIFT = 0; // tile-height fraction added while walking (0 = no hop)
const WALK_SQUASH = 0; // sprite scale delta while walking (0 = no squash)
const IDLE_LIFT = 0.004; // tile-height fraction of the idle breathing
const IDLE_SQUASH = 0.008; // sprite scale delta of the idle breathing
const view = {
  state: null,
  lastTime: 0,
  player: { x: 0, y: 0, dir: 2, walking: false },
  enemies: [],
  particles: [],
  flash: 0
};

let bgGrad = null;
let bgGradKey = '';
let hudGrad = null;
let hudShadow = null;
let hudGradKey = '';

// Offscreen caches. The background is identical every frame and the board
// artwork only changes when the puzzle state changes, so both are rendered
// once into offscreen canvases and blitted. Animated pieces (conveyors, doors,
// keys, carrots, entities) are still drawn every frame on top of the cache.
let bgCache = null;
let bgCacheCtx = null;
let bgCacheKey = '';
let bgCacheW = 0;
let bgCacheH = 0;

let boardCache = null;
let boardCacheCtx = null;
let boardCacheSig = -1;
let boardCacheW = 0;
let boardCacheH = 0;

function newCanvas() {
  try {
    if (typeof wx !== 'undefined' && wx.createCanvas) return wx.createCanvas();
  } catch (e) {
    // No offscreen support; callers fall back to direct drawing.
  }
  return null;
}

// Drop every cached bitmap key so the next frame rebuilds at the new size.
function invalidateCaches() {
  bgGrad = null;
  bgGradKey = '';
  hudGrad = null;
  hudShadow = null;
  hudGradKey = '';
  bgCacheKey = '';
  bgCacheW = 0;
  bgCacheH = 0;
  boardCacheSig = -1;
  boardCacheW = 0;
  boardCacheH = 0;
}

function dprOf(layout) {
  return layout && layout.dpr > 0 ? layout.dpr : 1;
}

function prepareCanvas(canvas, w, h, dpr) {
  canvas.width = Math.max(1, Math.ceil(w * dpr));
  canvas.height = Math.max(1, Math.ceil(h * dpr));
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return c;
}

function hashInt(h, value) {
  let v = value | 0;
  for (let k = 0; k < 4; k++) {
    h ^= v & 255;
    h = Math.imul(h, 16777619) >>> 0;
    v >>= 8;
  }
  return h;
}

function hashArray(h, arr) {
  for (let i = 0; i < arr.length; i++) {
    h ^= arr[i];
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

// Cheap fingerprint of everything the static board layer depends on. A 16x16
// board hashes in well under a millisecond, far cheaper than repainting it.
function boardSignature(state, layout) {
  let h = 2166136261;
  h = hashInt(h, layout.tile);
  h = hashInt(h, layout.boardX);
  h = hashInt(h, layout.boardY);
  h = hashInt(h, state.cols);
  h = hashInt(h, state.rows);
  h = hashInt(h, state.keysHeld);
  h = hashArray(h, state.tiles);
  h = hashArray(h, state.dirs);
  h = hashArray(h, state.bumpUp);
  h = hashArray(h, state.rotState);
  h = hashArray(h, state.btnOn);
  // Refresh once textures finish loading, otherwise the procedural fallback
  // would stay cached forever.
  h = hashInt(h, assets.img('grass') ? 1 : 0);
  h = hashInt(h, assets.img('hedge') ? 2 : 0);
  h = hashInt(h, assets.img('slab') ? 4 : 0);
  h = hashInt(h, assets.img('spike') ? 8 : 0);
  return h >>> 0;
}

function hash01(x, y) {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function approach(cur, target, dt, ms) {
  const k = 1 - Math.exp(-dt / ms);
  return cur + (target - cur) * k;
}

function reset(state) {
  view.state = state;
  view.lastTime = 0;
  view.player.x = state.player.x;
  view.player.y = state.player.y;
  view.player.dir = state.player.dir;
  view.player.walking = false;
  view.enemies = state.enemies.map(function (e) {
    return { x: e.x, y: e.y };
  });
  view.particles.length = 0;
  view.flash = 1;
}

function spawnBurst(tx, ty) {
  for (let i = 0; i < 9; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.2 + Math.random() * 2.2;
    view.particles.push({
      x: tx + 0.5,
      y: ty + 0.5,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1.2,
      life: 420 + Math.random() * 220,
      max: 640,
      size: 1.6 + Math.random() * 2.2,
      color: Math.random() < 0.55 ? COLORS.carrotLight : COLORS.gold
    });
  }
}

function draw(ctx, state, layout, info) {
  const now = info.now;
  if (view.state !== state) reset(state);
  let dt = info.dt || 16;
  if (dt <= 0) dt = 16;

  if (view.lastTime === 0) {
    view.player.x = state.player.x;
    view.player.y = state.player.y;
  }
  view.lastTime = now;

  // Ease the sprite between tiles; no per-step hop is layered on top.
  const p = state.player;
  view.player.x = approach(view.player.x, p.x, dt, PLAYER_EASE_MS);
  view.player.y = approach(view.player.y, p.y, dt, PLAYER_EASE_MS);
  view.player.dir = p.dir;
  view.player.walking = p.walking;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    const v = view.enemies[i];
    if (!v) continue;
    view.enemies[i].x = approach(v.x, e.x, dt, 90);
    view.enemies[i].y = approach(v.y, e.y, dt, 90);
  }

  // Particles
  for (let i = view.particles.length - 1; i >= 0; i--) {
    const pt = view.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      view.particles.splice(i, 1);
      continue;
    }
    pt.x += (pt.vx * dt) / 1000;
    pt.y += (pt.vy * dt) / 1000;
    pt.vy += (6 * dt) / 1000;
  }
  if (view.flash > 0) view.flash = Math.max(0, view.flash - dt / 260);

  drawBackground(ctx, layout);
  drawBoard(ctx, state, layout, now);
  drawHud(ctx, state, layout, info);
  drawDpad(ctx, layout, info);
  drawHint(ctx, state, layout, info);
  if (info.tutorial && state.status === 'playing') drawTutorial(ctx, layout);
  drawOverlay(ctx, state, layout, info);

  if (view.flash > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, ' + view.flash * 0.09 + ')';
    ctx.fillRect(0, 0, layout.vw, layout.vh);
  }
}

// Blit the cached background when possible; repaint it only when the screen
// size, DPR, artwork or board layout changes.
function drawBackground(ctx, layout) {
  const dpr = dprOf(layout);
  const hasBg = !!assets.img('bg');
  const key = layout.vw + 'x' + layout.vh + 'x' + dpr + 'x' + (hasBg ? 'b' : 'n') +
    (hasBg ? '' : ':' + (layout.boardX || 0) + ',' + (layout.boardY || 0) + ',' +
      (layout.boardW || 0) + ',' + (layout.boardH || 0));
  if (!bgCache) {
    bgCache = newCanvas();
    if (bgCache) bgCacheCtx = bgCache.getContext('2d');
  }
  if (bgCache && bgCacheCtx) {
    if (key !== bgCacheKey || bgCacheW !== layout.vw || bgCacheH !== layout.vh) {
      bgCacheCtx = prepareCanvas(bgCache, layout.vw, layout.vh, dpr);
      paintBackground(bgCacheCtx, layout);
      bgCacheKey = key;
      bgCacheW = layout.vw;
      bgCacheH = layout.vh;
    }
    ctx.drawImage(bgCache, 0, 0, layout.vw, layout.vh);
    return;
  }
  paintBackground(ctx, layout);
}

function paintBackground(ctx, layout) {
  const bg = assets.img('bg');
  if (bg) {
    // Cover the screen at the correct aspect ratio (crop, never stretch).
    const vw = layout.vw;
    const vh = layout.vh;
    const sc = Math.max(vw / bg.width, vh / bg.height);
    const dw = bg.width * sc;
    const dh = bg.height * sc;
    ctx.drawImage(bg, (vw - dw) / 2, (vh - dh) / 2, dw, dh);
    // Gentle wash keeps the board and HUD readable over the artwork.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(0, 0, vw, vh);
    return;
  }
  const key = layout.vw + 'x' + layout.vh;
  if (!bgGrad || bgGradKey !== key) {
    bgGrad = ctx.createLinearGradient(0, 0, 0, layout.vh);
    bgGrad.addColorStop(0, COLORS.bgTop);
    bgGrad.addColorStop(1, COLORS.bgBottom);
    bgGradKey = key;
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, layout.vw, layout.vh);

  // Soft radial light behind the board. The level-select page passes a base
  // layout without board fields, so fall back to screen-centre values to avoid
  // a non-finite gradient radius.
  const hasBoard = typeof layout.boardX === 'number' && typeof layout.boardY === 'number' &&
    typeof layout.boardW === 'number' && typeof layout.boardH === 'number';
  const bw = hasBoard ? layout.boardW : layout.vw * 0.8;
  const bh = hasBoard ? layout.boardH : layout.vh * 0.5;
  const cx = (hasBoard ? layout.boardX : 0) + bw / 2;
  const cy = (hasBoard ? layout.boardY : 0) + bh / 2;
  const r = Math.max(bw, bh) * 0.75;
  const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
  g.addColorStop(0, 'rgba(120, 200, 140, 0.13)');
  g.addColorStop(1, 'rgba(120, 200, 140, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, layout.vw, layout.vh);
}

function drawBoard(ctx, state, layout, now) {
  const s = layout.tile;
  const x0 = layout.boardX;
  const y0 = layout.boardY;

  // Board shadow + frame
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  rr(ctx, x0 - 7, y0 - 5, layout.boardW + 14, layout.boardH + 16, 16);
  ctx.fill();

  drawStaticBoard(ctx, state, layout);

  // Animated pieces and entities sit on top of the cached board.
  ctx.save();
  rr(ctx, x0 - 4, y0 - 4, layout.boardW + 8, layout.boardH + 8, 12);
  ctx.clip();
  drawDynamicTiles(ctx, state, layout, now);
  drawEnemies(ctx, state, layout, now);
  drawBunnyAt(ctx, layout, view.player.x, view.player.y, s, now, state);
  drawParticles(ctx, layout);
  ctx.restore();

  // Board border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 2;
  rr(ctx, x0 - 3, y0 - 3, layout.boardW + 6, layout.boardH + 6, 11);
  ctx.stroke();
}

// Static board layer: repainted only when the puzzle state changes.
function drawStaticBoard(ctx, state, layout) {
  const x0 = layout.boardX;
  const y0 = layout.boardY;
  const w = layout.boardW + 8;
  const h = layout.boardH + 8;
  const sig = boardSignature(state, layout);

  if (!boardCache) {
    boardCache = newCanvas();
    if (boardCache) boardCacheCtx = boardCache.getContext('2d');
  }
  if (boardCache && boardCacheCtx) {
    if (sig !== boardCacheSig || boardCacheW !== w || boardCacheH !== h) {
      boardCacheCtx = prepareCanvas(boardCache, w, h, dprOf(layout));
      boardCacheCtx.save();
      rr(boardCacheCtx, 0, 0, w, h, 12);
      boardCacheCtx.clip();
      boardCacheCtx.translate(-(x0 - 4), -(y0 - 4));
      drawStaticTiles(boardCacheCtx, state, layout);
      boardCacheCtx.restore();
      boardCacheSig = sig;
      boardCacheW = w;
      boardCacheH = h;
    }
    ctx.drawImage(boardCache, x0 - 4, y0 - 4, w, h);
    return;
  }

  // Fallback for runtimes without offscreen canvases.
  ctx.save();
  rr(ctx, x0 - 4, y0 - 4, w, h, 12);
  ctx.clip();
  drawStaticTiles(ctx, state, layout);
  ctx.restore();
}

function drawStaticTiles(ctx, state, layout) {
  const s = layout.tile;
  const x0 = layout.boardX;
  const y0 = layout.boardY;
  let anyBumpUp = false;
  for (let i = 0; i < state.tiles.length; i++) {
    if (state.tiles[i] === TILE.BUMP && state.bumpUp[i]) {
      anyBumpUp = true;
      break;
    }
  }

  for (let ty = 0; ty < state.rows; ty++) {
    for (let tx = 0; tx < state.cols; tx++) {
      const i = ty * state.cols + tx;
      const px = x0 + tx * s;
      const py = y0 + ty * s;
      const tile = state.tiles[i];
      if (tile === TILE.WALL) {
        drawHedge(ctx, px, py, s, tx, ty);
        continue;
      }
      if (tile === TILE.HOLE) {
        drawHole(ctx, px, py, s);
        continue;
      }
      drawGrass(ctx, px, py, s, tx, ty);
      if (tile === TILE.ICE) drawIce(ctx, px, py, s, tx, ty);
      else if (tile === TILE.SPIKE) drawSpikes(ctx, px, py, s);
      else if (tile === TILE.TRAP) drawTrapSlab(ctx, px, py, s, tx, ty);
      else if (tile === TILE.PASSAGE) drawPassage(ctx, px, py, s, state.dirs[i]);
      else if (tile === TILE.BUMP) drawBump(ctx, px, py, s, state.bumpUp[i]);
      else if (tile === TILE.SWITCH) drawSwitch(ctx, px, py, s, !anyBumpUp);
      else if (tile === TILE.PLANK) drawPlank(ctx, px, py, s, tx, ty);
      else if (tile === TILE.CONV_BTN) drawConvButton(ctx, px, py, s, state.btnOn[i]);
      else if (tile === TILE.ROT_BTN) drawRotButton(ctx, px, py, s, state.btnOn[i]);
      else if (tile === TILE.ROT2) drawRotStone2(ctx, px, py, s, state.rotState[i]);
      else if (tile === TILE.ROT4) drawRotStone4(ctx, px, py, s, state.rotState[i]);
      else if (tile === TILE.LOCK) {
        drawLock(ctx, px, py, s, state.lockColor[i], (state.keysHeld & state.lockColor[i]) !== 0);
      }
      // EXIT / BELT / KEY keep only the grass base here; their animated art is
      // drawn on top every frame by drawDynamicTiles().
    }
  }
}

// Animated board pieces: doors pulse, conveyors scroll, pickups bob.
function drawDynamicTiles(ctx, state, layout, now) {
  const s = layout.tile;
  const x0 = layout.boardX;
  const y0 = layout.boardY;
  const exitOpen = state.collected >= state.carrotTotal;
  for (let ty = 0; ty < state.rows; ty++) {
    for (let tx = 0; tx < state.cols; tx++) {
      const i = ty * state.cols + tx;
      const px = x0 + tx * s;
      const py = y0 + ty * s;
      const tile = state.tiles[i];
      if (tile === TILE.EXIT) drawExit(ctx, px, py, s, now, exitOpen);
      else if (tile === TILE.BELT) drawBelt(ctx, px, py, s, engine.beltDir(state, i), now);
      // A collected key has no colour bit left; skip it defensively in case a
      // cached/older state still reports TILE.KEY.
      else if (tile === TILE.KEY && state.keys[i]) drawKey(ctx, px, py, s, state.keys[i], now);
      if (state.carrots[i]) drawCarrot(ctx, px + s / 2, py + s * 0.56, s, now, tx, ty);
    }
  }
}

function drawGrass(ctx, x, y, s, tx, ty) {
  const g = assets.img('grass');
  if (g) {
    ctx.drawImage(g, x, y, s, s);
    return;
  }
  ctx.fillStyle = (tx + ty) % 2 === 0 ? COLORS.grassA : COLORS.grassB;
  ctx.fillRect(x, y, s, s);

  const u = s / 16;
  const h1 = hash01(tx, ty);
  const h2 = hash01(tx + 13, ty + 7);
  ctx.fillStyle = COLORS.tuft;
  ctx.fillRect(x + u * (2 + h1 * 8), y + u * (3 + h1 * 7), Math.max(2, u * 2.4), Math.max(1, u));
  ctx.fillRect(x + u * (2 + h2 * 10), y + u * (10 + h2 * 3), Math.max(2, u * 2), Math.max(1, u));

  ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
  ctx.fillRect(x, y, s, Math.max(1, u * 0.5));
}

function drawHedge(ctx, x, y, s, tx, ty) {
  const hedgeImg = assets.img('hedge');
  if (hedgeImg) {
    // Mirror every other tile so a wall run reads as organic foliage instead
    // of an obviously repeated pattern.
    if (((tx + ty) & 1) === 0) {
      ctx.drawImage(hedgeImg, x, y, s, s);
    } else {
      ctx.save();
      ctx.translate(x + s, y);
      ctx.scale(-1, 1);
      ctx.drawImage(hedgeImg, 0, 0, s, s);
      ctx.restore();
    }
    return;
  }
  ctx.fillStyle = COLORS.hedgeDark;
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = COLORS.hedge;
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);

  ctx.fillStyle = COLORS.hedgeLight;
  ctx.fillRect(x + 1, y + 1, s - 2, Math.max(2, s * 0.15));

  const u = s / 16;
  const h = hash01(tx * 3, ty * 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.fillRect(x + u * (3 + h * 6), y + u * 7, Math.max(2, u * 2), Math.max(2, u * 2));
  ctx.fillRect(x + u * 9, y + u * (4 + h * 7), Math.max(2, u * 1.6), Math.max(2, u * 1.6));

  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.fillRect(x + 1, y + s - Math.max(2, u * 1.6), s - 2, Math.max(2, u * 1.6));
}

function drawIce(ctx, x, y, s, tx, ty) {
  ctx.fillStyle = COLORS.ice;
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = COLORS.iceDeep;
  ctx.fillRect(x, y + s - Math.max(2, s * 0.1), s, Math.max(2, s * 0.1));

  const off = hash01(tx + 31, ty + 17);
  ctx.strokeStyle = COLORS.iceShine;
  ctx.lineWidth = Math.max(1, s * 0.055);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + s * (0.12 + off * 0.1), y + s * 0.74);
  ctx.lineTo(x + s * (0.46 + off * 0.1), y + s * 0.28);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + s * (0.4 + off * 0.12), y + s * 0.84);
  ctx.lineTo(x + s * (0.74 + off * 0.12), y + s * 0.5);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = Math.max(1, s * 0.03);
  rr(ctx, x + 1, y + 1, s - 2, s - 2, Math.max(2, s * 0.12));
  ctx.stroke();
}

function drawSpikes(ctx, x, y, s) {
  const img = assets.img('spike');
  if (img) {
    ctx.drawImage(img, x, y, s, s);
    return;
  }
  ctx.fillStyle = COLORS.spikeBase;
  rr(ctx, x + s * 0.07, y + s * 0.07, s * 0.86, s * 0.86, Math.max(2, s * 0.14));
  ctx.fill();

  const baseY = y + s * 0.76;
  const topY = y + s * 0.2;
  for (let i = 0; i < 3; i++) {
    const bx = x + s * (0.26 + i * 0.24);
    ctx.beginPath();
    ctx.moveTo(bx - s * 0.1, baseY);
    ctx.lineTo(bx + s * 0.1, baseY);
    ctx.lineTo(bx, topY + (i === 1 ? -s * 0.04 : 0));
    ctx.closePath();
    ctx.fillStyle = COLORS.spike;
    ctx.fill();
    ctx.strokeStyle = COLORS.spikeDark;
    ctx.lineWidth = Math.max(1, s * 0.035);
    ctx.stroke();
  }

  ctx.fillStyle = '#55606b';
  ctx.fillRect(x + s * 0.14, y + s * 0.76, s * 0.72, Math.max(2, s * 0.1));
}

// Trap slab: harmless the first time, then it turns into spikes (the engine
// swaps the tile, so this art is only shown before it is armed).
function drawTrapSlab(ctx, x, y, s) {
  const img = assets.img('slab');
  if (img) {
    ctx.drawImage(img, x, y, s, s);
    return;
  }
  ctx.fillStyle = COLORS.stoneDark;
  rr(ctx, x + s * 0.06, y + s * 0.06, s * 0.88, s * 0.88, Math.max(2, s * 0.12));
  ctx.fill();
  ctx.fillStyle = COLORS.stone;
  rr(ctx, x + s * 0.11, y + s * 0.11, s * 0.78, s * 0.78, Math.max(2, s * 0.1));
  ctx.fill();

  const holes = [
    [0.32, 0.32],
    [0.68, 0.32],
    [0.32, 0.68],
    [0.68, 0.68]
  ];
  for (let i = 0; i < holes.length; i++) {
    const cx = x + s * holes[i][0];
    const cy = y + s * holes[i][1];
    ctx.fillStyle = COLORS.hole;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1.5, s * 0.08), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 26, 20, 0.45)';
    ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = Math.max(1, s * 0.03);
  rr(ctx, x + s * 0.11, y + s * 0.11, s * 0.78, s * 0.78, Math.max(2, s * 0.1));
  ctx.stroke();
}

// One-way gate. The side the bunny may enter from is carved as an open mouth;
// the opposite side is a solid raised wall, so the allowed direction is read
// from the silhouette. The floor arrow is only a secondary cue.
function drawPassage(ctx, x, y, s, dir) {
  drawStoneBase(ctx, x, y, s);

  ctx.save();
  ctx.translate(x + s * 0.5, y + s * 0.5);
  // Local -Y is the open mouth, local +Y is the solid back wall.
  ctx.rotate((dir || 0) * (Math.PI / 2));

  const mouthW = s * 0.54;
  ctx.fillStyle = COLORS.stoneGroove;
  ctx.fillRect(-mouthW * 0.5, -s * 0.5, mouthW, s * 0.46);

  const pathW = s * 0.34;
  ctx.fillStyle = COLORS.stonePlateDark;
  ctx.fillRect(-pathW * 0.5, -s * 0.5, pathW, s * 0.58);
  ctx.fillStyle = COLORS.stonePlate;
  ctx.fillRect(-pathW * 0.5 + 1, -s * 0.5, pathW - 2, s * 0.56);

  // Heavy wall opposite the mouth.
  ctx.fillStyle = COLORS.stonePlateDark;
  rr(ctx, -s * 0.46, s * 0.24, s * 0.92, s * 0.26, Math.max(2, s * 0.06));
  ctx.fill();
  ctx.fillStyle = COLORS.stonePlate;
  rr(ctx, -s * 0.41, s * 0.27, s * 0.82, s * 0.18, Math.max(1, s * 0.04));
  ctx.fill();
  ctx.fillStyle = COLORS.stonePlateLight;
  rr(ctx, -s * 0.38, s * 0.28, s * 0.76, Math.max(1, s * 0.05), Math.max(1, s * 0.03));
  ctx.fill();
  ctx.fillStyle = 'rgba(8, 14, 20, 0.36)';
  ctx.fillRect(-mouthW * 0.5, s * 0.22, mouthW, Math.max(1, s * 0.035));

  // Inward arrow on the walkable path.
  ctx.strokeStyle = COLORS.stoneGroove;
  ctx.fillStyle = COLORS.stoneGroove;
  ctx.lineWidth = Math.max(1, s * 0.06);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.34);
  ctx.lineTo(0, -s * 0.08);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, s * 0.02);
  ctx.lineTo(-s * 0.08, -s * 0.1);
  ctx.lineTo(s * 0.08, -s * 0.1);
  ctx.closePath();
  ctx.fill();

  // Thin gate-coloured threshold keeps the existing one-way identity.
  ctx.strokeStyle = COLORS.gate;
  ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(-mouthW * 0.42, -s * 0.44);
  ctx.lineTo(mouthW * 0.42, -s * 0.44);
  ctx.stroke();
  ctx.restore();
}

// Conveyor belt. Large chevrons scroll towards the exit edge, while a raised
// lip on the upstream edge shows that walking against the flow is blocked.
function drawBelt(ctx, x, y, s, dir, now) {
  ctx.fillStyle = COLORS.beltDark;
  rr(ctx, x + s * 0.02, y + s * 0.02, s * 0.96, s * 0.96, Math.max(2, s * 0.12));
  ctx.fill();
  ctx.fillStyle = COLORS.belt;
  rr(ctx, x + s * 0.1, y + s * 0.1, s * 0.8, s * 0.8, Math.max(2, s * 0.08));
  ctx.fill();

  ctx.save();
  ctx.translate(x + s * 0.5, y + s * 0.5);
  ctx.rotate((dir || 0) * (Math.PI / 2));

  // Scrolling chevrons point to local -Y, the push direction.
  ctx.strokeStyle = COLORS.beltLight;
  ctx.lineWidth = Math.max(1.5, s * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const phase = ((now / 200) % 1 + 1) % 1;
  for (let k = -1; k <= 2; k++) {
    const yy = (k - phase) * s * 0.24;
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, yy + s * 0.1);
    ctx.lineTo(0, yy);
    ctx.lineTo(s * 0.2, yy + s * 0.1);
    ctx.stroke();
  }

  // Downstream arrowhead at the exit edge.
  ctx.fillStyle = COLORS.beltLight;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.46);
  ctx.lineTo(-s * 0.14, -s * 0.3);
  ctx.lineTo(s * 0.14, -s * 0.3);
  ctx.closePath();
  ctx.fill();

  // Raised stop on the upstream edge.
  ctx.fillStyle = COLORS.beltDark;
  ctx.fillRect(-s * 0.44, s * 0.35, s * 0.88, s * 0.12);
  ctx.fillStyle = COLORS.beltLight;
  ctx.fillRect(-s * 0.44, s * 0.35, s * 0.88, Math.max(1, s * 0.035));
  ctx.restore();
}

// Bump block. Raised is a tall cube with a cast shadow (solid); lowered is a
// flush recessed plate lit from its far rim (walkable). Height, not tone, is
// what separates the two states.
function drawBump(ctx, x, y, s, up) {
  if (up) {
    ctx.fillStyle = 'rgba(16, 24, 14, 0.30)';
    rr(ctx, x + s * 0.13, y + s * 0.2, s * 0.84, s * 0.76, Math.max(2, s * 0.12));
    ctx.fill();

    // Side face gives the block real height.
    ctx.fillStyle = COLORS.bumpDark;
    rr(ctx, x + s * 0.06, y + s * 0.16, s * 0.88, s * 0.7, Math.max(2, s * 0.1));
    ctx.fill();
    ctx.fillStyle = COLORS.bump;
    rr(ctx, x + s * 0.06, y + s * 0.07, s * 0.88, s * 0.65, Math.max(2, s * 0.1));
    ctx.fill();
    ctx.fillStyle = COLORS.bumpLight;
    rr(ctx, x + s * 0.12, y + s * 0.11, s * 0.76, s * 0.12, Math.max(1, s * 0.05));
    ctx.fill();

    ctx.strokeStyle = 'rgba(48, 28, 12, 0.55)';
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.24, y + s * 0.58);
    ctx.lineTo(x + s * 0.76, y + s * 0.58);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40, 24, 10, 0.5)';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.26, y + s * 0.74);
    ctx.lineTo(x + s * 0.74, y + s * 0.74);
    ctx.stroke();
    return;
  }

  // Flush plate sunk into the ground: dark socket, flat face, far-rim light.
  const inset = s * 0.13;
  ctx.fillStyle = 'rgba(16, 24, 14, 0.34)';
  rr(ctx, x + inset, y + inset, s - inset * 2, s - inset * 2, Math.max(2, s * 0.09));
  ctx.fill();
  const plate = inset + Math.max(1, s * 0.035);
  ctx.fillStyle = COLORS.bump;
  rr(ctx, x + plate, y + plate, s - plate * 2, s - plate * 2, Math.max(1, s * 0.07));
  ctx.fill();

  // Recess shadow along the top/left, light along the bottom/right.
  ctx.fillStyle = 'rgba(20, 14, 8, 0.35)';
  rr(ctx, x + plate, y + plate, s - plate * 2, Math.max(1, s * 0.05), Math.max(1, s * 0.03));
  ctx.fill();
  ctx.strokeStyle = COLORS.bumpLight;
  ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(x + plate + 1, y + s - plate - 1);
  ctx.lineTo(x + s - plate - 1, y + s - plate - 1);
  ctx.lineTo(x + s - plate - 1, y + plate + 1);
  ctx.stroke();
}

// Pressure switch. Unpressed sits proud of the base (side wall + highlight);
// pressed sinks below the rim (smaller cap, ring shadow). Height differs even
// when the colour is hard to read.
function drawSwitch(ctx, x, y, s, pressed) {
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;
  ctx.fillStyle = COLORS.switchBase;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.37, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 14, 10, 0.5)';
  ctx.lineWidth = Math.max(1, s * 0.025);
  ctx.stroke();

  if (!pressed) {
    // Raised cap: darker side wall under a bright top.
    ctx.fillStyle = 'rgba(110, 28, 24, 0.65)';
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.055, s * 0.27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.switchOn;
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.005, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 14, 10, 0.45)';
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.08, cy - s * 0.1, s * 0.1, s * 0.055, -0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Pressed cap: wide shadow ring and a smaller disc sitting low.
  ctx.fillStyle = 'rgba(10, 14, 10, 0.36)';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.switchOff;
  ctx.beginPath();
  ctx.arc(cx, cy + s * 0.055, s * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 14, 10, 0.45)';
  ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath();
  ctx.arc(cx, cy + s * 0.02, s * 0.225, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.beginPath();
  ctx.arc(cx, cy + s * 0.055, s * 0.2, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

// Shared round stone base for the rotating platforms and hidden buttons.
function drawStoneBase(ctx, x, y, s) {
  ctx.fillStyle = COLORS.stonePlateDark;
  rr(ctx, x + s * 0.03, y + s * 0.03, s * 0.94, s * 0.94, Math.max(2, s * 0.2));
  ctx.fill();
  ctx.fillStyle = COLORS.stonePlate;
  rr(ctx, x + s * 0.09, y + s * 0.09, s * 0.82, s * 0.82, Math.max(2, s * 0.17));
  ctx.fill();
  ctx.fillStyle = COLORS.stonePlateLight;
  rr(ctx, x + s * 0.13, y + s * 0.13, s * 0.74, s * 0.1, Math.max(1, s * 0.05));
  ctx.fill();
}

// A thick beveled stone bar. lightSide keeps the highlight on the top-left so
// the two stone orientations still share one light source.
function drawStoneBar(ctx, x, y, w, h, lightSide) {
  const rad = Math.max(1, Math.min(w, h) * 0.2);
  const pad = Math.max(1, Math.min(w, h) * 0.09);
  ctx.fillStyle = COLORS.stonePlateDark;
  rr(ctx, x, y, w, h, rad);
  ctx.fill();
  ctx.fillStyle = COLORS.stonePlate;
  rr(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, Math.max(1, rad - pad));
  ctx.fill();

  const bevel = Math.max(1, Math.min(w, h) * 0.24);
  ctx.fillStyle = COLORS.stonePlateLight;
  if (lightSide === 'left') {
    rr(ctx, x + pad, y + pad, bevel, h - pad * 2, Math.max(1, bevel * 0.5));
    ctx.fill();
  } else {
    rr(ctx, x + pad, y + pad, w - pad * 2, bevel, Math.max(1, bevel * 0.5));
    ctx.fill();
  }

  // Bolts read as heavy masonry rather than a thin gate.
  ctx.fillStyle = COLORS.stonePlateLight;
  const br = Math.max(1, Math.min(w, h) * 0.085);
  if (lightSide === 'left') {
    ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.24, br, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.76, br, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(x + w * 0.24, y + h * 0.5, br, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * 0.76, y + h * 0.5, br, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = 'rgba(20, 27, 35, 0.35)';
  if (lightSide === 'left') {
    ctx.fillRect(x + w - Math.max(1, pad * 1.3), y + pad, Math.max(1, pad * 0.7), h - pad * 2);
  } else {
    ctx.fillRect(x + pad, y + h - Math.max(1, pad * 1.3), w - pad * 2, Math.max(1, pad * 0.7));
  }
}

// Two outward chevrons, one at each open mouth of the channel.
function drawOpenChevrons(ctx, x, y, s, vertical) {
  const arm = s * 0.07;
  const mouth = s * 0.08;
  ctx.beginPath();
  if (vertical) {
    ctx.moveTo(x + s * 0.5 - arm, y + mouth + arm);
    ctx.lineTo(x + s * 0.5, y + mouth);
    ctx.lineTo(x + s * 0.5 + arm, y + mouth + arm);
    ctx.moveTo(x + s * 0.5 - arm, y + s - mouth - arm);
    ctx.lineTo(x + s * 0.5, y + s - mouth);
    ctx.lineTo(x + s * 0.5 + arm, y + s - mouth - arm);
  } else {
    ctx.moveTo(x + mouth + arm, y + s * 0.5 - arm);
    ctx.lineTo(x + mouth, y + s * 0.5);
    ctx.lineTo(x + mouth + arm, y + s * 0.5 + arm);
    ctx.moveTo(x + s - mouth - arm, y + s * 0.5 - arm);
    ctx.lineTo(x + s - mouth, y + s * 0.5);
    ctx.lineTo(x + s - mouth - arm, y + s * 0.5 + arm);
  }
  ctx.stroke();
}

// Two-state rotating stone. The open sides are carved as a full-bleed channel
// cut through the slab, while the blocked sides stay as thick solid rails, so
// the passable axis reads from the silhouette alone (no colour coding).
function drawRotStone2(ctx, x, y, s, rotState) {
  const vertical = rotState === 2; // 2 = vertical channel, open up/down
  drawStoneBase(ctx, x, y, s);

  const thick = s * 0.40;
  const chX = vertical ? x + (s - thick) * 0.5 : x;
  const chY = vertical ? y : y + (s - thick) * 0.5;
  const chW = vertical ? thick : s;
  const chH = vertical ? s : thick;

  // Dark trough cut all the way to both open tile edges.
  ctx.fillStyle = COLORS.stoneGroove;
  ctx.fillRect(chX, chY, chW, chH);

  // Narrow light walkway along the open axis. The rest of the cut stays dark,
  // so each mouth reads as a real gap instead of a flat panel.
  const inlay = s * 0.20;
  const inX = vertical ? x + s * 0.5 - inlay * 0.5 : x;
  const inY = vertical ? y : y + s * 0.5 - inlay * 0.5;
  const inW = vertical ? inlay : s;
  const inH = vertical ? s : inlay;
  ctx.fillStyle = COLORS.stonePlate;
  ctx.fillRect(inX, inY, inW, inH);

  // Track seams running across the walking direction.
  ctx.strokeStyle = 'rgba(47, 57, 68, 0.55)';
  ctx.lineWidth = Math.max(1, s * 0.02);
  for (let k = -1; k <= 1; k++) {
    const off = k * s * 0.19;
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(x + s * 0.5 - inlay * 0.3, y + s * 0.5 + off);
      ctx.lineTo(x + s * 0.5 + inlay * 0.3, y + s * 0.5 + off);
    } else {
      ctx.moveTo(x + s * 0.5 + off, y + s * 0.5 - inlay * 0.3);
      ctx.lineTo(x + s * 0.5 + off, y + s * 0.5 + inlay * 0.3);
    }
    ctx.stroke();
  }

  // Outward chevrons at both mouths: either open side accepts entry and exit.
  ctx.strokeStyle = COLORS.stoneGroove;
  ctx.lineWidth = Math.max(1, s * 0.055);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawOpenChevrons(ctx, x, y, s, vertical);

  // Centre pivot marks the piece as a stone that can rotate.
  ctx.fillStyle = COLORS.stonePlateLight;
  ctx.beginPath();
  ctx.arc(x + s * 0.5, y + s * 0.5, s * 0.115, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.stoneGroove;
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.stroke();
  ctx.fillStyle = COLORS.stoneGroove;
  ctx.beginPath();
  ctx.arc(x + s * 0.5, y + s * 0.5, Math.max(1, s * 0.035), 0, Math.PI * 2);
  ctx.fill();

  // Thick rails seal the two blocked sides.
  const rail = s * 0.29;
  const shadow = Math.max(1, s * 0.03);
  if (vertical) {
    drawStoneBar(ctx, x, y, rail, s, 'left');
    drawStoneBar(ctx, x + s - rail, y, rail, s, 'left');
    ctx.fillStyle = 'rgba(8, 14, 20, 0.32)';
    ctx.fillRect(x + rail, y, shadow, s);
    ctx.fillRect(x + s - rail - shadow, y, shadow, s);
  } else {
    drawStoneBar(ctx, x, y, s, rail, 'top');
    drawStoneBar(ctx, x, y + s - rail, s, rail, 'top');
    ctx.fillStyle = 'rgba(8, 14, 20, 0.32)';
    ctx.fillRect(x, y + rail, s, shadow);
    ctx.fillRect(x, y + s - rail - shadow, s, shadow);
  }
}

// Four-state rotating stone: one blocked corner, drawn as a solid wedge.
function drawRotStone4(ctx, x, y, s, rotState) {
  drawStoneBase(ctx, x, y, s);
  const open = [
    [1, 1],
    [0, 1],
    [0, 0],
    [1, 0]
  ][(rotState >= 1 && rotState <= 4 ? rotState : 1) - 1];
  const lo = 0.08;
  const hi = 0.92;
  const ax = x + (open[0] ? lo : hi) * s;
  const ay = y + (open[1] ? lo : hi) * s;
  const bx = x + (open[0] ? hi : lo) * s;
  const by = ay;
  const cx2 = ax;
  const cy2 = y + (open[1] ? hi : lo) * s;
  ctx.fillStyle = COLORS.stonePlateDark;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(cx2, cy2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.stoneGroove;
  ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(cx2, cy2);
  ctx.stroke();
}

// Conveyor button. Visible = raised teal cap; hidden = flush stone socket.
function drawConvButton(ctx, x, y, s, on) {
  if (!on) {
    // Hidden buttons stay walkable, so they read as a solid sunken socket
    // rather than a faint ghost that could be mistaken for decoration.
    const cx0 = x + s * 0.5;
    const cy0 = y + s * 0.5;
    ctx.fillStyle = 'rgba(16, 28, 18, 0.30)';
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.stonePlateDark;
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.stonePlate;
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8, 14, 20, 0.4)';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.265, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = COLORS.stonePlateLight;
    ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.265, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.strokeStyle = COLORS.stoneGroove;
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx0 - s * 0.12, cy0);
    ctx.lineTo(cx0 + s * 0.12, cy0);
    ctx.stroke();
    return;
  }
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;
  ctx.fillStyle = COLORS.buttonBase;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.buttonLive;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.28, 0, Math.PI * 2);
  ctx.fill();
  // Belt chevrons hint at what the button flips.
  ctx.strokeStyle = COLORS.buttonBase;
  ctx.lineWidth = Math.max(1.2, s * 0.06);
  ctx.lineCap = 'round';
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    ctx.moveTo(cx + k * s * 0.13 - s * 0.04, cy - s * 0.09);
    ctx.lineTo(cx + k * s * 0.13 + s * 0.05, cy);
    ctx.lineTo(cx + k * s * 0.13 - s * 0.04, cy + s * 0.09);
    ctx.stroke();
  }
}

// Rotate button. Visible = raised teal cap; hidden = flush stone socket.
function drawRotButton(ctx, x, y, s, on) {
  if (!on) {
    const cx0 = x + s * 0.5;
    const cy0 = y + s * 0.5;
    ctx.fillStyle = 'rgba(16, 28, 18, 0.30)';
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.stonePlateDark;
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.stonePlate;
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8, 14, 20, 0.4)';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.265, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = COLORS.stonePlateLight;
    ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.265, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.strokeStyle = COLORS.stoneGroove;
    ctx.lineWidth = Math.max(1, s * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx0, cy0, s * 0.15, 0.4, Math.PI * 1.9);
    ctx.stroke();
    return;
  }
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;
  ctx.fillStyle = COLORS.buttonBase;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.buttonLive;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.28, 0, Math.PI * 2);
  ctx.fill();
  // Circular arrow.
  ctx.strokeStyle = COLORS.buttonBase;
  ctx.lineWidth = Math.max(1.2, s * 0.055);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.15, -Math.PI * 0.35, Math.PI * 1.25);
  ctx.stroke();
  ctx.fillStyle = COLORS.buttonBase;
  ctx.beginPath();
  ctx.moveTo(cx + s * 0.15, cy - s * 0.2);
  ctx.lineTo(cx + s * 0.05, cy - s * 0.13);
  ctx.lineTo(cx + s * 0.02, cy - s * 0.25);
  ctx.closePath();
  ctx.fill();
}

function keyColor(bit) {
  if (bit === engine.KEY_RED) return COLORS.keyRed;
  if (bit === engine.KEY_YELLOW) return COLORS.keyYellow;
  return COLORS.keySilver;
}

function drawKey(ctx, x, y, s, bit, now) {
  const bob = Math.sin(now / 300) * s * 0.02;
  const col = keyColor(bit);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.5, y + s * 0.78, s * 0.2, s * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x + s * 0.5, y + s * 0.52 + bob);
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = Math.max(1.5, s * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -s * 0.14, s * 0.14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, s * 0.28);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, s * 0.16);
  ctx.lineTo(s * 0.11, s * 0.16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, s * 0.26);
  ctx.lineTo(s * 0.13, s * 0.26);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(-s * 0.04, -s * 0.18, s * 0.03, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Colour lock. Locked is a solid body and closed shackle. Unlocked keeps the
// tile walkable: the plate becomes flush, the shackle swings open and the body
// drops into a floor slot. No opacity trick is used to signal passability.
function drawLock(ctx, x, y, s, bit, opened) {
  const col = keyColor(bit);
  if (!opened) {
    ctx.fillStyle = COLORS.stonePlateDark;
    rr(ctx, x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76, Math.max(2, s * 0.14));
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1.5, s * 0.07);
    ctx.beginPath();
    ctx.arc(x + s * 0.5, y + s * 0.44, s * 0.16, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = col;
    rr(ctx, x + s * 0.32, y + s * 0.46, s * 0.36, s * 0.3, Math.max(1, s * 0.06));
    ctx.fill();
    ctx.fillStyle = COLORS.keyDark;
    ctx.fillRect(x + s * 0.475, y + s * 0.54, Math.max(1, s * 0.05), Math.max(2, s * 0.12));
    return;
  }

  // Flat unlocked plate.
  ctx.fillStyle = 'rgba(16, 24, 18, 0.18)';
  rr(ctx, x + s * 0.14, y + s * 0.14, s * 0.72, s * 0.72, Math.max(2, s * 0.12));
  ctx.fill();
  ctx.fillStyle = COLORS.stonePlate;
  rr(ctx, x + s * 0.18, y + s * 0.18, s * 0.64, s * 0.64, Math.max(2, s * 0.1));
  ctx.fill();
  ctx.strokeStyle = 'rgba(47, 57, 68, 0.4)';
  ctx.lineWidth = Math.max(1, s * 0.025);
  rr(ctx, x + s * 0.18, y + s * 0.18, s * 0.64, s * 0.64, Math.max(2, s * 0.1));
  ctx.stroke();

  // Swung-open shackle: an arch open at the bottom.
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(1.5, s * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + s * 0.5, y + s * 0.44, s * 0.15, Math.PI * 0.9, Math.PI * 2.35);
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x + s * 0.5 - s * 0.15 * 0.95, y + s * 0.44 + s * 0.15 * 0.3, Math.max(1, s * 0.03), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + s * 0.5 + s * 0.15 * 0.45, y + s * 0.44 + s * 0.15 * 0.9, Math.max(1, s * 0.03), 0, Math.PI * 2);
  ctx.fill();

  // Dropped body slot in the floor.
  ctx.fillStyle = COLORS.keyDark;
  rr(ctx, x + s * 0.4, y + s * 0.64, s * 0.2, Math.max(2, s * 0.1), Math.max(1, s * 0.03));
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(1, s * 0.035);
  rr(ctx, x + s * 0.4, y + s * 0.64, s * 0.2, Math.max(2, s * 0.1), Math.max(1, s * 0.03));
  ctx.stroke();
}

// Plank bridge: safe to cross once, collapses into a hole afterwards.
function drawPlank(ctx, x, y, s, tx, ty) {
  ctx.fillStyle = COLORS.hole;
  rr(ctx, x + s * 0.04, y + s * 0.04, s * 0.92, s * 0.92, Math.max(2, s * 0.1));
  ctx.fill();

  const h = s * 0.21;
  for (let k = 0; k < 3; k++) {
    const py = y + s * 0.13 + k * (s * 0.25);
    ctx.fillStyle = k % 2 === 0 ? COLORS.wood : COLORS.woodLight;
    rr(ctx, x + s * 0.09, py, s * 0.82, h, Math.max(1, s * 0.04));
    ctx.fill();
    ctx.strokeStyle = COLORS.woodDark;
    ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.stroke();
  }

  const hh = hash01(tx, ty);
  ctx.fillStyle = COLORS.woodDark;
  ctx.beginPath();
  ctx.arc(x + s * (0.18 + hh * 0.05), y + s * 0.25, Math.max(1, s * 0.03), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + s * (0.78 + hh * 0.04), y + s * 0.75, Math.max(1, s * 0.03), 0, Math.PI * 2);
  ctx.fill();
}

function drawHole(ctx, x, y, s) {
  ctx.fillStyle = COLORS.holeRim;
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = '#040806';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.5, y + s * 0.52, s * 0.4, s * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 140, 124, 0.45)';
  ctx.lineWidth = Math.max(1, s * 0.04);
  ctx.beginPath();
  ctx.ellipse(x + s * 0.5, y + s * 0.52, s * 0.4, s * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawExit(ctx, x, y, s, now, open) {
  const img = assets.img(open ? 'door_open' : 'door');
  if (img) {
    const dw = s * 1.04;
    const dh = dw * (img.height / img.width);
    ctx.drawImage(img, x + (s - dw) / 2, y + s - dh, dw, dh);
    return;
  }
  ctx.fillStyle = COLORS.woodDark;
  rr(ctx, x + s * 0.05, y + s * 0.05, s * 0.9, s * 0.9, Math.max(2, s * 0.18));
  ctx.fill();

  ctx.fillStyle = COLORS.wood;
  rr(ctx, x + s * 0.1, y + s * 0.1, s * 0.8, s * 0.8, Math.max(2, s * 0.14));
  ctx.fill();

  ctx.strokeStyle = COLORS.woodLight;
  ctx.lineWidth = Math.max(1, s * 0.04);
  rr(ctx, x + s * 0.14, y + s * 0.14, s * 0.72, s * 0.72, Math.max(2, s * 0.12));
  ctx.stroke();

  // Dark pit in the middle.
  ctx.fillStyle = COLORS.hole;
  rr(ctx, x + s * 0.25, y + s * 0.25, s * 0.5, s * 0.5, Math.max(2, s * 0.14));
  ctx.fill();

  if (open) {
    const pulse = 0.55 + 0.45 * Math.sin(now / 240);
    ctx.strokeStyle = 'rgba(255, 211, 78, ' + (0.35 + pulse * 0.45) + ')';
    ctx.lineWidth = Math.max(1.5, s * 0.06);
    rr(ctx, x + s * 0.2, y + s * 0.2, s * 0.6, s * 0.6, Math.max(2, s * 0.16));
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 226, 120, ' + (0.6 + pulse * 0.4) + ')';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.42, y + s * 0.4);
    ctx.lineTo(x + s * 0.58, y + s * 0.4);
    ctx.lineTo(x + s * 0.5, y + s * 0.62);
    ctx.closePath();
    ctx.fill();
  } else {
    // Padlock
    ctx.strokeStyle = '#d8dee4';
    ctx.lineWidth = Math.max(1.5, s * 0.05);
    ctx.beginPath();
    ctx.arc(x + s * 0.5, y + s * 0.47, s * 0.1, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e9c04f';
    rr(ctx, x + s * 0.37, y + s * 0.5, s * 0.26, s * 0.2, Math.max(1, s * 0.05));
    ctx.fill();
    ctx.fillStyle = '#7b5c14';
    ctx.fillRect(x + s * 0.485, y + s * 0.56, Math.max(1, s * 0.03), Math.max(2, s * 0.08));
  }
}

function drawCarrot(ctx, cx, cy, s, now, tx, ty) {
  const bob = Math.sin(now / 280 + (tx || 0) * 0.9 + (ty || 0) * 0.4) * s * 0.025;
  const img = assets.img('carrot');
  if (img) {
    const hh = s * 0.66;
    const ww = hh * (img.width / img.height);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.22, s * 0.18, s * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(img, cx - ww / 2, cy - hh * 0.46 + bob, ww, hh);
    return;
  }
  const w = s * 0.3;
  const h = s * 0.42;
  const top = cy - h * 0.32 + bob;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.22, s * 0.18, s * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();

  // Leaves
  ctx.fillStyle = COLORS.leafDark;
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.08, top - s * 0.12, s * 0.07, s * 0.13, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + s * 0.08, top - s * 0.11, s * 0.07, s * 0.13, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.leaf;
  ctx.beginPath();
  ctx.ellipse(cx, top - s * 0.16, s * 0.06, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, top);
  ctx.quadraticCurveTo(cx - w * 0.44, top + h * 0.55, cx, top + h);
  ctx.quadraticCurveTo(cx + w * 0.44, top + h * 0.55, cx + w / 2, top);
  ctx.quadraticCurveTo(cx, top - h * 0.18, cx - w / 2, top);
  ctx.closePath();
  ctx.fillStyle = COLORS.carrotBody;
  ctx.fill();

  ctx.strokeStyle = COLORS.carrotDark;
  ctx.lineWidth = Math.max(1, s * 0.025);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.3, top + h * 0.34);
  ctx.lineTo(cx - w * 0.02, top + h * 0.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.18, top + h * 0.62);
  ctx.lineTo(cx + w * 0.04, top + h * 0.68);
  ctx.stroke();

  ctx.fillStyle = COLORS.carrotLight;
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.16, top + h * 0.18, w * 0.1, h * 0.1, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBunnyAt(ctx, layout, vx, vy, s, now, state) {
  const face = state.player.dir;
  const spriteName = face === engine.DIR.UP ? 'bunny_up'
    : face === engine.DIR.LEFT ? 'bunny_left'
      : face === engine.DIR.RIGHT ? 'bunny_right' : 'bunny';
  const sprite = assets.img(spriteName) || assets.img('bunny');
  if (sprite) {
    // Per-direction height factors keep the head/body size consistent:
    // up 0.91, right 0.97, left 1.00, down 1.00 relative to 1.36 tiles.
    const baseK = face === engine.DIR.UP ? 1.24
      : face === engine.DIR.RIGHT ? 1.32 : 1.36;
    drawSpriteBunny(ctx, layout, vx, vy, s, now, state, sprite, baseK);
    return;
  }
  const cx = layout.boardX + (vx + 0.5) * s;
  const cy = layout.boardY + (vy + 0.5) * s;
  const p = state.player;
  const walking = state.status === 'playing' && (p.held >= 0 || p.sliding || p.belt >= 0);
  const bob = walking ? WALK_LIFT * s : Math.sin(now / 520) * s * IDLE_LIFT;
  const dir = state.player.dir;
  const headY = cy - s * 0.12 - bob;

// ---- sprite bunny with smooth interpolation and a shallow idle breath ----
function drawSpriteBunny(ctx, layout, vx, vy, s, now, state, img, baseK) {
  const cx = layout.boardX + (vx + 0.5) * s;
  const cy = layout.boardY + (vy + 0.5) * s;
  const p = state.player;
  const walking = state.status === 'playing' && (p.held >= 0 || p.sliding || p.belt >= 0);

  let lift = 0;
  let sx = 1;
  let sy = 1;
  if (walking) {
    // Flat while walking: interpolation carries the motion, so holding a
    // direction never bounces the sprite.
    lift = WALK_LIFT * s;
    sy = 1 + WALK_SQUASH;
    sx = 1 - WALK_SQUASH * 0.8;
  } else {
    // Very shallow idle breathing keeps the sprite alive without sway.
    const b = Math.sin(now / 620);
    lift = b * s * IDLE_LIFT;
    sy = 1 + b * IDLE_SQUASH;
    sx = 1 - b * IDLE_SQUASH * 0.7;
  }

  // Ground shadow shrinks and fades as the bunny leaves the ground.
  const liftK = Math.min(1, lift / (s * 0.4));
  const shW = s * 0.24 * (1 - liftK * 0.32);
  const shA = Math.max(0.07, 0.22 * (1 - liftK * 0.45));
  ctx.fillStyle = 'rgba(0, 0, 0, ' + shA + ')';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.34, Math.max(s * 0.12, shW), s * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tightly cropped art fills the image; baseK is the per-direction scale.
  // The feet still anchor to footY, so only the height above ground changes.
  const baseH = s * baseK;
  const aspect = img.width / img.height;
  const drawH = baseH * sy;
  const drawW = baseH * aspect * sx;
  const footY = cy + s * 0.32 - lift;
  const drawX = cx - drawW / 2;
  const drawY = footY - drawH;

  // Facings come from dedicated sprites, so no horizontal mirroring here.
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}


  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.33, s * 0.23, s * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears (drawn behind the head, long enough to read as a rabbit)
  const earW = s * 0.12;
  const earH = s * 0.31;
  const earTop = headY - s * 0.32;
  ctx.fillStyle = COLORS.white;
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = Math.max(1, s * 0.02);
  rr(ctx, cx - s * 0.15, earTop, earW, earH, earW / 2);
  ctx.fill();
  ctx.stroke();
  rr(ctx, cx + s * 0.03, earTop - s * 0.025, earW, earH, earW / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COLORS.pink;
  rr(ctx, cx - s * 0.15 + earW * 0.29, earTop + s * 0.055, earW * 0.42, earH * 0.66, earW * 0.2);
  ctx.fill();
  rr(ctx, cx + s * 0.03 + earW * 0.29, earTop + s * 0.03, earW * 0.42, earH * 0.66, earW * 0.2);
  ctx.fill();

  // Body
  ctx.fillStyle = COLORS.white;
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = Math.max(1, s * 0.025);
  rr(ctx, cx - s * 0.21, cy - s * 0.04 - bob, s * 0.42, s * 0.32, s * 0.15);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(cx, headY, s * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.white;
  ctx.fill();
  ctx.stroke();

  // Face
  let eyeShift = 0;
  if (dir === 1) eyeShift = s * 0.03;
  else if (dir === 3) eyeShift = -s * 0.03;
  const eyeY = headY - s * 0.02 + (dir === 0 ? -s * 0.02 : 0);
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(cx - s * 0.065 + eyeShift, eyeY, Math.max(1.2, s * 0.032), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + s * 0.065 + eyeShift, eyeY, Math.max(1.2, s * 0.032), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.pink;
  ctx.beginPath();
  ctx.ellipse(cx + eyeShift, headY + s * 0.07, s * 0.04, s * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();

  // Scarf
  ctx.fillStyle = '#3fb6a8';
  rr(ctx, cx - s * 0.16, cy + s * 0.05 - bob, s * 0.32, s * 0.065, s * 0.03);
  ctx.fill();

  // Feet
  ctx.fillStyle = COLORS.white;
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.1, cy + s * 0.29, s * 0.085, s * 0.048, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + s * 0.1, cy + s * 0.29, s * 0.085, s * 0.048, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemies(ctx, state, layout, now) {
  const s = layout.tile;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    const v = view.enemies[i] || e;
    const cx = layout.boardX + (v.x + 0.5) * s;
    const cy = layout.boardY + (v.y + 0.5) * s;
    const wob = Math.sin(now / 210 + i * 1.7);
    const w = s * (0.62 + wob * 0.03);
    const h = s * (0.5 - wob * 0.03);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.3, w * 0.5, s * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.enemyBody;
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.1, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.enemyLight;
    ctx.beginPath();
    ctx.ellipse(cx - w * 0.12, cy - s * 0.02, w * 0.2, h * 0.18, -0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.enemyDark;
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.235, w * 0.4, s * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();

    // Angry eyes
    const eyeY = cy - s * 0.02;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - s * 0.1, eyeY, s * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + s * 0.1, eyeY, s * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(cx - s * 0.1 + (e.dir === 1 ? s * 0.02 : e.dir === 3 ? -s * 0.02 : 0), eyeY, s * 0.025, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + s * 0.1 + (e.dir === 1 ? s * 0.02 : e.dir === 3 ? -s * 0.02 : 0), eyeY, s * 0.025, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.16, eyeY - s * 0.1);
    ctx.lineTo(cx - s * 0.045, eyeY - s * 0.065);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.16, eyeY - s * 0.1);
    ctx.lineTo(cx + s * 0.045, eyeY - s * 0.065);
    ctx.stroke();
  }
}

function drawParticles(ctx, layout) {
  const s = layout.tile;
  for (let i = 0; i < view.particles.length; i++) {
    const p = view.particles[i];
    const a = Math.max(0, p.life / p.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(layout.boardX + p.x * s, layout.boardY + p.y * s, p.size * (0.6 + a * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const ARROW_ROT = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
const HUD_PAD = 16;

// Shortens a label with an ellipsis so it never runs under the WeChat capsule.
function fitText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  return s + '…';
}

function drawDpadButton(ctx, rect, dir, active) {
  const names = ['arrow_up', 'arrow_right', 'arrow_down', 'arrow_left'];
  const img = assets.img(names[dir]);
  if (img) {
    // Pressed state: slightly smaller and nudged down, like a real key.
    const scale = active ? 0.9 : 1;
    const pad = 2;
    const w = (rect.w - pad * 2) * scale;
    const h = (rect.h - pad * 2) * scale;
    const x = rect.x + (rect.w - w) / 2;
    const y = rect.y + (rect.h - h) / 2 + (active ? 2 : 0);
    ctx.save();
    if (active) ctx.globalAlpha = 0.92;
    ctx.drawImage(img, x, y, w, h);
    ctx.restore();
    return;
  }
  ctx.fillStyle = active ? COLORS.dpadOn : COLORS.dpadBg;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.strokeStyle = active ? 'rgba(255, 211, 78, 0.85)' : 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = active ? 2 : 1.5;
  ctx.stroke();

  ctx.save();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.rotate(ARROW_ROT[dir]);
  ctx.fillStyle = active ? COLORS.gold : 'rgba(238, 246, 240, 0.8)';
  const s = rect.w;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.22);
  ctx.lineTo(s * 0.17, -s * 0.02);
  ctx.lineTo(s * 0.07, -s * 0.02);
  ctx.lineTo(s * 0.07, s * 0.2);
  ctx.lineTo(-s * 0.07, s * 0.2);
  ctx.lineTo(-s * 0.07, -s * 0.02);
  ctx.lineTo(-s * 0.17, -s * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDpad(ctx, layout, info) {
  const dp = layout.dpad;
  if (!dp) return;
  const held = info.heldDir === undefined ? -1 : info.heldDir;
  drawDpadButton(ctx, dp.up, 0, held === 0);
  drawDpadButton(ctx, dp.right, 1, held === 1);
  drawDpadButton(ctx, dp.down, 2, held === 2);
  drawDpadButton(ctx, dp.left, 3, held === 3);
}

function drawHud(ctx, state, layout, info) {
  const hud = layout.hud;
  const gkey = layout.vw + 'x' + layout.hudH;
  if (!hudGrad || hudGradKey !== gkey) {
    hudGrad = ctx.createLinearGradient(0, 0, 0, layout.hudH);
    hudGrad.addColorStop(0, COLORS.hudTopCol);
    hudGrad.addColorStop(1, COLORS.hudBottomCol);
    hudShadow = ctx.createLinearGradient(0, layout.hudH, 0, layout.hudH + 10);
    hudShadow.addColorStop(0, 'rgba(94, 74, 40, 0.12)');
    hudShadow.addColorStop(1, 'rgba(94, 74, 40, 0)');
    hudGradKey = gkey;
  }
  ctx.fillStyle = hudGrad;
  ctx.fillRect(0, 0, layout.vw, layout.hudH);
  // Soft drop shadow keeps the pale bar distinct from the sky behind it.
  ctx.fillStyle = hudShadow;
  ctx.fillRect(0, layout.hudH, layout.vw, 10);
  ctx.fillStyle = COLORS.hudBorder;
  ctx.fillRect(0, layout.hudH - 1, layout.vw, 1);

  ctx.textBaseline = 'alphabetic';

  // Row 1: level title + subtitle, kept left of the capsule button.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('第 ' + (info.levelIndex + 1) + ' 关', HUD_PAD, hud.titleY);

  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '11px sans-serif';
  const subtitle = state.name + '   共 ' + info.totalLevels + ' 关';
  ctx.fillText(fitText(ctx, subtitle, hud.textMaxW), HUD_PAD, hud.subY);

  // Row 2: carrot counter on the left, restart on the right. The whole row
  // starts below the capsule, so nothing is covered on any aspect ratio.
  const countText = state.collected + ' / ' + state.carrotTotal;
  drawCarrot(ctx, hud.countIconX, hud.countY - 7, 22, info.now, 0, 0);
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = COLORS.hudGold;
  ctx.fillText(countText, hud.countIconX + 13, hud.countY);

  // Restart button
  const r = layout.restart;
  ctx.fillStyle = COLORS.hudBtn;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudBtnBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  const bx = r.x + r.w / 2;
  const by = r.y + r.h / 2;
  ctx.strokeStyle = COLORS.hudIcon;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(bx, by, r.w * 0.22, Math.PI * 0.35, Math.PI * 1.75);
  ctx.stroke();
  ctx.fillStyle = COLORS.hudIcon;
  ctx.beginPath();
  ctx.moveTo(bx + r.w * 0.22, by - r.h * 0.22);
  ctx.lineTo(bx + r.w * 0.22 + r.w * 0.11, by - r.h * 0.1);
  ctx.lineTo(bx + r.w * 0.09, by - r.h * 0.06);
  ctx.closePath();
  ctx.fill();

  // Level-select button (left of restart), drawn as a 2x2 grid icon.
  const m = layout.menu;
  if (m) {
    ctx.fillStyle = COLORS.hudBtn;
    rr(ctx, m.x, m.y, m.w, m.h, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.hudBtnBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    const gx = m.x + m.w * 0.28;
    const gy = m.y + m.h * 0.28;
    const gp = m.w * 0.10;
    const gq = (m.w * 0.44 - gp) / 2;
    ctx.fillStyle = COLORS.hudIcon;
    rr(ctx, gx, gy, gq, gq, 2); ctx.fill();
    rr(ctx, gx + gq + gp, gy, gq, gq, 2); ctx.fill();
    rr(ctx, gx, gy + gq + gp, gq, gq, 2); ctx.fill();
    rr(ctx, gx + gq + gp, gy + gq + gp, gq, gq, 2); ctx.fill();
  }

  // Mute / sound toggle (left of the level-select button).
  const snd = layout.sound;
  if (snd) {
    ctx.fillStyle = COLORS.hudBtn;
    rr(ctx, snd.x, snd.y, snd.w, snd.h, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.hudBtnBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    const cx = snd.x + snd.w * 0.44;
    const cy = snd.y + snd.h * 0.5;
    ctx.fillStyle = info.muted ? COLORS.hudDim : COLORS.hudIcon;
    ctx.beginPath();
    ctx.moveTo(cx - snd.w * 0.17, cy - snd.h * 0.1);
    ctx.lineTo(cx - snd.w * 0.05, cy - snd.h * 0.1);
    ctx.lineTo(cx + snd.w * 0.07, cy - snd.h * 0.22);
    ctx.lineTo(cx + snd.w * 0.07, cy + snd.h * 0.22);
    ctx.lineTo(cx - snd.w * 0.05, cy + snd.h * 0.1);
    ctx.lineTo(cx - snd.w * 0.17, cy + snd.h * 0.1);
    ctx.closePath();
    ctx.fill();

    ctx.lineCap = 'round';
    if (info.muted) {
      ctx.strokeStyle = '#d05a4a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + snd.w * 0.06, cy - snd.h * 0.19);
      ctx.lineTo(cx + snd.w * 0.3, cy + snd.h * 0.19);
      ctx.stroke();
    } else {
      ctx.strokeStyle = COLORS.hudIcon;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx + snd.w * 0.11, cy, snd.h * 0.17, -0.9, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + snd.w * 0.11, cy, snd.h * 0.27, -0.8, 0.8);
      ctx.stroke();
    }
  }
}

function drawHint(ctx, state, layout, info) {
  const open = state.collected >= state.carrotTotal;
  const rot2Hint = !!(info && info.rot2Hint) && state.status === 'playing';
  const cy = layout.hintY || layout.vh - 18;
  const text = rot2Hint
    ? '旋转石：开口朝哪边，就从哪边通过'
    : state.status === 'playing' && open
      ? '出口已开启，快到洞口！'
      : '按住方向键移动 · 松开停在格点';
  // Cream pill behind the caption: the hint must stay readable over bright
  // grass and sky, where a bare low-contrast label disappears outdoors.
  ctx.font = 'bold 12px sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = Math.ceil(tw + 26);
  const ph = 22;
  ctx.fillStyle = COLORS.hintBg;
  rr(ctx, layout.vw / 2 - pw / 2, cy - ph / 2, pw, ph, ph / 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.hintBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = rot2Hint || open ? COLORS.hintGold : COLORS.hintText;
  ctx.fillText(text, layout.vw / 2, cy + 1);
  ctx.textBaseline = 'alphabetic';
}

// First-level control hint. Dismissed by any tap or the first movement and
// never shown again once the player has started a run.
function drawTutorial(ctx, layout) {
  const w = Math.min(layout.vw - 64, 300);
  const h = 92;
  const cx = layout.vw / 2;
  const cy = layout.boardY + layout.boardH - h / 2 - 10;
  panel(ctx, cx, cy, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('按住方向键走路', cx, cy - 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = '12px sans-serif';
  ctx.fillText('松开停在格点 · 收齐胡萝卜后进洞口', cx, cy + 4);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '11px sans-serif';
  ctx.fillText('点屏幕任意处开始', cx, cy + 27);
}

function panel(ctx, cx, cy, w, h) {
  ctx.fillStyle = 'rgba(12, 22, 16, 0.94)';
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// Cream rounded card backdrop for the result popups. Uses the supplied art
// when available and falls back to the procedural panel otherwise. Returns the
// card height so text can be laid out inside it.
function drawCard(ctx, cx, cy, w) {
  const img = assets.img('panel');
  const h = img ? w * (img.height / img.width) : Math.min(168, w * 0.55);
  if (img) {
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  } else {
    panel(ctx, cx, cy, w, h);
  }
  return h;
}

function drawOverlay(ctx, state, layout, info) {
  if (state.status === 'playing') return;

  const cx = layout.vw / 2;
  const cy = layout.boardY + layout.boardH / 2;

  if (state.status === 'dead') {
    const t = Math.max(0, (info.deathTimer || 0) / STEP_MS_DEATH);
    ctx.fillStyle = 'rgba(190, 35, 45, ' + (0.10 + 0.18 * t) + ')';
    ctx.fillRect(0, 0, layout.vw, layout.vh);

    const w = Math.min(layout.vw - 72, 300);
    const h = drawCard(ctx, cx, cy, w);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(info.deathReason === 'spike' ? '踩到尖刺了' : '被巡逻怪抓住了', cx, cy - h * 0.12);
    ctx.fillStyle = '#8a6b45';
    ctx.font = '13px sans-serif';
    ctx.fillText('马上重来…', cx, cy + h * 0.18);
    return;
  }

  ctx.fillStyle = 'rgba(5, 12, 8, 0.58)';
  ctx.fillRect(0, 0, layout.vw, layout.vh);

  const w = Math.min(layout.vw - 64, 310);
  const h = drawCard(ctx, cx, cy, w);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const clear = info.clear;
  const titleY = cy - h * 0.30;
  const starY = cy - h * 0.07;
  const subY = cy + h * 0.15;
  if (state.status === 'allclear') {
    ctx.fillStyle = '#c47a12';
    ctx.font = 'bold 25px sans-serif';
    ctx.fillText('全部通关！', cx, titleY);
    if (clear) drawStars(ctx, cx, starY, Math.min(19, w * 0.06), clear.stars);
    ctx.fillStyle = '#5c4326';
    ctx.font = '13px sans-serif';
    ctx.fillText(clear
      ? '30 关全部完成 · 本关 ' + clear.steps + ' 步 · 最佳 ' + clear.best + ' 步'
      : '你收齐了所有胡萝卜', cx, subY);
  } else {
    ctx.fillStyle = '#c47a12';
    ctx.font = 'bold 25px sans-serif';
    ctx.fillText('过关！', cx, titleY);
    if (clear) drawStars(ctx, cx, starY, Math.min(19, w * 0.06), clear.stars);
    ctx.fillStyle = '#5c4326';
    ctx.font = '13px sans-serif';
    ctx.fillText(clear
      ? '胡萝卜 ' + state.collected + ' / ' + state.carrotTotal + ' · 本关 ' + clear.steps + ' 步 · 最佳 ' + clear.best + ' 步'
      : state.name + '  ·  胡萝卜 ' + state.collected + ' / ' + state.carrotTotal, cx, subY);
  }

  const btns = info.overlayButtons || [];
  for (let i = 0; i < btns.length; i++) drawActionButton(ctx, btns[i], i === 0);
}

// Three-star row for the clear popup. Unearned stars stay faint so the rating
// reads at a glance.
function drawStars(ctx, cx, cy, r, stars) {
  const gap = r * 1.5;
  for (let i = 0; i < 3; i++) {
    drawStar(ctx, cx + (i - 1) * gap, cy, i < stars ? r : r * 0.86, i < stars);
  }
}

function drawStar(ctx, cx, cy, r, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = COLORS.gold;
    ctx.fill();
    ctx.strokeStyle = '#c47a12';
    ctx.lineWidth = Math.max(0.8, r * 0.09);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(160, 130, 80, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(160, 130, 80, 0.45)';
    ctx.lineWidth = Math.max(0.8, r * 0.07);
    ctx.stroke();
  }
}

function drawActionButton(ctx, b, primary) {
  if (primary) {
    ctx.fillStyle = COLORS.gold;
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  }
  rr(ctx, b.x, b.y, b.w, b.h, b.h / 2);
  ctx.fill();
  if (!primary) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = primary ? '#5c3a12' : COLORS.text;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

// Level picker page: background plus a wrapped grid of numbered cards.
function drawSelect(ctx, base, sel, info) {
  drawBackground(ctx, base);
  ctx.fillStyle = 'rgba(8, 20, 14, 0.30)';
  ctx.fillRect(0, 0, base.vw, base.vh);
  if (!sel) return;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(info.title || '胡萝卜小径', base.vw / 2, sel.titleY);
  const progress = info.progress;
  let cleared = 0;
  if (progress && progress.cleared) {
    for (let i = 0; i < progress.cleared.length; i++) if (progress.cleared[i]) cleared++;
  }
  // Same cream pill treatment as the in-game hint: the pale caption would
  // otherwise wash out against the bright sky.
  const subText = '选择关卡 · 已通关 ' + cleared + ' / ' + sel.cells.length + ' · 点选任意关卡开始';
  ctx.font = '11px sans-serif';
  const subW = Math.ceil(ctx.measureText(subText).width + 22);
  const subH = 20;
  const subCY = sel.titleY + 13;
  ctx.fillStyle = COLORS.hintBg;
  rr(ctx, base.vw / 2 - subW / 2, subCY - subH / 2, subW, subH, subH / 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.hintBorder;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = COLORS.hintText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(subText, base.vw / 2, subCY + 1);
  ctx.textBaseline = 'alphabetic';

  for (let i = 0; i < sel.cells.length; i++) {
    const c = sel.cells[i];
    const done = !!(progress && progress.cleared && progress.cleared[c.index]);
    const best = progress && progress.best ? progress.best[c.index] || 0 : 0;
    const rad = Math.max(8, c.w * 0.18);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    rr(ctx, c.x + 1, c.y + 2, c.w, c.h, rad);
    ctx.fill();
    ctx.fillStyle = done ? '#f0f7dc' : '#f6ead2';
    rr(ctx, c.x, c.y, c.w, c.h, rad);
    ctx.fill();
    ctx.strokeStyle = done ? 'rgba(196, 122, 18, 0.8)' : 'rgba(120, 80, 30, 0.35)';
    ctx.lineWidth = done ? 2 : 1.5;
    ctx.stroke();

    ctx.fillStyle = '#7a4a16';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.round(c.w * 0.4) + 'px sans-serif';
    const numberY = done && best > 0 && c.w >= 34 ? c.y + c.h * 0.44 : c.y + c.h / 2 + 1;
    ctx.fillText(String(c.index + 1), c.x + c.w / 2, numberY);

    if (done) {
      drawStar(ctx, c.x + c.w * 0.78, c.y + c.h * 0.23, Math.max(3.5, c.w * 0.1), true);
      if (best > 0 && c.w >= 34) {
        ctx.fillStyle = '#5d7a3a';
        ctx.font = 'bold ' + Math.max(8, Math.round(c.w * 0.19)) + 'px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(best + '步', c.x + c.w / 2, c.y + c.h * 0.79);
      }
    }
  }
  ctx.textBaseline = 'alphabetic';
}

module.exports = {
  draw: draw,
  drawSelect: drawSelect,
  reset: reset,
  spawnBurst: spawnBurst,
  invalidateCaches: invalidateCaches
};
