// node --test bozor
import test from 'node:test'
import assert from 'node:assert/strict'
import { clean, lat, money, parse, posts } from './supabase/functions/collect/parse.js'

const p = (text, cat = 'auto', post = 'moshinabozor/1') => parse({ post, date: '2026-12-20T10:00:00+00:00', views: '1.2K', text, photos: ['a.jpg'] }, cat, 12000)
const CAR = x => `#Cobalt сотилади ❗️\n📅 Йили: 2020\n👣 Пробег: 159,300 км\n💎 Краска: Тоза\n⛽️ Бензин + Метан\n💰 9,500$ ками бор\n☎️ ${x}\n🏠 #Андижон Шахар`
const TEL = 'Тел: +998901234567'

test('машина на продаже', () => {
  const c = p(CAR(TEL))
  assert.deepEqual([c.model, c.year, c.km, c.price, c.sold, c.region, c.phone, c.views], ['Cobalt', 2020, 159300, 9500, false, 'andijon', '998901234567', 1200])
  assert.deepEqual(c.attrs, { paint: 'clean', fuel: ['petrol', 'methane'] })
  assert.doesNotMatch(c.text, /1234567|📅/)
})
test('продано: цена сделки есть, взнос ценой не считаем', () => {
  assert.deepEqual([p(CAR('Сотилди 7,800$ га')).sold, p(CAR('Сотилди 7,800$ га')).got], [true, 7800])
  assert.deepEqual([p(CAR('Сотилди 2,500$ вариантга')).sold, p(CAR('Сотилди 2,500$ вариантга')).got], [true, null])
  assert.equal(p('🚘 Спарк сотилади\n📆 Йили- 2020\n💰 2,000/2,500$ пули борга 6/10 ойгача\n' + TEL), null)
  assert.equal(p('🚘 Нексия 3 сотилади\n📆 Йили- 2020\n💰 7,350$ Нактга\n💰 2,000$ пули борга вариант бор\n' + TEL).price, 7350)
})
test('машина с чужим кредитом: взнос не выдаём за цену', () => {
  const x = p('Gentra 3-позиция Автомат сотилади\nЙили: 2022\nНархи: 2,700$ Тайёр кредити бор\n' + TEL), y = p('Cobalt сотилади\nЙили: 2022\n2,500$ тайёр кредити бор\nСотилди 2,300$ га')
  assert.deepEqual([x.price, x.attrs.down, y.got, y.sold], [null, 2700, null, true])
  assert.equal(p('🚘 Нексия 3 сотилади\n📆 Йили- 2020\n💰 Нархи 7,350$ кредитга бор\n' + TEL).price, 7350)
})
test('место в квартире это не квартира', () => {
  const r = s => p(s + '\n+998901234567', 'rent', 'Maklersiz/1').attrs
  assert.equal(r('Ijaraga uy Chilonzor\nXona: 3 xona\nKimlarga: Шерикликга\nNarxi: 100$').kind, 'room')
  assert.equal(r('Qizlarga ijaraga kvartira\n2 xona\nNarxi: 1 100 000 som').kind, 'room')
  assert.equal(r('Ijaraga kvartira 2 xona\nOilaga\nNarxi: 400$').kind, 'flat')
  assert.equal(r('Kunlik ijara kvartira 2 xona\nNarxi: 60$').unit, 'day')
})
test('аренда машины это не продажа', () => assert.equal(p('🚘 Нексия 3\n📆 Йили- 2020\n💰 Ижара нархи 300$ ойига\n' + TEL), null))
test('деньги', () => {
  for (const [s, v] of [['narxi: 485$', { usd: 485 }], ['$5,800', { usd: 5800 }], ['narxi - 8.5 mln som', { som: 8.5e6 }], ['narxi:3mln 500', { som: 3.5e6 }], ['899ming', { som: 899e3 }],
    ['300 000 som', { som: 3e5 }], ['1.850$', { usd: 1850 }], ['narxi 59,000 🍋 708 mlyon', { usd: 59000 }], ['24🍋', { som: 24e6 }], ['narxi 7 yuz', { som: 7e5 }], ['narxi: 1.300.000', { som: 1.3e6 }], ['3200.000', { som: 3.2e6 }]])
    assert.deepEqual(money(lat(s)), v, s)
})
test('квартира и аренда', () => {
  const h = p('#Квартира сотилади\n4 қаватли бино, 2-қават\n3 хона 63 кв/м\nНархи 23,300 🍋 279 милён\n+998913532307', 'home', 'NAMANGAN_UYJOY/1')
  assert.deepEqual([h.cat, h.price, h.attrs], ['home', 23300, { kind: 'flat', rooms: 3, area: 63, floors: 4, floor: 2 }])
  const r = p('#Квартира ижарага берилади\n2 хонали, 3-этаж\nНархи: 3 млн сум\nОилага\n☎️ +99890 123 45 67', 'home', 'NamanganijaraUy/1')
  assert.deepEqual([r.cat, r.som, r.attrs.who, r.region], ['rent', 3e6, ['family'], 'namangan'])
})
test('телефон: 11 Pro не путаем с 11, IMEI, батарея, коробка', () => {
  const t = (n, i) => p(`📱Telefon nomi ${n}\n📦 Karobka dakumenti yoq\n🔋 Batareka 71\n🔢 Imeyka ${i}\n🧠 Xotirasi 64\n♻️ Obmen yoq\n💰 Narxi 200$\n☎️ +998900401170`, 'phone', 'fargona_telefon_bozor/1')
  assert.deepEqual([t('iphone 11', 'otgan').title, t('iphone 11 pro', 'otgan').title, t('14 pro max', 'otgan').title], ['iPhone 11', 'iPhone 11 Pro', 'iPhone 14 Pro Max'])
  assert.deepEqual(t('iphone 11', 'otmagan').attrs, { mem: 64, bat: 71, box: false, imei: false, swap: false })
})
test('смешанный канал раскладывается по рубрикам', () => {
  assert.equal(p('🚗 Кобальт сотилади\nЙили 2022 пробег 40000\nНархи: 9 000$\n+998907104076', 'things', 'buxoro_bozor/1').cat, 'auto')
  assert.equal(p('Lenovo Ноутбук\nЯхши холатта\nНархи 800минг\n+998937888282', 'things', 'Shahrixon/1').cat, 'pc')
  assert.equal(p('🐏 Қўчқор сотилади\nНархи: 4 950 000 сўм\n+998937888282', 'things', 'buxoro_bozor/2').cat, 'farm')
  assert.equal(p('Texnomart chegirmalar!\nTelevizor oyiga atigi 99 000 so‘m\n+998937888282', 'things', 'JizzaxBozor/1'), null)
})
test('в описании нет контактов', () => assert.doesNotMatch(clean('Tel 90.000.11.22\nyaxshi 90 0001122 holat\n@nik_name https://t.me/abc\n+998(90)123-45-67 ok'), /\d{3}|@|t\.me/))
test('разбор страницы канала', () => {
  const [x] = posts(`<div class="tgme_widget_message_wrap js"><div data-post="a_b/7"><a class="tgme_widget_message_photo_wrap 1 2" style="width:1px;background-image:url('https://c/1.jpg')"></a><div class="tgme_widget_message_text js-message_text" dir="auto">Bir<br/><b>A&amp;B &#39;x&#39;</b></div><span class="tgme_widget_message_views">1.5K</span><time datetime="2026-12-20T10:00:00+00:00" class="time"></time></div></div>`)
  assert.deepEqual(x, { post: 'a_b/7', date: '2026-12-20T10:00:00+00:00', views: '1.5K', text: "Bir\nA&B 'x'", photos: ['https://c/1.jpg'] })
})
