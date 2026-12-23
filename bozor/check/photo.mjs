// каждое фото карточки целиком внутри рамки? + просмотр на весь экран
import { O, URL0, start, phone, ok } from './lib.mjs'
const b=await start(),c=await b.newContext(phone),p=await c.newPage();p.on('pageerror',e=>console.log('ОШИБКА',e.stack.slice(0,300)))
await p.goto(URL0);await p.waitForSelector('.it')
const ids=await p.evaluate(()=>['auto','phone','home','rent','things','pets','truck','pc'].flatMap(k=>S.live.filter(x=>x.cat===k&&x.photos.length).slice(0,8).map(x=>x.id)));let bad=0,n=0
const pages=[p,await c.newPage(),await c.newPage()];for(const z of pages.slice(1)){z.on('pageerror',e=>console.log('ОШИБКА',e.stack.slice(0,300)));await z.goto(URL0);await z.waitForSelector('.it')}
await Promise.all(pages.map(async(p,k)=>{for(const id of ids.filter((_,j)=>j%3===k)){await p.evaluate(h=>location.hash=h,'#/ad/'+id);await p.waitForTimeout(700);const r=await p.$$eval('#gal .pic',e=>e.map(x=>{const m=x.querySelector('img,canvas');if(!m)return null;const a=x.getBoundingClientRect(),q=m.getBoundingClientRect();return[Math.round(q.width-a.width),Math.round(q.height-a.height),getComputedStyle(m).objectFit]}));for(const z of r)if(z){n++;if(z[0]||z[1]||z[2]!=='contain'){bad++;console.log(id,z)}}}}));for(const z of pages.slice(1))await z.close()
console.log('кадров',n,'обрезано',bad)
await p.evaluate(()=>location.hash='#/list?cat=auto');await p.waitForTimeout(1200)
await p.evaluate(()=>location.hash='#/ad/'+S.live.find(x=>x.cat==='auto'&&verdict(x)&&x.photos.length).id);await p.waitForTimeout(1500);await p.tap('#gal .pic');await p.waitForTimeout(400)
console.log('просмотр',await p.textContent('#view .cn'));await p.screenshot({path:O+'view1.png'})
await p.evaluate(()=>document.querySelector('.vg').scrollBy({left:390,behavior:'instant'}));await p.waitForTimeout(300);console.log('листание',await p.textContent('#view .cn'))
await p.touchscreen.tap(195,400);await p.touchscreen.tap(195,400);await p.waitForTimeout(200);console.log('двойной тап',await p.$$eval('.vg>div>*',e=>e.map(x=>x.style.transform)))
await p.screenshot({path:O+'view2.png'});await p.tap('#view [data-call]');await p.waitForTimeout(1200);console.log('номер поверх',await p.$$eval('#sheet .num',e=>e.length));await p.click('#sheet [data-act=close]')
await p.goBack();await p.waitForTimeout(300);console.log('назад закрыл просмотр',await p.evaluate(()=>!view.open&&location.hash.startsWith('#/ad/')));await b.close()
