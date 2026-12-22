// Дедов двор: играбельный черновик. Все числа баланса лежат в блоке «Баланс».
import * as T from './vendor/three.min.js';
import * as M from './models.js';

// ───────── Баланс ─────────
const FIELD = [[2, 12], [2, 15], [3, 14], [3, 20], [3, 23], [4, 20], [4, 25], [4, 28], [5, 26], [5, 30]]; // рядов × длина по ступеням поля
const CARRY = [8, 10, 13, 16, 18, 21, 24, 28, 34, 40]; // сколько дед уносит, по ступеням хлева
const PRICE = [1, 1.1, 1.25, 1.45, 1.6, 1.8, 2.05, 2.3, 2.6, 3]; // цена штуки, по ступеням сарая
const COST = [170, 900, 3000]; // переход двора 1→2, 2→3, 3→4
const SHARE = { f: .35, b: .3, t: .35 }, STEP = [.24, .33, .43];
const MUL = { stall: 1, juice: 1.6, car: 2 };
const HOPPER = [0, 12, 20, 30];
const CROPS = {
  A: { name: 'Арбуз', one: 'арбузы', jar: 'a', k: 1, grow: 20, real: '8 часов', lvl: 0 },
  C: { name: 'Морковь', one: 'морковь', jar: 'c', k: .7, grow: 9, real: '30 минут', lvl: 1 },
  M: { name: 'Дыня', one: 'дыни', jar: 'm', k: 1.25, grow: 28, real: '12 часов', lvl: 2 },
};
const CARS = [ // кто приезжает на каждом уровне двора
  [{ k: 'cart', name: 'Арба', n: [8, 10] }],
  [{ k: 'matiz', name: 'Матиз', n: [18, 24] }],
  [{ k: 'damas', name: 'Дамас', n: [36, 44] }],
  [{ k: 'damas', name: 'Дамас', n: [50, 64] }, { k: 'labo', name: 'Лабо', n: [84, 100] }, { k: 'black', name: 'Чёрная Джентра', n: [12, 16], mul: 3 }],
];
const YARDS = ['Развалюха', 'Живой двор', 'Крепкий двор', 'Хозяйский двор'];
const OPENED = ['', 'Соковыжималка, морковь, Матиз', 'Дамас, дыня, внук-грузчик, осёл с тележкой', 'Мотоблок, Лабо и чёрная Джентра'];
const SAY = {
  full: ['Спина не казённая!', 'Ещё один, и я сам арбуз', 'Полный! Неси в сарай'],
  clear: ['Чисто! Как после тоя', 'Поле пустое, душа полная', 'Вот это я понимаю'],
  car: ['Влезет! Всегда влезало', 'Дверь коленом прижми', 'Ещё место для тёщи осталось'],
  gone: ['Аккуратно, там яйца!', 'Деньги вперёд… а, вот они', 'Позвони, как доедешь'],
  build: ['Сосед увидит, чай разольёт', 'Красота. Кому показать?', 'Теперь и помирать жалко'],
  poor: ['Денег нет, но вы держитесь грядки', 'Сначала продай, потом мечтай'],
  juice: ['Крути, пока молодой', 'Свежий! Сам бы пил'],
  tea: ['Чай попил, горы свернул!'],
};

// ───────── Состояние ─────────
const KEY = 'dedov-dvor-1', fresh = () => ({ money: 0, f: 0, b: 0, t: 0, paid: { f: 0, b: 0, t: 0 }, stock: {}, crop: 'A', ctl: 'sickle', snd: true, seen: {}, runs: 0, sec: 0, tea: 0 });
let S = fresh();
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* хранилища может не быть */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* играем без сохранения */ } };
const level = () => Math.min(3, Math.floor(Math.min(S.f, S.b, S.t) / 3));
const $ = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fmt = n => Math.floor(n + 1e-6).toLocaleString('ru-RU');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let lvl = level();
const boost = () => teaT > 0 ? 2 : 1, cap = () => CARRY[S.t] * boost(), price = k => PRICE[S.b] * (CROPS[k] ? CROPS[k].k : CROPS[k.toUpperCase()].k * MUL.juice);
function cost(id) { const s = S[id], l = Math.floor(s / 3); return s >= 9 ? 0 : Math.max(5, Math.round(COST[l] * SHARE[id] * STEP[s % 3])); }

// ───────── Звук ─────────
let ac;
function tone(f, d = .1, type = 'sine', v = .12, to = f, at = 0) {
  if (!S.snd || !ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
const snd = {
  pick: n => tone(300 + Math.min(n, 40) * 18, .09, 'triangle', .16, 480 + Math.min(n, 40) * 22),
  drop: () => tone(190, .07, 'triangle', .1, 130), cash: () => { tone(980, .07, 'square', .035); tone(1470, .1, 'square', .035, 1470, .05); },
  juice: () => tone(240, .13, 'sine', .14, 620), pay: () => tone(620, .04, 'triangle', .05, 700),
  honk: () => { tone(420, .16, 'sawtooth', .06); tone(420, .3, 'sawtooth', .06, 420, .22); },
  build: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .13, f, i * .07)),
  level: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .3, 'triangle', .14, f, i * .1)), no: () => tone(170, .14, 'square', .05, 110),
};
const buzz = ms => { try { const h = window.Telegram?.WebApp?.HapticFeedback; h ? h.impactOccurred(ms > 15 ? 'medium' : 'light') : navigator.vibrate?.(ms); } catch { /* не везде есть */ } };

// ───────── Сцена ─────────
const R = new T.WebGLRenderer({ canvas: $('c'), antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(); scene.background = new T.Color('#9ed47a'); scene.fog = new T.Fog('#b9dd92', 26, 46);
const cam = new T.PerspectiveCamera(50, 1, .5, 80);
scene.add(new T.HemisphereLight('#fff6e0', '#7fa35a', 1.75));
const sun = new T.DirectionalLight('#ffe7bd', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 13, bottom: -13, near: 1, far: 45 }); scene.add(sun, sun.target);

// предметы рисуются пачками: один вызов на вид
const kinds = M.itemKinds(), inst = {};
for (const k in kinds) scene.add(inst[k] = M.instanced(kinds[k][0], kinds[k][1], 420));
scene.add(inst.leaf = M.instanced(M.leafGeo(), null, 200), inst.tuft = M.instanced(M.tuftGeo(), null, 200));
inst.leaf.castShadow = inst.tuft.castShadow = false;
const _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3();
function put(k, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) {
  const i = inst[k]; if (i.count >= i.instanceMatrix.count) return;
  i.setMatrixAt(i.count++, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.setScalar(s)));
}
const H = { A: .33, C: .2, M: .3, a: .3, c: .3, m: .3, $: .12 }; // высота предмета в стопке

// картинки предметов для интерфейса снимаем с тех же моделей
const icon = {};
{
  const sc = new T.Scene(), c = new T.PerspectiveCamera(30, 1, .1, 10); sc.add(new T.HemisphereLight('#fff', '#b98', 2.4)); const l = new T.DirectionalLight('#fff', 2.4); l.position.set(-1, 2, 2); sc.add(l);
  R.setSize(96, 96, false); R.setClearColor(0, 0); const shot = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); shot.setSize(96, 96);
  for (const k in kinds) { const m = new T.Mesh(kinds[k][0], kinds[k][1]); m.rotation.set(.35, .6, k === 'C' ? -.6 : -.2); sc.add(m); const r = k === 'C' ? 1.35 : 1.05; c.position.set(0, .1, r); c.lookAt(0, k === 'C' ? .06 : 0, 0); shot.render(sc, c); icon[k] = shot.domElement.toDataURL(); sc.remove(m); }
  shot.dispose(); shot.forceContextLoss();
  $('iMoney').style.backgroundImage = `url(${icon.$})`;
}

