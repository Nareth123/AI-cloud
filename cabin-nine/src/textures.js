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
export const wood = (rx = 1, ry = 1, base = [74, 38, 18], seed = 5) => make(512, 512, (g, w, h) => {
  const r = rng(seed); g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const x = r() * w, d = r() > .5; g.strokeStyle = d ? `rgba(15,6,2,${r() * .4})` : `rgba(190,110,60,${r() * .14})`;
    g.lineWidth = .5 + r() * 2.5; g.beginPath(); g.moveTo(x, 0);
    g.bezierCurveTo(x + r() * 20 - 10, h * .3, x + r() * 20 - 10, h * .6, x, h); g.stroke();
  }
}, rx, ry);
export const logs = (rx, ry) => make(1024, 1024, (g, w, h) => {
  const r = rng(41), n = 11, s = h / n;
  for (let j = 0; j < n; j++) {
    const gr = g.createLinearGradient(0, j * s, 0, (j + 1) * s), k = .75 + r() * .4, c = (a, b, d) => `rgb(${a * k},${b * k},${d * k})`;
    gr.addColorStop(0, c(40, 24, 14)); gr.addColorStop(.3, c(132, 86, 50)); gr.addColorStop(.7, c(92, 56, 32)); gr.addColorStop(1, c(12, 7, 4)); g.fillStyle = gr; g.fillRect(0, j * s, w, s + 1);
    for (let i = 0; i < 60; i++) { const y = (j + .1 + r() * .8) * s, x = r() * w; g.strokeStyle = `rgba(20,10,4,${r() * .45})`; g.lineWidth = .5 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 80 + r() * 300, y + r() * 6 - 3); g.stroke(); }
    for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(25,12,5,.7)'; g.beginPath(); g.ellipse(r() * w, (j + .5) * s, 12, 8, 0, 0, 7); g.fill(); }
  }
  grime(g, w, h, r, 14, .5);
}, rx, ry);
export const bark = () => make(512, 1024, (g, w, h) => {
  const r = rng(52); g.fillStyle = '#4a3b30'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 90; g.strokeStyle = r() > .4 ? `rgba(12,8,6,${.2 + r() * .6})` : `rgba(150,128,105,${r() * .4})`; g.lineWidth = 1 + r() * 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r() * 18 - 9, y + l / 2, x + r() * 10 - 5, y + l); g.stroke(); }
}, 2, 5);
export const litter = (rx, ry) => make(1024, 1024, (g, w, h) => {
  const r = rng(63); g.fillStyle = '#2a2118'; g.fillRect(0, 0, w, h); grime(g, w, h, r, 30, .6);
  const c = ['#5a3d22', '#6e4a26', '#3d2c1b', '#80592f', '#454326', '#1d160f'];
  for (let i = 0; i < 5200; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 7); g.globalAlpha = .35 + r() * .6; g.fillStyle = c[Math.floor(r() * c.length)]; g.beginPath(); if (r() > .5) g.ellipse(0, 0, 5 + r() * 11, 2 + r() * 5, 0, 0, 7); else g.rect(-14, -.8, 28 + r() * 14, 1.6); g.fill(); g.restore(); }
}, rx, ry);
const frond = (g, x, y, a, l, leaf, col, r) => { for (let i = 0; i < 46; i++) { const u = i / 46, px = x + Math.cos(a) * l * u, py = y + Math.sin(a) * l * u + u * u * l * .16, s = leaf * Math.sin(Math.PI * Math.min(1, u * .86 + .12)); g.strokeStyle = col[Math.floor(r() * col.length)]; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + d * 1.05) * s, py + Math.sin(a + d * 1.05) * s); g.stroke(); } } };
export const needles = () => make(512, 512, (g, w, h) => { const r = rng(71), c = ['#26361f', '#34472a', '#1b2817', '#44542f']; g.lineWidth = 4; for (const [a, l] of [[0, 480], [.32, 330], [-.32, 330], [.55, 210], [-.55, 210]]) frond(g, 6, h / 2, a, l, 62, c, r); });
export const fern = () => make(512, 512, (g, w, h) => { const r = rng(82), c = ['#41592b', '#53692f', '#2e4320', '#6b6a33']; g.lineWidth = 6; for (const a of [-.5, -.85, -1.2, -1.57, -1.95, -2.3, -2.65]) frond(g, w / 2, h - 60, a, 230 + r() * 150, 44, c, r); });
export const label = (txt, { w = 256, h = 256, size = 190, color = '#d8b25a', bg = null } = {}) => {
  const t = make(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = color; g.font = `${size}px "Young Serif"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + size * .04); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
};
