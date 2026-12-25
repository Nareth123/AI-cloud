import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './textures.js';
const G = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));

// The guest. Local origin at the floor, facing +z, about 2.05 m tall.
export function buildGuest() {
  const r = rng(77), root = new THREE.Group();
  const skin = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .55 });
  // head: a sphere pushed in at the sockets and mouth
  const hg = new THREE.SphereGeometry(1, 128, 96); const p = hg.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); let k = 1;
    if (z > 0) {
      const eye = G(Math.abs(x), y, .36, .16, .2, .17), mouth = G(x, y, 0, -.56, .17, .27);
      const nose = G(x, y, 0, -.1, .09, .2), cheek = G(Math.abs(x), y, .5, -.32, .16, .3), brow = G(Math.abs(x), y, .33, .4, .26, .09);
      z += -.34 * eye - .5 * mouth + .17 * nose - .13 * cheek + .07 * brow;
      k = 1 - .97 * Math.min(1, eye * 1.25) - .98 * Math.min(1, mouth * 1.35) - .3 * cheek;
      k *= 1 - .5 * G(Math.abs(x), y, .05, -.23, .035, .03);
    }
    const jaw = y < 0 ? 1 + y * .28 : 1; x *= jaw;
    const vein = .9 + .1 * Math.sin(x * 23 + Math.sin(y * 17) * 2.4);
    k = Math.max(.012, k * vein);
    p.setXYZ(i, x * .098, y * .145, z * .112); col.push(.74 * k, .69 * k, .6 * k);
  }
  hg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); hg.computeVertexNormals();
  const head = new THREE.Group(); head.position.set(0, 1.86, .02);
  head.add(new THREE.Mesh(hg, skin));
  const glint = new THREE.MeshBasicNodeMaterial({ color: 0xb8a888 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.0021, 10, 8), glint); e.position.set(s * .035, .021, .083); head.add(e); }
  const tooth = new THREE.MeshStandardNodeMaterial({ color: 0x9b8a62, roughness: .4 });
  for (let i = -3; i <= 3; i++) for (const s of [1, -1]) {
    const t = new THREE.Mesh(new THREE.ConeGeometry(.0032, .013 + r() * .006, 5), tooth);
    t.position.set(i * .0052, -.081 + s * .024 - s * Math.abs(i) * .003, .073 - Math.abs(i) * .0012); if (s > 0) t.rotation.x = Math.PI; head.add(t);
  }
  // hair: loose strands falling from the scalp
  const hair = [];
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, face = Math.sin(a) > .45, u = face ? .9 + r() * .1 : .35 + r() * .65;
    let sx = Math.cos(a), sz = Math.sin(a);
    if (face) sx = Math.sign(sx || 1) * (.12 + r() * .55);
    const y0 = .145 * Math.sin(u * 1.45), q = Math.sqrt(Math.max(0, 1 - (y0 / .15) ** 2));
    const len = .5 + r() * .42, side = face ? Math.sign(sx) * (.065 + r() * .04) : sx * .115;
    const pts = [new THREE.Vector3(sx * .09 * q, y0 + .008, sz * .1 * q), new THREE.Vector3(side, .04, face ? .075 + r() * .035 : sz * .125),
      new THREE.Vector3(side * 1.05 + (r() - .5) * .045, -.16, face ? .08 + r() * .05 : sz * .135), new THREE.Vector3(side * 1.15 + (r() - .5) * .07, -.16 - len * .4, (face ? .11 : sz * .15) + (r() - .5) * .05), new THREE.Vector3(side * 1.1 + (r() - .5) * .15, -.1 - len, (face ? .13 : sz * .15) + (r() - .5) * .08)];
    hair.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .0009 + r() * .0016, 3));
  }
  const cap = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, 1.0); cap.scale(.103, .152, .118); cap.rotateX(-.35); hair.push(cap);
  const hm = new THREE.Mesh(mergeGeometries(hair.map(g => { g.deleteAttribute('uv'); return g; })), new THREE.MeshStandardNodeMaterial({ color: 0x0b0807, roughness: .42, side: THREE.DoubleSide }));
  hm.castShadow = true; head.add(hm); root.add(head);
  // nightgown with vertical folds and a torn hem
  const prof = [[.045, 1.76], [.06, 1.71], [.17, 1.66], [.2, 1.58], [.165, 1.35], [.15, 1.15], [.19, .9], [.23, .5], [.27, .12]].map(([x, y]) => new THREE.Vector2(x, y));
  const lathe = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(60), 120), lp = lathe.attributes.position, lc = [];
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i), a = Math.atan2(z, x), low = THREE.MathUtils.clamp((1.5 - y) / 1.4, 0, 1);
    const f = 1 + low * (.09 * Math.sin(a * 13 + y * 1.5) + .05 * Math.sin(a * 29 + 1));
    const hem = y < .4 ? (.4 - y) * .5 * Math.sin(a * 17) * Math.sin(a * 41 + 2) : 0;
    lp.setXYZ(i, x * f, y + hem, z * f * .68);
    const fold = .62 + .38 * Math.sin(a * 24 + Math.sin(y * 9 + a * 3) * 1.6), stain = .55 + .45 * Math.sin(a * 3.1 + y * 6) * Math.sin(y * 11 - a * 2); const d = (y > 1.7 ? .3 : .46 - .28 * low) * fold * (.6 + .4 * stain) * (y < .5 ? .4 + y * 1.2 : 1); lc.push(d * .86, d * .9, d * .88);
  }
  lathe.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); lathe.computeVertexNormals();
  const gown = new THREE.Mesh(lathe, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })); gown.castShadow = true; root.add(gown);
  // arms that reach below the knee, long fingers
  const limb = new THREE.MeshStandardNodeMaterial({ color: 0x8d8070, roughness: .6 });
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * .165, 1.625, 0);
    const c = new THREE.CatmullRomCurve3([[0, 0, 0], [s * .06, -.3, 0], [s * .075, -.58, .01], [s * .06, -.9, .06], [s * .055, -1.02, .07]].map(v => new THREE.Vector3(...v)));
    const a = new THREE.Mesh(new THREE.TubeGeometry(c, 30, .021, 10), limb); a.castShadow = true; arm.add(a);
    for (let f = 0; f < 5; f++) {
      const o = (f - 2) * .013, L = .15 + (f % 4 ? .05 : 0);
      const fc = new THREE.CatmullRomCurve3([[s * .055, -1.0, .07 + o * .6], [s * .055 + o * .3, -1.07, .075 + o * 1.4], [s * .05 + o * .4, -1.07 - L * .55, .09 + o * 1.9], [s * .042 + o * .4, -1.05 - L, .075 + o * 2.1]].map(v => new THREE.Vector3(...v)));
      arm.add(new THREE.Mesh(new THREE.TubeGeometry(fc, 14, .0062, 6), limb));
    }
    root.add(arm);
  }
  root.userData.head = head; return root;
}

