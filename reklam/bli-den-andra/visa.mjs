// Shows the films on the phone, with the texts to post: node visa.mjs → http://<this computer>:8096. Only on the own network.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('film/', import.meta.url));
const FILES = { '/kort.mp4': 'video/mp4', '/film.mp4': 'video/mp4', '/omslag.jpg': 'image/jpeg' };
const safe = (text) => text.replace(/[&<>"]/g, (one) => `&#${one.charCodeAt(0)};`);
const made = (name) => `/${name}?${Math.round(statSync(ROOT + name).mtimeMs)}`;
/** The texts stand under one heading for each app. */
const texts = () =>
  readFileSync(ROOT + 'texter.md', 'utf8').replace(/\r/g, '').split(/^## /m).slice(1).map((part) => {
    const at = part.indexOf('\n');
    return { app: part.slice(0, at).trim(), text: part.slice(at).trim() };
  });
const page = () => `<!doctype html><html lang="sv"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#f4efe4"><title>Bli den andra</title>
<style>*{box-sizing:border-box;margin:0}body{min-height:100svh;background:#f4efe4;color:#12294a;font:500 16px/1.5 system-ui,sans-serif;padding:max(16px,env(safe-area-inset-top)) 16px 40px}main{max-width:460px;margin:auto;display:grid;gap:14px}h1{font-size:26px;line-height:1.2}h2{font-size:20px;line-height:1.3;margin-top:22px}p,small{color:#46587a}video,img{display:block;width:100%;aspect-ratio:9/16;border-radius:22px;background:#dfe6f2}img{width:46%}.go{display:block;color:#fff;background:#06886c;text-decoration:none;text-align:center;border-radius:999px;padding:15px 26px;font-weight:600}article{background:#fffdf8;border-radius:20px;padding:16px;display:grid;gap:12px}article b{font-size:17px}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}button,.calm{font:inherit;font-weight:600;color:#06664f;background:#dff0e8;border:0;border-radius:999px;padding:13px 20px;text-align:center;text-decoration:none}.cover{display:flex;gap:16px;align-items:center}.cover div{display:grid;gap:12px;flex:1}</style>
<main><h1>Korta filmen</h1><p>20 sekunder. Samma fil passar TikTok, Instagram och Facebook.</p>
<video src="${made('kort.mp4')}" poster="${made('omslag.jpg')}" controls playsinline preload="metadata"></video><a class="go" href="${made('kort.mp4')}" download="teoriproffs-kort.mp4">Ladda ner filmen</a>
<h2>Texter att klistra in</h2>${texts().map(({ app, text }) => `<article><b>${safe(app)}</b><pre>${safe(text)}</pre><button>Kopiera texten</button></article>`).join('')}
<h2>Omslag</h2><div class="cover"><img src="${made('omslag.jpg')}" alt="Varannan kuggar teoriprovet"><div><p>Bilden som syns på profilen.</p><a class="calm" href="${made('omslag.jpg')}" download="teoriproffs-omslag.jpg">Ladda ner</a></div></div>
<h2>Långa filmen</h2><p>51 sekunder.</p><video src="${made('film.mp4')}" controls playsinline preload="metadata"></video><a class="calm" href="${made('film.mp4')}" download="teoriproffs-film.mp4">Ladda ner</a></main>
<script>for (const button of document.querySelectorAll('button')) button.onclick = () => { const box = document.createElement('textarea'); box.value = button.previousElementSibling.textContent; box.style.cssText = 'position:fixed;opacity:0'; document.body.append(box); box.select(); const done = document.execCommand('copy'); box.remove(); button.textContent = done ? 'Kopierad' : 'Håll på texten och kopiera'; setTimeout(() => (button.textContent = 'Kopiera texten'), 2000); };</script></html>`;
createServer((ask, answer) => {
  const path = new URL(ask.url, 'http://x').pathname;
  if (path === '/') return answer.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(page());
  const file = ROOT + path.slice(1);
  if (!FILES[path] || !existsSync(file)) return answer.writeHead(404).end();
  const size = statSync(file).size;
  const range = /^bytes=(\d*)-(\d*)$/.exec(ask.headers.range ?? '');
  const from = range ? (range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))) : 0;
  const to = range && range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  if (from > to) return answer.writeHead(416, { 'content-range': `bytes */${size}` }).end();
  answer.writeHead(range ? 206 : 200, { 'content-type': FILES[path], 'accept-ranges': 'bytes', 'content-length': to - from + 1, ...(range ? { 'content-range': `bytes ${from}-${to}/${size}` } : {}) });
  if (ask.method === 'HEAD') return answer.end();
  return createReadStream(file, { start: from, end: to }).on('error', () => answer.destroy()).pipe(answer);
}).listen(8096, () => console.log(Object.values(networkInterfaces()).flat().filter((one) => one.family === 'IPv4' && !one.internal).map((one) => `http://${one.address}:8096`).join('\n')));
