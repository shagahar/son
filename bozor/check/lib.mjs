// Общее для проверок: браузер, сервер, папка для снимков
import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import path from 'path'; import { fileURLToPath } from 'url'
const here = path.dirname(fileURLToPath(import.meta.url)), web = path.join(here, '../web/')
let pw; for (const [root, name] of [[here + '/', 'playwright-core'], [here + '/', 'playwright'], ['/opt/node22/lib/node_modules/', 'playwright']]) if (!pw) try { pw = createRequire(root)(name) } catch {}
if (!pw) { console.error('Нет playwright: npm i --no-save playwright-core (из папки bozor)'); process.exit(1) }
if (!fs.existsSync(web + 'config.js')) { console.error('Нет web/config.js, см. HANDOFF.md'); process.exit(1) }
export const O = path.join(here, 'out/'); fs.mkdirSync(O, { recursive: true })
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', svg: 'image/svg+xml', png: 'image/png' }
const srv = http.createServer((q, r) => { const f = path.join(web, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!f.startsWith(web) || !fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': (T[f.split('.').pop()] || 'application/octet-stream') + ';charset=utf-8' }); fs.createReadStream(f).pipe(r) })
await new Promise(k => srv.listen(0, '127.0.0.1', k)); srv.unref()
export const URL0 = `http://127.0.0.1:${srv.address().port}/`
export const start = () => pw.chromium.launch(process.platform === 'linux' ? {} : { channel: 'chrome' })
export const phone = { viewport: { width: 390, height: 844 }, locale: 'ru-RU', hasTouch: true, isMobile: true }
export const ok = (n, v) => { if (!v) process.exitCode = 1; console.log(v ? '✓' : '✗ ПРОВАЛ', n, v === true || !v ? '' : v) }
