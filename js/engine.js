// Pure gameplay logic. No wx / canvas dependency so the same module can be
// unit checked offline by the level validator.

const TILE = {
  FLOOR: 0,
  WALL: 1,
  SPIKE: 2,
  ICE: 3,
  EXIT: 4,
  PASSAGE: 5, // one-way gate, all gates rotate after one is used
  BELT: 6, // conveyor, forces its own direction
  TRAP: 7, // slab that arms into spikes after the first crossing
  BUMP: 8, // block that can be raised or lowered by switches
  SWITCH: 9, // toggles every BUMP tile
  PLANK: 10, // wooden bridge that turns into a hole once crossed
  HOLE: 11, // impassable pit
  ROT2: 12, // two-state rotating stone (horizontal / vertical passage)
  ROT4: 13, // four-state rotating stone (corner block)
  CONV_BTN: 14, // button that reverses every conveyor
  ROT_BTN: 15, // button that turns every rotating stone clockwise
  KEY: 16, // coloured key pickup
  LOCK: 17 // coloured lock, passable once its key is held
};

// Colour bits for keys and locks (red / yellow / silver).
const KEY_RED = 1;
const KEY_YELLOW = 2;
const KEY_SILVER = 4;
const KEY_BITS = { Red: KEY_RED, Yellow: KEY_YELLOW, Silver: KEY_SILVER };

const DIR = { UP: 0, RIGHT: 1, DOWN: 2, LEFT: 3 };
// Enemies take one patrol step after this many player tile steps. Step-based
// pacing keeps patrol timing deterministic, so levels can be proven solvable.
const ENEMY_MOVE_EVERY_STEPS = 3;
const DIR_VEC = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0]
];
const OPPOSITE = [DIR.DOWN, DIR.LEFT, DIR.UP, DIR.RIGHT];

// Conveyors point one way; every button press flips the whole set.
function beltDir(state, i) {
  return state.dirs[i] ^ (state.convFlip ? 2 : 0);
}

// Rotating stones only accept an entry from their open sides. Each state is a
// 90-degree orientation, which gives these (state -> blocked approach) tables.
function rotEntryBlocked(tile, rotState, dir) {
  if (dir < 0) return false;
  if (tile === TILE.ROT2) {
    // state 1 = horizontal bar, state 2 = vertical bar
    return rotState === 1
      ? dir === DIR.UP || dir === DIR.DOWN
      : dir === DIR.LEFT || dir === DIR.RIGHT;
  }
  if (tile === TILE.ROT4) {
    if (rotState === 1) return dir === DIR.RIGHT || dir === DIR.DOWN;
    if (rotState === 2) return dir === DIR.LEFT || dir === DIR.DOWN;
    if (rotState === 3) return dir === DIR.LEFT || dir === DIR.UP;
    if (rotState === 4) return dir === DIR.RIGHT || dir === DIR.UP;
  }
  return false;
}

// Standing on a stone, only the opposite half of the directions may be used.
function rotExitBlocked(tile, rotState, dir) {
  if (dir < 0) return false;
  if (tile === TILE.ROT2) {
    return rotState === 1
      ? dir === DIR.UP || dir === DIR.DOWN
      : dir === DIR.LEFT || dir === DIR.RIGHT;
  }
  if (tile === TILE.ROT4) {
    if (rotState === 1) return dir === DIR.UP || dir === DIR.LEFT;
    if (rotState === 2) return dir === DIR.UP || dir === DIR.RIGHT;
    if (rotState === 3) return dir === DIR.DOWN || dir === DIR.RIGHT;
    if (rotState === 4) return dir === DIR.DOWN || dir === DIR.LEFT;
  }
  return false;
}

function turnStone(state, i) {
  const tile = state.tiles[i];
  if (tile === TILE.ROT2) {
    state.rotState[i] = state.rotState[i] === 1 ? 2 : 1;
  } else if (tile === TILE.ROT4) {
    state.rotState[i] = (state.rotState[i] % 4) + 1;
  }
}

function rotateAllStones(state) {
  for (let i = 0; i < state.tiles.length; i++) turnStone(state, i);
}