// ───────── Земля и двор ─────────
const flat = (w, d, mat, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
const speck = (base, dots, n, rep) => { const t = M.canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = pick(dots); g.globalAlpha = .55; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(2, 7), rnd(2, 5), 0, 0, 7); g.fill(); } }); t.repeat.set(rep[0], rep[1]); return new T.MeshLambertMaterial({ map: t }); };
flat(80, 80, speck('#8cc665', ['#7fb95a', '#9bd274', '#a8da80'], 170, [14, 14]), 0, -.02, -8);
flat(11.4, 10.6, speck('#e0bf8c', ['#d6b27d', '#e9cc9d', '#cfa972'], 150, [3, 3]), 0, 0, 4.4);
flat(80, 2.9, new T.MeshLambertMaterial({ color: '#7d7a78' }), 0, .005, 10.9);
for (let i = -9; i < 10; i++) flat(1, .1, new T.MeshLambertMaterial({ color: '#f3ead6' }), i * 2.2, .012, 12);
for (const x of [-5.75, 5.75]) { const w = M.clayWall(9.6, true); w.position.set(x, 0, 4.4); scene.add(w); }
const decor = [[M.house(), -8.2, 0, 1.5, .5], [M.tree(), -7.4, 0, 6.4], [M.tree('#e4433f', 1.15), 7.6, 0, 2.2], [M.tree(null, .9), 7.3, 0, 7.4], [M.tree(null, 1.2), -6.4, 0, -7], [M.tree('#ff9d2e', 1.1), 6.6, 0, -10], [M.tree(null), -6.8, 0, -16], [M.tree(null, 1.3), 6.8, 0, -19]];
for (const [o, x, y, z, r] of decor) { o.position.set(x, y, z); o.rotation.y = r || 0; scene.add(o); }

const P = { // площадки: где стоять
  drop: { x: -1.5, z: 1.5, r: .85 }, take: { x: -3.4, z: 3.55, r: .8 }, stall: { x: 1.75, z: 1.6, r: .85 }, juice: { x: -2.75, z: 6.15, r: .8 }, car: { x: .2, z: 8.55, r: 1.05 },
  f: { x: 4.15, z: 4.35, r: .75 }, b: { x: -.75, z: 4.6, r: .75 }, t: { x: 1.75, z: 6.35, r: .75 },
};
const padTex = (c, dash) => M.canvasTex(128, 128, (g) => { g.fillStyle = c + '55'; g.strokeStyle = c; g.lineWidth = 9; if (dash) g.setLineDash([20, 12]); g.beginPath(); g.roundRect(8, 8, 112, 112, 30); g.fill(); g.stroke(); });
for (const k in P) {
  const p = P[k], up = 'fbt'.includes(k), c = up ? '#ffe07a' : '#ffffff';
  p.m = flat(p.r * 2, p.r * 2, new T.MeshBasicMaterial({ map: padTex(c, up), transparent: true, depthWrite: false }), p.x, .02, p.z);
  if (up) { p.fill = flat(p.r * 1.7, p.r * 1.7, new T.MeshBasicMaterial({ color: '#4cbf5a', transparent: true, opacity: .75, depthWrite: false }), p.x, .025, p.z); p.fill.scale.setScalar(0); }
}
const solid = []; // препятствия: [x, z, полуширина, полуглубина]
const place = (o, x, z, r = 0) => { o.position.set(x, 0, z); o.rotation.y = r; return o; };
let barnM, yardG = new T.Group(), jc, coop = []; scene.add(yardG);
function buildYard() {
  yardG.clear(); solid.length = 0; coop = [];
  const bl = Math.min(3, Math.floor(S.b / 3)), tl = Math.floor(S.t / 3);
  barnM = place(M.barn(bl), -3.6, 1.55); yardG.add(barnM); solid.push([-3.6, 1.45, 1.35, .95]);
  yardG.add(place(M.stall(), 3.75, 1.5)); solid.push([3.75, 1.5, 1.05, .5]);
  P.juice.m.visible = lvl > 0; jc = null;
  if (lvl > 0) { jc = M.juicer(); yardG.add(place(jc.g, -4.25, 6, .5)); solid.push([-4.25, 6, .6, .6]); }
  if (lvl > 1) { yardG.add(place(M.topchan(), -4.1, 8.3, .12)); solid.push([-4.1, 8.3, 1, .7]); }
  if (lvl > 2) { yardG.add(place(M.vine(), -4.1, 8.3, .12)); yardG.add(place(M.tandyr(), 4.6, 3.2)); solid.push([4.6, 3.2, .5, .5]); }
  yardG.add(place(M.gate(lvl > 2), 0, -.35));
  const pen = new T.Group(); pen.add(M.mesh([M.part(M.box(1.9, .9, 1, .05), '#b98a55', 0, .45, -.35), M.part(M.box(2.15, .1, 1.35, .03), '#a35a3a', 0, 1, -.3, { rx: .16 }), M.part(M.box(.55, .6, .06, .02), '#5b3a20', 0, .32, .17)])); yardG.add(place(pen, 4.5, 7.6)); solid.push([4.5, 7.35, 1, .6]);
  for (let i = 0; i < 2 + S.t; i++) { const c = M.chicken(); c.scale.setScalar(.9); yardG.add(c); coop.push({ m: c, x: rnd(3, 5.2), z: rnd(5.7, 6.6), tx: 4, tz: 6, w: rnd(0, 3) }); }
  if (tl > 0 && tl < 2) { const d = M.donkey(); yardG.add(place(d.g, 5, 5.9, -.8)); }
  setGear();
}

