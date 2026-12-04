document.getElementById('yr').textContent = new Date().getFullYear();

var cards = document.querySelectorAll('.vid');
var active = null;

var YT_ID = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/;
cards.forEach(function (c) {
  c.dataset.idle = c.innerHTML;
  var m = (c.dataset.src || '').match(YT_ID);
  if (!m) return;
  // Thumbnail from the video ID: full-size image if it exists, otherwise the medium one
  var base = 'https://i.ytimg.com/vi/' + m[1] + '/';
  var img = new Image();
  img.onload = function () {
    c.style.backgroundImage = 'url("' + base + (img.naturalWidth > 200 ? 'maxresdefault' : 'mqdefault') + '.jpg")';
  };
  img.onerror = function () { c.style.backgroundImage = 'url("' + base + 'mqdefault.jpg")'; };
  img.src = base + 'maxresdefault.jpg';
});

// Only one player exists at a time: starting a card removes the player
// from the previous one, which stops its video and audio.
function reset(c) {
  c.innerHTML = c.dataset.idle;
}

function build(card) {
  var src = (card.dataset.src || '').trim();
  var title = card.dataset.title || 'Video';
  var yt = src.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  var vm = src.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  var el;
  if (!src || /REPLACE/.test(src)) {
    el = document.createElement('p');
    el.className = 'note';
    el.textContent = 'Video link not added yet.';
    return el;
  }
  if (yt || vm) {
    el = document.createElement('iframe');
    el.src = yt ? 'https://www.youtube.com/embed/' + yt[1] + '?autoplay=1&rel=0&playsinline=1'
                : 'https://player.vimeo.com/video/' + vm[1] + '?autoplay=1';
    el.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    el.allowFullscreen = true;
  } else {
    el = document.createElement('video');
    el.src = src;
    el.controls = true;
    el.autoplay = true;
    el.playsInline = true;
  }
  el.title = title;
  return el;
}

document.addEventListener('click', function (e) {
  var btn = e.target.closest('.play');
  if (!btn) return;
  var card = btn.closest('.vid');
  if (active && active !== card) reset(active);
  card.innerHTML = '';
  card.appendChild(build(card));
  active = card;
});

// Portfolio scroll scale: use CSS scroll-driven animation if the browser has it (class "sd"),
// otherwise a lightweight IntersectionObserver fallback (class "io"). Never both.
var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var native = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
if (!reduce) {
  if (native) {
    document.documentElement.classList.add('sd');
  } else if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('io');
    var steps = [];
    for (var i = 0; i <= 20; i++) steps.push(i / 20);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var p = Math.min(1, en.intersectionRatio / 0.6);
        en.target.style.setProperty('--s', (0.92 + 0.08 * p).toFixed(4));
        en.target.style.setProperty('--o', (0.55 + 0.45 * p).toFixed(4));
      });
    }, { threshold: steps });
    cards.forEach(function (c) { io.observe(c); });
  }
}
// Creators carousel: duplicate the profiles for a seamless belt, set layout and speed, start after photos load, pause when tab is hidden
var car = document.getElementById('creators');
var track = car.querySelector('.track');
var originals = [].slice.call(track.children);
var N = originals.length;
for (var rep = 0; rep < 2; rep++) {
  originals.forEach(function (slot) {
    var copy = slot.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.appendChild(copy);
  });
}
// Measures the carousel and sets the belt values in px (no CSS calc needed).
// The window is one profile wide (W = w), so:
// pitch = distance between profile starts = window + 30% of a profile = 1.3 * w
//   (the next profile enters at the right edge when the previous one is 30% out; the gap between profiles is 0.3 * w)
// speed in px/s is 47.6% of the original speed (80% x 0.7 x 0.85, the latest 15% slow-down), measured against a window of up to 560px
var SPEED_REF_WINDOW = 560;
function layout() {
  var W = car.clientWidth;
  var w = parseFloat(getComputedStyle(car).getPropertyValue('--w'));
  var pitch = W + 0.3 * w;
  var box = getComputedStyle(car.parentElement);
  var avail = car.parentElement.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight);
  var refW = Math.min(avail, SPEED_REF_WINDOW);
  var speed = 0.476 * (refW + w / 0.85) / 2.5;
  car.style.setProperty('--pitch', pitch.toFixed(2) + 'px');
  car.style.setProperty('--x0', (W - N * pitch).toFixed(2) + 'px');
  car.style.setProperty('--x1', (W - 2 * N * pitch).toFixed(2) + 'px');
  car.style.setProperty('--dur', (N * pitch / speed).toFixed(3) + 's');
}
layout();
if ('ResizeObserver' in window) {
  new ResizeObserver(layout).observe(car);
} else {
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
}
var cimgs = [].slice.call(car.querySelectorAll('img'));
var loaded = Promise.all(cimgs.map(function (im) {
  return new Promise(function (res) {
    if (im.complete || /REPLACE/.test(im.getAttribute('src'))) return res();
    im.addEventListener('load', res);
    im.addEventListener('error', res);
  });
}));
Promise.race([loaded, new Promise(function (res) { setTimeout(res, 4000); })]).then(function () {
  car.classList.add('ready');
});
document.addEventListener('visibilitychange', function () {
  car.classList.toggle('paused', document.hidden);
});