// The clerk, only ever seen on the television, facing -z with a torch in hand.
export function buildClerk() {
  const g = new THREE.Group(), suit = new THREE.MeshStandardNodeMaterial({ color: 0x6a5442, roughness: .9 }), shirt = new THREE.MeshStandardNodeMaterial({ color: 0xb8a98a, roughness: .9 }), skin = new THREE.MeshStandardNodeMaterial({ color: 0x9a7358, roughness: .7 }), hair = new THREE.MeshStandardNodeMaterial({ color: 0x140d09, roughness: .8 });
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  add(new THREE.CapsuleGeometry(.2, .42, 8, 24), suit, 0, 1.16, 0, .95, 1, .6);
  add(new THREE.CapsuleGeometry(.1, .3, 6, 16), shirt, 0, 1.28, -.07, .5, 1, .6);
  add(new THREE.CylinderGeometry(.05, .06, .14, 16), skin, 0, 1.52, 0);
  add(new THREE.SphereGeometry(.1, 32, 24), skin, 0, 1.66, 0, .9, 1.22, 1);
  add(new THREE.SphereGeometry(.106, 32, 24), hair, 0, 1.7, .022, .96, 1.14, 1);
  // ranger hat
  const felt = new THREE.MeshStandardNodeMaterial({ color: 0x8a6a44, roughness: .95 }), band = new THREE.MeshStandardNodeMaterial({ color: 0x20130b, roughness: .8 });
  add(new THREE.CylinderGeometry(.215, .22, .014, 40), felt, 0, 1.745, 0, .92, 1, 1.08); add(new THREE.CylinderGeometry(.07, .108, .14, 28), felt, 0, 1.82, 0); add(new THREE.CylinderGeometry(.109, .112, .03, 28), band, 0, 1.766, 0);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(.012, 10, 8), hair, s * .034, 1.675, -.094);
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(.055, .5, 6, 12), suit, s * .23, 1.13, 0, 1, 1, 1, 0, s * .1); add(new THREE.CapsuleGeometry(.08, .75, 6, 12), suit, s * .1, .45, 0); }
  add(new THREE.CapsuleGeometry(.045, .26, 6, 12), suit, .27, 1.05, -.17, 1, 1, 1, 1.4);
  const lens = add(new THREE.SphereGeometry(.034, 20, 16), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(9, 8, 6) }), .27, 1.08, -.37);
  g.userData.lens = lens; return g;
}