// ───────── Дед, внук, покупатели ─────────
const ded = Object.assign(M.person({ stripes: ['#7b2d8e', '#e2b13c', '#1f7a8c', '#c0392b'], beard: '#f4f1ea', belly: 1.1 }), { x: 0, z: 1.2, vx: 0, vz: 0, stack: [], sx: 0, sz: 0, rot: Math.PI });
scene.add(ded.g);
const boy = Object.assign(M.person({ coat: '#e4433f', hat: 'cap', hatColor: '#1f5f8f', s: .72 }), { x: -3, z: 4.4, load: [], st: 'idle', t: 0 }); scene.add(boy.g);
const buyers = [['#2f8f45', 'scarf', '#e4433f'], ['#5a6a8a', 'duppi', '#22252b'], ['#d8932f', 'scarf', '#2f86b8']].map(([coat, hat, hatColor], i) => { const p = M.person({ coat, hat, hatColor, s: .85, beard: hat === 'duppi' ? '#4a3a30' : null }); scene.add(p.g); return Object.assign(p, { hx: 2.95 + i * .8, x: 2.95 + i * .8, z: 2.75, got: null, away: 0 }); });
let gear = { basket: null, cart: null, moto: null, donk: null }; const gearG = new T.Group(); scene.add(gearG);
const cartPos = { x: 0, z: 2.5, r: 0 };
function setGear() {
  gearG.clear(); if (gear.basket) ded.body.remove(gear.basket); gear = {};
  const l = Math.floor(S.t / 3);
  if (l === 1) { gear.basket = M.mesh([M.part(M.cyl(.24, .18, .5, 12), '#c08a50', 0, .75, -.36), M.part(M.cyl(.26, .26, .06, 12), '#8a5a2e', 0, 1, -.36)]); ded.body.add(gear.basket); }
  if (l > 1) { gear.cart = M.cart(); gearG.add(gear.cart.g); }
  if (l === 2) { gear.donk = M.donkey(); gearG.add(gear.donk.g); }
  if (l > 2) { gear.moto = M.motoblock(); gearG.add(gear.moto.g); }
}
const sickle = M.mesh([M.part(new T.TorusGeometry(.34, .045, 6, 16, 3.6), '#dfe6ea', 0, 0, 0), M.part(M.cyl(.05, .06, .34, 8), '#8a5a2e', .34, -.17, 0)], false); sickle.visible = false; scene.add(sickle);
const arrow = M.mesh([M.part(new T.ConeGeometry(.3, .5, 4), '#ffcf3f', 0, 0, 0, { rx: Math.PI }), M.part(M.box(.2, .4, .2, .04), '#ffcf3f', 0, .4, 0)], false); scene.add(arrow);

// ───────── Поле ─────────
const ROW = 1.22, GAP = .6; let plants = [], fs = 'ripe', ft = 0, soil, left = 0, fieldW = 0, fieldL = 0;
function buildField() {
  const [r, n] = FIELD[S.f], ripe = fs === 'ripe' && left > 0 || !plants.length, old = new Map(plants.map(p => [p.i + ':' + p.j, p.cut]));
  plants = []; fieldW = r * ROW; fieldL = n * GAP;
  for (let i = 0; i < r; i++) for (let j = 0; j < n; j++) plants.push({ i, j, x: (i - (r - 1) / 2) * ROW, z: -1.5 - j * GAP, cut: ripe ? old.get(i + ':' + j) || false : true, r: Math.random() * 6.28, s: rnd(.92, 1.12), d: Math.random() });
  if (fs === 'grow') plants.forEach(p => p.cut = false);
  left = plants.filter(p => !p.cut).length;
  if (soil) { scene.remove(soil); soil.geometry.dispose(); }
  const ps = [M.part(M.box(fieldW + .5, .06, fieldL + .7, .02), '#8a5a35', 0, 0, -1.5 - (n - 1) * GAP / 2)];
  for (let i = 0; i < r; i++) ps.push(M.part(M.box(.62, .16, fieldL + .2, .07), '#6f4526', (i - (r - 1) / 2) * ROW, .04, -1.5 - (n - 1) * GAP / 2));
  soil = M.mesh(ps, false); scene.add(soil);
}
function sow(k) { S.crop = k; fs = 'grow'; ft = CROPS[k].grow; plants.forEach(p => { p.cut = false; p.d = Math.random(); }); left = plants.length; $('sow').hidden = true; S.runs++; save(); }
let sowT = 0;
function cleared() {
  say('clear'); snd.build(); burst(ded.x, 1, ded.z, 24); buzz(30); fs = 'empty'; sowT = 7;
  const ks = Object.keys(CROPS).filter(k => CROPS[k].lvl <= lvl); if (ks.length < 2) { sowT = .8; return; }
  $('sowBtns').innerHTML = ks.map(k => `<button data-k="${k}" class="${k === S.crop ? 'on' : ''}"><img src="${icon[k]}" alt="">${CROPS[k].name}<small>${CROPS[k].grow} с, ×${String(CROPS[k].k).replace('.', ',')}</small></button>`).join('');
  $('sow').hidden = false;
}
$('sowBtns').onclick = e => { const b = e.target.closest('button'); if (b && fs === 'empty') sow(b.dataset.k); };

// ───────── Полёты предметов, купюры, конфетти ─────────
const fly = [], notes = [], conf = [];
function send(k, a, to, done, d = .38, h = 1.4) { fly.push({ k, a: { ...a }, to, done, d, h, t: 0, r: rnd(-3, 3) }); }
const confM = M.instanced(new T.PlaneGeometry(.13, .2), new T.MeshBasicMaterial({ side: T.DoubleSide }), 160); confM.castShadow = false; scene.add(confM);
const confC = ['#e4433f', '#ffcf3f', '#4cbf5a', '#2f86b8', '#ffffff'].map(c => new T.Color(c));
function burst(x, y, z, n) { if (calm) return; for (let i = 0; i < n && conf.length < 160; i++) conf.push({ x, y, z, vx: rnd(-3, 3), vy: rnd(3, 7), vz: rnd(-3, 3), t: rnd(.8, 1.5), c: pick(confC), r: rnd(0, 6) }); }
let combo = 0, comboT = 0, reserved = 0, teaT = 0;
const head = () => ({ x: ded.x, y: 1.7 + Math.min(16, ded.stack.length) * .17, z: ded.z });
function earn(v, from) { if (from) send('$', from, () => ({ x: ded.x, y: 1.1, z: ded.z }), () => { S.money += v; snd.cash(); }, .35, .9); else S.money += v; }

// ───────── Машина ─────────
let car = null, carWait = .2;
function callCar() {
  const c = pick(CARS[lvl]), v = M.vehicle(c.k), first = !S.seen.car;
  const crop = fs === 'grow' || fs === 'ripe' ? S.crop : pick([S.crop]);
  car = Object.assign(v, { c, crop, need: first ? 8 : Math.round(rnd(...c.n)), got: 0, coming: 0, x: 13, st: 'in', t: 0, sag: 0, mul: c.mul || MUL.car }); v.g.position.set(13, 0, 10.35); scene.add(v.g);
}
const slot = i => { // место груза на крыше или в кузове
  const [w, d] = car.bed || (car.kind === 'cart' ? [1.2, .85] : [1.5, .9]), nx = Math.max(2, Math.floor(w / .36)), nz = Math.max(2, Math.floor(d / .36)), l = Math.floor(i / (nx * nz)), j = i % (nx * nz);
  return [car.load + ((j % nx) - (nx - 1) / 2) * .36 + (l % 2) * .06, car.top + .17 + l * .29, (Math.floor(j / nx) - (nz - 1) / 2) * .34];
};
function moveCar(dt) {
  if (!car) { if ((carWait -= dt) < 0) callCar(); return; }
  const c = car; c.t += dt;
  if (c.st === 'in') { c.x += (.2 - c.x) * Math.min(1, dt * 2.6); if (Math.abs(c.x - .2) < .05) { c.st = 'load'; snd.honk(); } }
  if (c.st === 'load' && c.got >= c.need) { c.st = 'full'; c.t = 0; say('gone'); snd.honk(); buzz(30); }
  if (c.st === 'full' && c.t > .7) {
    c.st = 'out'; c.t = 0; S.seen.car = 1;
    const v = c.need * price(c.crop) * c.mul, n = clamp(Math.round(c.need / 2), 6, 30);
    for (let i = 0; i < n; i++) notes.push({ v: v / n, x: -1.15 + (i % 6) * .5 + rnd(-.04, .04), z: 8.35 + (Math.floor(i / 6) % 2) * .42, y: .08 + Math.floor(i / 12) * .11, r: rnd(-.25, .25), t: -i * .03 });
  }
  if (c.st === 'out') { c.x -= dt * (1.5 + c.t * 7); if (c.x < -15) { scene.remove(c.g); car = null; carWait = 3; save(); return; } }
  c.sag += (c.got / c.need - c.sag) * Math.min(1, dt * 6);
  const mv = c.st === 'in' ? Math.abs(.2 - c.x) : c.st === 'out' ? 3 : 0;
  c.g.position.x = c.x; c.body.position.y = -.11 * c.sag + (mv > .1 ? Math.sin(c.t * 22) * .015 : 0) + (c.st === 'full' ? Math.sin(c.t * 30) * .03 : 0);
  c.body.rotation.z = c.kind === 'cart' ? 0 : -.025 * c.sag; for (const w of c.ws) w.rotation.z += mv * dt * 5;
  if (c.donkey) c.donkey.legs.forEach((l, i) => l.rotation.x = mv > .1 ? Math.sin(c.t * 11 + (i % 3 ? 0 : Math.PI)) * .5 : 0);
  for (let i = 0; i < Math.min(c.got, 110); i++) { const [x, y, z] = slot(i); put(c.crop, c.x + x, y + c.body.position.y, 10.35 + z, .95, 0, i * 1.7, c.crop === 'C' ? 1.5 : 0); }
}

