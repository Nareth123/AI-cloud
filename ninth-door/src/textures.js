import * as THREE from 'three/webgpu';
// Small seeded RNG so every render of the film is identical.
export function rng(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function make(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
function grime(g, w, h, r, n, a) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = (0.03 + r() * 0.14) * w;
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, `rgba(20,10,4,${a * r()})`); gr.addColorStop(1, 'rgba(20,10,4,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
}
export const wallpaper = (rx) => make(1024, 1024, (g, w, h) => {
  const r = rng(3); g.fillStyle = '#a3772f'; g.fillRect(0, 0, w, h);
  const cols = ['#6b3214', '#c4602066', '#d9a441', '#54260f'];
  const cw = w / 4, ch = h / 3;
  for (let j = -1; j <= 6; j++) for (let i = -1; i <= 4; i++) {
    const x = i * cw + (j % 2 ? cw / 2 : 0) + cw / 2, y = j * ch / 2 + ch / 4;
    cols.forEach((c, k) => {
      const s = 1 - k * 0.24; g.fillStyle = c; g.beginPath();
      g.moveTo(x, y - ch / 2 * s);
      g.bezierCurveTo(x + cw * .1 * s, y - ch * .25 * s, x + cw * .5 * s, y - ch * .22 * s, x + cw * .46 * s, y);
      g.bezierCurveTo(x + cw * .5 * s, y + ch * .22 * s, x + cw * .1 * s, y + ch * .25 * s, x, y + ch / 2 * s);
      g.bezierCurveTo(x - cw * .1 * s, y + ch * .25 * s, x - cw * .5 * s, y + ch * .22 * s, x - cw * .46 * s, y);
      g.bezierCurveTo(x - cw * .5 * s, y - ch * .22 * s, x - cw * .1 * s, y - ch * .25 * s, x, y - ch / 2 * s);
      g.fill();
    });
  }
  grime(g, w, h, r, 26, .35);
}, rx, 1);
export const wood = (rx = 1, ry = 1, base = [74, 38, 18], seed = 5) => make(512, 512, (g, w, h) => {
  const r = rng(seed); g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const x = r() * w, d = r() > .5; g.strokeStyle = d ? `rgba(15,6,2,${r() * .4})` : `rgba(190,110,60,${r() * .14})`;
    g.lineWidth = .5 + r() * 2.5; g.beginPath(); g.moveTo(x, 0);
    g.bezierCurveTo(x + r() * 20 - 10, h * .3, x + r() * 20 - 10, h * .6, x, h); g.stroke();
  }
}, rx, ry);
export const carpet = (rx, ry) => make(1024, 1024, (g, w, h) => {
  const r = rng(9); g.fillStyle = '#5a1710'; g.fillRect(0, 0, w, h);
  const n = 4, s = w / n;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = i * s, y = j * s;
    [['#c05a1c', .5], ['#2b0d0a', .4], ['#c9922f', .3], ['#6d1d12', .2], ['#1d0906', .09]].forEach(([c, q]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, s * q, 0, 7); g.fill(); });
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = '#c9922f'; g.beginPath(); g.arc((i + .5) * s, (j + .5) * s, s * .1, 0, 7); g.fill(); }
  const d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) { const k = .72 + r() * .5; d.data[i] *= k; d.data[i + 1] *= k; d.data[i + 2] *= k; }
  g.putImageData(d, 0, 0); grime(g, w, h, r, 14, .5);
}, rx, ry);
export const plaster = (rx, ry, col = '#a5957a') => make(512, 512, (g, w, h) => {
  const r = rng(12); g.fillStyle = col; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,240,210' : '30,20,10'},${r() * .1})`; g.fillRect(r() * w, r() * h, 2, 2); }
  grime(g, w, h, r, 12, .5);
}, rx, ry);
export const label = (txt, { w = 256, h = 256, size = 190, color = '#d8b25a', bg = null } = {}) => {
  const t = make(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = color; g.font = `${size}px "Young Serif"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + size * .04); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
};
