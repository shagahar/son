// Сборщик. pg_cron будит раз в 2 минуты: берём 4 давно не проверенных канала, читаем открытое веб-превью t.me/s.
// В каждом канале: свежая страница и несколько страниц вглубь. Глубина идёт по кругу: так ловим правки «продано» и удаления.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { parse, posts } from './parse.js'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const ok = <T>(r: { data: T; error: unknown }) => { if (r.error) throw r.error; return r.data }
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

async function page(c: string, before?: number) {
  const r = await fetch(`https://t.me/s/${c}${before ? `?before=${before}` : ''}`, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; bozor-collector)' }, signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw new Error('HTTP ' + r.status)
  return posts(await r.text())
}

async function channel(ch: any, rate: number) {
  const log = { channel: ch.c, pages: 0, posts: 0, saved: 0, closed: 0, error: null as string | null }
  const limit = Date.now() - (ch.swept ? 45 : ch.depth) * 864e5
  let { cursor, swept } = ch, before: number | undefined
  try {
    for (let i = 0; i < (ch.swept ? 3 : 6); i++) {
      if (i) await wait(400)
      if (i === 1) before = cursor ?? before
      const P = await page(ch.c, before)
      log.pages++
      if (!P.length) { cursor = null; swept = true; break }
      const ids = P.map((p: any) => +p.post.split('/')[1]), lo = Math.min(...ids), hi = Math.max(...ids), real = P[0].post.split('/')[0]
      const rows = P.map((p: any) => parse(p, ch.cat, rate)).filter(Boolean) as any[]
      log.posts += P.length; log.saved += rows.length
      if (rows.length) {
        ok(await db.from('listings').upsert(rows.map(({ phone, nick, ...r }) => ({ ...r, channel: real, n: +r.id.split('/')[1], seen_at: new Date().toISOString() }))))
        const tel = rows.filter(r => !r.sold && (r.phone || r.nick)).map(({ id, phone, nick }) => ({ id, phone, nick }))
        if (tel.length) ok(await db.from('contacts').upsert(tel))
      }
      log.closed += ok(await db.rpc('close_missing', { ch: real, lo, hi, alive: rows.map(r => r.id) })) as number
      if (i || cursor == null) { // двигаем глубину; дошли до края: начинаем круг заново
        const old = P.every((p: any) => +new Date(p.date) < limit)
        cursor = before = lo
        if (old || lo <= 1) { cursor = null; swept = true; break }
      }
    }
  } catch (e) { log.error = String((e as any)?.message ?? e).slice(0, 200) }
  await db.from('channels').update({ cursor, swept, error: log.error }).eq('c', ch.c)
  await db.from('runs').insert(log)
  return log
}

Deno.serve(async req => {
  if (req.headers.get('x-key') !== ok(await db.rpc('cron_key'))) return new Response('no', { status: 403 })
  const r = ok(await db.from('store').select('v, at').eq('k', 'rate').single()) as any
  let rate = +r.v
  if (Date.now() - +new Date(r.at) > 12 * 36e5) try { // курс Центробанка Узбекистана
    const [x] = await (await fetch('https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/', { signal: AbortSignal.timeout(8000) })).json()
    if (+x.Rate > 5000) { rate = +x.Rate; await db.from('store').upsert({ k: 'rate', v: rate, at: new Date().toISOString() }) }
  } catch { /* останется вчерашний курс */ }
  const list = ok(await db.rpc('next_channels', { k: 4 })) as any[]
  const logs = await Promise.all(list.map(c => channel(c, rate)))
  // Снятые и старые свои объявления удаляем вместе с фото.
  const { data: gone } = await db.from('listings').select('id').eq('channel', 'own').or(`sold.eq.true,date.lt.${new Date(Date.now() - 60 * 864e5).toISOString()}`).limit(20)
  for (const { id } of gone ?? []) {
    const { error } = await db.storage.from('photos').remove([0, 1, 2, 3, 4, 5].map(i => `${id.slice(4)}/${i}.jpg`))
    if (!error) await db.from('listings').delete().eq('id', id)
  }
  ok(await db.rpc('refresh'))
  return Response.json(logs)
})