// ───────── Улучшения ─────────
const UP = { f: 'Поле', b: 'Сарай', t: 'Хлев' };
const gain = id => id === 'f' ? `${FIELD[S.f + 1][0]}×${FIELD[S.f + 1][1]} грядок` : id === 'b' ? `цена +${Math.round((PRICE[S.b + 1] / PRICE[S.b] - 1) * 100)}%` : S.t === 5 ? 'осёл с тележкой' : S.t === 8 ? 'мотоблок' : S.t === 2 ? 'корзина' : `уносит ${CARRY[S.t + 1]}`;
const locked = id => S[id] >= 9 || Math.floor(S[id] / 3) > lvl;
function upgrade(id) {
  S.paid[id] = 0; S[id]++; snd.build(); buzz(35); say('build'); const p = P[id]; burst(p.x, .6, p.z, 26);
  if (id === 'f') { buildField(); buildTo = 1; } else buildYard(); squash = 1; squashO = id === 'b' ? barnM : id === 'f' ? soil : null;
  const l = level(); if (l > lvl) { lvl = l; buildYard(); snd.level(); burst(0, 2, 5, 70); banner(`Двор ${l + 1} уровня`, YARDS[l], OPENED[l]); if (car && car.st === 'in') { scene.remove(car.g); car = null; carWait = 1; } }
  hud(); save();
}
let squash = 0, squashO = null, buildTo = 0, payT = 0;

// ───────── Соковыжималка ─────────
let hop = [], jars = [], crankA = 0, crankAcc = 0, crankSpin = 0;
{
  const el = $('crank'); let last = null; const ang = e => { const r = el.firstElementChild.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  el.onpointerdown = e => { e.preventDefault(); el.setPointerCapture(e.pointerId); last = ang(e); wake(); };
  el.onpointermove = e => { if (last === null) return; const a = ang(e); let d = a - last; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; last = a; turn(d); };
  el.onpointerup = el.onpointercancel = () => last = null;
}
function turn(d) {
  crankA += d; crankSpin = Math.sign(d) * Math.min(14, Math.abs(d) * 30); if (!hop.length) return; crankAcc += Math.min(Math.abs(d), .8);
  while (crankAcc > 2.1 && hop.length) { crankAcc -= 2.1; const k = hop.pop(); jars.push(CROPS[k].jar); snd.juice(); buzz(12); if (Math.random() < .12) say('juice'); }
  $('crankTxt').textContent = hop.length ? `Крути! Ещё ${hop.length}` : 'Готово!';
}

// ───────── Управление ─────────
const inp = { on: false, x: 0, y: 0, ox: 0, oy: 0 }, ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), aim = new T.Vector3(), nd = new T.Vector2();
function wake() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* без звука */ } } ac?.resume?.(); }
$('c').onpointerdown = e => { e.preventDefault(); wake(); $('c').setPointerCapture(e.pointerId); Object.assign(inp, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY }); if (S.ctl === 'joy') { $('joy').hidden = false; $('joy').style.left = e.clientX + 'px'; $('joy').style.top = e.clientY + 'px'; $('joy').firstElementChild.style.transform = ''; } };
$('c').onpointermove = e => { if (!inp.on || e.pointerId !== inp.id) return; inp.x = e.clientX; inp.y = e.clientY; };
const up = e => { if (e.pointerId === inp.id) { inp.on = false; $('joy').hidden = true; } }; $('c').onpointerup = up; $('c').onpointercancel = up;
document.addEventListener('contextmenu', e => e.preventDefault());
const keys = {}; addEventListener('keydown', e => { keys[e.code] = 1; if (e.code === 'Space') { e.preventDefault(); tea(); } }); addEventListener('keyup', e => keys[e.code] = 0);
function steer() { // куда бежит дед: вектор длиной до 1
  if (bot) return bot();
  const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), kz = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if (kx || kz) { const l = Math.hypot(kx, kz); return [kx / l, kz / l]; }
  if (!inp.on) return [0, 0];
  if (S.ctl === 'joy') { let dx = inp.x - inp.ox, dy = inp.y - inp.oy; const l = Math.hypot(dx, dy), m = 46; if (l > m) { inp.ox = inp.x - dx / l * m; inp.oy = inp.y - dy / l * m; $('joy').style.left = inp.ox + 'px'; $('joy').style.top = inp.oy + 'px'; dx = dx / l * m; dy = dy / l * m; } $('joy').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; return l < 7 ? [0, 0] : [dx / m, dy / m]; }
  // серп: точка на земле под пальцем, чуть выше, чтобы палец её не закрывал
  nd.set(inp.x / innerWidth * 2 - 1, 1 - (inp.y - 38) / innerHeight * 2); ray.setFromCamera(nd, cam); if (!ray.ray.intersectPlane(ground, aim)) return [0, 0];
  const dx = aim.x - ded.x, dz = aim.z - ded.z, l = Math.hypot(dx, dz); if (l < .22) return [0, 0]; const k = Math.min(1, l / .9) / l; return [dx * k, dz * k];
}
function tea() { if (S.tea < 1 || teaT > 0) return; wake(); S.tea = 0; teaT = 15; say('tea'); snd.level(); burst(ded.x, 1.5, ded.z, 30); }
$('kettle').onclick = tea;

