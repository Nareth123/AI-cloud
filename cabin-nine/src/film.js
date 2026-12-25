import * as THREE from 'three/webgpu';
import { Fn, uniform, uv, vec2, vec3, vec4, float, texture, pass, renderOutput, hash, instancedArray, instanceIndex, mix, smoothstep, sin, fract, floor, screenCoordinate, fog, densityFogFactor, color, dot, normalize, length, max, step } from 'three/tsl';
import { mx_fractal_noise_float } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { buildSet, END } from './set.js';
import { buildGuest, buildClerk } from './creature.js';
import C from './cues.json';
export { C };
const K = C.shots, cl = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const n1 = (t, s = 0) => Math.sin(t * 1.3 + s) * .5 + Math.sin(t * 2.9 + s * 2.1) * .3 + Math.sin(t * 5.3 + s * 3.7) * .2;
const h1 = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const isBlack = (t) => t >= K.black && t < K.epilogue;
export async function createFilm(canvas, w, h) {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  await renderer.init();
  const uFog = uniform(.06), uAir = uniform(new THREE.Color()), scene = new THREE.Scene(); scene.background = new THREE.Color(0x070b10);
  scene.fogNode = fog(uAir, densityFogFactor(uFog));
  const S = buildSet(scene), guest = buildGuest(), clerk = buildClerk(); scene.add(guest, clerk);
  const amb = new THREE.HemisphereLight(0x8fb0d8, 0x2a2118, 0); scene.add(amb);
  const moon = new THREE.DirectionalLight(0x86a8d8, 0); moon.position.set(-6, 12, -16); scene.add(moon);
  const cam = new THREE.PerspectiveCamera(52, w / h, .05, 60); scene.add(cam);
  const torch = new THREE.SpotLight(0xffe9c4, 0, 26, .5, 1, 1.25); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = .15; torch.shadow.bias = -.0006; torch.shadow.normalBias = .02;
  scene.add(torch, torch.target);

  // Television: live feed from a second camera, plus static
  const rt = new THREE.RenderTarget(480, 360), tvCam = new THREE.PerspectiveCamera(31, 4 / 3, .05, 60);
  tvCam.position.set(-.05, 1.62, END - 4.2); tvCam.lookAt(0, 1.0, END + 1);
  const uStatic = uniform(0), uSeed = uniform(0), uTv = uniform(0);
  S.screen.material.colorNode = Fn(() => {
    const p = uv(), roll = sin(p.y.mul(9).add(uSeed.mul(.13))).mul(uStatic).mul(.05);
    const feed = dot(texture(rt.texture, vec2(p.x.add(roll), p.y.oneMinus())).rgb, vec3(.3, .6, .1));
    const cell = floor(p.mul(vec2(240, 180))), nz = hash(cell.x.add(cell.y.mul(241)).add(uSeed.mul(7919)));
    const lum = mix(feed.mul(2.6).pow(.72).add(nz.sub(.5).mul(.02)), nz.mul(.8), uStatic).mul(sin(p.y.mul(180 * 3.14)).mul(.13).add(.87));
    const e = p.sub(.5).mul(2), vig = smoothstep(1.02, .82, e.x.abs()).mul(smoothstep(1.02, .82, e.y.abs()));
    return vec3(.72, .9, 1.08).mul(lum.max(.012)).mul(vig).mul(uTv);
  })();

  // Dust: positions come from a compute shader each frame
  const N = 900, dust = instancedArray(N, 'vec3'), uT = uniform(0), uCam = uniform(new THREE.Vector3()), uDir = uniform(new THREE.Vector3(0, 0, -1)), uBeam = uniform(0), uAmb = uniform(0);
  const dustStep = Fn(() => {
    const i = float(instanceIndex), a = hash(i), b = hash(i.add(1000)), c = hash(i.add(2000));
    const size = vec3(2.6, 2.6, 7);
    const drift = vec3(sin(uT.mul(.31).add(a.mul(40))).mul(.12), uT.mul(b.mul(-.03).sub(.012)), sin(uT.mul(.23).add(c.mul(40))).mul(.15));
    const q = vec3(a, b, c).mul(size).add(drift), o = uCam.sub(size.mul(.5));
    dust.element(instanceIndex).assign(fract(q.sub(o).div(size)).mul(size).add(o));
  })().compute(N);
  const dm = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const dp = dust.toAttribute(); dm.positionNode = dp; dm.scaleNode = hash(float(instanceIndex).add(3000)).mul(.0065).add(.002);
  dm.colorNode = Fn(() => {
    const v = dp.sub(uCam), d = length(v), cone = smoothstep(.93, .985, dot(normalize(v), uDir));
    const lit = cone.mul(uBeam).div(d.mul(d).mul(.6).add(.5)).add(uAmb);
    return vec4(vec3(1, .84, .6).mul(lit).mul(smoothstep(.25, .7, d)).mul(smoothstep(.5, .05, length(uv().sub(.5)))), 1);
  })();
  const motes = new THREE.Sprite(dm); motes.count = N; motes.frustumCulled = false; scene.add(motes);

  // Ground mist: drifting noise cards across the trail
  const uMist = uniform(1), mist = new THREE.Group(); scene.add(mist);
  for (let i = 0; i < 7; i++) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const q = uv(), nz = mx_fractal_noise_float(vec3(q.x.mul(5).add(uT.mul(.05 + (i % 3) * .02)).add(i * 7), q.y.mul(2.2), uT.mul(.04).add(i)), 2).mul(.5).add(.5);
    m.colorNode = vec3(.05, .068, .09).mul(uMist); m.opacityNode = nz.mul(smoothstep(0, .45, q.y)).mul(smoothstep(1, .45, q.y).pow(1.6)).mul(smoothstep(0, .2, q.x)).mul(smoothstep(1, .8, q.x)).mul(.62);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.6), m); o.position.set((i % 2 ? 1 : -1) * .8, .85, -1.5 - i * 3.2); o.renderOrder = 2; mist.add(o);
  }

  // Print look: lens fringe, warm halation, faded stock, grain, weave, scratches
  const uFade = uniform(1), uFrame = uniform(0), uWeave = uniform(new THREE.Vector2()), uFringe = uniform(.0016), uBlue = uniform(0);
  const scenePass = pass(scene, cam, { samples: 4 }), tex = scenePass.getTextureNode(), glow = bloom(tex, .42, .75, .72);
  const pipe = new THREE.RenderPipeline(renderer); pipe.outputColorTransform = false;
  pipe.outputNode = Fn(() => {
    const p = uv().add(uWeave), d = p.sub(.5), off = d.mul(dot(d, d)).mul(uFringe.mul(8));
    const col = vec3(tex.sample(p.add(off)).r, tex.sample(p).g, tex.sample(p.sub(off)).b).add(glow.rgb.mul(vec3(1.25, .8, .55)));
    const g = renderOutput(vec4(col, 1)).rgb.toVar(), l = dot(g, vec3(.3, .59, .11));
    g.assign(mix(vec3(l), g, .86)); g.mulAssign(mix(vec3(1.05, .98, .84), vec3(.88, .98, 1.08), uBlue)); g.addAssign(vec3(.018, .013, .012));
    g.mulAssign(smoothstep(.98, .26, length(d.mul(vec2(1.0, .95)))).mul(.88).add(.12));
    const c = floor(screenCoordinate.xy.div(1.5)), gr = hash(c.x.add(c.y.mul(1931)).add(uFrame.mul(6151))).add(hash(c.x.mul(3).add(c.y.mul(877)).add(uFrame.mul(3121)))).sub(1);
    g.addAssign(gr.mul(.062).mul(l.oneMinus().mul(.6).add(.4)));
    const sx = hash(floor(uFrame.div(5))), on = step(.86, hash(floor(uFrame.div(5)).add(77)));
    g.addAssign(smoothstep(.0009, .0002, uv().x.sub(sx).abs()).mul(on).mul(.09));
    return vec4(max(g, 0).mul(uFade), 1);
  })();

  const warm = new THREE.Color(1, .72, .42), look = new THREE.Vector3(), dir = new THREE.Vector3(), right = new THREE.Vector3();
  function setLamp(i, v) { const l = S.lamps[i]; l.L.intensity = 6.5 * v; l.mat.color.copy(warm).multiplyScalar(.03 + 3.2 * v); }

  function update(t) {
    const f = Math.floor(t * C.fps + 1e-4); let px = 0, py = 1.6, pz = 0, tx = 0, ty = 1.5, tz = -10, shake = .006, fov = 52, roll = 0;
    let beam = 0, ambient = .05, blue = 0, tvOn = 0, stat = 0, feed = false, fade = 1, fringe = .0016, gx = .4, gz = 5, gOn = false, tension = 0;
    const lamps = [0, 0, 0, 0]; let desk = 0, bulb = -1, bulbV = 0;
    S.nine.visible = false; S.plug.visible = true; fov = 66; S.door9.leaf.rotation.y = 0; S.door9.knob.rotation.z = 0; S.handset.position.y = .15; S.handset.rotation.z = 0;
    S.bulbs[8].plate.visible = S.bulbs[9].plate.visible = false; let ring = false; for (const [a, d] of C.rings) if (t >= a && t < a + d) ring = true;
    const onBoard = (t >= K.board && t < K.walk) || t >= K.epilogue;
    if (t < K.board) {
      const u = t / 14; pz = lerp(3.2, -4.6, ss(-.12, 1.12, u)); py = 1.5; ty = lerp(2.1, 1.7, u); tz = pz - 8; shake = .003; ambient = .16;
      lamps.fill(1); const fl = (t > 11.2 && t < 11.4) || (t > 11.65 && t < 11.95); if (fl) lamps[3] = .12; fade = ss(0, .5, t); fov = 62;
    } else if (onBoard) {
      const ep = t >= K.epilogue, u = ep ? (t - K.epilogue) / 7.6 : (t - K.board) / 7, e = ss(.12, 1, u);
      px = 40 + lerp(.0, ep ? .38 : .2, e); py = lerp(1.2, 1.3, e); pz = lerp(1.12, .62, e); tx = 40 + lerp(.06, ep ? .42 : .25, e); ty = lerp(.96, 1.25, e); tz = -.35; shake = .0025; fov = 62;
      desk = ep ? 2.4 : 2.8; ambient = .035; bulb = ep ? 9 : 8;
      bulbV = ring ? .55 + .45 * Math.sin(t * 22) : (t > C.rings[ep ? 2 : 0][0] ? .3 : 0); if (ep && t < C.rings[2][0]) bulbV = 0;
      if (ring) { S.handset.position.y = .15 + .0025 * Math.abs(Math.sin(t * 60)); S.handset.rotation.z = .012 * Math.sin(t * 71); }
      if (ep) { S.bulbs[8].plate.visible = true; fade = ss(K.epilogue, K.epilogue + 1, t) * (t > 69.75 ? 0 : 1); }
    } else {
      S.nine.visible = true; S.plug.visible = false; beam = 1; ambient = .012;
      if (t < K.door) {
        const u = t - K.walk, bob = u * Math.PI * 2 * C.stepHz / 2; pz = lerp(-3.2, -18.2, ss(-1.5, 11.6, u)); px = Math.sin(bob) * .035; py = 1.6 + Math.abs(Math.cos(bob)) * .035;
        const peek = ss(24.6, 25.4, t) * (1 - ss(26.6, 27.4, t)), peek2 = ss(27.8, 28.5, t) * (1 - ss(29.4, 30.1, t)); tx = -2.6 * peek + 2.8 * peek2; if (t > 24.6 && t < 26.25) { gOn = true; gx = -3.1; gz = -15.8; } ty = 1.4; tz = pz - 6 + Math.abs(tx) * .4; shake = .016; roll = Math.sin(bob) * .006;
        for (let i = 0; i < 4; i++) { const o = C.lampsOut[i]; lamps[i] = t > o ? 0 : t > o - .35 ? (h1(f + i * 9) > .5 ? .5 : .12) : .5; } fade = 1;
      } else if (t < K.tv) {
        const u = (t - K.door) / 8; pz = lerp(-20.4, -22.35, ss(0, 1.05, u)); tz = END - .5; ty = 1.38; shake = .009; tension = ss(34, 39, t);
        const hd = C.handle; S.door9.knob.rotation.z = 1.1 * ss(hd, hd + .5, t) - 1.1 * ss(hd + .5, hd + .6, t) + 1.1 * ss(hd + .75, hd + 1.0, t);
        const [a, b] = C.doorOpen; S.door9.leaf.rotation.y = 1.75 * (.12 * ss(a, a + .5, t) + .88 * ss(a + 1.1, b, t)); tvOn = 1; stat = 1; beam = lerp(1, .55, tension);
      } else {
        S.door9.leaf.rotation.y = 1.75; tvOn = 1;
        if (t < K.turn) {
          const u = (t - K.tv) / 12; pz = lerp(-25.6, -27.25, ss(0, .72, u)); py = lerp(1.5, 1.02, ss(0, .72, u)); tx = lerp(0, -.09, u); ty = .95; tz = END - 4.4; shake = .007; beam = .16; feed = true; blue = .5; fringe = .0024;
          let near = 0; for (const b of C.bursts) { if (t >= b + .18) near++; stat = Math.max(stat, t < b ? 0 : 1 - ss(b + .22, b + .55, t)); } stat = Math.max(stat, 1 - ss(K.tv + .8, K.tv + 2, t), .06);
          gOn = near > 0; gz = [0, -10, -17, -21.4, -24.1][near]; gx = [0, .42, .42, .38, .36][near]; lamps[0] = .8; lamps[1] = .35; lamps[2] = near < 3 ? .25 : 0;
        } else {
          const y1 = ss(K.turn, K.turn + .75, t), y2 = ss(K.back + .55, C.scare, t), yaw = Math.PI * (1 - y1) + Math.PI * y2;
          pz = lerp(-27.2, -25.0, y1); py = lerp(1.05, 1.6, y1); tx = Math.sin(yaw) * 5; tz = pz + Math.cos(yaw) * 5; ty = 1.45; shake = .014; blue = .25; beam = .95;
          lamps[0] = t < C.lastLampOut ? .8 : 0; lamps[1] = t < C.lastLampOut ? .35 : 0; tvOn = t < K.turn + .6 ? 1 : 0; stat = 1;
          if (t > K.back) { gOn = true; tvOn = 1; gx = -.02; const lunge = ss(C.scare + .55, C.scare + 1.5, t); const gd = lerp(1.0, .4, lunge); gz = pz - gd; beam = lerp(.06, .024, lunge); py = 1.62 + .2 * lunge; ty = lerp(1.45, py + (1.83 - py) / gd * 5, y2); fov = lerp(66, 60, lunge); shake = .02 + .03 * lunge; fringe = .0016 + .008 * ss(C.scare, C.scare + 1, t); tension = 1; roll = .1 * y2; }
          if (t >= K.black) fade = 0;
        }
      }
    }
    // state -> scene
    const sx = n1(t * 1.6, 1) * shake, sy = n1(t * 1.9, 4) * shake; cam.position.set(px + sx, py + sy, pz); look.set(tx + n1(t * 1.4, 7) * shake * 5, ty + n1(t * 1.7, 9) * shake * 4, tz); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(look); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    cam.getWorldDirection(dir); right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    torch.position.copy(cam.position).addScaledVector(right, .16); torch.position.y -= .14; torch.target.position.copy(cam.position).addScaledVector(dir, 6); torch.target.position.x += n1(t * 1.1, 20) * .16 * (tension > .9 ? .2 : 1); torch.target.position.y += n1(t * .9, 31) * .12; if (tension > .9 && t > K.back) torch.target.position.lerp(new THREE.Vector3(gx, 1.8, gz + .1), ss(K.back + .8, C.scare, t)); torch.target.updateMatrixWorld(); torch.intensity = 34 * beam; const inside = t >= K.tv && t < K.black; uFog.value = onBoard ? .01 : inside ? .045 : .05; const air = onBoard ? .1 : inside ? .3 : t < K.board ? 1 : lerp(.8, .4, ss(24, 31, t)); uAir.value.setRGB(.017, .03, .044).multiplyScalar(air); scene.background.copy(uAir.value); S.outside.visible = !onBoard; S.windows.forEach(w => w.m.color.setRGB(1, .5, .16).multiplyScalar(.004 + 1.5 * lamps[w.i]));
    uDir.value.copy(torch.target.position).sub(cam.position).normalize(); uCam.value.copy(cam.position); uBeam.value = beam * .8; uAmb.value = Math.max(...lamps) * .022 + desk * .012; uT.value = t;
    lamps.forEach((v, i) => setLamp(i, v)); amb.intensity = onBoard ? .12 : ambient > .1 ? .75 : t < K.tv ? .3 : .06; moon.intensity = onBoard ? 0 : ambient > .1 ? 2.6 : t < K.tv ? .9 : .3; uMist.value = onBoard ? 0 : Math.max(...lamps) * .5 + .5; S.deskLight.intensity = desk; S.desk.visible = onBoard;
    S.bulbs.forEach((b, i) => b.m.emissiveIntensity = i === bulb ? 7 * bulbV : 0); if (bulb >= 0) S.bulbLight.position.set(S.bulbs[bulb].x, S.bulbs[bulb].y, -.22); S.bulbLight.intensity = bulb >= 0 ? .35 * bulbV : 0;
    uTv.value = tvOn * 1.7 + .02; uStatic.value = stat; uSeed.value = f % 997; S.tvLight.intensity = tvOn * (feed ? 1.3 : 1.9) * (.8 + .2 * h1(Math.floor(f / 3)) + stat * .15);
    guest.position.set(gx, 0, gz); guest.rotation.y = t > K.turn || t < K.tv ? 0 : Math.PI; guest.userData.head.rotation.set(t > K.back ? .05 : .12, 0, t > K.back ? .16 + Math.sin(t * 31) * .02 : .22);
    clerk.position.set(-.3, 0, -25.3); clerk.rotation.z = n1(t, 3) * .008; clerk.userData.lens.position.y = 1.08 + n1(t * 2, 5) * .01;
    uFade.value = fade; uFrame.value = f % 4093; uBlue.value = blue; uFringe.value = fringe; uWeave.value.set((h1(f) - .5) * .0011, (h1(f + 500) - .5) * .0014 + Math.sin(t * 4) * .0004);
    return { feed, gOn, lit: beam > 0, facingIn: feed || t > K.back + .75 };
  }
  function draw(t, target = null) {
    const s = update(t); torch.shadow.autoUpdate = false; renderer.compute(dustStep);
    if (s.feed) {
      guest.visible = s.gOn; clerk.visible = true; S.screen.visible = false; motes.visible = false; const ti = torch.intensity, ai = amb.intensity, mi = moon.intensity; torch.intensity = 0; amb.intensity = 1.1; moon.intensity = 3; mist.visible = false; uFog.value = .02; S.lamps.forEach(l => { l.L.intensity *= 5; }); const tl = S.tvLight.intensity; S.tvLight.intensity = .5;
      renderer.setRenderTarget(rt); renderer.render(scene, tvCam); torch.intensity = ti; amb.intensity = ai; moon.intensity = mi; mist.visible = true; uFog.value = .045; S.tvLight.intensity = tl; S.lamps.forEach(l => { l.L.intensity /= 5; }); S.screen.visible = true; motes.visible = true;
    }
    if (s.facingIn && t < K.black) S.outside.visible = mist.visible = false; else mist.visible = true; torch.shadow.autoUpdate = s.lit;
    clerk.visible = false; guest.visible = !s.feed && s.gOn; renderer.setRenderTarget(target); pipe.render(); renderer.setRenderTarget(null);
  }
  return { renderer, draw, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', cam, scene };
}