function toggleButtons(state, type) {
  for (let i = 0; i < state.tiles.length; i++) {
    if (state.tiles[i] === type) state.btnOn[i] = state.btnOn[i] ? 0 : 1;
  }
}


// Enemies only patrol plain ground so their behaviour stays readable.
function enemyWalkable(state, x, y) {
  if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return false;
  const tile = state.tiles[y * state.cols + x];
  return tile === TILE.FLOOR;
}

function canStepOn(state, x, y, dir) {
  if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return false;
  const i = y * state.cols + x;
  const tile = state.tiles[i];
  if (tile === TILE.WALL || tile === TILE.HOLE) return false;
  // Raised blocks are walls until a switch lowers them.
  if (tile === TILE.BUMP && state.bumpUp[i]) return false;
  // Locks are walls until the matching key has been picked up.
  if (tile === TILE.LOCK && (state.keysHeld & state.lockColor[i]) === 0) return false;
  // Buttons never block movement (movement is grid based and only the Wall
  // layer is solid). A hidden button simply cannot be pressed; stepping onto
  // it does nothing.
  // One-way gates accept a single entry direction.
  if (tile === TILE.PASSAGE) return dir >= 0 && state.dirs[i] === dir;
  // Rotating stones only open on two sides.
  if (tile === TILE.ROT2 || tile === TILE.ROT4) return !rotEntryBlocked(tile, state.rotState[i], dir);
  // Conveyors push one way, so they refuse entry against the flow.
  if (tile === TILE.BELT) return dir < 0 || beltDir(state, i) !== OPPOSITE[dir];
  // The exit is a passive sensor: the bunny may walk over it at any time.
  // stepPlayer() is what actually completes the level once all carrots are in.
  return true;
}

function playerCanEnter(state, x, y, dir) {
  return canStepOn(state, x, y, dir === undefined ? -1 : dir);
}

