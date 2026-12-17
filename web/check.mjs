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
const gallery = await readFile(path.join(out,'characters.html'),'utf8');
const characters = JSON.parse(await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)),'characters.json'),'utf8'));
for (const category of ['仙门','冥界','科技纪元']) {
  const group = characters.filter(character => character.category === category);
  if (group.length && !gallery.includes(`data-character-group="${category}"`)) throw Error(`人物画廊缺少分类组：${category}`);
}
for (const character of characters) {
  if (!gallery.includes(`href="characters/${character.id}.html"`) || !gallery.includes(`<p>${character.description}</p>`)) throw Error(`人物画廊缺少简介或小传链接：${character.name}`);
}
const home = await readFile(path.join(out,'index.html'),'utf8');
if (home.includes('<p>凤雏门下六弟子')) throw Error('首页精选人物卡片不应显示完整简介');
console.log(`已检查 ${count} 个页面的本地链接`);
