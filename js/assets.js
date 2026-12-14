// Optional sprite loader. Textures are loaded asynchronously and the renderer
// falls back to its procedural art for any image that is not ready yet, so a
// slow or missing asset never breaks a frame.

const SPRITES = {
  bg: 'images/bg.png',
  panel: 'images/panel.png',
  bunny: 'images/bunny.png',
  bunny_up: 'images/bunny_up.png',
  bunny_left: 'images/bunny_left.png',
  bunny_right: 'images/bunny_right.png',
  grass: 'images/grass.png',
  hedge: 'images/hedge.png',
  slab: 'images/slab.png',
  spike: 'images/spike.png',
  door: 'images/door.png',
  door_open: 'images/door_open.png',
  carrot: 'images/carrot.png',
  arrow_up: 'images/arrow_up.png',
  arrow_down: 'images/arrow_down.png',
  arrow_left: 'images/arrow_left.png',
  arrow_right: 'images/arrow_right.png'
};

const images = {};

function makeImage() {
  if (typeof wx !== 'undefined' && wx.createImage) return wx.createImage();
  if (typeof Image !== 'undefined') return new Image();
  return null;
}

(function load() {
  const names = Object.keys(SPRITES);
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    const img = makeImage();
    if (!img) continue;
    img.onload = function () {
      images[name] = img;
    };
    img.onerror = function () {
      // Keep the procedural fallback for this texture.
    };
    img.src = SPRITES[name];
  }
})();

function img(name) {
  const im = images[name];
  return im && im.width > 0 ? im : null;
}

module.exports = { img: img };
