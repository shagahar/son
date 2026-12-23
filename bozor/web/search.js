// Поиск с подсказками, дерево рубрик и фильтры. Выдача и форма читают одно состояние: черновик F живёт, пока форма открыта.

// Марки и модели ---------------------------------------------------------------------------------
const CAR = [['Chevrolet', /damas|labo|nexia|gentra|cobalt|spark|onix|tracker|matiz|lacetti|malibu|equinox|captiva|tico|orlando|monza|epica|traverse|tahoe|lanos|тра[кс]+ер|ланос|дамас|кобальт|нексия|матиз|спарк/i], ['Lada', /lada|лада|ваз|нива|priora/i], ['BYD', /byd/i], ['Kia', /\bkia\b|киа/i], ['Chery', /cherr?y|черри/i], ['Hyundai', /hyundai|х[уе]нда/i], ['BMW', /bmw/i], ['Mercedes-Benz', /mercedes|sprinter/i], ['Jetour', /jetour/i], ['Changan', /changan/i], ['Leapmotor', /leapmotor/i], ['Volkswagen', /volkswagen|вол[ьк]*сваген/i], ['Li Auto', /li auto/i], ['Haval', /haval/i], ['Toyota', /toyota/i], ['Honda', /honda/i], ['JAC', /\bjac\b/i], ['Dongfeng', /dong ?feng/i], ['Shineray', /shineray/i], ['ГАЗ', /газ \d|волга/i]]
const TRUCK = ['MAN', 'DAF', 'HOWO', 'SITRAK', 'FAW', 'SHACMAN', 'IVECO', 'FORD', 'SCANIA', 'VOLVO', 'MERCEDES', 'RENAULT', 'ISUZU', 'KRONE', 'SCHMITZ', 'WIELTON', 'KOGEL']
const TT = { tractor: /тягач|tyagach/i, trailer: /прицеп|pritsep|krone|schmitz|k[oö]gel|wielton/i, ref: /реф/i }
const PHONE = [['Apple', /iphone/i], ['Samsung', /samsung/i], ['Xiaomi', /redmi|xiaomi|poco/i], ['Honor', /honor/i], ['Huawei', /huawei/i], ['Infinix', /infinix/i], ['Vivo', /vivo/i], ['Tecno', /tecno/i], ['Realme', /realme/i]]
const MANY = /^(Nexia|Tracker|Malibu)( 2| 3)?$/ // модели, у которых в объявлениях различают поколения
// «Samsung Galaxy S 24 Ultra 5j», «Samsung S24 ULTRA» → «Samsung S24 Ultra»
const canon = s => (s || '').replace(/Samsung( Galaxy| Samsung)+/i, 'Samsung').replace(/\bNote? ?(\d)/gi, 'Note $1').replace(/\b([SAM]) (\d)/g, '$1$2').replace(/\b[45] ?[gj]\b/gi, '').replace(/(\d) ?fe\b/gi, '$1 FE').replace(/\bultra\b/gi, 'Ultra').replace(/\b(iddeal|ideal|flagman|emas)\b/gi, '').replace(/\s+\d+\+\d*\s*$/, '').replace(/^((?!iPhone).*\D)\s+(12|18|64|128|256)$/, '$1').replace(/\s+/g, ' ').trim()
function tag(x) { // к объявлению добавляем марку и семейство модели: по ним работают вложенные фильтры
  const s = x.title || ''
  if (x.cat === 'auto') { x.brand = (CAR.find(b => b[1].test(x.model || s)) || CAR.find(b => b[1].test(s)))?.[0]; x.fam = x.model && x.model !== x.brand ? x.model.replace(MANY, '$1') : undefined }
  if (x.cat === 'phone') { x.brand = PHONE.find(b => b[1].test(s))?.[0]; x.fam = canon(s) }
  if (x.cat === 'truck') { x.brand = TRUCK.find(b => new RegExp('(^|[^a-z])' + b, 'i').test(s.replace(/ö/gi, 'o'))); x.tt = Object.keys(TT).filter(k => TT[k].test(s)) }
  return x
}
const has = (z, x) => z.split('~').includes(String(x))
Object.assign(TEST, {
  brand: (x, z) => has(z, x.brand), model: (x, z) => has(z, x.fam) || has(z, x.model), ver: (x, z) => { const a = z.split('~'); return !a.some(m => m.replace(MANY, '$1') === x.fam) || a.includes(x.model) },
  tt: (x, z) => z.split('~').some(k => x.tt?.includes(k)), cond: (x, z) => has(z, x.a.cond), bat: (x, z) => x.a.bat >= +z, who: (x, z) => z.split('~').some(k => x.a.who?.includes(k)),
  m0: (x, z) => x.a.area >= +z, m1: (x, z) => x.a.area && x.a.area <= +z, t0: (x, z) => x.a.sotix >= +z, t1: (x, z) => x.a.sotix && x.a.sotix <= +z, nofirst: x => x.a.floor > 1, nolast: x => x.a.floor && x.a.floors && x.a.floor < x.a.floors,
})

