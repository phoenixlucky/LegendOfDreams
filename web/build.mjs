import { readFile, readdir, mkdir, writeFile, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const out = path.join(here, '_site');
const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nums = ['一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','二十一','二十二','二十三','二十四','二十五','二十六','二十七','二十八','二十九','三十'];
const chapterDir = path.join(root, '章节');
const files = (await readdir(chapterDir)).filter(f => f.endsWith('.md'));
const chapters = [];
for (const file of files) {
  const match = file.match(/^梦神录([^ ]+)\s+(.+)\.md$/);
  if (!match || !nums.includes(match[1])) throw Error('无法识别章节：' + file);
  const n = nums.indexOf(match[1]) + 1;
  const raw = await readFile(path.join(chapterDir, file), 'utf8');
  const lines = raw.trim().split(/\r?\n/);
  const first = lines.findIndex(line => line.trim());
  const second = lines.findIndex((line,i) => i > first && line.trim());
  const body = lines.slice(first + 1);
  if (lines[first].startsWith('上古卷轴')) body.splice(0, second - first);
  const content = body.join('\n').trim();
  chapters.push({ n, title: match[2], body:content, volume: n <= 10 ? 1 : n <= 20 ? 2 : 3 });
}
chapters.sort((a,b) => a.n-b.n);
if (new Set(chapters.map(c => c.n)).size !== chapters.length) throw Error('章节编号重复');
const lore = [];
async function collect(dir, group) {
  for (const entry of await readdir(dir, {withFileTypes:true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await collect(full, entry.name);
    else if (entry.name.endsWith('.md') && !entry.name.includes('设计稿')) {
      lore.push({title:entry.name.slice(0,-3), group:group || '世界总纲', body:await readFile(full,'utf8')});
    }
  }
}
await collect(path.join(root,'world'), '');
lore.sort((a,b) => (a.group === '世界总纲' ? -1 : b.group === '世界总纲' ? 1 : a.group.localeCompare(b.group,'zh-CN')) || a.title.localeCompare(b.title,'zh-CN'));
lore.forEach((l,i) => l.id = String(i+1).padStart(2,'0'));
const pad = n => String(n).padStart(2,'0');
const characters = JSON.parse(await readFile(path.join(here,'characters.json'),'utf8'));
const characterImageDir = path.join(root,'assets/images/characters');
const portraitIds = new Set((await readdir(characterImageDir)).filter(file => file.endsWith('.webp')).map(file => file.slice(0,-5)));
const logo = '<span class="seal" aria-hidden="true">梦</span>';
const icon = (name, size=18) => {
  const shapes = {
    book:'<path d="M3 5.5c4-1.5 7-1 9 1.5 2-2.5 5-3 9-1.5v13c-4-1.5-7-1-9 1.5-2-2.5-5-3-9-1.5z"/><path d="M12 7v13"/>',
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    grid:'<rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/>',
    tree:'<path d="M12 21v-8m0 4-5-4m5 2 5-5M5 14a4 4 0 0 1 0-8 4 4 0 0 1 7-2 4 4 0 0 1 7 3 4 4 0 0 1 0 8"/>',
    chevron:'<path d="m9 6 6 6-6 6"/>'
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
};
const header = (base, active) => `<header class="site-header"><div class="header-inner"><a class="brand" href="${base}index.html">${logo}<span><strong>梦神录</strong><small>LEGEND OF DREAMS</small></span></a><nav aria-label="主导航"><a class="${active==='home'?'active':''}" href="${base}index.html">首页</a><a class="${active==='chapters'?'active':''}" href="${base}index.html#chapters">章节目录</a><a class="${active==='characters'?'active':''}" href="${base}characters.html">人物画廊</a><a class="${active==='lore'?'active':''}" href="${base}world.html">世界设定</a></nav><a class="header-read" data-continue href="${base}chapters/01.html">${icon('book')}<span>继续阅读</span></a></div></header>`;
const footer = base => `<footer><div><span>梦神录 · 东方奇幻长篇</span><a href="${base}index.html">返回首页 ↑</a></div></footer>`;
const page = (title, base, active, content, extra='') => `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#193d3d"><title>${escape(title)} · 梦神录</title><link rel="stylesheet" href="${base}style.css"></head><body data-base="${base}">${header(base,active)}${content}${footer(base)}${extra}<script src="${base}app.js" defer></script></body></html>`;
const landscape = `<svg class="landscape" viewBox="0 0 1440 440" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
<linearGradient id="far-mountain" x2="0" y2="1"><stop stop-color="#bed1bd" stop-opacity=".62"/><stop offset="1" stop-color="#7eaa9e" stop-opacity=".72"/></linearGradient>
<linearGradient id="near-mountain" x2="0" y2="1"><stop stop-color="#528176" stop-opacity=".86"/><stop offset="1" stop-color="#244c4b"/></linearGradient>
<linearGradient id="cloud-bank" x2="0" y2="1"><stop stop-color="#f2f5e7" stop-opacity=".26"/><stop offset="1" stop-color="#e9eedc" stop-opacity=".04"/></linearGradient>
<radialGradient id="moon-glow"><stop stop-color="#f5e8bd" stop-opacity=".7"/><stop offset=".32" stop-color="#e7d9ad" stop-opacity=".19"/><stop offset="1" stop-color="#e7d9ad" stop-opacity="0"/></radialGradient>
</defs>
<circle cx="1100" cy="148" r="166" fill="url(#moon-glow)"/><circle cx="1100" cy="148" r="54" fill="#f1e9cf" fill-opacity=".52"/>
<g class="landscape-stars" fill="#fff2c7"><circle cx="915" cy="94" r="2.1"/><circle cx="1022" cy="56" r="1.5"/><circle cx="1196" cy="87" r="1.8"/><circle cx="1281" cy="142" r="1.3"/><circle cx="868" cy="156" r="1.4"/><circle cx="1338" cy="92" r="1.7"/></g>
<g class="landscape-mist" fill="url(#cloud-bank)"><path d="M0 256Q108 220 212 250T420 242 624 255 814 236 1024 258 1230 233 1440 255V440H0Z"/><path d="M0 292Q138 260 286 286T566 275 824 300 1090 270 1328 296 1440 279V440H0Z"/></g>
<g fill="url(#far-mountain)"><path d="M0 296 94 239 150 257 230 171 274 220 334 207 428 278 507 234 570 268 658 185 717 243 781 221 872 289 961 236 1028 260 1112 173 1179 230 1240 205 1330 274 1397 239 1440 260V440H0Z"/><path d="M0 329 106 282 179 302 271 238 321 277 384 262 472 326 554 291 640 329 744 274 806 313 902 282 990 330 1083 286 1162 315 1253 250 1311 292 1379 275 1440 300V440H0Z"/></g>
<g fill="url(#near-mountain)"><path d="M0 357 111 311 177 332 255 285 318 326 402 301 487 353 565 326 656 364 747 315 819 349 914 322 1005 369 1088 327 1170 352 1254 309 1335 342 1408 319 1440 331V440H0Z"/></g>
<g fill="none" stroke="#e4e6ca" stroke-opacity=".24"><path d="M0 374Q142 345 272 368T534 367 798 374 1051 363 1301 369 1440 360"/><path d="M0 391Q142 362 272 385T534 384 798 391 1051 380 1301 386 1440 377"/></g></svg>`;
const chapterRows = chapters.map(c => `<a class="chapter-card" data-chapter data-volume="${c.volume}" data-search="${escape(c.title+' '+nums[c.n-1]+' '+c.n)}" href="chapters/${pad(c.n)}.html"><span class="chapter-num">${pad(c.n)}</span><span class="chapter-info"><small>第${nums[c.n-1]}章</small><strong>${escape(c.title)}</strong></span><span class="card-arrow">${icon('chevron',16)}</span></a>`).join('');
const worldCards = lore.filter(l => l.group === '世界总纲' || ['创世神系谱','混元杀神领域与禁术','世界树与科技纪元'].includes(l.title)).map(l => `<a class="world-card" href="world/${l.id}.html"><span>${icon('tree',22)}</span><small>${escape(l.group)}</small><strong>${escape(l.title)}</strong><b>查看设定 ${icon('arrow',15)}</b></a>`).join('');
const characterCard = (c,base='',showDescription=false) => {
  const hasPortrait = portraitIds.has(c.id);
  const image = hasPortrait ? `${base}images/characters/${c.id}.webp` : `${base}images/characters/placeholder.svg`;
  const alt = hasPortrait ? `${c.name}角色肖像` : `${c.name}角色画像待补`;
  return `<a class="character-card" data-character data-category="${escape(c.category)}" href="${base}characters/${c.id}.html"><div class="portrait${hasPortrait?'':' portrait-missing'}"><img src="${image}" alt="${escape(alt)}" loading="lazy"></div><div class="character-caption"><small>${escape(c.category)}</small><strong>${escape(c.name)}</strong><span>${escape(c.subtitle)}</span>${showDescription?`<p>${escape(c.description)}</p>`:''}</div></a>`;
};
const home = `<main><section class="hero hero-cloudscape">${landscape}<div class="hero-inner"><div class="hero-copy"><div class="eyebrow"><i></i> 东方奇幻长篇 <span>·</span> 全书完结</div><h1>梦神录</h1><p class="hero-sub">天地入梦，万界成书。</p><p class="hero-desc">从上古神话到世界树的觉醒，在仙道与科技交汇之处，探寻九子同出的宿命。</p><div class="hero-actions"><a class="primary" href="chapters/01.html">${icon('book')} 开始阅读 ${icon('arrow')}</a><a class="secondary" href="#chapters">浏览目录</a></div></div><div class="hero-art"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><figure><img src="images/七仙女.webp" alt="玉帝七女 · 七仙女插画"><figcaption>天界人物志 <span>·</span> 七仙女</figcaption></figure></div></div></section>
<section class="content" id="chapters"><div class="section-heading"><div><div class="kicker">THE CHAPTERS</div><h2>章节目录</h2></div><span class="count">${chapters.length} 章 · 已完结</span></div><div class="directory-tools"><div class="filters" role="group" aria-label="卷次筛选"><button class="selected" data-filter="all">全部章节</button><button data-filter="1">第一卷</button><button data-filter="2">第二卷</button><button data-filter="3">第三卷</button></div><label class="search">${icon('search',17)}<input id="search" type="search" placeholder="搜索章节标题" aria-label="搜索章节标题"></label></div><div class="chapter-grid">${chapterRows}</div><p id="empty" hidden>没有找到匹配的章节。</p></section>
<section class="content world-section"><div class="section-heading"><div><div class="kicker">CHARACTER GALLERY</div><h2>人物画廊</h2></div><a class="text-link" href="characters.html">全部人物 ${icon('arrow',16)}</a></div><div class="character-grid">${characters.slice(0,4).map(c=>characterCard(c)).join('')}</div></section>
<section class="content world-section"><div class="section-heading"><div><div class="kicker">WORLD ARCHIVE</div><h2>世界设定</h2></div><a class="text-link" href="world.html">全部设定 ${icon('arrow',16)}</a></div><div class="world-grid">${worldCards}</div></section></main>`;
await rm(out,{recursive:true,force:true});
for (const dir of ['', 'chapters','world','images/characters','characters']) await mkdir(path.join(out,dir),{recursive:true});
await copyFile(path.join(characterImageDir,'placeholder.svg'),path.join(out,'images/characters/placeholder.svg'));
const save = (f,s) => writeFile(path.join(out,f),s,'utf8');
await save('index.html',page('东方奇幻长篇', '', 'home',home));
const loreIndex = `<main class="content archive"><div class="kicker">WORLD ARCHIVE</div><h1>世界设定</h1><p class="intro">神系、地理与秘术，收录《梦神录》的世界设定。</p>${[...new Set(lore.map(l=>l.group))].map(g=>`<h2>${escape(g)}</h2><div class="world-grid">${lore.filter(l=>l.group===g).map(l=>`<a class="world-card" href="world/${l.id}.html"><small>${escape(g)}</small><strong>${escape(l.title)}</strong><b>查看设定 ${icon('arrow',15)}</b></a>`).join('')}</div>`).join('')}</main>`;
await save('world.html',page('世界设定','','lore',loreIndex));
const categories = ['仙门','天庭','冥界','科技纪元','旧界'];
const gallerySizes = [['small','小图'],['medium','中图'],['large','大图']];
const gallery = `<main class="content archive" data-gallery-size="medium">
<div class="kicker">CHARACTER GALLERY</div><h1>人物画廊</h1><p class="intro">三界人物志，循着肖像走近《梦神录》中的人物。</p>
<div class="gallery-controls">
  <div class="filters gallery-filters" role="group" aria-label="人物分类">${['全部',...categories].map((g,i)=>`<button class="${i===0?'selected':''}" data-character-filter="${g}" aria-pressed="${i===0}">${g}</button>`).join('')}</div>
  <div class="filters gallery-sizes" role="group" aria-labelledby="gallery-size-label"><span class="gallery-sizes-label" id="gallery-size-label">图片尺寸</span>${gallerySizes.map(([mode,label])=>`<button type="button" class="${mode==='medium'?'selected':''}" data-gallery-size="${mode}" aria-pressed="${mode==='medium'}">${label}</button>`).join('')}</div>
</div>
${categories.map(category=>{const group=characters.filter(c=>c.category===category);return group.length?`<section class="character-group" data-character-group="${escape(category)}"><h2>${escape(category)}<span>${group.length} 位</span></h2><div class="character-grid">${group.map(c=>characterCard(c,'',true)).join('')}</div></section>`:''}).join('')}</main>`;
await save('characters.html',page('人物画廊','','characters',gallery));
for (const c of characters) {
  const related = lore.find(l=>l.title===c.lore);
  if (!related) throw Error('人物关联设定不存在：'+c.lore);
   const hasPortrait = portraitIds.has(c.id);
   const image = hasPortrait ? `../images/characters/${c.id}.webp` : '../images/characters/placeholder.svg';
   const alt = hasPortrait ? `${c.name}角色肖像` : `${c.name}角色画像待补`;
   const detail = `<main class="content character-detail"><a class="text-link" href="../characters.html">← 返回人物画廊</a><div class="character-profile"><figure><img src="${image}" alt="${escape(alt)}"></figure><div><div class="kicker">CHARACTER GALLERY · ${escape(c.category)}</div><h1>${escape(c.name)}</h1><p class="profile-subtitle">${escape(c.subtitle)}</p><p class="profile-description">${escape(c.description)}</p><a class="primary" href="../world/${related.id}.html">相关设定 · ${escape(related.title)} ${icon('arrow')}</a></div></div></main>`;
   await save(`characters/${c.id}.html`,page(c.name,'../','characters',detail));
   if (hasPortrait) await copyFile(path.join(characterImageDir,c.id+'.webp'),path.join(out,'images/characters',c.id+'.webp'));
}
function markdown(raw) {
  const html = marked.parse(raw.replaceAll('/assets/images/七仙女.webp','../images/七仙女.webp').replaceAll('/assets/images/characters/','../images/characters/'));
  return html.replace(/<a href="([^"]+\.md(?:#[^"]*)?)"[^>]*>([\s\S]*?)<\/a>/g, (_,href,label) => {
    if (/^https?:/.test(href)) return _;
    const filename = decodeURIComponent(href.split('#')[0]).split('/').at(-1).slice(0,-3);
    const target = lore.find(l => l.title === filename);
    return target ? `<a href="../world/${target.id}.html">${label}</a>` : label;
  });
}
for (const c of chapters) {
  const prev = chapters[chapters.indexOf(c)-1], next = chapters[chapters.indexOf(c)+1];
  const body = `<main class="reading-wrap"><div class="reading-top"><a href="../index.html#chapters">← 章节目录</a><div class="reading-tools"><button id="smaller" aria-label="缩小字号">A−</button><button id="larger" aria-label="增大字号">A+</button><button id="theme">夜间</button></div></div><article class="prose" data-reading="${c.n}"><div class="kicker">第${nums[c.n-1]}章 · CHAPTER ${pad(c.n)}</div><h1>${escape(c.title)}</h1><div class="rule">◆</div>${markdown(c.body)}</article><div class="chapter-nav">${prev?`<a href="${pad(prev.n)}.html">← 上一章</a>`:'<span></span>'}${next?`<a href="${pad(next.n)}.html">下一章 →</a>`:'<a href="../index.html#chapters">返回目录 →</a>'}</div></main>`;
  await save(`chapters/${pad(c.n)}.html`,page(c.title,'../','chapters',body));
}
for (const l of lore) {
  const body = `<main class="reading-wrap"><div class="reading-top"><a href="../world.html">← 世界设定</a><div class="reading-tools"><button id="smaller" aria-label="缩小字号">A−</button><button id="larger" aria-label="增大字号">A+</button><button id="theme">夜间</button></div></div><article class="prose"><div class="kicker">${escape(l.group)}</div>${l.body.startsWith('# ')?'':`<h1>${escape(l.title)}</h1>`}${markdown(l.body)}</article><div class="chapter-nav"><a href="../world.html">返回设定索引</a></div></main>`;
  await save(`world/${l.id}.html`,page(l.title,'../','lore',body));
}
for (const f of ['style.css','app.js']) await copyFile(path.join(here,f),path.join(out,f));
await copyFile(path.join(root,'assets/images/七仙女.webp'),path.join(out,'images/七仙女.webp'));
await save('.nojekyll','');
console.log(`已生成 ${chapters.length} 章、${lore.length} 篇设定 → ${out}`);
