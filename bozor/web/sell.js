// Подача объявления: рубрика → свои поля → контакты. Плюс мои объявления, продвижение и модерация.
const PLACE = [['auto', 'auto'], ['home', 'home'], ['rent', 'rent'], ['service', 'service'], ['job', 'job'], ['phone', 'phone'], ['pc', 'pc'], ['things', 'things'], ['truck', 'transport'], ['moto', 'transport'], ['pets', 'things'], ['farm', 'things']]
const FORM = {
  auto: ['photos', 'model*', 'year*', 'km*', 'paint', 'fuel', 'gear', 'price*', 'credit', 'swap'], phone: ['photos', 'model*', 'mem*', 'cond', 'bat', 'imei', 'box', 'price*', 'swap', 'credit'],
  home: ['photos', 'kind*', 'rooms*', 'area', 'sotix', 'floor', 'floors', 'price*', 'credit', 'broker'], rent: ['photos', 'kind*', 'rooms*', 'area', 'floor', 'floors', 'who', 'price*', 'broker'],
  service: ['title*', 'svc*', 'photos', 'price', 'unit'], job: ['title*', 'price', 'sched'], pc: ['photos', 'title*', 'cond', 'price*', 'swap'], things: ['photos', 'title*', 'cond', 'price*', 'swap'],
  truck: ['photos', 'title*', 'year*', 'km', 'fuel', 'price*', 'credit', 'swap'], moto: ['photos', 'title*', 'year*', 'km', 'price*', 'swap'], pets: ['photos', 'title*', 'age', 'price*'], farm: ['photos', 'title*', 'age', 'price*'],
}
const NOPHOTO = ['service', 'job'], TYPE = { model: 'pick', year: 'pick', paint: 'one', fuel: 'many', gear: 'one', cond: 'one', kind: 'one', who: 'many', rooms: 'one', mem: 'one', svc: 'one', unit: 'one', sched: 'one', imei: 'yn', box: 'yn', credit: 'flag', swap: 'flag', broker: 'flag', km: 'num', bat: 'num', area: 'num', sotix: 'num', floor: 'num', floors: 'num', title: 'text', age: 'text' }
const PLOTS = ['house', 'land'], SHOW = { sotix: d => PLOTS.includes(d.kind), rooms: d => !['land', 'shop'].includes(d.kind), floor: d => !PLOTS.includes(d.kind), floors: d => d.kind !== 'land', area: d => d.kind !== 'land', bat: d => /iphone/i.test(d.model || '') }
const OPT = { fuel: () => ['petrol', 'methane', 'propane', 'diesel', 'electric'], rooms: () => ['1', '2', '3', '4', '5'], mem: () => ['32', '64', '128', '256', '512', '1024'] }
const olabel = (k, z) => k === 'rooms' ? (z === '5' ? '5+' : z) : k === 'mem' ? gb(+z) : v(k, z)
const LAB = { photos: 'f_photo', area: 'f_area', km: 'km', price: 'price', broker: 'f_broker', paint: 'f_paint', rooms: 'rooms', title: 'f_title' }
let D = {}, shots = []
// Черновик хранится на устройстве без фото: они слишком тяжёлые
const full = d => d && Object.entries(d).some(([k, z]) => z && !['cat', 'region', 'phone', 'kind', 'cur'].includes(k)), dropDraft = () => { store.set('draft', null); D = {}; shots = [] }
const guard = () => full(D) || shots.length ? tg?.enableClosingConfirmation?.() : tg?.disableClosingConfirmation?.(), keepDraft = () => { store.set('draft', full(D) ? { ...D, cur: S.cur } : null); guard() }
const draftRow = () => { const d = store.get('draft', null); return full(d) && FORM[d.cat] ? `<div class="box draft"><button data-go="sell" data-f='${esc(JSON.stringify({ cat: d.cat }))}'><b>${t('draft')}</b><span class="sm dim">${esc([t('pl_' + d.cat), d.model || d.title, d.year, d.price && sp(+d.price) + ' ' + (d.cur === 'usd' ? '$' : t('som'))].filter(Boolean).join(', '))}</span></button>${ib('x', t('draft_x'), 'data-act="nodraft"')}</div>` : '' }
const label = (c, k) => k === 'title' ? t(c === 'service' ? 'f_title_svc' : c === 'job' ? 'f_title_job' : 'f_title') : k === 'price' ? t(c === 'job' ? 'salary' : c === 'rent' ? 'f_price_rent' : 'price') : k === 'model' ? t(c === 'auto' ? 'brand' : 'model') : t(LAB[k] || k)
const vis = c => FORM[c].filter(z => { const k = z.replace('*', ''); return !SHOW[k] || SHOW[k](D) })
function control(c, z) {
  const k = z.replace('*', ''), must = z.endsWith('*'), T = TYPE[k], h = `<div class="lab">${label(c, k)}${must || (k === 'photos' && !NOPHOTO.includes(c)) ? '' : ` <span class="dim opt">${t('f_opt')}</span>`}</div>`
  if (k === 'photos') return `<section data-k="photos">${h}<div class="ph" id="shots"></div><p class="sm dim" style="margin-top:7px">${t('f_photo_t')}</p></section>`
  if (k === 'price') return `<section data-k="price">${h}<div class="aff"><input class="fld p" name="price" inputmode="numeric" autocomplete="off" value="${esc(D.price ? sp(+D.price) : '')}" aria-label="${label(c, k)}"><span>${S.cur === 'usd' ? '$' : t('som')}${c === 'rent' ? t('per_month') : ''}</span></div><p class="sm dim" id="hint" style="margin-top:7px"></p></section>`
  if (T === 'pick') return `<section data-k="${k}">${h}<button type="button" class="fld sel ${D[k] ? '' : 'dim'}" data-pickf="${k}">${esc(D[k] || t('f_choose'))}${i('d')}</button></section>`
  if (T === 'num') return `<section data-k="${k}">${h}<input class="fld" name="${k}" inputmode="numeric" autocomplete="off" value="${esc(k === 'km' && D[k] ? sp(+D[k]) : D[k] || '')}" aria-label="${label(c, k)}"></section>`
  if (T === 'text') return `<section data-k="${k}">${h}<input class="fld" name="${k}" maxlength="60" autocomplete="off" value="${esc(D[k] || '')}" placeholder="${k === 'title' ? t('ph_' + (['service', 'job', 'pets', 'farm', 'truck', 'moto', 'pc'].includes(c) ? c : 'things')) : ''}" aria-label="${label(c, k)}"></section>`
  if (T === 'flag') return `<button type="button" class="li tg" data-one="${k}" data-v="1" aria-pressed="${!!D[k]}">${label(c, k)}<u class="${D[k] ? 'on' : ''}"></u></button>`
  const o = T === 'yn' ? [['1', t('yes')], ['0', t('no')]] : (OPT[k]?.() || Object.keys(V[k]).filter(z => z !== 'room' || D.cat === 'rent')).map(q => [q, olabel(k, q)])
  return `<section data-k="${k}">${h}<div class="wrp">${o.map(([q, n]) => `<button type="button" class="chip ${(D[k] || '').split('~').includes(q) ? 'on' : ''}" data-${T === 'many' ? 'many' : 'one'}="${k}" data-v="${q}">${cap(n)}</button>`).join('')}</div></section>`
}
P.sell = f => {
  const c = f.cat
  if (!FORM[c]) return `<div class="top">${ib('b', t('back'), 'data-act="back"')}<h1>${t('f_cat')}</h1></div><div class="pad">${draftRow()}${PLACE.map(([k, ic]) => `<button class="li cl" data-go="sell" data-f='${esc(JSON.stringify({ cat: k }))}'>${i(ic)}<span><b>${t('pl_' + k)}</b><span class="sm dim" style="display:block">${t('pd_' + k)}</span></span>${i('r')}</button>`).join('')}</div>`
  if (D.cat !== c) { const d = store.get('draft', null); D = d?.cat === c ? { ...d, price: d.cur === S.cur ? d.price : '' } : { cat: c, region: S.region, phone: store.get('phone', '') }; shots = [] } if (f.model) D.model = f.model; if (f.year) D.year = f.year; if (/^(home|rent)$/.test(c)) D.kind ||= 'flat'
  return `<div class="top">${ib('b', t('back'), 'data-act="back"')}<h1>${t('pl_' + c)}</h1></div><form id="sell" class="pad" novalidate autocomplete="off">${vis(c).map(z => control(c, z)).join('')}
  <div class="lab">${t('f_text')} <span class="dim opt">${t('f_opt')}</span></div><textarea class="fld" name="text" maxlength="700" placeholder="${t(c === 'service' ? 'f_text_svc' : c === 'job' ? 'f_text_job' : c === 'home' || c === 'rent' ? 'f_text_home' : 'f_text_p')}">${esc(D.text || '')}</textarea>
  <section data-k="region"><div class="lab">${t('f_region')}</div><button type="button" class="fld sel ${D.region ? '' : 'dim'}" data-pickf="region">${D.region ? v('region', D.region) : t('f_choose')}${i('d')}</button></section>
  <section data-k="phone"><div class="lab">${t('f_tel')}</div><div class="aff pre"><span>+998</span><input class="fld p" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" value="${esc(tel(D.phone))}" placeholder="90 123 45 67" aria-label="${t('f_tel')}"></div><p class="sm dim" style="margin-top:7px">${t('f_agree')}</p></section>
  <div class="box" style="margin-top:20px"><b>${t('f_free')}</b><div class="sm">${t('f_free_t')}</div></div><p class="err" id="serr" role="alert" style="margin-top:12px"></p><button class="b ink" style="margin:12px 0 28px">${t('f_send')}</button></form>`
}
const tel = s => { let n = String(s || '').replace(/\D/g, ''); if (n.startsWith('998') && (n.length >= 12 || /^\s*\+/.test(s))) n = n.slice(3); return n.slice(0, 9).replace(/^(\d{2})(\d{0,3})(\d{0,2})(\d{0,2}).*$/, (m, a, b, c, d) => [a, b, c, d].filter(Boolean).join(' ')) }
async function shrink(file) { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1280 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8) }
const drawShots = () => { const e = $('#shots'); if (e) e.innerHTML = shots.map((s, k) => `<button type="button" data-shot="${k}" aria-label="${t('f_photo')} ${k + 1}"><img src="${s}" alt="">${k ? '' : `<em>${t('f_cover')}</em>`}</button>`).join('') + (shots.length < 6 ? `<label>${i('plus')}<input type="file" accept="image/*" multiple aria-label="${t('f_photo')}"></label>` : '') }
function sellHint() {
  const e = $('#hint'); if (!e) return; let a = []
  if (D.cat === 'auto' && D.model && D.year) a = (market(D.model, +D.year)?.deals || []).map(d => d.got)
  if (D.cat === 'phone' && D.model && D.mem) a = S.live.filter(x => x.cat === 'phone' && x.fam === D.model && x.a.mem === +D.mem && x.price).map(x => x.price)
  if (/^(home|rent)$/.test(D.cat) && D.region && D.rooms) a = S.live.filter(x => x.cat === D.cat && x.region === D.region && x.price && String(field(x, 'rooms')) === D.rooms && field(x, 'kind') === D.kind).map(x => x.price)
  if (a.length < 5) return e.textContent = ''; const lo = q(a, .25), hi = q(a, .75), mid = q(a, .5), pr = D.price && (S.cur === 'usd' ? +D.price : D.price / S.rate), k = pr && Math.round((pr / mid - 1) * 100)
  e.innerHTML = `${esc(t(D.cat === 'auto' ? 'f_hint' : 'f_hint_ask', money(lo), money(hi), a.length))}${pr ? `<br><b class="${pr < lo ? 'lo' : ''}" style="${pr > hi ? 'color:var(--high)' : ''}">${t(pr > hi ? 'f_hi' : pr < lo ? 'f_lo' : 'f_mid', Math.abs(k))}</b>` : ''}`
}
const redraw = k => { const e = document.querySelector(`#sell [data-k="${k}"]`); if (e) { e.outerHTML = control(D.cat, FORM[D.cat].find(z => z.replace('*', '') === k) || k); if (k === 'price') sellHint() } }
function reform() { const y = scrollY; app.innerHTML = P.sell({ cat: D.cat }); drawShots(); sellHint(); scrollTo(0, y) } // вид жилья меняет набор полей
// Список выбора снизу экрана, с поиском, если вариантов много
function picker(title, opts, cb, free, cur) {
  open(hd(title) + (opts.length > 10 || free ? `<div class="se">${i('s')}<input type="search" id="pq" placeholder="${t('search')}" aria-label="${t('search')}" autocomplete="off"></div>` : '') + '<div id="pl"></div>')
  const show = z => { const n = norm(z || ''), r = opts.filter(o => norm(o[1]).includes(n)); $('#pl').innerHTML = r.slice(0, 80).map(o => `<button type="button" class="li" data-opt="${esc(o[0])}"><span ${cur === String(o[0]) ? 'style="font-weight:700"' : ''}>${esc(o[1])}</span><span class="dim sm">${o[2] ?? ''}${cur === String(o[0]) ? i('tick') : ''}</span></button>`).join('') + (free && z?.trim() && !r.some(o => norm(o[1]) === n) ? `<button type="button" class="li" data-opt="${esc(z.trim())}"><b>${esc(z.trim())}</b><span class="dim sm">${t('f_own')}</span></button>` : '') }
  show(''); $('#pq')?.addEventListener('input', e => show(e.target.value)); $('#pl').onclick = e => { const b = e.target.closest('[data-opt]'); if (b) { e.stopPropagation(); const z = b.dataset.opt; shut(1, () => cb(z)) } }
}
function pickField(k) {
  const c = D.cat, cnt = {}; if (k === 'model') for (const x of c === 'auto' ? [...S.live.filter(x => x.cat === 'auto'), ...S.sales] : S.live.filter(x => x.cat === 'phone')) { const m = c === 'auto' ? x.model : x.fam; if (m) cnt[m] = (cnt[m] || 0) + 1 }
  const y = new Date().getFullYear(), o = k === 'model' ? Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(z => [z[0], z[0]]) : k === 'year' ? Array.from({ length: 45 }, (_, n) => [String(y - n), String(y - n)]) : Object.keys(V.region).map(r => [r, v('region', r)])
  picker(k === 'region' ? t('f_region') : label(c, k), o, z => { D[k] = z; keepDraft(); reform() }, k === 'model', D[k] || '')
}
async function sell(f) {
  const c = D.cat, e = $('#serr'), b = f.querySelector('.b.ink'), miss = vis(c).filter(z => z.endsWith('*') && !D[z.slice(0, -1)]).map(z => z.slice(0, -1)), has = k => vis(c).some(z => z.replace('*', '') === k), n = k => has(k) && D[k] ? +D[k] : null
  if (!shots.length && !NOPHOTO.includes(c)) miss.unshift('photos'); if (!D.region) miss.push('region'); if ((D.phone || '').length !== 9) miss.push('phone')
  document.querySelectorAll('#sell .bad').forEach(x => x.classList.remove('bad'))
  if (miss.length) { const s = miss.map(k => document.querySelector(`#sell [data-k="${k}"]`)).filter(Boolean); s.forEach(x => x.classList.add('bad')); e.textContent = `${t('f_need')} ${miss.map(k => ({ photos: t('f_photo'), region: t('f_region'), phone: t('f_tel') })[k] || label(c, k)).join(', ')}`; return s[0]?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }
  const a = {}; for (const k of ['paint', 'gear', 'cond', 'kind', 'svc', 'unit', 'sched', 'age']) if (has(k) && D[k]) a[k] = D[k]
  for (const k of ['mem', 'bat', 'rooms', 'area', 'sotix', 'floor', 'floors']) if (n(k)) a[k] = n(k); for (const k of ['credit', 'swap', 'broker']) if (has(k) && D[k]) a[k] = true; for (const k of ['imei', 'box']) if (has(k) && D[k]) a[k] = D[k] === '1'
  for (const k of ['fuel', 'who']) if (has(k) && D[k]) a[k] = D[k].split('~')
  const pr = +D.price || null, body = { cat: c, title: has('title') ? D.title.trim() : has('model') ? D.model : null, model: has('model') ? D.model : null, year: n('year'), km: n('km'), price: pr && (S.cur === 'usd' ? pr : Math.round(pr / S.rate * 100) / 100), som: S.cur === 'usd' ? null : pr, region: D.region, text: D.text, phone: D.phone, attrs: a, photos: shots }
  b.disabled = true; b.textContent = t('f_sending'); e.textContent = ''
  try {
    const r = await post('/functions/v1/sell', body), x = { cat: c, title: body.title, year: body.year, price: body.price, som: body.som, a }
    S.own.unshift({ id: r.id, token: r.token, st: { status: r.status }, title: name(x), price: body.price, som: body.som, cat: c, img: shots[0] ? await thumb(shots[0]) : '' }); store.set('own', S.own); store.set('phone', D.phone); dropDraft(); depth = 0; go('own/' + r.id, {}, true); if (r.status === 'live') load().catch(() => {})
  } catch (x) { b.disabled = false; b.textContent = t('f_send'); e.innerHTML = x.code === 'limit' ? `${t('f_limit')} <button type="button" class="link" data-go="tariffs">${t('tariffs')}</button>` : t('f_fail') }
}
const thumb = src => new Promise(r => { const im = new Image; im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 120; const s = Math.min(im.width, im.height); c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 120, 120); r(c.toDataURL('image/jpeg', .7)) }; im.onerror = () => r(''); im.src = src })