// Какие поля показать: зависит от рубрики и того, что уже выбрано ----------------------------------
const KEYS = { price: ['p0', 'p1'], year: ['y0', 'y1'], km: ['k0', 'k1'], area: ['m0', 'm1'], sotix: ['t0', 't1'], model: ['model', 'ver'], floor: ['nofirst', 'nolast'] }
const keysOf = k => KEYS[k] || [k]
const omit = (f, ks) => Object.fromEntries(Object.entries(f).filter(([k]) => !ks.includes(k)))
const cnt = (f, ks, get) => { const o = {}; for (const x of keep(omit(f, ks))) for (const z of [get(x)].flat()) if (z != null && z !== '') o[z] = (o[z] || 0) + 1; return o }
const byN = o => Object.entries(o).sort((a, b) => b[1] - a[1])
const fixed = (k, o, sel) => Object.keys(V[k] || {}).filter(z => o[z] || has(sel || '', z)).map(z => [z, cap(v(k, z)), o[z] || 0])
const vers = f => { const m = (f.model || '').split('~').filter(z => /^(Nexia|Tracker|Malibu)$/.test(z)); return m.length ? byN(cnt(f, ['ver'], x => m.includes(x.fam) ? x.model : null)).sort((a, b) => a[0] < b[0] ? -1 : 1) : [] }
const years = m => { const y = S.live.filter(x => x.model === m && x.year).map(x => x.year); return y.length ? `${q(y, .03) | 0}–${q(y, .97) | 0}` : '' }
const OPTS = {
  brand: f => byN(cnt(f, ['brand', 'model', 'ver'], x => x.brand)).map(([z, n]) => [z, z === 'Chevrolet' ? 'Chevrolet, Daewoo' : z, n]), model: f => byN(cnt(f, ['model', 'ver'], x => x.fam)).map(([z, n]) => [z, z, n]),
  ver: f => vers(f).map(([z, n]) => [z, /\d$/.test(z) ? z : t('ver0', z), n, years(z)]), mem: f => Object.entries(cnt(f, ['mem'], x => x.a.mem)).map(([z, n]) => [z, gb(+z), n]).sort((a, b) => a[0] - b[0]),
  rooms: f => { const o = cnt(f, ['rooms'], x => x.a.rooms && Math.min(4, x.a.rooms)); return ['1', '2', '3', '4'].map(z => [z, z === '4' ? '4+' : z, o[z] || 0]) },
  kind: f => fixed('kind', cnt(f, ['kind'], x => x.a.kind || 'flat'), f.kind), cond: f => fixed('cond', cnt(f, ['cond'], x => x.a.cond), f.cond), who: f => fixed('who', cnt(f, ['who'], x => x.a.who), f.who), paint: f => fixed('paint', cnt(f, ['paint'], x => x.a.paint), f.paint),
  fuel: f => fixed('fuel', cnt(f, ['fuel'], x => x.a.fuel), f.fuel).filter(z => z[0] !== 'gas'), svc: f => fixed('svc', cnt(f, ['svc'], x => x.a.svc), f.svc), tt: f => fixed('tt', cnt(f, ['tt'], x => x.tt), f.tt),
  sub: f => { const o = cnt(omit(f, ['tt', 'brand']), ['sub'], x => x.cat); return GROUPS[f.cat].map(z => [z, t(z), o[z] || 0]) }, bat: f => ['80', '85', '90', '95'].map(z => [z, `${t('from')} ${z}%`, keep({ ...f, bat: z }).length]),
}
const ONE = ['sub', 'bat'] // выбирается один вариант
const apple = f => /Apple/.test(f.brand || '') || /iPhone/.test(f.model || '')
function fields(f) {
  const k = f.kind || '', only = z => k && k.split('~').every(q => z.includes(q))
  return ({
    auto: () => ['brand', 'model', vers(f).length > 1 && 'ver', 'price', 'low', 'year', 'km', 'paint', 'fuel', 'credit', 'swap', 'gen'], phone: () => ['brand', 'model', 'price', 'mem', apple(f) && 'bat', 'cond', 'imei', 'box', 'swap', 'credit'],
    home: () => ['kind', !only(['land', 'shop']) && 'rooms', 'price', only(['flat']) && 'area', only(['house', 'land']) && 'sotix', only(['flat']) && 'nofirst', only(['flat']) && 'nolast', 'credit', 'photo'], rent: () => ['kind', !only(['shop']) && 'rooms', 'price', 'who', only(['flat']) && 'nofirst', only(['flat']) && 'nolast', 'nobroker', 'photo'],
    transport: () => ['sub', f.sub !== 'moto' && 'tt', f.sub !== 'moto' && 'brand', 'price', 'year', 'km', 'credit', 'swap'], things: () => ['sub', 'price', 'swap'], pc: () => ['price', 'swap'], job: () => ['price', 'photo'], service: () => ['svc', 'price', 'photo'],
  }[f.cat] || (() => ['price']))().filter(Boolean)
}
// После смены рубрики или марки лишние условия уходят: невидимый фильтр не может прятать объявления
function clean(f) {
  f = { ...f }
  if (f.brand && f.model) f.model = f.model.split('~').filter(m => S.live.some(x => x.fam === m && has(f.brand, x.brand) || x.model === m && has(f.brand, x.brand))).join('~')
  if (f.ver) f.ver = f.ver.split('~').filter(m => has(f.model || '', m.replace(MANY, '$1'))).join('~')
  const ok = new Set(['cat', 'q', 'was', 'region', 'sort', 'ver', ...fields(f).flatMap(keysOf)]); if (f.sort === 'deal' && f.cat !== 'auto') f.sort = ''
  return Object.fromEntries(Object.entries(f).filter(([k, z]) => ok.has(k) && z !== '' && z != null))
}
const range = (a, b, u) => a && b ? `${a} – ${b}${u}` : a ? `${t('from')} ${a}${u}` : `${t('to')} ${b}${u}`
const names = (k, z) => z.split('~').map(q => k === 'mem' ? gb(+q) : k === 'sub' ? t(q) : k === 'rooms' ? (q === '4' ? '4+' : q) : cap(v(k, q))).join(', ')
const FLAG = { ...fl, nofirst: 'nofirst', nolast: 'nolast' }
const money1 = u => short(+u).replace(/\u00a0/g, ' ')
// Подпись условия: пустая, если не выбрано
function said(k, f) {
  if (FLAG[k]) return f[k] ? t(FLAG[k]) : ''
  if (k === 'price') return f.p0 || f.p1 ? range(f.p0 && money1(f.p0), f.p1 && money1(f.p1), '') : ''
  if (k === 'year') return f.y0 || f.y1 ? f.y0 === f.y1 ? String(f.y0) : range(f.y0, f.y1, '') : ''
  if (k === 'km') return f.k0 || f.k1 ? range(f.k0 && sp(f.k0), f.k1 && sp(f.k1), ' ' + t('kmu')) : ''
  if (k === 'area') return f.m0 || f.m1 ? range(f.m0, f.m1, ' ' + t('m2')) : ''; if (k === 'sotix') return f.t0 || f.t1 ? range(f.t0, f.t1, ' ' + t('sotix')) : ''
  if (k === 'model') { const a = (f.model || '').split('~').filter(Boolean), w = (f.ver || '').split('~').filter(Boolean); return [...a.filter(m => !w.some(z => z.replace(MANY, '$1') === m)), ...w].join(', ') }
  if (k === 'brand') return (f.brand || '').split('~').join(', '); if (k === 'q') return f.q ? `«${f.q}»` : ''; if (k === 'region') return f.region ? v('region', f.region) : ''
  if (k === 'rooms') return f.rooms ? `${names(k, f.rooms)} ${t('rm')}` : ''; if (k === 'bat') return f.bat ? `${t('bat')} ${t('from')} ${f.bat}%` : ''
  return f[k] ? names(k, f[k]) : ''
}
const lname = (k, f) => k === 'price' ? t(f.cat === 'job' ? 'salary' : f.cat === 'rent' ? 'f_price_rent' : 'price') : k === 'brand' ? t(f.cat === 'phone' ? 'maker' : 'make') : k === 'model' ? t('model') : k === 'km' ? t('mileage') : k === 'bat' ? t('bat') : t({ ver: 'ver', tt: 'tt', sub: 'kind', who: 'whom', area: 'area', sotix: 'plot', ...FLAG }[k] || k)
const active = f => [...(f.q ? ['q'] : []), ...fields(f).filter(k => k !== 'ver' && keysOf(k).some(z => f[z])), ...(f.region ? ['region'] : [])]
// Ноль результатов: какой фильтр снять и сколько станет
const blame = f => active(f).map(k => [k, said(k, f), keep(omit(f, k === 'brand' ? ['brand', 'model', 'ver'] : keysOf(k))).length]).filter(z => z[2]).sort((a, b) => b[2] - a[2]).slice(0, 3)
const drop = (f, k) => omit(f, k === 'brand' ? ['brand', 'model', 'ver'] : [...keysOf(k), ...(k === 'q' ? ['was'] : [])])
const blameRows = (f, how) => blame(f).map(([k, s, n]) => `<button class="li" data-drop="${k}" data-how="${how}"><span>${k === 'region' ? t('country') : t('without', `<b>${esc(s)}</b>`)}</span><span class="dim sm">${count(n, 'found')}</span></button>`).join('')
const headline = f => { const m = f.cat && said('model', f) || f.cat && said('brand', f).replace(/^Apple$/, 'iPhone'), h = /^(home|rent)$/.test(f.cat) ? t(f.cat === 'rent' ? 'let_' + (f.kind && !f.kind.includes('~') ? f.kind : 'all') : 'buy_' + (f.kind && !f.kind.includes('~') ? f.kind : 'all')) : ''; return [f.q ? `«${f.q}»` : m || h || (f.sub ? t(f.sub) : f.cat ? gname(f.cat) : t('all')), f.cat === 'auto' && said('year', f), said('price', f), f.rooms && said('rooms', f)].filter(Boolean).join(', ') }

