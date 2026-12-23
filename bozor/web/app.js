// Bozor: весь каталог приходит одним куском, фильтры считаются на устройстве. Экран и фильтры живут в адресе (#/...).
const CFG = window.BOZOR || {}, tg = window.Telegram?.WebApp, $ = s => document.querySelector(s), app = $('#app')
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('bozor.' + k)) ?? d } catch { return d } }, set: (k, v) => { try { localStorage.setItem('bozor.' + k, JSON.stringify(v)) } catch { /* приватный режим */ } } }
const S = { lang: store.get('lang', (tg?.initDataUnsafe?.user?.language_code || navigator.language || '').startsWith('ru') ? 1 : 0), cur: store.get('cur', 'uzs'), theme: store.get('theme', 'auto'), region: store.get('region', ''), saved: store.get('saved', []), own: store.get('own', []), live: [], sales: [], rate: 12058, byId: new Map() }
const L = v => Array.isArray(v) ? v[S.lang] : v
const t = (k, ...a) => { const v = L(TX[k]); return typeof v === 'function' ? v(...a) : v }
const v = (k, x) => L(V[k]?.[x]) ?? x
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const sp = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0')
const count = (n, k) => { const f = L(TX[k]); if (!Array.isArray(f)) return sp(n) + ' ' + f; const a = n % 10, b = n % 100; return sp(n) + ' ' + f[a === 1 && b !== 11 ? 0 : a > 1 && a < 5 && (b < 12 || b > 14) ? 1 : 2] }

// Деньги -----------------------------------------------------------------------------------------
const roundTo = x => x >= 1e7 ? 1e5 : x >= 1e6 ? 1e4 : 1e3
const money = (usd, som) => { if (usd == null) return t('talk'); if (S.cur === 'usd') return sp(Math.round(usd)) + '\u00a0$'; const s = som ?? usd * S.rate, r = som ? 1 : roundTo(s); return sp(Math.round(s / r) * r) + '\u00a0' + t('som') }
const cost = x => { if (x.a?.down) return t('down', money(x.a.down)); const m = money(x.price, x.som); return x.price == null ? m : x.cat === 'rent' && !x.a?.unit ? m + `<span class="per">${t('per_month')}</span>` : x.a?.unit ? m + `<span class="per"> ${v('unit', x.a.unit)}</span>` : m }
const short = usd => { if (S.cur === 'usd') return sp(Math.round(usd)) + '\u00a0$'; const m = usd * S.rate / 1e6; return String(m >= 20 ? Math.round(m) : Math.round(m * 10) / 10).replace('.', ',') + '\u00a0' + t('mln') }
const toUsd = x => { const n = parseFloat(String(x).replace(/\s/g, '').replace(',', '.')); return n >= 0 ? (S.cur === 'usd' ? n : n * 1e6 / S.rate) : null }
const fromUsd = u => u == null || u === '' ? '' : S.cur === 'usd' ? String(Math.round(u)) : String(Math.round(u * S.rate / 1e5) / 10).replace('.', ',')
const day = d => { const x = new Date(d), n = new Date(), k = Math.round((new Date(n.toDateString()) - new Date(x.toDateString())) / 864e5); if (k <= 0) return t('today'); if (k === 1) return t('yest'); return S.lang ? `${x.getDate()} ${MONTHS[1][x.getMonth()]}` : `${x.getDate()}-${MONTHS[0][x.getMonth()]}` }