// Мои объявления ---------------------------------------------------------------------------------
const stage = o => !o.st ? 'wait' : o.st.sold || o.st.gone ? 'done' : o.st.status === 'live' ? 'live' : o.st.status === 'review' ? 'review' : 'back'
const why = n => (n || '').split(',').map(z => z.trim()).filter(Boolean).map(z => TX['n_' + z] && !(TX['r_' + z] && z !== 'price') ? t('n_' + z) : TX['r_' + z] ? t('r_' + z) : z).join('. ')
const ownRow = o => `<a class="own" href="${esc(url('own/' + o.id))}"><span class="pic sq">${i(o.cat || 'things')}${o.img ? `<img src="${esc(o.img)}" alt="">` : ''}</span><span><b>${money(o.price, o.som)}</b><span style="display:block">${esc(o.title || '')}</span><span class="sm st-${stage(o)}">${t('sg_' + stage(o))}</span>${o.st?.reveals ? `<span class="sm dim">, ${o.st.reveals} ${t('opened')}</span>` : ''}</span></a>`
P.mine = f => {
  const tab = f.s || 'live', G = { live: ['live', 'review', 'back', 'wait'], done: ['done'] }, a = S.own.filter(o => G[tab].includes(stage(o)))
  return `<div class="top"><h1>${t('mine')}</h1></div><div class="pad"><div class="seg">${['live', 'done'].map(s => `<button class="${tab === s ? 'on' : ''}" data-go="mine" data-f='{"s":"${s}"}'>${t('tab_' + s)}</button>`).join('')}</div>${tab === 'live' ? draftRow() : ''}${a.length ? a.map(ownRow).join('') : `<div class="empty" style="padding:44px 16px">${i('plus')}<h1>${t(tab === 'live' ? 'nomine' : 'nodone')}</h1>${tab === 'live' ? `<p class="dim">${t('nomine_t')}</p>` : ''}</div>`}<button class="b ink" style="margin:18px 0" data-go="sell">${i('plus')}${t('place')}</button></div>`
}
const PROMO = [['up', 5000], ['top7', 20000], ['top30', 60000]]
P.own = (f, id) => {
  const o = S.own.find(z => z.id === id); if (!o) return P.mine({}); const s = stage(o), live = s === 'live', ord = (o.st?.orders || []).filter(z => z.status === 'new'), promo = o.st?.promo && new Date(o.st.promo) > new Date()
  return `<div class="top">${ib('b', t('back'), 'data-go="mine"')}<h1>${t('own_t')}</h1></div><div class="pad">${ownRow(o)}
  <div class="box" style="margin-top:14px"><b class="st-${s}">${t('sg_' + s)}</b><div class="sm">${t('sd_' + s)}${o.st?.note && s !== 'live' ? ` ${esc(why(o.st.note))}` : ''}</div></div>
  ${live || s === 'review' ? `<h2>${t('promo')}</h2><p class="dim sm" style="margin-bottom:8px">${promo ? t('promo_on', day(o.st.promo)) : t(live ? 'promo_t' : 'promo_wait')}</p>${PROMO.map(([k, p]) => { const w = ord.some(z => z.kind === k); return `<button class="li" ${live && !w ? `data-promo="${k}" data-id="${esc(id)}"` : 'disabled'}><span><b>${t('pk_' + k)}</b><span class="sm dim" style="display:block">${w ? t('pk_sent') : t('pkd_' + k)}</span></span><span class="p" style="white-space:nowrap">${sp(p)} ${t('som')}</span></button>` }).join('')}` : ''}
  <div style="display:grid;gap:8px;margin:20px 0">${live ? `<a class="b soft" href="${esc(url('ad/' + id))}">${t('own_view')}</a><button class="b soft" data-share="${esc(id)}">${i('sh')}${t('share')}</button>` : ''}${s === 'done' ? '' : `<button class="b soft" data-close="${esc(id)}">${t('close')}</button>`}</div></div>`
}
async function syncOwn() {
  let ch = false; await Promise.all(S.own.map(async o => { const r = await rpc('own_state', { p_id: o.id, p_token: o.token }).catch(() => 0); if (r === 0) return; const n = r || { gone: true }; if (JSON.stringify(n) !== JSON.stringify(o.st)) { o.st = n; ch = true } }))
  if (ch) { store.set('own', S.own); if (/^(mine|own|me)/.test(parse().page) && !stack.length) render(true, true) }
}
P.tariffs = () => `<div class="top">${ib('b', t('back'), 'data-act="back"')}<h1>${t('tariffs')}</h1></div><div class="pad"><div class="box"><b>${t('tf_free')}</b><div class="p" style="font-size:20px;font-weight:700;margin:4px 0">0 ${t('som')}</div><div class="sm">${t('tf_free_t')}</div></div><div class="box" style="margin-top:8px"><b>${t('tf_pro')}</b><div class="p" style="font-size:20px;font-weight:700;margin:4px 0">200 000 ${t('som')}${t('per_month')}</div><div class="sm">${t('tf_pro_t')}</div>${S.own.some(o => stage(o) !== 'done') ? `<button class="b ink" style="margin-top:12px" data-promo="pro" data-id="${esc(S.own.find(o => stage(o) !== 'done').id)}">${t('tf_want')}</button>` : ''}</div>
  <h2>${t('promo')}</h2>${PROMO.map(([k, p]) => `<div class="li"><span><b>${t('pk_' + k)}</b><span class="sm dim" style="display:block">${t('pkd_' + k)}</span></span><span class="p" style="white-space:nowrap">${sp(p)} ${t('som')}</span></div>`).join('')}<p class="sm dim" style="margin:14px 0 24px">${t('pay_how')}</p></div>`
