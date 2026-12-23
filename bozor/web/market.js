// Цены рынка: сделки по авто, запрошенные цены по телефонам и жилью.
const modelF = m => MANY.test(m) ? { model: m.replace(MANY, '$1'), ver: m } : { model: m }
const ANA = { auto: ['model', 'year'], phone: ['model', 'mem'], home: ['kind', 'rooms'], rent: ['kind', 'rooms'] }
const field = (x, k) => k === 'model' ? (x.cat === 'phone' ? x.fam : x.model) : k === 'year' ? x.year : k === 'kind' ? x.a?.kind || 'flat' : k === 'rooms' ? x.a?.rooms && Math.min(x.a.rooms, 5) : x.a?.[k]
const flabel = (k, z) => k === 'mem' ? gb(+z) : k === 'kind' ? v('kind', z) : k === 'rooms' ? rooms(+z >= 5 ? '5+' : z) : String(z)
const pool = cat => cat === 'auto' ? S.sales.map(s => ({ ...s, v: s.got })) : S.live.filter(x => x.cat === cat && x.price && !x.id.startsWith('own/')).filter(x => x.a.unit !== 'day').map(x => ({ ...x, v: x.price }))
const tallyBy = (a, k) => { const o = {}; for (const x of a) { const z = field(x, k); if (z) (o[z] ??= []).push(x.v) } return o }
const bars = (rows, label, act) => { const mx = Math.max(...rows.map(r => r[1])); return `<div class="rg">${rows.map(([z, p, n]) => `<${act ? 'button' : 'div'} class="rw ${n < 5 ? 'few' : ''}" ${act ? act(z) : ''}><span>${esc(label(z))} <span class="dim sm">${n}</span></span><b class="p">${money(p)}</b><i style="width:${(p / mx * 100).toFixed(1)}%"></i></${act ? 'button' : 'div'}>`).join('')}</div>` }
const rowsOf = (o, min = 1) => Object.entries(o).filter(z => z[1].length >= min).map(([z, a]) => [z, q(a, .5), a.length])
const setF = f => `data-go="prices" data-f='${esc(JSON.stringify(f))}'`
const flat = f => /^(home|rent)$/.test(f.cat) && !f.kind ? { ...f, kind: 'flat' } : f // комнаты, дома и участки в одну среднюю не мешаем
P.prices = f => {
  f = flat(f)
  const cat = ANA[f.cat] ? f.cat : 'auto', [k1, k2] = ANA[cat], deals = cat === 'auto', reg = f.region === 'all' ? '' : f.region ?? S.region, all = pool(cat), inR = reg ? all.filter(x => x.region === reg) : all
  const F0 = { cat, region: reg || 'all', [k1]: f[k1], [k2]: f[k2] }, unit = n => count(n, deals ? 'deals' : 'found')
  const match = a => a.filter(x => (!f[k1] || String(field(x, k1)) === f[k1]) && (!f[k2] || String(field(x, k2)) === f[k2])), set = match(inR), o1 = tallyBy(all, k1), o2 = tallyBy(f[k1] ? all.filter(x => String(field(x, k1)) === f[k1]) : all, k2)
  const ord1 = Object.entries(o1).sort((a, b) => b[1].length - a[1].length), ord2 = Object.entries(o2).sort((a, b) => k2 === 'year' ? b[0] - a[0] : a[0] - b[0])
  S.picks = { [k1]: ord1.map(([z, a]) => [z, flabel(k1, z), a.length]), [k2]: ord2.map(([z, a]) => [z, flabel(k2, z), a.length]) }
  const sel = (k, ph) => `<button class="fld sel ${f[k] ? '' : 'dim'}" data-pickp="${k}">${esc(f[k] ? flabel(k, f[k]) : ph)}${i('d')}</button>`
  const top = `<div class="top">${depth ? ib('b', t('back'), 'data-act="back"') : ''}<h1>${t('p_title')}</h1></div><div class="row" style="padding-bottom:10px">${Object.keys(ANA).map(c => `<button class="chip ${c === cat ? 'on' : ''}" ${setF({ cat: c, region: reg || 'all' })}>${gname(c)}</button>`).join('')}</div>
  <div class="pad"><button class="fld sel" data-act="pregion">${i('pin')}<span style="flex:1">${reg ? v('region', reg) : t('country')}</span>${i('d')}</button><div class="two" style="margin-top:8px">${sel(k1, t(k1 === 'model' ? (deals ? 'brand' : 'model') : k1))}${sel(k2, t(k2))}</div>`
  if (!set.length) return `${top}<p style="margin-top:18px">${t('p_none')}</p></div>`
  const vals = set.map(x => x.v), n = vals.length, how = t(deals ? 'p_how' : 'p_how_ask'), overview = k1 === 'model' && !f[k1]
  if (overview) { // разные модели складывать в одну среднюю бессмысленно: показываем список
    const r = rowsOf(tallyBy(set, 'model'), 2).sort((a, b) => b[2] - a[2]).slice(0, 25)
    return `${top}<h2>${t('p_top')}</h2>${r.length ? bars(r, z => z, z => setF({ ...F0, model: z })) : `<p>${t('few')}</p>`}<p class="sm dim" style="margin:16px 0">${how}</p></div>`
  }
  const asks = deals ? S.live.filter(x => x.cat === cat && x.price && x.model === f.model && (!f.year || String(x.year) === f.year) && (!reg || x.region === reg)).map(x => x.price) : []
  const lo = q(vals, .1), hi = q(vals, .9), cut = deals ? set.filter(x => x.price > x.got).map(x => 1 - x.got / x.price) : [], m2 = cat === 'home' ? set.filter(x => x.a.area && field(x, 'kind') === 'flat').map(x => x.v / x.a.area) : []
  const w = (hi - lo) / 12 || 1, h = Array(12).fill(0); for (const z of vals) if (z >= lo && z <= hi) h[Math.min(11, Math.floor((z - lo) / w))]++; const mx = Math.max(...h)
  const byR = {}; for (const x of match(all)) if (x.region) (byR[x.region] ??= []).push(x.v)
  const rr = rowsOf(byR).sort((a, b) => b[2] - a[2]), r2 = f[k2] ? [] : rowsOf(tallyBy(set, k2)).sort((a, b) => k2 === 'year' ? b[0] - a[0] : a[0] - b[0]), live = { cat, region: reg, ...(f.model ? deals ? modelF(f.model) : { model: f.model } : {}), ...(f.year ? { y0: f.year, y1: f.year } : {}), ...(f.mem ? { mem: f.mem } : {}), ...(f.kind ? { kind: f.kind } : {}), ...(f.rooms ? { rooms: Math.min(4, f.rooms) } : {}) }, ln = keep(live).length
  return `${top}<div style="margin-top:20px" class="dim">${t(deals ? 'p_usual' : 'p_ask')}</div><div class="pr p" style="font-size:32px;line-height:38px">${money(q(vals, .5))}${cat === 'rent' ? `<span class="dim" style="font-size:18px;font-weight:500">${t('per_month')}</span>` : ''}</div><p class="sm dim">${unit(n)}${cut.length > 4 ? '. ' + t('p_haggle', String(Math.round(q(cut, .5) * 1000) / 10).replace('.', ',')) : ''}${m2.length > 4 ? '. ' + t('p_m2', money(q(m2, .5))) : ''}</p>${asks.length > 2 ? `<p class="sm dim">${t('p_asks', money(q(asks, .5)), asks.length)}</p>` : ''}${n < 5 ? `<p class="sm" style="margin-top:6px;color:var(--high)">${t('few_long')}</p>` : ''}
  ${n >= 8 ? `<div class="hist" style="margin-top:16px;height:76px" aria-hidden="true">${h.map(z => `<i style="height:${z / mx * 100}%"></i>`).join('')}</div><div class="ends sm dim" style="margin-top:5px"><span>${short(lo)}</span><span>${short(hi)}</span></div>` : ''}
  <div class="two" style="margin-top:16px"><button class="b soft" data-act="shareprice">${i('sh')}${t('p_send')}</button><button class="b soft" data-go="list" data-f='${esc(JSON.stringify(live))}'>${t('p_live')}: ${ln}</button></div>
  ${r2.length > 1 ? `<h2>${t('p_by_' + k2)}</h2>${bars(r2, z => flabel(k2, z), z => setF({ ...F0, [k2]: z }))}` : ''}
  ${rr.length > 1 ? `<h2>${t('by_region')}</h2>${bars(rr, z => v('region', z), z => setF({ ...F0, region: z }))}` : ''}
  ${[...r2, ...rr].some(z => z[2] < 5) ? `<p class="sm dim" style="margin-top:10px">${t('few_grey')}</p>` : ''}
  ${deals ? `<details><summary>${t('p_from')}</summary>${set.slice(0, 20).map(s => `<div class="deal"><b class="p">${money(s.got)}</b>${s.price > s.got ? `<s class="p sm">${money(s.price)}</s>` : '<span></span>'}<span class="sm dim">${esc([f.year ? '' : s.year, kms(s), where(s)].filter(Boolean).join(', '))}</span><span class="sm dim" style="text-align:right">${day(s.date)}</span></div>`).join('')}</details>` : ''}
  <p class="sm dim" style="margin:16px 0 24px">${how}</p></div>`
}
function sharePrice() {
  const f = flat(parse().f), cat = ANA[f.cat] ? f.cat : 'auto', [k1, k2] = ANA[cat], reg = f.region === 'all' ? '' : f.region ?? S.region, a = pool(cat).filter(x => (!reg || x.region === reg) && (!f[k1] || String(field(x, k1)) === f[k1]) && (!f[k2] || String(field(x, k2)) === f[k2])).map(x => x.v)
  const what = [f[k1] ? flabel(k1, f[k1]) : gname(cat), f[k2] && flabel(k2, f[k2]), reg && v('region', reg)].filter(Boolean).join(', ')
  share(t(cat === 'auto' ? 'share_deal' : 'share_ask', what, money(q(a, .5)), count(a.length, cat === 'auto' ? 'deals' : 'found')), url('prices', f))
}
