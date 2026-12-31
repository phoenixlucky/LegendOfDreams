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
const here = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.dirname(here);
const gallery = await readFile(path.join(out,'characters.html'),'utf8');
const characters = JSON.parse(await readFile(path.join(here,'characters.json'),'utf8'));
const supplements = JSON.parse(await readFile(path.join(here,'profile-supplements.json'),'utf8'));
if (characters.length !== 69) throw Error(`正式角色目录应有 69 条，当前为 ${characters.length} 条`);
const categories = ['神灵与化身','旧界','科技纪元','天庭','仙门','冥界','魔界'];
for (const category of categories) {
  const group = characters.filter(character => character.category === category);
  if (group.length && !gallery.includes(`data-character-group="${category}"`)) throw Error(`人物画廊缺少分类组：${category}`);
  if (!gallery.includes(`data-character-filter="${category}"`)) throw Error(`人物画廊缺少分类筛选：${category}`);
}
if (characters.some(character => !categories.includes(character.category))) throw Error('人物目录含未定义分类');
const sectOrder = ['feng-chu','zhang-yuhua','feng-you','feng-si-guan','feng-sui','feng-ying','feng-wu','feng-ao','feng-fei','feng-si','feng-jiu'];
const sectCards = characters.filter(c=>c.category==='仙门').map(c=>c.id);
if (sectCards.join(',') !== sectOrder.join(',')) throw Error('仙门人物未按师承与师门排行排列');
let previousSectPosition = -1;
for (const id of sectOrder) {
  const position = gallery.indexOf(`href="characters/${id}.html"`);
  if (position <= previousSectPosition) throw Error('仙门画廊顺序错误');
  previousSectPosition = position;
}
const creatorPosition = gallery.indexOf('href="characters/creator-origin.html"');
const lightPosition = gallery.indexOf('href="characters/yu-hua.html"');
const namelessPosition = gallery.indexOf('href="characters/nameless-one.html"');
if (characters.find(c=>c.id==='nameless-one')?.category !== '神灵与化身' || namelessPosition <= creatorPosition || namelessPosition >= gallery.indexOf('href="characters/otto.html"')) throw Error('门内无名者应列于创世元灵之后、奥托之前');
for (const id of ['otto','ao-antok']) {
  const position = gallery.indexOf(`href="characters/${id}.html"`);
  if (characters.find(c=>c.id===id)?.category !== '神灵与化身' || position <= creatorPosition || position >= lightPosition) throw Error('奥托与奥安托克应在神灵与化身前列');
}
for (const id of ['yu-hua','deity-earth','deity-water','deity-wind','deity-fire','deity-thought','deity-war','deity-love','deity-fate']) {
  if (creatorPosition < 0 || gallery.indexOf(`href="characters/${id}.html"`) <= creatorPosition) throw Error('创世元灵应排在创世九灵之前');
}
if (!gallery.includes('data-character-filter="全部"')) throw Error('人物画廊缺少全部筛选');
if (!gallery.includes('<main class="content archive" data-gallery-size="medium">')) throw Error('人物画廊默认档位应为中图');
const gallerySizes = [['small','小图'],['medium','中图'],['large','大图']];
const sizeButtons = [...gallery.matchAll(/<button([^>]*)data-gallery-size="(small|medium|large)"([^>]*)>([^<]+)<\/button>/g)];
if (sizeButtons.length !== gallerySizes.length) throw Error(`人物画廊应有小图、中图、大图三个切换按钮，当前 ${sizeButtons.length} 个`);
for (const [mode,label] of gallerySizes) {
  const button = sizeButtons.find(match => match[2] === mode);
  if (!button || button[4] !== label) throw Error(`人物画廊缺少尺寸按钮：${label}`);
  const selected = mode === 'medium';
  const attributes = button[1] + button[3];
  if ((attributes.match(/aria-pressed="true"/g)?.length || 0) !== Number(selected)) throw Error(`尺寸按钮按下状态不正确：${label}`);
  if ((attributes.match(/class="[^"]*\bselected\b[^"]*"/g)?.length || 0) !== Number(selected)) throw Error(`尺寸按钮选中样式不正确：${label}`);
}
const missingPortraits = [];
for (const character of characters) {
  if (typeof supplements[character.id] !== 'string' || !supplements[character.id].trim()) throw Error(`人物缺少补设：${character.name}`);
  if (!gallery.includes(`href="characters/${character.id}.html"`) || !gallery.includes(`<p>${character.description}</p>`)) throw Error(`人物画廊缺少简介或小传链接：${character.name}`);
  let hasPortrait = true;
  try { await access(path.join(siteRoot,'assets/images/characters',`${character.id}.webp`)); }
  catch { hasPortrait = false; missingPortraits.push(character.name); }
  const source = `images/characters/${hasPortrait ? `${character.id}.webp` : 'placeholder.svg'}`;
  const card = gallery.split(`href="characters/${character.id}.html"`)[1]?.split('</a>')[0] || '';
  if (!card.includes(`<img src="${source}"`)) throw Error(`人物卡片肖像未按文件回退：${character.name}`);
  if (hasPortrait && !card.includes(`alt="${character.name}角色肖像"`)) throw Error(`人物卡片原图替代文本不正确：${character.name}`);
  if (!hasPortrait && !card.includes(`alt="${character.name}角色画像待补"`)) throw Error(`人物卡片占位替代文本不正确：${character.name}`);
  const detail = await readFile(path.join(out,'characters',`${character.id}.html`),'utf8');
  const anchor = 'portrait-' + character.id;
  if (!gallery.includes('id="' + anchor + '"') ||
      !detail.includes('href="../characters.html#' + anchor + '"') ||
      !gallery.includes('class="portrait-zoom" href="' + source + '"'))
    throw Error('人物画廊缺少原画入口或返回定位 ' + character.name);
  if (!detail.includes('人物补设')) throw Error(`人物详情缺少补设：${character.name}`);
  if (!detail.includes('class="profile-facts"')) throw Error(`人物详情缺少档案：${character.name}`);
  for (const field of ['traits','relationships','journey']) {
    if (typeof character[field] !== 'string' || !character[field].trim()) throw Error(`人物档案缺少 ${field}：${character.name}`);
    const escaped = character[field].replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
    if (!detail.includes(escaped)) throw Error(`人物档案未生成 ${field}：${character.name}`);
  }
  const detailImage = `../${source}`;
  if (!detail.includes(`<img src="${detailImage}" alt="${hasPortrait ? `${character.name}角色肖像` : `${character.name}角色画像待补`}">`)) throw Error(`人物详情页肖像未正确生成：${character.name}`);
}
const home = await readFile(path.join(out,'index.html'),'utf8');
const synopsis = await readFile(path.join(siteRoot,'目录与梗概.md'),'utf8');
const entries = [...synopsis.matchAll(/^(\d+)\. \*\*[^\n]+?\*\*(.+)$/gm)];
if (entries.length !== 30) throw Error('目录搜索需要三十篇分章梗概');
const titles = [...synopsis.matchAll(/^\|[^|]+\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|/gm)];
if (titles.length !== 30) throw Error('总章目应列出三十章');
for (const [i, [, number, title]] of titles.entries()) {
  if (+number !== i + 1) throw Error('总章目章号不连续：' + number);
  const url = 'chapters/' + number.padStart(2,'0') + '.html';
  const [, section, summary] = entries[i];
  const indexed = (title + ' ' + summary.trim()).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
  if (+section !== i + 1 || !home.includes('data-search="' + indexed + '" href="' + url + '"'))
    throw Error('章题或梗概与目录搜索索引不符 ' + url);
  const chapter = await readFile(path.join(out,url),'utf8');
  const article = chapter.split('<article')[1]?.split('</article>')[0] ?? '';
  const parts = article.split('<details class="chapter-notes"><summary>本章记</summary>');
  const anchors = [...parts[0].matchAll(/<p id="(read-[a-f0-9]{16}-\d+)">/g)].map(m => m[1]);
  if (!anchors.length || new Set(anchors).size !== anchors.length ||
      parts[0].includes('<p>') || parts[1]?.includes('id="read-'))
    throw Error('续读段落标识缺失、重复或误入章记 ' + url);
  if (parts.length !== 2 || !parts[1].endsWith('</details>') ||
      !parts[1].replace(/<[^>]+>/g, '').trim() || parts[0].includes('<h3>本章记</h3>'))
    throw Error('章末应有一份默认收起的本章记 ' + url);
  if (parts[0].split('“').length !== parts[0].split('”').length)
    throw Error('正文双引号数量不匹配 ' + url);
  const card = home.split('href="' + url + '"').find(part => part.startsWith('><span class="chapter-num"'));
  if (!card?.split('</a>')[0].includes('<strong>' + title + '</strong>') ||
      !chapter.includes('<h1>' + title + '</h1>')) throw Error('章题与总章目不符：' + url + ' 应为 ' + title);
}
if (home.includes('<p>凤雏门下六弟子')) throw Error('首页精选人物卡片不应显示完整简介');
if (!home.includes('<section class="hero hero-cloudscape">') || !home.includes('class="landscape"')) throw Error('首页缺少云海仙山主视觉');
const styles = await readFile(path.join(out,'style.css'),'utf8');
for (const [, image] of styles.matchAll(/url\(["']?(images\/[^"')]+)["']?\)/g)) {
  await access(path.join(out, image));
}
const covers = [...home.matchAll(/class="world-card"[^>]*><img src="([^"]+)"/g)];
if (covers.length !== 4 || new Set(covers.map(match => match[1])).size !== 4)
  throw Error('首页应有四幅不同的设定封面');