// ───────── Сбор ─────────
function cut(p) {
  if (ded.stack.length + reserved >= cap()) { if (!fullT) { fullT = 1.6; say('full'); snd.no(); buzz(25); } return false; }
  p.cut = true; left--; reserved++; comboT = .6; combo++; if (S.tea < 1) S.tea = Math.min(1, S.tea + 1 / 90);
  const n = combo, k = S.crop; send(k, { x: p.x, y: .25, z: p.z }, head, () => { reserved--; ded.stack.push(k); snd.pick(n); if (n % 4 === 0) buzz(8); }, .3, 1.1);
  if (!left) cleared(); return true;
}
const chain = []; let fullT = 0;
function harvest(dt) {
  if (fs !== 'ripe') return; const sick = sickle.visible, wide = S.t >= 9 ? 1.35 : S.t >= 6 ? .85 : .68;
  for (const p of plants) {
    if (p.cut || fs !== 'ripe') continue;
    const a = Math.hypot(p.x - ded.x, p.z - ded.z);
    if (a < wide || sick && a < 3.3 && Math.hypot(p.x - aim.x, p.z - aim.z) < wide * .95) {
      if (!cut(p)) return;
      if (S.crop === 'C') for (let d = 1; d < 4; d++) chain.push({ t: d * .045, i: p.i, j: p.j + d }, { t: d * .045, i: p.i, j: p.j - d }); // морковь вылетает очередью
    }
  }
  for (let i = chain.length; i--;) if ((chain[i].t -= dt) < 0) { const c = chain.splice(i, 1)[0], p = plants.find(p => p.i === c.i && p.j === c.j); if (p && !p.cut && fs === 'ripe' && ded.stack.length + reserved < cap()) cut(p); }
}

// ───────── Станции ─────────
const inP = k => Math.hypot(ded.x - P[k].x, ded.z - P[k].z) < P[k].r; let act = 0, actN = 0;
const popKind = f => { for (let i = ded.stack.length; i--;) if (f(ded.stack[i])) return ded.stack.splice(i, 1)[0]; return null; };
const stockAll = () => Object.values(S.stock).reduce((a, b) => a + b, 0), room = () => cap() - ded.stack.length - reserved;
function stations(dt, still) {
  const rate = Math.max(.02, .085 - actN * .004); act -= dt; let busy = false;
  const step = fn => { busy = true; if (act <= 0) { if (fn() !== false) { act = rate; actN++; } } };
  const h = head();
  if (inP('drop') && ded.stack.length) step(() => { const k = ded.stack.pop(); send(k, h, () => ({ x: -3.4, y: .8, z: 1.5 }), () => { S.stock[k] = (S.stock[k] || 0) + 1; snd.drop(); }); });
  if (car && car.st === 'load' && Math.abs(ded.x - P.car.x) < 1.5 && Math.abs(ded.z - P.car.z) < 1.05 && car.got + car.coming < car.need) {
    const c = car; if (ded.stack.includes(c.crop)) step(() => { popKind(k => k === c.crop); const [x, y, z] = slot(c.got + c.coming); c.coming++; send(c.crop, h, () => ({ x: c.x + x, y, z: 10.35 + z }), () => { c.coming--; c.got++; snd.pick(c.got % 24); if (c.got === Math.round(c.need * .8)) say('car'); }, .4, 1.6); });
  }
  if (still) {
    if (inP('take') && room() > 0 && stockAll() > 0) step(() => {
      const need = car && car.st !== 'out' ? car.need - car.got - car.coming - ded.stack.filter(k => k === car.crop).length : 0;
      const k = need > 0 && S.stock[car.crop] > 0 ? car.crop : Object.keys(S.stock).find(k => S.stock[k] > 0); S.stock[k]--; reserved++; send(k, { x: -3.4, y: .8, z: 1.7 }, head, () => { reserved--; ded.stack.push(k); snd.pick(ded.stack.length); });
    });
    if (inP('stall') && ded.stack.length) step(() => { const k = ded.stack.pop(); sell(k, h, true); });
    if (lvl > 0 && inP('juice')) {
      if (hop.length < HOPPER[lvl] && ded.stack.some(k => CROPS[k])) step(() => { const k = popKind(k => CROPS[k]); send(k, h, () => ({ x: -4.25, y: 1.3, z: 6 }), () => { hop.push(k); snd.drop(); turn(0); }); });
      else if (jars.length && room() > 0) step(() => { const k = jars.pop(); reserved++; send(k, { x: -3.7, y: .5, z: 6.7 }, head, () => { reserved--; ded.stack.push(k); snd.pick(ded.stack.length); }); });
    }
    for (const id of 'fbt') if (inP(id) && !locked(id)) {
      const need = cost(id) - S.paid[id]; if (S.money < 1) { if (!fullT) { fullT = 3; say('poor'); } continue; }
      busy = true; const pay = Math.min(need, S.money, Math.max(1, cost(id) * dt * 1.25)); S.money -= pay; S.paid[id] += pay; payT -= dt;
      if (payT < 0) { payT = .06; send('$', { x: ded.x, y: 1.1, z: ded.z }, () => ({ x: P[id].x, y: .1, z: P[id].z }), null, .28, .8); snd.pay(); }
      if (cost(id) - S.paid[id] < .01) upgrade(id);
    }
  }
  if (!busy) actN = 0;
  $('crank').hidden = !(lvl > 0 && inP('juice') && (hop.length || jars.length) && still);
}
function sell(k, from, own) {
  const b = pick(buyers); send(k, from, () => ({ x: 3.4 + Math.random() * .1, y: .95, z: 1.5 }), () => { const v = price(k); if (own) earn(v, { x: 3.3, y: 1, z: 1.7 }); else S.money += v; if (!b.got) { b.got = k; b.away = 0; } }, .32, .9);
}
function helpers(dt) {
  boy.g.visible = lvl > 1; if (lvl < 2) return; // внук носит на прилавок только излишки, груз для машины не трогает
  const extra = () => { const o = car ? car.need - car.got - car.coming : 0; return Object.keys(S.stock).find(k => S.stock[k] > (car && k === car.crop ? Math.max(0, o) : 0)); };
  const go = (x, z) => { const dx = x - boy.x, dz = z - boy.z, l = Math.hypot(dx, dz), v = 2.7; if (l < .12) { M.animate(boy, 0, dt, boy.load.length > 0); return true; } boy.x += dx / l * v * dt; boy.z += dz / l * v * dt; boy.g.rotation.y = Math.atan2(dx, dz); M.animate(boy, v, dt, boy.load.length > 0); return false; };
  boy.t -= dt;
  if (boy.st === 'idle') { if (go(-2.35, 2.9) && extra() && fs !== 'ripe') { boy.st = 'take'; } }
  else if (boy.st === 'take') { M.animate(boy, 0, dt, true); if (boy.t < 0) { boy.t = .12; const k = extra(); if (k && boy.load.length < 8) { S.stock[k]--; boy.load.push(k); } else boy.st = boy.load.length ? 'go' : 'idle'; } }
  else if (boy.st === 'go') { if (go(2.5, 3.5)) boy.st = 'sell'; }
  else if (boy.t < 0) { boy.t = .16; const k = boy.load.pop(); if (k) sell(k, { x: boy.x, y: 1.6, z: boy.z }); else boy.st = 'idle'; }
  boy.g.position.set(boy.x, 0, boy.z); boy.load.forEach((k, i) => put(k, boy.x, 1.32 + i * H[k] * .8, boy.z, .8, 0, i));
}
function shoppers(dt) {
  for (const b of buyers) {
    if (b.got) { b.away += dt; if (b.away > .25) { b.x += dt * 3; b.z += dt * .9; if (b.x > 8) { b.x = 8; b.z = 3.6; b.got = null; } } b.g.rotation.y = 1.3; M.animate(b, b.away > .25 ? 3 : 0, dt, true); if (b.got) put(b.got, b.x, 1.62, b.z, .9); }
    else { const dx = b.hx - b.x, dz = 2.75 - b.z, l = Math.hypot(dx, dz); if (l > .1) { b.x += dx / l * dt * 3.4; b.z += dz / l * dt * 3.4; b.g.rotation.y = Math.atan2(dx, dz); M.animate(b, 3, dt); } else { b.g.rotation.y = Math.PI; M.animate(b, 0, dt); } }
    b.g.position.set(b.x, 0, b.z);
  }
}

