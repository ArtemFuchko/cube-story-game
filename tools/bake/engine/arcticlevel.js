// World 16 «Арктика» (levels 76-80): background layers, tiles, snowball puzzles, freezing water, foes and the boss Walrus Giant.
// Same build as dinolevel.js: INK outline, bevelled blocks, light top bands, dark left sides. Feet at (x, y).
import { linGrad, radGrad, alpha } from '/engine/core.js';
import * as T from '/engine/toon.js';

export const INK = '#1c1420';
export const box = (g, x, y, w, h, fill, lw = 6) => { T.poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); T.ink(g, fill, lw); };
const fill = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const glow = (g, x, y, r, col, a = 0.8) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radGrad(g, x, y, 0, r, [alpha(col, a), alpha(col, 0)]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const rnd = s => { let v = s; return () => (v = (v * 9301 + 49297) % 233280) / 233280; };
export const bevPts = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]];
export const bev = (g, x, y, w, h, c, col, lw = 6) => { T.poly(g, bevPts(x, y, w, h, c)); T.ink(g, col, lw); };
export function shaded(g, pts, base, bands, lw = 6) {
  T.poly(g, pts); T.ink(g, base, lw);
  g.save(); T.poly(g, pts); g.clip(); for (const [x, y, w, h, c] of bands) fill(g, x, y, w, h, c); g.restore();
  T.poly(g, pts); T.ink(g, null, lw);
}
export function oct(g, x, y, r, fillc, lw = 6, ry = r) { const k = 0.41; T.poly(g, [[x - r * k, y - ry], [x + r * k, y - ry], [x + r, y - ry * k], [x + r, y + ry * k], [x + r * k, y + ry], [x - r * k, y + ry], [x - r, y + ry * k], [x - r, y - ry * k]]); T.ink(g, fillc, lw); }
function seg(g, a, b, w, col, lw = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  T.poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); T.ink(g, col, lw);
}
const shadow = (g, w) => { g.fillStyle = 'rgba(20,40,80,.25)'; g.fillRect(-w / 2, -6, w, 12); };

// ---------- palette: white snow, glacier blues, dark polar sea, warm orange only where heat is ----------
export const C = {
  snow: '#eef4fa', snowL: '#ffffff', snowD: '#c6d6e8', snowDD: '#9db2cc',
  ice: '#9ad8f0', iceL: '#d8f4ff', iceD: '#5aa8d4', iceDD: '#3a7aaa',
  berg: '#7cc8d8', bergL: '#c4eef4', bergD: '#4e9ab4',
  sea: '#24577e', seaL: '#4a86b0', seaD: '#173d5e',
  rock: '#5a6478', rockD: '#424a5c',
  warm: '#ff9a4a', warmL: '#ffd27a', warmD: '#c8582a' };

// ---------- background layers (v2: three depths, textured facets, many small moving things) ----------
// a cold blue haze over every far layer: white platforms and foes stay the brightest, most contrasted things on screen
export function dimBg(g, col = 'rgba(24,40,78,.34)') { g.save(); g.fillStyle = col; g.fillRect(0, 0, 1920, 1080); g.restore(); }
// polar evening: deep blue top, teal at the horizon, twinkling stars, the moon and the northern lights waving
export function arcticSky(g, t, h = 1080) {
  g.fillStyle = linGrad(g, 0, 0, 0, h, ['#1a2656', '#28467c', '#46729c', '#86b2c2']); g.fillRect(0, 0, 1920, h);
  const r = rnd(5);
  for (let i = 0; i < 60; i++) { const x = r() * 1920, y = r() * 420, sz = r() < 0.2 ? 7 : 4, tw = 0.5 + 0.5 * Math.sin(t * 3 + i); g.save(); g.globalAlpha = 0.3 + 0.6 * tw; fill(g, x, y, sz, sz, '#ffffff'); if (sz > 5) { fill(g, x - 5, y + 2, 17, 3, '#ffffff'); fill(g, x + 2, y - 5, 3, 17, '#ffffff'); } g.restore(); }
  // a square moon with craters behind the aurora
  glow(g, 1640, 150, 200, '#e8f4ff', 0.3); oct(g, 1640, 150, 56, '#e6eef8', 0); oct(g, 1622, 136, 12, '#c4d2e4', 0); oct(g, 1660, 168, 9, '#c4d2e4', 0); oct(g, 1652, 128, 6, '#c4d2e4', 0);
  for (const [y0, col, ph, amp] of [[150, '#5affb0', 0, 60], [230, '#4ad8e8', 1.7, 50], [110, '#b48aff', 3.2, 40]]) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let x = -40; x < 1960; x += 40) {
      const wave = Math.sin(x * 0.004 + t * 0.6 + ph) * amp + Math.sin(x * 0.011 + t * 1.1) * 18, y = y0 + wave, hh = 110 + Math.sin(x * 0.006 + t * 1.2 + ph) * 40;
      g.fillStyle = linGrad(g, 0, y - hh, 0, y + 30, [alpha(col, 0), alpha(col, 0.2), alpha(col, 0.03)]); g.fillRect(x, y - hh, 40, hh + 30);
      g.fillStyle = alpha(col, 0.18); g.fillRect(x, y + 18, 40, 6);
    }
    g.restore();
  }
}
// a faceted mountain: sunlit right face, shaded left face, snow cap with drips, ridge lines and rock bands
function mountain(g, x, w, base, py, px, c, l, d, rock) {
  T.poly(g, [[x, base], [px - 30, py], [px + 30, py], [x + w, base]]); T.ink(g, c, 0);
  T.poly(g, [[x, base], [px - 30, py], [px, py], [x + w * 0.4, base]]); T.ink(g, d, 0);
  for (let k = 1; k < 4; k++) { const yy = py + (base - py) * k / 4; T.line(g, [[px + 10 + k * 18, yy - 20], [px + 40 + k * 30, yy]], 4, rock); T.line(g, [[px - 40 - k * 24, yy], [px - 20 - k * 12, yy - 16]], 4, rock); }
  T.poly(g, [[px - 30, py], [px + 30, py], [px + 64, py + 50], [px + 40, py + 44], [px + 30, py + 66], [px + 10, py + 52], [px - 6, py + 70], [px - 20, py + 46], [px - 56, py + 54]]); T.ink(g, l, 0);
  T.poly(g, [[px - 30, py], [px, py], [px - 6, py + 70], [px - 20, py + 46], [px - 56, py + 54]]); T.ink(g, alpha('#8aa8c8', 0.6), 0);
}
// far: two rows of glacier mountains, a glacier tongue, then the sea with aurora reflections, floes, a bear, a whale and a narwhal
export function arcticFar(g, t, base = 760) {
  const rows = [[base - 330, '#6a8ab0', '#a4c0dc', '#56769c', '#5e7ea4', 13], [base - 210, '#7a9cbc', '#bcd4e8', '#6486ac', '#6e90b4', 29]];
  for (const [top, c, l, d, rock, seed] of rows) {
    const r = rnd(seed); let x = -120;
    while (x < 2000) { const w = 220 + r() * 260, hh = 80 + r() * 170, py = top - hh + 160, px = x + w * (0.35 + r() * 0.3); mountain(g, x, w, base, py, px, c, l, d, rock); x += w * 0.7 + r() * 60; }
  }
  // glacier tongue: a wide pale ice river flowing down into the sea with blue crevasses
  T.poly(g, [[560, base - 60], [640, base - 200], [760, base - 220], [860, base - 60]]); T.ink(g, '#b4d2e6', 0);
  for (const [a, b] of [[640, -150], [700, -120], [760, -170], [690, -90], [780, -100]]) T.line(g, [[a, base + b], [a + 26, base + b + 10]], 5, '#7aa4c4');
  fill(g, 0, base - 60, 1920, 400, '#2c5a80');
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let x = 0; x < 1920; x += 40) { const k = 0.5 + 0.5 * Math.sin(x * 0.01 + t * 0.8); fill(g, x, base - 54 + Math.sin(x * 0.03 + t) * 4, 30, 4, alpha('#5affb0', 0.12 * k)); }
  g.restore();
  for (let i = 0; i < 9; i++) { const y = base - 50 + i * 14, off = (t * (12 + i * 3) + i * 140) % 260; for (let x = -260 + off; x < 1920; x += 260) fill(g, x, y, 70 + (i % 3) * 20, 3, 'rgba(160,210,240,.35)'); }
  for (const [x0, y, w, sp] of [[200, base - 40, 160, 10], [900, base - 20, 220, 7], [1500, base - 46, 120, 12]]) {
    const x = ((x0 + t * sp) % 2200) - 140; bev(g, x, y, w, 18, 6, '#d6e6f2', 0); fill(g, x + 6, y + 14, w - 12, 6, '#8eb0cc'); fill(g, x + 10, y + 2, w * 0.4, 3, '#ffffff');
    fill(g, x - 6, y + 20, w + 12, 3, 'rgba(200,230,250,.4)');
  }
  // polar bear on the middle floe, walking slowly with it
  const bx = ((900 + t * 7) % 2200) - 140 + 90, by = base - 20, st = Math.sin(t * 4) * 3;
  g.save(); g.fillStyle = '#e4eef6';
  T.poly(g, [[bx - 46, by - 18], [bx - 40, by - 40], [bx + 20, by - 42], [bx + 34, by - 34], [bx + 52, by - 36], [bx + 56, by - 26], [bx + 34, by - 20]]); g.fill();
  for (const [a, s] of [[-38, 1], [-24, -1], [16, 1], [28, -1]]) fill(g, bx + a + s * st, by - 22, 9, 22, '#e4eef6');
  fill(g, bx + 50, by - 34, 5, 4, '#2a3450'); fill(g, bx + 40, by - 40, 6, 5, '#c8d6e4');
  g.restore();
  // a whale: back hump and a spout that puffs up every few seconds
  const wx = 1250, wy = base - 30, ph = (t * 0.35) % 1;
  T.poly(g, [[wx - 80, wy], [wx - 50, wy - 22], [wx + 40, wy - 26], [wx + 80, wy]]); T.ink(g, '#3a5672', 0); fill(g, wx - 40, wy - 20, 60, 4, '#5a7a96');
  if (ph < 0.4) { const k = ph / 0.4; g.save(); g.globalAlpha = 0.7 * (1 - k); for (const [a, b] of [[0, 0], [-16, -14], [16, -14]]) oct(g, wx + 10 + a * (1 + k), wy - 40 - k * 80 + b, 12 + k * 14, '#e0f0fa', 0); g.restore(); }
  // a narwhal jumping out of the sea now and then: a small arc with its long tusk
  const nk = (t * 0.25 + 0.5) % 1;
  if (nk < 0.3) { const p = nk / 0.3, nx = 380 + p * 140, ny = base - 40 - Math.sin(p * Math.PI) * 60; g.save(); g.translate(nx, ny); g.rotate(-0.8 + p * 1.6); T.poly(g, [[-30, -8], [20, -10], [30, 0], [20, 8], [-30, 6], [-44, -10], [-44, 10]]); T.ink(g, '#4a6a88', 0); T.line(g, [[30, -2], [64, -6]], 3, '#e8f0f8'); g.restore(); }
}
// iceberg for the mid layer: stepped facets, crevasses, a blue cave, icicles at the rim and foam at the waterline
function bgBerg(g, x, gy, w, h, seed, t) {
  const r = rnd(seed), pts = [[x, gy]];
  const n = 5; for (let i = 0; i < n; i++) { const px = x + w * (i + 0.5) / n; pts.push([px - w / n * 0.4, gy - h * (0.5 + r() * 0.5)], [px + w / n * 0.3, gy - h * (0.45 + r() * 0.5)]); }
  pts.push([x + w, gy]);
  T.poly(g, pts); T.ink(g, '#9cc6dc', 0);
  g.save(); T.poly(g, pts); g.clip();
  fill(g, x, gy - h, w * 0.3, h, '#7eacc6'); for (let k = 0; k < 4; k++) fill(g, x, gy - h + 30 + k * h * 0.22, w, 6, '#b8daea');
  for (const [a, b] of [[0.45, 0.3], [0.62, 0.5], [0.8, 0.35]]) T.line(g, [[x + w * a, gy - h * b], [x + w * a + 14, gy - h * b + 40], [x + w * a + 4, gy - h * b + 70]], 4, '#6c9cbc');
  T.poly(g, [[x + w * 0.5, gy], [x + w * 0.5, gy - 60], [x + w * 0.56, gy - 80], [x + w * 0.66, gy - 80], [x + w * 0.72, gy - 60], [x + w * 0.72, gy]]); T.ink(g, '#3e7aa0', 0);
  fill(g, x + w * 0.55, gy - 70, w * 0.04, 40, '#5aa0c8');
  g.restore();
  for (let k = 0; k < 6; k++) { const ix = x + 30 + k * (w - 60) / 5, ih = 14 + (k % 3) * 8; T.poly(g, [[ix - 6, gy - 30], [ix + 6, gy - 30], [ix, gy - 30 + ih]]); T.ink(g, '#c8e6f4', 0); }
  T.poly(g, [[x + 20, gy], [x + w - 20, gy], [x + w - 60, gy + 50], [x + 60, gy + 50]]); T.ink(g, '#3e7096', 0);
  for (let k = 0; k < 5; k++) { const fx = x + 20 + ((k * 70 + t * 20) % (w - 40)); fill(g, fx, gy - 4, 30, 5, 'rgba(230,245,255,.6)'); }
}
// igloo: snow-brick dome with shaded bricks, a warm door, a smoke puff from the vent hole, a sled and a fish rack beside it
function igloo(g, x, gy, s = 1, t = 0) {
  g.save(); g.translate(x, gy); g.scale(s, s);
  const rows = [[-130, 130, 0], [-120, 120, -46], [-100, 100, -92], [-70, 70, -134], [-32, 32, -168]];
  for (const [a, b, y] of rows) { box(g, a, y - 46, b - a, 46, '#e8f0f8', 4); fill(g, a + 3, y - 43, 14, 40, '#c4d4e4'); fill(g, a + 3, y - 10, b - a - 6, 7, '#d0dcea'); for (let k = a + 40; k < b - 10; k += 52) fill(g, k + (y % 2 ? 20 : 0), y - 44, 4, 42, '#b4c6da'); }
  box(g, -60, -76, 120, 76, '#d8e4f0', 4); box(g, -38, -64, 76, 64, '#3a2a30', 4);
  glow(g, 0, -30, 90, '#ffb060', 0.55); fill(g, -30, -56, 60, 56, '#8a5434'); fill(g, -30, -20, 60, 20, '#b06a3a');
  for (let i = 0; i < 3; i++) { const p = (t * 0.3 + i / 3) % 1; g.save(); g.globalAlpha = 0.5 * (1 - p); oct(g, 10 + Math.sin(p * 5) * 14, -220 - p * 140, 14 + p * 22, '#dde8f2', 0); g.restore(); }
  // sled: two curved runners and a slatted deck
  T.line(g, [[160, -6], [290, -6], [306, -24]], 6, '#7a4e26'); for (let k = 0; k < 4; k++) box(g, 168 + k * 30, -34, 24, 14, '#a8703a', 3); box(g, 170, -20, 6, 16, '#7a4e26', 2); box(g, 270, -20, 6, 16, '#7a4e26', 2);
  // fish rack: a pole frame with three fish hanging
  T.line(g, [[-230, 0], [-230, -120]], 6, '#7a4e26'); T.line(g, [[-160, 0], [-160, -120]], 6, '#7a4e26'); T.line(g, [[-240, -116], [-150, -116]], 6, '#7a4e26');
  for (const k of [-216, -196, -176]) { const sw = Math.sin(t * 2 + k) * 3; T.poly(g, [[k + sw, -112], [k + 8 + sw, -96], [k + sw, -66], [k - 8 + sw, -96]]); T.ink(g, '#8aa4bc', 3); }
  g.restore();
}
// gulls: small flapping wing shapes that cross the sky
function gulls(g, t) {
  for (const [x0, y0, k] of [[300, 360, 0], [380, 330, 1.4], [1100, 300, 2.6], [1180, 340, 0.8]]) {
    const x = ((x0 + t * 50) % 2100) - 90, y = y0 + Math.sin(t * 1.4 + k) * 10, f = Math.sin(t * 7 + k) * 9;
    T.line(g, [[x - 26, y - f], [x - 8, y + 2], [x, y], [x + 8, y + 2], [x + 26, y - f]], 5, 'rgba(230,240,250,.7)');
  }
}
// falling snow: small squares drifting down and sideways
export function snowfall(g, t, a = 0.7) {
  const r = rnd(77);
  g.save(); g.globalAlpha = a;
  for (let i = 0; i < 70; i++) { const x0 = r() * 1920, sp = 30 + r() * 50, sz = 4 + r() * 6, y = (r() * 1080 + t * sp) % 1100 - 10, x = (x0 + Math.sin(t + i) * 30 + t * 12) % 1920; fill(g, x, y, sz, sz, '#ffffff'); }
  g.restore();
}
// near layer: pressure ridges (hummocks) of stacked ice slabs, frosted spikes and drifts that sparkle
function hummock(g, x, gy, w, hh, seed, t) {
  const r = rnd(seed);
  T.poly(g, [[x, gy + 20], [x + w * 0.2, gy - hh], [x + w * 0.7, gy - hh - 8], [x + w, gy + 20]]); T.ink(g, '#c8d8e8', 0);
  fill(g, x + w * 0.2, gy - hh, w * 0.5, 6, '#e8f2fa');
  for (let k = 0; k < 3; k++) { const sx = x + w * (0.2 + r() * 0.5), sw = 26 + r() * 20; g.save(); g.translate(sx, gy - hh * 0.6); g.rotate((r() - 0.5) * 0.8); shaded(g, [[-sw / 2, -14], [sw / 2, -14], [sw / 2, 14], [-sw / 2, 14]], '#a8cce0', [[-sw / 2, -14, sw, 5, '#d8eef8']], 0); g.restore(); }
  for (let k = 0; k < 3; k++) { const p = 0.5 + 0.5 * Math.sin(t * 4 + seed + k * 2); if (p > 0.7) { const sx = x + w * (0.25 + k * 0.2), sy = gy - hh + 6; fill(g, sx - 6, sy, 14, 2, '#ffffff'); fill(g, sx, sy - 6, 2, 14, '#ffffff'); } }
}
export function arcticMid(g, t, groundY) {
  arcticFar(g, t, groundY - 60);
  gulls(g, t);
  bgBerg(g, 60, groundY - 40, 380, 260, 3, t); bgBerg(g, 1480, groundY - 30, 420, 320, 9, t);
  igloo(g, 900, groundY - 10, 0.9, t);
  const r = rnd(41);
  for (let x = -60; x < 1980; x += 160 + r() * 120) { const w = 140 + r() * 120, hh = 30 + r() * 30; hummock(g, x, groundY, w, hh, (x | 0) + 7, t); }
  for (const [x, hh] of [[480, 90], [520, 60], [1300, 110], [1350, 70], [1770, 80]]) { T.poly(g, [[x - 26, groundY], [x - 6, groundY - hh], [x + 10, groundY - hh + 10], [x + 26, groundY]]); T.ink(g, '#9cc8e0', 0); fill(g, x - 6, groundY - hh + 4, 6, hh - 10, '#d0ecf8'); fill(g, x + 4, groundY - hh * 0.5, 8, hh * 0.4, '#7aaccc'); }
  dimBg(g);
}