for (const marker of ['.hero-cloudscape', '.landscape', 'font-display:swap', '@media(prefers-reduced-motion:reduce)', ':focus-visible', '.character-card:focus-visible', '.kicker{color:#80693b', '.reading-wrap .prose>.kicker{color:#80693b', 'body.night .reading-wrap .prose>.kicker{color:#dfca91']) {
  if (!styles.includes(marker)) throw Error(`全站样式缺少视觉或无障碍规则：${marker}`);
}
if (!home.includes('src="images/cloudscape.webp"') || !home.includes('fetchpriority="high"')) throw Error('首页山水长卷加载配置缺失');
await access(path.join(out,'title.ttf'));
console.log(`已检查 ${count} 个页面的本地链接、${characters.length} 张人物卡片与 ${missingPortraits.length} 个画像占位`);

const { scenes } = await import('./scenes.mjs');
const scenePage = await readFile(path.join(out,'scenes.html'),'utf8');
if (new Set(scenes.map(s=>s.id)).size !== scenes.length) throw Error('场景编号重复');
for (const scene of scenes) {
  if (!scenePage.includes('href="scenes/'+scene.id+'.html"') ||
      !scenePage.includes('data-scene-realm="'+scene.realm+'"')) throw Error('场景画廊缺少：'+scene.name);
  const detail = await readFile(path.join(out,'scenes',scene.id+'.html'),'utf8');
  const sceneAnchor = 'scene-' + scene.id;
  const entry = scenePage.split('id="' + sceneAnchor + '"')[1]?.split('</article>')[0];
  if (!entry?.includes('class="scene-thumb" href="images/scenes/' + scene.image + '"') ||
      !entry.includes('class="scene-caption" href="scenes/' + scene.id + '.html"') ||
      !detail.includes('href="../scenes.html#' + sceneAnchor + '"'))
    throw Error('场景原画、详情入口或返回定位异常 ' + scene.name);
  if (!scenePage.includes('data-scene-filter="' + scene.realm + '"'))
    throw Error('场景缺少区域筛选入口 ' + scene.realm);
  if (scene.chapter) {
    const url = 'chapters/' + String(scene.chapter).padStart(2,'0') + '.html';
    const html = await readFile(path.join(out,url),'utf8');
    const art = html.indexOf('src="../images/scenes/' + scene.image + '"');
    const first = html.indexOf('<p id="read-');
    const last = html.lastIndexOf('<p id="read-');
    const figure = '<figure id="art-' + scene.id + '"';
    const misplaced = scene.after
      ? !html.includes(scene.after + '</p>' + figure) || art >= last
      : scene.ending ? art < last : art > first;
    if (art < 0 || misplaced || !html.includes(figure) ||
        !detail.includes('href="../' + url + '#art-' + scene.id + '"') ||
        art > html.indexOf('<details class="chapter-notes">') ||
        !html.includes('href="../scenes/' + scene.id + '.html"') ||
        !detail.includes('href="../' + url + '"'))
      throw Error('章节插画位置或场景互链异常 ' + scene.name);
  }
  if (!detail.includes(scene.name) || !detail.includes('../world/')) throw Error('场景详情缺少设定链接：'+scene.name);
}