const promo = (k, id) => open(hd(t('pk_' + k)) + `<div class="num p">${sp({ up: 5000, top7: 20000, top30: 60000, pro: 200000 }[k])} ${t('som')}</div><p>${t('pkd_' + k)}</p><p class="sm dim">${t('pay_how')}</p><button class="b ink" data-order="${k}" data-id="${esc(id)}">${t('pay_ask')}</button>`)
async function order(k, id) { const o = S.own.find(z => z.id === id), r = await rpc('promo_order', { p_id: id, p_token: o.token, p_kind: k }).catch(() => null); shut(); toast(t(r?.ok ? 'pay_ok' : 'net')); syncOwn() }

// Модерация --------------------------------------------------------------------------------------
let Q = null
P.mod = () => {
  const key = store.get('mod', ''); const top = `<div class="top">${ib('b', t('back'), 'data-act="back"')}<h1>${t('mod')}</h1></div>`
  if (!key || Q?.error) return `${top}<form id="modkey" class="pad"><p class="dim">${t('mod_key')}</p><input class="fld" name="key" style="margin:12px 0" autocomplete="off" aria-label="${t('mod_key')}">${Q?.error && key ? `<p class="err" style="margin-bottom:10px">${t('mod_bad')}</p>` : ''}<button class="b ink">${t('mod_in')}</button></form>`
  if (!Q) return `${top}<div class="pad"><div class="sk" style="height:180px"></div></div>`
  const s = Q.stats, card = (x, btn) => `<article class="mod">${x.photos?.length ? `<div class="gal" style="padding:0">${x.photos.map(p => pic(x, p, '')).join('')}</div>` : ''}<b class="p">${money(x.price, x.som)}</b><div>${esc(name(x))}</div><div class="sm dim">${esc([t(x.cat), where(x), kms(x), day(x.date)].filter(Boolean).join(', '))}</div>${x.note ? `<div class="sm" style="color:var(--high)">${esc(why(x.note))}</div>` : ''}${x.text ? `<div class="sm txt" style="margin-top:6px">${esc(x.text)}</div>` : ''}${x.phone ? `<div class="sm" style="margin-top:4px">+${esc(x.phone)}</div>` : ''}<div class="two" style="margin-top:10px">${btn}</div></article>`
  const act = (id, a, n, cls = 'soft') => `<button class="b ${cls}" data-mod="${a}" data-id="${esc(id)}">${n}</button>`
  return `${top}<div class="pad">${dl([[t('mod_live'), sp(s.live)], [t('mod_own'), s.own], [t('mod_rev'), s.reveals], [t('mod_last'), s.last ? new Date(s.last).toTimeString().slice(0, 5) : ''], [t('mod_err'), s.errors]])}
  <h2>${t('mod_q')} ${Q.review.length || ''}</h2>${Q.review.map(x => card(x, act(x.id, 'live', t('mod_yes'), 'call') + act(x.id, 'ask', t('mod_no')))).join('') || `<p class="dim">${t('mod_empty')}</p>`}
  <h2>${t('mod_pay')} ${Q.orders.length || ''}</h2>${Q.orders.map(o => `<article class="mod"><b>${t('pk_' + o.kind)}, ${sp(o.price)} ${t('som')}</b><div class="sm dim">${esc(o.title || '')}, +${esc(o.phone)}, ${day(o.at)}</div><div class="two" style="margin-top:10px">${act(o.id, 'paid', t('mod_paid'), 'call')}${act(o.id, 'cancelled', t('mod_cancel'))}</div></article>`).join('') || `<p class="dim">${t('mod_empty')}</p>`}
  <h2>${t('mod_rep')} ${Q.hidden.length || ''}</h2>${Q.hidden.map(x => card(x, act(x.id, 'live', t('mod_back')) + act(x.id, 'rejected', t('mod_del')))).join('') || `<p class="dim">${t('mod_empty')}</p>`}<div style="height:20px"></div></div>`
}
async function modLoad() { const key = store.get('mod', ''); if (!key) return; Q = await rpc('mod_queue', { p_key: key }).catch(() => Q); if (parse().page === 'mod') render(true, true) }
async function modAct(id, a, note) { shut(); const r = await rpc('mod_act', { p_key: store.get('mod', ''), p_id: String(id), p_act: a, p_note: note || null }).catch(() => null); toast(t(r?.ok ? 'done' : 'net')); await modLoad(); load().catch(() => {}) }
const modAsk = id => open(hd(t('mod_why')) + `<div>${['price', 'photo', 'text', 'cat', 'dup', 'banned'].map(k => `<button class="li" data-mod="rejected" data-id="${esc(id)}" data-note="${k}">${t('n_' + k)}</button>`).join('')}</div>`)

