// Bozor: весь каталог приходит одним куском, фильтры считаются на устройстве. Экран и фильтры живут в адресе (#/...).
const CFG = window.BOZOR || {}, tg = window.Telegram?.WebApp, $ = s => document.querySelector(s), app = $('#app'), sheet = $('#sheet')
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
const short = usd => { if (S.cur === 'usd') return sp(Math.round(usd)) + '\u00a0$'; const m = usd * S.rate / 1e6; return String(m >= 20 ? Math.round(m) : Math.round(m * 10) / 10).replace('.', ',') + '\u00a0' + t('mln') }
const toUsd = x => { const n = parseFloat(String(x).replace(/\s/g, '').replace(',', '.')); return n >= 0 ? (S.cur === 'usd' ? n : n * 1e6 / S.rate) : null }
const fromUsd = u => u == null || u === '' ? '' : S.cur === 'usd' ? String(Math.round(u)) : String(Math.round(u * S.rate / 1e5) / 10).replace('.', ',')
const day = d => { const x = new Date(d), n = new Date(), k = Math.round((new Date(n.toDateString()) - new Date(x.toDateString())) / 864e5); if (k <= 0) return t('today'); if (k === 1) return t('yest'); return S.lang ? `${x.getDate()} ${MONTHS[1][x.getMonth()]}` : `${x.getDate()}-${MONTHS[0][x.getMonth()]}` }

