// Carrot maze puzzle game, native WeChat mini game (Canvas 2D).
// Hold an on-screen direction pad (or WASD / arrow keys) to walk; release to
// stop on the next tile.

const engine = require('./js/engine.js');
const LEVELS = require('./js/levels.js');
const render = require('./js/render.js');
const input = require('./js/input.js');
const store = require('./js/store.js');
const audio = require('./js/audio.js');

const GAME_TITLE = '胡萝卜小径';

const PLAYER_STEP_MS = 145;
const BELT_STEP_MS = 95;
const DEATH_DELAY_MS = 850;

const BTN_MIN = 52;
const BTN_MAX = 58;
const GAP = 6;
const HUD_PAD = 16;
const BOARD_PAD = 10;

// Window metrics are mutable: PC players and foldables can resize, and DPR can
// change when the window moves between displays.
let VW = 375;
let VH = 667;
let DPR = 1;
let SAFE_TOP = 0;
let SAFE_BOTTOM = 0;
let CAPSULE = { left: 281, top: 4, right: 368, bottom: 36, width: 87, height: 32 };

// Re-read every platform metric used by layout and by the canvas backing store.
function refreshWindowMetrics() {
  let info = null;
  try {
    info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
  } catch (e) {
    info = null;
  }
  VW = (info && info.windowWidth) || 375;
  VH = (info && info.windowHeight) || 667;
  DPR = (info && info.pixelRatio) || 1;
  // Keep HUD / controls clear of notches and the home indicator.
  SAFE_TOP = (info && info.safeArea && info.safeArea.top) ? info.safeArea.top : 0;
  SAFE_BOTTOM = (info && info.safeArea && info.safeArea.bottom && info.windowHeight)
    ? Math.max(0, info.windowHeight - info.safeArea.bottom)
    : 0;

  // The WeChat capsule (menu button) floats above the game canvas, so the HUD
  // must keep its right side free. Fall back to a synthetic rect when the API
  // is missing (older devtools / PC player).
  let r = null;
  try {
    if (wx.getMenuButtonBoundingClientRect) r = wx.getMenuButtonBoundingClientRect();
  } catch (e) {
    r = null;
  }
  const valid = r && r.width > 0 && r.height > 0 && r.top > 0 && r.left > 0;
  if (valid) {
    CAPSULE = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  } else {
    const top = SAFE_TOP + 4;
    CAPSULE = { left: VW - 7 - 87, top: top, right: VW - 7, bottom: top + 32, width: 87, height: 32 };
  }
}

refreshWindowMetrics();

const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');

