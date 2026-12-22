// Все модели собраны из простых фигур: картинок и внешних файлов нет.
import * as T from './vendor/three.min.js';
const { RoundedBoxGeometry, mergeGeometries } = T;

const vmat = new T.MeshLambertMaterial({ vertexColors: true });
const col = new T.Color();

// --- геометрия с цветом в вершинах ---
export const box = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r, w = 14, h = 10) => new T.SphereGeometry(r, w, h);
export const cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);
export function part(geo, color, x = 0, y = 0, z = 0, o = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  const m = new T.Matrix4().compose(
    new T.Vector3(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)),
    new T.Vector3(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1));
  g.applyMatrix4(m);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  col.set(color);
  for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
export const merge = parts => mergeGeometries(parts);
export function mesh(parts, cast = true) {
  const m = new T.Mesh(merge(parts), vmat); m.castShadow = cast; m.receiveShadow = true; return m;
}
export function group(...kids) { const g = new T.Group(); kids.forEach(k => g.add(k)); return g; }
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
const texMesh = (geo, tex) => { const m = new T.Mesh(geo, new T.MeshLambertMaterial({ map: tex })); m.castShadow = m.receiveShadow = true; return m; };

// --- предметы: урожай, банки, купюры ---
export function itemKinds() {
  const melonTex = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#8fd45a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d6a30';
    for (let i = 0; i < 8; i++) { g.beginPath(); for (let y = 0; y <= h; y += 4) g.lineTo(i * 16 + Math.sin(y * .5 + i) * 2.2, y); for (let y = h; y >= 0; y -= 4) g.lineTo(i * 16 + 8 + Math.sin(y * .6 + i) * 2.2, y); g.fill(); }
  });
  const dynTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#f6c838'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fbe79a'; g.lineWidth = 1.6;
    for (let i = -64; i < 128; i += 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 30, 64); g.moveTo(i + 30, 0); g.lineTo(i, 64); g.stroke(); }
  });
  const L = t => new T.MeshLambertMaterial({ map: t });
  const jar = c => merge([part(cyl(.115, .115, .23, 12), c), part(cyl(.1, .1, .05, 12), '#f4efe2', 0, .14, 0), part(box(.13, .1, .02, .01), '#fff7e0', 0, 0, .11)]);
  return {
    A: [ball(.19, 14, 10), L(melonTex)],
    C: [merge([part(new T.ConeGeometry(.095, .4, 9), '#f57f17', 0, 0, 0, { rx: Math.PI }), part(ball(.095, 9, 6), '#f57f17', 0, .2, 0, { sy: .5 }), part(new T.ConeGeometry(.07, .22, 6), '#43a047', 0, .32, 0, { rx: Math.PI })]), vmat],
    M: [ball(.17, 14, 10).scale(1.45, 1, 1), L(dynTex)],
    a: [jar('#e8433f'), vmat], c: [jar('#ff9330'), vmat], m: [jar('#ffd54a'), vmat],
    $: [merge([part(box(.36, .1, .2, .02), '#4caf6a'), part(box(.08, .11, .21, .01), '#fff3cf')]), vmat],
  };
}
export const leafGeo = () => merge([0, 1, 2, 3, 4].map(i => part(ball(.15, 7, 5), i % 2 ? '#4c9f3a' : '#69b84a', Math.cos(i * 1.26) * .17, .06, Math.sin(i * 1.26) * .17, { sy: .45 })));
export const tuftGeo = () => merge([0, 1, 2, 3].map(i => part(new T.ConeGeometry(.045, .34, 5), i % 2 ? '#4caf50' : '#66bb4a', Math.cos(i * 1.57) * .05, .2, Math.sin(i * 1.57) * .05, { rz: Math.cos(i * 1.57) * -.35, rx: Math.sin(i * 1.57) * .35 })));
export const instanced = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat || vmat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.count = 0; return m; };

