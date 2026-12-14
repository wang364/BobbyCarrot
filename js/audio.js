// Sound effects are tiny WAV clips; the background track is a trimmed AAC
// file shipped in the package. All calls are guarded so platforms without
// audio never crash.

const store = require('./store.js');

const SFX = {
  walk: { file: 'audio/walk.wav', volume: 0.20 },
  carrot: { file: 'audio/carrot.wav', volume: 0.50 },
  death: { file: 'audio/death.wav', volume: 0.50 },
  door: { file: 'audio/door.wav', volume: 0.50 },
  win: { file: 'audio/win.wav', volume: 0.55 }
};

let contexts = {};
let bgm = null;
let bgmWanted = false;
let bgmPlaying = false;
let ready = false;
let muted = false;
// The app being in the background and an audio interruption (phone call,
// another app taking the audio focus) both suspend playback until they end.
let hidden = false;
let interrupted = false;

function createContext() {
  try {
    if (typeof wx !== 'undefined' && wx.createInnerAudioContext) return wx.createInnerAudioContext();
  } catch (e) {
    // Unsupported runtime.
  }
  return null;
}

function canPlayBgm() {
  return bgmWanted && !muted && !hidden && !interrupted;
}

function pauseBgm() {
  if (bgm) {
    try {
      bgm.pause();
    } catch (e) {
      // Playback is best effort.
    }
  }
  bgmPlaying = false;
}

function playBgmNow() {
  if (!canPlayBgm()) return false;
  const ctx = ensureBgm();
  if (!ctx) return false;
  try {
    ctx.play();
    // Optimistic; onPlay / onPause / onError correct the flag if the backend
    // reports a different state.
    bgmPlaying = true;
    return true;
  } catch (e) {
    bgmPlaying = false;
    return false;
  }
}

function resumeBgm() {
  if (!canPlayBgm() || bgmPlaying) return;
  playBgmNow();
}

function bindLifecycle() {
  if (typeof wx === 'undefined') return;
  function on(name, fn) {
    try {
      if (typeof wx[name] === 'function') wx[name](fn);
    } catch (e) {
      // Lifecycle hooks are optional.
    }
  }
  on('onHide', function () {
    hidden = true;
    pauseBgm();
  });
  on('onShow', function () {
    hidden = false;
    resumeBgm();
  });
  on('onAudioInterruptionBegin', function () {
    interrupted = true;
    pauseBgm();
  });
  on('onAudioInterruptionEnd', function () {
    interrupted = false;
    resumeBgm();
  });
}

function init() {
  if (ready) return;
  ready = true;
  muted = store.isMuted();
  bindLifecycle();
}

function ensureSfx(name) {
  let ctx = contexts[name];
  if (ctx) return ctx;
  const def = SFX[name];
  if (!def) return null;
  ctx = createContext();
  if (!ctx) return null;
  try {
    ctx.src = def.file;
    ctx.volume = def.volume;
    // Respect the system silent switch so audio and haptics stay consistent.
    ctx.obeyMuteSwitch = true;
  } catch (e) {
    return null;
  }
  contexts[name] = ctx;
  return ctx;
}

function ensureBgm() {
  if (bgm) return bgm;
  bgm = createContext();
  if (!bgm) return null;
  try {
    bgm.src = 'audio/bgm_wechat_full.m4a';
    bgm.loop = true;
    // Source peaks at 0 dBFS, so trim about 2.5 dB to avoid clipping on device.
    bgm.volume = 0.165;
    bgm.obeyMuteSwitch = true;
    if (bgm.onPlay) bgm.onPlay(function () { bgmPlaying = true; });
    if (bgm.onPause) bgm.onPause(function () { bgmPlaying = false; });
    if (bgm.onStop) bgm.onStop(function () { bgmPlaying = false; });
    if (bgm.onEnded) {
      bgm.onEnded(function () {
        bgmPlaying = false;
        if (canPlayBgm()) playBgmNow();
      });
    }
    if (bgm.onError) {
      // Never leave bgmPlaying stuck at true after a failed start; the next
      // gesture (or onShow) is then allowed to retry playback.
      bgm.onError(function () { bgmPlaying = false; });
    }
  } catch (e) {
    bgm = null;
  }
  return bgm;
}

function sfx(name) {
  if (muted) return;
  const ctx = ensureSfx(name);
  if (!ctx) return;
  try {
    ctx.stop();
    ctx.play();
  } catch (e) {
    // Playback is optional feedback.
  }
}

// BGM only starts after a user gesture, which keeps mobile autoplay policies
// happy. Repeated taps are cheap no-ops.
function startBgm() {
  bgmWanted = true;
  if (!canPlayBgm() || bgmPlaying) return;
  playBgmNow();
}

function toggleMute() {
  muted = !muted;
  store.setMuted(muted);
  if (muted) {
    pauseBgm();
  } else {
    resumeBgm();
  }
  return muted;
}

function isMuted() {
  return muted;
}

module.exports = {
  init: init,
  sfx: sfx,
  startBgm: startBgm,
  toggleMute: toggleMute,
  isMuted: isMuted
};