// ---------- tiles (96 px at scale 1, v2: layered snow with sparkles and tracks, glassy ice with cracks and bubbles) ----------
// the ball grows on snow, not on ice
function sparkle(g, x, y, t, ph) { const k = 0.5 + 0.5 * Math.sin(t * 5 + ph); if (k < 0.6) return; fill(g, x - 5, y - 1, 12, 3, '#ffffff'); fill(g, x - 1, y - 5, 3, 12, '#ffffff'); }
export function tile(g, kind, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const S = 96, lw = 5;
  const packed = () => {
    box(g, 0, 0, S, S, C.snowD, lw); fill(g, 3, 3, 8, S - 6, C.snowDD); fill(g, 3, S - 10, S - 6, 7, C.snowDD);
    // compressed snow layers: wavy bands, a buried pebble, a few crystals
    for (const yy of [34, 62]) { T.line(g, [[3, yy], [30, yy - 4], [60, yy + 2], [93, yy - 3]], 4, '#b0c4da'); T.line(g, [[3, yy + 6], [30, yy + 2], [60, yy + 8], [93, yy + 3]], 3, '#dbe6f2'); }
    if ((x / 96 | 0) % 3 === 0) { box(g, 62, 74, 12, 9, '#7a8aa0', 2); fill(g, 64, 75, 5, 3, '#a4b2c4'); }
    for (const [a, b] of [[22, 48], [78, 22], [40, 82]]) flake(g, a, b, 4, '#e8f0f8');
  };
  const glacier = () => {
    box(g, 0, 0, S, S, C.ice, lw); fill(g, 3, 3, 8, S - 6, C.iceD); fill(g, 3, S - 12, S - 6, 9, C.iceD); fill(g, 85, 3, 8, S - 6, '#b4e4f6');
    // deep crack with a light edge, glare streaks, trapped air bubbles of three sizes
    T.line(g, [[60, 3], [52, 30], [66, 48], [58, 70]], 4, C.iceDD); T.line(g, [[63, 3], [55, 30], [69, 48], [61, 70]], 2, C.iceL);
    T.line(g, [[16, 18], [40, 42]], 5, C.iceL); T.line(g, [[22, 14], [30, 22]], 3, '#ffffff');
    for (const [a, b, r] of [[26, 66, 5], [40, 78, 3], [76, 74, 4], [18, 52, 2]]) { box(g, a - r, b - r, r * 2, r * 2, '#c4ecfa', 2); fill(g, a - r + 1, b - r + 1, 2, 2, '#ffffff'); }
  };
  if (kind === 'snowTop') {
    packed(); T.poly(g, [[0, 0], [S, 0], [S, 26], [80, 30], [62, 24], [40, 32], [18, 26], [0, 30]]); T.ink(g, C.snow, lw);
    fill(g, 3, 3, S - 6, 6, C.snowL); fill(g, 30, 12, 18, 4, '#dbe6f2'); fill(g, 66, 10, 14, 4, '#dbe6f2');
    // little footprints pressed into the crust and two twinkles
    for (const [a, b] of [[12, 14], [24, 18]]) { box(g, a, b, 8, 6, '#c6d6e8', 0); fill(g, a + 1, b - 4, 2, 2, '#c6d6e8'); fill(g, a + 5, b - 4, 2, 2, '#c6d6e8'); }
    sparkle(g, 52, 8, t, x * 0.01); sparkle(g, 84, 14, t, x * 0.01 + 2);
  } else if (kind === 'snow') packed();
  else if (kind === 'iceTop') {
    glacier(); box(g, 0, 0, S, 18, C.iceL, lw); fill(g, 10, 5, 28, 4, '#ffffff'); fill(g, 54, 5, 14, 4, '#ffffff'); fill(g, 3, 14, S - 6, 3, '#9ad8f0');
    for (const a of [8, 40, 74]) { T.poly(g, [[a, 18], [a + 10, 18], [a + 5, 30]]); T.ink(g, C.iceL, 3); }
    const k = (t * 0.6) % 1; g.save(); g.globalAlpha = 0.8; fill(g, -10 + k * 110, 4, 10, 10, '#ffffff'); g.restore();
  } else if (kind === 'ice') glacier();
  else if (kind === 'bergTop' || kind === 'berg') {
    // iceberg body: teal-blue, wavy strata, a frozen fish shadow, crack; the top tile has a snow crown with drips
    box(g, 0, 0, S, S, C.berg, lw); fill(g, 3, 3, 10, S - 6, C.bergD); fill(g, 83, 3, 10, S - 6, '#9cdce8');
    for (const yy of [34, 66]) { T.line(g, [[3, yy], [30, yy + 4], [60, yy - 2], [93, yy + 3]], 6, C.bergL); T.line(g, [[3, yy + 7], [30, yy + 11], [60, yy + 5], [93, yy + 10]], 3, C.bergD); }
    if ((x / 96 | 0) % 3 === 1) { T.poly(g, [[34, 50], [58, 46], [66, 52], [58, 58], [34, 54], [26, 46], [26, 58]]); T.ink(g, 'rgba(40,90,120,.4)', 0); }
    T.line(g, [[20, 70], [30, 84], [24, 93]], 3, C.bergD);
    if (kind === 'bergTop') { T.poly(g, [[0, 0], [S, 0], [S, 22], [74, 26], [50, 18], [24, 28], [0, 22]]); T.ink(g, C.snow, lw); fill(g, 3, 3, S - 6, 5, C.snowL); for (const a of [20, 70]) { box(g, a, 22, 6, 10, C.snow, 2); } sparkle(g, 40, 10, t, x * 0.02); }
  } else if (kind === 'shelf') {
    // thin ice shelf: half a tile high, facets on the front, icicles under it so it reads as hanging
    shaded(g, [[0, 0], [S, 0], [S, 38], [0, 38]], C.ice, [[0, 0, S, 10, C.iceL], [0, 28, S, 10, C.iceD], [0, 0, 8, 38, C.iceD]], lw);
    T.line(g, [[30, 10], [40, 28]], 3, C.iceL); T.line(g, [[66, 8], [72, 20]], 3, C.iceL);
    fill(g, 0, -4, S, 8, C.snow); fill(g, 0, -4, S, 3, C.snowL);
    for (const [a, h] of [[12, 22], [40, 14], [70, 26]]) { T.poly(g, [[a, 38], [a + 16, 38], [a + 8, 38 + h]]); T.ink(g, C.iceL, 3); fill(g, a + 4, 40, 3, h * 0.5, '#ffffff'); }
  } else if (kind === 'water') {
    // seamless polar sea: no outline; wave crests drift, aurora glints flicker on the surface
    fill(g, 0, 0, S, S, C.sea); fill(g, 0, 0, S, 10, C.seaL); fill(g, 0, 10, S, 4, '#3a74a0'); fill(g, 0, 60, S, S - 60, '#1e4c72');
    const w = (t * 20) % S; for (const [a, c] of [[8, 34], [52, 58], [20, 80]]) { fill(g, (a + w) % S, c, 26, 4, 'rgba(140,200,240,.5)'); }
    const gl = 0.5 + 0.5 * Math.sin(t * 3 + x * 0.05); fill(g, (40 + w * 2) % S, 22, 14, 3, alpha('#5affb0', 0.35 * gl));
    for (const a of [0, 32, 64]) { T.poly(g, [[a + ((w * 0.5) % 32), 0], [a + 16 + ((w * 0.5) % 32), -6], [a + 32 + ((w * 0.5) % 32), 0]]); T.ink(g, C.seaL, 0); }
  } else if (kind === 'plate' || kind === 'platePressed') {
    // pressure plate on snow: a carved blue stone slab with a snowflake; pressed = sunk and glowing
    packed(); T.poly(g, [[0, 0], [S, 0], [S, 20], [0, 20]]); T.ink(g, C.snow, lw);
    const down = kind === 'platePressed' ? 10 : 0;
    if (down) glow(g, 48, 0, 70, '#7af0ff', 0.6);
    shaded(g, bevPts(10, -14 + down, 76, 20, 6), down ? '#7ae4f4' : '#5a8ab0', [[10, -14 + down, 76, 5, down ? '#c4f8ff' : '#8ab4d4'], [10, 0 + down, 76, 6, down ? '#4ac0d4' : '#3e6a90']], 4);
    flake(g, 48, -4 + down, 7, '#ffffff'); for (const a of [18, 74]) fill(g, a, -8 + down, 4, 4, '#2a4a6a');
  } else if (kind === 'vent') {
    // warm vent: dark stone with cracks, a glowing orange split; the heat shimmer is drawn by heatWaves()
    box(g, 0, 0, S, S, C.rock, lw); fill(g, 3, 3, 8, S - 6, C.rockD); fill(g, 3, 3, S - 6, 8, '#6e7a90');
    T.line(g, [[16, 40], [30, 60], [22, 84]], 3, C.rockD); T.line(g, [[70, 50], [80, 70]], 3, C.rockD);
    T.poly(g, [[30, 0], [66, 0], [58, 12], [62, 26], [38, 26], [42, 12]]); T.ink(g, C.warm, 4); fill(g, 44, 4, 10, 16, C.warmL);
    glow(g, 48, 0, 70, C.warm, 0.4);
  }
  g.restore();
}
// six-armed square snowflake mark
export function flake(g, x, y, r, col) { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; T.line(g, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 3, col); } }
export function heatWaves(g, x, y, t, h = 220) {
  for (let i = 0; i < 3; i++) {
    const pts = []; for (let k = 0; k <= 8; k++) { const yy = y - k * h / 8; pts.push([x + (i - 1) * 26 + Math.sin(t * 5 + k + i * 2) * 8, yy]); }
    g.save(); g.globalAlpha = 0.45; T.line(g, pts, 6, '#ffb070'); g.restore();
  }
}

