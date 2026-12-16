import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '_site');
let count = 0;
async function check(dir) {
  for (const entry of await readdir(dir, {withFileTypes:true})) {
    const file = path.join(dir,entry.name);
    if (entry.isDirectory()) { await check(file); continue; }
    if (!entry.name.endsWith('.html')) continue;
    count++;
    const html = await readFile(file,'utf8');
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = match[1].replaceAll('&amp;','&');
      if (/^(?:https?:|mailto:|#|data:|\/)/.test(url)) continue;
      const target = path.resolve(dir, decodeURIComponent(url.split('#')[0].split('?')[0]));
      try { await access(target); }
      catch { throw Error(`链接失效：${path.relative(out,file)} → ${url}`); }
    }
  }
}
await check(out);
if (!count) throw Error('没有生成页面');
console.log(`已检查 ${count} 个页面的本地链接`);
