// node tools/render.mjs stills 8,17,30   |   node tools/render.mjs all [workers]
import { createRequire } from 'node:module'; import http from 'node:http'; import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [mode = 'all', arg] = process.argv.slice(2), W = +(process.env.W || 720), H = +(process.env.H || 1280), OUT = process.env.OUT || 'frames'; mkdirSync(OUT, { recursive: true });
const C = JSON.parse(readFileSync('src/cues.json')), total = C.fps * C.duration;
const srv = http.createServer((q, r) => { const f = path.join('public', path.basename(q.url)); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(readFileSync(f)); }).listen(0);
const url = `http://localhost:${srv.address().port}/export.html`;
let todo = mode === 'stills' ? arg.split(',').map(t => ({ t: +t, f: `${OUT}/s_${t.padStart(5, '0')}.jpg` })) : Array.from({ length: total }, (_, i) => ({ t: i / C.fps, f: `${OUT}/${String(i).padStart(5, '0')}.jpg` })).filter(j => !existsSync(j.f));
let done = 0; const n = todo.length, t0 = Date.now();
async function worker(k) {
  const b = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const p = await b.newPage(); let errs = 0; p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && errs++ < 6) console.log(m.text().slice(0, 700)); });
  await p.goto(url); await p.waitForFunction('window.start'); const be = await p.evaluate(([w, h]) => window.start(w, h, 1080, 1920), [W, H]); if (!k) console.log('backend', be);
  if (be !== 'WebGPU') console.log('WARNING: not using WebGPU');
  while (todo.length) { const j = todo.shift(), s = await p.evaluate(t => window.frame(t), j.t); writeFileSync(j.f, Buffer.from(s.split(',')[1], 'base64')); if (++done % 100 === 0 || mode === 'stills') console.log(done, '/', n, ((Date.now() - t0) / done / 1000).toFixed(2), 's/frame'); }
  await b.close();
}
await Promise.all(Array.from({ length: mode === 'stills' ? 1 : +(arg || 3) }, (_, k) => worker(k))); srv.close();