// --- люди ---
const SKIN = '#eeb088';
function limb(color, end, len, r, endGeo) {
  const g = new T.Group();
  g.add(mesh([part(cyl(r, r * .92, len, 9), color, 0, -len / 2, 0), part(endGeo, end, 0, -len, r * .5)])); return g;
}
export function person({ coat = '#2f7fb0', stripes, pants = '#2b3550', beard, hat = 'duppi', hatColor = '#22252b', s = 1, belly = 1 }) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const torsoGeo = new T.LatheGeometry([[0, 0], [.33, 0], [.35, .06], [.31, .3], [.27, .52], [.17, .66], [0, .7]].map(p => new T.Vector2(p[0] * belly, p[1])), 18);
  const torso = stripes
    ? texMesh(torsoGeo, canvasTex(128, 8, (c, w, h) => { const k = stripes; for (let i = 0; i < 16; i++) { c.fillStyle = k[i % k.length]; c.fillRect(i * 8, 0, 8, h); } }))
    : mesh([part(torsoGeo, coat)]);
  torso.position.y = .34; body.add(torso);
  if (stripes) body.add(mesh([part(new T.TorusGeometry(.3 * belly, .045, 7, 18), '#a8323a', 0, .62, 0, { rx: Math.PI / 2 }), part(box(.09, .24, .05, .02), '#a8323a', .1, .5, .32 * belly, { rz: .15 })]));
  const head = new T.Group(); head.position.y = 1.2; body.add(head);
  const hp = [part(ball(.235, 16, 12), SKIN), part(ball(.055, 8, 6), '#e2936c', 0, -.02, .235), part(ball(.05, 7, 6), SKIN, .235, 0, 0), part(ball(.05, 7, 6), SKIN, -.235, 0, 0),
    part(ball(.036, 8, 6), '#fff', .085, .055, .2), part(ball(.036, 8, 6), '#fff', -.085, .055, .2), part(ball(.02, 6, 5), '#26180f', .085, .055, .232), part(ball(.02, 6, 5), '#26180f', -.085, .055, .232)];
  if (beard) hp.push(part(ball(.2, 14, 10), beard, 0, -.15, .085, { sy: 1.05, sz: .85 }), part(ball(.075, 8, 6), beard, .07, -.07, .215, { sx: 1.35, sy: .6, rz: -.25 }), part(ball(.075, 8, 6), beard, -.07, -.07, .215, { sx: 1.35, sy: .6, rz: .25 }),
    part(box(.1, .035, .04, .015), beard, .09, .125, .2, { rz: .15 }), part(box(.1, .035, .04, .015), beard, -.09, .125, .2, { rz: -.15 }), part(ball(.1, 8, 6), beard, .18, .02, -.05), part(ball(.1, 8, 6), beard, -.18, .02, -.05));
  if (hat === 'duppi') { hp.push(part(cyl(.17, .22, .17, 4), hatColor, 0, .235, -.01, { ry: Math.PI / 4 }), part(box(.33, .035, .33, .01), '#f7f3ea', 0, .165, -.01)); for (let i = 0; i < 4; i++) hp.push(part(ball(.03, 6, 5), '#f7f3ea', Math.sin(i * 1.571) * .14, .25, Math.cos(i * 1.571) * .14 - .01, { sy: 1.6 })); }
  if (hat === 'cap') hp.push(part(ball(.245, 14, 8), hatColor, 0, .05, -.01, { sy: .9 }), part(box(.26, .03, .2, .015), hatColor, 0, .1, .25));
  if (hat === 'scarf') hp.push(part(ball(.262, 14, 10), hatColor, 0, .03, -.05), part(ball(.09, 8, 6), hatColor, 0, -.2, -.17));
  head.add(mesh(hp));
  const arm = x => { const a = limb(stripes ? stripes[0] : coat, SKIN, .4, .085, ball(.085, 9, 7)); a.position.set(x * belly, .94, 0); body.add(a); return a; };
  const leg = x => { const a = limb(pants, '#211d1f', .28, .1, box(.17, .13, .29, .05)); a.position.set(x, .36, 0); g.add(a); return a; };
  const p = { g, body, head, la: arm(.29), ra: arm(-.29), ll: leg(.12), rl: leg(-.12), ph: 0 };
  g.scale.setScalar(s); return p;
}
export function animate(p, speed, dt, carry) {
  p.ph += dt * (3 + speed * 3.1); const a = Math.min(1, speed / 2.2), s = Math.sin(p.ph);
  p.ll.rotation.x = s * .95 * a; p.rl.rotation.x = -s * .95 * a;
  const up = carry ? -2.75 : 0, sw = carry ? .1 : 1;
  p.la.rotation.x += ((up || -s * a * sw) - p.la.rotation.x) * Math.min(1, dt * 14); p.ra.rotation.x += ((up || s * a * sw) - p.ra.rotation.x) * Math.min(1, dt * 14);
  p.la.rotation.z = carry ? -.18 : .16; p.ra.rotation.z = carry ? .18 : -.16;
  p.body.position.y = Math.abs(Math.cos(p.ph)) * .07 * a + Math.sin(p.ph * .5) * .008; p.body.rotation.x = .13 * a; p.body.rotation.z = s * .05 * a;
}

