// экран модератора: сервер подменён, ключ не нужен
import { O, URL0, start, phone, ok } from './lib.mjs'
const b=await start(),c=await b.newContext(phone),p=await c.newPage();p.on('pageerror',e=>console.log('ОШИБКА',e.message))
await p.goto(URL0);await p.waitForSelector('.it');const ph=await p.evaluate(()=>S.live.filter(x=>x.cat==='auto'&&x.photos[0]).slice(0,2).map(x=>x.photos[0]));const acts=[]
const base={cat:'auto',title:'Cobalt',year:2021,km:50000,price:9952,som:120000000,region:'toshkent',date:new Date().toISOString(),a:{},text:'Состояние хорошее, вложений нет'}
await p.route('**/rpc/mod_queue',r=>r.fulfill({json:r.request().postDataJSON().p_key==='good'?{review:[{...base,id:'own/1',photos:ph,note:'new,price',phone:'998000000000'}],hidden:[{...base,id:'x/2',photos:[],note:'fraud'}],orders:[{id:7,listing:'own/1',phone:'998000000000',kind:'top7',price:20000,at:base.date,title:'Cobalt'}],stats:{live:3684,own:3,reveals:12,last:base.date,errors:0}}:{error:'key'}}))
await p.route('**/rpc/mod_act',r=>{acts.push(r.request().postDataJSON());r.fulfill({json:{ok:true}})})
await p.evaluate(()=>location.hash='#/mod');await p.fill('[name=key]','bad');await p.tap('#modkey .b');await p.waitForSelector('.err');await p.fill('[name=key]','good');await p.tap('#modkey .b');await p.waitForSelector('.mod');await p.waitForTimeout(1500);await p.screenshot({path:O+'modui.png',fullPage:true})
await p.tap('[data-mod=live]');await p.waitForTimeout(400);await p.tap('[data-mod=ask]');await p.waitForTimeout(200);await p.tap('#sheet [data-note=photo]');await p.waitForTimeout(400);await p.tap('[data-mod=paid]');await p.waitForTimeout(400);console.log(JSON.stringify(acts.map(({p_key,...x})=>x)));await b.close()