function createLevel(def) {
  const map = def.map;
  const rows = map.length;
  if (rows === 0) throw new Error('level "' + (def.name || '?') + '" has no rows');
  const cols = map[0].length;

  const state = {
    name: def.name || '',
    rows: rows,
    cols: cols,
    tiles: new Uint8Array(rows * cols),
    dirs: new Uint8Array(rows * cols),
    bumpUp: new Uint8Array(rows * cols),
    carrots: new Uint8Array(rows * cols),
    rotState: new Uint8Array(rows * cols),
    btnOn: new Uint8Array(rows * cols),
    keys: new Uint8Array(rows * cols),
    lockColor: new Uint8Array(rows * cols),
    keysHeld: 0,
    convFlip: 0,
    carrotTotal: 0,
    collected: 0,
    exitX: -1,
    exitY: -1,
    player: {
      x: 1,
      y: 1,
      prevX: 1,
      prevY: 1,
      dir: DIR.DOWN,
      held: -1,
      walking: false,
      sliding: false,
      belt: -1
    },
    enemies: [],
    status: 'playing'
  };

  function fail(msg) {
    throw new Error('level "' + (def.name || '?') + '" ' + msg);
  }

  for (let y = 0; y < rows; y++) {
    const line = map[y];
    if (line.length !== cols) {
      fail('row ' + y + ' width ' + line.length + ', expected ' + cols);
    }
    for (let x = 0; x < cols; x++) {
      const ch = line.charAt(x);
      const i = y * cols + x;
      if (ch === '#') {
        state.tiles[i] = TILE.WALL;
      } else if (ch === 'S') {
        state.tiles[i] = TILE.SPIKE;
      } else if (ch === 'I') {
        state.tiles[i] = TILE.ICE;
      } else if (ch === 'E') {
        state.tiles[i] = TILE.EXIT;
        state.exitX = x;
        state.exitY = y;
      } else if (ch === 'C') {
        state.carrots[i] = 1;
        state.carrotTotal++;
      } else if (ch === 'c') {
        // Carrot lying on ice: it never interrupts a slide.
        state.tiles[i] = TILE.ICE;
        state.carrots[i] = 1;
        state.carrotTotal++;
      } else if (ch === 't') {
        state.tiles[i] = TILE.TRAP;
      } else if (ch === 'B') {
        state.tiles[i] = TILE.BUMP;
        state.bumpUp[i] = 1;
      } else if (ch === 'b') {
        state.tiles[i] = TILE.SWITCH;
      } else if (ch === 'w') {
        state.tiles[i] = TILE.PLANK;
      } else if (ch === '^' || ch === '>' || ch === 'v' || ch === '<') {
        state.tiles[i] = TILE.PASSAGE;
        state.dirs[i] = ch === '^' ? DIR.UP : ch === '>' ? DIR.RIGHT : ch === 'v' ? DIR.DOWN : DIR.LEFT;
      } else if (ch === 'r' || ch === 'l' || ch === 'u' || ch === 'd') {
        state.tiles[i] = TILE.BELT;
        state.dirs[i] = ch === 'r' ? DIR.RIGHT : ch === 'l' ? DIR.LEFT : ch === 'd' ? DIR.DOWN : DIR.UP;
      } else if (ch === 'P') {
        state.player.x = x;
        state.player.y = y;
        state.player.prevX = x;
        state.player.prevY = y;
      } else if (ch === 'H' || ch === 'V') {
        // Enemy glyphs use uppercase so they never collide with the lowercase
        // one-way gate characters (notably 'v' = gate pointing down).
        state.enemies.push({
          x: x,
          y: y,
          prevX: x,
          prevY: y,
          dir: ch === 'H' ? DIR.RIGHT : DIR.DOWN,
          horizontal: ch === 'H',
          min: ch === 'H' ? x : y,
          max: ch === 'H' ? x : y
        });
      } else if (ch !== '.') {
        fail('unknown tile "' + ch + '" at ' + x + ',' + y);
      }
    }
  }

  // Mechanic objects sit on plain floor and are applied on top of the ASCII
  // map (conveyors are encoded as r/l/u/d in the map itself).
  const objects = def.objects || [];
  const usedObj = new Uint8Array(rows * cols);
  for (let k = 0; k < objects.length; k++) {
    const o = objects[k];
    if (o.x < 0 || o.y < 0 || o.x >= cols || o.y >= rows) {
      fail('object "' + o.t + '" at ' + o.x + ',' + o.y + ' is outside the board');
    }
    const i = o.y * cols + o.x;
    if (usedObj[i]) fail('two objects share tile ' + o.x + ',' + o.y);
    usedObj[i] = 1;
    if (state.tiles[i] !== TILE.FLOOR) {
      fail('object "' + o.t + '" overlaps a non-floor tile at ' + o.x + ',' + o.y);
    }
    if (o.t === 'convBtn') {
      state.tiles[i] = TILE.CONV_BTN;
      state.btnOn[i] = o.on === false ? 0 : 1;
    } else if (o.t === 'rotBtn') {
      state.tiles[i] = TILE.ROT_BTN;
      state.btnOn[i] = o.on === false ? 0 : 1;
    } else if (o.t === 'rot2') {
      state.tiles[i] = TILE.ROT2;
      state.rotState[i] = o.state === 'Y' ? 2 : 1;
    } else if (o.t === 'rot4') {
      state.tiles[i] = TILE.ROT4;
      state.rotState[i] = o.state >= 1 && o.state <= 4 ? o.state : 1;
    } else if (o.t === 'key') {
      if (!KEY_BITS[o.color]) fail('unknown key colour "' + o.color + '"');
      state.tiles[i] = TILE.KEY;
      state.keys[i] = KEY_BITS[o.color];
    } else if (o.t === 'lock') {
      if (!KEY_BITS[o.color]) fail('unknown lock colour "' + o.color + '"');
      state.tiles[i] = TILE.LOCK;
      state.lockColor[i] = KEY_BITS[o.color];
    } else {
      fail('unknown object type "' + o.t + '"');
    }
  }

  if (state.exitX < 0) fail('has no exit');
  if (state.carrotTotal === 0) fail('has no carrot');

  // Precompute ping-pong patrol bounds.
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.horizontal) {
      let min = e.x;
      let max = e.x;
      while (enemyWalkable(state, min - 1, e.y)) min--;
      while (enemyWalkable(state, max + 1, e.y)) max++;
      e.min = min;
      e.max = max;
      if (min === max) fail('enemy at ' + e.x + ',' + e.y + ' cannot patrol');
    } else {
      let min = e.y;
      let max = e.y;
      while (enemyWalkable(state, e.x, min - 1)) min--;
      while (enemyWalkable(state, e.x, max + 1)) max++;
      e.min = min;
      e.max = max;
      if (min === max) fail('enemy at ' + e.x + ',' + e.y + ' cannot patrol');
    }
  }

  return state;
}

