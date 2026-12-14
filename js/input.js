// Touch forwarding for the on-screen direction pad. The game layer decides
// which button was hit; this module only tracks one active finger and turns a
// short, still press into a tap.

const TAP_MAX_MS = 400;
const TAP_MAX_DIST = 18;

function bind(handlers) {
  let activeId = null;
  let startX = 0;
  let startY = 0;
  let startTime = 0;

  function find(list, id) {
    if (!list) return null;
    for (let i = 0; i < list.length; i++) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  }

  wx.onTouchStart(function (e) {
    if (activeId !== null) return;
    const t = e.touches && e.touches[0];
    if (!t) return;
    activeId = t.identifier === undefined ? 0 : t.identifier;
    startX = t.clientX;
    startY = t.clientY;
    startTime = Date.now();
    handlers.onDown(startX, startY, activeId);
  });

  wx.onTouchMove(function (e) {
    if (activeId === null) return;
    // Only the tracked finger may steer the game. Never fall back to another
    // touch, otherwise a second finger can hijack or stop the active one.
    const t = find(e.touches, activeId);
    if (!t) return;
    handlers.onMove(t.clientX, t.clientY, activeId);
  });

  wx.onTouchEnd(function (e) {
    if (activeId === null) return;
    // Ignore the release of any finger other than the tracked one.
    const t = find(e.changedTouches, activeId);
    if (!t) return;
    const x = t.clientX;
    const y = t.clientY;
    const dist = Math.abs(x - startX) + Math.abs(y - startY);
    const id = activeId;
    activeId = null;
    handlers.onUp(x, y, id);
    if (Date.now() - startTime < TAP_MAX_MS && dist < TAP_MAX_DIST) handlers.onTap(x, y);
  });

  wx.onTouchCancel(function (e) {
    if (activeId === null) return;
    // Touch cancellation does not always carry an identifier; when it does,
    // make sure it is the finger we are tracking.
    if (e && e.changedTouches && !find(e.changedTouches, activeId)) return;
    const id = activeId;
    activeId = null;
    handlers.onUp(startX, startY, id);
  });
}

module.exports = {
  bind: bind
};
