// Пост Telegram -> объявление. Один файл для сервера (Deno) и тестов (Node), без зависимостей.
const CYR = {}
'а a б b в v г g д d е e з z и i й y к k л l м m н n о o п p р r с s т t у u ф f х x ц ts э e қ q ғ g ў o ҳ h ы i ё yo ж j ч ch ш sh щ sh ю yu я ya'
  .split(' ').forEach((c, i, a) => { if (i % 2 === 0) CYR[c] = a[i + 1] })
CYR['ъ'] = CYR['ь'] = ''
const ALT = { ş: 'sh', ç: 'ch', ö: 'o', õ: 'o', ğ: 'g', ĝ: 'g' }
export const lat = s => s.toLowerCase().replace(/[ʻʼ’‘`'´]/g, '').replace(/[а-яёқғўҳ]/g, c => CYR[c] ?? c).replace(/[şçöõğĝ]/g, c => ALT[c])

const MODELS = [ // порядок важен: частное раньше общего
  ['Nexia 3', /ne(?:x|ks)i?y?a\W{0,3}(3|r3)\b|\br3\b/], ['Nexia 2', /ne(?:x|ks)i?y?a\W{0,3}2\b/], ['Nexia', /ne(?:x|ks)i?y?a/],
  ['Gentra', /[gj]ent[iy]?ra/], ['Lacetti', /la[cs]+et+i|lachet+i/], ['Cobalt', /cobalt|kobalt/], ['Spark', /spark/], ['Matiz', /matiz/],
  ['Damas', /damas/], ['Labo', /\blabo\b/], ['Malibu 2', /malibu\W{0,3}(2|xl)\b/], ['Malibu', /malibu(?!\s*(bar|rul))/], ['Onix', /onix|oniks/],
  ['Tracker 2', /(tracker|trekker|treker)\W{0,3}2\b/], ['Tracker', /tracker|treker|trekker/], ['Monza', /monza/], ['Captiva', /captiva|kaptiva/],
  ['Orlando', /orlando/], ['Equinox', /equinox/], ['Epica', /epica|epika/], ['Tahoe', /tahoe/], ['Traverse', /travers/], ['Tico', /\btico\b|\btiko\b/],
  ['BYD', /\bbyd\b|\bbid\b/], ['Li Auto', /li xiang|\bli auto/], ['Kia', /\bkia\b|\bk5\b|sportage|sorento/], ['Hyundai', /hyundai|xyunday|elantra|sonata|tucson/], ['Chery', /chery|cheri\b|tiggo/],
  ['Haval', /haval/], ['Mercedes-Benz', /mers[ei]des|mercedes/], ['BMW', /\bbmw\b/], ['Toyota', /toyota|camry|prado/], ['Opel', /\bopel\b/], ['Audi', /\baudi\b/],
  ['Lada', /\blada\b|jiguli|\bvaz|\bniva\b|priora|largus|\b210\d\b|\b211\d\b/],
]
const REGIONS = [
  ['andijon', /andijon|asaka|shahrixon|xojaobod|marhamat|oltinkul|oltinkol|izboskan|paxtaobod|qurgontepa|kurgontepa/],
  ['namangan', /namangan|chust|kosonsoy|uychi|norin|turakurgon|toraqorgon|chortoq|uchqorgon|uchkurgon|mingbuloq|yangiqorgon/],
  ['fargona', /far.?gona|margilon|qoqon|kukon|uchkuprik|\bquva\b|rishton|oltiariq|oltariq|bogdod|beshariq|quvasoy/],
  ['buxoro', /buxoro|gijduvon|vobkent|shofirkon|\bkogon|\bolot\b|jondor|romitan|peshku/], ['samarqand', /samarqand|samarkand|urgut|kattaqorgon|jomboy/],
  ['qashqadaryo', /qashqadaryo|kashkadaryo|qarshi|karshi|shahrisabz|kitob tum/], ['surxondaryo', /surxon|termiz|denov/],
  ['xorazm', /xorazm|urganch|\bxiva\b/], ['jizzax', /jizzax|gallaorol/], ['navoiy', /navoi/], ['sirdaryo', /sirdaryo|guliston|yangiyer/],
  ['qoraqalpoq', /nukus|qoraqalpoq/],
  ['toshkent', /toshkent|tashkent|chilonzor|chilanzar|yunusobod|sergeli|yakkasaroy|uchtepa|yashnobod|yashnabod|olmazor|mirzo ulug|malika|chirchiq|angren|sunnat|farhod bozor/],
]
// область канала: если в тексте места нет
const HOME = [['namangan', /namangan/], ['andijon', /andijon|shahrixon/], ['fargona', /fargona/], ['buxoro', /buxoro/], ['sirdaryo', /guliston/], ['jizzax', /jizzax/], ['xorazm', /urganch/], ['surxondaryo', /denov/], ['toshkent', /toshkent|maklersiz/]]

const SOLD = /\bsotildi\b|\bsotilibdi\b|\bsotilgan\b|\bberildi\b|\btopshirildi\b/
const CREDIT = /variant|variyant|varyant|kredit|bolib|bulib|muddatli|borga|bosh|\boyga|\boy\b|\bbank/ // в строке «продано» это взнос, а не цена
const LOAN = /tay+\w*r kredit(?!ga)|krediti (bor|qol)|qolgan\w*( \S+){0,2} kredit/ // машина с чужим кредитом: просят взнос, остальное доплачивать банку
const SHARE = /sherik|sherig|har bir (qiz|kishi|bola|odam|yigit)|kishi boshi|spalniga|zal uchun|ega?si bilan yash|xozay?i?ka bilan|\d\s*(ta\s*)?(yaxshi |yahshi )?(qiz|yigit|bola|kishi)\w*\s*(kerak|olinadi|ga joy)/ // место, а не вся квартира
const SELL = /sot[iu]?ladi|sotuv|narx|puli\b|ijara|\$|sena|prod|💰|💵|💸/
const NO = /yoq|yuq|yo\s*q|\byoq?\b|\bnet\b|\byu\b|❌|\bbez\b|emas/
const N = '(\\d{1,4}(?:[ .,]\\d{3})+|\\d+(?:[.,]\\d+)?)'
const num = s => /^\d{1,4}([ .,]\d{3})+$/.test(s = s.trim()) ? +s.replace(/[ .,]/g, '') : +s.replace(',', '.')

const RE = {
  usd: new RegExp(N + '\\s*(?:\\$|💲|u\\.?e\\b|dollar|dolor)'), usd2: new RegExp('\\$\\s*' + N), fruit: new RegExp(N + '\\s*(?:🍋|🍏|🍎)'),
  mln: new RegExp(N + '\\s*(?:mln|mil|ml\\b|млн|m\\b)\\D{0,4}(\\d{3}(?!\\d))?'), ming: new RegExp(N + '\\s*(?:ming|min\\b)'), yuz: /\b(\d)\s*yuz\b/,
  som: /(\d{1,4}(?:[ .,]\d{3})+|\d{5,})\s*(?:som|sum)?/, km: new RegExp('(?:probeg|yurgan)\\D{0,14}' + N),
}
/** Первая внятная цена в строке: {usd} или {som}. «59 000🍋» у маклеров это доллары, «24🍋» это миллионы. */
export function money(s) {
  let m
  if ((m = s.match(RE.usd) || s.match(RE.usd2))) return { usd: num(m[1]) }
  if ((m = s.match(RE.fruit))) return num(m[1]) >= 100 ? { usd: num(m[1]) } : { som: num(m[1]) * 1e6 }
  if ((m = s.match(RE.mln))) return { som: num(m[1]) * 1e6 + (m[2] ? m[2] * 1e3 : 0) }
  if ((m = s.match(RE.ming))) return { som: num(m[1]) * 1e3 }
  if ((m = s.match(RE.yuz))) return { som: m[1] * 1e5 }
  if ((m = s.match(RE.som)) && num(m[1]) >= 5e4) return { som: num(m[1]) }
  return null
}

const TEL = /(?<!\d)(?:\+?\s*998)?[\s().-]*(20|33|50|55|6[1-9]|7\d|8[78]|9\d)[\s().-]*(\d{3})[\s.-]*(\d{2})[\s.-]*(\d{2})(?!\d)/
const TELS = new RegExp(TEL.source, 'g')
/** Описание без контактов, рекламы канала и эмодзи. */
export function clean(t) {
  t = t.replace(/https?:\/\/\S+|t\.me\/\S+|@\w+/g, '').replace(/\+?\s*998[\d\s().-]{8,}\d/g, '').replace(TELS, '')
    .replace(/(?:\+?\d[ ().-]*){9,}/g, m => /^\d{1,3}([ .]\d{3}){2,3}\s*$/.test(m) ? m : '')
  return t.split('\n').map(l => l.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u20E3\u200D•▪️🔸🔹]/gu, '').replace(/#(\w|[а-яёқғўҳ])/gi, '$1').replace(/_/g, ' ').replace(/[ \t]+/g, ' ').trim())
    .filter(l => /[\p{L}\d]/u.test(l) && !/^\W*(tel|telefon|nomer|telegram|chat|тел|номер|kanal|канал|instagram|murojat|murojaat|boglanish|bog.lanish)[\p{L}]*( raqam\w*| uchun)*( tel)?\W*$/iu.test(l)
      && !/admin|админ|zaklad|заклад|zalok|e.?lon berish|e.?lon joy|эълон бериш|эълон жой|obuna bo|обуна бў|reklama|реклама|mashina bozori|машина бозори|oldindan to|gruppasi|rasmiy|каналга аъзо|каналига аъзо/i.test(l))
    .join('\n').slice(0, 700)
}

const COLORS = [['white', /\boq\b|bel[iy]y|beliy|white/], ['grey', /mokr|asfalt|kulrang|kul rang|seri?y|grey|gray|delfin|grafit/], ['black', /qora|chorn|chern|black|tyomn|temn/], ['silver', /kumush|serebr|silver/], ['blue', /\bkok|kuk\b|sin[iy]y|golub|blue|xavo rang/], ['red', /qizil|krasn|\bred\b|vishn/], ['green', /yashil|zelen|green/], ['gold', /tilla|gold|sariq|bej\b/], ['brown', /jigar|korichn/], ['pink', /pushti|roz[ao]v|pink/], ['purple', /binafsha|siren|purple|fiolet/]]
const pick = (list, s) => (list.find(([, r]) => r.test(s)) || [])[0]
const line = (L, r) => L.find(x => r.test(x))
const yes = (s, r) => { const m = s && s.match(r); return m ? !NO.test(s.slice(m.index, m.index + m[0].length + 26)) : undefined }

function phoneTitle(l) {
  let m = l.match(/i?phone\s*:?\s*(air|se|x[sr]?(?![a-z])|\d{1,2}e?(?!\d))\W*(pro)?\W*(maks|max|promax|plus|mini)?/) || l.match(/\b(1[1-7])\s*(pro)\s*(maks|max|promax)?/)
  if (m) {
    const size = { maks: 'Max', max: 'Max', promax: 'Pro Max', plus: 'Plus', mini: 'Mini' }[m[3]]
    const b = /^[xs]/.test(m[1]) ? m[1].toUpperCase() : m[1] === 'air' ? 'Air' : m[1]
    if (/^\d+$/.test(b) && (+b < 5 || +b > 18)) return null
    return ['iPhone', b, m[2] && !/^Pro/.test(size || '') && 'Pro', size].filter(Boolean).join(' ')
  }
  const head = l.split('\n').slice(0, 4).join(' ')
  if ((m = head.match(/\b(samsung|redmi|xiaomi|xiomi|poco|honor|vivo|oppo|realme|infinix|tecno|huawei|galaxy)\b((?:\s*[a-z]{0,6}\s?\d{0,3}[a-z+]{0,2}\b){1,3})/))) {
    const tail = m[2].replace(/\b(sotiladi|xotira\w*|holat\w*|telefon\w*|gb|rang\w*|ram|yangi|ideal|\d+gb|aybi|dakum\w*|karob\w*|narx\w*)\b.*/, '').replace(/\s+\d$/, '').trim()
    const brand = { xiomi: 'Xiaomi', galaxy: 'Samsung Galaxy', poco: 'Poco', vivo: 'Vivo', oppo: 'Oppo' }[m[1]] || m[1][0].toUpperCase() + m[1].slice(1)
    return (brand + ' ' + tail.replace(/\b\w/g, c => c.toUpperCase())).trim().slice(0, 34)
  }
  return (m = head.match(/\b([as]\d{2}(?:\s?ultra|\s?fe|\+)?)\b/)) ? 'Samsung ' + m[1].toUpperCase() : null
}

const JUNK = /sot[iu]?ladi+|sotuvda|сотилади|сотувда|продается|продаётся|срочно|srochn[ao]|зудлик билан|zudlik bilan|aksiya|diqqat|даққат|диққат|#|arzon\w*|арзон/gi
function title(text) {
  for (const raw of text.split('\n').slice(0, 5)) {
    const s = raw.replace(/_/g, ' ').replace(JUNK, ' ').replace(/https?:\S+|@\w+/g, '').replace(/[^\p{L}\p{N}\s,.()/"+-]/gu, ' ').replace(/\s+/g, ' ').replace(/^[\s,.-]+|[\s,.-]+$/g, '')
    if (/\p{L}{3}/u.test(s) && !/^(assal|асс?ал|narx|нарх|tel|тел|murojaa?t|yangi$|xolati|holati|manzil)/i.test(s) && !TEL.test(s)) return s.length > 60 ? s.slice(0, 60).replace(/\s\S*$/, '') + '…' : s
  }
  return null
}

/** Каналы «всё подряд»: раскладываем по словам. */
function sort(l, cat) {
  const head = l.split('\n').slice(0, 5).join('\n')
  if (cat === 'auto' && /\bdisk|balon sot|\bshina|zapchast|ehtiyot qism/.test(l.split('\n').slice(0, 3).join(' ')) && !/yili/.test(l)) return 'things'
  if (!['things', 'moto', 'home'].includes(cat)) return cat
  if (/vakansi|ishga taklif|ishga olamiz|xodim kerak|ishchi kerak|maosh/.test(l)) return 'job'
  if (MODELS.some(([, r]) => r.test(head)) && /yili|probeg|yurgan|kraska|pozits/.test(l)) return 'auto'
  if (cat !== 'things') return cat
  if (/iphone|telefon nomi|samsung (galaxy )?[as]\d|redmi|imey/.test(head)) return 'phone'
  if (/noutbuk|notebook|laptop|kompyuter sot|macbook|videokarta/.test(l)) return 'pc'
  if (/\b(kvartira|kvartera|hovli|xovli|uchastka|uchaska|kotej|dacha|xonadon|dokon)|sotix|\buy sotiladi|\bxona(li)?\b/.test(head) && !/mebel|divan|shkaf/.test(head)) return 'home'
  if (/\b(sigir|qoy|qoyla?r|q[ou]chqor|qozi|echki|buzoq|buqa|tana|ot sotiladi|tovuq|xoroz)\b/.test(head)) return 'farm'
  if (/\b(alabay|kuchuk|mushuk|kaptar|totiqush|ovcharka|itcha)\b/.test(head)) return 'pets'
  return 'things'
}

const LIM = { auto: [300, 150000], truck: [500, 300000], moto: [100, 40000], phone: [15, 3000], pc: [30, 6000], home: [3000, 2e6], rent: [30, 5000], things: [2, 8000], pets: [3, 5000], farm: [3, 20000], job: [40, 5000] }

/** p = {post, date, views, text, photos}; hint = рубрика канала. null: это не объявление. */
export function parse(p, hint, rate = 12000) {
  const text = p.text || ''
  if (text.length < 25) return null
  const l = lat(text), L = l.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean)
  let cat = sort(l, hint)
  const sold = SOLD.test(l), a = {}
  if (cat !== 'job' && !SELL.test(l) && !sold && !(cat === 'things' && L.some(money))) return null
  if (/oyiga atigi|chegirma|texnomart|do.?konlarimiz/.test(l) && cat !== 'job') return null
  if (/\bklinika|\boperatsiya|\bstavkada|shifokor|konsultatsiya bepul|epilyats|kargo|1xbet|\bstavka/.test(l) && cat !== 'job') return null

  const usd = v => v && (v.usd ?? v.som / rate)
  let ask = null, got = null, credit = false
  for (const x of L) {
    if (SOLD.test(x)) { got ||= money(x); credit ||= CREDIT.test(x) }
    else if (!ask && /narx|💰|💵|💸|🍋|sena\b|💲|\bpuli\b|maosh|oylik|ish haqi|zarplat|zarabotnaya|oplata/.test(x) && !/tolov|m²|\bkv\b|sotixi|1 sotix|donasi/.test(x))
      // «2,000$ пули борга» это взнос; «7,350$ нактга, вариант бор» остаётся ценой
      ask = !NO.test(x) && (CREDIT.test(x) && !['job', 'rent'].includes(cat) && !/narx|nakt|naqd|naxt/.test(x) || /\bbank/.test(x)) ? null : money(x)
  }
  if (!ask && !sold && !['auto', 'job'].includes(cat)) for (const x of L) if (!TEL.test(x) && !CREDIT.test(x) && /\$|💲|mln|mil|ming|som\b|sum\b|🍋|🍏|yuz\b/.test(x) && (ask = money(x))) break

  let name = null, model = null, year = null, km = null, m
  const head = L.slice(0, 3).join('\n')
  if (['auto', 'truck', 'moto'].includes(cat)) {
    if (cat === 'auto') model = pick(MODELS, head) || null
    if ((m = l.match(/yil\w*\W{0,8}((?:19|20)\d\d)/) || head.match(/\b(20[012]\d)\b/) || l.match(/\b((?:19[89]|20[012])\d)\W{0,3}yil/))) year = +m[1]
    if (year && (year < 1970 || year > 2027)) year = null
    if ((m = l.match(RE.km))) { km = num(m[1]); km = Math.round(km < 1000 ? km * 1000 : km); if (km > 2e6 || km < 100) km = null }
    if (cat === 'auto' && (!model && !year || /ijara|arenda|\bzalog(?! tash)/.test(l))) return null
    if (model === 'Lada' && (m = head.match(/\b(21\d\d\d?)\b/))) model = 'Lada ' + m[1]
    const first = L.findIndex(x => /[a-z]{2}/.test(x) && !/^\W*(sotiladi|assal|minishga|yili|inomarka)\W*$/.test(x))
    name = model || title(text.split('\n').filter(x => x.trim()).slice(Math.max(0, first)).join('\n')) || null
    let x
    if ((x = line(L, /kraska|kraskа|\bkuzov/))) a.paint = /petno|pitno|dog\b/.test(x) ? 'spots' : /tulik|toliq|tolik|polni|krug|butun/.test(x) ? 'full' : /toza|ideal|yoq|100/.test(x) ? 'clean' : /bor|\d/.test(x) ? 'part' : undefined
    const f = [['petrol', /benz/], ['methane', /metan/], ['propane', /propan/], ['diesel', /dizel|salyar/], ['electric', /elektromob|elektrokar|\belektr\b(?!o)/]].filter(([, r]) => r.test(l)).map(([k]) => k)
    if (!f.some(k => /ane$/.test(k)) && /\bgaz\b|\bgbo\b/.test(l)) f.push('gas')
    if (f.length) a.fuel = f
    if (model && (m = l.match(/(?:pozi?ts\w*|komplektats\w*)\W{0,4}([^\n,.]{1,24})/))) a.pos = m[1].replace(/[^\w\s/-]|sotiladi|avtomat|mexanika/g, '').trim().slice(0, 18) || undefined
    if ((m = l.match(/karopka|korobka|karobka/)) && (x = l.slice(m.index, m.index + 40)) && /avtomat|avtamat|mexan/.test(x)) a.gear = /mexan/.test(x) ? 'manual' : 'auto'
    else if (/avtomat karo|avtomat\b/.test(head)) a.gear = 'auto'
    if (/ovoda yoq/.test(l)) a.gen = undefined; else if (yes(l, /\bgen(eral|\b)/)) a.gen = true
  } else if (cat === 'phone') {
    name = model = phoneTitle(l)
    if (!name) return null
    if ((m = l.match(/\b(\d{1,2})\s*(?:gb)?\s*[/+]\s*(64|128|256|512)\b/))) { a.ram = +m[1]; a.mem = +m[2] }
    else if ((m = l.match(/(?:xotira|xotra|hotira|pamyat|memory|💾|🧠)\D{0,16}(16|32|64|128|256|512)\b/) || l.match(/\b(16|32|64|128|256|512)\s*(?:gb|g\b|gi)/))) a.mem = +m[1]
    else if (/\b1\s*(tb|tera)/.test(l)) a.mem = 1024
    if ((m = l.match(/(?:batar\w*|zaryad\w*|🔋|akb|yomkost\w*|emkost\w*)\D{0,16}(\d{2,3})\b/)) && +m[1] >= 50 && +m[1] <= 100) a.bat = +m[1]
    let x = line(L, /📦|karobka|korobka|karopka|dakument|dokument/)
    if (x && /bor|toliq|komplekt|✅|\+|\bha\b|yoq|yuq|❌|\byo\b|net\b/.test(x)) a.box = !NO.test(x)
    if ((x = line(L, /\bim[ey]{1,2}[iy]?|imeka|imeyka|\bimei/))) { if (/otmagan|qilinmagan|yoq|yuq|bez|❌|aktiv emas/.test(x)) a.imei = false; else if (/otgan|✅|\bbor|qilingan|qilin|\bha\b|toza|royxat|aktiv|tushgan|ok\b/.test(x)) a.imei = true }
    if ((x = line(L, /holat|xolat|ahvol/))) a.cond = /yangi/.test(x) ? 'new' : /ideal|alo|zor|zur|ochilmagan|100|10\/10/.test(x) ? 'ideal' : /yaxshi|norm/.test(x) ? 'good' : undefined
  } else if (cat === 'pc') {
    name = title(text.split('\n').filter(x => /\p{L}{2}/u.test(x)).slice(0, 2).join(' ')) || 'Noutbuk'
    if ((m = text.match(/(?:cpu|процессор|protsessor)[^\wА-я]{0,3}([^\n]{3,30})/i))) a.cpu = m[1].replace(/[^\w\s-]/g, '').trim().slice(0, 26)
    if ((m = l.match(/(?:ram|ozu|operativ\w*)\D{0,6}(\d{1,3})\s*g/))) a.ram = +m[1]
    if ((m = l.match(/(?:ssd|hdd|xotira\w*|nvme)\D{0,6}(\d{3,4}|1|2)\s*(gb|tb|g|t)/))) a.mem = +m[1] * (m[2][0] === 't' ? 1024 : 1)
    if ((m = text.match(/(?:videokarta|gpu|видеокарта)[^\wА-я]{0,3}([^\n]{3,28})/i))) a.gpu = m[1].replace(/[^\w\s-]/g, '').trim()
  } else if (cat === 'home' || cat === 'rent') {
    const rent = cat === 'rent' && !/sotiladi/.test(l) || /ijara|ijrag|arenda|kimga:|kimlarga|kunlik|sutka/.test(l) && !/sotiladi/.test(l)
    cat = rent ? 'rent' : 'home'
    a.kind = /kvartira|kvartera|qavatli (dom|bino|uy)|etajli/.test(l) ? 'flat' : /dokon|magazin sot|ofis|biznes uchun|noturar|sklad/.test(head) ? 'shop' : /hovli|xovli|kott?edj|kott?ej|\bdacha|\buy (joy )?sotiladi|yevro ?uy|namunali/.test(l) ? 'house' : /uchastka|uchaska|\byer\b/.test(l) ? 'land' : /xona|\bdom\b/.test(l) ? 'flat' : undefined
    if (!a.kind) return null
    if ((m = l.match(/(\d)\s*(?:ta\s*)?[- ]*(?:xona|komnat)/) || l.match(/xona\w*\W{0,4}(\d)\b/)) && +m[1]) a.rooms = +m[1]
    if ((m = l.match(/(\d{2,3})(?:[.,]\d+)?\s*(?:kv\b|kv[./ ]|m2|m²|kvadrat)/)) && +m[1] >= 12) a.area = +m[1]
    if ((m = l.match(/(\d{1,3}(?:[.,]\d+)?)\s*(?:soti)/)) && a.kind !== 'flat') a.sotix = +m[1].replace(',', '.')
    if ((m = l.match(/(\d{1,2})\s*-?\s*(?:qavatli|etajli|kavatli)/))) a.floors = +m[1]
    if ((m = l.match(/(\d{1,2})\s*-?\s*(?:qavat|etaj|kavat)(?!li)/)) && a.kind === 'flat') a.floor = +m[1]
    if (rent) { const w = [['girls', /qizlar|kizlar|qizga/], ['boys', /yigitlar|bollar|bolalarga/], ['family', /oila/], ['students', /talaba|student/]].filter(([, r]) => r.test(l)).map(([k]) => k); if (w.length) a.who = w }
    if (/makler xizmat|maklerlik|makler haq/.test(l)) a.broker = true; else if (/maklersiz|bez makler/.test(l) && hint !== 'rent') a.broker = false
  } else if (cat === 'job') {
    if (!/kerak|taklif|vakansi|ishga|trebu|priglash|maosh|oylik/.test(l) || SOLD.test(l)) return null
    const x = text.split('\n').find(x => /vakansiya\s*:|ваканси[яю]\s*:/i.test(x))
    name = x ? title(x.replace(/.*?(vakansiya|ваканси[яю])\s*:/i, '')) : title(text.replace(/#\S+/g, ''))
    if (!name) return null
    name = name.replace(/["“”]/g, '')
  } else {
    name = title(text)
    if (!name) return null
    if ((m = l.match(/(\d{1,2}\s*(?:kunlik|oylik|yosh))/)) && cat !== 'things') a.age = m[1]
  }

  const c = line(L, /rang|tsvet|🎨/)
  if (c && ['auto', 'moto', 'phone', 'truck'].includes(cat)) a.color = pick(COLORS, c)
  if (!['job', 'rent'].includes(cat)) {
    const s = line(L, /obmen|obmin|almash|♻|🔄/); if (s && !/almashtirilgan|almashtirib/.test(s)) a.swap = !NO.test(s)
    if (yes(l, /kredit|rassroch|nasiya|muddatli|bolib tol|bulib tul|\bvikup|varyant|variyant|variant(?=ga|i| bor|:|\s*$)/m)) a.credit = true
  }
  if (cat === 'auto' && LOAN.test(l)) {
    if (ask && usd(ask) < 6000) { a.down = Math.round(usd(ask)); ask = null }
    if (got && usd(got) < 6000) got = null
  }
  if (cat === 'rent') {
    if (a.kind === 'flat' && (SHARE.test(l) || ask && usd(ask) < 150 && a.who && !a.who.includes('family'))) a.kind = 'room'
    if (/kunlik|sutka/.test(l) && !/oylik/.test(l)) a.unit = 'day'
  }
  for (const k in a) if (a[k] === undefined) delete a[k]

  const [lo0, hi] = LIM[cat], lo = /^iPhone/.test(name) ? 40 : lo0, ok = v => v && usd(v) >= lo && usd(v) <= hi
  if (ask && !ok(ask)) ask = null
  if (got && (credit || !ok(got) || ask && !(usd(got) / usd(ask) >= .6 && usd(got) / usd(ask) <= 1.1))) got = null
  if (!ask && !a.down && !sold && cat !== 'job') return null
  if (['things', 'pets', 'farm', 'moto', 'truck'].includes(cat) && !p.photos.length && !sold) return null

  const chan = p.post.split('/')[0], tel = text.match(TEL)
  const nick = [...text.matchAll(/@(\w{5,32})/g)].map(x => x[1]).find(x => x.toLowerCase() !== chan.toLowerCase() && !/bozor|admin|kanal|guruh|grupp|bot$|elon|reklama|uylar|uyjoy|_uz$/i.test(x))
  if (!sold && !tel && !nick && cat !== 'job' && cat !== 'rent') return null
  const r2 = v => v ? Math.round(usd(v) * 100) / 100 : null
  return {
    id: p.post, cat, title: name, model: cat === 'auto' || cat === 'phone' ? model : null, year, km,
    price: r2(ask), som: ask?.som ? Math.round(ask.som) : null, sold, got: r2(got),
    region: pick(REGIONS, l) || pick(HOME, chan.toLowerCase()) || null, date: p.date, views: views(p.views), photos: p.photos.slice(0, 10), attrs: a, text: clean(text),
    phone: tel ? '998' + tel.slice(1).join('') : null, nick: nick || null,
  }
}
const views = v => v ? Math.round(parseFloat(v) * ({ K: 1e3, M: 1e6 }[v.slice(-1)] || 1)) : 0

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', apos: "'" }
const plain = h => h.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m).trim()
/** Страница t.me/s/<канал> -> посты. */
export function posts(html) {
  return html.split(/<div class="tgme_widget_message_wrap/).slice(1).flatMap(h => {
    const post = h.match(/data-post="([^"]+)"/)?.[1], date = h.match(/<time datetime="([^"]+)" class="time"/)?.[1]
    if (!post || !date) return []
    const t = h.match(/<div class="tgme_widget_message_text js-message_text"[^>]*>([\s\S]*?)<\/div>/)
    return [{ post, date, views: h.match(/tgme_widget_message_views">([^<]+)/)?.[1] || null, text: t ? plain(t[1]) : '',
      photos: [...h.matchAll(/(?:tgme_widget_message_photo_wrap|tgme_widget_message_video_thumb)[^>]*?background-image:url\('([^']+)'/g)].map(x => x[1]) }]
  })
}
