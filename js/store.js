// Persistent progress and user settings. Everything goes through
// wx.getStorageSync / wx.setStorageSync with safe fallbacks so the game still
// runs in environments where storage is unavailable.

const LEVELS = require('./levels.js');

const PROGRESS_KEY = 'carrot_path_progress';
const MUTE_KEY = 'carrot_path_mute';
const TUTORIAL_KEY = 'carrot_path_tutorial';
const ROT2_HINT_KEY = 'carrot_path_rot2_hint';

// Verified target steps per level. Finishing at or under the target earns
// three stars; the target never gates the ability to clear a level.
const PAR = [
  19, 26, 28, 62, 28, 36, 33, 25, 21, 35,
  18, 31, 35, 25, 28, 27, 39, 22, 29, 28,
  21, 28, 25, 27, 29, 22, 37, 67, 53, 57
];

let progress = null;
let muted = null;
let tutorialSeen = null;
let rot2HintSeen = null;

function readStorage(key, fallback) {
  try {
    if (typeof wx === 'undefined' || !wx.getStorageSync) return fallback;
    const value = wx.getStorageSync(key);
    if (value === '' || value === undefined || value === null) return fallback;
    return value;
  } catch (e) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    if (typeof wx !== 'undefined' && wx.setStorageSync) wx.setStorageSync(key, value);
  } catch (e) {
    // Storage is best effort; gameplay must continue without it.
  }
}

function blank() {
  const n = LEVELS.length;
  return { cleared: new Array(n).fill(false), best: new Array(n).fill(0) };
}

function normalize(raw) {
  const out = blank();
  if (!raw || typeof raw !== 'object') return out;
  for (let i = 0; i < out.cleared.length; i++) {
    out.cleared[i] = !!(raw.cleared && raw.cleared[i]);
    const best = raw.best ? Number(raw.best[i]) : 0;
    out.best[i] = best > 0 ? Math.floor(best) : 0;
  }
  return out;
}

function load() {
  if (progress) return progress;
  progress = normalize(readStorage(PROGRESS_KEY, null));
  return progress;
}

function getProgress() {
  return load();
}

function save() {
  writeStorage(PROGRESS_KEY, progress);
}

// 3 stars at or under par, 2 stars within 40% extra, otherwise 1 star.
function starsFor(index, steps) {
  const par = PAR[index] || 100;
  if (steps <= par) return 3;
  if (steps <= Math.ceil(par * 1.4)) return 2;
  return 1;
}

// Records a clear and returns the run summary plus the stored best.
function recordClear(index, steps) {
  const p = load();
  const prevBest = p.best[index] || 0;
  const firstClear = !p.cleared[index];
  p.cleared[index] = true;
  if (!prevBest || steps < prevBest) p.best[index] = steps;
  save();
  return {
    steps: steps,
    stars: starsFor(index, steps),
    best: p.best[index],
    bestStars: starsFor(index, p.best[index]),
    firstClear: firstClear,
    newBest: !prevBest || steps < prevBest
  };
}

function clearedCount() {
  const p = load();
  let n = 0;
  for (let i = 0; i < p.cleared.length; i++) if (p.cleared[i]) n++;
  return n;
}

function hasSeenTutorial() {
  if (tutorialSeen === null) tutorialSeen = !!readStorage(TUTORIAL_KEY, false);
  return tutorialSeen;
}

function markTutorialSeen() {
  if (tutorialSeen) return;
  tutorialSeen = true;
  writeStorage(TUTORIAL_KEY, true);
}

// One-time rotating-stone hint, shown the first time level 13 is entered.
function hasSeenRot2Hint() {
  if (rot2HintSeen === null) rot2HintSeen = !!readStorage(ROT2_HINT_KEY, false);
  return rot2HintSeen;
}

function markRot2HintSeen() {
  if (rot2HintSeen) return;
  rot2HintSeen = true;
  writeStorage(ROT2_HINT_KEY, true);
}

function isMuted() {
  if (muted === null) muted = !!readStorage(MUTE_KEY, false);
  return muted;
}

function setMuted(value) {
  muted = !!value;
  writeStorage(MUTE_KEY, muted);
  return muted;
}

module.exports = {
  PAR: PAR,
  load: load,
  getProgress: getProgress,
  starsFor: starsFor,
  recordClear: recordClear,
  clearedCount: clearedCount,
  hasSeenTutorial: hasSeenTutorial,
  markTutorialSeen: markTutorialSeen,
  hasSeenRot2Hint: hasSeenRot2Hint,
  markRot2HintSeen: markRot2HintSeen,
  isMuted: isMuted,
  setMuted: setMuted
};