// ---------- snowball (levels 76, 78, 80, v2): r is its radius, the ball rests on (x, y); spin turns the clumps as it rolls ----------
export function snowball(g, x, y, r, spin = 0, o = {}) {
  const { melt = 0, t = 0 } = o;
  g.save(); g.translate(x, y - r);
  g.fillStyle = 'rgba(20,40,80,.25)'; g.fillRect(-r * 0.8, r - 6, r * 1.6, 12);
  g.save(); g.rotate(spin);
  oct(g, 0, 0, r, C.snow, Math.max(4, r * 0.08));
  g.save(); oct(g, 0, 0, r, null, 0); g.clip();
  fill(g, -r, -r, r * 0.34, r * 2, C.snowD); fill(g, -r, r * 0.45, r * 2, r * 0.6, C.snowD); fill(g, -r, r * 0.8, r * 2, r * 0.3, C.snowDD);
  // packed-snow clumps: soft white bumps with a thin blue shade under each; twigs and pebbles picked up while rolling
  for (const [a, b, w] of [[-0.5, -0.55, 0.38], [0.15, -0.2, 0.32], [-0.25, 0.2, 0.3], [0.4, 0.38, 0.24], [-0.7, 0.05, 0.2]]) { fill(g, a * r, (b + w * 0.6) * r, w * r, w * r * 0.16, '#dbe6f2'); bev(g, a * r, b * r, w * r, w * r * 0.6, w * r * 0.2, '#ffffff', 0); }
  if (r > 40) { T.line(g, [[r * 0.1, r * 0.55], [r * 0.38, r * 0.4], [r * 0.46, r * 0.46]], 4, '#7a4e26'); box(g, -r * 0.42, r * 0.5, r * 0.12, r * 0.09, '#7a8aa0', 2); }
  T.line(g, [[-r * 0.2, -r * 0.8], [-r * 0.05, -r * 0.55], [-r * 0.18, -r * 0.4]], 3, C.snowDD);
  g.restore();
  g.restore();
  fill(g, -r * 0.5, -r * 0.72, r * 0.3, r * 0.14, '#ffffff'); fill(g, -r * 0.58, -r * 0.5, r * 0.1, r * 0.1, '#ffffff');
  if (r > 30) { const k = 0.5 + 0.5 * Math.sin(t * 5 + x * 0.01); if (k > 0.5) { fill(g, r * 0.3 - 6, -r * 0.5, 14, 3, '#ffffff'); fill(g, r * 0.3, -r * 0.5 - 6, 3, 14, '#ffffff'); } }
  if (melt) for (let i = 0; i < 4; i++) { const k = (t * 1.4 + i / 4) % 1; g.save(); g.globalAlpha = 1 - k; T.poly(g, [[-r * 0.6 + i * r * 0.4, r * 0.4 + k * r * 0.5], [-r * 0.6 + i * r * 0.4 + 6, r * 0.4 + k * r * 0.5 + 10], [-r * 0.6 + i * r * 0.4 - 6, r * 0.4 + k * r * 0.5 + 10]]); T.ink(g, '#a8e0ff', 2); g.restore(); }
  g.restore();
}
// trail of pressed snow behind a rolling ball: shows it is growing as it rolls
export function rollTrail(g, x0, x1, y) { for (let x = x0; x < x1; x += 30) { fill(g, x, y - 6, 20, 6, '#9db2cc'); fill(g, x + 2, y - 6, 16, 2, '#7a90ac'); } }
// small thrown snowball with a puff trail
export function shot(g, x, y, dir = 1) {
  for (let i = 1; i <= 4; i++) { g.save(); g.globalAlpha = 0.5 - i * 0.1; oct(g, x - dir * i * 22, y + i * 3, 12 - i * 2, '#ffffff', 0); g.restore(); }
  oct(g, x, y, 14, C.snowL, 4); fill(g, x - 10, y + 2, 20, 6, C.snowD); fill(g, x - 6, y - 8, 6, 4, '#ffffff');
}
// frost burst where a snowball hits: a ring of ice spikes and sparkles
export function frostBurst(g, x, y, k) {
  for (let i = 0; i < 8; i++) { const a = -Math.PI + i * Math.PI / 7, L = 30 + k * 60; T.poly(g, [[x + Math.cos(a) * 10, y + Math.sin(a) * 6], [x + Math.cos(a) * L, y + Math.sin(a) * L * 0.6], [x + Math.cos(a + 0.12) * 14, y + Math.sin(a + 0.12) * 8]]); T.ink(g, C.iceL, 3); }
  glow(g, x, y, 90, '#c8f4ff', 0.5); for (const [a, b] of [[-40, -30], [36, -46], [10, -70]]) flake(g, x + a, y + b, 8, '#ffffff');
}
// a floe: w wide, melt 0..1 (0 = fresh, 1 = gone). Faceted edge, frost flowers, it shrinks, cracks, drips, then sinks.
export function floe(g, x, y, w, melt = 0, t = 0) {
  const k = Math.min(1, melt), ww = w * (1 - k * 0.45), x0 = x + (w - ww) / 2, sink = k > 0.75 ? (k - 0.75) * 40 : 0;
  g.save(); g.translate(0, sink);
  const top = k < 0.5 ? C.iceL : '#a8d4ea', body = k < 0.5 ? C.ice : '#7ab4d4';
  shaded(g, [[x0, y], [x0 + ww, y], [x0 + ww - 8, y + 34], [x0 + 8, y + 34]], body, [[x0, y, ww, 10, top], [x0, y + 24, ww, 10, C.iceD], [x0, y, 10, 34, C.iceD]], 5);
  fill(g, x0 + 6, y - 4, ww - 12, 6, C.snow); fill(g, x0 + 10, y + 14, ww * 0.3, 3, '#ffffff');
  if (k < 0.3) { flake(g, x0 + ww * 0.3, y + 18, 7, '#ffffff'); flake(g, x0 + ww * 0.7, y + 18, 6, '#ffffff'); }
  if (k > 0.35) { T.line(g, [[x0 + ww * 0.4, y], [x0 + ww * 0.5, y + 18], [x0 + ww * 0.42, y + 34]], 4, INK); for (let i = 0; i < 3; i++) { const p = (t * 1.5 + i / 3) % 1; g.save(); g.globalAlpha = 1 - p; box(g, x0 + 16 + i * (ww - 32) / 2, y + 36 + p * 30, 6, 10, '#a8e0ff', 2); g.restore(); } }
  g.restore();
  for (let i = 0; i < 2; i++) { const p = (t * 0.8 + i / 2) % 1; g.save(); g.globalAlpha = 0.5 * (1 - p); g.strokeStyle = '#a8d8f0'; g.lineWidth = 3; g.strokeRect(x0 - p * 30, y + 30, ww + p * 60, 6); g.restore(); }
}

