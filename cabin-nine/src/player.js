import { createFilm, drawTitles, C } from './film.js';
const $ = (i) => document.getElementById(i), stage = $('stage'), snd = $('snd'), vid = $('vid'), seek = $('seek'), g = $('titles').getContext('2d');
let film, last = -1;
const show = (t) => {
  const f = Math.floor(t * C.fps); if (!film || f === last) return; last = f; const q = f / C.fps;
  film.draw(q); g.clearRect(0, 0, 720, 1280); drawTitles(g, 720, 1280, q);
  if (document.activeElement !== seek || !snd.paused) seek.value = q; $('time').textContent = `${Math.floor(q / 60)}:${String(Math.floor(q % 60)).padStart(2, '0')}`;
};
const loop = () => { show(Math.min(snd.currentTime, C.duration - .05)); $('toggle').textContent = snd.paused ? 'Play' : 'Pause'; requestAnimationFrame(loop); };
const toggle = () => { if (stage.classList.contains('rec') || !film) return; stage.classList.add('live'); if (snd.paused) { if (snd.ended) snd.currentTime = 0; snd.play().catch(() => {}); } else snd.pause(); };
$('play').onclick = $('toggle').onclick = $('titles').onclick = toggle;
$('rec').onclick = () => { snd.pause(); stage.classList.remove('live'); stage.classList.add('rec'); $('bar').style.visibility = 'hidden'; vid.play().catch(() => {}); };
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen?.())?.catch?.(() => {});
seek.oninput = () => { stage.classList.add('live'); snd.currentTime = +seek.value; };
addEventListener('keydown', (e) => { if (e.code === 'Space' && !/BUTTON|INPUT/.test(e.target.tagName)) { e.preventDefault(); toggle(); } });
try {
  // load the whole soundtrack first so seeking works on any host
  snd.src = URL.createObjectURL(await (await fetch('soundtrack.mp3')).blob());
  await document.fonts.load('40px "Young Serif"'); film = await createFilm($('gl'), 720, 1280);
  // draw one frame of every shot first so shaders are compiled before play
  for (const t of [9, 16, 23, 37, 50, 54, 59, 66]) { film.draw(t); await new Promise(requestAnimationFrame); }
  $('play').textContent = 'Play'; $('play').title = `Rendering with ${film.backend}`; for (const i of ['play', 'toggle', 'seek']) $(i).disabled = false; loop();
} catch (e) { console.error(e); $('play').textContent = 'Live 3D is not available here'; }