// ───────── Подсказки: что делать дальше ─────────
function goal() {
  if (notes.length && notes[0].t >= 0) return { x: notes[0].x, z: notes[0].z, y: .5, h: 'Подбери купюры' };
  const st = ded.stack, ready = car && (car.st === 'load' || car.st === 'in'), need = ready ? car.need - car.got - car.coming : 0;
  if (!st.length && !reserved) { const u = [...'bft'].filter(i => !locked(i) && S.money >= cost(i) - S.paid[i]).sort((a, b) => S[a] - S[b])[0]; if (u) return { ...P[u], y: .6, h: 'Встань на жёлтую площадку: ' + UP[u].toLowerCase(), wait: 1 }; }
  if (fs === 'ripe' && left) {
    if (room() <= 0) unload = true; if (!st.length && !reserved) unload = false; // пока не сложит всё, обратно не зовём
    if (unload && !(need > 0 && ded.z > 5 && st.includes(car.crop))) return { ...P.drop, y: .6, h: 'Полная стопка. Неси в сарай' };
    let b = null, d = 1e9; for (const p of plants) if (!p.cut) { const l = Math.hypot(p.x - ded.x, (p.z - ded.z) * .8) + p.j * .02; if (l < d) { d = l; b = p; } }
    return { x: b.x, z: b.z, y: .8, h: S.ctl === 'joy' ? 'Беги по грядкам и собирай' : 'Веди серпом по грядке', field: 1 };
  }
  const more = car && need > st.length ? S.stock[car.crop] > 0 : need <= 0 && stockAll() > 0;
  if (inP('take') && room() > 0 && more && (st.length || reserved)) return { ...P.take, y: .7, h: 'Бери ещё, влезет', wait: 1 };
  if (st.length) { if (need > 0 && st.includes(car.crop)) return { ...P.car, y: .7, h: `Грузи: ${car.c.name} ждёт` }; return { ...P.stall, y: .7, h: 'Излишки на прилавок', wait: 1 }; }
  if (stockAll() > 0) return { ...P.take, y: .7, h: need > 0 ? 'Возьми груз из сарая' : 'Возьми излишки из сарая', wait: 1 };
  return null;
}
let bot = null, guide = null, idle = 0, unload = false;