// ---------- puzzle props (level 76, v2) ----------
// ice gate: tall faceted ice bars in a carved stone frame with rivets; open 0..1 slides the bars up into the frame
export function gate(g, x, y, h, open = 0) {
  shaded(g, [[x - 20, y - h - 30], [x + 116, y - h - 30], [x + 116, y - h + 4], [x - 20, y - h + 4]], C.rock, [[x - 20, y - h - 30, 136, 8, '#7a869c'], [x - 20, y - h - 6, 136, 10, C.rockD]], 5);
  for (const a of [-8, 104]) box(g, x + a - 5, y - h - 22, 10, 10, '#a8b0c0', 3);
  T.line(g, [[x + 4, y - h - 20], [x + 14, y - h - 8]], 3, C.rockD);
  flake(g, x + 48, y - h - 13, 9, '#7ae4f4'); glow(g, x + 48, y - h - 13, 30, '#7ae4f4', 0.4);
  for (const a of [-20, 106]) { shaded(g, [[x + a, y - h + 4], [x + a + 10, y - h + 4], [x + a + 10, y], [x + a, y]], C.rock, [[x + a, y - h, 4, h, C.rockD]], 4); }
  g.save(); g.beginPath(); g.rect(x - 10, y - h + 4, 116, h); g.clip();
  for (let k = 0; k < 4; k++) { const bx = x + 2 + k * 26, top = y - h + 4 - open * h; shaded(g, [[bx, top], [bx + 18, top], [bx + 18, top + h - 8], [bx + 9, top + h], [bx, top + h - 8]], C.ice, [[bx, top, 6, h, C.iceL], [bx + 13, top, 5, h, C.iceD]], 4); for (const f of [0.3, 0.6]) T.line(g, [[bx + 3, top + h * f], [bx + 15, top + h * f + 8]], 2, C.iceDD); }
  g.restore();
}
// icicle hanging from an ice ceiling; state: 'hang' | 'fall' (tilted, shaking lines) | 'bridge' (lies across a gap, flat top to walk)
export function icicle(g, x, y, len = 260, state = 'hang') {
  g.save(); g.translate(x, y);
  if (state === 'bridge') {
    shaded(g, [[0, 0], [len - 40, 0], [len, 18], [len - 40, 38], [0, 38]], C.ice, [[0, 0, len, 10, C.iceL], [0, 28, len, 10, C.iceD]], 5);
    fill(g, 10, -4, len - 60, 8, C.snow); fill(g, 10, -4, len - 60, 3, C.snowL);
    for (const a of [len * 0.2, len * 0.45, len * 0.7]) { T.line(g, [[a, 10], [a + 20, 28]], 4, C.iceL); T.line(g, [[a + 6, 10], [a + 26, 28]], 2, C.iceDD); }
    for (const [a, r] of [[len * 0.3, 4], [len * 0.55, 3]]) box(g, a, 18, r * 2, r * 2, '#c4ecfa', 2);
  } else {
    if (state === 'fall') g.rotate(0.25);
    const P = [[-40, 0], [40, 0], [30, len * 0.3], [16, len * 0.65], [0, len], [-14, len * 0.6], [-30, len * 0.3]];
    T.poly(g, P); T.ink(g, C.ice, 5);
    g.save(); T.poly(g, P); g.clip(); fill(g, -40, 0, 18, len, C.iceD); fill(g, 6, 0, 10, len, C.iceL); fill(g, 10, 0, 3, len, '#ffffff');
    for (const f of [0.2, 0.42, 0.62]) T.line(g, [[-30, len * f], [30, len * f + 10]], 3, C.iceDD);
    g.restore();
    for (let k = 0; k < 3; k++) { const p = (k * 0.37) % 1; box(g, -3, len + 10 + p * 30, 6, 8, '#a8e0ff', 2); }
    if (state === 'fall') for (const s of [-1, 1]) T.line(g, [[s * 56, 20], [s * 70, 50]], 5, '#ffffff');
  }
  g.restore();
}
// ice seesaw: a long ice plank on a stone wedge; tilt -1..1 (+1 = right end down). A ball on one end lifts the other end
// so Sava can step up from it.
export function seesaw(g, x, y, w = 384, tilt = 0) {
  shaded(g, [[x - 40, y], [x - 10, y - 70], [x + 10, y - 70], [x + 40, y]], C.rock, [[x - 40, y - 70, 20, 70, C.rockD], [x - 40, y - 70, 80, 8, '#7a869c']], 5);
  box(g, x - 6, y - 76, 12, 12, '#a8b0c0', 3);
  g.save(); g.translate(x, y - 76); g.rotate(tilt * 0.26);
  shaded(g, [[-w / 2, -30], [w / 2, -30], [w / 2, 0], [-w / 2, 0]], C.ice, [[-w / 2, -30, w, 9, C.iceL], [-w / 2, -8, w, 8, C.iceD]], 5);
  fill(g, -w / 2 + 6, -34, w - 12, 7, C.snow);
  for (const a of [-0.3, 0.1, 0.35]) T.line(g, [[a * w, -26], [a * w + 16, -4]], 3, C.iceL);
  g.restore();
}
// seesaw end point after tilt: where a ball or Sava stands
export function seesawEnd(x, y, w, tilt, side) { const a = tilt * 0.26, d = side * w / 2 * 0.86; return [x + Math.cos(a) * d, y - 76 - 34 + Math.sin(a) * d]; }
// snowman: three balls stacked (big, medium, small). When the small one goes on top he wakes up: coal eyes, carrot nose,
// stick arms, a scarf; awake he walks and holds the ice gate open (or pushes a block). awake 0 = just balls, 1 = alive.
export function snowman(g, x, y, s = 1, o = {}) {
  const { awake = 1, t = 0, wave = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  snowball(g, 0, 0, 70, 0.1, { t }); snowball(g, 4, -122, 50, 0.6, { t }); if (awake >= 0.5) snowball(g, 0, -206, 36, 1.2, { t });
  if (awake >= 1) {
    for (const yy of [-170, -150, -130]) box(g, -6, yy, 12, 12, '#2a2430', 2);
    for (const sx of [-1, 1]) { box(g, sx * 14 - 7, -252, 14, 14, '#2a2430', 2); fill(g, sx * 14 - 4, -249, 5, 5, '#ffffff'); T.poly(g, [[sx * 4, -266], [sx * 26, -270], [sx * 26, -264], [sx * 4, -262]]); T.ink(g, '#2a2430', 0); }
    T.poly(g, [[0, -238], [44, -230], [0, -224]]); T.ink(g, '#ff8a2a', 3); for (const k of [12, 24]) T.line(g, [[k, -234], [k, -228]], 2, '#c85a1a');
    for (const [a, b] of [[-14, -214], [-6, -210], [2, -210], [10, -214]]) fill(g, a, b, 5, 5, '#2a2430');
    for (const sx of [-1, 1]) { const up = sx > 0 ? wave : 0; T.line(g, [[sx * 46, -136], [sx * 110, -170 - up * 60], [sx * 130, -190 - up * 80]], 7, '#7a4e26'); T.line(g, [[sx * 96, -162 - up * 54], [sx * 112, -140 - up * 40]], 5, '#7a4e26'); }
    box(g, -44, -186, 88, 18, '#3a6ad0', 4); for (let k = -36; k < 40; k += 18) fill(g, k, -182, 8, 10, '#ffd23f');
    box(g, 22, -176, 20, 46, '#3a6ad0', 4); fill(g, 25, -160, 14, 6, '#ffd23f');
    box(g, -34, -326, 68, 50, '#2a2430', 4); box(g, -50, -282, 100, 12, '#2a2430', 4); fill(g, -30, -298, 60, 8, '#e8403a');
  }
  g.restore();
}
// star reward
export function star(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); glow(g, 0, 0, 60, '#fff0a0', 0.5);
  const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 14 : 32; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  T.poly(g, pts); T.ink(g, '#ffd23f', 5); fill(g, -6, -14, 8, 8, '#fff6c0');
  T.poly(g, [[0, -32], [0, 0], [30, -10]]); T.ink(g, '#ffb020', 0);
  g.restore();
}
// penguin chick: grey fluff in 3 tones with a tuft on the head, white face mask, a striped knitted scarf.
// inIce = locked in an ice cube (cracked when broken), free = hops with a star
const PG = { fluff: '#8a96a8', fluffL: '#a8b2c2', fluffD: '#6a7488', face: '#f4f6fa', faceD: '#d4dae4', beak: '#ffb030', beakD: '#d8861a', eye: '#1c1420', scarf: '#e8403a', scarfL: '#ff7a6a', scarfS: '#ffffff' };
function chickScarf(g, x, y, w, side) {
  box(g, x, y, w, 16, PG.scarf, 4); for (let k = x + 8; k < x + w - 4; k += 16) fill(g, k, y + 3, 6, 10, PG.scarfS);
  const tx = side ? x + 4 : x + w - 22; box(g, tx, y + 12, 18, 30, PG.scarf, 4); fill(g, tx + 3, y + 22, 12, 5, PG.scarfS);
  for (const d of [3, 9, 15]) T.line(g, [[tx + d, y + 42], [tx + d, y + 50]], 3, PG.scarfL);
}
function chickEye(g, x, y) { box(g, x, y, 12, 14, PG.eye, 0); fill(g, x + 2, y + 2, 5, 5, '#ffffff'); fill(g, x + 8, y + 9, 2, 2, '#ffffff'); }
export function chick(g, x, y, s = 1, o = {}) {
  const { inIce = false, t = 0, broken = false } = o, hop = inIce ? 0 : Math.abs(Math.sin(t * 6)) * 14;
  g.save(); g.translate(x, y - hop); g.scale(s, s);
  shadow(g, 70);
  for (const sx of [-1, 1]) { box(g, sx * 18 - 12, -8, 24, 10, PG.beak, 3); fill(g, sx * 18 - 10, -2, 20, 3, PG.beakD); }
  shaded(g, bevPts(-36, -84, 72, 78, 18), PG.fluff, [[-40, -90, 12, 90, PG.fluffD], [-40, -90, 80, 8, PG.fluffL], [28, -90, 8, 90, PG.fluffD]], 5);
  for (const [a, b] of [[-24, -20], [10, -28], [-6, -14], [20, -16]]) T.line(g, [[a, b], [a + 4, b - 6], [a + 8, b]], 3, PG.fluffD);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 34, -60], [sx * 50, -36], [sx * 44, -24], [sx * 32, -34]]); T.ink(g, PG.fluffD, 4); }
  T.poly(g, [[-8, -84], [-4, -98], [2, -88], [8, -100], [10, -84]]); T.ink(g, PG.fluffL, 3);
  bev(g, -24, -76, 48, 40, 12, PG.face, 4); fill(g, -20, -44, 40, 5, PG.faceD);
  for (const sx of [-1, 1]) { chickEye(g, sx * 12 - 6, -68); T.line(g, [[sx * 6, -74], [sx * 18, -76]], 3, PG.fluffD); }
  T.poly(g, [[-8, -50], [8, -50], [0, -40]]); T.ink(g, PG.beak, 3); fill(g, -6, -50, 12, 3, '#ffd07a');
  if (!inIce) for (const sx of [-1, 1]) fill(g, sx * 20 - 4, -48, 8, 5, '#ff9aa8');
  chickScarf(g, -34, -38, 68, 0);
  g.restore();
  if (inIce) {
    g.save(); g.globalAlpha = 0.55; box(g, x - 64 * s, y - 130 * s, 128 * s, 130 * s, '#bfe8fa', 0); g.restore();
    box(g, x - 64 * s, y - 130 * s, 128 * s, 130 * s, null, 5);
    fill(g, x - 56 * s, y - 122 * s, 14 * s, 100 * s, 'rgba(255,255,255,.6)'); fill(g, x - 56 * s, y - 122 * s, 110 * s, 10 * s, 'rgba(255,255,255,.7)');
    for (const [a, b] of [[30, -100], [-10, -30], [40, -50]]) box(g, x + a * s, y + b * s, 8 * s, 8 * s, 'rgba(255,255,255,.7)', 2);
    if (broken) { T.line(g, [[x, y - 130 * s], [x - 14 * s, y - 80 * s], [x + 18 * s, y - 50 * s], [x, y]], 5, INK); T.line(g, [[x - 14 * s, y - 80 * s], [x - 64 * s, y - 70 * s]], 4, INK); }
  }
}
// chick from the side: beak forward, one flipper, one eye, scarf tail flying back
export function chickSide(g, x, y, s = 1, o = {}) {
  const { t = 0, facing = 1 } = o, hop = Math.abs(Math.sin(t * 6)) * 14;
  g.save(); g.translate(x, y - hop); g.scale(s * facing, s);
  shadow(g, 70);
  box(g, -6, -8, 30, 10, PG.beak, 3); fill(g, -4, -2, 26, 3, PG.beakD);
  shaded(g, bevPts(-34, -84, 66, 78, 18), PG.fluff, [[-38, -90, 12, 90, PG.fluffD], [-38, -90, 76, 8, PG.fluffL]], 5);
  for (const [a, b] of [[-20, -22], [-4, -16], [-24, -40]]) T.line(g, [[a, b], [a + 4, b - 6], [a + 8, b]], 3, PG.fluffD);
  T.poly(g, [[-34, -30], [-48, -20], [-40, -10], [-30, -16]]); T.ink(g, PG.fluffD, 4);
  T.poly(g, [[-14, -84], [-10, -98], [-4, -88], [2, -100], [4, -84]]); T.ink(g, PG.fluffL, 3);
  bev(g, -2, -76, 34, 40, 10, PG.face, 4); fill(g, 2, -44, 26, 5, PG.faceD);
  chickEye(g, 12, -68); T.line(g, [[8, -74], [24, -76]], 3, PG.fluffD); fill(g, 4, -48, 8, 5, '#ff9aa8');
  T.poly(g, [[30, -54], [48, -48], [30, -42]]); T.ink(g, PG.beak, 3);
  T.poly(g, [[-6, -54], [-20, -30], [-14, -20], [0, -40]]); T.ink(g, PG.fluffD, 4);
  chickScarf(g, -32, -38, 62, 1);
  g.restore();
}
// ice shards flying apart (wall or cube broken)
export function shards(g, x, y, k = 0.5) {
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + i * 0.1), d = 30 + k * 120, sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d + k * k * 80; g.save(); g.translate(sx, sy); g.rotate(i + k * 4); T.poly(g, [[-12, -8], [14, -4], [6, 12]]); T.ink(g, C.iceL, 3); g.restore(); }
}