// --- животные и техника ---
export function donkey() {
  const c = '#8d8178', d = '#4c423d', g = new T.Group();
  g.add(mesh([part(box(.4, .42, .85, .17), c, 0, .68, 0), part(box(.2, .5, .22, .09), c, 0, .98, .43, { rx: .5 }), part(box(.23, .24, .44, .1), c, 0, 1.2, .66, { rx: .25 }), part(box(.24, .2, .16, .07), '#d9cfc4', 0, 1.15, .85),
    part(box(.08, .32, .05, .03), c, .09, 1.45, .5, { rz: -.2 }), part(box(.08, .32, .05, .03), c, -.09, 1.45, .5, { rz: .2 }), part(box(.07, .4, .1, .03), d, 0, 1.12, .32, { rx: .5 }),
    part(box(.13, .07, .04, .02), '#111', .075, 1.27, .84), part(box(.13, .07, .04, .02), '#111', -.075, 1.27, .84), part(cyl(.02, .02, .4, 5), d, 0, .65, -.5, { rx: .5 })]));
  const legs = [[.13, .28], [-.13, .28], [.13, -.28], [-.13, -.28]].map(([x, z]) => { const l = new T.Group(); l.add(mesh([part(cyl(.06, .055, .5, 7), c, 0, -.25, 0), part(cyl(.065, .07, .08, 7), d, 0, -.5, 0)])); l.position.set(x, .54, z); g.add(l); return l; });
  return { g, legs };
}
const wheel = (r = .27, w = .16, hub = '#c9ccd1') => mesh([part(cyl(r, r, w, 16), '#25262a', 0, 0, 0, { rx: Math.PI / 2 }), part(cyl(r * .55, r * .55, w + .02, 12), hub, 0, 0, 0, { rx: Math.PI / 2 }), part(box(r * .9, .05, w + .03, .01), '#8b8f96')]);
export function cart(big) { // тележка: перёд смотрит в +z
  const w = '#a8713d', g = new T.Group();
  g.add(mesh([part(box(1.02, .09, 1.35, .03), w, 0, .48, 0), part(box(.07, .2, 1.35, .02), '#8a5a2e', .5, .6, 0), part(box(.07, .2, 1.35, .02), '#8a5a2e', -.5, .6, 0), part(box(1.02, .2, .07, .02), '#8a5a2e', 0, .6, -.66), part(cyl(.03, .03, .9, 6), '#6f4725', .25, .5, 1, { rx: 1.57 }), part(cyl(.03, .03, .9, 6), '#6f4725', -.25, .5, 1, { rx: 1.57 })]));
  const ws = [.6, -.6].map(x => { const k = wheel(.33, .1, w); k.rotation.y = Math.PI / 2; const h = group(k); h.position.set(x, .33, 0); g.add(h); return h; });
  return { g, ws };
}
export function motoblock() {
  const g = new T.Group();
  g.add(mesh([part(box(.44, .34, .6, .08), '#d8342c', 0, .55, .1), part(box(.3, .14, .3, .05), '#2b2c30', 0, .8, .15), part(cyl(.035, .035, .32, 7), '#777', .16, .92, .3), part(cyl(.024, .024, .9, 6), '#333', .2, .8, -.45, { rx: 1.15 }), part(cyl(.024, .024, .9, 6), '#333', -.2, .8, -.45, { rx: 1.15 }), part(box(.2, .14, .06, .03), '#ffe9a8', 0, .56, .43)]));
  const ws = [.32, -.32].map(x => { const k = wheel(.31, .15, '#f0c33c'); k.rotation.y = Math.PI / 2; const h = group(k); h.position.set(x, .31, .05); g.add(h); return h; });
  return { g, ws };
}
// машины едут в сторону −x
export function vehicle(kind) {
  const g = new T.Group(), body = new T.Group(); g.add(body); const W = '#f7f6f2', G = '#26343f', B = '#23252a';
  let ps, wx = [-.85, .85], r = .27, top = 1.7, load = .1, o = {};
  const lamps = (x, y, z = .5) => [part(box(.05, .15, .24, .03), '#fff6cf', x, y, z), part(box(.05, .15, .24, .03), '#fff6cf', x, y, -z)];
  const tails = (x, y, z = .52) => [part(box(.05, .2, .13, .02), '#d5322b', x, y, z), part(box(.05, .2, .13, .02), '#d5322b', x, y, -z)];
  if (kind === 'cart') {
    const dn = donkey(); dn.g.rotation.y = -Math.PI / 2; dn.g.position.x = -1.35; g.add(dn.g); const c = cart(); c.g.rotation.y = -Math.PI / 2; body.add(c.g); o = { donkey: dn }; top = .66; load = 0; ps = null; wx = [];
  } else if (kind === 'matiz') {
    const c = '#f2c230'; r = .25; wx = [-.72, .72]; top = 1.42; load = .15;
    ps = [part(box(2.15, .55, 1.16, .2), c, 0, .6, 0), part(box(1.42, .62, 1.06, .24), c, .2, 1.08, 0), part(box(1.18, .32, 1.09, .1), G, .22, 1.12, 0), part(box(.1, .36, .86, .05), G, -.47, 1.08, 0, { rz: -.45 }), part(box(.06, .34, .82, .04), G, .92, 1.1, 0), part(box(.06, .5, 1.07, .02), c, .2, 1.1, 0),
      ...[-.38, .38].map(z => part(ball(.13, 10, 8), '#fff6cf', -1.02, .68, z, { sx: .5 })), part(box(.1, .12, 1.05, .05), B, -1.05, .4, 0), part(box(.1, .12, 1.05, .05), B, 1.06, .4, 0), ...tails(1.05, .75, .46)];
  } else if (kind === 'damas') { // высокий узкий фургон без капота
    r = .24; wx = [-.88, .8]; top = 1.86; load = .1;
    ps = [part(box(2.7, .72, 1.18, .12), W, 0, .68, 0), part(box(2.5, .85, 1.12, .17), W, .07, 1.36, 0), part(box(.09, .55, .95, .05), G, -1.17, 1.36, 0, { rz: -.22 }), part(box(.62, .42, 1.15, .05), G, -.72, 1.4, 0), part(box(.68, .42, 1.15, .05), G, .05, 1.4, 0), part(box(.6, .42, 1.15, .05), G, .82, 1.4, 0),
      part(box(.02, .95, 1.19, 0), '#c9c8c2', -.36, .95, 0), part(box(.02, .95, 1.19, 0), '#c9c8c2', .44, .95, 0), part(box(.12, .2, 1.14, .05), B, -1.33, .4, 0), part(box(.1, .16, 1.14, .05), B, 1.35, .4, 0), part(box(.04, .16, .6, .02), B, -1.36, .7, 0), ...lamps(-1.35, .72, .45), ...tails(1.35, .75)];
  } else if (kind === 'labo') { // короткая кабина и бортовой кузов
    r = .25; wx = [-.95, .95]; top = .92; load = .72; o.bed = [1.62, 1.0];
    ps = [part(box(1.12, .7, 1.18, .12), W, -.95, .68, 0), part(box(1.0, .82, 1.12, .16), W, -.9, 1.32, 0), part(box(.09, .55, .95, .05), G, -1.4, 1.34, 0, { rz: -.24 }), part(box(.58, .42, 1.15, .05), G, -.92, 1.38, 0), part(box(1.95, .16, 1.24, .04), '#3b3d42', .6, .56, 0),
      part(box(1.9, .1, 1.26, .02), W, .62, .72, 0), part(box(1.9, .34, .06, .02), W, .62, .92, .61), part(box(1.9, .34, .06, .02), W, .62, .92, -.61), part(box(.06, .34, 1.26, .02), W, 1.57, .92, 0), part(box(.05, .75, 1.1, .02), '#7a7d83', -.32, 1.25, 0), part(box(.12, .2, 1.14, .05), B, -1.5, .4, 0), part(box(.04, .16, .6, .02), B, -1.52, .7, 0), ...lamps(-1.51, .72, .45), ...tails(1.6, .72)];
  } else { // чёрный седан
    const c = '#15161a'; r = .28; wx = [-.95, .98]; top = 1.36; load = .3;
    ps = [part(box(3.1, .46, 1.26, .17), c, 0, .58, 0), part(box(1.65, .5, 1.1, .22), c, .18, .99, 0), part(box(1.42, .26, 1.13, .08), '#4b5d6b', .18, 1.03, 0), part(box(.1, .42, .9, .04), '#4b5d6b', -.63, .97, 0, { rz: -.85 }), part(box(.1, .4, .9, .04), '#4b5d6b', 1.0, .98, 0, { rz: .85 }), part(box(.07, .3, 1.12, .02), c, .16, 1.02, 0), part(box(2.9, .035, 1.28, .01), '#cfd3d8', 0, .56, 0), part(box(.05, .15, .62, .03), '#cfd3d8', -1.55, .62, 0), ...lamps(-1.52, .66, .47), ...tails(1.53, .68, .47)];
  }
  if (ps) body.add(mesh(ps));
  const ws = []; for (const x of wx) for (const z of [.52, -.52]) { const w = wheel(r); w.position.set(x, r, z); g.add(w); ws.push(w); }
  return { g, body, ws, top, load, kind, ...o };
}