// Titles are drawn on a 2D canvas so the live page and the MP4 share them.
const LINES = [[5.4, 8.8, 'Pine Hollow, 1974'], [9.4, 13.4, 'Eight cabins in these woods'], [15, 17.6, '3:07 a.m.|A call from cabin nine'], [18.4, 20.8, 'There is no cabin nine'], [41.6, 43.4, 'The picture was live'], [63.2, 65.6, 'The next night,|there were nine cabins'], [66.8, 69.6, 'Cabin ten is calling']];
export function drawTitles(g, w, h, t) {
  const a = (s, e) => ss(s, s + .45, t) * (1 - ss(e - .35, e, t)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = w * .025;
  if (t < 5) { g.globalAlpha = ss(.3, 1, t) * (1 - ss(4.2, 4.9, t)); g.fillStyle = '#e0452b'; g.font = `${w * .145}px "Young Serif"`; g.fillText('Cabin Nine', w / 2, h * .34); }
  // Captions sit above the app's own caption area and clear of its right-hand buttons.
  g.font = `${w * .062}px "Young Serif"`; g.fillStyle = '#f3e4c0';
  for (const [s, e, txt] of LINES) if (t > s && t < e) { g.globalAlpha = a(s, e); txt.split('|').forEach((l, i) => g.fillText(l, w * .48, h * .74 + i * w * .082)); }
  g.globalAlpha = 1; g.shadowBlur = 0;
}