function exitOpen(state) {
  return state.collected >= state.carrotTotal;
}

// Deep enough copy for offline search: typed arrays are cloned, entities are
// plain value objects.
function cloneState(state) {
  return {
    name: state.name,
    rows: state.rows,
    cols: state.cols,
    tiles: state.tiles.slice(),
    dirs: state.dirs.slice(),
    bumpUp: state.bumpUp.slice(),
    carrots: state.carrots.slice(),
    rotState: state.rotState.slice(),
    btnOn: state.btnOn.slice(),
    keys: state.keys.slice(),
    lockColor: state.lockColor.slice(),
    keysHeld: state.keysHeld,
    convFlip: state.convFlip,
    carrotTotal: state.carrotTotal,
    collected: state.collected,
    exitX: state.exitX,
    exitY: state.exitY,
    player: {
      x: state.player.x,
      y: state.player.y,
      prevX: state.player.prevX,
      prevY: state.player.prevY,
      dir: state.player.dir,
      held: state.player.held,
      walking: state.player.walking,
      sliding: state.player.sliding,
      belt: state.player.belt
    },
    enemies: state.enemies.map(function (e) {
      return {
        x: e.x,
        y: e.y,
        prevX: e.prevX,
        prevY: e.prevY,
        dir: e.dir,
        horizontal: e.horizontal,
        min: e.min,
        max: e.max
      };
    }),
    status: state.status
  };
}