// --- двор ---
const WOOD = '#9a6a3c', DWOOD = '#74492a', CLAY = '#d9b382';
export function barn(l) { // сарай растёт: 0 навес … 3 большой
  const w = 2.3 + l * .18, d = 1.7, h = 1.45 + l * .22, g = new T.Group(), wall = ['#a67a4d', '#b98a55', '#dcbb8c', '#ead0a2'][l], roof = ['#8b7a68', '#a35a3a', '#b9492f', '#c23f2c'][l];
  const p = [part(box(w, .1, d, .03), DWOOD, 0, .05, 0), part(box(w, h, .1, .03), wall, 0, h / 2, -d / 2), part(box(.1, h, d, .03), wall, -w / 2, h / 2, 0), part(box(.12, h, .12, .02), DWOOD, w / 2, h / 2, d / 2), part(box(.12, h, .12, .02), DWOOD, -w / 2, h / 2, d / 2), part(box(.12, h, .12, .02), DWOOD, w / 2, h / 2, -d / 2)];
  for (let i = 1; i <= 2 + (l > 1); i++) p.push(part(box(w - .1, .05, .55, .01), WOOD, 0, i * .48 + .02, -d / 2 + .35));
  for (let i = 0; i < 6; i++) p.push(part(box(w / 6 + .06, .07, d * .62, .02), i % 2 ? roof : '#' + new T.Color(roof).multiplyScalar(.86).getHexString(), -w / 2 + (i + .5) * w / 6, h + .12, -d * .28, { rx: -.12 }));
  if (l > 1) p.push(part(box(w + .1, .08, .1, .02), '#2d8f8a', 0, h + .02, .02));
  if (l > 2) p.push(part(ball(.13, 10, 8), '#ffcf3f', -w / 2, h + .35, -d * .3), part(ball(.13, 10, 8), '#ffcf3f', w / 2, h + .35, -d * .3));
  g.add(mesh(p)); return g;
}
export function stall() {
  const g = new T.Group();
  g.add(mesh([part(box(2.0, .72, .8, .05), WOOD, 0, .36, 0), part(box(2.12, .09, .95, .03), '#c08a50', 0, .76, 0), ...[[-1, -.5], [1, -.5], [-1, .45], [1, .45]].map(([x, z]) => part(cyl(.04, .04, 1.9, 7), DWOOD, x, .95, z))]));
  const aw = texMesh(box(2.35, .06, 1.35, .02), canvasTex(128, 16, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff6e3' : '#e4433f'; c.fillRect(i * 16, 0, 16, h); } }));
  aw.position.set(0, 1.95, -.1); aw.rotation.x = .2; g.add(aw); return g;
}
export function juicer() {
  const g = new T.Group();
  g.add(mesh([part(cyl(.5, .42, .85, 16), '#b9773c', 0, .55, 0), part(new T.TorusGeometry(.49, .035, 6, 20), '#e5b53a', 0, .82, 0, { rx: 1.57 }), part(new T.TorusGeometry(.45, .035, 6, 20), '#e5b53a', 0, .35, 0, { rx: 1.57 }), part(cyl(.62, .3, .42, 14), '#d9dde1', 0, 1.18, 0), part(cyl(.05, .05, .3, 8), '#aab0b6', .5, .45, .2, { rz: 1.57 }), part(box(.9, .12, .9, .03), DWOOD, 0, .06, 0)]));
  const crank = new T.Group(); crank.add(mesh([part(cyl(.035, .035, .5, 7), '#555', 0, .25, 0), part(cyl(.055, .055, .2, 8), '#e4433f', 0, .5, .1, { rx: 1.57 }), part(cyl(.07, .07, .16, 9), '#888', 0, 0, -.05, { rx: 1.57 })])); crank.position.set(.05, .6, .56); g.add(crank); return { g, crank };
}
export function tandyr() { return mesh([part(new T.LatheGeometry([[.5, 0], [.62, .3], [.55, .7], [.3, .95], [.27, .93], [.45, .6]].map(p => new T.Vector2(...p)), 18), '#cf9560', 0, 0, 0), part(new T.TorusGeometry(.29, .05, 7, 18), '#8a5a34', 0, .95, 0, { rx: 1.57 }), part(box(.5, .12, .14, .05), '#7a4b2a', .7, .08, .4, { ry: .5 }), part(box(.5, .12, .14, .05), '#8d5a34', .72, .18, .42, { ry: .9 })]); }
export function topchan() {
  const g = new T.Group();
  g.add(mesh([part(box(2, .12, 1.3, .03), WOOD, 0, .45, 0), ...[[-.9, -.55], [.9, -.55], [-.9, .55], [.9, .55]].map(([x, z]) => part(cyl(.06, .05, .45, 8), DWOOD, x, .22, z)), part(box(2, .4, .07, .03), DWOOD, 0, .7, -.62), part(box(.45, .16, .3, .08), '#2a7ab5', -.6, .62, -.4), part(box(.45, .16, .3, .08), '#d8932f', 0, .62, -.4), part(box(.45, .16, .3, .08), '#3c8f5a', .6, .62, -.4), part(box(.6, .12, .4, .03), '#c08a50', .1, .6, .2), part(ball(.11, 9, 7), '#2f63b8', .1, .74, .2), part(cyl(.05, .04, .06, 8), '#fff', .28, .69, .28)]));
  const k = texMesh(box(1.9, .05, 1.2, .02), canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#b3202e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd98a'; c.lineWidth = 3; c.strokeRect(5, 5, 54, 54); c.fillStyle = '#1f5f8f'; for (const [x, y] of [[20, 20], [44, 20], [20, 44], [44, 44], [32, 32]]) { c.save(); c.translate(x, y); c.rotate(.785); c.fillRect(-6, -6, 12, 12); c.restore(); } })); k.position.y = .53; g.add(k); return g;
}
export function tree(fruit = '#ff9d2e', s = 1) {
  const p = [part(cyl(.13, .2, 1.1, 8), '#7b5231', 0, .55, 0)], q = [[0, 1.65, 0, .75], [.5, 1.4, .2, .5], [-.5, 1.45, .1, .52], [.1, 1.4, .5, .5], [0, 2.05, -.1, .5]];
  q.forEach(([x, y, z, r], i) => p.push(part(ball(r, 10, 8), ['#4f9a3b', '#5eab45', '#6cb84e'][i % 3], x, y, z, { sy: .85 })));
  if (fruit) for (let i = 0; i < 14; i++) { const a = i * 2.4, b = q[i % 5]; p.push(part(ball(.085, 7, 6), fruit, b[0] + Math.cos(a) * b[3] * .85, b[1] + Math.sin(i * 1.7) * b[3] * .5, b[2] + Math.abs(Math.sin(a)) * b[3] * .9)); }
  const m = mesh(p); m.scale.setScalar(s); return m;
}
export const house = () => mesh([part(box(3, 1.9, 1.8, .08), CLAY, 0, .95, 0), part(box(3.2, .18, 2, .05), '#b98c5c', 0, 1.95, 0), part(box(.7, 1.25, .08, .03), '#7a4a26', .7, .63, .91), part(box(.62, .6, .08, .02), '#2f86b8', -.6, 1.15, .91), part(box(.48, .46, .09, .02), '#ffe7a6', -.6, 1.15, .92), part(box(.06, .5, .1, .01), '#2f86b8', -.6, 1.15, .93)]);
export function chicken() { const g = mesh([part(ball(.16, 9, 7), '#fffaf0', 0, .22, 0, { sz: 1.25 }), part(ball(.09, 8, 6), '#fffaf0', 0, .42, .15), part(new T.ConeGeometry(.035, .09, 5), '#f0a020', 0, .42, .26, { rx: 1.57 }), part(ball(.045, 6, 5), '#dd3327', 0, .52, .14, { sz: 1.5 }), part(ball(.015, 5, 4), '#111', .06, .44, .21), part(ball(.015, 5, 4), '#111', -.06, .44, .21), part(cyl(.012, .012, .12, 4), '#f0a020', .05, .06, 0), part(cyl(.012, .012, .12, 4), '#f0a020', -.05, .06, 0)]); return g; }
export function vine() {
  const p = []; for (const [x, z] of [[-1.1, -.6], [1.1, -.6], [-1.1, .6], [1.1, .6]]) p.push(part(cyl(.05, .05, 2, 7), DWOOD, x, 1, z));
  for (let i = 0; i < 5; i++) p.push(part(cyl(.03, .03, 2.4, 5), WOOD, 0, 2, -.6 + i * .3, { rz: 1.57 }));
  for (let i = 0; i < 16; i++) p.push(part(ball(.24, 7, 5), i % 2 ? '#5aa33f' : '#75ba50', -1.1 + (i % 6) * .44, 2.08, -.6 + (i * 7 % 5) * .3, { sy: .45 }));
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) p.push(part(ball(.065, 6, 5), '#6a3fa0', -1 + i * .25 + (k % 2) * .06, 1.88 - k * .075, -.5 + (i * 3 % 4) * .33));
  return mesh(p);
}
export function gate(gold) { const c = gold ? '#f0be3a' : WOOD, p = []; for (const x of [-1.2, 1.2]) p.push(part(cyl(.13, .15, 1.6, 10), c, x, .8, 0), part(ball(.19, 12, 9), c, x, 1.75, 0), part(new T.ConeGeometry(.07, .25, 8), c, x, 2.02, 0)); return mesh(p); }
export function fountain() { return mesh([part(cyl(.95, 1.05, .3, 20), '#efe6d6', 0, .15, 0), part(cyl(.82, .82, .06, 20), '#4fb7e0', 0, .29, 0), part(cyl(.1, .16, .7, 10), '#efe6d6', 0, .55, 0), part(cyl(.42, .15, .14, 16), '#efe6d6', 0, .9, 0), part(cyl(.36, .36, .04, 16), '#7fd0ee', 0, .97, 0), part(ball(.12, 10, 8), '#f0be3a', 0, 1.1, 0)]); }
export const clayWall = (len, vert) => mesh([part(box(vert ? .24 : len, .62, vert ? len : .24, .08), '#cfa674', 0, .31, 0), part(box(vert ? .32 : len + .06, .09, vert ? len + .06 : .32, .04), '#b98c5c', 0, .64, 0)]);
export { vmat };
