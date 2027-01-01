import { readFile, readdir, mkdir, writeFile, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { scenes } from './scenes.mjs';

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
  // 前几章另有卷轴名，旧文件名只用于确定章号。
  const heading = lines.findIndex(line => line.trim() && !line.startsWith('上古卷轴'));
  if (heading < 0) throw Error('缺少章题：' + file);
  const title = lines[heading].trim().replace(/^##\s*/, '').replace(/^梦神录[一二三四五六七八九十]+：/, '');
  const content = lines.slice(heading + 1).join('\n').trim();
  chapters.push({ n, title, body:content, volume: n <= 10 ? 1 : n <= 20 ? 2 : 3 });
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
const supplements = JSON.parse(await readFile(path.join(here,'profile-supplements.json'),'utf8'));
const characterImageDir = path.join(root,'assets/images/characters');
const portraitIds = new Set((await readdir(characterImageDir)).filter(file => file.endsWith('.webp')).map(file => file.slice(0,-5)));
const logo = '<svg class="seal" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="none" stroke="currentColor"/><circle cx="30" cy="13" r="4" fill="#bd5e37"/><path fill="currentColor" d="M3 30 13 18l3 3L22 9l9 17 5-6 9 10-9-6-5 9-9-17-8 15 2-7-3-2zM6 34q9-3 18 0t18 0q-8 5-18 2T6 34m7 5q4-2 10 0t12 0q-6 4-12 2z"/></svg>';
const icon = (name, size=18) => {
  const shapes = {
    book:'<path d="M3 5.5c4-1.5 7-1 9 1.5 2-2.5 5-3 9-1.5v13c-4-1.5-7-1-9 1.5-2-2.5-5-3-9-1.5z"/><path d="M12 7v13"/>',
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
    grid:'<rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/>',
    tree:'<path d="M12 21v-8m0 4-5-4m5 2 5-5M5 14a4 4 0 0 1 0-8 4 4 0 0 1 7-2 4 4 0 0 1 7 3 4 4 0 0 1 0 8"/>',
    chevron:'<path d="m9 6 6 6-6 6"/>'
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
};
const otherSites = [
  ['theAIKing', 'The AI King'],
  ['FrontEndEffect', '微光实验室'],
  ['tao-of-strategy', '谋略之道'],
  ['tech-stack-tree', '技术栈图谱'],
  ['WindowsAlter', 'WindowsAlter'],
  ['world_cup', '2026 世界杯预测'],
];
const siteMenu = `<details class="site-menu"><summary>其他网站</summary><div class="site-links">${otherSites.map(([slug, name]) =>
  `<a href="https://phoenixlucky.github.io/${slug}/" target="_blank" rel="noopener">${name}${icon('arrow', 15)}</a>`
).join('')}</div></details>`;
const header = (base, active) => `<header class="site-header"><div class="header-inner"><a class="brand" href="${base}index.html">${logo}<span><strong>梦神录</strong><small>LEGEND OF DREAMS</small></span></a><nav aria-label="主导航"><a class="${active==='home'?'active':''}" href="${base}index.html">首页</a><a class="${active==='chapters'?'active':''}" href="${base}index.html#chapters">章节目录</a><a class="${active==='characters'?'active':''}" href="${base}characters.html">人物画廊</a><a class="${active==='lore'?'active':''}" href="${base}world.html">世界设定</a><a class="${active==='scenes'?'active':''}" href="${base}scenes.html">世界场景图</a></nav><div class="header-actions"><a class="main-site" href="https://phoenixlucky.github.io/#sites" aria-label="返回主站的站点列表">主站 ${icon('arrow',15)}</a>${siteMenu}<a class="header-read" data-continue data-count="${chapters.length}" href="${base}chapters/01.html">${icon('book')}<span>继续阅读</span></a></div></div></header>`;
const footer = base => `<footer><div><span>梦神录 · 东方奇幻长篇</span><a href="${base}index.html">返回首页 ↑</a></div></footer>`;
const page = (title, base, active, content, extra='') => `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#193d3d"><title>${escape(title)} · 梦神录</title><link rel="stylesheet" href="${base}style.css"></head><body data-base="${base}">${header(base,active)}${content}${footer(base)}${extra}<script src="${base}app.js" defer></script></body></html>`;
const synopsis = await readFile(path.join(root, '目录与梗概.md'), 'utf8');
const summaries = new Map([...synopsis.matchAll(/^(\d+)\. \*\*[^\n]+?\*\*(.+)$/gm)]
  .map(([, number, text]) => [Number(number), text.trim()]));
for (const c of chapters) {
  if (!summaries.get(c.n)) throw Error('缺少用于目录搜索的分章梗概，章号 ' + c.n);
}
const chapterRows = chapters.map(c => `<a class="chapter-card" data-chapter data-volume="${c.volume}" data-number="${c.n}" data-numeral="${nums[c.n-1]}" data-search="${escape(c.title+' '+summaries.get(c.n))}" href="chapters/${pad(c.n)}.html"><span class="chapter-num">${pad(c.n)}</span><span class="chapter-info"><small>第${nums[c.n-1]}章</small><strong>${escape(c.title)}</strong></span><span class="card-arrow">${icon('chevron',16)}</span></a>`).join('');
const covers = {
  '设定总纲': 'atlas',
  '创世神系谱': 'characters/creator-origin',
  '混元杀神领域与禁术': 'characters/nameless-one',
  '世界树与科技纪元': 'scenes/worldtree'
};
const worldCards = lore.filter(l => covers[l.title]).map(l => `<a class="world-card" href="world/${l.id}.html"><img src="images/${covers[l.title]}.webp" alt="" loading="lazy"><small>${escape(l.group)}</small><strong>${escape(l.title)}</strong><b>查看设定 ${icon('arrow',15)}</b></a>`).join('');
const characterCard = (c,base='',showDescription=false) => {
  const hasPortrait = portraitIds.has(c.id);
  const image = hasPortrait ? `${base}images/characters/${c.id}.webp` : `${base}images/characters/placeholder.svg`;
  const alt = hasPortrait ? `${c.name}角色肖像` : `${c.name}角色画像待补`;
  const card = `<a class="character-card" data-character data-category="${escape(c.category)}" href="${base}characters/${c.id}.html"><div class="portrait${hasPortrait?'':' portrait-missing'}"><img src="${image}" alt="${escape(alt)}" loading="lazy"></div><div class="character-caption"><small>${escape(c.category)}</small><strong>${escape(c.name)}</strong><span>${escape(c.subtitle)}</span>${showDescription?`<p>${escape(c.description)}</p>`:''}</div></a>`;
  if (!showDescription) return card;
  return `<div class="portrait-entry" id="portrait-${c.id}">${card}<a class="portrait-zoom" href="${image}" aria-label="查看大图 · ${escape(c.name)}">⤢</a></div>`;
};
const home = `<main><section class="hero hero-cloudscape">
  <img class="landscape" src="images/cloudscape.webp" alt="" fetchpriority="high">
  <div class="hero-inner">
    <div class="eyebrow">东方奇幻长篇</div>
    <h1>梦神录<span>完结</span></h1>
    <p class="hero-sub">天地入梦，万界成书。</p>
    <p class="hero-desc">从上古神话到世界树的觉醒，随凤翱踏入仙道与科技交汇的万界，揭开「九子同出」背后的秘密。</p>
    <div class="hero-actions"><a class="primary" href="chapters/01.html">${icon('book',20)} 开始阅读 ${icon('arrow')}</a><a class="secondary" href="#chapters">${icon('list')} 浏览目录</a></div>
  </div>
</section>
<section class="content" id="chapters"><div class="section-heading"><h2>章节目录</h2><span class="count" role="status">${chapters.length} 章 · 全三卷</span></div><div class="directory-tools"><div class="filters" role="group" aria-label="卷次筛选"><button class="selected" data-filter="all">全部章节</button><button data-filter="1">第一卷</button><button data-filter="2">第二卷</button><button data-filter="3">第三卷</button></div><label class="search">${icon('search',17)}<input id="search" type="search" placeholder="搜章号、章题、人物或情节" aria-label="搜章号、章题、人物或情节"></label></div><div class="chapter-grid">${chapterRows}</div><p id="empty" hidden>没有找到匹配的章节。<button type="button" id="reset-search">清除筛选</button></p></section>
<section class="content world-section"><div class="section-heading"><div><div class="kicker">CHARACTER GALLERY</div><h2>人物画廊</h2></div><a class="text-link" href="characters.html">全部人物 ${icon('arrow',16)}</a></div><div class="character-grid">${['feng-ao','feng-jiu','feng-chu','zhang-yuhua'].map(id=>characterCard(characters.find(c=>c.id===id))).join('')}</div></section>
<section class="content world-section"><div class="section-heading"><div><div class="kicker">WORLD ARCHIVE</div><h2>世界设定</h2></div><a class="text-link" href="scenes.html">世界场景图 ${icon('arrow',16)}</a><a class="text-link" href="world.html">全部设定 ${icon('arrow',16)}</a></div><div class="world-grid">${worldCards}</div></section></main>`;
await rm(out,{recursive:true,force:true});
for (const dir of ['', 'chapters','world','images/characters','characters','images/scenes','scenes']) await mkdir(path.join(out,dir),{recursive:true});
await copyFile(path.join(characterImageDir,'placeholder.svg'),path.join(out,'images/characters/placeholder.svg'));
const save = (f,s) => writeFile(path.join(out,f),s,'utf8');
await save('index.html',page('东方奇幻长篇', '', 'home',home));
const archiveBanner = (title, label, summary) => `
  <header class="archive-banner">
    <div class="banner-copy">
      <div class="eyebrow">${label}</div>
      <h1>${title}</h1>
      <p>${summary}</p>
    </div>
  </header>`;
const loreGroups = [...new Set(lore.map(l=>l.group))];
const loreIndex = `<main class="content archive lore-archive">
  ${archiveBanner('世界设定','万界卷宗', '神系、地理与秘术，共收录 ' + lore.length + ' 篇设定。')}
  ${loreGroups.map(group=>{
    const entries = lore.filter(l=>l.group===group);
    return `<section class="lore-group">
      <h2>${escape(group)}</h2>
      <div class="lore-list">${entries.map(l=>`<a href="world/${l.id}.html"><span>${l.id}</span>${escape(l.title)}${icon('arrow')}</a>`).join('')}</div>
    </section>`;
  }).join('')}
</main>`;
await save('world.html',page('世界设定','','lore',loreIndex));
const sceneImage = scene => scene.image;
const sceneCard = scene => `<article id="scene-${scene.id}" class="scene-card" data-scene-realm="${escape(scene.realm)}"><a class="scene-thumb" href="images/scenes/${scene.image}"><img src="images/scenes/${sceneImage(scene)}" alt="${escape(scene.name)}场景原画" loading="lazy"><span>⤢ 查看原画</span></a><a class="scene-caption" href="scenes/${scene.id}.html"><small>${escape(scene.realm)} · ${escape(scene.place)}</small><h3>${escape(scene.name)}</h3><p>${escape(scene.description)}</p><b>查看场景 ${icon('arrow',16)}</b></a></article>`;
const sceneIndex = `<main class="content archive scene-archive">${archiveBanner('世界场景图','WORLD SCENES','循着山川宫阙与万界奇景，探访梦神录中的故事发生地。')}
<div class="scene-toolbar"><div class="filters" role="group" aria-label="场景区域">${['全部', ...new Set(scenes.map(scene => scene.realm))].map((r,i)=>`<button type="button" data-scene-filter="${r}" class="${i===0?'selected':''}" aria-pressed="${i===0}">${r}</button>`).join('')}</div><span class="scene-count" aria-live="polite">${scenes.length} 处场景</span></div>
<div class="scene-grid">${scenes.map(sceneCard).join('')}</div></main>`;
await save('scenes.html',page('世界场景图','','scenes',sceneIndex));
for (const scene of scenes) {
  const related = lore.find(l=>l.title===scene.lore);
  if (!related) throw Error('场景关联设定不存在：'+scene.lore);
  const detail = `<main class="content scene-detail"><a class="text-link" href="../scenes.html#scene-${scene.id}">← 返回世界场景图</a><figure><a class="view-art" href="../images/scenes/${sceneImage(scene)}"><img src="../images/scenes/${sceneImage(scene)}" alt="${escape(scene.name)}场景原画"></a><figcaption>场景原画 · ${scene.chapter ? `<a class="text-link" href="../chapters/${pad(scene.chapter)}.html">读第${nums[scene.chapter-1]}章</a> · <a class="text-link" href="../chapters/${pad(scene.chapter)}.html#art-${scene.id}">回到插画处</a>` : "依据卷宗绘制"}</figcaption></figure><div class="scene-detail-copy"><div class="eyebrow">${escape(scene.realm)} · ${escape(scene.place)}</div><h1>${escape(scene.name)}</h1><p>${escape(scene.description)}</p><a class="text-link" href="../world/${related.id}.html">相关设定 · ${escape(related.title)} ${icon('arrow',16)}</a></div></main>`;
  await save(`scenes/${scene.id}.html`,page(scene.name,'../','scenes',detail));
  const target = path.join(out,'images/scenes',sceneImage(scene));
  if (!scene.image) throw Error('场景缺少原画：'+scene.name);
  await copyFile(path.join(root,'assets/images/scenes',scene.image),target);
}

const categories = ['神灵与化身','旧界','科技纪元','天庭','仙门','冥界','魔界'];
const gallerySizes = [['small','小图'],['medium','中图'],['large','大图']];
const gallery = `<main class="content archive" data-gallery-size="medium">
${archiveBanner("人物画廊","三界人物志","循着肖像，走近《梦神录》中的 " + characters.length + " 位人物。")}
<div class="portrait-search">
  <label class="search">${icon('search',17)}<input type="search" id="portrait-query" placeholder="搜索姓名、别名或身份" aria-label="搜索姓名、别名或身份"></label>
  <span role="status">共 ${characters.length} 位</span>
  <button type="button" hidden>重置</button>
</div>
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
   const sections = [['性情与辨识', c.traits], ['身份与关系', c.relationships], ['经历与现状', c.journey], ['人物补设', supplements[c.id]]];
   if (sections.some(([, value]) => typeof value !== 'string' || !value.trim())) throw Error('人物档案不完整：'+c.id);
   const detail = `<main class="content character-detail"><a class="text-link" href="../characters.html#portrait-${c.id}">← 返回人物画廊</a><div class="character-profile"><figure><a class="view-art" href="${image}"><img src="${image}" alt="${escape(alt)}"></a></figure><div class="profile-copy"><div class="eyebrow">人物志 · ${escape(c.category)}</div><h1>${escape(c.name)}</h1><p class="profile-subtitle">${escape(c.subtitle)}</p><p class="profile-description">${escape(c.description)}</p><dl class="profile-facts">${sections.map(([label, value])=>`<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl><a class="primary" href="../world/${related.id}.html">相关设定 · ${escape(related.title)} ${icon('arrow')}</a></div></div></main>`;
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
// 用段落内容定位，前文增删后仍能回到原段。重复段落按出现顺序区分。
function anchorParagraphs(html) {
  const counts = new Map();
  return html.replace(/<p>([\s\S]*?)<\/p>/g, (_, content) => {
    const key = createHash('sha256').update(content).digest('hex').slice(0, 16);
    const count = (counts.get(key) ?? 0) + 1;
    counts.set(key, count);
    return '<p id="read-' + key + '-' + count + '">' + content + '</p>';
  });
}

function chapterMarkdown({ n, body }) {
  const [story, notes, extra] = body.split(/^### 本章记[ \t]*$/m);
  const recap = notes?.trim() ?? summaries.get(n);
  if (!recap || extra !== undefined) throw Error('本章记缺失或重复，章号 ' + n);
  const scene = scenes.find(item => item.chapter === n);
  const prose = anchorParagraphs(markdown(story.trimEnd()));
  const art = scene ? `<figure id="art-${scene.id}" class="chapter-art${scene.ending ? ' end-art' : ''}"><a class="view-art" href="../images/scenes/${scene.image}"><img src="../images/scenes/${scene.image}" alt="${escape(scene.name)}" ${scene.ending || scene.after ? 'loading="lazy"' : ''}></a><figcaption><a href="../scenes/${scene.id}.html">${escape(scene.name)}</a></figcaption></figure>` : '';
  let illustrated = scene?.ending ? prose + art : art + prose;
  if (scene?.after) {
    const marker = escape(scene.after) + '</p>';
    const index = prose.indexOf(marker);
    if (scene.ending || index < 0 || index !== prose.lastIndexOf(marker))
      throw Error('插画段落定位缺失或重复 ' + scene.name);
    const split = index + marker.length;
    illustrated = prose.slice(0, split) + art + prose.slice(split);
  }
  return illustrated +
    '<details class="chapter-notes"><summary>本章记</summary>' + markdown(recap) + '</details>';
}

for (const c of chapters) {
  const prev = chapters[chapters.indexOf(c)-1], next = chapters[chapters.indexOf(c)+1];
  const body = `<main class="reading-wrap"><div class="reading-top"><a href="../index.html#chapters">← 章节目录</a><div class="reading-tools"><button id="smaller" aria-label="缩小字号">A−</button><button id="larger" aria-label="增大字号">A+</button><button id="theme">夜间</button></div></div><article class="prose" data-reading="${c.n}"><div class="kicker eyebrow">第${nums[c.volume-1]}卷 · 第${nums[c.n-1]}章</div><h1>${escape(c.title)}</h1>${chapterMarkdown(c)}</article><div class="chapter-nav">${prev?`<a href="${pad(prev.n)}.html">← 上一章</a>`:'<span></span>'}${next?`<a href="${pad(next.n)}.html">下一章 →</a>`:'<a href="../index.html#chapters">返回目录 →</a>'}</div></main>`;
  await save(`chapters/${pad(c.n)}.html`,page(c.title,'../','chapters',body));
}
for (const l of lore) {
  const body = `<main class="reading-wrap"><div class="reading-top"><a href="../world.html">← 世界设定</a><div class="reading-tools"><button id="smaller" aria-label="缩小字号">A−</button><button id="larger" aria-label="增大字号">A+</button><button id="theme">夜间</button></div></div><article class="prose"><div class="kicker eyebrow">${escape(l.group)}</div>${l.body.startsWith('# ')?'':`<h1>${escape(l.title)}</h1>`}${markdown(l.body)}</article><div class="chapter-nav"><a href="../world.html">返回设定索引</a></div></main>`;
  await save(`world/${l.id}.html`,page(l.title,'../','lore',body));
}
for (const f of ['style.css','app.js','title.ttf','OFL.txt']) await copyFile(path.join(here,f),path.join(out,f));
await copyFile(path.join(root,'assets/images/七仙女.webp'),path.join(out,'images/七仙女.webp'));
for (const file of ['cloudscape.webp','atlas.webp','companions.webp']) {
  await copyFile(path.join(root,'assets/images',file),path.join(out,'images',file));
}
await save('.nojekyll','');
console.log(`已生成 ${chapters.length} 章、${lore.length} 篇设定 → ${out}`);