function applyCanvasSize() {
  canvas.width = Math.floor(VW * DPR);
  canvas.height = Math.floor(VH * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

applyCanvasSize();

let state = null;
let layout = null;
let levelIndex = 0;
let playerTimer = 0;
let enemyStepCount = 0;
let deathTimer = 0;
let deathReason = '';
let heldDir = -1;
let activeTouch = -1;
let mode = 'select'; // 'select' = level picker, 'play' = inside a level
let selectLayout = null;
let attemptSteps = 0; // moves made in the current run, used for the star rating
let clearInfo = null; // { steps, stars, best, newBest } shown on the popup
let exitOpened = false; // door-open feedback fires once per run
let tutorialOn = false; // level 1 control hint, shown only on the first run
let rot2HintOn = false; // level 13 rotating-stone hint, shown only once

function computeLayout(st) {
  // Row 1 (title + subtitle) stays left of the capsule; row 2 (carrot counter
  // + restart) sits below the capsule so the system button never covers it.
  const titleY = Math.round((CAPSULE.top + CAPSULE.bottom) / 2) + 5;
  const subY = titleY + 16;
  const rowH = 36;
  const row2Y = Math.max(CAPSULE.bottom, subY) + 8;
  const hudH = Math.round(row2Y + rowH + 8);
  const textMaxW = Math.max(140, CAPSULE.left - HUD_PAD - 8);

  // The pad scales a little with the viewport so it can fill the lower band on
  // tall screens without shrinking below a comfortable touch target.
  const btn = Math.round(Math.min(BTN_MAX, Math.max(BTN_MIN, VW * 0.14)));
  const dpadW = btn * 3 + GAP * 2;
  const dpadX = Math.round((VW - dpadW) / 2);
  const bottomGap = Math.round(Math.min(28, Math.max(14, VH * 0.02)));
  const dpadY = VH - SAFE_BOTTOM - bottomGap - dpadW;

  function cell(cx, cy) {
    return {
      x: dpadX + cx * (btn + GAP),
      y: dpadY + cy * (btn + GAP),
      w: btn,
      h: btn
    };
  }

  // The hint pill sits right under the board instead of floating above the pad,
  // so the board and the controls read as one balanced block. Any leftover
  // height is biased upward into the sky, not into a dead band below the board.
  const hintH = 22;
  const hintGap = 14; // board bottom -> pill top
  const hintPad = 40; // pill bottom -> dpad top
  const boardTop = hudH + 12;
  const boardBottomLimit = dpadY - hintPad - hintH - hintGap;
  const availW = VW - 2 * BOARD_PAD;
  const availH = Math.max(120, boardBottomLimit - boardTop);
  const tile = Math.max(12, Math.floor(Math.min(availW / st.cols, availH / st.rows)));
  const boardW = tile * st.cols;
  const boardH = tile * st.rows;
  const boardY = Math.round(boardTop + Math.max(0, availH - boardH) * 0.78);
  const hintY = Math.round(boardY + boardH + hintGap + hintH / 2);

  return {
    vw: VW,
    vh: VH,
    dpr: DPR,
    hudTop: 0,
    hudH: hudH,
    hud: {
      titleY: titleY,
      subY: subY,
      textMaxW: textMaxW,
      countY: Math.round(row2Y + rowH / 2) + 5,
      countIconX: HUD_PAD + 11
    },
    hintY: hintY,
    tile: tile,
    boardX: Math.round((VW - boardW) / 2),
    boardY: boardY,
    boardW: boardW,
    boardH: boardH,
    restart: { x: VW - HUD_PAD - rowH, y: row2Y, w: rowH, h: rowH },
    menu: { x: VW - HUD_PAD - rowH * 2 - GAP, y: row2Y, w: rowH, h: rowH },
    sound: { x: VW - HUD_PAD - rowH * 3 - GAP * 2, y: row2Y, w: rowH, h: rowH },
    dpad: {
      up: cell(1, 0),
      left: cell(0, 1),
      right: cell(2, 1),
      down: cell(1, 2),
      area: { x: dpadX, y: dpadY, w: dpadW, h: dpadW }
    }
  };
}

// Level picker: all 30 levels in a wrapped grid sized to fit the screen.
function computeSelectLayout() {
  const top = Math.max(SAFE_TOP + 12, CAPSULE.bottom + 10);
  const titleY = top + 20;
  // The title card keeps a two-line header: game name and picker hint.
  const headings = 34;
  const cols = VW < 360 ? 4 : 5;
  const gap = 8;
  const rows = Math.ceil(LEVELS.length / cols);
  const areaTop = titleY + headings;
  const areaBottom = VH - SAFE_BOTTOM - 12;
  const availW = VW - 2 * HUD_PAD;
  const availH = Math.max(120, areaBottom - areaTop);
  let cell = Math.min((availW - (cols - 1) * gap) / cols, (availH - (rows - 1) * gap) / rows);
  cell = Math.max(26, Math.min(cell, 62));
  const gridW = cols * cell + (cols - 1) * gap;
  const gridH = rows * cell + (rows - 1) * gap;
  const gx = Math.round((VW - gridW) / 2);
  const gy = Math.round(areaTop + Math.max(0, (availH - gridH) / 2));
  const cells = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    cells.push({ x: gx + c * (cell + gap), y: gy + r * (cell + gap), w: cell, h: cell, index: i });
  }
  return { titleY: titleY, cols: cols, cell: cell, cells: cells };
}

function enterSelect() {
  dismissTutorial();
  mode = 'select';
  state = null;
  layout = null;
  selectLayout = computeSelectLayout();
  playerTimer = 0;
  deathTimer = 0;
  deathReason = '';
  heldDir = -1;
  activeTouch = -1;
}

// A resize can change the window size, the safe area, the capsule rect and the
// device pixel ratio. Rebuild the canvas and every layout derived from it, then
// drop the offscreen caches so they are repainted at the new size.
function handleResize() {
  refreshWindowMetrics();
  applyCanvasSize();
  if (mode === 'select') {
    selectLayout = computeSelectLayout();
  } else if (state) {
    layout = computeLayout(state);
  }
  render.invalidateCaches();
}

// Buttons shown on the clear / all-clear popup.
function overlayButtons(st) {
  const w = Math.min(VW - 64, 310);
  const h = w * 0.633;
  const cx = VW / 2;
  const cy = layout.boardY + layout.boardH / 2;
  const bw = Math.min(124, (w - 20) / 2);
  const bh = 40;
  const gap = 12;
  const totalW = bw * 2 + gap;
  const x0 = Math.round(cx - totalW / 2);
  const y = Math.round(cy + h * 0.5 + 12);
  const primaryNext = st.status !== 'allclear';
  return [
    { x: x0, y: y, w: bw, h: bh, action: primaryNext ? 'next' : 'restart', label: primaryNext ? '下一关' : '重新开始' },
    { x: x0 + bw + gap, y: y, w: bw, h: bh, action: 'select', label: '选关' }
  ];
}

function loadLevel(index) {
  // Leaving a level counts as having seen its one-time hint.
  dismissTutorial();
  levelIndex = index;
  state = engine.createLevel(LEVELS[index]);
  layout = computeLayout(state);
  playerTimer = 0;
  deathTimer = 0;
  deathReason = '';
  heldDir = -1;
  activeTouch = -1;
  mode = 'play';
  selectLayout = null;
  attemptSteps = 0;
  clearInfo = null;
  exitOpened = false;
  // The control hint only ever appears on the very first level 1 run.
  tutorialOn = index === 0 && !store.hasSeenTutorial();
  // Level 13 introduces rotating stones; explain the opening once.
  rot2HintOn = index === 12 && !store.hasSeenRot2Hint();
  enemyStepCount = 0;
  render.reset(state);
  audio.startBgm();
}

function dismissTutorial() {
  if (tutorialOn) {
    tutorialOn = false;
    store.markTutorialSeen();
  }
  if (rot2HintOn) {
    rot2HintOn = false;
    store.markRot2HintSeen();
  }
}

// Only the two low-frequency key events (death and level clear) use haptics.
// Walking, collecting carrots and opening the exit stay audio/visual only.
function vibrate(type) {
  if (audio.isMuted()) return;
  try {
    wx.vibrateShort({ type: type || 'light' });
  } catch (e) {
    // ignore on platforms without vibration support
  }
}

function kill(reason) {
  // The engine may have already flagged the player as dead (spike tile).
  if (state.status === 'clear' || state.status === 'allclear') return;
  state.status = 'dead';
  deathReason = reason;
  deathTimer = DEATH_DELAY_MS;
  audio.sfx('death');
  vibrate('heavy');
}

function pressDir(dir) {
  if (mode !== 'play' || !state || state.status !== 'playing') return;
  // The player is moving now, so the beginner hint has done its job.
  dismissTutorial();
  const p = state.player;
  p.held = dir;
  if (!p.sliding && p.belt < 0) p.dir = dir;
  heldDir = dir;
  // Start walking right away instead of waiting for the next tick.
  playerTimer = PLAYER_STEP_MS;
}

function releaseDir() {
  if (!state) return;
  const p = state.player;
  p.held = -1;
  heldDir = -1;
  if (!p.sliding && p.belt < 0) {
    p.walking = false;
    playerTimer = 0;
  }
}

function update(dt) {
  if (state.status === 'dead') {
    deathTimer -= dt;
    if (deathTimer <= 0) loadLevel(levelIndex);
    return;
  }
  if (state.status !== 'playing') return;

  const p = state.player;
  const riding = p.sliding || p.belt >= 0;

  if (riding || p.held >= 0) {
    playerTimer += dt;
    let guard = 0;
    while (guard++ < 10 && state.status === 'playing') {
      const stepMs = p.belt >= 0 ? BELT_STEP_MS : PLAYER_STEP_MS;
      if (playerTimer < stepMs) break;
      playerTimer -= stepMs;

      const result = engine.stepPlayer(state);
      const moved = result !== 'blocked' && result !== 'idle';
      if (moved) attemptSteps++;

      if (result === 'move' || result === 'slide') {
        audio.sfx('walk');
      }

      if (result === 'carrot') {
        render.spawnBurst(p.x, p.y);
        audio.sfx('carrot');
        if (!exitOpened && state.collected >= state.carrotTotal) {
          exitOpened = true;
          audio.sfx('door');
        }
      }
      if (state.status === 'playing' && (engine.playerCollides(state) || engine.playerCrossedEnemy(state))) {
        kill('enemy');
        return;
      }
      if (result === 'spike') {
        kill('spike');
        return;
      }
      if (result === 'clear') {
        audio.sfx('win');
        vibrate('heavy');
        const summary = store.recordClear(levelIndex, attemptSteps);
        clearInfo = {
          steps: attemptSteps,
          stars: summary.stars,
          best: summary.best,
          newBest: summary.newBest
        };
        if (levelIndex >= LEVELS.length - 1) state.status = 'allclear';
        return;
      }
      if (result === 'blocked' || result === 'idle') {
        playerTimer = 0;
        break;
      }

      // Patrols advance on a fixed player-step cadence, which keeps enemy
      // timing deterministic and lets the offline solver prove each level.
      if (moved && state.status === 'playing') {
        enemyStepCount++;
        if (enemyStepCount >= engine.ENEMY_MOVE_EVERY_STEPS) {
          enemyStepCount = 0;
          for (let i = 0; i < state.enemies.length; i++) {
            engine.stepEnemy(state, state.enemies[i]);
            if (engine.playerCollides(state) || engine.playerCrossedEnemy(state)) {
              kill('enemy');
              return;
            }
          }
        }
      }
    }
  } else {
    playerTimer = 0;
  }
}

function hitRect(r, x, y, pad) {
  const p = pad || 0;
  return x >= r.x - p && x <= r.x + r.w + p && y >= r.y - p && y <= r.y + r.h + p;
}

function dpadDirAt(x, y) {
  const dp = layout.dpad;
  if (hitRect(dp.up, x, y, 5)) return engine.DIR.UP;
  if (hitRect(dp.down, x, y, 5)) return engine.DIR.DOWN;
  if (hitRect(dp.left, x, y, 5)) return engine.DIR.LEFT;
  if (hitRect(dp.right, x, y, 5)) return engine.DIR.RIGHT;
  return -1;
}

function handleDown(x, y, id) {
  audio.startBgm();
  if (mode !== 'play' || !state || state.status !== 'playing') return;
  const dir = dpadDirAt(x, y);
  if (dir >= 0) {
    activeTouch = id;
    pressDir(dir);
    return;
  }
  if (hitRect(layout.restart, x, y, 2) || hitRect(layout.menu, x, y, 2) ||
    hitRect(layout.sound, x, y, 2)) {
    activeTouch = id;
  }
}

function handleMove(x, y, id) {
  if (mode !== 'play' || id !== activeTouch) return;
  if (!state || state.status !== 'playing') return;
  const dir = dpadDirAt(x, y);
  if (dir >= 0) {
    if (dir !== heldDir) pressDir(dir);
    return;
  }
  // The finger left the direction pad: treat it like a release so the player
  // stops on the next tile instead of walking forever.
  if (heldDir >= 0) releaseDir();
}

function handleUp(x, y, id) {
  if (id !== activeTouch) return;
  activeTouch = -1;
  releaseDir();
}

function handleTap(x, y) {
  // The first gesture also unlocks background music on mobile.
  audio.startBgm();
  if (mode === 'select') {
    const sel = selectLayout;
    if (!sel) return;
    for (let i = 0; i < sel.cells.length; i++) {
      if (hitRect(sel.cells[i], x, y, 0)) {
        loadLevel(sel.cells[i].index);
        return;
      }
    }
    return;
  }

  // The sound toggle stays reachable under the clear / dead overlays too.
  if (layout && layout.sound && hitRect(layout.sound, x, y, 2)) {
    audio.toggleMute();
    return;
  }

  if (state.status === 'clear' || state.status === 'allclear') {
    const btns = overlayButtons(state);
    if (hitRect(btns[0], x, y, 0)) {
      if (btns[0].action === 'next') {
        if (levelIndex < LEVELS.length - 1) loadLevel(levelIndex + 1);
      } else {
        loadLevel(0);
      }
      return;
    }
    if (hitRect(btns[1], x, y, 0)) {
      enterSelect();
    }
    return;
  }

  if (state.status !== 'playing') return;
  // Any interaction on the board dismisses the one-time hints.
  dismissTutorial();
  // Releasing a direction button is not an "advance" tap.
  if (layout.dpad && dpadDirAt(x, y) >= 0) return;
  if (hitRect(layout.menu, x, y, 2)) {
    enterSelect();
    return;
  }
  if (hitRect(layout.restart, x, y, 2)) {
    loadLevel(levelIndex);
    return;
  }
}

// Keyboard support for the devtools / PC player: hold WASD or arrow keys.
function keyDir(code) {
  if (code === 38 || code === 87) return engine.DIR.UP;
  if (code === 39 || code === 68) return engine.DIR.RIGHT;
  if (code === 40 || code === 83) return engine.DIR.DOWN;
  if (code === 37 || code === 65) return engine.DIR.LEFT;
  return -1;
}

if (wx.onKeyDown) {
  const keys = {};
  wx.onKeyDown(function (e) {
    if (keys[e.keyCode]) return; // ignore OS key repeat
    keys[e.keyCode] = 1;
    const dir = keyDir(e.keyCode);
    if (dir >= 0) pressDir(dir);
  });
  wx.onKeyUp(function (e) {
    delete keys[e.keyCode];
    const dir = keyDir(e.keyCode);
    if (dir >= 0 && heldDir === dir) releaseDir();
  });
}

let lastFrame = Date.now();

function loop() {
  try {
    const now = Date.now();
    let dt = now - lastFrame;
    lastFrame = now;
    if (dt < 0) dt = 0;
    if (dt > 60) dt = 60;

    if (mode === 'select') {
      render.drawSelect(ctx, { vw: VW, vh: VH, dpr: DPR }, selectLayout, {
        now: now,
        dt: dt,
        title: GAME_TITLE,
        totalLevels: LEVELS.length,
        progress: store.getProgress()
      });
    } else {
      update(dt);
      const ov = (state && (state.status === 'clear' || state.status === 'allclear'))
        ? overlayButtons(state) : null;
      render.draw(ctx, state, layout, {
        now: now,
        dt: dt,
        levelIndex: levelIndex,
        totalLevels: LEVELS.length,
        deathTimer: deathTimer,
        deathReason: deathReason,
        heldDir: heldDir,
        overlayButtons: ov,
        clear: clearInfo,
        muted: audio.isMuted(),
        tutorial: tutorialOn,
        rot2Hint: rot2HintOn
      });
    }
  } catch (err) {
    // A single bad frame must never stop the render loop. Keep the next frame
    // scheduled and surface the error for diagnostics.
    console.error('[carrot-path] frame error', err && err.stack ? err.stack : err);
  }

  requestAnimationFrame(loop);
}

store.load();
audio.init();
enterSelect();
input.bind({
  onDown: handleDown,
  onMove: handleMove,
  onUp: handleUp,
  onTap: handleTap
});
if (wx.onWindowResize) {
  try {
    wx.onWindowResize(function () { handleResize(); });
  } catch (e) {
    // Resizing is optional on older base libraries.
  }
}
// Route platform errors to the console so a production build can be diagnosed
// in the devtools / real-device log.
try {
  if (wx.onError) {
    wx.onError(function (err) {
      console.error('[carrot-path] error', err && err.stack ? err.stack : err);
    });
  }
  if (wx.onUnhandledRejection) {
    wx.onUnhandledRejection(function (res) {
      console.error('[carrot-path] unhandled rejection', res && res.reason ? res.reason : res);
    });
  }
} catch (e) {
  // Diagnostics are best effort.
}
requestAnimationFrame(loop);