// Поля формы -------------------------------------------------------------------------------------
let F = null, paint = null // черновик и его перерисовка
const pill = (k, [z, n, c, sub], f) => `<button class="chip ${has(f[k] || '', z) ? 'on' : ''} ${c || has(f[k] || '', z) ? '' : 'nil'}" aria-pressed="${has(f[k] || '', z)}" data-pick="${k}" data-v="${esc(z)}">${esc(n)}${sub ? ` <span class="sm k">${sub}</span>` : ''} <span class="sm k">${sp(c)}</span></button>`
const nums = (a, b, val, u) => `<div class="two">${[[a, 'from'], [b, 'to']].map(([k, w]) => `<label class="fld nf"><span class="dim">${t(w)}</span><input inputmode="decimal" autocomplete="off" data-n="${k}" value="${esc(val(F[k]))}" aria-label="${t(w)}"><span class="dim sm">${u}</span></label>`).join('')}</div>`
const num = z => z ? sp(+z) : ''
function fview(k, f, solo) {
  if (FLAG[k]) { const n = keep({ ...f, [k]: 1 }).length, all = keep(omit(f, [k])).length; return f[k] || (n && n < all) ? `<button class="li ck" role="checkbox" aria-checked="${!!f[k]}" data-flag="${k}"><i></i><span>${t(FLAG[k])}</span><span class="dim sm">${sp(n)}</span></button>` : '' }
  const h = solo ? '' : `<b class="lb" id="f-${k}">${lname(k, f)}${k === 'price' ? `, ${S.cur === 'usd' ? '$' : t('mln')}` : ''}</b>`
  if (k === 'price') return `<section>${h}<div id="hist"></div>${nums('p0', 'p1', fromUsd, S.cur === 'usd' ? '$' : t('mln0'))}</section>`
  if (k === 'year') return `<section>${h}<div class="two">${[['y0', 'from'], ['y1', 'to']].map(([z, w]) => `<button class="fld sel ${f[z] ? '' : 'dim'}" data-yr="${z}">${f[z] ? `${t(w)} ${f[z]}` : t(w)}${i('d')}</button>`).join('')}</div></section>`
  if (k === 'km') return `<section>${h}${nums('k0', 'k1', num, t('kmu'))}</section>`; if (k === 'area') return `<section>${h}${nums('m0', 'm1', num, t('m2'))}</section>`; if (k === 'sotix') return `<section>${h}${nums('t0', 't1', num, t('sotix'))}</section>`
  const o = OPTS[k](f), sel = z => has(f[k] || '', z[0]), max = k === 'model' ? 10 : k === 'brand' ? 7 : 99, show = o.length > max + 2 ? [...o.filter(sel), ...o.filter(z => !sel(z))].slice(0, Math.max(max, o.filter(sel).length)) : o
  if (!o.some(z => z[2]) && !f[k]) return ''
  return `<section>${h}<div class="wrp">${show.map(z => pill(k, z, f)).join('')}${show.length < o.length ? `<button class="chip" data-allopt="${k}">${t(k === 'brand' ? 'all_brands' : 'all_models')}: ${o.length}${i('r')}</button>` : ''}</div></section>`
}
const foot = () => `<div class="ft"><div id="why"></div><button class="b ink" data-act="apply" id="apply"></button></div>`
const deal = f => /^(home|rent)$/.test(f.cat) ? `<div class="seg">${['home', 'rent'].map(c => `<button class="${f.cat === c ? 'on' : ''}" aria-pressed="${f.cat === c}" data-fcat="${c}">${t(c === 'home' ? 'buy' : 'let')}</button>`).join('')}</div>` : ''
const form = f => {
  const a = fields(f), flags = a.filter(k => FLAG[k] && k !== 'low').map(k => fview(k, f)).join('')
  return `<div class="fb"><button class="crumb" data-act="cats"><span class="sm dim">${t('cats')}</span><b>${f.cat ? /^(home|rent)$/.test(f.cat) ? t('estate') : gname(f.cat) : t('any_cat')}</b>${i('d')}</button>${deal(f)}
  <section><b class="lb">${t('pick_region')}</b><button class="fld sel" data-act="fregion">${i('pin')}<span style="flex:1">${f.region ? v('region', f.region) : t('country')}</span>${i('d')}</button></section>
  ${a.filter(k => !FLAG[k] || k === 'low').map(k => fview(k, f)).join('')}${flags ? `<section><b class="lb">${t('extra')}</b>${flags}</section>` : ''}
  <section><b class="lb">${t('sort')}</b><div class="wrp">${Object.keys(SORT).filter(k => k !== 'deal' || f.cat === 'auto').map(k => `<button class="chip ${(f.sort || 'new') === k ? 'on' : ''}" data-fsort="${k}">${t('s_' + k)}</button>`).join('')}</div></section></div>`
}
function filters() {
  F = clean(parse().page === 'list' ? parse().f : {})
  const d = open(`<div class="fh">${ib('x', t('done'), 'data-act="close"')}<h1>${t('filters')}</h1><button class="link0" data-act="freset">${t('reset')}</button></div><div class="fs"></div>${foot()}`, 'full')
  paint = () => { const s = d.querySelector('.fs'), y = s.scrollTop; s.innerHTML = form(F); s.scrollTop = y; tally() }; paint()
}
// Чип открывает только свой фильтр
function quick(k) {
  F = clean(parse().f); const set = k === 'model' ? ['brand', 'model', 'ver'] : k === 'floor' ? ['nofirst', 'nolast'] : [k]
  const d = open(`<div class="fh q">${ib('x', t('done'), 'data-act="close"')}<h1>${k === 'model' && F.cat === 'auto' ? t('brand') : lname(k, F)}${k === 'price' ? `, ${S.cur === 'usd' ? '$' : t('mln')}` : ''}</h1><button class="link0" data-act="qreset" data-k="${set.join()}">${t('reset')}</button></div><div class="fs"></div>${foot()}`)
  paint = () => { d.querySelector('.fs').innerHTML = set.filter(z => fields(F).includes(z)).map(z => fview(z, F, set.length < 2)).join(''); tally() }; paint()
}
const nice = u => { const s = S.cur === 'usd' ? u : u * S.rate, p = 10 ** Math.max(0, Math.floor(Math.log10(s || 1)) - 1), r = Math.round(s / p) * p; return Math.round((S.cur === 'usd' ? r : r / S.rate) * 100) / 100 }
let HW = 0
function tally(skipHist) {
  const n = keep(F).length, b = $('#apply'), w = $('#why'); if (!b) return
  b.disabled = !n; b.textContent = n ? `${t('show')} ${count(n, 'found')}` : t('none'); w.innerHTML = n ? '' : blameRows(F, 'draft')
  const box = $('#hist'); if (!box || skipHist) return; const p = keep(omit(F, ['p0', 'p1'])).map(x => x.price).filter(Boolean); if (p.length < 8) { box.innerHTML = ''; return }
  const top = q(p, .95), N = 24, bw = HW = top / N, h = Array(N).fill(0); for (const z of p) h[Math.min(N - 1, Math.floor(z / bw))]++
  const mx = Math.max(...h), lo = F.p0 ? Math.min(N, Math.round(F.p0 / bw)) : 0, hi = F.p1 ? Math.max(0, Math.min(N, Math.round(F.p1 / bw))) : N
  box.innerHTML = `<div class="hist" aria-hidden="true">${h.map((z, k) => `<i class="${k < lo || k >= hi ? 'off' : ''}" style="height:${z / mx * 100}%"></i>`).join('')}</div><div class="rs"><input type="range" min="0" max="${N}" value="${lo}" data-r="0" aria-label="${t('from')}"><input type="range" min="0" max="${N}" value="${hi}" data-r="1" aria-label="${t('to')}"></div>`
}
function slide(el) {
  const [a, b] = document.querySelectorAll('.rs input'), r = el.dataset.r === '1'; if (+a.value >= +b.value) el.value = r ? +a.value + 1 : +b.value - 1
  F.p0 = +a.value ? nice(a.value * HW) : ''; F.p1 = +b.value < 24 ? nice(b.value * HW) : ''
  document.querySelectorAll('#hist .hist i').forEach((z, k) => z.classList.toggle('off', k < +a.value || k >= +b.value)); for (const k of ['p0', 'p1']) { const e = document.querySelector(`[data-n=${k}]`); if (e) e.value = fromUsd(F[k]) } tally(true)
}
// Длинный список: поиск и галочки
function allOpts(k) {
  const o = OPTS[k](F); let sel = (F[k] || '').split('~').filter(Boolean)
  const d = open(`${hd(lname(k, F))}<div class="se">${i('s')}<input type="search" id="pq" placeholder="${t('search')}" aria-label="${t('search')}" autocomplete="off"></div><div id="pl"></div><div class="ft in"><button class="b ink" id="pok">${t('done')}</button></div>`)
  const show = z => { const n = norm(z || ''); $('#pl').innerHTML = o.filter(x => norm(x[1]).includes(n)).map(x => `<button class="li ck" role="checkbox" aria-checked="${sel.includes(x[0])}" data-opt="${esc(x[0])}"><i></i><span>${esc(x[1])}</span><span class="dim sm">${x[2]}</span></button>`).join('') || `<p class="dim" style="padding:16px 0">${t('none')}</p>` }
  show(''); d.querySelector('#pq').addEventListener('input', e => show(e.target.value))
  $('#pl').onclick = e => { const b = e.target.closest('[data-opt]'); if (!b) return; const z = b.dataset.opt, on = !sel.includes(z); sel = on ? [...sel, z] : sel.filter(y => y !== z); b.setAttribute('aria-checked', on) }
  $('#pok').onclick = () => shut(1, () => { F = clean({ ...F, [k]: sel.join('~') }); paint() })
}
// Область: число объявлений считаем с учётом остальных условий
function regions(f, cb) {
  const o = cnt(f, ['region'], x => x.region), n = keep(omit(f, ['region'])).length
  picker(t('pick_region'), [['', t('country'), sp(n)], ...Object.keys(V.region).map(r => [r, v('region', r), sp(o[r] || 0)])], cb, false, f.region || '')
}