// ---------- foes (v2: 3 tones per part, fur ticks, spots, shiny eyes with brows, gear with seams and buckles) ----------
// eye: white block, coloured iris, pupil, two shine dots, a thick brow (tilt > 0 = angry, < 0 = cheeky)
function eye(g, x, y, w, iris, o = {}) {
  const { look = 0, tilt = 0, h = w } = o;
  box(g, x, y, w, h, '#ffffff', 5); fill(g, x + 3, y + h - 8, w - 6, 5, '#d8e0ea');
  const iw = w * 0.56, ix = x + (w - iw) / 2 + look * w * 0.14;
  fill(g, ix, y + h * 0.16, iw, h * 0.7, iris); fill(g, ix + iw * 0.3, y + h * 0.26, iw * 0.4, h * 0.5, INK);
  fill(g, ix + 2, y + h * 0.2, iw * 0.32, iw * 0.32, '#ffffff'); fill(g, ix + iw * 0.7, y + h * 0.66, 4, 4, '#ffffff');
  if (tilt) { const k = tilt * 10; T.poly(g, [[x - 6, y - 10 - k], [x + w + 6, y - 10 + k], [x + w + 6, y - 1 + k], [x - 6, y - 1 - k]]); T.ink(g, INK, 0); }
}
// short fur ticks in rows: three-stroke tufts of a darker tone
function fur(g, x, y, w, h, col, seed, n = 8, len = 10) { const r = rnd(seed); for (let i = 0; i < n; i++) { const a = x + r() * w, b = y + r() * h; T.line(g, [[a, b], [a + len * 0.4, b - len], [a + len * 0.8, b]], 3, col); } }
// two-tone spot: a dark bevel with a lighter speck inside
function spot(g, x, y, w, col, colL) { bev(g, x, y, w, w * 0.66, w * 0.2, col, 0); fill(g, x + w * 0.2, y + w * 0.14, w * 0.26, w * 0.16, colL); }
const speedLines = (g, x, y, n = 3, dir = 1) => { for (let i = 0; i < n; i++) T.line(g, [[x - dir * (20 + i * 10), y - i * 26], [x - dir * (90 + i * 20), y - i * 26]], 5, 'rgba(255,255,255,.8)'); };
const spray = (g, x, y, dir = 1) => { for (let i = 0; i < 6; i++) box(g, x - dir * (10 + i * 16), y - 10 - (i % 3) * 14 - i * 4, 10 + (i % 2) * 6, 10 + (i % 2) * 6, '#ffffff', 2); };

// ---------- seal-slider: a cheeky racer in ski goggles; lies on its belly and shoots across the ice at Sava.
// pose: 'idle' (head up, looks) | 'slide' (flat, fast, goggles down, snow spray)
export const SL = { body: '#8a9cb0', bodyL: '#b0bfcf', bodyD: '#66788e', bodyDD: '#4e5e74', spot: '#56667c', spotL: '#7a8ca2', belly: '#d8e0ea', bellyD: '#b8c4d2', nose: '#2a2430', eye: '#3a2a20', strap: '#e8403a', strapD: '#a82a26', lens: '#ffb02a', lensL: '#ffe08a', metal: '#c8ccd6' };
function goggles(g, x, y, w, down, side) {
  // strap with stitch marks, two square lenses with a metal frame and a shine, a buckle at the side
  box(g, x - (side ? 60 : 14), y + 10, w + (side ? 60 : 28), 16, SL.strap, 4); for (let k = x - (side ? 54 : 6); k < x + w + 6; k += 14) fill(g, k, y + 16, 6, 3, SL.strapD);
  const lens = (lx) => { box(g, lx, y, 40, 34, SL.metal, 4); box(g, lx + 6, y + 6, 28, 22, down ? SL.lens : '#5aa8d4', 3); fill(g, lx + 9, y + 9, 10, 6, down ? SL.lensL : '#c4ecfa'); };
  if (side) lens(x + w - 46); else { lens(x); lens(x + w - 40); box(g, x + 38, y + 10, w - 76, 12, SL.metal, 3); }
  if (side) { box(g, x - 40, y + 6, 22, 24, SL.metal, 4); fill(g, x - 34, y + 12, 10, 12, SL.bodyDD); }
}
export function sealSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'idle' } = o, slide = pose === 'slide';
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 300);
  if (slide) { speedLines(g, -150, -30, 3); spray(g, -150, 0); }
  const lift = slide ? 0 : Math.sin(t * 3) * 4, hy = slide ? -84 : -150 + lift;
  // tail flippers: splayed, with ribs
  for (const [a, sgn] of [[-14, -1], [14, 1]]) { const P = [[-140, -26 + a * 0.2], [-200, -40 + a * 1.6], [-210, -10 + a], [-150, -10]]; T.poly(g, P); T.ink(g, sgn > 0 ? SL.bodyD : SL.body, 5); T.line(g, [[-160, -20 + a * 0.3], [-198, -26 + a * 1.2]], 3, SL.bodyDD); }
  const BODY = slide ? [[-150, -6], [-150, -50], [-110, -82], [70, -92], [130, -70], [150, -30], [130, -6]] : [[-150, -6], [-150, -46], [-100, -80], [10, -100], [60, -140], [90, -110], [120, -50], [100, -6]];
  shaded(g, BODY, SL.body, [[-160, -200, 330, 16, SL.bodyL], [-160, -200, 30, 200, SL.bodyD], [-160, -34, 330, 30, SL.belly], [-160, -12, 330, 8, SL.bellyD]]);
  g.save(); T.poly(g, BODY); g.clip();
  for (const [a, b, w] of [[-112, -64, 22], [-64, -78, 28], [-20, -60, 16], [24, -86, 20], [-130, -40, 14]]) spot(g, a, b, w, SL.spot, SL.spotL);
  for (const a of [-110, -70, -30, 10]) T.line(g, [[a, -26], [a + 18, -26]], 3, SL.bellyD);
  fur(g, -120, -96, 160, 30, SL.bodyL, 3, 7, 8);
  g.restore();
  // front flipper with claw lines
  T.poly(g, [[20, -40], [60, -40], [70, -6], [30, -6]]); T.ink(g, SL.bodyD, 5); fill(g, 24, -38, 10, 30, SL.bodyDD); for (const k of [40, 50, 60]) T.line(g, [[k, -10], [k + 4, -2]], 3, SL.belly);
  // head: rounded block, snout with whisker pad dots, cheeky grin with two teeth, goggles on the forehead (down when sliding)
  const hx = slide ? 110 : 70;
  shaded(g, bevPts(hx - 30, hy - 30, 120, 96, 26), SL.body, [[hx - 34, hy - 34, 130, 14, SL.bodyL], [hx - 34, hy - 34, 18, 100, SL.bodyD], [hx - 34, hy + 40, 130, 26, SL.belly]], 6);
  bev(g, hx + 56, hy + 18, 48, 40, 12, SL.belly, 5); fill(g, hx + 60, hy + 46, 40, 6, SL.bellyD);
  for (const [a, b] of [[66, 30], [76, 38], [66, 44], [80, 26]]) fill(g, hx + a, hy + b, 5, 5, SL.bodyDD);
  box(g, hx + 88, hy + 20, 18, 14, SL.nose, 3); fill(g, hx + 92, hy + 22, 6, 4, '#6a6070');
  if (!slide) eye(g, hx + 22, hy + 8, 32, SL.eye, { look: 0.8, tilt: -1 });
  goggles(g, hx - 4, slide ? hy + 4 : hy - 30, 64, slide, 1);
  for (const k of [-1, 0, 1]) T.line(g, [[hx + 90, hy + 42 + k * 6], [hx + 130, hy + 36 + k * 14]], 3, INK);
  T.poly(g, [[hx + 62, hy + 54], [hx + 96, hy + 54], [hx + 90, hy + 64], [hx + 68, hy + 64]]); T.ink(g, '#5a1e2a', 4);
  box(g, hx + 72, hy + 54, 8, 7, '#ffffff', 2); box(g, hx + 82, hy + 54, 8, 7, '#ffffff', 2);
  g.restore();
}
export function sealFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'idle' } = o, slide = pose === 'slide', lift = slide ? 0 : Math.sin(t * 3) * 4;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 220);
  if (slide) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) box(g, sx * (100 + i * 20) - 6, -20 - i * 16, 12, 12, '#ffffff', 2);
  const top = slide ? -110 : -190 + lift;
  shaded(g, bevPts(-100, -100, 200, 96, 30), SL.body, [[-110, -110, 220, 14, SL.bodyL], [-110, -110, 26, 110, SL.bodyD], [-110, -44, 220, 40, SL.belly], [-110, -12, 220, 8, SL.bellyD]]);
  g.save(); T.poly(g, bevPts(-100, -100, 200, 96, 30)); g.clip(); for (const [a, b, w] of [[-86, -90, 20], [50, -86, 24], [64, -60, 14]]) spot(g, a, b, w, SL.spot, SL.spotL); g.restore();
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 90, -60], [sx * 130, -30], [sx * 120, -6], [sx * 86, -20]]); T.ink(g, SL.bodyD, 5); for (const k of [0, 10, 20]) T.line(g, [[sx * (100 + k), -14], [sx * (104 + k), -6]], 3, SL.belly); }
  shaded(g, bevPts(-74, top, 148, 120, 34), SL.body, [[-80, top - 4, 160, 16, SL.bodyL], [-80, top - 4, 22, 130, SL.bodyD]], 6);
  fur(g, -50, top + 6, 100, 16, SL.bodyL, 7, 5, 8);
  bev(g, -42, top + 62, 84, 50, 16, SL.belly, 5); fill(g, -36, top + 102, 72, 6, SL.bellyD);
  for (const sx of [-1, 1]) for (const [a, b] of [[16, 80], [26, 88], [16, 94]]) fill(g, sx * a - 2, top + b, 5, 5, SL.bodyDD);
  box(g, -16, top + 62, 32, 18, SL.nose, 3); fill(g, -10, top + 64, 10, 5, '#6a6070');
  if (!slide) for (const sx of [-1, 1]) eye(g, sx * 36 - 16, top + 30, 32, SL.eye, { look: -sx * 0.2, tilt: -1 });
  goggles(g, -64, slide ? top + 30 : top - 6, 128, slide, 0);
  for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) T.line(g, [[sx * 30, top + 90 + k * 6], [sx * 80, top + 84 + k * 14]], 3, INK);
  T.poly(g, [[-20, top + 100], [20, top + 100], [14, top + 110], [-14, top + 110]]); T.ink(g, '#5a1e2a', 4);
  box(g, -10, top + 100, 9, 7, '#ffffff', 2); box(g, 1, top + 100, 9, 7, '#ffffff', 2);
  g.restore();
}