// Рубрики ----------------------------------------------------------------------------------------
const GROUPS = { auto: ['auto'], phone: ['phone'], home: ['home'], rent: ['rent'], service: ['service'], job: ['job'], pc: ['pc'], things: ['things', 'pets', 'farm'], transport: ['truck', 'moto'] }
const gname = g => g === 'things' ? t('c_things') : t(g)
const I = { s: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', h: '<path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z"/>', p: '<path d="M5 4h4l2 5-2.5 1.7a12 12 0 0 0 4.8 4.8L15 13l5 2v4a1.5 1.5 0 0 1-1.6 1.5C10.5 20 4 13.5 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>', pin: '<path d="M12 21s7-6.3 7-11.5a7 7 0 0 0-14 0C5 14.7 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/>', f: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', b: '<path d="M20 12H4M10 6l-6 6 6 6"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>', d: '<path d="m7 10 5 5 5-5"/>', r: '<path d="m9 5 7 7-7 7"/>', sh: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.5-4.5M8.2 13.2l7.5 4.5"/>', plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>', chart: '<path d="M5 20v-7M12 20V5M19 20v-10"/>', u: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>', sort: '<path d="M8 5v14l-3-3M16 19V5l3 3"/>', tgm: '<path d="M21 4 3 11.500l6 2 2 6 3.500-4 4.500 3.500z"/>',
  auto: '<path d="M3 16v-3l2-1 2-5h10l2.500 5 1.500 1v3h-2M7 16h10M3 16h1"/><circle cx="6" cy="16.500" r="2"/><circle cx="17.500" cy="16.500" r="2"/><path d="M6 12h13"/>', phone: '<rect x="6.500" y="2.500" width="11" height="19" rx="2.500"/><path d="M10.500 18.500h3"/>', rent: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>', home: '<path d="M4 11 12 4l8 7v9H4zM10 20v-6h4v6"/>', things: '<path d="M5 11V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v6H3zM6 18v2M18 18v2"/>', pc: '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19"/>', job: '<rect x="3.500" y="7.500" width="17" height="12" rx="2"/><path d="M9 7.500V5h6v2.500M3.500 13h17"/>', transport: '<path d="M2.500 6.500h11V17h-11zM13.500 10H18l3.500 3.500V17h-8"/><circle cx="7" cy="17.500" r="2"/><circle cx="17" cy="17.500" r="2"/>' }
Object.assign(I, { clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.500V12l3 2"/>', menu: '<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>', tick: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', service: '<path d="M14.500 6.500a4 4 0 0 0 5 5l-8.500 8.500a2.100 2.100 0 0 1-3-3l8.500-8.500M14.500 6.500 17 4a4.500 4.500 0 0 0-6 6l-7.500 7.500"/>', ok: '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z"/><path d="m9 11.500 2.200 2.200L15 10"/>', truck: I.transport, moto: I.transport, pets: I.things, farm: I.things })
const i = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`
// Объёмные картинки: web/img/*.webp, в одном файле их подменяет ART
const art = n => `<img class="art a-${n}" src="${window.ART?.[n] || `img/${n}.webp`}" alt="" decoding="async">`
const TILE = { service: 'service', transport: 'transport', truck: 'transport' }
const artOf = f => f.kind ? { flat: f.cat === 'rent' ? 'rent' : 'flat', house: 'home', land: 'land', shop: 'shop', room: 'room' }[f.kind] : f.model ? { Damas: 'damas', Gentra: 'sedan2', Cobalt: 'cobalt' }[f.model] : f.brand ? { Apple: 'phones', Samsung: 'phone' }[f.brand] : f.sub ? TILE[f.sub] || f.sub : f.cat === 'phone' ? 'phone2' : f.cat
const TI = { s: '<path fill-rule="evenodd" d="M10.800 2.800a8 8 0 1 0 4.700 14.500l3.700 3.700a1.500 1.500 0 0 0 2.100-2.100l-3.700-3.700a8 8 0 0 0-6.800-12.400z"/>', h: I.h, plus: '<path d="M4.500 3h12A1.500 1.500 0 0 1 18 4.500V12H3V4.500A1.500 1.500 0 0 1 4.500 3zM3 14h11v2.200H3zM3 18.200h7.500v2.200H3zM17.200 14.500h2.200v2.600H22v2.200h-2.600V22h-2.200v-2.700h-2.700v-2.200h2.700z"/>', chart: '<rect x="3" y="12" width="5" height="9" rx="1.500"/><rect x="9.500" y="3" width="5" height="18" rx="1.500"/><rect x="16" y="8" width="5" height="13" rx="1.500"/>', u: '<circle cx="12" cy="7.300" r="4.600"/><path d="M12 13.500c-4.800 0-8 2.400-8 5.700 0 1.100.8 1.800 1.900 1.800h12.200c1.100 0 1.900-.7 1.900-1.800 0-3.300-3.200-5.700-8-5.700z"/>' }
addEventListener('error', e => { if (e.target.classList?.contains('art')) e.target.remove() }, true) // нет картинки: плитка живёт с одной подписью
const ti = n => `<svg class="sol" viewBox="0 0 24 24" aria-hidden="true">${TI[n]}</svg>`
const ib = (n, label, act, cls = '') => `<button type="button" class="ib ${cls}" aria-label="${esc(label)}" ${act}>${i(n)}</button>`

// Объявление словами -----------------------------------------------------------------------------
const gb = m => m >= 1024 && m % 1024 === 0 ? m / 1024 + (S.lang ? ' ТБ' : ' TB') : m + ' ' + t('gb')
const rooms = r => S.lang ? `${r}-комн.` : `${r} xonali`
function name(x) {
  const a = x.a || {}
  if (x.cat === 'home' || x.cat === 'rent') {
    if (x.title) return x.title
    if (a.kind === 'room' && a.rooms) return t('room_in', a.rooms)
    const k = v('kind', a.kind || 'flat'), s = a.rooms && a.kind !== 'land' ? `${rooms(a.rooms)} ${k.toLowerCase()}` : k
    return s + (a.sotix ? `, ${a.sotix} ${t('sotix')}` : a.area ? `, ${a.area} ${t('m2')}` : '')
  }
  return calm(x.title || t(x.cat)) + (x.cat === 'phone' && a.mem ? `, ${gb(a.mem)}` : '') + (x.year ? `, ${x.year}` : '')
}
const fuel = a => (a.fuel || []).map(f => v('fuel', f)).join(S.lang ? ' и ' : ' va ')
const where = x => x.region ? v('region', x.region) : ''
const kms = x => x.km ? sp(x.km) + ' ' + t('kmu') : ''
const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
const calm = s => s.length > 8 && s === s.toUpperCase() ? cap(s.toLowerCase()) : s // КРИЧАЩИЕ заголовки
const meta = x => [kms(x), where(x)].filter(Boolean).join(', ') || day(x.date)

// Рынок ------------------------------------------------------------------------------------------
const q = (a, p) => { const s = [...a].sort((x, y) => x - y), k = (s.length - 1) * p, f = Math.floor(k); return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (k - f) }
const memo = new Map()
function market(model, year) {
  const key = model + year; if (memo.has(key)) return memo.get(key)
  const all = S.sales.filter(s => s.model === model); let near = false, d = all.filter(s => !year || s.year === year)
  if (d.length < 5 && year) { const w = all.filter(s => Math.abs(s.year - year) <= 1); if (w.length > d.length) { d = w; near = true } }
  const g = d.map(s => s.got), h = d.filter(s => s.price > s.got).map(s => 1 - s.got / s.price)
  const r = d.length ? { n: d.length, near, deals: d, mid: q(g, .5), lo: q(g, .1), hi: q(g, .9), cut: h.length > 4 ? q(h, .5) : 0 } : null
  memo.set(key, r); return r
}
function verdict(x) {
  if (x.cat !== 'auto' || !x.price || !x.model || !x.year) return null
  const m = market(x.model, x.year); if (!m || m.n < 5) return null
  const p = Math.round((x.price / m.mid - 1) * 100)
  return { m, p, c: p <= -8 ? 'l' : p >= 13 ? 'h' : '', text: p <= -8 ? t('below', -p) : p >= 13 ? t('above', p) : t('fair') }
}

// Поиск: кириллица и латиница сводятся к одному виду ---------------------------------------------
const CY = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' }
const ALIAS = { ayfon: 'iphone', aifon: 'iphone', galaksi: 'galaxy', jentra: 'gentra', treker: 'tracker', noutbuk: 'notebook', spark: 'spark', velosiped: 'velosiped', mashina: 'avto', tilfon: 'telefon', lasetti: 'lacetti', yukon: 'yukon' }
const norm = s => s.toLowerCase().replace(/[а-яёўқғҳ]/g, c => CY[c] ?? c).replace(/[‘’ʻʼ'`]/g, '').replace(/[a-z]+/g, w => ALIAS[w.replace(/^dj/, 'j')] || w).replace(/x/g, 'ks').replace(/iy?a/g, 'ia').replace(/ch/g, '#').replace(/c/g, 'k').replace(/#/g, 'ch').replace(/w/g, 'v').replace(/(.)\1+/g, (m, c) => /\d/.test(c) ? m : c)
const both = (o, k) => (o?.[k] || []).filter(z => typeof z === 'string').join(' ')
function hay(x) {
  if (x.hay) return x.hay
  const a = x.a || {}, r = a.rooms ? `${a.rooms}-комн ${a.rooms} xonali` : ''
  return x.hay = norm([x.title, x.model, x.year, both(TX, x.cat), both(V.kind, a.kind), both(V.region, x.region), a.mem, a.cpu, a.gpu, a.pos, both(V.svc, a.svc), r].filter(Boolean).join(' '))
}

// Фильтры ----------------------------------------------------------------------------------------
const FLAGS = { auto: ['low', 'photo', 'credit', 'swap', 'gen'], phone: ['photo', 'imei', 'box', 'swap', 'credit'], home: ['photo', 'credit', 'nobroker'], rent: ['photo', 'nobroker'], pc: ['photo', 'swap'], transport: ['photo', 'credit', 'swap'], things: ['photo'], job: [], service: [] }
const fl = { low: 'low_only', photo: 'photo_only', nobroker: 'nobroker', credit: 'credit', swap: 'swap', gen: 'gen', imei: 'imei_y', box: 'box' }
const TEST = {
  q: (x, z) => norm(z).split(/[\s,]+/).filter(Boolean).every(w => hay(x).includes(w)), region: (x, z) => x.region === z, sub: (x, z) => x.cat === z,
  model: (x, z) => z.split('~').includes(x.model), p0: (x, z) => x.price >= +z, p1: (x, z) => x.price != null && x.price <= +z,
  y0: (x, z) => x.year >= +z, y1: (x, z) => x.year && x.year <= +z, k0: (x, z) => x.km >= +z, k1: (x, z) => x.km && x.km <= +z,
  paint: (x, z) => z.split('~').includes(x.a.paint), fuel: (x, z) => z.split('~').some(f => x.a.fuel?.includes(f)), mem: (x, z) => z.split('~').includes(String(x.a.mem)),
  rooms: (x, z) => z.split('~').some(r => r === '4' ? x.a.rooms >= 4 : x.a.rooms === +r), kind: (x, z) => z.split('~').includes(x.a.kind || 'flat'), svc: (x, z) => z.split('~').includes(x.a.svc),
  low: x => verdict(x)?.c === 'l', photo: x => x.photos.length > 0, nobroker: x => !x.a.broker, credit: x => x.a.credit === true, swap: x => x.a.swap === true, gen: x => x.a.gen === true, imei: x => x.a.imei === true, box: x => x.a.box === true,
}
const keep = (f, skip) => { const T = Object.entries(f).filter(([k, z]) => TEST[k] && z && k !== skip), g = GROUPS[f.cat]; return S.live.filter(x => (!g || g.includes(x.cat)) && T.every(([k, z]) => TEST[k](x, z))) }
const day10 = x => Math.floor(new Date(x.date) / 864e5)
const SORT = { new: (a, b) => !!b.promo - !!a.promo || day10(b) - day10(a) || !!b.photos.length - !!a.photos.length || (b.date < a.date ? -1 : 1), // внутри дня сначала с фото
  cheap: (a, b) => (a.price ?? 1e12) - (b.price ?? 1e12), dear: (a, b) => (b.price ?? -1) - (a.price ?? -1), deal: (a, b) => (verdict(a)?.p ?? 999) - (verdict(b)?.p ?? 999) }

// Адрес ------------------------------------------------------------------------------------------
const parse = () => { const [p, s] = location.hash.replace(/^#\/?/, '').split('?'); return { page: /^tgWeb/.test(p) ? '' : p, f: Object.fromEntries(new URLSearchParams(s || '')) } }
const url = (p, f = {}) => { const s = new URLSearchParams(Object.entries(f).filter(([, z]) => z !== '' && z != null)).toString(); return '#/' + p + (s ? '?' + s : '') }
const go = (p, f, replace) => {
  if (stack.length) return shut(stack.length, () => go(p, f, replace)); const h = url(p, f); if (h === location.hash) return
  if (replace) { history.replaceState({ n: depth }, '', h); render(true) } else location.hash = h
}
const scrolls = {}; let prev = null, depth = 0 // depth: сколько экранов приложения под нами, хранится в history.state.n

// Фото: канал часто склеивает несколько снимков в один. Режем по белым линиям прямо в браузере. --
const cuts = new Map()
function cutLine(a, W, box, axis) {
  const [x0, y0, x1, y1] = box, size = axis ? x1 - x0 : y1 - y0, len = axis ? y1 - y0 : x1 - x0; let best = null, run = -1
  for (let k = 0; k <= size; k++) {
    let w = 0; if (k < size) for (let j = 0; j < len; j++) { const o = 4 * (axis ? (y0 + j) * W + x0 + k : (y0 + k) * W + x0 + j); if (Math.min(a[o], a[o + 1], a[o + 2]) > 222) w++ }
    if (k < size && w > len * .93) { if (run < 0) run = k } else if (run >= 0) { if (k - run <= Math.max(14, size * .03) && run > size * .16 && k < size * .84 && (!best || k - run > best[1] - best[0])) best = [run, k]; run = -1 }
  }
  return best
}
function split(a, W, b, d = 0) {
  const [x0, y0, x1, y1] = b
  if (d < 4 && Math.min(x1 - x0, y1 - y0) > 120) for (const axis of [0, 1]) { const c = cutLine(a, W, b, axis); if (c) return (axis ? [[x0, y0, x0 + c[0], y1], [x0 + c[1], y0, x1, y1]] : [[x0, y0, x1, y0 + c[0]], [x0, y0 + c[1], x1, y1]]).flatMap(z => split(a, W, z, d + 1)) }
  return [b]
}
function parts(img) {
  if (cuts.has(img.src)) return cuts.get(img.src)
  let r = null
  try { const W = img.naturalWidth, H = img.naturalHeight, c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0); r = split(c.getImageData(0, 0, W, H).data, W, [0, 0, W, H]) } catch { /* старый браузер: покажем как есть */ }
  r = r?.length > 1 && r.length <= 10 ? r : null; cuts.set(img.src, r); return r
}
const draw = (img, b) => { const [x0, y0, x1, y1] = [b[0] + 4, b[1] + 4, b[2] - 4, b[3] - 4], c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0; c.getContext('2d').drawImage(img, x0, y0, c.width, c.height, 0, 0, c.width, c.height); c.setAttribute('role', 'img'); c.setAttribute('aria-label', img.alt); return c }
// Кадр показываем целиком, поля вокруг заливаем его же размытой копией
function halo(box) {
  const e = box.querySelector('img,canvas'); if (!e || !box.closest('.gal') || box.style.getPropertyValue('--im')) return
  try { const c = document.createElement('canvas'); c.width = c.height = 16; c.getContext('2d').drawImage(e, 0, 0, 16, 16); box.style.setProperty('--im', `url(${c.toDataURL('image/jpeg', .7)})`) } catch { /* останется ровный фон */ }
}
// Рамка карточки подстраивается под первый кадр: меньше пустых полей, снимок целиком
const fit = (box, src, w, h) => { ars.set(src, w / h); const g = box.closest('.gal.full'); if (g && g.firstElementChild === box) g.style.setProperty('--ar', frame(w / h)) }
document.addEventListener('load', e => {
  const im = e.target; if (im.tagName !== 'IMG' || !im.dataset.cut) return
  const r = parts(im), box = im.closest('.pic'); if (!box) return; if (!r) { fit(box, im.src, im.naturalWidth, im.naturalHeight); return halo(box) }
  if (im.dataset.cut === 'all') { for (const b of r.slice(1).reverse()) { const n = document.createElement('div'); n.className = 'pic'; n.append(draw(im, b)); box.after(n) } }
  if (im.dataset.cut === 'all') fit(box, im.src, r[0][2] - r[0][0], r[0][3] - r[0][1]); im.replaceWith(draw(im, r[0])); counter(box.closest('.gal')); box.closest('.gal')?.querySelectorAll('.pic').forEach(halo)
}, true)
document.addEventListener('error', e => { const im = e.target; if (im.tagName !== 'IMG' || !im.dataset.cut) return; if (im.crossOrigin) { im.removeAttribute('crossorigin'); im.src = im.src; return } const box = im.closest('.pic'), g = box?.closest('.gal'); im.remove(); if (g && g.children.length > 1) box.remove(); counter(g) }, true)
const counter = g => { const c = g?.parentElement.querySelector('.cnt'); if (!c) return; const n = g.children.length; c.hidden = n < 2; c.textContent = `${Math.min(n, Math.round(g.scrollLeft / (g.firstElementChild?.offsetWidth || 1)) + 1)} / ${n}` }
document.addEventListener('scroll', e => { if (e.target.classList?.contains('gal')) counter(e.target) }, true)
const pic = (x, src, how, eager) => `<div class="pic">${i(x.cat)}${src ? `<img src="${esc(src)}" alt="${esc(name(x))}" crossorigin="anonymous" data-cut="${how}" ${eager ? '' : 'loading="lazy"'} decoding="async">` : ''}</div>`

// Карточки ---------------------------------------------------------------------------------------
const heart = x => ib('h', t('saved'), `data-save="${esc(x.id)}" aria-pressed="${!!saved(x.id)}"`, saved(x.id) ? 'on-h' : '')
const saved = id => S.saved.find(z => z.id === id)
const href = x => url('ad/' + x.id)
const adv = x => x.promo ? `<span class="adv">${t('adv')}</span>` : seen.has(x.id) ? `<span class="adv">${t('seen')}</span>` : ''
const off = x => x.off ? `<div class="sm err">${t('off')}</div>` : ''
const seen = new Set(store.get('seen', []))
const look1 = id => { seen.delete(id); seen.add(id); store.set('seen', [...seen].slice(-500)) }
const small = x => `<article class="it"><a class="go" href="${esc(href(x))}" style="text-decoration:none">${pic(x, x.photos[0], 'one')}${adv(x)}<div class="p">${cost(x)}</div><div class="t">${esc(name(x))}</div><div class="sm dim">${esc(meta(x))}</div>${off(x)}</a>${heart(x)}</article>`
const floors = a => a.floor ? a.floors ? t('fl_of', a.floor, a.floors) : t('fl', a.floor) : ''
const facts = x => { const a = x.a; return x.cat === 'home' || x.cat === 'rent' ? [a.kind !== 'land' && floors(a), a.kind !== 'land' && a.area && a.sotix && `${a.area} ${t('m2')}`, (a.who || []).length && t('for_who', a.who.map(w => v('who', w)).join(', '))] : [kms(x), fuel(a)] }
function big(x) {
  const w = verdict(x), a = x.a, home = x.cat === 'home' || x.cat === 'rent', b = [w && `<span class="bdg ${w.c}">${w.text}</span>`, a.paint === 'clean' && `<span class="bdg">${v('paint', 'clean')}</span>`, a.credit && `<span class="bdg">${t('credit')}</span>`, a.gen && `<span class="bdg">${t('gen')}</span>`, home && a.broker && `<span class="bdg">${t('broker_b')}</span>`].filter(Boolean).slice(0, 3).join('')
  return `<article class="big ${x.photos.length ? '' : 'np'}">${x.photos.length ? `<a href="${esc(href(x))}" class="gal" style="text-decoration:none" tabindex="-1">${x.photos.map(p => pic(x, p, 'all')).join('')}</a>` : ''}<div class="in"><a href="${esc(href(x))}" style="text-decoration:none"><div class="p">${cost(x)}</div><div class="bt">${esc(name(x))}</div><div class="sm dim">${esc(cap(facts(x).filter(Boolean).join(', ')))}</div><div class="sm dim">${esc([where(x), day(x.date), seen.has(x.id) && t('seen').toLowerCase()].filter(Boolean).join(', '))}</div>${off(x)}<div class="bs">${x.promo ? `<span class="bdg">${t('adv')}</span>` : ''}${b}</div></a><div class="act">${heart(x)}${ib('p', t('call'), `data-call="${esc(x.id)}"`, 'c')}</div></div></article>`
}
const how = g => ['auto', 'transport', 'home', 'rent'].includes(g) ? 'big' : g === 'job' || g === 'service' ? 'row' : 'grid'
const row = x => `<article class="li rowc"><a href="${esc(href(x))}">${x.photos.length ? `<span class="pic sq">${i(x.cat)}<img src="${esc(x.photos[0])}" alt="" loading="lazy" decoding="async"></span>` : ''}<span><b>${esc(name(x))}</b><span class="p" style="display:block">${cost(x)}</span><span class="sm dim">${esc([x.a.sched && v('sched', x.a.sched), where(x), day(x.date), seen.has(x.id) && t('seen').toLowerCase()].filter(Boolean).join(', '))}</span></span></a>${heart(x)}</article>`
let feed = [], shown = 0, kind = ''
const cards = (a, k) => a.map(k === 'big' ? big : k === 'row' ? row : small).join('')
const chunk = () => { const p = feed.slice(shown, shown + 20); shown += p.length; return cards(p, kind) }
const wrap = (k, id, z) => `<div ${id} class="${k === 'grid' ? 'g2' : k === 'row' ? 'pad' : ''}">${z}</div>`
const list = (a, k) => { feed = a; kind = k; shown = 0; return wrap(k, 'id="feed"', chunk()) + '<div id="end" style="height:1px"></div>' }
const more = new IntersectionObserver(e => { if (e[0].isIntersecting && shown < feed.length) { $('#feed').insertAdjacentHTML('beforeend', chunk()); more.unobserve(e[0].target); more.observe(e[0].target) } }, { rootMargin: '900px' })
const empty = (ic, a, b, btn = '') => `<div class="empty">${art(ic)}<h1>${a}</h1><p class="dim">${b}</p>${btn}</div>`

// Экраны -----------------------------------------------------------------------------------------
const P = {}
const searchBox = (val, ph) => `<button class="se" data-act="search">${i('s')}<span class="${val ? '' : 'dim'}">${esc(val || ph)}</span></button>`
const city = (r = S.region) => `<button class="city" data-act="region">${i('pin')}<span>${r ? v('region', r) : t('country')}</span>${i('d')}</button>`
P[''] = () => {
  const base = keep({ region: S.region }).filter(x => x.photos.length).sort((a, b) => !!b.promo - !!a.promo), pools = {}, mix = []
  for (const x of base) (pools[Object.keys(GROUPS).find(g => GROUPS[g].includes(x.cat))] ??= []).push(x) // лента вперемешку, иначе авто съедят всё
  while (mix.length < base.length) for (const g of ['auto', 'phone', 'home', 'auto', 'things', 'pc', 'transport', 'rent', 'job']) { const x = pools[g]?.shift(); if (x) mix.push(x) }
  return `<div class="hdr"><span class="logo"><img src="icon.svg" alt="">Bozor</span>${city()}<button class="ib" aria-label="${t('place')}" data-go="sell">${i('plus')}</button></div><div class="top flush">${searchBox('', t('ph'))}</div>
  <div class="cat">${[[['', 116], ['auto', 136], ['phone', 112], ['things', 124], ['job', 124]], [['home', 128], ['rent', 100], ['transport', 132], ['service', 108], ['pc', 124]]].map(a => `<div>${a.map(([g, w]) => g ? `<button style="width:${w}px" data-go="list" data-f='{"cat":"${g}"}'>${t('tile_' + g)}${art(g)}</button>` : `<button style="width:${w}px" data-act="cats">${t('all_cats')}${art('all')}</button>`).join('')}</div>`).join('')}</div>
  <button class="ask" data-go="prices"><span><b>${t('ask1')}</b><span>${t('ask2')}</span><u>${t('ask3')}</u></span>${art('price')}</button><h2 class="pad" style="margin-top:18px">${t('fresh')}</h2>${list(mix, 'grid')}`
}
const CHIPS = { auto: ['model', 'price', 'year', 'km', 'paint', 'fuel'], phone: ['model', 'price', 'mem', 'cond'], home: ['kind', 'price', 'rooms'], rent: ['kind', 'price', 'rooms', 'who'], pc: ['price'], transport: ['sub', 'tt', 'price', 'year'], things: ['sub', 'price'], job: ['price'], service: ['svc', 'price'] }
// Лента условий: рубрика, выбранное, остальное. Каждое касание открывает только своё условие
function chips(f) {
  const first = `<button class="chip on" data-act="cats">${f.cat ? gname(f.cat) : t('any_cat')}${i('d')}</button>`; if (!f.cat) { const n = g => keep({ ...f, cat: g }).length; return first + Object.keys(GROUPS).map(g => [g, n(g)]).filter(z => z[1]).map(([g, n]) => `<button class="chip" data-set='{"cat":"${g}"}'>${gname(g)}${f.q ? ` <span class="sm k">${sp(n)}</span>` : ''}</button>`).join('') }
  const ok = fields(f), on = active(f).filter(k => !['q', 'region'].includes(k)).map(k => k === 'brand' ? 'model' : k).filter((k, z, a) => a.indexOf(k) === z), rest = CHIPS[f.cat].filter(k => !on.includes(k) && ok.includes(k) && (k !== 'svc' || S.live.some(x => x.cat === 'service')))
  return first + [...on, ...rest].map(k => { const s = k === 'model' ? said('model', f) || said('brand', f) : said(k, f); return `<button class="chip ${s ? 'on' : ''}" data-quick="${k}">${esc(s || (k === 'model' ? t(f.cat === 'auto' ? 'brand' : 'model') : lname(k, f)))}${i('d')}</button>` }).join('')
}
P.list = f => {
  const a = keep(f).sort(SORT[f.sort || 'new']), k = how(f.cat), n = active(f).filter(z => z !== 'q' && z !== 'region').length, far = f.region && a.length < 6 ? keep(omit(f, ['region'])).filter(x => x.region !== f.region).sort(SORT[f.sort || 'new']) : [], w = watched(f), real = f.cat || f.q
  const others = far.length ? `<h2 class="pad">${t('far')} <span class="dim" style="font-weight:400">${sp(far.length)}</span></h2>${wrap(k, '', cards(far.slice(0, 12), k))}${far.length > 12 ? `<div class="pad"><button class="b soft" data-drop="region" data-how="list">${t('far_all')}</button></div>` : ''}` : ''
  return `<div class="top">${ib('b', t('back'), 'data-act="back"')}${searchBox(f.q || '', f.cat ? t('ph_in', gname(f.cat)) : t('ph'))}<button class="ib" aria-label="${t('filters')}${n ? ': ' + n : ''}" data-act="filters">${i('f')}${n ? `<i class="dot">${n}</i>` : ''}</button></div>
  <div class="row">${chips(f)}</div>
  <div class="lhd"><h1>${esc(headline(f))}</h1>${f.was ? `<p class="sm dim">${t('was', esc(f.was), esc(headline({ ...f, p0: '', p1: '', rooms: '' })))}</p>` : ''}<div class="bar2"><b class="dim">${a.length ? count(a.length, 'found') : t('none')}</b>${real ? `<button class="link0 ${w ? 'dim' : ''}" data-act="watch">${t(w ? 'watch_on' : 'watch')}</button>` : ''}</div></div>
  <div class="bar">${city(f.region || '')}<button data-act="sort">${i('sort')}${t('s_' + (f.sort || 'new'))}</button></div>
  ${a.length ? list(a, k) + others : f.cat === 'service' && !S.live.some(x => x.cat === 'service') ? empty('service', t('nosvc'), t('nosvc_t'), `<button class="b ink" data-go="sell" data-f='{"cat":"service"}'>${t('nosvc_b')}</button>`) : zero(f, others)}`
}
// Ничего не нашлось: говорим, какое условие мешает и сколько станет без него
const zero = (f, others) => { const r = blameRows(f, 'list'); return `<div class="pad zero"><p class="dim">${t(r ? 'none_why' : 'none_t')}</p>${r}<div style="margin-top:14px"><button class="b soft" data-go="list" data-f='${esc(JSON.stringify({ cat: f.cat || '' }))}'>${t('reset_all')}</button></div></div>${others}` }
const dl = o => `<dl>${o.filter(z => z[1] != null && z[1] !== '').map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`
const yn = b => b == null ? t('unk') : b ? t('yes') : t('no')
function marketBox(x) {
  const w = verdict(x), m = x.cat === 'auto' && x.model && x.year ? market(x.model, x.year) : null; if (!m) return ''
  const go = `<span style="margin-top:10px;display:flex;justify-content:space-between;font-weight:500">${t('by_region')}${i('r')}</span>`, attr = `class="box" id="mk" style="margin-top:16px" data-go="prices" data-f='${esc(JSON.stringify({ model: x.model, year: x.year }))}'`
  if (!w) return `<button ${attr}><b>${t('few')}</b><span class="sm" style="display:block">${t('sold_for', money(m.mid))}. ${count(m.n, 'deals')}. ${t('few_long')}</span>${go}</button>`
  const a = Math.min(m.lo, x.price) * .94, b = Math.max(m.hi, x.price) * 1.06, at = z => ((z - a) / (b - a) * 100).toFixed(1)
  return `<button ${attr}><b class="${w.c === 'l' ? 'lo' : ''}">${w.text}</b><span class="sm" style="display:block">${t('sold_for', money(m.mid))}. ${count(m.n, 'deals')}${m.near ? '. ' + t('near') : ''}</span><span class="rng" style="display:block"><i style="left:${at(m.lo)}%;width:${at(m.hi) - at(m.lo)}%"></i><u style="left:${at(x.price)}%"></u></span><span class="ends sm dim"><span>${short(m.lo)}</span><span>${short(m.hi)}</span></span>${go}</button>`
}
function phoneBox(x) {
  const a = x.a, same = S.live.filter(z => z.cat === 'phone' && z.fam === x.fam && z.a.mem === a.mem && z.price).map(z => z.price), near = a.mem && same.length >= 5
  return `<div class="box" style="margin-top:16px"><b class="${a.imei ? 'lo' : a.imei === false ? 'err' : ''}">${t(a.imei ? 'imei_y' : a.imei === false ? 'imei_n' : 'imei_u')}</b><div class="sm">${t(a.imei == null ? 'imei_ut' : 'imei_t')}</div></div>
  <div class="two" style="margin-top:8px">${[['bat', a.bat ? a.bat + '%' : t('unk')], ['box', yn(a.box)], ['swap', yn(a.swap)], ['credit', yn(a.credit)]].map(([k, z]) => `<div class="box"><div class="sm dim">${t(k)}</div><b>${z}</b></div>`).join('')}</div>
  ${near ? `<h2>${t('among')}</h2><div>${t('among_t', esc(name(x)), money(q(same, .25)), money(q(same, .75)))}</div><div class="dim sm" style="margin-top:4px">${t('among_n', same.length)}</div>` : ''}`
}
// Похожие: та же модель или тот же вид жилья, ближе по области, цене и году
const kin = x => { const a = x.a, g = Object.keys(GROUPS).find(k => GROUPS[k].includes(x.cat)); return clean({ cat: g, ...(x.fam && x.cat !== 'truck' ? { model: x.fam } : {}), ...(GROUPS[g]?.length > 1 ? { sub: x.cat } : {}), ...(g === 'home' || g === 'rent' ? { kind: a.kind || 'flat', ...(a.rooms && a.kind !== 'land' ? { rooms: String(Math.min(4, a.rooms)) } : {}) } : {}) }) }
function alike(x) {
  const f = kin(x), far = z => (z.region === x.region ? 0 : .5) + (x.price && z.price ? Math.min(2, Math.abs(Math.log(z.price / x.price)) * 2) : 1) + (x.year && z.year ? Math.abs(z.year - x.year) * .12 : 0) + (z.photos.length ? 0 : .6), a = keep(f).filter(z => z.id !== x.id); if (!a.length) return ''
  return `<h2 class="pad">${t('alike')}</h2>${wrap('grid', '', cards(a.map(z => [far(z), z]).sort((p, r) => p[0] - r[0]).slice(0, 6).map(z => z[1]), 'grid'))}<div class="pad" style="padding-bottom:20px"><button class="b soft" data-go="list" data-f='${esc(JSON.stringify(f))}'>${t('see_all')}: ${sp(a.length + (x.off ? 0 : 1))}</button></div>`
}
const ars = new Map() // пропорции снимков, чтобы рамка сразу была нужной высоты
const frame = r => Math.max(.8, Math.min(1.34, r || 1))
P.ad = (f, id) => {
  const x = S.byId.get(id) || saved(id); if (!x) return `<div class="top">${ib('b', t('back'), 'data-act="back"')}</div>${empty('search', t('gone'), t('gone_t'), `<button class="b soft" data-go="list">${t('to_search')}</button>`)}`
  const a = x.a, home = x.cat === 'home' || x.cat === 'rent', w = verdict(x), words = x.cat === 'job' || x.cat === 'service', act = `${ib('sh', t('share'), `data-share="${esc(id)}"`)}${heart(x)}`
  const spec = [[t('year'), x.year], [t('mileage'), kms(x)], [t('pos'), a.pos], [t('gear'), a.gear && v('gear', a.gear)], [t('paint'), a.paint && v('paint', a.paint)], [t('fuel'), cap(fuel(a))], [t('mem'), x.cat !== 'pc' && a.mem && gb(a.mem)], [t('cpu'), a.cpu], [t('ram'), a.ram && gb(a.ram)], [t('disk'), x.cat === 'pc' && a.mem && gb(a.mem)], [t('gpu'), a.gpu], [t('cond'), a.cond && v('cond', a.cond)], [t('color'), a.color && v('color', a.color)], [t('svc'), a.svc && v('svc', a.svc)], [t('sched'), a.sched && v('sched', a.sched)], [t('kind'), home && v('kind', a.kind || 'flat')], [t('rooms'), home && a.rooms], [t('area'), a.area && `${a.area} ${t('m2')}`], [t('plot'), a.sotix && `${a.sotix} ${t('sotix')}`], [t('floor'), a.floor && (a.floors ? `${a.floor} / ${a.floors}` : a.floor)], [t('broker'), x.cat === 'home' && a.broker && t('yes')], [t('age'), a.age], [t('credit'), x.cat !== 'phone' && a.credit && t('yes')], [t('swap'), x.cat !== 'phone' && a.swap && t('yes')], [t('gen'), a.gen && t('yes')]].filter(z => z[1])
  const price = `<div class="prl"><span class="pr p">${cost(x)}</span>${w ? `<button class="bdg ${w.c}" data-act="tomarket">${w.text}${i('r')}</button>` : ''}</div>`, title = `<h1 class="ttl ${words ? 'w' : ''}">${esc(name(x))}</h1>`
  const terms = x.cat === 'rent' ? `<h2>${t('terms')}</h2>${dl([[t('who'), cap((a.who || []).map(z => v('who', z)).join(', ')) || t('unk')], [t('broker_f'), a.broker ? t('yes') : t('unk')]])}` : ''
  const text = '<div id="txt"></div>', params = spec.length ? `<h2>${t(home ? 'about_home' : 'specs')}</h2>${dl(spec)}` : ''
  return `${x.photos.length ? `<div class="gw"><button class="ib rb bk" aria-label="${t('back')}" data-act="back">${i('b')}</button><div class="rbs">${act}</div><div class="gal full" id="gal" style="--ar:${frame(ars.get(x.photos[0]))}">${x.photos.map((p, k) => pic(x, p, 'all', !k)).join('')}</div><span class="cnt" hidden></span></div>` : `<div class="top">${ib('b', t('back'), 'data-act="back"')}<span style="flex:1"></span>${act}</div><div id="gal" hidden></div>`}
  <div class="pad" style="padding-top:${x.photos.length ? 14 : 0}px;padding-bottom:10px">${words ? title + price : price + title}<div class="dim sm" style="margin-top:4px">${esc([where(x), day(x.date), x.views && sp(x.views) + ' ' + t('views')].filter(Boolean).join(', '))}</div>${off(x)}${a.down ? `<p class="sm" style="margin-top:8px;color:var(--high)">${t('down_t')}</p>` : ''}
  ${x.cat === 'phone' ? phoneBox(x) : ''}${terms}${words ? text + params : params + marketBox(x) + text}${x.cat === 'job' ? '' : `<h2>${t('safe')}</h2><p>${t('safe_t')}</p>`}
  <div style="margin-top:10px"><button class="link dim sm" data-report="${esc(id)}">${t('report')}</button></div></div>${alike(x)}
  <div class="dock">${x.off ? `<button class="b soft" disabled>${t('off')}</button>` : `<button class="b call" data-call="${esc(id)}">${i('p')}${t('call')}</button>`}</div>`
}
// Из текста убираем ссылки и ники каналов: покупатель остаётся здесь
const bare = s => (s || '').split('\n').map(l => l.replace(/(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me|instagram\.com|youtu\.be|youtube\.com|olx\.uz)\/\S*|https?:\/\/\S+|@[A-Za-z]\w{3,}/gi, '')).filter(l => !l || /[\p{L}\d]/u.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim()
async function fillAd(id) {
  const d = await rpc('details', { p_id: id }).catch(() => null), box = $('#txt'); if (!box || parse().page !== 'ad/' + id) return
  if (!d || d.sold) { const b = $('.dock .b'); if (b && navigator.onLine) { b.disabled = true; b.className = 'b soft'; b.textContent = t('gone') } return }
  const tx = bare(d.text); if (tx) box.innerHTML = `<h2>${t('text')}</h2><div class="txt">${esc(tx)}</div>`
  const x = S.byId.get(id), g = $('#gal'); if (x && d.photos?.length > x.photos.length) g.insertAdjacentHTML('beforeend', d.photos.slice(x.photos.length).map(p => pic(x, p, 'all')).join(''))
  if (!d.tel) { const b = $('.dock .b'); if (b) { b.disabled = true; b.className = 'b soft'; b.textContent = t('no_tel') } }
}
P.saved = f => {
  const a = S.saved.map(z => S.byId.get(z.id) || { ...z, off: true }), w = store.get('watch', []), tab = f.s === 'q' ? 'q' : '', fr = w.map(fresh), sum = fr.reduce((x, y) => x + y, 0)
  const rows = w.map((z, k) => `<div class="li wt"><button data-watch="${k}"><span class="n1">${esc(headline(z.f))}</span><span class="sm dim">${esc([z.f.region ? '' : t('country'), under(z.f)].filter(Boolean).join(', '))}</span><span class="sm ${fr[k] ? 'lo' : 'dim'}">${fr[k] ? count(fr[k], 'news') : t('nonew')}, ${t('total', sp(keep(z.f).length))}</span></button>${ib('x', t('unwatch'), `data-watch="${k}" data-del="1"`)}</div>`).join('')
  return `<div class="top"><h1>${t('saved')}</h1></div><div class="pad"><div class="seg">${[['', 'ads', a.length], ['q', 'searches', sum ? '+' + sum : w.length]].map(([s, k, n]) => `<button class="${tab === s ? 'on' : ''}" aria-pressed="${tab === s}" data-go="saved" data-f='${s ? '{"s":"q"}' : '{}'}'>${t(k)}${n ? ` <span class="sm dim">${n}</span>` : ''}</button>`).join('')}</div></div>${tab ? w.length ? `<div class="pad" style="padding-top:8px">${rows}<p class="sm dim" style="margin:14px 0 24px">${t('watch_t')}</p></div>` : empty('search', t('nowatch'), t('nowatch_t'), `<button class="b ink" data-act="search">${t('to_search')}</button>`) : a.length ? list(a, 'grid') : empty('heart', t('nosaved'), t('nosaved_t'), `<button class="b ink" data-go="">${t('to_search')}</button>`)}`
}
P.me = () => {
  const seg = (k, o) => `<div class="seg" role="group">${o.map(([a, b]) => `<button class="${S[k] === a ? 'on' : ''}" aria-pressed="${S[k] === a}" data-pref="${k}" data-v='${JSON.stringify(a)}'>${b}</button>`).join('')}</div>`, ph = store.get('phone', ''), n = S.own.filter(o => stage(o) !== 'done').length
  const li = (to, ic, a, b = '') => `<button class="li" data-go="${to}">${i(ic)}<span style="flex:1">${a}</span><span class="dim sm">${b}</span>${i('r')}</button>`
  return `<div class="top"><h1>${t('me')}</h1></div><div class="pad"><div class="box who"><span class="ava">${i('u')}</span><span><b>${ph ? '+998 ' + tel(ph) : t('guest')}</b><span class="sm dim" style="display:block">${t(ph ? 'guest_tel' : 'guest_t')}</span></span></div>
  <div style="margin-top:10px">${li('mine', 'plus', t('mine'), n || '')}${li('saved', 'h', t('saved'), S.saved.length || '')}${li('tariffs', 'chart', t('tariffs'))}${li('rules', 'ok', t('rules'))}${store.get('mod', '') ? li('mod', 'ok', t('mod')) : ''}</div>
  <h2>${t('settings')}</h2><div class="lab" style="margin-top:0">${t('lang')}</div>${seg('lang', [[0, 'O‘zbekcha'], [1, 'Русский']])}<div class="lab">${t('cur')}</div>${seg('cur', [['uzs', S.lang ? 'Сум' : 'So‘m'], ['usd', S.lang ? 'Доллар' : 'Dollar']])}<p class="sm dim" style="margin-top:7px">${t('rate', sp(Math.round(S.rate)))}</p><div class="lab">${t('theme')}</div>${seg('theme', [['auto', t('th_auto')], ['light', t('th_light')], ['dark', t('th_dark')]])}
  <h2>${t('about')}</h2><p class="dim">${t('about_t', S.lang ? count(S.live.length, 'found') : S.live.length, S.updated ? `${day(S.updated)}, ${new Date(S.updated).toTimeString().slice(0, 5)}` : '')}</p>${store.get('mod', '') ? '' : `<button class="link dim sm" data-go="mod" style="margin-bottom:16px">${t('mod_link')}</button>`}</div>`
}
P.rules = () => `<div class="top">${ib('b', t('back'), 'data-act="back"')}<h1>${t('rules')}</h1></div><div class="pad">${[1, 2, 3, 4].map(k => `<h2 style="margin-top:${k > 1 ? 24 : 4}px">${t('ru' + k)}</h2><p>${t('ru' + k + '_t')}</p>`).join('')}<div style="height:24px"></div></div>`

// Сервер -----------------------------------------------------------------------------------------
const post = async (path, body) => { const r = await fetch(CFG.url + path, { method: 'POST', headers: { apikey: CFG.key, 'content-type': 'application/json' }, body: JSON.stringify(body || {}) }), j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { code: j?.error }); return j }
const rpc = (f, b) => post('/rest/v1/rpc/' + f, b)
async function load() {
  const r = await fetch(CFG.url + '/rest/v1/rpc/catalog', { headers: { apikey: CFG.key } }); if (!r.ok) throw new Error('HTTP ' + r.status); const d = await r.json()
  S.live = d.live.map(x => tag({ ...x, photos: x.photos || [], a: x.a || {} })); ENT = null; S.sales = d.sales; S.rate = +d.rate; S.updated = d.updated; S.byId = new Map(S.live.map(x => [x.id, x])); memo.clear(); S.at = Date.now()
}

// Действия ---------------------------------------------------------------------------------------
let tt; const toast = s => { const e = $('#toast'), top = stack.at(-1); (top || document.body).append(e); e.textContent = s; requestAnimationFrame(() => e.className = 'on'); clearTimeout(tt); tt = setTimeout(() => { e.className = ''; document.body.append(e) }, 2600) }
// Слои. Каждая шторка и каждый полный экран поверх страницы это запись в истории: «Назад» закрывает верхний слой, а не приложение.
const stack = []; let closing = false, after = null
function open(html, cls = '') {
  const d = document.createElement('dialog'); d.id = cls === 'full' ? 'full' : 'sheet'; d.innerHTML = cls === 'full' ? html : `<div class="sh"><i class="grab"></i>${html}</div>`
  d.addEventListener('cancel', e => { e.preventDefault(); shut() }); if (cls !== 'full') drag(d); document.body.append(d); stack.push(d); d.showModal(); if (!d.querySelector('[autofocus],#sf')) { d.tabIndex = -1; d.focus({ preventScroll: true }) }
  history.pushState({ n: depth, layer: stack.length, view: view.open ? 1 : 0 }, ''); bb(); return d
}
function shut(n = 1, cb) {
  if (closing) { if (cb) { const p = after; after = () => { p?.(); cb() } } return }
  n = Math.min(n, stack.length); if (!n) return cb?.(); closing = true; after = cb || null; history.go(-n)
}
const peel = n => { while (stack.length > n) { const d = stack.pop(); if (d.contains($('#toast'))) document.body.append($('#toast')); d.close(); d.remove() } }
addEventListener('popstate', () => {
  const s = history.state || {}, n = s.layer || 0; if (n > stack.length || (s.view && !view.open)) return history.back() // «Вперёд» на закрытый слой: его уже нет
  peel(n); if (!s.view && view.open) view.close(); closing = false; const f = after; after = null; bb(); f?.()
})
// Шторку можно стянуть вниз за верхний край
function drag(d) {
  let y0 = null, dy = 0; const s = d.firstElementChild
  s.addEventListener('touchstart', e => { y0 = d.scrollTop <= 0 && !e.target.closest('input[type=range],textarea') ? e.touches[0].clientY : null; dy = 0 }, { passive: true })
  s.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (d.scrollTop > 0) { y0 = null; dy = 0 } d.style.transform = dy > 8 ? `translateY(${dy - 8}px)` : ''; if (dy > 8 && e.cancelable) e.preventDefault() }, { passive: false })
  const end = () => { if (dy > 110) shut(); else d.style.transform = ''; y0 = null; dy = 0 }; s.addEventListener('touchend', end); s.addEventListener('touchcancel', end)
}
const isRoot = () => ['', 'saved', 'mine', 'prices', 'me'].includes(parse().page)
const bb = () => tg?.BackButton?.[isRoot() && !stack.length && !view.open ? 'hide' : 'show']?.()
const back = () => stack.length || view.open ? (stack.length ? shut() : history.back()) : depth > 0 ? history.back() : go('', {})
const hd = (a, extra = '') => `<div class="hd"><h1>${a}</h1>${extra}${ib('x', t('done'), 'data-act="close"')}</div>`
const link = u => tg?.initData && /^https:\/\/t\.me\//.test(u) ? tg.openTelegramLink(u) : window.open(u, '_blank', 'noopener')
// Что спросить по телефону: то, чего в объявлении нет
function quest(x) {
  const a = x.a || {}, q = { auto: [!a.paint && 'q_paint', !x.km && 'q_km', !a.gen && 'q_docs', 'q_acc'], phone: [a.imei == null && 'q_imei', /iphone/i.test(x.title) && !a.bat && 'q_bat', a.box == null && 'q_box', 'q_fix'], home: [!a.area && !a.sotix && 'q_area', a.kind !== 'land' && !a.floor && a.kind !== 'house' && 'q_floor', 'q_deed'], rent: [!a.who?.length && 'q_who', !a.broker && 'q_fee', 'q_dep', 'q_when'], job: [x.price == null && 'q_pay', !a.sched && 'q_sched', 'q_where'], service: ['q_incl', 'q_term'], truck: [!x.km && 'q_km', 'q_docs'] }[x.cat] || ['q_state', 'q_deliv']
  return q.filter(Boolean).slice(0, 3)
}
async function call(id) {
  let r; try { r = await rpc('contact', { p_id: id }) } catch { return toast(t('net')) }
  if (r.error) return toast(t(r.error)); tg?.HapticFeedback?.impactOccurred('light')
  const x = S.byId.get(id) || saved(id), p = r.phone?.replace(/^(\d{3})(\d\d)(\d{3})(\d\d)(\d\d)$/, '+$1 $2 $3 $4 $5'), hi = x ? t('hello', `${name(x)}${x.price ? ', ' + money(x.price, x.som).replace(/\u00a0/g, ' ') : ''}`) : ''
  open(hd(t(p ? 'seller' : 'reach')) + (p ? `<div class="num p">${p}</div><a class="b call" href="tel:+${esc(r.phone)}">${i('p')}${t('call')}</a><button class="b soft" data-copy="+${esc(r.phone)}">${t('copy')}</button>` : '') + (r.nick ? `<a class="b msg" href="https://t.me/${esc(r.nick)}${hi ? '?text=' + encodeURIComponent(hi) : ''}" data-tg>${i('tgm')}${t('write')}</a>` : '') + (x ? `<div class="box"><b>${t('q_title')}</b><ul class="qs">${quest(x).map(k => `<li>${t(k)}</li>`).join('')}</ul></div>` : '') + (id.startsWith('own/') ? '' : `<p class="sm dim">${t('seller_n')}</p>`))
}
let sending = null // показываем, что именно уйдёт, и только потом открываем выбор чата
function share(text, rel) {
  sending = { text, u: /^http/.test(location.protocol) ? location.origin + location.pathname + rel : '' }
  open(hd(t('share')) + `<p class="dim sm">${t('share_who')}</p><div class="box txt">${esc(text)}${sending.u ? `\n<span class="dim sm">${esc(sending.u)}</span>` : ''}</div><button class="b ink" data-act="sendtg">${i('tgm')}${t('share_tg')}</button><button class="b soft" data-copy="${esc([text, sending.u].filter(Boolean).join('\n'))}">${t('share_copy')}</button>`)
}
const sendtg = () => { const l = sending.u ? `https://t.me/share/url?url=${encodeURIComponent(sending.u)}&text=${encodeURIComponent(sending.text)}` : `https://t.me/share/url?url=${encodeURIComponent(sending.text)}`; shut(); link(l) }

const toggle = (s, z) => { const a = (s || '').split('~').filter(Boolean); return (a.includes(z) ? a.filter(q => q !== z) : [...a, z]).join('~') }
const keepRegion = r => { S.region = r || ''; store.set('region', S.region) }
const setRegion = r => { keepRegion(r); const c = parse(); if (c.page === 'list') go('list', { ...c.f, region: r }, true); else render(true) }
const repaint = (k, z) => { paint(); if (k) [...document.querySelectorAll(`[data-pick="${k}"]`)].find(e => e.dataset.v === z)?.focus({ preventScroll: true }) }

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act],[data-go],[data-set],[data-save],[data-call],[data-share],[data-report],[data-reason],[data-copy],[data-tg],[data-pick],[data-flag],[data-pref],[data-sort],[data-shot],[data-close],[data-pickp],[data-pickf],[data-one],[data-many],[data-promo],[data-order],[data-mod],[data-quick],[data-drop],[data-allopt],[data-yr],[data-fcat],[data-fsort],[data-tree],[data-sug],[data-add],[data-watch],#gal .pic')
  if (e.target.id === 'sheet' && e.target.tagName === 'DIALOG') return shut(); if (!el) return
  const d = el.dataset, c = parse()
  if ('go' in d) { const f = JSON.parse(d.f || '{}'); return go(d.go, d.go === 'list' && f.cat != null && f.region == null && S.region ? { ...f, region: S.region } : f) }
  if (el.matches('#gal .pic')) return openView([...el.parentElement.children].indexOf(el))
  if (d.pickp) { const k = d.pickp; return picker(t(k === 'model' ? (parse().f.cat || 'auto') === 'auto' ? 'brand' : 'model' : k), [...(k === 'kind' ? [] : [['', t('any')]]), ...S.picks[k]], z => go('prices', { ...c.f, [k]: z, ...(k === 'model' ? { year: '', mem: '' } : {}) }, true), false, c.f[k] || '') }
  if (d.pickf) return pickField(d.pickf)
  if (d.one) { const k = d.one, on = D[k] === d.v; if (on && k === 'kind') return; D[k] = on ? '' : d.v; keepDraft(); if (el.classList.contains('tg')) { el.setAttribute('aria-pressed', !on); return el.querySelector('u').classList.toggle('on', !on) } k === 'kind' ? reform() : redraw(k); return sellHint() }
  if (d.many) { D[d.many] = toggle(D[d.many], d.v); keepDraft(); return el.classList.toggle('on') }
  if (d.promo) return promo(d.promo, d.id)
  if (d.order) return order(d.order, d.id)
  if (d.mod) return d.mod === 'ask' ? modAsk(d.id) : modAct(d.id, d.mod, d.note)
  if (d.set) return go('list', clean({ ...c.f, ...JSON.parse(d.set) }), true)
  if (d.save) { const id = d.save, on = !saved(id), x = S.byId.get(id); S.saved = on ? [{ ...x, hay: undefined }, ...S.saved] : S.saved.filter(z => z.id !== id); store.set('saved', S.saved); tg?.HapticFeedback?.selectionChanged(); document.querySelectorAll(`[data-save="${CSS.escape(id)}"]`).forEach(z => { z.classList.toggle('on-h', on); z.setAttribute('aria-pressed', on) }); if (c.page === 'saved') render(true); return }
  if (d.call) return call(d.call)
  if ('tg' in d) { e.preventDefault(); return link(el.href) }
  if (d.copy) return navigator.clipboard.writeText(d.copy).then(() => toast(t('copied')), () => {})
  if (d.share) { const o = S.own.find(z => z.id === d.share), x = S.byId.get(d.share) || saved(d.share) || (o && { title: o.title, cat: 'things', price: o.price, som: o.som }); return share(`${name(x)}, ${money(x.price, x.som)}`, url('ad/' + d.share)) }
  if (d.report) return open(hd(t('r_title')) + `<div>${['sold', 'price', 'fraud', 'mine'].map(k => `<button class="li" data-reason="${k}" data-id="${esc(d.report)}">${t('r_' + k)}${i('r')}</button>`).join('')}</div>`)
  if (d.reason) { shut(); return rpc('report', { p_id: d.id, p_reason: d.reason }).then(() => toast(t(d.reason === 'mine' ? 'r_ok_mine' : 'r_ok')), () => toast(t('net'))) }
  // форма фильтров
  if (d.quick) return quick(d.quick)
  if (d.pick) { const k = d.pick; F = clean({ ...F, [k]: ONE.includes(k) ? (F[k] === d.v ? '' : d.v) : toggle(F[k], d.v) }); return repaint(k, d.v) }
  if (d.flag) { F = clean({ ...F, [d.flag]: F[d.flag] ? '' : '1' }); return repaint() }
  if (d.fcat) { F = clean({ ...F, cat: d.fcat, p0: '', p1: '' }); if (F.kind && !keep({ cat: F.cat, kind: F.kind }).length) F = clean(omit(F, ['kind'])); return repaint() }
  if (d.fsort) { F = clean({ ...F, sort: d.fsort === 'new' ? '' : d.fsort }); return repaint() }
  if (d.allopt) return allOpts(d.allopt)
  if (d.yr) { const y = S.live.filter(x => GROUPS[F.cat].includes(x.cat) && x.year).map(x => x.year), hi = Math.max(...y), lo = Math.min(...y), k = d.yr; return picker(`${t('year')}: ${t(k === 'y0' ? 'from' : 'to')}`, [['', t('any')], ...Array.from({ length: hi - lo + 1 }, (_, n) => [String(hi - n), String(hi - n)])], z => { const o = k === 'y0' ? 'y1' : 'y0'; F = { ...F, [k]: z }; if (z && F[o] && (k === 'y0' ? +z > +F[o] : +z < +F[o])) F[o] = ''; repaint() }, false, String(F[k] || '')) }
  if (d.drop) { const k = d.drop; if (d.how === 'draft') { F = clean(drop(F, k)); return repaint() } if (k === 'region') keepRegion(''); return go('list', clean(drop(c.f, k)), true) }
  if (d.tree) return toCat(JSON.parse(d.tree))
  if (d.sug) return seek(JSON.parse(d.sug))
  if (d.add) { const n = $('#sf input'); n.value = `${n.value.trim()} ${d.add} `; n.focus(); return suggest(n.value) }
  if (d.watch) { const a = store.get('watch', []), w = a[+d.watch]; if (d.del) { a.splice(+d.watch, 1); store.set('watch', a); return render(true) } w.at = new Date().toISOString(); store.set('watch', a); return go('list', w.f) }
  if (d.pref) { S[d.pref] = JSON.parse(d.v); store.set(d.pref, S[d.pref]); if (d.pref === 'cur') D = {}; ENT = null; look(); return render(true) }
  if (d.sort) return go('list', { ...c.f, sort: d.sort === 'new' ? '' : d.sort }, true)
  if (d.shot) { shots.splice(+d.shot, 1); return drawShots() }
  if (d.close) { const o = S.own.find(z => z.id === d.close); return rpc('own_close', { p_id: o.id, p_token: o.token }).then(() => { toast(t('off')); syncOwn() }, () => toast(t('net'))) }
  switch (d.act) {
    case 'back': return back()
    case 'close': return shut()
    case 'search': return searchOpen(c.page === 'list' ? c.f.was || c.f.q || '' : '')
    case 'wipeq': { const n = $('#sf input'); n.value = ''; n.focus(); return suggest('') }
    case 'nohist': store.set('hist', []); return suggest('')
    case 'cats': return cats()
    case 'region': return regions(c.page === 'list' ? c.f : { region: S.region }, setRegion)
    case 'fregion': return regions(F, r => { F = { ...F, region: r }; repaint() })
    case 'filters': return filters()
    case 'freset': F = clean({ cat: F.cat, q: F.q, region: F.region, sort: F.sort }); return repaint()
    case 'qreset': F = clean(omit(F, d.k.split(',').flatMap(keysOf))); return repaint()
    case 'apply': { const f = clean(F); keepRegion(f.region); return go('list', f, c.page === 'list') }
    case 'watch': watch(c.f); return render(true)
    case 'sort': return open(hd(t('sort')) + `<div>${Object.keys(SORT).filter(k => k !== 'deal' || c.f.cat === 'auto').map(k => `<button class="li" data-sort="${k}">${t('s_' + k)}${(c.f.sort || 'new') === k ? i('tick') : ''}</button>`).join('')}</div>`)
    case 'tomarket': return $('#mk')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    case 'shareprice': return sharePrice()
    case 'sendtg': return sendtg()
    case 'unview': return history.back()
    case 'pregion': return picker(t('pick_region'), [['all', t('country')], ...Object.keys(V.region).map(r => [r, v('region', r)])], r => go('prices', { ...c.f, region: r }, true), false, c.f.region ?? (S.region || 'all'))
    case 'nodraft': dropDraft(); return render(true)
    case 'retry': return boot()
  }
})
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'sell') return sell(e.target); if (e.target.id === 'modkey') { store.set('mod', e.target.key.value.trim()); Q = null; return modLoad() } if (e.target.id === 'sf') { const z = e.target.q.value.trim(); e.target.q.blur(); return z ? seek(answer(z)) : shut() } })
document.addEventListener('change', async e => {
  const el = e.target; if (el.type === 'file') { for (const f of [...el.files].slice(0, 6 - shots.length)) try { shots.push(await shrink(f)) } catch { toast(t('f_fail')) } guard(); return drawShots() }
})
// Маска не сбивает курсор: считаем цифры слева от него до и после форматирования
function mask(el, fmt) {
  const left = el.value.slice(0, el.selectionStart).replace(/\D/g, '').length, all = el.value.replace(/\D/g, '').length, z = fmt(el.value) || '', now = z.replace(/\D/g, '').length; if (z === el.value) return
  let need = Math.max(0, now - (all - left)), k = 0; if (all <= now) need = left; el.value = z; while (need > 0 && k < z.length) if (/\d/.test(z[k++])) need--; el.setSelectionRange(k, k)
}
document.addEventListener('input', e => {
  const el = e.target, k = el.dataset.n; if (el.dataset.r) return slide(el)
  if (k) { const z = k[0] === 'p' ? toUsd(el.value) : +el.value.replace(/\D/g, '') || null; F[k] = z == null ? '' : k[0] === 'p' ? Math.round(z * 100) / 100 : z; if (k[0] === 'k') mask(el, y => (y = y.replace(/\D/g, '').slice(0, 7)) && sp(+y)); return tally() }
  if (!el.closest('#sell') || !el.name) return
  const n = el.name; if (n === 'phone') { mask(el, tel); D.phone = el.value.replace(/\D/g, '') } else if (n === 'price' || n === 'km') { mask(el, z => (z = z.replace(/\D/g, '').slice(0, 12)) && sp(+z)); D[n] = el.value.replace(/\D/g, '') } else if (TYPE[n] === 'num') D[n] = el.value = el.value.replace(/\D/g, '').slice(0, 5); else D[n] = el.value
  keepDraft(); el.closest('.bad')?.classList.remove('bad'); if (n === 'price') sellHint()
})

