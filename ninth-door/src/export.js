import * as THREE from 'three/webgpu';
import { createFilm, drawTitles } from './film.js';
// Frames are read straight back from a GPU render target: headless Chromium
// cannot present a software WebGPU canvas, and this avoids needing one.
window.start = async (w, h) => {
  await document.fonts.load('40px "Young Serif"');
  const gl = document.createElement('canvas'), out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d'), film = await createFilm(gl, w, h), rt = new THREE.RenderTarget(w, h, { depthBuffer: false }); window.film = film;
  window.frame = async (t) => {
    film.draw(t, rt);
    const px = await film.renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h), img = g.createImageData(w, h), stride = px.length >= w * h * 4 ? Math.round(px.length / h) : w * 4;
    for (let y = 0; y < h; y++) img.data.set(px.subarray(y * stride, y * stride + w * 4), y * w * 4);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
    g.putImageData(img, 0, 0); drawTitles(g, w, h, t); return out.toDataURL('image/jpeg', .96);
  };
  return film.backend;
};