// ---------- arctic fox-thief: a sly thief with a striped knitted scarf and a patched loot sack on its back.
// It sneaks low to the snowball and rolls it away (level 76) or snatches the star. pose: 'sneak' (low, ears back) | 'run'
export const FX = { fur: '#eef2f8', furL: '#ffffff', furD: '#c8d4e2', furDD: '#9aaac0', nose: '#2a2430', eye: '#e8a020', inner: '#ffb4c0', pad: '#4a4050', scarf: '#3a6ad0', scarfD: '#28489a', scarfS: '#ffd23f', sack: '#a8784a', sackD: '#7a5432', patch: '#c84a3a', rope: '#d8b46a', mask: '#5a6478', maskL: '#7a849a', sock: '#aab8cc' };
// jagged fur fringe: a zigzag strip along an edge, light tone
function fringe(g, x, y, w, h, col, n = 6, up = 1) { const pts = [[x, y]]; for (let i = 0; i < n; i++) { pts.push([x + (i + 0.5) * w / n, y - up * h]); pts.push([x + (i + 1) * w / n, y]); } T.poly(g, pts); T.ink(g, col, 0); }
// knit marks on the scarf: small V stitches along each segment
function knit(g, pts) { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; for (let k = 0.25; k < 1; k += 0.25) { const x = a + (c - a) * k, y = b + (d - b) * k; T.line(g, [[x - 5, y - 4], [x, y + 2], [x + 5, y - 4]], 2, FX.scarfD); } } }
function foxSack(g, x, y, side) {
  // loot sack: a lumpy block with a sewn patch, stitch ticks, a rope tie and a star peeking out
  shaded(g, bevPts(x, y, 74, 62, 16), FX.sack, [[x, y, 14, 62, FX.sackD], [x, y, 74, 8, '#c8945e']], 5);
  box(g, x + 36, y + 22, 24, 22, FX.patch, 3); for (const [a, b] of [[34, 20], [58, 20], [34, 44], [58, 44]]) T.line(g, [[x + a, y + b], [x + a + 4, y + b + 4]], 2, INK);
  for (let k = 8; k < 60; k += 12) T.line(g, [[x + k, y + 56], [x + k + 5, y + 60]], 2, FX.sackD);
  box(g, x + 22, y - 12, 30, 16, FX.sack, 4); T.line(g, [[x + 18, y - 2], [x + 58, y - 2]], 5, FX.rope);
  star(g, x + 38, y - 18, 0.45);
}
function foxScarf(g, pts, w, tail) {
  for (let i = 0; i < pts.length - 1; i++) seg(g, pts[i], pts[i + 1], w, i % 2 ? FX.scarf : FX.scarfD, 4);
  knit(g, pts);
  for (const [a, b] of pts.slice(1, -1)) fill(g, a - 4, b - 4, 8, 8, FX.scarfS);
  if (tail) { const [a, b] = tail; box(g, a, b, 22, 46, FX.scarf, 4); fill(g, a + 3, b + 14, 16, 6, FX.scarfS); fill(g, a + 3, b + 28, 16, 6, FX.scarfS); for (const d of [4, 11, 18]) T.line(g, [[a + d, b + 46], [a + d, b + 56]], 3, FX.scarfD); }
}
export function foxSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'run' } = o, sneak = pose === 'sneak', ph = t * (sneak ? 6 : 14);
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  shadow(g, 240);
  const low = sneak ? 30 : 0;
  const leg = (lx, k, col) => { const sw = Math.sin(ph + k) * (sneak ? 10 : 22), up = Math.max(0, Math.cos(ph + k)) * (sneak ? 4 : 14); box(g, lx - 12 + sw * 0.4, -78 + low * 0.6, 24, 70 - low * 0.6 - up, col, 5); fill(g, lx - 9 + sw * 0.4, -40 - up, 18, 24, FX.sock); fill(g, lx - 9 + sw * 0.4, -40 - up, 18, 4, FX.furDD); bev(g, lx - 16 + sw, -14 - up, 34, 16, 5, FX.sock, 4); for (const d of [-8, 2, 12]) fill(g, lx + d + sw, -6 - up, 6, 5, FX.pad); };
  leg(-60, Math.PI, FX.furD); leg(50, 0, FX.furD);
  // big bushy tail: stepped blocks curling up, each with fur ticks, a grey tip
  const tw = Math.sin(t * 5) * 8;
  [[-110, -110, 60, 50], [-150, -140, 56, 54], [-176, -184, 52, 56], [-168, -230, 46, 46]].forEach(([a, b, w, h], i) => { const xx = a + (i > 1 ? tw : 0); shaded(g, bevPts(xx, b + low, w, h, 14), i === 3 ? FX.furDD : FX.fur, [[xx, b + low, 10, h, i === 3 ? '#7a8aa0' : FX.furD], [xx, b + low, w, 8, FX.furL]], 5); fur(g, xx + 8, b + low + 14, w - 20, h - 24, i === 3 ? '#6a7a90' : FX.furD, i + 11, 3, 9); if (i === 2) fill(g, xx + 6, b + low + 6, w - 12, 8, FX.sock); });
  const BODY = [[-110, -120 + low], [60, -126 + low], [80, -80 + low], [60, -64 + low], [-100, -64 + low]];
  shaded(g, BODY, FX.fur, [[-120, -130 + low, 220, 12, FX.furL], [-120, -130 + low, 22, 70, FX.furD], [-120, -78 + low, 220, 14, FX.furD]]);
  g.save(); T.poly(g, BODY); g.clip(); fur(g, -90, -116 + low, 140, 34, FX.furD, 5, 9, 10); fill(g, -90, -96 + low, 120, 3, FX.furD); g.restore();
  fringe(g, -100, -122 + low, 150, 12, FX.furL, 7); fringe(g, -96, -64 + low, 140, 12, FX.furD, 6, -1);
  foxSack(g, -80, -190 + low, 1);
  leg(-40, 0, FX.fur); leg(70, Math.PI, FX.fur);
  // head: wedge snout, chest ruff zigzag, scarf round the neck with a flying end, ears (folded back when sneaking)
  const hx = 70, hy = -120 + low * 1.2;
  T.poly(g, [[40, hy + 4], [52, hy + 26], [62, hy + 10], [74, hy + 30], [86, hy + 10], [96, hy + 24], [100, hy + 2]]); T.ink(g, FX.furL, 4);
  shaded(g, [[hx - 20, hy - 60], [hx + 50, hy - 64], [hx + 76, hy - 30], [hx + 120, hy - 14], [hx + 118, hy + 6], [hx + 40, hy + 14], [hx - 20, hy + 6]], FX.fur, [[hx - 30, hy - 70, 160, 10, FX.furL], [hx - 30, hy - 70, 22, 90, FX.furD], [hx - 30, hy, 160, 16, FX.furD]], 6);
  fur(g, hx - 6, hy - 50, 50, 30, FX.furD, 9, 4, 8);
  T.poly(g, [[hx - 24, hy - 10], [hx - 44, hy + 6], [hx - 22, hy + 4], [hx - 36, hy + 22], [hx - 8, hy + 12], [hx + 4, hy + 24], [hx + 14, hy + 8]]); T.ink(g, FX.furL, 4);
  T.poly(g, [[hx + 26, hy - 56], [hx + 90, hy - 58], [hx + 102, hy - 34], [hx + 80, hy - 22], [hx + 30, hy - 26]]); T.ink(g, FX.mask, 0); fill(g, hx + 32, hy - 54, 56, 4, FX.maskL);
  box(g, hx + 108, hy - 18, 16, 14, FX.nose, 3); fill(g, hx + 110, hy - 16, 6, 4, '#6a6070');
  for (const [a, k] of [[0, 1], [36, 0.8]]) { const back = sneak ? -26 : 0; T.poly(g, [[hx + a - 10, hy - 58], [hx + a + 4 + back, hy - 112 * k + (sneak ? 40 : 0)], [hx + a + 26, hy - 60]]); T.ink(g, FX.fur, 5); if (!sneak) { T.poly(g, [[hx + a - 2, hy - 62], [hx + a + 6, hy - 96 * k], [hx + a + 18, hy - 62]]); T.ink(g, FX.inner, 0); fill(g, hx + a + 4, hy - 80 * k, 4, 14, FX.furL); T.poly(g, [[hx + a - 1, hy - 100 * k], [hx + a + 4, hy - 112 * k], [hx + a + 10, hy - 100 * k]]); T.ink(g, FX.furDD, 0); } }
  T.poly(g, [[hx + 6, hy - 54], [hx + 14, hy - 64], [hx + 18, hy - 56]]); T.ink(g, FX.furDD, 0);
  eye(g, hx + 46, hy - 46, 30, FX.eye, { look: 0.8, tilt: sneak ? 1 : -1, h: sneak ? 22 : 30 });
  for (const [a, b] of [[96, -2], [104, 4], [100, -8]]) fill(g, hx + a, hy + b, 4, 4, FX.furDD);
  for (const k of [-1, 0, 1]) T.line(g, [[hx + 110, hy - 2 + k * 5], [hx + 150, hy - 10 + k * 12]], 2, FX.furDD);
  // sly grin with a fang
  T.line(g, [[hx + 72, hy + 4], [hx + 92, hy + 8], [hx + 108, hy + 2]], 4, INK); box(g, hx + 86, hy + 6, 8, 9, '#ffffff', 2);
  foxScarf(g, [[hx - 22, hy - 4], [hx + 6, hy + 6], [hx + 34, hy + 8]], 22, sneak ? null : [hx - 46, hy - 4]);
  g.restore();
}
export function foxFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'run' } = o, sneak = pose === 'sneak', low = sneak ? 30 : 0;
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 170);
  const tw = Math.sin(t * 5) * 10;
  shaded(g, bevPts(40 + tw, -150 + low, 70, 60, 16), FX.fur, [[40 + tw, -150 + low, 12, 60, FX.furD]], 5); fur(g, 50 + tw, -136 + low, 50, 34, FX.furD, 4, 3, 9);
  shaded(g, bevPts(70 + tw, -196 + low, 54, 54, 14), FX.furDD, [[70 + tw, -196 + low, 10, 54, '#7a8aa0']], 5);
  foxSack(g, -110, -200 + low, 0);
  for (const sx of [-1, 1]) { box(g, sx * 34 - 14, -80 + low * 0.6, 28, 72 - low * 0.6, FX.fur, 5); fill(g, sx * 34 - 11, -76 + low * 0.6, 8, 64 - low * 0.6, FX.furD); fill(g, sx * 34 - 11, -44, 22, 30, FX.sock); fill(g, sx * 34 - 11, -44, 22, 4, FX.furDD); bev(g, sx * 34 - 18, -16, 36, 16, 5, FX.sock, 4); for (const d of [-10, 0, 10]) fill(g, sx * 34 + d - 3, -8, 6, 5, FX.pad); }
  shaded(g, bevPts(-60, -140 + low, 120, 90, 22), FX.fur, [[-70, -150 + low, 18, 100, FX.furD], [-70, -150 + low, 140, 8, FX.furL], [-70, -66 + low, 140, 16, FX.furD]]);
  T.poly(g, [[-40, -134 + low], [-28, -108 + low], [-14, -126 + low], [0, -100 + low], [14, -126 + low], [28, -108 + low], [40, -134 + low]]); T.ink(g, FX.furL, 4);
  fringe(g, -34, -96 + low, 68, 12, FX.furL, 5, -1); fur(g, -40, -90 + low, 80, 20, FX.furD, 23, 4, 8);
  const hy = -150 + low * 1.2;
  for (const sx of [-1, 1]) { const tip = sneak ? [sx * 86, hy - 50] : [sx * 52, hy - 112]; T.poly(g, [[sx * 18, hy - 60], tip, [sx * 66, hy - 50]]); T.ink(g, FX.fur, 5); if (!sneak) { T.poly(g, [[sx * 28, hy - 62], [sx * 50, hy - 96], [sx * 58, hy - 56]]); T.ink(g, FX.inner, 0); } }
  shaded(g, [[-70, hy - 62], [70, hy - 62], [76, hy - 20], [30, hy + 20], [-30, hy + 20], [-76, hy - 20]], FX.fur, [[-80, hy - 70, 20, 90, FX.furD], [-80, hy - 70, 160, 8, FX.furL]], 6);
  fur(g, -56, hy - 56, 40, 20, FX.furD, 13, 3, 8); fur(g, 20, hy - 56, 40, 20, FX.furD, 17, 3, 8);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 70, hy - 30], [sx * 96, hy - 24], [sx * 80, hy - 12], [sx * 98, hy + 2], [sx * 72, hy + 2], [sx * 80, hy + 16], [sx * 46, hy + 10]]); T.ink(g, FX.furL, 4); }
  T.poly(g, [[-66, hy - 54], [66, hy - 54], [70, hy - 30], [40, hy - 18], [0, hy - 26], [-40, hy - 18], [-70, hy - 30]]); T.ink(g, FX.mask, 0); fill(g, -60, hy - 52, 120, 4, FX.maskL);
  for (const sx of [-1, 1]) if (!sneak) { T.poly(g, [[sx * 46, hy - 98], [sx * 52, hy - 112], [sx * 58, hy - 98]]); T.ink(g, FX.furDD, 0); }
  bev(g, -28, hy - 10, 56, 36, 10, FX.furL, 4); box(g, -10, hy - 10, 20, 14, FX.nose, 3); fill(g, -6, hy - 8, 6, 4, '#6a6070');
  for (const sx of [-1, 1]) { for (const [a, b] of [[16, 4], [22, 10], [12, 12]]) fill(g, sx * a - 2, hy + b, 4, 4, FX.furDD); for (const k of [-1, 0, 1]) T.line(g, [[sx * 28, hy + 6 + k * 5], [sx * 70, hy + k * 12]], 2, FX.furDD); }
  for (const sx of [-1, 1]) eye(g, sx * 34 - 15, hy - 46, 30, FX.eye, { tilt: sneak ? 1 : -1, h: sneak ? 22 : 30 });
  T.line(g, [[-16, hy + 16], [0, hy + 10], [16, hy + 16]], 4, INK); box(g, 4, hy + 13, 7, 8, '#ffffff', 2);
  foxScarf(g, [[-62, hy + 22], [-20, hy + 30], [20, hy + 30], [62, hy + 22]], 24, sneak ? null : [36, hy + 30]);
  g.restore();
}