// Отрисовка --------------------------------------------------------------------------------------
function look() {
  const r = document.documentElement, dark = S.theme === 'auto' && tg?.initData ? tg.colorScheme : S.theme; r.lang = S.lang ? 'ru' : 'uz'; dark === 'auto' ? delete r.dataset.theme : r.dataset.theme = dark
  const bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g)?.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join(''); if (tg?.initData && bg) { tg.setHeaderColor?.('#' + bg); tg.setBackgroundColor?.('#' + bg) }
}
function render(same, quiet) {
  const { page, f } = parse(), [p, ...rest] = page.split('/'), id = decodeURIComponent(rest.join('/')); if (!same && prev != null) scrolls[prev] = scrollY
  peel(0); if (view.open) view.close(); more.disconnect(); app.innerHTML = (P[p] || P[''])(f, id); const ad = p === 'ad', solo = ad || (p === 'sell' && f.cat)
  $('#tabs').hidden = !!solo; $('#tabs').style.display = solo ? 'none' : ''; $('#tabs').innerHTML = `<div>${[['', 's', 'search'], ['saved', 'h', 'saved'], ['mine', 'plus', 'ads'], ['prices', 'chart', 'prices'], ['me', 'u', 'me']].map(([h, ic, k]) => { const on = h === p || (!h && p === 'list') || (h === 'mine' && ['own', 'sell'].includes(p)) || (h === 'me' && ['tariffs', 'rules', 'mod'].includes(p)); return `<button data-go="${h}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${ti(ic)}${t(k)}</button>` }).join('')}</div>`
  if ($('#end')) more.observe($('#end')); if (ad) { counter($('#gal')); fillAd(id) } if (p === 'sell' && f.cat) { drawShots(); sellHint() } if (['mine', 'own', 'me'].includes(p) && !quiet) syncOwn(); if (p === 'mod' && !quiet) modLoad()
  const y = same ? scrollY : scrolls[location.hash] || 0; if (ad && S.byId.has(id)) look1(id); if (p === 'sell' && f.cat) guard(); else tg?.disableClosingConfirmation?.(); while (y && $('#feed') && shown < feed.length && document.body.scrollHeight < y + innerHeight) $('#feed').insertAdjacentHTML('beforeend', chunk())
  if (!same) scrollTo(0, y); prev = location.hash; bb()
}
addEventListener('hashchange', () => { if (history.state?.n == null) history.replaceState({ n: ++depth }, ''); else depth = history.state.n; render() })
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
tg?.BackButton?.onClick?.(back); tg?.onEvent?.('themeChanged', look)
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - S.at > 10 * 6e4) load().then(() => !stack.length && ['', 'list'].includes(parse().page) && scrollY < 200 && render(true), () => {}) })
async function boot() {
  look(); app.innerHTML = `<div class="top"><span class="logo"><img src="icon.svg" alt="">Bozor</span></div><div class="pad"><div class="sk" style="height:46px"></div></div><div class="cat" style="padding-top:14px">${`<div>${'<button class="sk" disabled style="width:112px"></button>'.repeat(5)}</div>`.repeat(2)}</div><div class="g2">${'<div class="sk" style="aspect-ratio:.8"></div>'.repeat(4)}</div>`
  try { await load(); S.saved.forEach(tag); const s = history.state || {}, n = (s.layer || 0) + (s.view || 0); depth = s.n || 0; if (n) history.go(-n); else if (s.n == null) history.replaceState({ n: 0 }, ''); render() } catch (e) { console.error(e); app.innerHTML = empty('search', t('net'), '', `<button class="b ink" data-act="retry">${t('retry')}</button>`) }
}
tg?.ready?.(); tg?.expand?.(); tg?.disableVerticalSwipes?.(); addEventListener('DOMContentLoaded', boot) // после остальных файлов