// ───────── Надписи над местами ─────────
const labels = {}; function lab(id, cls = '') { const d = document.createElement('div'); d.className = 'lb ' + cls; d.hidden = true; $('labels').append(d); return labels[id] = { d, txt: '' }; }
['barn', 'drop', 'take', 'stall', 'sell', 'press', 'load', 'juice'].forEach(k => lab(k)); ['f', 'b', 't'].forEach(k => lab(k, 'price')); lab('car', 'order'); lab('field'); lab('n', 'full'); lab('say', 'say');
const _v = new T.Vector3();
function show(id, html, x, y, z) {
  const l = labels[id]; if (!html) { if (l.txt !== '') { l.txt = ''; l.d.hidden = true; } return; }
  if (l.txt !== html) { l.d.innerHTML = html; l.txt = html; l.d.hidden = false; }
  _v.set(x, y, z).project(cam); const px = (_v.x + 1) / 2 * innerWidth, py = (1 - _v.y) / 2 * innerHeight; l.d.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-50%)`;
}
let sayT = 0, sayTxt = ''; function say(k) { if (sayT > .9) return; sayTxt = pick(SAY[k]); sayT = 2.3; }
let banT; function banner(a, b, c) { const e = $('banner'); e.hidden = true; void e.offsetWidth; e.children[0].textContent = a; e.children[1].textContent = b; e.children[2].textContent = c; e.hidden = false; clearTimeout(banT); banT = setTimeout(() => e.hidden = true, 3600); }
function hud() { $('yard').textContent = `Двор ${lvl + 1}`; const d = lvl > 2 ? 9 : [...'fbt'].reduce((a, k) => a + clamp(S[k] - lvl * 3, 0, 3), 0); $('steps').innerHTML = '<i class="on"></i>'.repeat(d) + '<i></i>'.repeat(9 - d); }

// ───────── Меню ─────────
let paused = false;
function menu(on) { paused = on; $('menu').hidden = !on; inp.on = false; $('ctl').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S.ctl)); $('jump').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === lvl)); $('snd').textContent = S.snd ? 'Звук включён' : 'Звук выключен'; }
$('menuBtn').onclick = () => menu(true); $('close').onclick = () => { wake(); menu(false); };
$('ctl').onclick = e => { if (e.target.dataset.v) { S.ctl = e.target.dataset.v; save(); menu(true); } };
$('snd').onclick = () => { S.snd = !S.snd; save(); menu(true); };
function restart(st) { S = st; lvl = level(); ded.stack = []; reserved = 0; fly.length = notes.length = chain.length = 0; hop = []; jars = []; if (car) scene.remove(car.g); car = null; carWait = .5; ded.x = 0; ded.z = 1.2; plants = []; left = 0; fs = 'ripe'; teaT = 0; boy.load = []; boy.st = 'idle'; $('sow').hidden = true; if (CROPS[S.crop].lvl > lvl) S.crop = 'A'; buildField(); buildYard(); hud(); save(); }
$('jump').onclick = e => { if (e.target.dataset.v) { const l = +e.target.dataset.v; restart(Object.assign(fresh(), { f: l * 3, b: l * 3, t: l * 3, ctl: S.ctl, snd: S.snd, seen: l ? { car: 1, up: 1 } : {}, money: 0 })); menu(false); } };
let sure = 0; $('reset').onclick = () => { if (!sure) { sure = 1; $('reset').textContent = 'Точно? Ещё раз'; setTimeout(() => { sure = 0; $('reset').textContent = 'Начать заново'; }, 2500); return; } sure = 0; $('reset').textContent = 'Начать заново'; restart(Object.assign(fresh(), { ctl: S.ctl, snd: S.snd })); menu(false); };

// ───────── Кадр ─────────
function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, quality)); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = clamp(2 * Math.atan(.325 / cam.aspect) * 57.3, 38, 66); cam.updateProjectionMatrix(); }
let quality = 2; addEventListener('resize', resize);
const look = new T.Vector3(0, 0, 0); let shownMoney = -1;
function step(dt) {
  S.sec += dt; for (const k in inst) inst[k].count = 0; confM.count = 0;
  teaT = Math.max(0, teaT - dt); fullT = Math.max(0, fullT - dt); sayT -= dt; if ((comboT -= dt) < 0) combo = 0;
  // движение деда
  const [ix, iz] = steer(), v = (4.5 + S.t * .13) * (teaT > 0 ? 1.7 : 1), k = Math.min(1, dt * 12), ox = ded.vx, oz = ded.vz;
  ded.vx += (ix * v - ded.vx) * k; ded.vz += (iz * v - ded.vz) * k; ded.x += ded.vx * dt; ded.z += ded.vz * dt;
  const lim = ded.z < -.6 ? Math.max(fieldW / 2 + .5, 1.6) : 5.3; ded.x = clamp(ded.x, -Math.max(lim, 0), lim); ded.z = clamp(ded.z, -1.5 - fieldL - .3, 9.25);
  for (const [x, z, a, b] of solid) { const dx = ded.x - x, dz = ded.z - z, ax = a + .3 - Math.abs(dx), az = b + .3 - Math.abs(dz); if (ax > 0 && az > 0) { if (ax < az) ded.x += Math.sign(dx) * ax; else ded.z += Math.sign(dz) * az; } }
  const sp = Math.hypot(ded.vx, ded.vz); if (sp > .4) { let d = Math.atan2(ded.vx, ded.vz) - ded.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); ded.rot += d * Math.min(1, dt * 13); }
  ded.g.position.set(ded.x, 0, ded.z); ded.g.rotation.y = ded.rot; M.animate(ded, sp, dt, ded.stack.length + reserved > 0);
  // стопка качается от рывков
  ded.sx += (-(ded.vx - ox) * 1.1 - ded.sx * .16) * Math.min(1, dt * 60) * .5; ded.sz += (-(ded.vz - oz) * 1.1 - ded.sz * .16) * Math.min(1, dt * 60) * .5; ded.sx = clamp(ded.sx, -1.1, 1.1); ded.sz = clamp(ded.sz, -1.1, 1.1);
  const n = ded.stack.length, per = CARRY[S.t] > 13 ? 2 : 1, top = gear.cart ? Math.min(n, 16) : n; let y = 1.72 + ded.body.position.y;
  for (let i = 0; i < top; i++) { const kk = ded.stack[i], l = Math.floor(i / per), f = Math.pow(l / 12, 1.5), a = ded.rot + (l % 2) * 1.57, o = per > 1 ? (i % 2 - .5) * .34 : 0; put(kk, ded.x + Math.cos(a) * o + ded.sx * f * 2.4, y, ded.z - Math.sin(a) * o + ded.sz * f * 2.4, .96, 0, a + i, kk === 'C' ? 1.57 : 0); if (per === 1 || i % 2) y += H[kk] * .95; }
  // тележка за дедом
  if (gear.cart) {
    const g = cartPos, dist = gear.donk ? 2.9 : 1.75, dx = ded.x - g.x, dz = ded.z - g.z, l = Math.hypot(dx, dz) || 1; if (l > dist) { g.x += dx / l * (l - dist); g.z += dz / l * (l - dist); } if (l > 6) { g.x = ded.x; g.z = ded.z + dist; }
    g.r = Math.atan2(dx, dz); gear.cart.g.position.set(g.x, 0, g.z); gear.cart.g.rotation.y = g.r; gear.cart.ws.forEach(w => w.rotation.x += sp * dt * 3);
    if (gear.donk) { const q = gear.donk; q.g.position.set(g.x + dx / l * 1.5, 0, g.z + dz / l * 1.5); q.g.rotation.y = g.r; q.legs.forEach((f, i) => f.rotation.x = sp > .4 ? Math.sin(ded.ph * 1.2 + (i % 3 ? 0 : Math.PI)) * .5 : 0); }
    for (let i = 16; i < n; i++) { const j = i - 16, a = (j % 3 - 1) * .32, b = (Math.floor(j / 3) % 4 - 1.5) * .32, c = Math.floor(j / 12); put(ded.stack[i], g.x + Math.cos(g.r) * a + Math.sin(g.r) * b, .7 + c * .29, g.z - Math.sin(g.r) * a + Math.cos(g.r) * b, .95, 0, i); }
  }
  if (gear.moto) { const m = gear.moto; m.g.position.set(ded.x + Math.sin(ded.rot) * .95, Math.sin(S.sec * 40) * .012, ded.z + Math.cos(ded.rot) * .95); m.g.rotation.y = ded.rot; m.ws.forEach(w => w.rotation.x += sp * dt * 3); }
  // поле
  if (fs === 'empty' && (sowT -= dt) < 0) sow(S.crop);
  if (fs === 'grow' && (ft -= dt) < 0) { fs = 'ripe'; tone(660, .2, 'triangle', .12, 990); }
  const gr = fs === 'grow' ? 1 - ft / CROPS[S.crop].grow : fs === 'ripe' ? 1 : 0, dy = S.crop === 'C' ? .02 : .27;
  if (buildTo > 0) buildTo = Math.max(0, buildTo - dt * 1.6);
  sickle.visible = S.ctl === 'sickle' && inp.on && !paused && aim.z < -.7; if (sickle.visible) { sickle.position.set(aim.x, .55, aim.z); sickle.rotation.set(-1.1, 0, Math.sin(S.sec * 16) * .5); }
  harvest(dt);
  for (const p of plants) if (!p.cut) { const s = clamp(gr * 1.5 - p.d * .5, .06, 1), near = fs === 'ripe' && Math.hypot(p.x - ded.x, p.z - ded.z) < 1.6 ? Math.sin(S.sec * 14 + p.r) * .05 : 0; if (S.crop === 'C') { put('tuft', p.x, .1, p.z, s * p.s, near, p.r); if (s > .7) put('C', p.x, .05, p.z, s * p.s); } else { put('leaf', p.x, .1, p.z, .55 + s * .5, 0, p.r); if (s > .15) put(S.crop, p.x + .03, .1 + dy * s * p.s * .72, p.z, s * p.s, near, p.r, near); } }
  // машина, люди, станции
  moveCar(dt); stations(dt, sp < 1.1); helpers(dt); shoppers(dt);
  if (jc) { crankSpin *= Math.pow(.02, dt); jc.crank.rotation.z -= crankSpin * dt; $('crankArm').setAttribute('transform', `rotate(${crankA * 57.3} 80 80)`); hop.slice(-10).forEach((kk, i) => put(kk, -4.25 + Math.cos(i * 2.4) * .28, 1.42 + Math.floor(i / 4) * .22, 6 + Math.sin(i * 2.4) * .28, .8, 0, i)); jars.forEach((kk, i) => put(kk, -3.75 + (i % 3) * .27, .14 + Math.floor(i / 9) * .28, 6.9 + (Math.floor(i / 3) % 3) * .27)); }
  let bi = 0; for (const kk in S.stock) for (let i = 0; i < Math.min(S.stock[kk], 60) && bi < 72; i++, bi++) { const c = bi % 6, r = Math.floor(bi / 6) % 3, l = Math.floor(bi / 18); put(kk, -4.45 + c * .34, .3 + r * .48 + (l > 1 ? .2 : 0), 1.05 + (l % 2) * .32 + Math.floor(l / 2) * .3, .86, 0, bi); }
  // купюры
  for (let i = notes.length; i--;) { const q = notes[i]; q.t += dt; if (q.t < 0) continue; const f = Math.min(1, q.t * 4); put('$', q.x, q.y + (1 - f) * 1.4, q.z, f, 0, q.r); if (q.t > .3 && Math.hypot(q.x - ded.x, q.z - ded.z) < .95) { notes.splice(i, 1); earn(q.v, q); buzz(8); if (!notes.length) save(); } }
  for (let i = fly.length; i--;) { const f = fly[i]; f.t += dt / f.d; const q = Math.min(1, f.t), b = f.to(), e = q * q * (3 - 2 * q); put(f.k, f.a.x + (b.x - f.a.x) * e, f.a.y + (b.y - f.a.y) * e + Math.sin(q * Math.PI) * f.h, f.a.z + (b.z - f.a.z) * e, 1, f.r * q, f.r * q); if (q >= 1) { fly.splice(i, 1); f.done?.(); } }
  for (let i = conf.length; i--;) { const c = conf[i]; c.t -= dt; if (c.t < 0) { conf.splice(i, 1); continue; } c.vy -= 12 * dt; c.x += c.vx * dt; c.y = Math.max(.05, c.y + c.vy * dt); c.z += c.vz * dt; c.r += dt * 9; confM.setMatrixAt(confM.count, _m.compose(_p.set(c.x, c.y, c.z), _q.setFromEuler(_e.set(c.r, c.r * .7, 0)), _s.setScalar(Math.min(1, c.t * 3)))); confM.setColorAt(confM.count++, c.c); }
  for (const c of coop) { c.w -= dt; if (c.w < 0) { c.w = rnd(1, 4); c.tx = rnd(2.9, 5.2); c.tz = rnd(5.6, 6.7); } const dx = c.tx - c.x, dz = c.tz - c.z, l = Math.hypot(dx, dz); if (l > .1) { c.x += dx / l * dt; c.z += dz / l * dt; c.m.rotation.y = Math.atan2(dx, dz); } c.m.position.set(c.x, l > .1 ? Math.abs(Math.sin(S.sec * 14)) * .05 : 0, c.z); }
  if (squash > 0 && squashO) { squash = Math.max(0, squash - dt * 2.2); const s = Math.sin(squash * 9) * squash * .14; squashO.scale.set(1 + s, 1 - s, 1 + s); }
  for (const kk in inst) { inst[kk].instanceMatrix.needsUpdate = true; } confM.instanceMatrix.needsUpdate = true; if (confM.instanceColor) confM.instanceColor.needsUpdate = true;
  // подсказка
  idle = sp > .5 ? 0 : idle + dt; guide = goal(); const g = guide && (!S.seen.up || idle > 3.5) ? guide : null;
  arrow.visible = !!g; if (g) { arrow.position.set(g.x, g.y + .75 + Math.abs(Math.sin(S.sec * 4)) * .3, g.z); arrow.rotation.y = S.sec * 2; }
  const ht = g ? g.h : ''; if ($('hint').textContent !== ht) $('hint').textContent = ht; $('hint').hidden = !g || !$('sow').hidden;
  if (!S.seen.up && S.f + S.b + S.t >= 3) S.seen.up = 1;
  // камера
  const cx = ded.x * .72 + (ded.z > -.6 ? 0 : 0), ahead = ded.z < 0 ? -1.2 : -.3; look.x += (cx - look.x) * Math.min(1, dt * 5); look.z += (Math.min(ded.z + ahead, 6) - look.z) * Math.min(1, dt * 5);
  const high = cam.aspect > 1 ? 1 : 1.04; cam.position.set(look.x, 11.3 * high, look.z + 11.2 * high); cam.lookAt(look.x, .5, look.z - .5);
  sun.position.set(look.x - 7, 16, look.z + 5); sun.target.position.set(look.x, 0, look.z - 2);
  // надписи
  const sa = stockAll(); show('barn', `Сарай<b>${sa}</b>`, -3.6, 2.65, 1.2); show('take', 'Взять', P.take.x, .1, P.take.z + .1); show('drop', 'Сложить', P.drop.x, .1, P.drop.z); show('sell', 'Продать', P.stall.x, .1, P.stall.z); show('press', lvl > 0 ? 'Отжать' : '', P.juice.x, .1, P.juice.z); show('load', car && car.st === 'load' && !inP('car') && !notes.length ? 'Грузить' : '', P.car.x, .1, P.car.z); show('stall', 'Прилавок<b>×1</b>', 3.75, 2.65, 1.3);
  show('juice', lvl > 0 ? `Сок<b>×1,6</b>${hop.length ? hop.length + '/' + HOPPER[lvl] : ''}` : '', -4.25, 2.35, 6);
  for (const id of 'fbt') { const p = P[id], lk = locked(id), c = cost(id); p.m.material.opacity = lk ? .35 : 1; p.fill.scale.setScalar(lk ? 0 : S.paid[id] / c); show(id, S[id] >= 9 ? `${UP[id]}<br>готово` : lk ? `${UP[id]}<br>ждёт остальных` : `${UP[id]}<b>${fmt(Math.ceil(c - S.paid[id]))}</b>${gain(id)}`, p.x, .15, p.z); }
  show('car', car && car.st !== 'out' ? `${car.c.name}, платит ×${car.mul}<b><img src="${icon[car.crop]}" alt="">${car.got}/${car.need}</b>` : '', (car?.x || 0) + .1, 0, 12.35);
  show('field', fs === 'grow' ? `Растёт<b>${Math.ceil(ft)} с</b>в игре ${CROPS[S.crop].real}` : '', 0, .5, Math.max(-3.5, -1.5 - fieldL / 2));
  show('n', fs === 'ripe' && room() <= 0 && ded.stack.length ? '<b>Полно</b>' : '', ded.x + 1, 1.6, ded.z); show('say', sayT > 0 ? sayTxt : '', ded.x, 2.6 + Math.min(16, n) * .33 / per, ded.z);
  if (shownMoney !== S.money) { shownMoney = S.money; $('money').textContent = fmt(S.money); }
  const kt = $('kettle'); kt.style.setProperty('--p', (teaT > 0 ? teaT / 15 : S.tea) * 100 + '%'); kt.classList.toggle('ready', S.tea >= 1 && teaT <= 0); const kx = teaT > 0 ? Math.ceil(teaT) + ' с' : S.tea >= 1 ? 'Пей!' : 'Чай'; if ($('kettleTxt').textContent !== kx) $('kettleTxt').textContent = kx;
}
let last = 0, slow = 0, frames = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (paused || raw > 1) return;
  step(Math.min(raw, .05)); R.render(scene, cam);
  // слабый телефон: снижаем чёткость, потом убираем тени
  if (++frames > 60) { slow = raw > .03 ? slow + 1 : Math.max(0, slow - 1); if (slow > 50) { slow = 0; frames = 0; if (quality > 1) { quality = quality > 1.5 ? 1.5 : 1; resize(); } else if (sun.castShadow) { sun.castShadow = false; } } }
}
buildField(); buildYard(); hud(); resize(); addEventListener('pagehide', save); setInterval(save, 5000);
window.Telegram?.WebApp?.expand?.(); window.Telegram?.WebApp?.disableVerticalSwipes?.();
requestAnimationFrame(t => { last = t; frame(t); $('load').classList.add('off'); });
// доступ для автопроверки
window.game = { get S() { return S; }, get lvl() { return lvl; }, get car() { return car; }, get fs() { return fs; }, get left() { return left; }, get notes() { return notes; }, get hop() { return hop; }, get jars() { return jars; }, get juice() { return P.juice; }, ded, step, goal, turn, restart, fresh, setBot: f => bot = f, pause: v => paused = v, render: () => R.render(scene, cam), info: () => R.info.render };
