import { O, URL0, start, phone, ok } from './lib.mjs'
const B = process.argv[2] || URL0
const b=await start(), errs=[]
const c=await b.newContext({viewport:{width:390,height:844},locale:'ru-RU'}); c.setDefaultTimeout(9000); const p=await c.newPage()
p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()==='error'&&errs.push(m.text().slice(0,160)))
await p.goto(B); await p.waitForSelector('.it')
const n=async()=>+(await p.textContent('.lhd b')).replace(/\D/g,'')
for(const [z,re] of [['кобальт',/cobalt/i],['айфон 13',/iphone 13/i],['дамас фергана',/damas/i],['3-комн квартира',/3-комн/i]]){ await p.evaluate(()=>location.hash='#/'); await p.waitForTimeout(200); await p.click('.top .se'); await p.fill('#sf input',z); await p.press('#sf input','Enter'); await p.waitForTimeout(400); const T=await p.$$eval('.it .t,.big .bt',e=>e.map(x=>x.textContent)); ok('поиск «'+z+'» '+T.length, T.length>0&&T.every(x=>re.test(x))) }
await p.evaluate(()=>location.hash='#/'); await p.waitForTimeout(200); await p.click('.cat [data-go=list]'); await p.waitForTimeout(1500); const all=await n(); ok('авто всего',all)
ok('коллаж разрезан', await p.$$eval('.big',e=>e.filter(x=>x.querySelectorAll('.pic').length>1).length))
await p.click('.top [data-act=filters]'); await p.click('[data-pick=model][data-v=Cobalt]'); await p.fill('[data-n=p1]','100'); await p.click('[data-pick=paint][data-v=clean]')
const btn=+(await p.textContent('#apply')).replace(/\D/g,''); await p.click('#apply'); await p.waitForTimeout(300); ok(`фильтр: кнопка ${btn} = выдача`, btn===await n()&&btn<all&&btn>0)
await p.screenshot({path:O+'filtered.png'})
const first=await p.textContent('.big .bt'); await p.click('.big .in a'); await p.waitForTimeout(900); ok('открылась карточка '+first,(await p.textContent('h1'))===first)
await p.click('[data-save]'); await p.click('.dock [data-call]'); await p.waitForSelector('dialog .num',{timeout:8000}).catch(()=>{}); const h=await p.$eval('dialog a.call',e=>e.href).catch(()=>''); ok('номер по нажатию, ссылка tel:',/^tel:\+998\d{9}$/.test(h)); await p.screenshot({path:O+'call.png'})
await p.click('dialog [data-act=close]'); await p.click('[data-act=back]'); await p.waitForTimeout(400); ok('назад сохранил фильтр',btn===await n())
await p.click('[data-go=saved]'); await p.waitForTimeout(300); ok('в избранном',await p.$$eval('.it',e=>e.length)===1)
await p.click('[data-go=me]'); await p.click('[data-pref=cur][data-v=\'"usd"\']'); await p.click('[data-pref=lang][data-v="0"]'); await p.evaluate(()=>location.hash='#/list?cat=auto'); await p.waitForTimeout(400); ok('узбекский и доллары',/\$/.test(await p.textContent('.big .p'))&&/e’lon/.test(await p.textContent('.lhd b')))
await p.reload(); await p.waitForSelector('.big'); ok('настройки пережили перезагрузку',/\$/.test(await p.textContent('.big .p')))
console.log('ТОП первым:',await p.evaluate(()=>S.live.some(x=>x.promo)&&(location.hash='#/list?cat=auto',keep({cat:'auto'}).sort(SORT.new)[0].promo===true)));
for(const w of [320,390,1280]) for(const lang of [0,1]) for(const h of ['','list?cat=auto','list?cat=things','list?cat=service','prices','prices?cat=rent','prices?model=Cobalt','sell','sell?cat=auto','sell?cat=home','sell?cat=service','mine','tariffs','rules','mod','me','saved','saved?s=q','list?q=иксиксикс','list?cat=rent&region=navoiy&rooms=4','ad/'+await p.evaluate(()=>S.live.find(x=>x.cat==='auto').id)]){ await p.setViewportSize({width:w,height:844}); await p.evaluate(([l,h])=>{S.lang=l;S.theme=l?'dark':'light';look();location.hash='#/'+h;render()},[lang,h]); await p.waitForTimeout(60); const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth); if(o>0)ok(`ширина ${w} ${h} +${o}`,false) }
await p.evaluate(()=>location.hash='#/list?cat=auto'); await p.waitForTimeout(1500); await p.screenshot({path:O+'wide.png'}); await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(300); await p.screenshot({path:O+'dark.png'}); await p.evaluate(()=>{S.lang=0;location.hash='#/'}); await p.waitForTimeout(900); await p.screenshot({path:O+'darkhome.png'})
ok('слов undefined нет',await p.evaluate(()=>{const bad=[];for(const l of [0,1])for(const h of ['','list','list?cat=rent','prices','prices?cat=phone','sell',...PLACE.map(z=>'sell?cat='+z[0]),'mine','tariffs','rules','me']){S.lang=l;const [a,q]=h.split('?');const e=document.createElement('div');e.innerHTML=P[a](Object.fromEntries(new URLSearchParams(q||'')),'');if(/undefined|NaN|=>/.test(e.innerText||e.textContent))bad.push(l+h)}return bad.length?(console.error(bad.join()),false):true}));ok('ссылок на источник нет',await p.evaluate(()=>!/t\.me\/\$\{esc\(id/.test(P.ad+fillAd)));
console.log('ошибки',errs); await b.close()
