// Приём своего объявления: проверяем поля и фото. Знакомый номер без замечаний публикуется сразу, остальное ждёт модератора (status = review).
import { createClient } from 'npm:@supabase/supabase-js@2'
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type', 'access-control-allow-methods': 'POST' }
const say = (o: unknown, status = 200) => Response.json(o, { status, headers: CORS })
const CATS = ['auto', 'truck', 'moto', 'phone', 'pc', 'home', 'rent', 'things', 'pets', 'farm', 'job', 'service']
const ATTRS = ['paint', 'gear', 'cond', 'kind', 'svc', 'unit', 'sched', 'age', 'mem', 'bat', 'box', 'imei', 'rooms', 'area', 'sotix', 'floor', 'floors', 'swap', 'credit', 'broker'], LISTS = ['fuel', 'who']
const LINK = /https?:\/\/|t\.me\/|@[a-z]\w{3,}|\.(?:uz|ru|com)\b|\b(?:\+?998[\s(-]*)?(?:20|33|50|55|6[1-9]|7\d|88|9\d)[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}\b/i
const BANNED = /наркот|гашиш|марихуан|мефедрон|спайс|насвай|оружи|пистолет|патроны|диплом[а-я]* на заказ|giyohvand|nasha\b|nasvoy|qurol|to[‘'’`]?pponcha|эскорт|интим|eskort|intim/i
const int = (v: unknown, lo: number, hi: number) => { const n = Math.round(Number(v)); return v != null && v !== '' && n >= lo && n <= hi ? n : null }
const str = (v: unknown, n: number) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  try {
    if (+(req.headers.get('content-length') ?? 0) > 9e6) return say({ error: 'size' }, 413)
    const b = await req.json(), phone = String(b.phone ?? '').replace(/\D/g, '').slice(-9)
    const title = str(b.title, 60), price = Number(b.price) > 0 && Number(b.price) < 3e6 ? Number(b.price) : null
    if (!CATS.includes(b.cat) || !title || (!price && !['service', 'job'].includes(b.cat)) || phone.length !== 9) return say({ error: 'fields' }, 400)
    const own = () => db.from('contacts').select('id, listings!inner(channel, status, sold)', { count: 'exact', head: true }).eq('phone', '998' + phone).eq('listings.channel', 'own')
    const { count: active } = await own().eq('listings.sold', false).in('listings.status', ['live', 'review'])
    const { data: pro } = await db.from('sellers').select('until').eq('phone', '998' + phone).gt('until', new Date().toISOString()).maybeSingle()
    const { count: all } = await db.from('listings').select('id', { count: 'exact', head: true }).eq('channel', 'own').gt('date', new Date(Date.now() - 864e5).toISOString())
    if ((active ?? 0) >= (pro ? 100 : 5) || (all ?? 0) >= 300) return say({ error: 'limit' }, 429)
    const notes: string[] = [], text = str(b.text, 700), words = `${title} ${text ?? ''}`
    if (!(await own().eq('listings.status', 'live')).count) notes.push('new')
    if (BANNED.test(words)) notes.push('banned')
    if (LINK.test(words)) notes.push('text')
    if (!b.photos?.length && !['service', 'job'].includes(b.cat)) notes.push('photo')
    if (b.cat === 'auto' && price) { const { data: mid } = await db.rpc('market_mid', { p_model: str(b.model, 30), p_year: int(b.year, 1970, 2027) }); if (mid && (price < mid * .6 || price > mid * 2.5)) notes.push('price') }
    const key = crypto.randomUUID(), token = crypto.randomUUID(), photos: string[] = []
    for (const [i, d] of (Array.isArray(b.photos) ? b.photos.slice(0, 6) : []).entries()) {
      const bin = Uint8Array.from(atob(String(d).replace(/^data:image\/jpeg;base64,/, '')), c => c.charCodeAt(0))
      if (bin[0] !== 0xff || bin[1] !== 0xd8) return say({ error: 'photo' }, 400)
      const { error } = await db.storage.from('photos').upload(`${key}/${i}.jpg`, bin, { contentType: 'image/jpeg' })
      if (error) throw error
      photos.push(db.storage.from('photos').getPublicUrl(`${key}/${i}.jpg`).data.publicUrl)
    }
    const attrs: Record<string, unknown> = {}
    for (const k of ATTRS) if (['string', 'number', 'boolean'].includes(typeof b.attrs?.[k])) attrs[k] = typeof b.attrs[k] === 'string' ? b.attrs[k].slice(0, 20) : b.attrs[k]
    for (const k of LISTS) if (Array.isArray(b.attrs?.[k])) attrs[k] = b.attrs[k].filter((z: unknown) => typeof z === 'string').slice(0, 5).map((z: string) => z.slice(0, 20))
    const status = notes.length ? 'review' : 'live'
    const id = 'own/' + key
    const a = await db.from('listings').insert({ id, channel: 'own', n: 0, cat: b.cat, title, model: str(b.model, 30), year: int(b.year, 1970, 2027), km: int(b.km, 0, 2e6), price, som: int(b.som, 1, 1e11), region: str(b.region, 20), date: new Date().toISOString(), photos, attrs, text, status, note: notes.join(',') || null })
    if (a.error) throw a.error
    const c = await db.from('contacts').insert({ id, phone: '998' + phone, token })
    if (c.error) throw c.error
    if (status === 'live') await db.rpc('refresh')
    return say({ id, token, status })
  } catch (e) { console.error(e); return say({ error: 'server' }, 500) }
})