// Все рубрики деревом ----------------------------------------------------------------------------
const TREE = [['auto', [{ cat: 'auto' }, ...['Damas', 'Gentra', 'Cobalt'].map(m => ({ cat: 'auto', model: m }))]], ['estate', [{ cat: 'home', kind: 'flat' }, { cat: 'home', kind: 'house' }, { cat: 'home', kind: 'land' }, { cat: 'home', kind: 'shop' }, { cat: 'rent', kind: 'flat' }, { cat: 'rent', kind: 'room' }, { cat: 'rent', kind: 'house' }]], ['electro', [{ cat: 'phone', brand: 'Apple' }, { cat: 'phone', brand: 'Samsung' }, { cat: 'phone' }, { cat: 'pc' }]], ['transport', [{ cat: 'transport', sub: 'truck' }, { cat: 'transport', sub: 'moto' }]], ['c_things', [{ cat: 'things', sub: 'things' }, { cat: 'things', sub: 'pets' }, { cat: 'things', sub: 'farm' }]], ['workserv', [{ cat: 'job' }, { cat: 'service' }]]]
const leaf = f => f.kind ? t((f.cat === 'rent' ? 'let_' : 'buy_') + f.kind) : f.model || (f.brand === 'Apple' ? 'iPhone' : f.brand) || (f.sub ? t(f.sub) : f.cat === 'auto' ? t('cars') : f.cat === 'phone' ? t('all_phones') : gname(f.cat))
const pickCat = f => `data-tree='${esc(JSON.stringify(f))}'`
const span = (n, z) => n % 3 === 0 ? '' : n % 3 === 2 ? (z >= n - 2 ? 'w' : '') : z < n - 4 ? '' : 'w' // ряды по три, остаток парами
const cats = () => open(`<div class="fh">${ib('b', t('back'), 'data-act="close"')}<h1>${t('cats')}</h1><span></span></div><div class="fs"><div class="fb"><button class="tl all" ${pickCat({})}><b>${t('all')}</b><span class="dim sm">${sp(keep({ region: S.region }).length)}</span>${art('all')}</button>${TREE.map(([k, a]) => `<section><h2>${t(k)}</h2><div class="tls">${a.map((f, z) => { const n = keep({ ...f, region: S.region }).length; return `<button class="tl ${span(a.length, z)}" ${pickCat(f)}><span>${esc(leaf(f))}</span><span class="dim sm">${n ? sp(n) : t('nothing')}</span>${art(artOf(f))}</button>` }).join('')}</div></section>`).join('')}</div></div>`, 'full')
const inForm = () => stack.length > 1 && paint // дерево открыто поверх формы: меняем черновик, а не выдачу
function toCat(f) {
  if (inForm()) return shut(1, () => { F = clean({ ...omit(F, ['kind', 'brand', 'model', 'ver', 'sub']), cat: '', ...f }); paint() })
  const c = parse(); go('list', { ...(c.page === 'list' && c.f.region ? { region: c.f.region } : S.region ? { region: S.region } : {}), ...f }, c.page === 'list')
}