// ---------- snowy owl: white with dark crescent flecks, layered wing feathers with barred tips, a pale face disc,
// small ear tufts, big yellow eyes under angry brows. It circles high, then dives at Sava. pose: 'fly' | 'dive'
export const OW = { body: '#f4f6fa', bodyL: '#ffffff', bodyD: '#cfd8e4', bodyDD: '#a8b4c4', fleck: '#3a3a4a', eye: '#ffc81e', beak: '#3a3030', beakL: '#6a6060', disc: '#ffffff', talon: '#2a2430', toe: '#8a8a96', ring: '#d8b040', ringD: '#9a7a22' };
// face disc: short radial strokes around the eye, the typical owl facial ruff
function discLines(g, cx, cy, r0, r1, n, col) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; T.line(g, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], 2, col); } }
// primary flight feathers at the wing tip: separated fingers with dark barred ends
function primaries(g, x, y, n, len, ang0, dang) { for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate(ang0 + i * dang); T.poly(g, [[0, -14], [len, -12], [len + 16, 0], [len, 12], [0, 14]]); T.ink(g, OW.body, 4); fill(g, 4, 2, len - 6, 8, OW.bodyD); fill(g, len - 24, -10, 8, 20, OW.fleck); fill(g, len - 2, -8, 8, 16, OW.fleck); g.restore(); } }
// feathered leg with fluffy 'pants', a brass ring with a stamped number, grey toes and black talons
function owlLeg(g, x, y, h, ring) { fringe(g, x - 18, y + 4, 36, 12, OW.body, 4, -1); box(g, x - 8, y, 16, h, OW.bodyD, 4); fill(g, x - 5, y + 2, 4, h - 6, OW.body); if (ring) { box(g, x - 10, y + h * 0.35, 20, 10, OW.ring, 3); fill(g, x - 6, y + h * 0.35 + 3, 3, 4, OW.ringD); fill(g, x, y + h * 0.35 + 3, 3, 4, OW.ringD); } for (const d of [-8, 0, 8]) { fill(g, x + d - 3, y + h - 2, 6, 6, OW.toe); T.line(g, [[x + d, y + h + 4], [x + d + 3, y + h + 14]], 5, OW.talon); } }
function flecks(g, x, y, w, h, seed, n = 10) { const r = rnd(seed); for (let i = 0; i < n; i++) { const a = x + r() * (w - 12), b = y + r() * (h - 8); T.poly(g, [[a, b], [a + 12, b], [a + 6, b + 6]]); T.ink(g, OW.fleck, 0); } }
// chest feathers: rows of small chevrons, no outline, so the chest stays calm
function chevrons(g, x, y, w, h, col, seed) { const r = rnd(seed); for (let yy = y; yy < y + h; yy += 18) for (let xx = x + ((yy - y) / 18 % 2) * 12; xx < x + w; xx += 26) if (r() < 0.8) T.line(g, [[xx, yy], [xx + 7, yy + 6], [xx + 14, yy]], 3, col); }
// feather rows: overlapping stepped scallops with a dark bar at each tip
// feather lines inside the wing: soft strokes clipped to the wing shape, no outline
function wingLines(g, P, x0, x1, n, y0, dy, dx) { g.save(); T.poly(g, P); g.clip(); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1); T.line(g, [[x, y0], [x + dx, y0 - dy]], 3, OW.bodyD); fill(g, x - 3, y0 - 12, 6, 6, OW.fleck); } g.restore(); }
function featherRow(g, x, y, n, w, h, col, colD, bar = true) {
  for (let i = 0; i < n; i++) { const fx = x + i * w * 0.82; T.poly(g, [[fx, y], [fx + w, y], [fx + w, y + h * 0.8], [fx + w / 2, y + h], [fx, y + h * 0.8]]); T.ink(g, col, 3); fill(g, fx + 4, y + 4, 6, h * 0.6, colD); if (bar) fill(g, fx + w * 0.25, y + h * 0.6, w * 0.5, 5, OW.fleck); }
}
export function owlSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'fly' } = o, dive = pose === 'dive', flap = Math.sin(t * 8);
  g.save(); g.translate(x, y); g.scale(s * facing, s); if (dive) g.rotate(0.6);
  const wa = dive ? -0.2 : flap * 0.5;
  g.save(); g.translate(0, -44); g.rotate(wa - 0.3); shaded(g, [[-20, -10], [-150, -50], [-190, -20], [-150, 0], [-110, 14], [-40, 20]], OW.bodyD, [[-200, -60, 200, 20, '#e2e8f0']], 5); for (const k of [-160, -130, -100]) fill(g, k, -30, 14, 5, OW.fleck); g.restore();
  // body: tall block, chest feather scallops and crescent flecks, short barred tail
  shaded(g, bevPts(-70, -60, 140, 120, 28), OW.body, [[-80, -70, 22, 140, OW.bodyD], [-80, -70, 160, 10, OW.bodyL], [-80, 40, 160, 20, OW.bodyD]]);
  g.save(); T.poly(g, bevPts(-70, -60, 140, 120, 28)); g.clip(); chevrons(g, -40, -36, 100, 80, OW.bodyDD, 3); flecks(g, -50, -30, 100, 70, 3, 6); g.restore();
  T.poly(g, [[-70, 20], [-120, 40], [-110, 60], [-60, 50]]); T.ink(g, OW.bodyD, 5); for (const k of [0, 14, 28]) T.line(g, [[-82 - k, 34 + k * 0.4], [-74 - k, 50 + k * 0.4]], 4, OW.fleck);
  fringe(g, -60, 58, 120, 10, OW.body, 6, -1);
  // feathered legs and black talons (forward when diving)
  for (const k of [-12, 12]) { const tx = dive ? 60 + k : k; owlLeg(g, tx, 50, dive ? 34 : 22, k > 0); }
  // head: face disc, small ear tufts, eye under an angry brow, hooked two-tone beak
  shaded(g, bevPts(10, -130, 110, 90, 24), OW.body, [[0, -140, 130, 12, OW.bodyL], [0, -140, 20, 100, OW.bodyD]], 6);
  for (const a of [20, 46]) { T.poly(g, [[10 + a, -128], [18 + a, -150], [30 + a, -128]]); T.ink(g, OW.bodyD, 4); }
  bev(g, 50, -122, 66, 74, 18, OW.disc, 4); discLines(g, 77, -93, 22, 34, 14, OW.bodyD); flecks(g, 18, -126, 34, 40, 21, 3);
  fringe(g, 50, -48, 66, 10, OW.bodyD, 5, -1);
  eye(g, 60, -110, 34, OW.eye, { look: 0.7, tilt: 1 });
  T.poly(g, [[112, -88], [134, -80], [124, -62], [112, -66]]); T.ink(g, OW.beak, 4); fill(g, 116, -86, 8, 6, OW.beakL); box(g, 108, -94, 14, 8, OW.bodyDD, 2);
  // front wing: three layers of feathers, barred tips
  g.save(); g.translate(0, -44); g.rotate(-wa * 0.8);
  shaded(g, [[-30, -20], [-170, -90], [-210, -60], [-160, -30], [-120, -10], [-40, 10]], OW.body, [[-220, -100, 220, 18, OW.bodyL]], 5);
  primaries(g, -176, -74, 3, 64, Math.PI - 0.05, 0.26);
  wingLines(g, [[-30, -20], [-170, -90], [-210, -60], [-160, -30], [-120, -10], [-40, 10]], -190, -60, 5, 10, 60, 30); flecks(g, -140, -70, 90, 30, 9, 5);
  g.restore();
  g.restore();
}
export function owlFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'fly' } = o, dive = pose === 'dive', flap = dive ? -0.7 : Math.sin(t * 8) * 0.5;
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sx of [-1, 1]) {
    g.save(); g.scale(sx, 1); g.translate(50, -66); g.rotate(-flap); g.translate(-50, 20);
    shaded(g, [[40, -40], [230, -90], [260, -50], [220, -20], [170, 0], [60, 20]], OW.body, [[40, -100, 230, 18, OW.bodyL], [40, 0, 230, 22, OW.bodyD]], 5);
    primaries(g, 232, -66, 3, 60, -0.4, 0.26);
    wingLines(g, [[40, -40], [230, -90], [260, -50], [220, -20], [170, 0], [60, 20]], 90, 230, 5, 20, 60, -16);
    flecks(g, 80, -70, 140, 30, 5, 6);
    g.restore();
  }
  shaded(g, bevPts(-70, -80, 140, 150, 30), OW.body, [[-80, -90, 22, 160, OW.bodyD], [-80, -90, 160, 10, OW.bodyL]]);
  g.save(); T.poly(g, bevPts(-70, -80, 140, 150, 30)); g.clip(); chevrons(g, -50, -50, 110, 110, OW.bodyDD, 7); flecks(g, -50, -20, 100, 70, 7, 7); g.restore();
  for (const k of [-24, 24]) owlLeg(g, k, 64, 22, k > 0);
  fringe(g, -60, 70, 120, 10, OW.body, 6, -1);
  shaded(g, bevPts(-70, -170, 140, 110, 30), OW.body, [[-80, -180, 160, 12, OW.bodyL], [-80, -180, 18, 120, OW.bodyD]], 6);
  for (const sx of [-1, 1]) { T.poly(g, [[sx * 30, -168], [sx * 50, -194], [sx * 62, -166]]); T.ink(g, OW.bodyD, 4); bev(g, sx * 34 - 30, -154, 60, 76, 18, OW.disc, 4); }
  flecks(g, -50, -168, 100, 16, 31, 4);
  for (const sx of [-1, 1]) discLines(g, sx * 34, -116, 22, 36, 16, OW.bodyD);
  for (const sx of [-1, 1]) eye(g, sx * 32 - 17, -140, 34, OW.eye, { tilt: 1 });
  T.poly(g, [[-12, -104], [12, -104], [6, -82], [0, -78], [-6, -82]]); T.ink(g, OW.beak, 4); fill(g, -6, -100, 6, 8, OW.beakL); box(g, -10, -112, 20, 9, OW.bodyDD, 2);
  g.restore();
}

