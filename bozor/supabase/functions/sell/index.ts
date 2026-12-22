// Приём своего объявления: проверяем поля, кладём фото, ставим в очередь на проверку (status = review).
import { createClient } from 'npm:@supabase/supabase-js@2'
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type', 'access-control-allow-methods': 'POST' }
const say = (o: unknown, status = 200) => Response.json(o, { status, headers: CORS })
const CATS = ['auto', 'truck', 'moto', 'phone', 'pc', 'home', 'rent', 'things', 'pets', 'farm', 'job']
const int = (v: unknown, lo: number, hi: number) => { const n = Math.round(Number(v)); return v != null && v !== '' && n >= lo && n <= hi ? n : null }
const str = (v: unknown, n: number) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  try {
    if (+(req.headers.get('content-length') ?? 0) > 9e6) return say({ error: 'size' }, 413)
    const b = await req.json(), phone = String(b.phone ?? '').replace(/\D/g, '').slice(-9)
    const title = str(b.title, 60), price = Number(b.price) > 0 && Number(b.price) < 3e6 ? Number(b.price) : null
    if (!CATS.includes(b.cat) || !title || !price || phone.length !== 9) return say({ error: 'fields' }, 400)
    const day = new Date(Date.now() - 864e5).toISOString()
    const { count } = await db.from('contacts').select('id, listings!inner(channel, date)', { count: 'exact', head: true }).eq('phone', '998' + phone).eq('listings.channel', 'own').gt('listings.date', day)
    const { count: all } = await db.from('listings').select('id', { count: 'exact', head: true }).eq('channel', 'own').gt('date', day)
    if ((count ?? 0) >= 5 || (all ?? 0) >= 300) return say({ error: 'limit' }, 429)
    const key = crypto.randomUUID(), token = crypto.randomUUID(), photos: string[] = []
    for (const [i, d] of (Array.isArray(b.photos) ? b.photos.slice(0, 6) : []).entries()) {
      const bin = Uint8Array.from(atob(String(d).replace(/^data:image\/jpeg;base64,/, '')), c => c.charCodeAt(0))
      if (bin[0] !== 0xff || bin[1] !== 0xd8) return say({ error: 'photo' }, 400)
      const { error } = await db.storage.from('photos').upload(`${key}/${i}.jpg`, bin, { contentType: 'image/jpeg' })
      if (error) throw error
      photos.push(db.storage.from('photos').getPublicUrl(`${key}/${i}.jpg`).data.publicUrl)
    }
    const attrs: Record<string, unknown> = {}
    for (const k of ['paint', 'mem', 'bat', 'box', 'imei', 'rooms', 'area', 'swap', 'credit']) if (['string', 'number', 'boolean'].includes(typeof b.attrs?.[k])) attrs[k] = typeof b.attrs[k] === 'string' ? b.attrs[k].slice(0, 20) : b.attrs[k]
    const id = 'own/' + key
    const a = await db.from('listings').insert({ id, channel: 'own', n: 0, cat: b.cat, title, model: str(b.model, 30), year: int(b.year, 1970, 2027), km: int(b.km, 0, 2e6), price, som: int(b.som, 1, 1e11), region: str(b.region, 20), date: new Date().toISOString(), photos, attrs, text: str(b.text, 700), status: 'review' })
    if (a.error) throw a.error
    const c = await db.from('contacts').insert({ id, phone: '998' + phone, token })
    if (c.error) throw c.error
    return say({ id, token })
  } catch (e) { console.error(e); return say({ error: 'server' }, 500) }
})
