// подача как человек: авто и услуга, маска, выбор модели, статус
import { O, URL0, start, phone, ok } from './lib.mjs'
import fs from 'fs'; const b=await start(),c=await b.newContext(phone),p=await c.newPage();// Сервер подменён. LIVE=1 подаёт по-настоящему в рабочую базу: потом снимите свои объявления
if(!process.env.LIVE){await p.route('**/functions/v1/sell',r=>r.fulfill({json:{id:'own/test-'+Date.now(),token:'00000000-0000-0000-0000-000000000000',status:'review'}}));await p.route('**/rpc/own_state',r=>r.fulfill({json:{status:'review',note:'new'}}))}
p.on('pageerror',e=>console.log('ОШИБКА',e.message,e.stack.split('\n')[1]))
await p.goto(URL0 + '#/mine');await p.waitForSelector('.seg');await p.tap('.pad .b.ink');await p.waitForSelector('.cl');ok('рубрик',await p.$$eval('.cl',e=>e.length))
await p.tap('.cl');await p.waitForSelector('#sell');ok('вкладки спрятаны',await p.$eval('#tabs',e=>e.style.display==='none'))
await p.tap('#sell .b.ink');ok('ругается: '+await p.textContent('#serr'),await p.$$eval('.bad',e=>e.length)>=5);await p.waitForTimeout(500);await p.screenshot({path:O+'bad.png'})
await p.tap('[data-pickf=model]');await p.waitForSelector('#pq');await p.fill('#pq','коба');const b1=await p.$eval('#sheet',e=>e.getBoundingClientRect().bottom);await p.screenshot({path:O+'pick.png'});await p.tap('#pl [data-opt]');await p.waitForTimeout(100);ok('модель',(await p.textContent('[data-pickf=model]')).trim()==='Cobalt')
await p.tap('[data-pickf=year]');await p.fill('#pq','2021');await p.tap('#pl [data-opt]')
const F=async(n,z)=>{await p.tap(`#sell [name=${n}]`);await p.keyboard.type(z);return p.$eval(`#sell [name=${n}]`,e=>e.value.replace(/\u00a0/g,' '))}
ok('пробег',await F('km','50000')==='50 000');ok('цена',await F('price','120000000')==='120 000 000');ok('подсказка: '+await p.textContent('#hint'),true)
ok('телефон набором',await F('phone','000000000')==='00 000 00 00')
// маска: правка посередине, стирание, вставка
const P=z=>p.$eval('#sell [name=phone]',(e,z)=>{e.focus();e.value=z;e.setSelectionRange(z.length,z.length);e.dispatchEvent(new Event('input',{bubbles:true}));return e.value},z)
ok('вставка +998',await P('+998 90 123-45-67')==='90 123 45 67');ok('вставка 998…',await P('998901234567')==='90 123 45 67');ok('номер 99 8…',await P('998123456')==='99 812 34 56');ok('лишняя цифра',await P('9981234567')==='99 812 34 56')
await P('901234567');for(let i=0;i<4;i++)await p.keyboard.press('Backspace');ok('стирание',await p.$eval('[name=phone]',e=>e.value)==='90 123');await p.keyboard.type('4567');ok('дописал',await p.$eval('[name=phone]',e=>e.value)==='90 123 45 67')
await p.$eval('[name=phone]',e=>e.setSelectionRange(1,1));await p.keyboard.press('Backspace');await p.keyboard.type('7');ok('правка первой цифры, курсор на месте',await p.$eval('[name=phone]',e=>e.value+'|'+e.selectionStart)==='70 123 45 67|1')
await P('000000000');await p.tap('[data-one=paint][data-v=clean]');await p.tap('[data-many=fuel][data-v=petrol]');await p.tap('.tg[data-one=credit]');await p.tap('[data-pickf=region]');await p.waitForSelector('#pl [data-opt=toshkent]');await p.tap('#pl [data-opt=toshkent]')
ok('поля уцелели после выбора',await p.$eval('[name=price]',e=>e.value.length>5)&&await p.$eval('.tg u',e=>e.className==='on'))
await p.setInputFiles('#shots input',[O+'bad.png',O+'pick.png']);await p.waitForSelector('#shots em');await p.screenshot({path:O+'form.png',fullPage:true})
await p.tap('#sell .b.ink');await p.waitForSelector('.own',{timeout:25000});await p.waitForTimeout(1500);console.log('статус:',(await p.textContent('.box')).trim());await p.screenshot({path:O+'own1.png'})
await p.evaluate(()=>location.hash='#/sell?cat=service');await p.waitForSelector('#sell');await p.fill('[name=title]','ТЕСТ, удалить');await p.tap('[data-v=repair]');await F('price','200000');await p.tap('[data-v=hour]');await p.tap('[data-pickf=region]');await p.waitForSelector('#pl [data-opt=toshkent]');await p.tap('#pl [data-opt=toshkent]');ok('телефон помнится',await p.$eval('[name=phone]',e=>e.value)==='00 000 00 00');await p.tap('#sell .b.ink');await p.waitForSelector('.own',{timeout:20000});await p.waitForTimeout(1500);console.log('услуга:',(await p.textContent('.box')).trim())
console.log(await p.evaluate(()=>S.own.map(o=>[o.id,o.title,o.st?.status,o.st?.note])));await b.close()
