import * as THREE from 'three/webgpu';
import { positionWorld, texture, uv, vec2, vec3, mix, smoothstep, sin, float } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';
export function forest(scene, S, mesh) {
  const r = T.rng(1974);
  // forest floor, uneven away from a worn dirt trail
  const gg = new THREE.PlaneGeometry(70, 70, 140, 140); gg.rotateX(-Math.PI / 2); const p = gg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = THREE.MathUtils.smoothstep(Math.abs(x), 1.2, 7); p.setY(i, k * (.14 * Math.sin(x * .9 + z * .35) + .1 * Math.sin(z * 1.1 - x * .4)) - .01); } gg.computeVertexNormals();
  const gm = new THREE.MeshLambertNodeMaterial(), lt = T.litter(1, 1), q = positionWorld.xz.mul(.42);
  const path = smoothstep(1.35, .55, positionWorld.x.add(sin(positionWorld.z.mul(.9)).mul(.16)).add(sin(positionWorld.z.mul(3.1)).mul(.06)).abs());
  gm.colorNode = mix(texture(lt, q).rgb, texture(lt, q.mul(1.7)).rgb.mul(.5).add(vec3(.085, .06, .04)), path.mul(.8)); mesh(gg, gm, 0, 0, -10);
  // where trees may stand: off the trail, clear of the cabins
  const free = (x, z, m = 0) => Math.abs(x) > 2.1 + m && !(z > -31.5 && z < -22.8 && Math.abs(x) < 3.6) && !(x < -2 && x > -4.6 && z < -12 && z > -17) && ![-3.5, -8.5, -13.5, -18.5].some(c => Math.abs(z - c) < 2.1 && Math.abs(x) > 3.6 && Math.abs(x) < 8.6);
  const barkM = new THREE.MeshLambertNodeMaterial({ map: T.bark() }), needleM = new THREE.MeshLambertNodeMaterial({ map: T.needles(), alphaTest: .4, side: THREE.DoubleSide }), fernM = new THREE.MeshLambertNodeMaterial({ map: T.fern(), alphaTest: .4, side: THREE.DoubleSide });
  const spots = [], hidden = []; let guard = 0;
  while (spots.length < 230 && guard++ < 9000) { const x = (r() - .5) * 44, z = 7 - r() * 48; if (free(x, z) && spots.every(s => Math.hypot(s[0] - x, s[1] - z) > 1.15)) spots.push([x, z]); }
  // pines standing where cabin nine will be
  for (const v of [[-.9, -25], [.8, -24.6], [.1, -26.4], [-1.9, -24.1], [2, -25.6], [-.3, -28], [1.4, -27.6]]) hidden.push(v);
  const variants = [0, 1, 2].map(() => {
    const H = 11 + r() * 3, trunk = new THREE.CylinderGeometry(.05, .21, H, 10, 12), tp = trunk.attributes.position, bx = r() * 6;
    trunk.translate(0, H / 2, 0);
    for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), a = Math.atan2(z, x), f = (1 + .07 * Math.sin(a * 5 + y)) * (1 + .7 * Math.exp(-y * 3.2) * (.6 + .4 * Math.sin(a * 4 + bx))); tp.setXYZ(i, x * f + .09 * Math.sin(y * .5 + bx), y - .1, z * f + .07 * Math.sin(y * .7)); } trunk.computeVertexNormals();
    const wood = [trunk], leaves = [];
    for (let i = 0; i < 16; i++) { const y = 1.5 + r() * 4.5, a = r() * 7, l = .35 + r() * .9, b = new THREE.CylinderGeometry(.004, .02, l, 5); b.translate(0, l / 2, 0); b.rotateZ(-1.25 - r() * .6); b.translate(.1, y, 0); b.rotateY(a); wood.push(b); }
    for (let i = 0; i < 74; i++) { const u = i / 74, y = 3.1 + u * (H - 3), l = (1 - u) * 1.9 + .45, c = new THREE.PlaneGeometry(l, l * .8); c.translate(l / 2, 0, 0); c.rotateX(-1.1 + r() * .7); c.rotateZ(-.18 - r() * .4); c.translate(0, y, 0); c.rotateY(i * 2.4 + r()); leaves.push(c); }
    return [mergeGeometries(wood), mergeGeometries(leaves)];
  });
  const o = new THREE.Object3D();
  // planted in 6 m blocks, near to far, so blocks out of view are skipped
  const block = ([x, z]) => `${Math.floor(x / 6)},${Math.floor(z / 6)}`, blocks = (list) => [...new Set(list.map(block))].map(b => list.filter(t => block(t) === b));
  const plant = (all, parent) => blocks(all).forEach(list => variants.forEach(([w, l], v) => { const mine = list.filter((_, i) => i % 3 === v); for (const [g, m] of [[w, barkM], [l, needleM]]) { const im = new THREE.InstancedMesh(g, m, mine.length); mine.forEach(([x, z], i) => { const k = .75 + ((x * 13.7 + z * 7.3) % 1 + 1) % 1 * .6; o.position.set(x, 0, z); o.rotation.set(Math.sin(x * 9) * .035, x * 5 + z, Math.cos(z * 7) * .035); o.scale.set(k, k, k); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = im.receiveShadow = true; if (mine.length) { im.computeBoundingSphere(); parent.add(im); } } }));
  plant(spots, scene); S.plug = new THREE.Group(); scene.add(S.plug); plant(hidden, S.plug);
  // ferns and undergrowth
  const cards = [0, 1, 2].map(i => { const c = new THREE.PlaneGeometry(1, 1); c.translate(0, .42, 0); c.rotateX(-.25); c.rotateY(i * 2.09); return c; }), fg = mergeGeometries(cards), N = 420, fi = new THREE.InstancedMesh(fg, fernM, N);
  for (let i = 0; i < N;) { const x = (r() - .5) * 24, z = 5 - r() * 36; if (!free(x, z, -.7)) continue; const k = .35 + r() * .6; o.position.set(x, 0, z); o.rotation.set(0, r() * 7, 0); o.scale.set(k, k, k); o.updateMatrix(); fi.setMatrixAt(i++, o.matrix); }
  fi.castShadow = fi.receiveShadow = true; fi.frustumCulled = false; scene.add(fi);
  // stones
  const sg = new THREE.IcosahedronGeometry(1, 3), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), f = 1 + .14 * Math.sin(x * 4 + y * 3) + .1 * Math.sin(z * 5 - y * 4); sp.setXYZ(i, x * f, y * f * .6, z * f); } sg.computeVertexNormals();
  const si = new THREE.InstancedMesh(sg, new THREE.MeshStandardNodeMaterial({ color: 0x4d4a45, roughness: 1 }), 90); for (let i = 0; i < 90; i++) { const s = r() > .5 ? 1 : -1, k = .05 + r() * r() * .3; o.position.set(s * (1.1 + r() * 4), 0, 4 - r() * 26); o.rotation.set(0, r() * 7, 0); o.scale.set(k, k, k); o.updateMatrix(); si.setMatrixAt(i, o.matrix); } si.castShadow = si.receiveShadow = true; si.frustumCulled = false; scene.add(si);
}
