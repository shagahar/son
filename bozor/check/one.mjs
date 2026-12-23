// Собирает приложение в один файл check/out/bozor.html: открывается без сервера
import fs from 'fs'; import { O } from './lib.mjs'
const r = f => fs.readFileSync(new URL('../web/' + f, import.meta.url), 'utf8'), src = r('index.html')
const js = ['config.js', ...[...src.matchAll(/<script src="([^"]+)" defer/g)].map(m => m[1]).filter(f => !/^http|config/.test(f))].map(r).join('\n').replaceAll('</script', '<\\/script')
const h = src.replace('<link rel="stylesheet" href="style.css">', () => '<style>' + r('style.css') + '</style>').replace(/<script src="[^"]+" defer><\/script>\n/g, '').replace('</body>', () => '<script>' + js + '</script>\n</body>')
fs.writeFileSync(O + 'bozor.html', h); console.log(O + 'bozor.html', h.length)