// ---------- boss Walrus Giant (level 80): a huge old walrus on a broken ice field. Ice crown,
// a chipped tusk, a stitched scar, blubber folds, freckles.
// He slams his tusks: the ice cracks and a wave of shards runs to Sava. He dives and comes up under a floe.
// A big snowball rolled into his face = a hit. pose: 'idle' | 'slam' | 'dive' | 'dizzy'
export const WR = { skin: '#a8724e', skinL: '#c89068', skinLL: '#dcaa80', skinD: '#7e5034', skinDD: '#603a24', fold: '#8a5a3c', muzzle: '#d8a880', muzzleD: '#b88660', tusk: '#f6f0dc', tuskD: '#cfc4a4', whisk: '#f2e6c8', eye: '#1c1420', flip: '#6a4028', nail: '#3a2418', scar: '#e88a8a' };
function iceCrown(g, x, y, s = 1) {
  for (const [a, h] of [[-50, 50], [0, 74], [50, 50]]) { T.poly(g, [[x + (a - 22) * s, y], [x + a * s, y - h * s], [x + (a + 22) * s, y]]); T.ink(g, C.ice, 5); T.poly(g, [[x + a * s, y - h * s], [x + (a + 22) * s, y], [x + a * s, y]]); T.ink(g, C.iceD, 0); fill(g, x + (a - 10) * s, y - h * 0.6 * s, 6 * s, h * 0.5 * s, C.iceL); }
  box(g, x - 80 * s, y - 6, 160 * s, 22 * s, C.iceD, 5); fill(g, x - 76 * s, y - 3, 152 * s, 5 * s, C.iceL); flake(g, x, y + 5 * s, 7, '#ffffff');
  for (const sx of [-1, 1]) box(g, x + sx * 54 * s - 7 * s, y - 2, 14 * s, 14 * s, '#7af0ff', 3);
}
function tusk(g, x, y, len, ang, chipped = 0) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const L = chipped ? len * 0.78 : len;
  T.poly(g, chipped ? [[-14, 0], [14, 0], [12, L], [2, L - 14], [-10, L - 4]] : [[-14, 0], [14, 0], [10, L * 0.8], [0, L], [-10, L * 0.8]]); T.ink(g, WR.tusk, 5);
  fill(g, -10, 4, 6, L * 0.7, WR.tuskD); fill(g, 4, 6, 4, L * 0.5, '#ffffff');
  for (const k of [0.3, 0.55]) T.line(g, [[-12, L * k], [10, L * k + 6]], 3, WR.tuskD);
  if (chipped) T.line(g, [[2, L - 14], [-4, L - 40]], 3, INK);
  g.restore();
}
function scar(g, a, b, c, d) { T.line(g, [[a, b], [c, d]], 7, WR.scar); const n = 4; for (let i = 1; i < n; i++) { const px = a + (c - a) * i / n, py = b + (d - b) * i / n; T.line(g, [[px - 8, py - 6], [px + 8, py + 6]], 3, WR.skinDD); } }
function freckles(g, x, y, w, h, seed) { const r = rnd(seed); for (let i = 0; i < 12; i++) fill(g, x + r() * w, y + r() * h, 6, 6, i % 3 ? WR.skinLL : WR.skinD); }
// blubber fold: a dark crease with a light band right under it
function fold(g, a, b, w) { T.line(g, [[a, b], [a + w * 0.5, b + 8], [a + w, b + 2]], 6, WR.skinDD); T.line(g, [[a + 6, b + 9], [a + w * 0.5, b + 16], [a + w - 6, b + 10]], 4, WR.skinL); }
function walrusFace(g, hx, hy, o) {
  const { pose = 'idle', side = 0, t = 0 } = o, dizzy = pose === 'dizzy';
  if (!side) {
    shaded(g, bevPts(hx - 150, hy - 150, 300, 220, 60), WR.skin, [[hx - 160, hy - 160, 320, 18, WR.skinL], [hx - 160, hy - 160, 34, 240, WR.skinD], [hx + 120, hy - 160, 30, 240, WR.skinD]], 7);
    freckles(g, hx - 110, hy - 130, 220, 40, 5);
    for (const [a, b] of [[-100, -128], [30, -122]]) fold(g, hx + a, hy + b, 70);
    scar(g, hx + 70, hy - 140, hx + 110, hy - 70);
    if (!dizzy) iceCrown(g, hx, hy - 146);
    for (const sx of [-1, 1]) {
      if (dizzy) { T.line(g, [[hx + sx * 60 - 18, hy - 90], [hx + sx * 60 + 18, hy - 60]], 7, INK); T.line(g, [[hx + sx * 60 + 18, hy - 90], [hx + sx * 60 - 18, hy - 60]], 7, INK); }
      else { box(g, hx + sx * 60 - 18, hy - 94, 36, 34, '#3a2418', 4); box(g, hx + sx * 60 - 12, hy - 88, 24, 24, WR.eye, 0); fill(g, hx + sx * 60 - 9, hy - 85, 9, 9, '#ffffff'); fill(g, hx + sx * 60 + 4, hy - 72, 4, 4, '#ffffff'); T.poly(g, [[hx + sx * 26, hy - 118], [hx + sx * 100, hy - 106], [hx + sx * 100, hy - 94], [hx + sx * 26, hy - 104]]); T.ink(g, WR.skinDD, 0); }
    }
    tusk(g, hx - 50, hy + 30, 220, 0.08); tusk(g, hx + 50, hy + 30, 220, -0.08, 1);
    for (const sx of [-1, 1]) {
      shaded(g, bevPts(hx + sx * 64 - 66, hy - 44, 132, 100, 40), WR.muzzle, [[hx + sx * 64 - 66, hy + 36, 132, 20, WR.muzzleD], [hx + sx * 64 - 66, hy - 44, 132, 10, '#ecc49c']], 6);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) fill(g, hx + sx * 64 - 36 + c * 24, hy - 20 + r * 22, 7, 7, WR.skinD);
      for (const k of [-1, 0, 1]) T.line(g, [[hx + sx * 110, hy + k * 22], [hx + sx * 170, hy - 10 + k * 34]], 5, WR.whisk);
    }
    box(g, hx - 24, hy - 56, 48, 28, '#4a2a20', 4); fill(g, hx - 16, hy - 52, 12, 6, '#7a5040');
    if (dizzy) { box(g, hx - 20, hy + 50, 40, 40, '#ff7a8a', 4); fill(g, hx - 2, hy + 54, 4, 30, '#d84a5a'); for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; star(g, hx + Math.cos(a) * 140, hy - 200 + Math.sin(a) * 30, 0.6); } }
  } else {
    const HEAD = [[hx - 120, hy - 140], [hx + 40, hy - 160], [hx + 120, hy - 110], [hx + 170, hy - 40], [hx + 170, hy + 50], [hx + 60, hy + 80], [hx - 120, hy + 70]];
    shaded(g, HEAD, WR.skin, [[hx - 130, hy - 170, 310, 18, WR.skinL], [hx - 130, hy - 170, 30, 260, WR.skinD], [hx - 130, hy + 40, 310, 40, WR.skinD]], 7);
    g.save(); T.poly(g, HEAD); g.clip(); freckles(g, hx - 90, hy - 130, 150, 50, 9); fold(g, hx - 90, hy - 40, 90); fold(g, hx - 60, hy + 10, 80); g.restore();
    scar(g, hx - 10, hy - 150, hx + 20, hy - 80);
    if (!dizzy) iceCrown(g, hx + 10, hy - 150, 0.85);
    if (dizzy) { T.line(g, [[hx + 40, hy - 110], [hx + 74, hy - 80]], 7, INK); T.line(g, [[hx + 74, hy - 110], [hx + 40, hy - 80]], 7, INK); }
    else { box(g, hx + 40, hy - 114, 36, 34, '#3a2418', 4); box(g, hx + 46, hy - 108, 24, 24, WR.eye, 0); fill(g, hx + 49, hy - 105, 9, 9, '#ffffff'); T.poly(g, [[hx + 16, hy - 136], [hx + 94, hy - 126], [hx + 94, hy - 114], [hx + 16, hy - 122]]); T.ink(g, WR.skinDD, 0); }
    tusk(g, hx + 120, hy + 40, 230, pose === 'slam' ? -0.9 : -0.25, 1);
    shaded(g, bevPts(hx + 70, hy - 50, 120, 100, 36), WR.muzzle, [[hx + 70, hy + 30, 120, 20, WR.muzzleD], [hx + 70, hy - 50, 120, 10, '#ecc49c']], 6);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) fill(g, hx + 110 + c * 26, hy - 28 + r * 22, 7, 7, WR.skinD);
    for (const k of [-1, 0, 1]) T.line(g, [[hx + 180, hy + k * 22], [hx + 240, hy - 6 + k * 34]], 5, WR.whisk);
    box(g, hx + 168, hy - 58, 22, 24, '#4a2a20', 4);
  }
}
function flipper(g, pts, nails) { T.poly(g, pts); T.ink(g, WR.flip, 6); for (const [a, b] of nails) { box(g, a - 6, b - 8, 12, 12, WR.nail, 3); } }
export function walrusFront(g, o) {
  const { x, y, s = 1, t = 0, pose = 'idle' } = o, breath = Math.sin(t * 2) * 6;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (pose !== 'dive') shadow(g, 640);
  if (pose === 'dive') {
    walrusFace(g, 0, -60, o);
    fill(g, -340, -10, 680, 60, C.sea); fill(g, -340, -10, 680, 8, C.seaL); for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) box(g, sx * (180 + i * 40) - 10, -30 - i * 16, 20, 20, '#d8f0ff', 3);
    g.restore(); return;
  }
  const UP = bevPts(-230, -470 + breath, 460, 260, 80), LO = bevPts(-320, -290 + breath * 0.5, 640, 290 - breath * 0.5, 90);
  shaded(g, UP, WR.skin, [[-240, -480, 480, 22, WR.skinL], [-240, -480, 44, 270, WR.skinD], [196, -480, 44, 270, WR.skinD]], 8);
  shaded(g, LO, WR.skin, [[-330, -300, 660, 20, WR.skinL], [-330, -300, 50, 300, WR.skinD], [270, -300, 60, 300, WR.skinD], [-330, -50, 660, 50, WR.skinDD]], 8);
  shaded(g, bevPts(-170, -230, 340, 190, 60), '#c08a64', [[-170, -230, 340, 12, WR.skinLL], [-170, -70, 340, 30, WR.skin]], 0);
  g.save(); T.poly(g, LO); g.clip(); freckles(g, -280, -260, 560, 200, 3); for (const [a, b, w] of [[-260, -250, 110], [150, -240, 120], [-140, -120, 90], [60, -110, 100]]) fold(g, a, b, w); g.restore();
  for (const [a, b, w] of [[-190, -400, 100], [90, -390, 110]]) fold(g, a, b + breath, w);
  for (const sx of [-1, 1]) flipper(g, [[sx * 250, -140], [sx * 350, -60], [sx * 360, -6], [sx * 240, -6]], [[sx * 270, -10], [sx * 300, -10], [sx * 330, -10]]);
  const slam = pose === 'slam';
  walrusFace(g, 0, slam ? -260 : -400 + breath, o);
  g.restore();
}
export function walrusSide(g, o) {
  const { x, y, s = 1, t = 0, facing = 1, pose = 'idle' } = o, breath = Math.sin(t * 2) * 6, slam = pose === 'slam';
  g.save(); g.translate(x, y); g.scale(s * facing, s);
  if (pose === 'dive') { walrusFace(g, 0, -60, { ...o, side: 1 }); fill(g, -260, -10, 620, 60, C.sea); fill(g, -260, -10, 620, 8, C.seaL); g.restore(); return; }
  shadow(g, 760);
  flipper(g, [[-380, -60], [-470, -110], [-490, -20], [-380, -10]], [[-470, -24], [-480, -60]]);
  const BODY = [[-400, -10], [-400, -120], [-320, -260 + breath], [-120, -360 + breath], [80, -380 + breath], [200, -330], [240, -200], [220, -10]];
  shaded(g, BODY, WR.skin, [[-410, -400, 680, 22, WR.skinL], [-410, -400, 50, 400, WR.skinD], [-410, -60, 680, 50, WR.skinDD], [-410, -110, 680, 50, '#c08a64']], 8);
  g.save(); T.poly(g, BODY); g.clip(); freckles(g, -340, -320, 500, 200, 7); for (const [a, b, w] of [[-300, -200, 140], [-120, -280, 160], [-80, -160, 120], [60, -240, 100], [-260, -120, 120]]) fold(g, a, b, w); g.restore();
  flipper(g, [[60, -110], [180, -60], [190, -6], [40, -6]], [[90, -10], [130, -10], [168, -10]]);
  g.save(); if (slam) { g.translate(180, -260); g.rotate(0.55); g.translate(-180, 260); }
  walrusFace(g, 170, -300 + breath, { ...o, side: 1 });
  g.restore();
  g.restore();
}
// crack in the ice after a tusk slam: a zigzag that runs out, with shards popping up along it
export function slamCrack(g, x, y, len, k = 1) {
  const pts = [[x, y]]; for (let i = 1; i <= 8; i++) pts.push([x + len * k * i / 8, y + (i % 2 ? -6 : 6)]);
  T.line(g, pts, 8, INK); T.line(g, pts, 3, '#a8e0ff');
  for (let i = 1; i < 6; i++) { const sx = x + len * k * i / 6; g.save(); g.translate(sx, y); T.poly(g, [[-14, 0], [-4, -30 - (i % 2) * 16], [10, -20], [14, 0]]); T.ink(g, C.iceL, 4); g.restore(); }
}
export function heart(g, x, y, s = 1, col = '#ff4a6a') {
  g.save(); g.translate(x, y); g.scale(s, s);
  T.poly(g, [[-24, -12], [-12, -24], [0, -12], [12, -24], [24, -12], [24, 0], [0, 24], [-24, 0]]); T.ink(g, col, 5); fill(g, -16, -16, 8, 8, '#ffffff');
  g.restore();
}