// Просмотр фото на весь экран: листание, двойной тап и щипок ------------------------------------
const view = document.createElement('dialog'); view.id = 'view'; document.body.append(view)
function openView(k) {
  const g = $('#gal'), src = [...g.querySelectorAll('.pic > img, .pic > canvas')]; if (!src.length) return
  view.innerHTML = `<div class="vt">${ib('x', t('done'), 'data-act="unview"')}<span class="cn"></span></div><div class="vg"></div><div class="vb"><div><b class="p">${$('.pr')?.innerHTML || ''}</b><span class="sm">${$('#app h1')?.textContent || ''}</span></div>${$('.dock .b')?.outerHTML || ''}</div>`
  const box = view.querySelector('.vg'); for (const e of src) { const s = document.createElement('div'), c = e.cloneNode(); if (e.tagName === 'CANVAS') c.getContext('2d').drawImage(e, 0, 0); else { c.removeAttribute('data-cut'); c.loading = 'eager' } s.append(c); box.append(s); zoom(s, c) }
  const cn = () => { const n = Math.round(box.scrollLeft / box.clientWidth); view.querySelector('.cn').textContent = `${n + 1} / ${src.length}` }; box.addEventListener('scroll', cn)
  view.showModal(); history.pushState({ n: depth, view: 1 }, ''); bb(); box.scrollTo({ left: k * box.clientWidth, behavior: 'instant' }); cn()
}
function zoom(s, c) {
  let z = 1, x = 0, y = 0, P0 = new Map, d0 = 0, z0 = 1, last = 0, from = null; const set = () => { const w = s.clientWidth * (z - 1) / 2, h = s.clientHeight * (z - 1) / 2; x = Math.max(-w, Math.min(w, x)); y = Math.max(-h, Math.min(h, y)); c.style.transform = z > 1 ? `translate(${x}px,${y}px) scale(${z})` : ''; s.style.touchAction = z > 1 ? 'none' : 'pan-x' }
  const dist = () => { const [a, b] = [...P0.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }; set()
  s.addEventListener('pointerdown', e => { from = P0.size || z > 1 ? null : [e.clientX, e.clientY]; P0.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P0.size === 2) { d0 = dist(); z0 = z } else { if (e.timeStamp - last < 300) { z = z > 1 ? 1 : 2.5; x = y = 0; set() } last = e.timeStamp } })
  s.addEventListener('pointermove', e => { const p = P0.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; P0.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P0.size === 2) { z = Math.max(1, Math.min(5, z0 * dist() / d0)); set() } else if (z > 1) { x += dx; y += dy; set() } })
  s.addEventListener('pointerup', e => { if (from && z === 1 && e.clientY - from[1] > 90 && Math.abs(e.clientX - from[0]) < 60) history.back(); from = null }) // смахнули вниз
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) s.addEventListener(n, e => P0.delete(e.pointerId))
}
view.addEventListener('cancel', e => { e.preventDefault(); history.back() })
