import * as THREE from 'three/webgpu';
import { createFilm, drawTitles, isBlack } from './film.js';
// Frames are read straight back from a GPU render target: headless Chromium
// cannot present a software WebGPU canvas, and this avoids needing one.
// The 3D picture is w x h; the finished frame, captions included, is W x H.
window.start = async (w, h, W, H) => {
  await document.fonts.load('40px "Young Serif"');
  const gl = document.createElement('canvas'), out = document.createElement('canvas'); out.width = W; out.height = H; const raw = document.createElement('canvas'); raw.width = w; raw.height = h; const rg = raw.getContext('2d');
  const g = out.getContext('2d'), film = await createFilm(gl, w, h), rt = new THREE.RenderTarget(w, h, { depthBuffer: false }); window.film = film;
  window.frame = async (t) => {
    if (isBlack(t)) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return out.toDataURL('image/jpeg', .9); }
    film.draw(t, rt);
    const px = await film.renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h), img = rg.createImageData(w, h), stride = px.length >= w * h * 4 ? Math.round(px.length / h) : w * 4;
    for (let y = 0; y < h; y++) img.data.set(px.subarray(y * stride, y * stride + w * 4), y * w * 4);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
    rg.putImageData(img, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(raw, 0, 0, W, H); drawTitles(g, W, H, t); return out.toDataURL('image/jpeg', .94);
  };
  return film.backend;
};
