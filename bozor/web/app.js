{
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const tg = window.Telegram?.WebApp;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('bozor.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('bozor.' + k, JSON.stringify(v)); } catch {} },
};

const T = {
  uz: {
    all: 'Hammasi', auto: 'Avto', phone: 'Telefon', rent: 'Ijara', home: 'Uy-joy', things: 'Buyumlar',
    feed: 'Bozor', prices: 'Narxlar', saved: 'Saqlangan', add: 'E’lon berish', find: 'Cobalt 2022, iPhone 13…', filter: 'Filtr',
    found: n => `${n} ta e’lon`, more: 'Yana ko‘rsatish', none: 'Hech narsa topilmadi. Filtrni yumshating.', nosaved: 'Hali hech narsa saqlanmagan. E’lonni oching va «Saqlash»ni bosing.',
    low: p => `Sotilgan narxdan ${p}% arzon`, mid: 'Sotilgan narx atrofida', high: p => `Sotilgan narxdan ${p}% qimmat`,
    from: 'Narx, $ dan', to: 'Narx, $ gacha', region: 'Viloyat', any: 'Farqi yo‘q', sort: 'Saralash', s_new: 'Avval yangilari', s_cheap: 'Avval arzonlari', s_deal: 'Avval foydalilari',
    show: 'Ko‘rsatish', reset: 'Tozalash', open: 'Telegramda ochish', save: 'Saqlash', unsave: 'Saqlangan', share: 'Ulashish', copied: 'Nusxa olindi', nocopy: 'Nusxa olib bo‘lmadi',
    km: 'km', nophoto: 'Rasm Telegramda', contact: 'Sotuvchi kontakti asl e’londa.',
    ptitle: 'Aslida qanchaga sotilyapti?', pnote: (n, d) => `E’londagi narx emas, kanallarda yozilgan ${n} ta naqd savdo. ${d} holatiga.`,
    model: 'Model', year: 'Yil', yours: 'Sizning narxingiz, $', median: n => `odatiy savdo narxi, ${n} ta savdo`, wide: 'qo‘shni yillar bilan', few: 'Bu yil bo‘yicha savdolar kam. Boshqa yilni tanlang.',
    half: 'Savdolarning yarmi shu oraliqda', bargain: p => `Odatda e’londagi narxdan ${p}% tushishadi.`, last: 'So‘nggi savdolar', asked: 'so‘ragan', sold: 'sotildi',
    checkmine: 'Mening mashinam narxini ulashish', live: 'Shu model e’lonlari', sharetext: (m, y, p) => `${m} ${y} aslida odatda ${p} ga sotilyapti. Seniki qancha turadi?`,
    atitle: 'E’lon tayyorlash', what: 'Nima sotasiz?', mileage: 'Yurgani, km', price: 'Narxi, $', about: 'Holati haqida', city: 'Shahar yoki tuman', make: 'Matnni nusxalash', preview: 'E’lon matni',
    hint: (a, b) => `Bunday mashinalar odatda ${a} – ${b} ga sotiladi.`, proto: 'Prototip: e’lonni bot ulangandan keyin shu yerdan joylash mumkin bo‘ladi. Hozircha matnni nusxalab oling.', err: 'Ma’lumot yuklanmadi. Sahifani yangilang.',
  },
  ru: {
    all: 'Всё', auto: 'Авто', phone: 'Телефоны', rent: 'Аренда', home: 'Жильё', things: 'Вещи',
    feed: 'Базар', prices: 'Цены', saved: 'Избранное', add: 'Подать', find: 'Cobalt 2022, iPhone 13…', filter: 'Фильтр',
    found: n => `Объявлений: ${n}`, more: 'Показать ещё', none: 'Ничего не нашлось. Ослабьте фильтр.', nosaved: 'Пока пусто. Откройте объявление и нажмите «Сохранить».',
    low: p => `На ${p}% ниже продаж`, mid: 'На уровне продаж', high: p => `На ${p}% выше продаж`,
    from: 'Цена от, $', to: 'Цена до, $', region: 'Область', any: 'Любая', sort: 'Порядок', s_new: 'Сначала новые', s_cheap: 'Сначала дешёвые', s_deal: 'Сначала выгодные',
    show: 'Показать', reset: 'Сбросить', open: 'Открыть в Telegram', save: 'Сохранить', unsave: 'Сохранено', share: 'Поделиться', copied: 'Скопировано', nocopy: 'Не удалось скопировать',
    km: 'км', nophoto: 'Фото в Telegram', contact: 'Контакт продавца в исходном объявлении.',
    ptitle: 'За сколько реально продают?', pnote: (n, d) => `Не цены из объявлений, а ${n} продаж за наличные, отмеченных в каналах. На ${d}.`,
    model: 'Модель', year: 'Год', yours: 'Ваша цена, $', median: n => `обычная цена сделки, продаж: ${n}`, wide: 'с соседними годами', few: 'За этот год продаж мало. Выберите другой.',
    half: 'Половина продаж в этом диапазоне', bargain: p => `Обычно уступают ${p}% от цены в объявлении.`, last: 'Последние продажи', asked: 'просили', sold: 'продали',
    checkmine: 'Поделиться этой ценой', live: 'Объявления этой модели', sharetext: (m, y, p) => `${m} ${y} обычно продают за ${p}. А сколько стоит твоя?`,
    atitle: 'Подготовить объявление', what: 'Что продаёте?', mileage: 'Пробег, км', price: 'Цена, $', about: 'О состоянии', city: 'Город или район', make: 'Скопировать текст', preview: 'Текст объявления',
    hint: (a, b) => `Такие обычно уходят за ${a} – ${b}.`, proto: 'Прототип: публиковать отсюда можно будет, когда подключим бота. Пока скопируйте текст.', err: 'Данные не загрузились. Обновите страницу.',
  },
};
const REG = { 'Ташкент': 'Toshkent', 'Андижан': 'Andijon', 'Наманган': 'Namangan', 'Фергана': 'Farg‘ona', 'Бухара': 'Buxoro', 'Самарканд': 'Samarqand', 'Кашкадарья': 'Qashqadaryo', 'Сурхандарья': 'Surxondaryo', 'Хорезм': 'Xorazm', 'Джизак': 'Jizzax', 'Навои': 'Navoiy', 'Сырдарья': 'Sirdaryo', 'Каракалпакстан': 'Qoraqalpog‘iston' };
const CATS = ['all', 'auto', 'phone', 'rent', 'home', 'things'];
const ICON = {
  feed: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0"/>',
  prices: '<path d="M3 12V4h8l10 10-8 7z"/><circle cx="7.5" cy="8.5" r="1"/>',
  saved: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
};

const userLang = tg?.initDataUnsafe?.user?.language_code || navigator.language || 'uz';
let lang = store.get('lang', /^ru/.test(userLang) ? 'ru' : 'uz');
let L = [], S = [], meta = {}, M = {};
const st = { tab: 'feed', cat: 'all', q: '', from: '', to: '', reg: '', sort: 'new', n: 40, model: store.get('model', 'Cobalt'), year: store.get('year', 2022), mine: '', ad: store.get('ad', {}) };
let saved = new Set(store.get('saved', []));
const t = k => T[lang][k];
const usd = v => Math.round(v).toLocaleString('ru-RU').replace(/\s/g, ' ') + ' $';
const reg = r => r ? (lang === 'uz' ? REG[r] || r : r) : '';
const day = d => { const [y, m, x] = d.slice(0, 10).split('-'); return `${x}.${m}.${y.slice(2)}`; };
const q = (a, p) => { const i = (a.length - 1) * p, f = Math.floor(i); return a[f] + ((a[f + 1] ?? a[f]) - a[f]) * (i - f); };

// Рынок: медиана реальных продаж той же модели и года; если их меньше пяти, добавляем соседние годы.
function market(model, year) {
  if (['Chery', 'Kia', 'Hyundai', 'BYD'].includes(model)) return null; // марка целиком: модели внутри несравнимы
  const key = model + year;
  if (key in M) return M[key];
  let rows = S.filter(s => s.model === model && s.year === +year), wide = false;
  if (rows.length < 5) { rows = S.filter(s => s.model === model && Math.abs(s.year - year) <= 1 && s.year); wide = true; }
  if (rows.length < 5) return M[key] = null;
  const p = rows.map(r => r.got).sort((a, b) => a - b);
  const cut = rows.filter(r => r.price).map(r => 1 - r.got / r.price).sort((a, b) => a - b);
  return M[key] = { rows, wide, n: p.length, med: q(p, .5), a: q(p, .25), b: q(p, .75), min: p[0], max: p.at(-1), cut: cut.length >= 5 ? q(cut, .5) : null };
}
const gap = c => { const m = c.cat === 'auto' && c.model && c.year ? market(c.model, c.year) : null; return m && c.price / m.med > .65 ? c.price / m.med - 1 : null; };
function fair(c) {
  const g = gap(c); if (g == null) return '';
  const p = Math.round(Math.abs(g) * 100);
  return p <= 5 ? `<span class="fair mid">${t('mid')}</span>` : g < 0 ? `<span class="fair lo">${t('low')(p)}</span>` : `<span class="fair hi">${t('high')(p)}</span>`;
}
const name = c => esc(c.title) + (c.year ? ', ' + c.year : '');
// tile = [лист, столбец, строка] в листе 5×8; без него берём фото прямо из Telegram CDN
const img = c => c.tile ? `<i style="background-image:url(data/sheet${+c.tile[0]}.jpg);background-position:${+c.tile[1] * 25}% ${+c.tile[2] / 7 * 100}%"></i>` : c.photo ? `<img src="${esc(c.photo)}" alt="" loading="lazy" onerror="this.remove()">` : '';
const pic = c => `<span class="pic">${t('nophoto')}${img(c)}<span class="tag">${usd(c.price)}</span></span>`;
const card = c => `<button class="card" type="button" data-id="${esc(c.id)}">${pic(c)}<b>${name(c)}</b>${fair(c)}<small>${[c.km ? c.km.toLocaleString('ru-RU') + ' ' + t('km') : '', esc(reg(c.region)), day(c.date)].filter(Boolean).join(' · ')}</small></button>`;

const CY = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'j',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'x',ч:'ch',ш:'sh',қ:'q',ғ:'g',ў:'o',ҳ:'h',э:'e',ы:'i',ю:'yu',я:'ya',ь:'',ъ:'',ё:'yo',ц:'ts' };
const norm = s => s.toLowerCase().replace(/[а-яёқғўҳ]/g, c => CY[c] ?? c).replace(/[ʻʼ’‘`']/g, '').replace(/kobalt/g, 'cobalt').replace(/jentra/g, 'gentra').replace(/ayfon/g, 'iphone').replace(/lasetti/g, 'lacetti').replace(/neksiya/g, 'nexia');
function list() {
  const w = norm(st.q).split(/\s+/).filter(Boolean);
  const r = L.filter(c => (st.cat === 'all' || c.cat === st.cat) && (!st.from || c.price >= +st.from) && (!st.to || c.price <= +st.to) && (!st.reg || c.region === st.reg) && w.every(x => c.k.includes(x)));
  if (st.sort === 'cheap') r.sort((a, b) => a.price - b.price);
  if (st.sort === 'deal') return r.map(c => [gap(c), c]).filter(x => x[0] != null).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return r;
}

const view = {
  feed() {
    const r = list();
    return `<p class="note">${t('found')(r.length)}</p>` + (r.length ? `<div class="grid">${r.slice(0, st.n).map(card).join('')}</div>${r.length > st.n ? `<button id="more" class="btn alt" type="button">${t('more')}</button>` : ''}` : `<p>${t('none')}</p>`);
  },
  saved() {
    const r = L.filter(c => saved.has(c.id));
    return r.length ? `<div class="grid">${r.map(card).join('')}</div>` : `<p>${t('nosaved')}</p>`;
  },
  prices() {
    const cnt = {}; S.forEach(s => { if (s.year) (cnt[s.model] ??= {})[s.year] = 1; });
    const models = Object.keys(cnt).filter(m => Object.keys(cnt[m]).some(y => market(m, y))).sort();
    if (!models.includes(st.model)) st.model = models[0];
    const years = Object.keys(cnt[st.model]).filter(y => market(st.model, y)).sort((a, b) => b - a);
    if (!years.includes(String(st.year))) st.year = years[0];
    const m = market(st.model, st.year), opt = (a, v) => a.map(x => `<option${String(x) === String(v) ? ' selected' : ''}>${esc(x)}</option>`).join('');
    const rows = [...m.rows].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
    return `<div class="two"><section class="stack-y"><h2>${t('ptitle')}</h2><p class="meta">${t('pnote')(S.length, day(meta.updated))}</p>
      <div class="row"><label>${t('model')}<select id="pm">${opt(models, st.model)}</select></label><label>${t('year')}<select id="py">${opt(years, st.year)}</select></label></div>
      <div class="price"><div><div class="big">${usd(m.med)}</div><span class="meta">${t('median')(m.n)}${m.wide ? ', ' + t('wide') : ''}</span></div>${scale(m, +st.mine)}<p class="meta" style="margin:0">${t('half')}: ${usd(m.a)} – ${usd(m.b)}.${m.cut != null ? ' ' + t('bargain')((m.cut * 100).toFixed(1).replace('.', ',')) : ''}</p></div>
      <label>${t('yours')}<input id="mine" inputmode="numeric" value="${esc(st.mine)}"></label>
      <button class="btn" type="button" id="pshare">${t('checkmine')}</button><button class="btn alt" type="button" id="plive">${t('live')}</button></section>
      <section><h3>${t('last')}</h3>${rows.map(s => `<a class="sale" href="https://t.me/${esc(s.id)}"><span>${esc(s.model)}, ${s.year}</span><strong>${usd(s.got)}</strong><small>${[day(s.date), s.km ? s.km.toLocaleString('ru-RU') + ' ' + t('km') : '', esc(reg(s.region))].filter(Boolean).join(' · ')}</small>${s.price ? `<s>${usd(s.price)}</s>` : '<span></span>'}</a>`).join('')}</section></div>`;
  },
  add() {
    const a = st.ad, f = (id, l, x = '') => `<label>${l}<input id="${id}" value="${esc(a[id])}" ${x}></label>`;
    return `<div class="two"><section class="stack-y"><h2>${t('atitle')}</h2>${f('a_what', t('what'), 'placeholder="Cobalt"')}<div class="row">${f('a_year', t('year'), 'inputmode="numeric"')}${f('a_km', t('mileage'), 'inputmode="numeric"')}</div>${f('a_price', t('price'), 'inputmode="numeric"')}${f('a_city', t('city'))}<label>${t('about')}<textarea id="a_about">${esc(a.a_about)}</textarea></label></section>
      <section class="stack-y"><h3>${t('preview')}</h3><div class="price"><div class="txt" id="a_out"></div></div><p id="a_hint" class="fair lo" style="margin:0"></p><button class="btn" type="button" id="a_copy">${t('make')}</button><p class="meta" style="margin:0">${t('proto')}</p></section></div>`;
  },
};
function scale(m, mine) {
  const lo = Math.min(m.min, mine || m.min), hi = Math.max(m.max, mine || m.max), x = v => ((v - lo) / (hi - lo || 1) * 100).toFixed(1) + '%';
  return `<div class="scale"><i style="left:${x(m.a)};width:${((m.b - m.a) / (hi - lo || 1) * 100).toFixed(1)}%"></i>${m.rows.map(r => `<u style="left:${x(r.got)}"></u>`).join('')}${mine ? `<em style="left:${x(mine)}"></em>` : ''}<span style="left:0">${usd(lo)}</span><span class="r" style="left:100%">${usd(hi)}</span></div>`;
}
const adText = () => { const a = st.ad; return [[a.a_what, a.a_year].filter(Boolean).join(', '), a.a_km && `${t('mileage').split(',')[0]}: ${a.a_km} ${t('km')}`, a.a_about, a.a_price && `${t('price').split(',')[0]}: ${a.a_price} $`, a.a_city].filter(Boolean).join('\n') || '…'; };
function adPreview() {
  $('#a_out').textContent = adText();
  const model = [...new Set(S.map(s => s.model))].find(m => norm(m) === norm(st.ad.a_what || '').trim()), m = model && st.ad.a_year ? market(model, +st.ad.a_year) : null;
  $('#a_hint').textContent = m ? t('hint')(usd(m.a), usd(m.b)) : '';
}

function draw(keep) {
  document.documentElement.lang = lang;
  $('#lang').textContent = lang === 'uz' ? 'Русский' : 'O‘zbekcha';
  $('#q').placeholder = t('find'); $('#q').setAttribute('aria-label', t('find'));
  $('#filt').textContent = t('filter'); $('#filt').className = st.from || st.to || st.reg || st.sort !== 'new' ? 'on' : '';
  $('#find').hidden = $('#cats').hidden = st.tab !== 'feed';
  $('#cats').innerHTML = CATS.map(c => `<button type="button" data-cat="${c}" aria-pressed="${c === st.cat}">${t(c)}</button>`).join('');
  $('#tabs').innerHTML = Object.keys(ICON).map(k => `<button type="button" data-tab="${k}"${k === st.tab ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${t(k)}</button>`).join('');
  $('#main').innerHTML = view[st.tab]();
  if (st.tab === 'add') adPreview();
  if (!keep) scrollTo(0, 0);
}
let timer;
function toast(s) { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => e.classList.remove('on'), 1800); }
const copy = s => (navigator.clipboard?.writeText(s) ?? Promise.reject()).then(() => toast(t('copied')), () => toast(t('nocopy')));
function share(text, url) {
  if (tg?.openTelegramLink && tg.initData) tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url || 'https://t.me')}&text=${encodeURIComponent(text)}`);
  else copy(text + (url ? '\n' + url : ''));
}
const sheet = $('#sheet'), X = '<div class="x"><button type="button" data-x aria-label="×">×</button></div>';
function openSheet(html) { sheet.innerHTML = X + html; sheet.showModal(); sheet.scrollTop = 0; }
function item(c) {
  const m = c.cat === 'auto' && c.model && c.year ? market(c.model, c.year) : null, url = 'https://t.me/' + c.id;
  openSheet(`${pic(c)}<div class="in"><h2>${name(c)}</h2><span class="meta">${[c.km ? c.km.toLocaleString('ru-RU') + ' ' + t('km') : '', esc(reg(c.region)), day(c.date), '@' + esc(c.id.split('/')[0])].filter(Boolean).join(' · ')}</span>
    ${m ? `<div class="price"><div>${fair(c)}<span class="meta">${usd(m.med)}, ${t('median')(m.n)}${m.wide ? ', ' + t('wide') : ''}</span></div>${scale(m, c.price)}</div>` : ''}
    <p class="txt">${esc(c.text)}</p><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${t('open')}</a><p class="meta">${t('contact')}</p>
    <div class="row"><button class="btn alt" type="button" data-save="${esc(c.id)}">${t(saved.has(c.id) ? 'unsave' : 'save')}</button><button class="btn alt" type="button" data-share="${esc(c.id)}">${t('share')}</button></div></div>`);
}
function filters() {
  const o = (v, l, s) => `<option value="${esc(v)}"${v === s ? ' selected' : ''}>${esc(l)}</option>`;
  openSheet(`<form class="in" id="ff"><h2>${t('filter')}</h2><div class="row"><label>${t('from')}<input id="f_from" inputmode="numeric" value="${esc(st.from)}"></label><label>${t('to')}<input id="f_to" inputmode="numeric" value="${esc(st.to)}"></label></div>
    <label>${t('region')}<select id="f_reg">${o('', t('any'), st.reg)}${Object.keys(REG).map(r => o(r, reg(r), st.reg)).join('')}</select></label><label>${t('sort')}<select id="f_sort">${['new', 'cheap', 'deal'].map(s => o(s, t('s_' + s), st.sort)).join('')}</select></label>
    <button class="btn">${t('show')}</button><button class="btn alt" type="button" id="f_reset">${t('reset')}</button></form>`);
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (e.target === sheet) return sheet.close(); if (!b) return;
  const d = b.dataset, c = L.find(x => x.id === (d.id || d.share));
  if ('x' in d) sheet.close();
  else if (d.tab) { st.tab = d.tab; draw(); }
  else if (d.cat) { st.cat = d.cat; st.n = 40; draw(); $(`[data-cat=${d.cat}]`).scrollIntoView({ inline: 'center', block: 'nearest' }); }
  else if (d.id) item(c);
  else if (d.save) { saved.has(d.save) ? saved.delete(d.save) : saved.add(d.save); store.set('saved', [...saved]); b.textContent = t(saved.has(d.save) ? 'unsave' : 'save'); if (st.tab === 'saved') draw(1); }
  else if (d.share) share(`${c.title}${c.year ? ', ' + c.year : ''}: ${usd(c.price)}`, 'https://t.me/' + c.id);
  else if (b.id === 'lang') { lang = lang === 'uz' ? 'ru' : 'uz'; store.set('lang', lang); draw(1); }
  else if (b.id === 'more') { st.n += 40; draw(1); }
  else if (b.id === 'filt') filters();
  else if (b.id === 'f_reset') { Object.assign(st, { from: '', to: '', reg: '', sort: 'new', n: 40 }); sheet.close(); draw(); }
  else if (b.id === 'pshare') share(t('sharetext')(st.model, st.year, usd(market(st.model, st.year).med)));
  else if (b.id === 'plive') { Object.assign(st, { tab: 'feed', cat: 'auto', q: st.model, from: '', to: '', reg: '', sort: 'new', n: 40 }); $('#q').value = st.model; draw(); }
  else if (b.id === 'a_copy') copy(adText());
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'ff') { const v = i => $('#' + i).value.replace(/[^\d]/g, ''); Object.assign(st, { from: v('f_from'), to: v('f_to'), reg: $('#f_reg').value, sort: $('#f_sort').value, n: 40 }); sheet.close(); draw(); }
  else $('#q').blur();
});
let wait;
document.addEventListener('input', e => {
  const i = e.target.id;
  if (i === 'q') { clearTimeout(wait); wait = setTimeout(() => { st.q = e.target.value; st.n = 40; draw(); }, 180); }
  if (i.startsWith('a_')) { st.ad[i] = e.target.value; store.set('ad', st.ad); adPreview(); }
});
document.addEventListener('change', e => {
  const i = e.target.id, v = e.target.value;
  if (i === 'pm') st.model = v; else if (i === 'py') st.year = +v; else if (i === 'mine') st.mine = v.replace(/\D/g, ''); else return;
  store.set('model', st.model); store.set('year', st.year); draw(1);
});
addEventListener('claude:export', e => e.detail.setRows('.grid', L.map(c => ({ title: c.title, year: c.year, price: c.price, km: c.km, region: c.region, date: c.date, link: 'https://t.me/' + c.id }))));

const load = f => fetch('data/' + f).then(r => { if (!r.ok) throw Error(f); return r.json(); });
Promise.all(['listings.json', 'sales.json', 'meta.json'].map(load)).then(([a, b, m]) => {
  L = a; S = b; meta = m; L.forEach(c => c.k = norm([c.title, c.year, c.text, c.region].join(' ')));
  tg?.ready?.(); tg?.expand?.(); draw();
}).catch(err => { console.error(err); $('#main').innerHTML = `<p>${t('err')}</p>`; });
}