// Advances the player one tile. Returns one of:
// 'idle' | 'blocked' | 'move' | 'slide' | 'carrot' | 'key' | 'trap' |
// 'rotate' | 'switch' | 'spike' | 'clear'
function stepPlayer(state) {
  const p = state.player;
  if (state.status !== 'playing') return 'idle';

  const onBelt = p.belt >= 0;
  const forced = onBelt || p.sliding;
  if (!forced && p.held < 0) {
    p.walking = false;
    return 'idle';
  }
  // Input owns the direction unless a belt or the ice is carrying us.
  const fromIdx = p.y * state.cols + p.x;
  if (onBelt) p.dir = beltDir(state, fromIdx);
  else if (!p.sliding) p.dir = p.held;

  // A rotating stone only allows leaving along its open sides.
  const fromTile = state.tiles[fromIdx];
  if (rotExitBlocked(fromTile, state.rotState[fromIdx], p.dir)) {
    p.walking = false;
    return 'blocked';
  }

  const vec = DIR_VEC[p.dir];
  const nx = p.x + vec[0];
  const ny = p.y + vec[1];

  if (!canStepOn(state, nx, ny, p.dir)) {
    p.walking = false;
    p.sliding = false;
    p.belt = -1;
    return 'blocked';
  }

  // A plank collapses behind the bunny, so it can only be crossed once.
  if (fromTile === TILE.PLANK) state.tiles[fromIdx] = TILE.HOLE;

  const wasRiding = forced;
  p.prevX = p.x;
  p.prevY = p.y;
  p.x = nx;
  p.y = ny;

  // Leaving a stone turns it 90 degrees clockwise.
  if (fromTile === TILE.ROT2 || fromTile === TILE.ROT4) turnStone(state, fromIdx);

  const i = p.y * state.cols + p.x;
  let event = wasRiding ? 'slide' : 'move';
  if (state.carrots[i]) {
    state.carrots[i] = 0;
    state.collected++;
    event = 'carrot';
  }

  const tile = state.tiles[i];

  if (tile === TILE.SPIKE) {
    state.status = 'dead';
    return 'spike';
  }
  if (tile === TILE.EXIT && state.collected >= state.carrotTotal) {
    state.status = 'clear';
    return 'clear';
  }

  if (tile === TILE.TRAP) {
    // First crossing leaves live spikes behind.
    state.tiles[i] = TILE.SPIKE;
    event = 'trap';
  } else if (tile === TILE.SWITCH) {
    for (let j = 0; j < state.tiles.length; j++) {
      if (state.tiles[j] === TILE.BUMP) state.bumpUp[j] = state.bumpUp[j] ? 0 : 1;
    }
    event = 'switch';
  } else if (tile === TILE.PASSAGE) {
    // Every gate turns 90 degrees clockwise after one is used.
    for (let j = 0; j < state.tiles.length; j++) {
      if (state.tiles[j] === TILE.PASSAGE) state.dirs[j] = (state.dirs[j] + 1) & 3;
    }
    event = 'rotate';
  } else if (tile === TILE.CONV_BTN) {
    // Only a visible button can be pressed; it reverses every conveyor and
    // flips the visibility of all conveyor buttons.
    if (state.btnOn[i]) {
      state.convFlip = state.convFlip ? 0 : 1;
      toggleButtons(state, TILE.CONV_BTN);
      event = 'switch';
    }
  } else if (tile === TILE.ROT_BTN) {
    if (state.btnOn[i]) {
      rotateAllStones(state);
      toggleButtons(state, TILE.ROT_BTN);
      event = 'rotate';
    }
  } else if (tile === TILE.KEY && state.keys[i]) {
    state.keysHeld |= state.keys[i];
    state.keys[i] = 0;
    // Clear the pickup tile so the renderer does not keep drawing a ghost key
    // (and so the static board cache is invalidated by the tile change).
    state.tiles[i] = TILE.FLOOR;
    event = 'key';
  }

  p.sliding = tile === TILE.ICE;
  p.belt = tile === TILE.BELT ? beltDir(state, i) : -1;

  if (tile === TILE.ICE || tile === TILE.BELT) {
    p.walking = true;
  } else {
    p.walking = p.held >= 0;
  }
  return event;
}

function stepEnemy(state, enemy) {
  let vec = DIR_VEC[enemy.dir];
  let nx = enemy.x + vec[0];
  let ny = enemy.y + vec[1];
  if (!enemyWalkable(state, nx, ny)) {
    enemy.dir = OPPOSITE[enemy.dir];
    vec = DIR_VEC[enemy.dir];
    nx = enemy.x + vec[0];
    ny = enemy.y + vec[1];
    if (!enemyWalkable(state, nx, ny)) return false;
  }
  enemy.prevX = enemy.x;
  enemy.prevY = enemy.y;
  enemy.x = nx;
  enemy.y = ny;
  return true;
}

function playerCollides(state) {
  const p = state.player;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.x === p.x && e.y === p.y) return true;
  }
  return false;
}

// Detects the rare "walked through each other" case when both actors moved
// during the same frame.
function playerCrossedEnemy(state) {
  const p = state.player;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.x === p.prevX && e.y === p.prevY && p.x === e.prevX && p.y === e.prevY) return true;
  }
  return false;
}

module.exports = {
  TILE: TILE,
  DIR: DIR,
  ENEMY_MOVE_EVERY_STEPS: ENEMY_MOVE_EVERY_STEPS,
  DIR_VEC: DIR_VEC,
  KEY_RED: KEY_RED,
  KEY_YELLOW: KEY_YELLOW,
  KEY_SILVER: KEY_SILVER,
  beltDir: beltDir,
  createLevel: createLevel,
  cloneState: cloneState,
  exitOpen: exitOpen,
  playerCanEnter: playerCanEnter,
  stepPlayer: stepPlayer,
  stepEnemy: stepEnemy,
  playerCollides: playerCollides,
  playerCrossedEnemy: playerCrossedEnemy
};