// Запрос словами → фильтры: «кобальт до 100 млн фергана» -------------------------------------------
const W = (a, z = '') => new RegExp(`(?<![\\p{L}\\d])(?:${a})(?![\\p{L}\\d])${z}`, 'iu')
const REG = () => Object.keys(V.region).map(r => [r, V.region[r].map(z => norm(z).replace(/q/g, 'k').replace(/[aoiu]$/, ''))])
function understand(z) {
  const f = {}; let s = ' ' + z.replace(/[‘’ʻʼ'`]/g, '').replace(/\s+/g, ' ') + ' '
  s = s.replace(/(?:(?<![\p{L}\d])(до|от)\s+)?(\d{1,3}(?: \d{3})+(?!\d)|\d+(?:[.,]\d+)?)\s*(млн|mln|миллион\p{L}*|million|тыс\p{L}*|ming|минг|\$|у\.?е\.?|dollar\p{L}*|долл\p{L}*|сум\p{L}*|som|сўм)?(?:\s*(so?m|сум|сўм))?\s*(года?|yil\p{L}*)?(?:\s*(gacha|гача|dan|дан)(?!\p{L}))?/giu, (m, a, n, u, _, yr, b) => {
    const dir = a ? (/до/i.test(a) ? 1 : 0) : b ? (/ga|га/i.test(b) ? 1 : 0) : -1; if (dir < 0) return m
    const x = parseFloat(n.replace(/ /g, '').replace(',', '.')); if (!x) return m; if (!u && (yr || x >= 1970 && x <= 2030 && !/ /.test(n.trim()))) { f['y' + dir] = String(x); return ' ' }
    const usd = /\$|у|dol|дол/i.test(u || '') || (!u && x >= 1000 && x < 1e5), som = /^(млн|mln|мил|mil)/i.test(u || '') || (!u && x < 1000) ? x * 1e6 : /^(тыс|ming|минг)/i.test(u || '') ? x * 1e3 : x; f['p' + dir] = String(Math.round((usd ? x : som / S.rate) * 100) / 100); return ' '
  })
  s = s.replace(/(?<!\d)([1-9])\s*-?\s*(комн\p{L}*|xona\p{L}*|хона\p{L}*)/iu, (m, n) => { f.rooms = String(Math.min(4, +n)); return ' ' })
  const w = s.split(/[\s,]+/).filter(Boolean), out = [], R = REG(), rent = w.some(x => /^(сн(ять|иму)|аренд|сда|ijara|ижара)/i.test(x))
  for (const x of w) { const n = norm(x).replace(/q/g, 'k'), r = n.length > 4 && R.find(y => y[1].some(p => n.startsWith(p) && n.length - p.length < 4)); if (r) { f.region = r[0]; continue } if (/^(в|во|на|из|за|купить|куплю|продам|sotib|olaman|снять|сниму|аренд\p{L}*|сда\p{L}*|ijara\p{L}*|ижара\p{L}*|года?)$/iu.test(x)) continue; out.push(x) }
  const h = out.findIndex(x => /^(квартир|kvartir)/i.test(x)), d = out.findIndex(x => /^(дом|uy|hovli|уй)$/i.test(x)); if (rent) f.cat = 'rent'
  if (h >= 0 || d >= 0) { f.kind = h >= 0 ? 'flat' : 'house'; f.cat ||= /куп|sotib|прод/i.test(z) ? 'home' : ''; out.splice(h >= 0 ? h : d, 1) }
  return { f, rest: out.join(' ') }
}
let VOC = null, ENT = null
function index() { // словарь моделей и рубрик для подсказок и опечаток
  VOC = new Map(); ENT = []; const add = (l, f, w = '') => ENT.push({ l, f, h: norm(l + ' ' + w) }), n = o => byN(o)
  for (const [m] of n(cnt({ cat: 'auto' }, [], x => x.fam))) add(m, { cat: 'auto', model: m }, both(TX, 'auto')); for (const m of ['Nexia 2', 'Nexia 3', 'Tracker 2', 'Malibu 2']) if (S.live.some(x => x.model === m)) add(m, { cat: 'auto', model: m.replace(MANY, '$1'), ver: m })
  for (const [b] of n(cnt({ cat: 'auto' }, [], x => x.brand))) add(b, { cat: 'auto', brand: b }, both(TX, 'auto')); for (const [b] of n(cnt({ cat: 'phone' }, [], x => x.brand))) add(b === 'Apple' ? 'iPhone' : b, { cat: 'phone', brand: b }, both(TX, 'phone'))
  for (const [m] of n(cnt({ cat: 'phone' }, [], x => x.fam))) add(m, { cat: 'phone', model: m }, both(TX, 'phone')); for (const [b] of n(cnt({ cat: 'transport' }, [], x => x.brand))) add(b, { cat: 'transport', sub: 'truck', brand: b }, both(TX, 'truck'))
  for (const [, a] of TREE) for (const f of a) if (!f.model && !f.brand && !(f.cat === 'auto')) add(leaf(f), f, [both(V.kind, f.kind), both(TX, f.sub), both(TX, f.cat)].join(' ')); add(t('cars'), { cat: 'auto' }, both(TX, 'auto'))
  for (const e of ENT) for (const x of e.l.split(/\s+/)) if (x.length > 2) VOC.set(norm(x), x); for (const [a, b] of Object.entries(ALIAS)) VOC.set(a, b)
}
const dist = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, k) => k); for (let x = 1; x <= a.length; x++) { const c = [x]; for (let y = 1; y <= b.length; y++) c[y] = Math.min(p[y] + 1, c[y - 1] + 1, p[y - 1] + (a[x - 1] !== b[y - 1])); p = c } return p[b.length] }
function fix(z) { // опечатка: слова нет ни в одном объявлении, но есть похожее
  return z.split(' ').map(w => { const n = norm(w); if (n.length < 4 || /\d/.test(n) || S.live.some(x => hay(x).includes(n)) || ENT.some(e => e.h.includes(n))) return w; let best = null; for (const [k, x] of VOC) { const d = dist(n, k); if (d <= (n.length > 5 ? 2 : 1) && (!best || d < best[0])) best = [d, x] } return best ? best[1] : w }).join(' ')
}
function ask(z) { // разобранный запрос: фильтры, исправленный остаток, подсказки
  if (!ENT) index(); const u = understand(z), rest = fix(u.rest), base = { ...(S.region ? { region: S.region } : {}), ...u.f }, T = norm(rest).split(' ').filter(Boolean), n0 = norm(rest)
  let e = ENT.filter(x => (!u.f.cat || x.f.cat === u.f.cat) && (!u.f.kind || x.f.kind === u.f.kind) && (T.length || u.f.kind || u.f.cat) && T.every(w => x.h.includes(w)))
  e = e.map(x => ({ ...x, f: clean({ ...base, ...x.f }) })).map(x => ({ ...x, n: keep(x.f).length, s: (norm(x.l) === n0 ? 4 : norm(x.l).startsWith(n0) ? 2 : 0) })).filter(x => x.n).sort((a, b) => b.s - a.s || b.n - a.n)
  return { u, rest, fixed: rest !== u.rest, base, e: e.filter((x, k) => e.findIndex(y => y.l === x.l && y.f.cat === x.f.cat) === k).slice(0, 7) }
}
function answer(z) { // Enter: если запрос это ровно модель или рубрика, открываем её, иначе ищем по словам
  const a = ask(z), top = a.e[0], one = top && (!a.rest || norm(top.l) === norm(a.rest)) && a.e.filter(x => norm(x.l) === norm(top.l)).length === 1 ? top : null; if (one && a.rest) return { ...one.f, ...(a.fixed ? { was: z } : {}) }
  let f = { ...a.base, ...(a.rest ? { q: a.rest } : {}), ...(a.fixed ? { was: z } : {}) }; if (!f.cat && f.kind) f.cat = (top || { f: {} }).f.cat || 'home'
  const c = parse(); if (!f.cat && c.page === 'list' && c.f.cat && keep({ ...f, cat: c.f.cat }).length) f.cat = c.f.cat
  if (!f.cat) { const r = byN(keep(omit(f, ['region'])).reduce((o, x) => { const g = Object.keys(GROUPS).find(k => GROUPS[k].includes(x.cat)); o[g] = (o[g] || 0) + 1; return o }, {})), all = r.reduce((s, x) => s + x[1], 0); if (r[0] && r[0][1] / all >= .9) f.cat = r[0][0] }
  return clean(f)
}
const past = () => store.get('hist', [])
const remember = f => { const k = JSON.stringify(omit(f, ['sort', 'was'])); store.set('hist', [omit(f, ['sort', 'was']), ...past().filter(x => JSON.stringify(x) !== k)].slice(0, 6)) }
const under = f => [f.cat && !(headline(f).startsWith(gname(f.cat))) && gname(f.cat), ...active(f).filter(k => !['q', 'brand', 'model', 'price', 'rooms', 'sub', ...(f.cat === 'auto' ? ['year'] : [])].includes(k) && !(k === 'kind' && f.kind && !f.kind.includes('~'))).map(k => said(k, f))].filter(Boolean).join(', ')
const srow = (ic, a, b, f, n) => `<button class="li sg" data-sug='${esc(JSON.stringify(f))}'>${i(ic)}<span><span class="n1">${a}</span><span class="sm dim" style="display:block">${esc(b)}</span></span><span class="dim sm">${n == null ? '' : sp(n)}</span></button>`
function suggest(z) {
  const box = $('#sg'); if (!box) return; if (!z.trim()) { const h = past(); return box.innerHTML = `${h.length ? `<div class="lh"><b>${t('hist')}</b><button class="link0 dim" data-act="nohist">${t('wipe')}</button></div>${h.map(f => srow('clock', esc(headline(f)), under(f), f)).join('')}` : ''}<div class="lh"><b>${t('often')}</b></div>${[{ cat: 'auto' }, { cat: 'phone', brand: 'Apple' }, { cat: 'rent', kind: 'flat' }, { cat: 'home', kind: 'flat' }, { cat: 'transport', sub: 'truck' }, { cat: 'job' }].map(f => ({ ...f, ...(S.region ? { region: S.region } : {}) })).map(f => srow(f.cat, esc(leaf(f)), S.region ? v('region', S.region) : t('country'), f, keep(f).length)).join('')}` }
  const a = ask(z), extra = f => [gname(f.cat), said('price', f), said('year', f), said('rooms', f), f.region && said('region', f)].filter(Boolean).join(', ')
  const T = new Set(norm(a.rest).split(' ')), more = {}; if (a.rest) for (const e of a.e) for (const w of e.l.split(' ')) if (!T.has(norm(w)) && w.length > 1) more[w] = (more[w] || 0) + e.n
  if (a.e.some(e => e.f.cat === 'phone')) for (const m of ['128', '256']) if (!T.has(m)) more[m] = 1; const ch = byN(more).slice(0, 5), f = answer(z), n = keep(f).length
  box.innerHTML = `${a.fixed ? `<p class="sm dim" style="padding:10px 0 0">${t('fixed', esc(a.rest))}</p>` : ''}${ch.length && a.rest ? `<div class="wrp" style="padding:10px 0 4px">${ch.map(([w]) => `<button class="chip" data-add="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : ''}${a.e.map(e => srow(e.f.cat, esc(e.l), extra(e.f), a.fixed ? { ...e.f, was: z } : e.f, e.n)).join('')}${srow('s', t('find_all', esc(z.trim())), n ? extra({ ...f, cat: f.cat || '' }).replace(/^undefined,? ?/, '') || t('everywhere') : t('none'), f, n)}`
}
function searchOpen(z = '') {
  const d = open(`<div class="fh s"><form class="se" id="sf" role="search">${i('s')}<input type="search" name="q" value="${esc(z)}" placeholder="${t('ph')}" aria-label="${t('search')}" enterkeyhint="search" autocomplete="off">${ib('x', t('wipe'), 'data-act="wipeq"')}</form><button class="link0" data-act="close">${t('cancel')}</button></div><div class="fs"><div class="fb" id="sg"></div></div>`, 'full')
  paint = null; const e = d.querySelector('input'); e.focus(); e.setSelectionRange(z.length, z.length); suggest(z); let w; e.addEventListener('input', () => { clearTimeout(w); w = setTimeout(() => suggest(e.value), 90) })
}
const seek = f => { remember(f); const c = parse(); go('list', f, c.page === 'list') }

// Сохранённые поиски: сколько нового с прошлого раза, без уведомлений -----------------------------
const plain = f => JSON.stringify(Object.entries(omit(f, ['sort', 'was'])).sort())
const watched = f => store.get('watch', []).find(w => plain(w.f) === plain(f))
function watch(f) { const a = store.get('watch', []), w = watched(f); store.set('watch', w ? a.filter(x => plain(x.f) !== plain(f)) : [{ f: omit(f, ['sort', 'was']), at: new Date().toISOString() }, ...a].slice(0, 20)); toast(t(w ? 'unwatched' : 'watched')) }
const fresh = w => keep(w.f).filter(x => x.date > w.at).length
