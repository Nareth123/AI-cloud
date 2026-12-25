import * as THREE from 'three/webgpu';
import * as T from './textures.js';
export const END = -24, W = 1.35, H = 2.65;
const std = (o) => new THREE.MeshStandardNodeMaterial(o);
export function buildSet(scene) {
  const S = { lamps: [], digits: [] };
  const mesh = (geo, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, parent) => { const m = mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent); m.castShadow = true; return m; };
  const paperM = std({ map: T.wallpaper(20), roughness: .85 }), paperEnd = std({ map: T.wallpaper(1), roughness: .85 });
  const panel = std({ map: T.wood(26, 1), roughness: .5 }), trim = std({ map: T.wood(1, 1, [52, 25, 12], 8), roughness: .45 }), doorM = std({ map: T.wood(1, 1, [92, 46, 22], 15), roughness: .42 });
  const nine = std({ map: T.wood(1, 1, [58, 12, 9], 21), roughness: .38 }), brass = std({ color: 0xb98a3a, metalness: .75, roughness: .32 });
  const floor = mesh(new THREE.PlaneGeometry(W * 2, 27), std({ map: T.carpet(2, 20), roughness: 1 }), 0, 0, END / 2 + 1.5); floor.rotation.x = -Math.PI / 2;
  const ceil = mesh(new THREE.PlaneGeometry(W * 2, 27), std({ map: T.plaster(2, 18), roughness: 1 }), 0, H, END / 2 + 1.5); ceil.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    const w = mesh(new THREE.PlaneGeometry(27, H - .95), paperM, s * W, .95 + (H - .95) / 2, END / 2 + 1.5); w.rotation.y = -s * Math.PI / 2;
    const p = mesh(new THREE.PlaneGeometry(27, .95), panel, s * W, .475, END / 2 + 1.5); p.rotation.y = -s * Math.PI / 2;
    box(.05, .06, 27, trim, s * (W - .02), .95, END / 2 + 1.5); box(.04, .14, 27, trim, s * (W - .015), .07, END / 2 + 1.5); box(.06, .08, 27, trim, s * (W - .02), H - .04, END / 2 + 1.5);
  }
  const back = mesh(new THREE.PlaneGeometry(W * 2, H), paperEnd, 0, H / 2, 3); back.rotation.y = Math.PI;
  const mkDoor = (n, mat) => {
    const g = new THREE.Group(), leaf = new THREE.Group(); leaf.position.set(-.45, 0, 0); g.add(leaf);
    box(.9, 2.05, .05, mat, .45, 1.025, 0, leaf);
    for (const [y, h] of [[.52, .7], [1.42, .82]]) for (const x of [.25, .65]) { box(.3, h, .02, trim, x, y, .024, leaf); box(.25, h - .05, .03, mat, x, y, .026, leaf); }
    const num = mesh(new THREE.PlaneGeometry(.17, .17), std({ map: T.label(String(n)), transparent: true, metalness: .3, roughness: .4 }), .45, 1.87, .045, leaf);
    const knob = new THREE.Group(); knob.position.set(.82, 1.0, .03); leaf.add(knob);
    const kb = mesh(new THREE.SphereGeometry(.032, 24, 16), brass, 0, 0, .05, knob); kb.castShadow = true;
    const st = mesh(new THREE.CylinderGeometry(.012, .012, .05, 12), brass, 0, 0, .025, knob); st.rotation.x = Math.PI / 2;
    box(.062, .012, .012, brass, 0, 0, .083, knob); box(.06, .16, .008, brass, .82, .97, .028, leaf);
    for (const s of [-1, 1]) box(.09, 2.14, .1, trim, s * .5, 1.07, 0, g);
    box(1.09, .1, .1, trim, 0, 2.11, 0, g);
    scene.add(g); return { g, leaf, knob, num };
  };
  [-3.5, -8.5, -13.5, -18.5].forEach((z, i) => [-1, 1].forEach((s, k) => { const d = mkDoor(i * 2 + k + 1, doorM); d.g.position.set(s * (W - .03), 0, z); d.g.rotation.y = -s * Math.PI / 2; }));
  // end wall, with an opening that is papered over until the ninth door appears
  const side = (W * 2 - .98) / 2;
  for (const s of [-1, 1]) { const m = box(side, H, .12, paperEnd, s * (.49 + side / 2), H / 2, END - .06); m.castShadow = true; box(side, .95, .14, trim, s * (.49 + side / 2), .475, END - .06); }
  box(.98, H - 2.1, .12, paperEnd, 0, 2.1 + (H - 2.1) / 2, END - .06);
  S.plug = new THREE.Group(); scene.add(S.plug); box(.99, 2.1, .11, paperEnd, 0, 1.05, END - .055, S.plug); box(.99, .95, .14, trim, 0, .475, END - .06, S.plug);
  box(.62, .8, .04, trim, 0, 1.6, END + .02, S.plug); mesh(new THREE.PlaneGeometry(.5, .68), std({ map: T.plaster(1, 1, '#23301f'), roughness: .5 }), 0, 1.6, END + .045, S.plug);
  S.door9 = mkDoor(9, nine); S.door9.g.position.set(0, 0, END + .01);
  // ceiling globes
  for (const z of [-2, -8, -14, -20]) {
    const mat = new THREE.MeshBasicNodeMaterial({ color: 0xffffff }); mesh(new THREE.SphereGeometry(.13, 32, 20), mat, 0, H - .16, z).receiveShadow = false; mesh(new THREE.CylinderGeometry(.09, .11, .05, 24), brass, 0, H - .025, z);
    const L = new THREE.PointLight(0xffb066, 0, 11, 1.7); L.position.set(0, H - .36, z); scene.add(L); S.lamps.push({ L, mat, z });
  }
  // room nine
  const rm = std({ map: T.plaster(3, 2, '#4b4636'), roughness: 1, side: THREE.DoubleSide }), rz = END - 3.1;
  const f2 = mesh(new THREE.PlaneGeometry(4.4, 6), std({ map: T.wood(3, 4, [48, 30, 20], 31), roughness: .7 }), 0, .001, rz); f2.rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(4.4, 6), rm, 0, 2.6, rz).rotation.x = Math.PI / 2; mesh(new THREE.PlaneGeometry(4.4, 2.6), rm, 0, 1.3, rz - 3);
  for (const s of [-1, 1]) { mesh(new THREE.PlaneGeometry(6, 2.6), rm, s * 2.2, 1.3, rz).rotation.y = -s * Math.PI / 2; mesh(new THREE.PlaneGeometry(1.7, 2.6), rm, s * 1.35, 1.3, END - .13).rotation.y = Math.PI; }
  // television: walnut cabinet on splayed legs
  const tv = new THREE.Group(); tv.position.set(0, 0, END - 4.6); scene.add(tv); S.tv = tv;
  box(1.02, .66, .5, doorM, 0, .93, 0, tv); box(.98, .62, .02, std({ color: 0x14100c, roughness: .4 }), 0, .93, .25, tv);
  for (const x of [-.42, .42]) for (const z of [-.18, .18]) { const l = mesh(new THREE.CylinderGeometry(.022, .012, .62, 10), trim, x * 1.04, .31, z * 1.1, tv); l.rotation.z = Math.sign(x) * .1; }
  for (const y of [1.1, .98]) { const k = mesh(new THREE.CylinderGeometry(.035, .035, .03, 24), brass, .39, y, .27, tv); k.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 7; i++) box(.13, .008, .012, brass, .39, .86 - i * .025, .262, tv);
  for (const s of [-1, 1]) { const a = mesh(new THREE.CylinderGeometry(.004, .004, .6, 6), brass, s * .16, 1.52, 0, tv); a.rotation.z = -s * .6; }
  const sg = new THREE.PlaneGeometry(.7, .525, 24, 18), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) / .35, y = sp.getY(i) / .2625; sp.setZ(i, .035 * (1 - (x * x + y * y) / 2)); }
  S.screen = mesh(sg, new THREE.MeshBasicNodeMaterial(), -.09, .94, .262, tv);
  S.tvLight = new THREE.PointLight(0x9fc4ff, 0, 7, 1.6); S.tvLight.position.set(-.09, 1.0, END - 3.95); scene.add(S.tvLight);
  // the night desk switchboard, on its own little stage
  const D = new THREE.Group(); D.position.set(40, 0, 0); scene.add(D); S.desk = D;
  mesh(new THREE.PlaneGeometry(5, 3), std({ map: T.wallpaper(2), roughness: .85 }), 0, 1.5, -.5, D);
  box(3, .06, 1.1, doorM, 0, .75, .1, D);
  box(1.0, .5, .12, trim, .1, 1.24, -.42, D); box(.94, .44, .02, std({ color: 0x1b1611, roughness: .5 }), .1, 1.24, -.355, D);
  S.bulbs = [];
  for (let i = 0; i < 10; i++) {
    const x = .1 - .36 + (i % 5) * .18, y = 1.35 - Math.floor(i / 5) * .2;
    const c = mesh(new THREE.CylinderGeometry(.03, .03, .012, 28), brass, x, y, -.343, D); c.rotation.x = Math.PI / 2;
    const m = new THREE.MeshStandardNodeMaterial({ color: 0x3a0f08, roughness: .25, emissive: 0xff2a10, emissiveIntensity: 0 });
    const b = mesh(new THREE.SphereGeometry(.021, 24, 16), m, x, y, -.335, D); b.scale.z = .7;
    const plate = mesh(new THREE.PlaneGeometry(.085, .05), std({ map: T.label(String(i + 1), { w: 170, h: 100, size: 82, color: '#20150c', bg: '#d9c698' }), roughness: .7 }), x, y - .068, -.342, D);
    S.bulbs.push({ m, plate, x: 40 + x, y });
  }
  const ph = new THREE.Group(); ph.position.set(-.52, .78, .02); ph.rotation.y = .35; D.add(ph); S.phone = ph;
  const bake = std({ color: 0x0d0b0a, roughness: .22 });
  const bg = new THREE.CylinderGeometry(.1, .17, .11, 4, 1); bg.rotateY(Math.PI / 4); const bm = mesh(bg, bake, 0, .055, 0, ph); bm.castShadow = true; bm.scale.set(1, 1, .95);
  const dial = new THREE.Group(); dial.position.set(0, .07, .095); dial.rotation.x = -.95; ph.add(dial);
  const dm = mesh(new THREE.CylinderGeometry(.056, .056, .012, 40), std({ color: 0xc9b98f, roughness: .5 }), 0, 0, 0, dial); dm.rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) { const a = i * .52 + .5, h = mesh(new THREE.CylinderGeometry(.0085, .0085, .004, 16), bake, Math.cos(a) * .041, Math.sin(a) * .041, .008, dial); h.rotation.x = Math.PI / 2; }
  mesh(new THREE.SphereGeometry(.018, 20, 12), brass, 0, 0, .004, dial).scale.z = .4;
  const hs = new THREE.Group(); hs.position.set(0, .15, -.01); ph.add(hs); S.handset = hs;
  const hb = mesh(new THREE.CapsuleGeometry(.017, .17, 8, 20), bake, 0, .012, 0, hs); hb.rotation.z = Math.PI / 2; hb.castShadow = true;
  for (const s of [-1, 1]) { const e = mesh(new THREE.CylinderGeometry(.027, .034, .035, 28), bake, s * .1, -.008, 0, hs); e.castShadow = true; box(.012, .04, .05, bake, s * .055, -.022, 0, hs); }
  // bell and ledger
  mesh(new THREE.SphereGeometry(.05, 28, 14, 0, 7, 0, Math.PI / 2), brass, .62, .79, .22, D);
  const led = box(.36, .03, .26, std({ color: 0x4a1410, roughness: .7 }), .12, .795, .16, D); led.rotation.y = -.12; const pg = box(.33, .012, .24, std({ color: 0xc9b88e, roughness: .9 }), .12, .815, .16, D); pg.rotation.y = -.12;
  S.deskLight = new THREE.PointLight(0xffb870, 0, 4, 1.7); S.deskLight.position.set(39.1, 1.95, .9); scene.add(S.deskLight);
  S.bulbLight = new THREE.PointLight(0xff3015, 0, 1.6, 1.8); scene.add(S.bulbLight);
  return S;
}