// Рубрики ----------------------------------------------------------------------------------------
const GROUPS = { auto: ['auto'], phone: ['phone'], home: ['home'], rent: ['rent'], job: ['job'], pc: ['pc'], things: ['things', 'pets', 'farm'], transport: ['truck', 'moto'] }
const gname = g => g === 'things' ? t('c_things') : t(g)
const I = { s: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', h: '<path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z"/>', p: '<path d="M5 4h4l2 5-2.5 1.7a12 12 0 0 0 4.8 4.8L15 13l5 2v4a1.5 1.5 0 0 1-1.6 1.5C10.5 20 4 13.5 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>', pin: '<path d="M12 21s7-6.3 7-11.5a7 7 0 0 0-14 0C5 14.7 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/>', f: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', b: '<path d="M20 12H4M10 6l-6 6 6 6"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>', d: '<path d="m7 10 5 5 5-5"/>', r: '<path d="m9 5 7 7-7 7"/>', sh: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.5-4.5M8.2 13.2l7.5 4.5"/>', plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>', chart: '<path d="M5 20v-7M12 20V5M19 20v-10"/>', u: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>', sort: '<path d="M8 5v14l-3-3M16 19V5l3 3"/>', tgm: '<path d="M21 4 3 11.500l6 2 2 6 3.500-4 4.500 3.500z"/>',
  auto: '<path d="M3 16v-3l2-1 2-5h10l2.500 5 1.500 1v3h-2M7 16h10M3 16h1"/><circle cx="6" cy="16.500" r="2"/><circle cx="17.500" cy="16.500" r="2"/><path d="M6 12h13"/>', phone: '<rect x="6.500" y="2.500" width="11" height="19" rx="2.500"/><path d="M10.500 18.500h3"/>', rent: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>', home: '<path d="M4 11 12 4l8 7v9H4zM10 20v-6h4v6"/>', things: '<path d="M5 11V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v6H3zM6 18v2M18 18v2"/>', pc: '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19"/>', job: '<rect x="3.500" y="7.500" width="17" height="12" rx="2"/><path d="M9 7.500V5h6v2.500M3.500 13h17"/>', transport: '<path d="M2.500 6.500h11V17h-11zM13.500 10H18l3.500 3.500V17h-8"/><circle cx="7" cy="17.500" r="2"/><circle cx="17" cy="17.500" r="2"/>' }
Object.assign(I, { truck: I.transport, moto: I.transport, pets: I.things, farm: I.things })
const i = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`
const ib = (n, label, act, cls = '') => `<button class="ib ${cls}" aria-label="${esc(label)}" ${act}>${i(n)}</button>`

// Объявление словами -----------------------------------------------------------------------------
const gb = m => m >= 1024 && m % 1024 === 0 ? m / 1024 + (S.lang ? ' ТБ' : ' TB') : m + ' ' + t('gb')
const rooms = r => S.lang ? `${r}-комн.` : `${r} xonali`
function name(x) {
  const a = x.a || {}
  if (x.cat === 'home' || x.cat === 'rent') {
    if (x.title) return x.title
    const k = v('kind', a.kind || 'flat'), s = a.rooms && a.kind !== 'land' ? `${rooms(a.rooms)} ${k.toLowerCase()}` : k
    return s + (a.sotix ? `, ${a.sotix} ${t('sotix')}` : a.area ? `, ${a.area} ${t('m2')}` : '')
  }
  return calm(x.title) + (x.cat === 'phone' && a.mem ? `, ${gb(a.mem)}` : '') + (x.year ? `, ${x.year}` : '')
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
  return x.hay = norm([x.title, x.model, x.year, both(TX, x.cat), both(V.kind, a.kind), both(V.region, x.region), a.mem, a.cpu, a.gpu, a.pos, r].filter(Boolean).join(' '))
}

// Фильтры ----------------------------------------------------------------------------------------
const FLAGS = { auto: ['low', 'photo', 'credit', 'swap', 'gen'], phone: ['photo', 'imei', 'box', 'swap', 'credit'], home: ['photo', 'credit', 'nobroker'], rent: ['photo', 'nobroker'], pc: ['photo', 'swap'], transport: ['photo', 'credit', 'swap'], things: ['photo'], job: [] }
const fl = { low: 'low_only', photo: 'photo_only', nobroker: 'nobroker', credit: 'credit', swap: 'swap', gen: 'gen', imei: 'imei_y', box: 'box' }
const TEST = {
  q: (x, z) => norm(z).split(/[\s,]+/).filter(Boolean).every(w => hay(x).includes(w)), region: (x, z) => x.region === z, sub: (x, z) => x.cat === z,
  model: (x, z) => z.split('~').includes(x.model), p0: (x, z) => x.price >= +z, p1: (x, z) => x.price != null && x.price <= +z,
  y0: (x, z) => x.year >= +z, y1: (x, z) => x.year && x.year <= +z, k0: (x, z) => x.km >= +z, k1: (x, z) => x.km && x.km <= +z,
  paint: (x, z) => z.split('~').includes(x.a.paint), fuel: (x, z) => z.split('~').some(f => x.a.fuel?.includes(f)), mem: (x, z) => z.split('~').includes(String(x.a.mem)),
  rooms: (x, z) => z.split('~').some(r => r === '4' ? x.a.rooms >= 4 : x.a.rooms === +r), kind: (x, z) => z.split('~').includes(x.a.kind || 'flat'),
  low: x => verdict(x)?.c === 'l', photo: x => x.photos.length > 0, nobroker: x => !x.a.broker, credit: x => x.a.credit === true, swap: x => x.a.swap === true, gen: x => x.a.gen === true, imei: x => x.a.imei === true, box: x => x.a.box === true,
}
const keep = (f, skip) => { const T = Object.entries(f).filter(([k, z]) => TEST[k] && z && k !== skip), g = GROUPS[f.cat]; return S.live.filter(x => (!g || g.includes(x.cat)) && T.every(([k, z]) => TEST[k](x, z))) }
const day10 = x => Math.floor(new Date(x.date) / 864e5)
const SORT = { new: (a, b) => day10(b) - day10(a) || !!b.photos.length - !!a.photos.length || (b.date < a.date ? -1 : 1), // внутри дня сначала с фото
  cheap: (a, b) => (a.price ?? 1e12) - (b.price ?? 1e12), dear: (a, b) => (b.price ?? -1) - (a.price ?? -1), deal: (a, b) => (verdict(a)?.p ?? 999) - (verdict(b)?.p ?? 999) }

// Адрес ------------------------------------------------------------------------------------------
const parse = () => { const [p, s] = location.hash.replace(/^#\/?/, '').split('?'); return { page: /^tgWeb/.test(p) ? '' : p, f: Object.fromEntries(new URLSearchParams(s || '')) } }
const url = (p, f = {}) => { const s = new URLSearchParams(Object.entries(f).filter(([, z]) => z !== '' && z != null)).toString(); return '#/' + p + (s ? '?' + s : '') }
const go = (p, f, replace) => { const h = url(p, f); if (h === location.hash) return; replace ? (history.replaceState(null, '', h), render(true)) : (location.hash = h) }
const scrolls = {}; let prev = null, depth = 0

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
document.addEventListener('load', e => {
  const im = e.target; if (im.tagName !== 'IMG' || !im.dataset.cut) return
  const r = parts(im), box = im.closest('.pic'); if (!r || !box) return
  if (im.dataset.cut === 'all') { for (const b of r.slice(1).reverse()) { const n = document.createElement('div'); n.className = 'pic'; n.append(draw(im, b)); box.after(n) } }
  im.replaceWith(draw(im, r[0])); counter(box.closest('.gal'))
}, true)
document.addEventListener('error', e => { const im = e.target; if (im.tagName !== 'IMG' || !im.dataset.cut) return; const box = im.closest('.pic'), g = box?.closest('.gal'); im.remove(); if (g && g.children.length > 1) box.remove(); counter(g) }, true)
const counter = g => { const c = g?.parentElement.querySelector('.cnt'); if (!c) return; const n = g.children.length; c.hidden = n < 2; c.textContent = `${Math.min(n, Math.round(g.scrollLeft / (g.firstElementChild?.offsetWidth || 1)) + 1)} / ${n}` }
document.addEventListener('scroll', e => { if (e.target.classList?.contains('gal')) counter(e.target) }, true)
const pic = (x, src, how, eager) => `<div class="pic">${i(x.cat)}${src ? `<img src="${esc(src)}" alt="${esc(name(x))}" crossorigin="anonymous" data-cut="${how}" ${eager ? '' : 'loading="lazy"'} decoding="async">` : ''}</div>`

// Карточки ---------------------------------------------------------------------------------------
const heart = x => ib('h', t('saved'), `data-save="${esc(x.id)}" aria-pressed="${!!saved(x.id)}"`, saved(x.id) ? 'on-h' : '')
const saved = id => S.saved.find(z => z.id === id)
const href = x => url('ad/' + x.id)
const off = x => x.off ? `<div class="sm err">${t('off')}</div>` : ''
const small = x => `<article class="it"><a class="go" href="${esc(href(x))}" style="text-decoration:none">${pic(x, x.photos[0], 'one')}<div class="p">${money(x.price, x.som)}</div><div class="t">${esc(name(x))}</div><div class="sm dim">${esc(meta(x))}</div>${off(x)}</a>${heart(x)}</article>`
function big(x) {
  const w = verdict(x), a = x.a, b = [w && `<span class="bdg ${w.c}">${w.text}</span>`, a.paint === 'clean' && `<span class="bdg">${v('paint', 'clean')}</span>`, a.credit && `<span class="bdg">${t('credit')}</span>`, a.gen && `<span class="bdg">${t('gen')}</span>`].filter(Boolean).slice(0, 3).join('')
  return `<article class="big"><a href="${esc(href(x))}" class="gal" style="text-decoration:none" tabindex="-1">${(x.photos.length ? x.photos : ['']).map(p => pic(x, p, 'all')).join('')}</a><div class="in"><a href="${esc(href(x))}" style="text-decoration:none"><div class="p">${money(x.price, x.som)}</div><div>${esc(name(x))}</div><div class="sm dim">${esc([kms(x), fuel(a)].filter(Boolean).join(', '))}${kms(x) || a.fuel ? '. ' : ''}${esc(where(x))}</div>${off(x)}<div class="bs">${b}</div></a><div class="act">${ib('p', t('call'), `data-call="${esc(x.id)}"`, 'c')}${heart(x)}</div></div></article>`
}
const wide = g => g === 'auto' || g === 'transport'
const row = x => `<article class="li" style="padding:12px 0"><a href="${esc(href(x))}" style="text-decoration:none;flex:1"><b>${esc(name(x))}</b><div class="p">${money(x.price, x.som)}</div><div class="sm dim">${esc([where(x), day(x.date)].filter(Boolean).join(', '))}</div></a>${heart(x)}</article>`
let feed = [], shown = 0, kind = ''
const chunk = () => { const p = feed.slice(shown, shown + 20); shown += p.length; return p.map(kind === 'big' ? big : kind === 'row' ? row : small).join('') }
const list = (a, k) => { feed = a; kind = k; shown = 0; return `<div id="feed" class="${k === 'grid' ? 'g2' : k === 'row' ? 'pad' : ''}">${chunk()}</div><div id="end" style="height:1px"></div>` }
const more = new IntersectionObserver(e => { if (e[0].isIntersecting && shown < feed.length) { $('#feed').insertAdjacentHTML('beforeend', chunk()); more.unobserve(e[0].target); more.observe(e[0].target) } }, { rootMargin: '900px' })
const empty = (ic, a, b, btn = '') => `<div class="empty">${i(ic)}<h1>${a}</h1><p class="dim">${b}</p>${btn}</div>`

// Экраны -----------------------------------------------------------------------------------------
const P = {}
const searchBox = (val, ph) => `<form class="se" role="search">${i('s')}<input type="search" name="q" value="${esc(val)}" placeholder="${esc(ph)}" aria-label="${t('search')}" enterkeyhint="search" autocomplete="off"></form>`
const city = () => `<button class="city" data-act="region">${i('pin')}${S.region ? v('region', S.region) : t('country')}${i('d')}</button>`
P[''] = () => {
  const base = keep({ region: S.region }).filter(x => x.photos.length), pools = {}, mix = []
  for (const x of base) (pools[Object.keys(GROUPS).find(g => GROUPS[g].includes(x.cat))] ??= []).push(x) // лента вперемешку, иначе авто съедят всё
  while (mix.length < base.length) for (const g of ['auto', 'phone', 'home', 'auto', 'things', 'pc', 'transport', 'rent', 'job']) { const x = pools[g]?.shift(); if (x) mix.push(x) }
  return `<div class="top"><span class="logo">Bozor</span>${city()}</div><div class="pad" style="padding-bottom:10px">${searchBox('', t('ph'))}</div>
  <div class="cat">${Object.keys(GROUPS).map(g => `<button data-go="list" data-f='{"cat":"${g}"}'>${gname(g)}${i(g)}</button>`).join('')}</div>
  <button class="ask" data-go="prices"><span><b>${t('ask1')}</b><span>${t('ask2')}</span></span>${i('r')}</button><h2 class="pad">${t('fresh')}</h2>${list(mix, 'grid')}`
}
const chipTxt = { price: f => f.p0 || f.p1 ? `${f.p0 ? short(+f.p0) : '0'} – ${f.p1 ? short(+f.p1) : '…'}` : t(f.cat === 'job' ? 'salary' : 'price'), model: f => f.model ? f.model.split('~').join(', ') : t(f.cat === 'phone' ? 'model' : 'brand'), year: f => f.y0 || f.y1 ? `${f.y0 || '…'} – ${f.y1 || '…'}` : t('year'), km: f => f.k1 ? `${t('to')} ${sp(f.k1)} ${t('kmu')}` : t('mileage'), fuel: f => f.fuel ? f.fuel.split('~').map(z => v('fuel', z)).join(', ') : t('fuel'), mem: f => f.mem ? f.mem.split('~').map(m => gb(+m)).join(', ') : t('mem'), rooms: f => f.rooms ? f.rooms.split('~').join(', ') + ' · ' + t('rooms') : t('rooms'), kind: f => f.kind ? f.kind.split('~').map(z => v('kind', z)).join(', ') : t('kind'), sub: f => f.sub ? t(f.sub) : t('kind') }
const CHIPS = { auto: ['model', 'price', 'year', 'km', 'fuel'], phone: ['model', 'price', 'mem'], home: ['price', 'rooms', 'kind'], rent: ['price', 'rooms', 'kind'], pc: ['price'], transport: ['sub', 'price', 'year'], things: ['sub', 'price'], job: ['price'] }
const chipKeys = { price: ['p0', 'p1'], year: ['y0', 'y1'], km: ['k0', 'k1'] }
P.list = f => {
  const a = keep(f).sort(SORT[f.sort || 'new']), on = k => (chipKeys[k] || [k]).some(z => f[z])
  return `<div class="top">${ib('b', t('back'), 'data-act="back"')}${searchBox(f.q || '', f.cat ? gname(f.cat) : t('search'))}${ib('f', t('filters'), 'data-act="filters"')}</div>
  <div class="pad">${city()}</div><div class="row">${f.cat ? CHIPS[f.cat].map(k => `<button class="chip ${on(k) ? 'on' : ''}" data-act="filters" data-focus="${k}">${esc(chipTxt[k](f))}${i('d')}</button>`).join('') : Object.keys(GROUPS).map(g => `<button class="chip" data-set='{"cat":"${g}"}'>${gname(g)}</button>`).join('')}</div>
  <div class="bar"><span><b>${count(a.length, 'found')}</b></span><button data-act="sort">${i('sort')}${t('s_' + (f.sort || 'new'))}</button></div>
  ${a.length ? list(a, wide(f.cat) ? 'big' : f.cat === 'job' ? 'row' : 'grid') : empty('s', t('none'), t('none_t'), `<button class="b soft" data-go="list" data-f='${esc(JSON.stringify({ cat: f.cat || '' }))}'>${t('reset')}</button>`)}`
}
const dl = o => `<dl>${o.filter(z => z[1] != null && z[1] !== '').map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`
const yn = b => b == null ? t('unk') : b ? t('yes') : t('no')
function marketBox(x) {
  const w = verdict(x), m = x.cat === 'auto' && x.model && x.year ? market(x.model, x.year) : null; if (!m) return ''
  const go = `<span style="margin-top:10px;display:flex;justify-content:space-between;font-weight:500">${t('by_region')}${i('r')}</span>`, attr = `class="box" style="margin-top:16px" data-go="prices" data-f='${esc(JSON.stringify({ model: x.model, year: x.year }))}'`
  if (!w) return `<button ${attr}><b>${t('few')}</b><span class="sm" style="display:block">${t('sold_for', money(m.mid))}. ${count(m.n, 'deals')}. ${t('few_long')}</span>${go}</button>`
  const a = Math.min(m.lo, x.price) * .94, b = Math.max(m.hi, x.price) * 1.06, at = z => ((z - a) / (b - a) * 100).toFixed(1)
  return `<button ${attr}><b class="${w.c === 'l' ? 'lo' : ''}">${w.text}</b><span class="sm" style="display:block">${t('sold_for', money(m.mid))}. ${count(m.n, 'deals')}${m.near ? '. ' + t('near') : ''}</span><span class="rng" style="display:block"><i style="left:${at(m.lo)}%;width:${at(m.hi) - at(m.lo)}%"></i><u style="left:${at(x.price)}%"></u></span><span class="ends sm dim"><span>${short(m.lo)}</span><span>${short(m.hi)}</span></span>${go}</button>`
}
function phoneBox(x) {
  const a = x.a, same = S.live.filter(z => z.cat === 'phone' && z.title === x.title && z.a.mem === a.mem && z.price).map(z => z.price), near = a.mem && same.length >= 5
  return `<div class="box" style="margin-top:16px"><b class="${a.imei ? 'lo' : a.imei === false ? 'err' : ''}">${t(a.imei ? 'imei_y' : a.imei === false ? 'imei_n' : 'imei_u')}</b><div class="sm">${t(a.imei == null ? 'imei_ut' : 'imei_t')}</div></div>
  <div class="two" style="margin-top:8px">${[['bat', a.bat ? a.bat + '%' : t('unk')], ['box', yn(a.box)], ['swap', yn(a.swap)], ['credit', yn(a.credit)]].map(([k, z]) => `<div class="box"><div class="sm dim">${t(k)}</div><b>${z}</b></div>`).join('')}</div>
  ${near ? `<h2>${t('among')}</h2><div>${t('among_t', esc(name(x)), money(q(same, .25)), money(q(same, .75)))}</div><div class="dim sm" style="margin-top:4px">${t('among_n', same.length)}</div>` : ''}`
}
P.ad = (f, id) => {
  const x = S.byId.get(id) || saved(id); if (!x) return `<div class="top">${ib('b', t('back'), 'data-act="back"')}</div>${empty('x', t('gone'), t('none_t'), `<button class="b soft" data-go="list">${t('to_search')}</button>`)}`
  const a = x.a, home = x.cat === 'home' || x.cat === 'rent', own = id.startsWith('own/')
  const spec = [[t('year'), x.year], [t('mileage'), kms(x)], [t('pos'), a.pos], [t('gear'), a.gear && v('gear', a.gear)], [t('paint'), a.paint && v('paint', a.paint)], [t('fuel'), cap(fuel(a))], [t('mem'), x.cat !== 'pc' && a.mem && gb(a.mem)], [t('cpu'), a.cpu], [t('ram'), a.ram && gb(a.ram)], [t('disk'), x.cat === 'pc' && a.mem && gb(a.mem)], [t('gpu'), a.gpu], [t('cond'), a.cond && v('cond', a.cond)], [t('color'), a.color && v('color', a.color)], [t('kind'), home && v('kind', a.kind || 'flat')], [t('rooms'), home && a.rooms], [t('area'), a.area && `${a.area} ${t('m2')}`], [t('area'), a.sotix && `${a.sotix} ${t('sotix')}`], [t('floor'), a.floor && (a.floors ? `${a.floor} / ${a.floors}` : a.floor)], [t('who'), (a.who || []).map(w => v('who', w)).join(', ')], [t('broker'), a.broker && t('yes')], [t('age'), a.age], [t('credit'), x.cat !== 'phone' && a.credit && t('yes')], [t('swap'), x.cat !== 'phone' && a.swap && t('yes')], [t('gen'), a.gen && t('yes')]].filter(z => z[1])
  return `<div class="gw"><button class="ib bk" aria-label="${t('back')}" data-act="back">${i('b')}</button><div class="gal full" id="gal">${x.photos.length ? x.photos.map((p, k) => pic(x, p, 'all', !k)).join('') : x.cat === 'job' ? '<div style="height:64px"></div>' : pic(x, '')}</div><span class="cnt" hidden></span></div>
  <div class="pad" style="padding-top:12px;padding-bottom:26px"><div style="display:flex"><span class="pr p">${money(x.price, x.som)}</span>${ib('sh', t('share'), `data-share="${esc(id)}"`)}${heart(x)}</div>
  <h1 style="font-weight:500;margin-top:4px">${esc(name(x))}</h1><div class="dim sm" style="margin-top:3px">${esc([where(x), day(x.date), x.views && sp(x.views) + ' ' + t('views')].filter(Boolean).join(', '))}</div>${off(x)}
  ${marketBox(x)}${x.cat === 'phone' ? phoneBox(x) : ''}${spec.length ? `<h2>${t('specs')}</h2>${dl(spec)}` : ''}
  <div id="txt"></div>${x.cat === 'job' ? '' : `<h2>${t('safe')}</h2><p>${t('safe_t')}</p>`}
  <div style="margin-top:16px;display:grid;justify-items:start">${own ? '' : `<a class="link dim sm" href="https://t.me/${esc(id)}" data-tg>${t('source')}</a>`}<button class="link dim sm" data-report="${esc(id)}">${t('report')}</button></div></div>
  <div class="dock">${x.off ? `<button class="b soft" disabled>${t('off')}</button>` : `<button class="b call" data-call="${esc(id)}">${i('p')}${t('call')}</button>`}</div>`
}
async function fillAd(id) {
  const d = await rpc('details', { p_id: id }).catch(() => null), box = $('#txt'); if (!box || parse().page !== 'ad/' + id) return
  if (!d || d.sold) { const b = $('.dock .b'); if (b && navigator.onLine) { b.disabled = true; b.className = 'b soft'; b.textContent = t('gone') } return }
  if (d.text) box.innerHTML = `<h2>${t('text')}</h2><div class="txt">${esc(d.text)}</div>`
  const x = S.byId.get(id), g = $('#gal'); if (x && d.photos.length > x.photos.length) g.insertAdjacentHTML('beforeend', d.photos.slice(x.photos.length).map(p => pic(x, p, 'all')).join(''))
  if (!d.tel) { const b = $('.dock .b'); if (b) b.outerHTML = `<a class="b ink" href="https://t.me/${esc(id)}" data-tg>${i('tgm')}${t('open_src')}</a>` }
}
const models = () => { const c = {}; for (const s of S.sales) c[s.model] = (c[s.model] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]) }
P.prices = f => {
  const M = models(), top = `<div class="top"><h1>${t('p_title')}</h1>${ib('sh', t('share'), 'data-act="shareprice"')}</div>`; if (!M.length) return top + empty('chart', t('few'), t('p_how'))
  const model = M.some(m => m[0] === f.model) ? f.model : M[0][0], ys = {}; for (const s of S.sales) if (s.model === model && s.year) ys[s.year] = (ys[s.year] || 0) + 1
  const best = +Object.entries(ys).sort((a, b) => b[1] - a[1])[0]?.[0] || 0, year = f.year === 'all' ? 0 : +f.year || best, m = market(model, year)
  if (year && !ys[year]) ys[year] = 0
  const sel = `<div class="two"><select class="fld" data-pr="model" aria-label="${t('model')}">${M.map(([n]) => `<option ${n === model ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><select class="fld" data-pr="year" aria-label="${t('year')}"><option value="all">${t('all_years')}</option>${Object.keys(ys).sort((a, b) => b - a).map(y => `<option ${+y === year ? 'selected' : ''}>${y}</option>`).join('')}</select></div>`
  if (!m) return `${top}<div class="pad">${sel}<p style="margin-top:18px">${t('p_none')}</p></div>`
  const R = {}; for (const s of m.deals) if (s.region) (R[s.region] ??= []).push(s.got)
  const rg = Object.entries(R).map(([r, a]) => [r, q(a, .5), a.length]).sort((a, b) => b[2] - a[2]), mx = Math.max(...rg.map(r => r[1]))
  const since = day(m.deals.reduce((a, s) => s.date < a ? s.date : a, m.deals[0].date)), live = keep({ cat: 'auto', model, ...(year ? { y0: year, y1: year } : {}) }).length
  return `${top}<div class="pad">${sel}<div style="margin-top:18px" class="dim">${t('p_usual')}</div><div class="pr p" style="font-size:32px;line-height:38px">${money(m.mid)}</div>
  <div class="sm dim">${count(m.n, 'deals')} ${t('p_since', since)}. ${m.near ? t('near') + '. ' : ''}${m.cut ? t('p_haggle', String(Math.round(m.cut * 1000) / 10).replace('.', ',')) : ''}</div>${m.n < 5 ? `<p class="sm" style="margin-top:6px;color:var(--high)">${t('few_long')}</p>` : ''}
  ${live ? `<button class="b soft" style="margin-top:14px" data-go="list" data-f='${esc(JSON.stringify({ cat: 'auto', model, ...(year ? { y0: year, y1: year } : {}) }))}'>${t('p_live')}: ${live}</button>` : ''}
  <h2>${t('by_region')}</h2><div class="rg">${rg.map(([r, p, n]) => `<div class="${n < 5 ? 'few' : ''}"><span>${v('region', r)} <span class="dim sm">${count(n, 'deals')}</span></span><b class="p">${money(p)}</b><i style="width:${(p / mx * 100).toFixed(1)}%"></i></div>`).join('')}</div>${rg.some(z => z[2] < 5) ? `<p class="sm dim" style="margin-top:10px">${t('few_grey')}</p>` : ''}
  <h2>${t('p_last')}</h2>${m.deals.slice(0, 12).map(s => `<div class="deal"><b class="p">${money(s.got)}</b>${s.price > s.got ? `<s class="p sm">${money(s.price)}</s>` : '<span></span>'}<span class="sm dim">${esc([!year || m.near ? s.year : '', kms(s), where(s)].filter(Boolean).join(', '))}</span><span class="sm dim" style="text-align:right">${day(s.date)}</span></div>`).join('')}
  <p class="sm dim" style="margin:14px 0">${t('p_how')}</p><button class="b ink" data-go="sell" data-f='${esc(JSON.stringify({ model, year: year || '' }))}'>${t('p_sell')}</button></div>`
}
P.saved = () => { const a = S.saved.map(z => S.byId.get(z.id) || { ...z, off: true }); return `<div class="top"><h1>${t('saved')}</h1></div>${a.length ? list(a, 'grid') : empty('h', t('nosaved'), t('nosaved_t'), `<button class="b ink" data-go="">${t('to_search')}</button>`)}` }
let shots = []
P.sell = f => {
  shots = []; const cats = Object.values(GROUPS).flat()
  return `<div class="top"><h1>${t('sell')}</h1></div><form id="sell" class="pad" novalidate><label class="lab" style="margin-top:0" for="s-cat">${t('f_cat')}</label><select class="fld" id="s-cat" name="cat">${cats.map(c => `<option value="${c}">${t(c)}</option>`).join('')}</select>
  <div class="lab">${t('f_photo')} <span class="dim sm" style="font-weight:400">${t('f_photo_t')}</span></div><div class="ph" id="shots"></div>
  <label class="lab" for="s-title">${t('f_title')}</label><input class="fld" id="s-title" name="title" maxlength="60" list="mods" value="${esc(f.model || '')}" autocomplete="off"><datalist id="mods">${models().map(m => `<option>${esc(m[0])}</option>`).join('')}</datalist>
  <div class="two" data-only="auto truck moto"><div><label class="lab" for="s-year">${t('year')}</label><input class="fld" id="s-year" name="year" inputmode="numeric" maxlength="4" value="${esc(f.year || '')}"></div><div><label class="lab" for="s-km">${t('km')}</label><input class="fld" id="s-km" name="km" inputmode="numeric"></div></div>
  <div data-only="auto"><label class="lab" for="s-paint">${t('paint')}</label><select class="fld" id="s-paint" name="paint"><option value="">${t('unk')}</option>${Object.keys(V.paint).map(p => `<option value="${p}">${v('paint', p)}</option>`).join('')}</select></div>
  <div class="two" data-only="phone"><div><label class="lab" for="s-mem">${t('mem')}, ${t('gb')}</label><input class="fld" id="s-mem" name="mem" inputmode="numeric"></div><div><label class="lab" for="s-bat">${t('bat')}, %</label><input class="fld" id="s-bat" name="bat" inputmode="numeric"></div></div>
  <div class="two" data-only="home rent"><div><label class="lab" for="s-rooms">${t('rooms')}</label><input class="fld" id="s-rooms" name="rooms" inputmode="numeric"></div><div><label class="lab" for="s-area">${t('area')}, ${t('m2')}</label><input class="fld" id="s-area" name="area" inputmode="numeric"></div></div>
  <label class="lab" for="s-price">${t('f_price')}, ${S.cur === 'usd' ? '$' : t('som')}</label><input class="fld p" id="s-price" name="price" inputmode="numeric" autocomplete="off"><p class="sm dim" id="hint" style="margin-top:7px"></p>
  <label class="lab" for="s-region">${t('f_region')}</label><select class="fld" id="s-region" name="region">${Object.keys(V.region).map(r => `<option value="${r}" ${r === S.region ? 'selected' : ''}>${v('region', r)}</option>`).join('')}</select>
  <label class="lab" for="s-text">${t('f_text')}</label><textarea class="fld" id="s-text" name="text" maxlength="700" placeholder="${t('f_text_p')}"></textarea>
  <label class="lab" for="s-tel">${t('f_tel')}</label><input class="fld" id="s-tel" name="phone" type="tel" autocomplete="tel" value="+998 "><p class="sm dim" style="margin:12px 0">${t('f_agree')}</p><p class="err" id="serr" role="alert"></p><button class="b ink" style="margin:10px 0 24px">${t('f_send')}</button></form>`
}
P.me = () => {
  const seg = (k, o) => `<div class="seg" role="group">${o.map(([a, b]) => `<button class="${S[k] === a ? 'on' : ''}" aria-pressed="${S[k] === a}" data-pref="${k}" data-v='${JSON.stringify(a)}'>${b}</button>`).join('')}</div>`
  return `<div class="top"><h1>${t('me')}</h1></div><div class="pad"><h2 style="margin-top:4px">${t('mine')}</h2><div id="mine">${S.own.length ? S.own.map(o => `<div class="li" style="padding:10px 0" data-own="${esc(o.id)}"><span><b>${esc(o.title)}</b><span class="sm dim" style="display:block">…</span></span></div>`).join('') : `<p class="dim">${t('nomine')}</p>`}</div><button class="b soft" style="margin-top:12px" data-go="sell">${i('plus')}${t('sell')}</button>
  <div class="lab">${t('lang')}</div>${seg('lang', [[0, 'O‘zbekcha'], [1, 'Русский']])}<div class="lab">${t('cur')}</div>${seg('cur', [['uzs', S.lang ? 'Сум' : 'So‘m'], ['usd', S.lang ? 'Доллар' : 'Dollar']])}<p class="sm dim" style="margin-top:7px">${t('rate', sp(Math.round(S.rate)))}</p><div class="lab">${t('theme')}</div>${seg('theme', [['auto', t('th_auto')], ['light', t('th_light')], ['dark', t('th_dark')]])}
  <h2>${t('about')}</h2><p class="dim" style="padding-bottom:20px">${t('about_t', S.lang ? count(S.live.length, 'found') : S.live.length, S.updated ? `${day(S.updated)}, ${new Date(S.updated).toTimeString().slice(0, 5)}` : '')}</p></div>`
}
async function fillMine() {
  for (const o of S.own) { const r = await rpc('own_state', { p_id: o.id, p_token: o.token }).catch(() => 0), el = [...document.querySelectorAll('[data-own]')].find(e => e.dataset.own === o.id); if (r === 0 || !el) continue
    el.querySelector('.sm').textContent = !r || r.sold ? t('off') : t('st_' + r.status) + (r.reveals ? `. ${r.reveals} ${t('opened')}` : ''); if (r && !r.sold && !el.querySelector('button')) el.insertAdjacentHTML('beforeend', `<button class="chip" data-close="${esc(o.id)}">${t('close')}</button>`) }
}

// Сервер -----------------------------------------------------------------------------------------
const post = async (path, body) => { const r = await fetch(CFG.url + path, { method: 'POST', headers: { apikey: CFG.key, 'content-type': 'application/json' }, body: JSON.stringify(body || {}) }), j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { code: j?.error }); return j }
const rpc = (f, b) => post('/rest/v1/rpc/' + f, b)
async function load() {
  const r = await fetch(CFG.url + '/rest/v1/rpc/catalog', { headers: { apikey: CFG.key } }); if (!r.ok) throw new Error('HTTP ' + r.status); const d = await r.json()
  S.live = d.live.map(x => ({ ...x, photos: x.photos || [], a: x.a || {} })); S.sales = d.sales; S.rate = +d.rate; S.updated = d.updated; S.byId = new Map(S.live.map(x => [x.id, x])); memo.clear(); S.at = Date.now()
}

// Действия ---------------------------------------------------------------------------------------
let tt; const toast = s => { const e = $('#toast'); e.textContent = s; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => e.className = '', 2600) }
const open = html => { sheet.innerHTML = `<div class="sh">${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0 }
const hd = (a, extra = '') => `<div class="hd"><h1>${a}</h1>${extra}${ib('x', t('done'), 'data-act="close"')}</div>`
const link = u => tg?.initData && /^https:\/\/t\.me\//.test(u) ? tg.openTelegramLink(u) : window.open(u, '_blank', 'noopener')
async function call(id) {
  let r; try { r = await rpc('contact', { p_id: id }) } catch { return toast(t('net')) }
  if (r.error) return toast(t(r.error)); tg?.HapticFeedback?.impactOccurred('light')
  const p = r.phone?.replace(/^(\d{3})(\d\d)(\d{3})(\d\d)(\d\d)$/, '+$1 $2 $3 $4 $5')
  open(hd(t('seller')) + (p ? `<div class="num p">${p}</div><a class="b call" href="tel:+${esc(r.phone)}">${i('p')}${t('call')}</a><button class="b soft" data-copy="+${esc(r.phone)}">${t('copy')}</button>` : '') + (r.nick ? `<a class="b ${p ? 'soft' : 'ink'}" href="https://t.me/${esc(r.nick)}" data-tg>${i('tgm')}${t('write')}</a>` : '') + (id.startsWith('own/') ? '' : `<p class="sm dim">${t('seller_n')}</p>`))
}
const share = (text, u) => { const l = `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(text)}`; tg?.initData ? tg.openTelegramLink(l) : navigator.share ? navigator.share({ text, url: u }).catch(() => {}) : link(l) }

// Фильтры: шторка с гистограммой и точным числом на кнопке
let F = null
function filters(focus) {
  const f = F, g = f.cat, c = CHIPS[g] || ['price'], has = k => c.includes(k), pick = (k, o) => `<div class="wrp" id="f-${k}">${o.map(([z, n]) => `<button class="chip ${(f[k] || '').split('~').includes(String(z)) ? 'on' : ''}" data-pick="${k}" data-v="${esc(z)}">${esc(n)}</button>`).join('')}</div>`
  const two = (a, b, val) => `<div class="two"><input class="fld" inputmode="decimal" data-n="${a}" value="${esc(val(f[a]))}" placeholder="${t('from')}" aria-label="${t('from')}"><input class="fld" inputmode="decimal" data-n="${b}" value="${esc(val(f[b]))}" placeholder="${t('to')}" aria-label="${t('to')}"></div>`
  const freq = k => { const o = {}; for (const x of keep({ cat: g, region: f.region })) { const z = k === 'model' ? x.model : x.a[k]; if (z) o[z] = (o[z] || 0) + 1 } return Object.entries(o).sort((a, b) => b[1] - a[1]) }
  const mods = has('model') ? freq('model') : [], sel = (f.model || '').split('~').filter(Boolean), showM = f._all ? mods : mods.filter((m, k) => k < 7 || sel.includes(m[0]))
  open(`${hd(t('filters'), `<button class="link dim" data-act="freset">${t('reset')}</button>`)}
  ${g ? '' : pick('cat', Object.keys(GROUPS).map(k => [k, gname(k)]))}${has('sub') ? pick('sub', GROUPS[g].map(k => [k, t(k)])) : ''}
  ${has('model') ? `<b id="f-model">${t(g === 'phone' ? 'model' : 'brand')}</b><div class="wrp">${showM.map(([m, n]) => `<button class="chip ${sel.includes(m) ? 'on' : ''}" data-pick="model" data-v="${esc(m)}">${esc(m)} <span class="sm" style="opacity:.7">${n}</span></button>`).join('')}${f._all || mods.length < 8 ? '' : `<button class="chip" data-act="allmodels">${t('all_models')}${i('d')}</button>`}</div>` : ''}
  <b id="f-price">${g === 'job' ? t('salary') : t('price')}, ${S.cur === 'usd' ? '$' : t('mln')}</b><div id="hist"></div>${two('p0', 'p1', fromUsd)}
  ${has('year') ? `<b id="f-year">${t('year')}</b>${two('y0', 'y1', z => z || '')}` : ''}${has('km') ? `<b id="f-km">${t('km')}</b>${two('k0', 'k1', z => z || '')}` : ''}
  ${has('rooms') ? `<b>${t('rooms')}</b>${pick('rooms', [[1, '1'], [2, '2'], [3, '3'], [4, '4+']])}` : ''}${has('kind') ? `<b>${t('kind')}</b>${pick('kind', Object.keys(V.kind).map(k => [k, v('kind', k)]))}` : ''}
  ${has('mem') ? `<b>${t('mem')}</b>${pick('mem', freq('mem').map(z => +z[0]).sort((a, b) => a - b).map(m => [m, gb(m)]))}` : ''}
  ${g === 'auto' ? `<b>${t('paint')}</b>${pick('paint', Object.keys(V.paint).map(k => [k, v('paint', k)]))}` : ''}${has('fuel') ? `<b>${t('fuel')}</b>${pick('fuel', ['petrol', 'methane', 'propane', 'diesel', 'electric'].map(k => [k, v('fuel', k)]))}` : ''}
  ${FLAGS[g]?.length ? `<b>${t('extra')}</b><div class="wrp">${FLAGS[g].map(k => `<button class="chip ${f[k] ? 'on' : ''}" data-flag="${k}">${t(fl[k])}</button>`).join('')}</div>` : ''}
  <div style="position:sticky;bottom:0;background:var(--bg);padding:8px 0;margin-bottom:-18px"><button class="b ink" data-act="apply" id="apply"></button></div>`)
  tally(); if (focus) $('#f-' + focus)?.scrollIntoView({ block: 'start' })
}
function tally() {
  const n = keep(F).length, b = $('#apply'); b.textContent = `${t('show')}: ${count(n, 'found')}`
  const p = keep(F, 'p0').filter(x => x.price).length ? keep({ ...F, p0: '', p1: '' }).map(x => x.price).filter(Boolean) : [], box = $('#hist'); if (p.length < 8) { box.innerHTML = ''; return }
  const top = q(p, .95), w = top / 24, h = Array(24).fill(0); for (const z of p) h[Math.min(23, Math.floor(z / w))]++
  const mx = Math.max(...h), lo = +F.p0 || 0, hi = F.p1 ? +F.p1 : 1e12
  box.innerHTML = `<div class="hist" aria-hidden="true">${h.map((z, k) => `<i class="${(k + 1) * w <= lo || k * w >= hi ? 'off' : ''}" style="height:${z / mx * 100}%"></i>`).join('')}</div><div class="ends sm dim" style="margin-top:5px"><span>0</span><span>${short(top)} ${t('more')}</span></div>`
}
const toggle = (s, z) => { const a = (s || '').split('~').filter(Boolean); return (a.includes(z) ? a.filter(q => q !== z) : [...a, z]).join('~') }
const setRegion = r => { S.region = r; store.set('region', r); sheet.close(); const c = parse(); if (c.page === 'list') go('list', { ...c.f, region: r }, true); else render() }

async function shrink(file) { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1280 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8) }
const drawShots = () => { $('#shots').innerHTML = shots.map((s, k) => `<button type="button" data-shot="${k}" aria-label="${t('f_photo')} ${k + 1}"><img src="${s}" alt=""></button>`).join('') + (shots.length < 6 ? `<label>${i('plus')}<input type="file" accept="image/*" multiple aria-label="${t('f_photo')}"></label>` : '') }
function sellSync() {
  const f = $('#sell'), c = f.cat.value; f.querySelectorAll('[data-only]').forEach(e => { e.hidden = !e.dataset.only.split(' ').includes(c); e.style.display = e.hidden ? 'none' : '' })
  const M = models().find(m => norm(m[0]) === norm(f.title.value.trim())), m = c === 'auto' && M && f.year.value.length === 4 ? market(M[0], +f.year.value) : null
  $('#hint').textContent = m && m.n >= 3 ? t('f_hint', money(q(m.deals.map(d => d.got), .25)), money(q(m.deals.map(d => d.got), .75)), m.n) : ''; return M?.[0]
}
async function sell(f) {
  const d = Object.fromEntries(new FormData(f)), num = s => +String(s || '').replace(/\D/g, '') || null, price = num(d.price), tel = d.phone.replace(/\D/g, ''), miss = [], e = $('#serr'), b = f.querySelector('.b.ink')
  if (!d.title.trim()) miss.push(t('f_title')); if (!price) miss.push(t('f_price')); if (tel.length !== 12 || !tel.startsWith('998')) miss.push(t('f_tel')); if (miss.length) { e.textContent = `${t('f_need')} ${miss.join(', ')}`; return e.scrollIntoView({ block: 'center' }) }
  const attrs = {}; if (d.cat === 'auto' && d.paint) attrs.paint = d.paint; for (const [k, c] of [['mem', 'phone'], ['bat', 'phone'], ['rooms', 'home rent'], ['area', 'home rent']]) if (c.split(' ').includes(d.cat) && num(d[k])) attrs[k] = num(d[k])
  const car = ['auto', 'truck', 'moto'].includes(d.cat); b.disabled = true; b.textContent = t('f_sending'); e.textContent = ''
  try {
    const r = await post('/functions/v1/sell', { cat: d.cat, title: d.title.trim(), model: sellSync(), year: car ? num(d.year) : null, km: car ? num(d.km) : null, price: S.cur === 'usd' ? price : Math.round(price / S.rate * 100) / 100, som: S.cur === 'usd' ? null : price, region: d.region, text: d.text, phone: tel, attrs, photos: shots })
    S.own.unshift({ ...r, title: d.title.trim() }); store.set('own', S.own); go('me'); toast(t('f_ok'))
  } catch (x) { b.disabled = false; b.textContent = t('f_send'); e.textContent = t(x.code === 'limit' ? 'f_limit' : 'f_fail') }
}

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act],[data-go],[data-set],[data-save],[data-call],[data-share],[data-report],[data-reason],[data-copy],[data-tg],[data-pick],[data-flag],[data-pref],[data-region],[data-sort],[data-shot],[data-close]')
  if (e.target === sheet) return sheet.close(); if (!el) return
  const d = el.dataset, c = parse()
  if ('go' in d) return go(d.go, JSON.parse(d.f || '{}').cat != null && S.region ? { ...JSON.parse(d.f), region: S.region } : JSON.parse(d.f || '{}'))
  if (d.set) return go('list', { ...c.f, ...JSON.parse(d.set) }, true)
  if (d.save) { const id = d.save, on = !saved(id), x = S.byId.get(id); S.saved = on ? [{ ...x, hay: undefined }, ...S.saved] : S.saved.filter(z => z.id !== id); store.set('saved', S.saved); tg?.HapticFeedback?.selectionChanged(); el.classList.toggle('on-h', on); el.setAttribute('aria-pressed', on); if (c.page === 'saved') render(true); return }
  if (d.call) return call(d.call)
  if ('tg' in d) { e.preventDefault(); return link(el.href) }
  if (d.copy) return navigator.clipboard.writeText(d.copy).then(() => toast(t('copied')), () => {})
  if (d.share) { const x = S.byId.get(d.share) || saved(d.share); return share(`${name(x)}, ${money(x.price, x.som)}`, location.origin + location.pathname + url('ad/' + d.share)) }
  if (d.report) return open(hd(t('r_title')) + ['sold', 'price', 'fraud', 'mine'].map(k => `<button class="li" data-reason="${k}" data-id="${esc(d.report)}">${t('r_' + k)}${i('r')}</button>`).join(''))
  if (d.reason) { sheet.close(); return rpc('report', { p_id: d.id, p_reason: d.reason }).then(() => toast(t(d.reason === 'mine' ? 'r_ok_mine' : 'r_ok')), () => toast(t('net'))) }
  if (d.pick) { F[d.pick] = d.pick === 'cat' ? d.v : toggle(F[d.pick], d.v); const y = sheet.scrollTop; if (d.pick === 'cat') filters(); else { el.classList.toggle('on'); tally() } sheet.scrollTop = y; return }
  if (d.flag) { F[d.flag] = F[d.flag] ? '' : 1; el.classList.toggle('on'); return tally() }
  if (d.pref) { S[d.pref] = JSON.parse(d.v); store.set(d.pref, S[d.pref]); look(); return render(true) }
  if ('region' in d) return setRegion(d.region)
  if (d.sort) { sheet.close(); return go('list', { ...c.f, sort: d.sort === 'new' ? '' : d.sort }, true) }
  if (d.shot) { shots.splice(+d.shot, 1); return drawShots() }
  if (d.close) { const o = S.own.find(z => z.id === d.close); return rpc('own_close', { p_id: o.id, p_token: o.token }).then(() => { el.remove(); fillMine() }, () => toast(t('net'))) }
  switch (d.act) {
    case 'back': return depth > 0 ? history.back() : go('', {})
    case 'close': return sheet.close()
    case 'region': { const n = {}; for (const x of S.live) if (x.region) n[x.region] = (n[x.region] || 0) + 1; return open(hd(t('pick_region')) + `<div><button class="li" data-region="">${t('country')}<span class="dim">${sp(S.live.length)}</span></button>${Object.keys(V.region).map(r => `<button class="li" data-region="${r}">${v('region', r)}<span class="dim">${sp(n[r] || 0)}</span></button>`).join('')}</div>`) }
    case 'filters': F = { ...c.f }; return filters(d.focus)
    case 'freset': F = { cat: F.cat, q: F.q, region: F.region, sort: F.sort }; return filters()
    case 'allmodels': F._all = 1; return filters('model')
    case 'apply': { delete F._all; const f = Object.fromEntries(Object.entries(F).filter(z => z[1])); sheet.close(); return go('list', f, true) }
    case 'sort': return open(hd(t('sort')) + `<div>${Object.keys(SORT).filter(k => k !== 'deal' || c.f.cat === 'auto').map(k => `<button class="li" data-sort="${k}">${t('s_' + k)}</button>`).join('')}</div>`)
    case 'shareprice': { const mo = $('[data-pr=model]').value, y = $('[data-pr=year]').value, m = market(mo, +y || 0); return m && share(t('share_t', mo, +y || '', money(m.mid), m.n), location.origin + location.pathname + url('prices', { model: mo, year: y })) }
    case 'retry': return boot()
  }
})
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'sell') return sell(e.target); const z = e.target.q.value.trim(), c = parse(); e.target.q.blur(); go('list', c.page === 'list' ? { ...c.f, q: z } : { q: z, region: S.region }, c.page === 'list') })
document.addEventListener('search', e => { if (!e.target.value && parse().f.q) go('list', { ...parse().f, q: '' }, true) }, true)
document.addEventListener('change', async e => {
  const el = e.target; if (el.dataset.pr) return go('prices', { model: $('[data-pr=model]').value, year: el.dataset.pr === 'model' ? '' : $('[data-pr=year]').value }, true)
  if (el.type === 'file') { for (const f of [...el.files].slice(0, 6 - shots.length)) try { shots.push(await shrink(f)) } catch { toast(t('f_fail')) } return drawShots() }
  if (el.closest('#sell')) sellSync()
})
document.addEventListener('input', e => {
  const el = e.target, k = el.dataset.n
  if (k) { const z = k[0] === 'p' ? toUsd(el.value) : +el.value.replace(/\D/g, '') || null; F[k] = z == null ? '' : k[0] === 'p' ? Math.round(z * 100) / 100 : z; return tally() }
  if (el.name === 'price' || el.name === 'km') { const n = el.value.replace(/\D/g, ''); el.value = n && sp(+n) } if (el.closest('#sell')) sellSync()
})

// Отрисовка --------------------------------------------------------------------------------------
function look() {
  const r = document.documentElement, dark = S.theme === 'auto' && tg?.initData ? tg.colorScheme : S.theme; r.lang = S.lang ? 'ru' : 'uz'; dark === 'auto' ? delete r.dataset.theme : r.dataset.theme = dark
  const bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g)?.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join(''); if (tg?.initData && bg) { tg.setHeaderColor?.('#' + bg); tg.setBackgroundColor?.('#' + bg) }
}
function render(same) {
  const { page, f } = parse(), [p, ...rest] = page.split('/'), id = decodeURIComponent(rest.join('/')); if (!same && prev != null) scrolls[prev] = scrollY
  if (sheet.open) sheet.close(); more.disconnect(); app.innerHTML = (P[p] || P[''])(f, id); const ad = p === 'ad'
  $('#tabs').hidden = ad; $('#tabs').style.display = ad ? 'none' : ''; $('#tabs').innerHTML = `<div>${[['', 's', 'search'], ['saved', 'h', 'saved'], ['sell', 'plus', 'sell'], ['prices', 'chart', 'prices'], ['me', 'u', 'me']].map(([h, ic, k]) => { const on = h === p || (!h && p === 'list'); return `<button data-go="${h}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${i(ic)}${t(k)}</button>` }).join('')}</div>`
  if ($('#end')) more.observe($('#end')); if (ad) { counter($('#gal')); fillAd(id) } if (p === 'sell') { drawShots(); sellSync() } if (p === 'me') fillMine()
  const y = same ? scrollY : scrolls[location.hash] || 0; while (y && $('#feed') && shown < feed.length && document.body.scrollHeight < y + innerHeight) $('#feed').insertAdjacentHTML('beforeend', chunk())
  if (!same) scrollTo(0, y); prev = location.hash; const root = !p || ['saved', 'sell', 'prices', 'me'].includes(p); tg?.BackButton?.[root ? 'hide' : 'show']?.()
}
addEventListener('hashchange', () => { depth++; render() })
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
tg?.BackButton?.onClick?.(() => sheet.open ? sheet.close() : depth > 0 ? history.back() : go('', {})); tg?.onEvent?.('themeChanged', look)
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - S.at > 10 * 6e4) load().then(() => !sheet.open && ['', 'list'].includes(parse().page) && scrollY < 200 && render(true), () => {}) })
async function boot() {
  look(); app.innerHTML = `<div class="top"><span class="logo">Bozor</span></div><div class="pad"><div class="sk" style="height:46px"></div></div><div class="cat" style="padding-top:14px">${'<button class="sk" disabled></button>'.repeat(8)}</div><div class="g2">${'<div class="sk" style="aspect-ratio:.8"></div>'.repeat(4)}</div>`
  try { await load(); render() } catch (e) { console.error(e); app.innerHTML = empty('x', t('net'), '', `<button class="b ink" data-act="retry">${t('retry')}</button>`) }
}
tg?.ready?.(); tg?.expand?.(); boot()
