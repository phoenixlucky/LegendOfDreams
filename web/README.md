# 梦神录阅读网站

网站从仓库的 `章节/` 和 `world/` Markdown 自动生成。首页提供目录搜索、卷次筛选和阅读入口，正文支持字号、夜间模式和本机阅读记录。卷次筛选按每十章分为一组。

目录支持按章号精确查找（如「03」「第三章」），也可在章题和分章梗概中搜索人物或情节。多个关键词用空格隔开，结果需同时匹配所有关键词。当前标签页会记住卷次和搜索词，返回目录后可接着浏览。

「继续阅读」会在同一浏览器内回到上次阅读的段落。直接点目录中的章节仍从章首开始。记录保存在本机，不跨设备同步。正文段落按内容生成定位标识，如果原段被改写或删除，旧链接会打开章首。

章末的「本章记」默认收起，支持鼠标、触屏和键盘展开。构建时优先采用章节末尾的 `### 本章记`，未附章记的章节（目前为前十章）从 `目录与梗概.md` 按章号提取分章梗概。

## 本地预览

安装 Node.js 24 后，在仓库根目录运行

```sh
npm ci --prefix web
node web/build.mjs
node web/check.mjs
npx --yes http-server web/_site
```

打开终端显示的本地地址。生成文件位于 `web/_site/`。

## GitHub Pages

在仓库 Settings → Pages → Build and deployment 中将 Source 设为 GitHub Actions。推送到 `main` 后，工作流会生成并部署网站。也可在 Actions 中手动运行“发布梦神录”。

项目地址使用 GitHub Pages 默认路径 `https://phoenixlucky.github.io/LegendOfDreams/`。如需独立域名，请先在 Pages 设置中填写已拥有的完整域名并配置 DNS。

## 人物画廊维护（2026-12-17）

- 人物以 `web/characters.json` 为唯一目录，收录范围是 `world/神系与人物/人物小传.md` 的正式角色；仅被提及的人物与无名群体不拆成独立卡片。
- 每条人物记录包含 `description`（画廊简介）、`traits`（性情与辨识）、`relationships`（身份与关系）、`journey`（经历与现状）及 `lore`（关联设定标题）。详情页展示完整档案。未载明的资料保留“未详”，修订时以重订总纲和现行卷宗为准。
- 有画像时放在 `assets/images/characters/<id>.webp`；未提供画像时构建自动回退到 `assets/images/characters/placeholder.svg` 并标注“画像待补”，无需复制占位文件或改模板。
- 画廊提供小图、中图、大图三档（2026-12-17）：桌面 6/4/3 列、平板 5/4/2 列、手机 3/2/1 列，默认中图；选择存于本机 `mengshenlu:gallerySize`，不影响分类筛选、简介与占位。
- 新增或替换画像后运行 `node web/build.mjs` 与 `node web/check.mjs`，前者重建 `web/_site/`，后者核对人物卡片、分类、画像回退和本地链接。

## 世界场景图

主导航的「世界场景图」提供按区域筛选的场景画廊及独立详情页。场景目录维护在 `web/scenes.mjs`，关联设定使用卷宗标题。全部场景使用 AI 生成原画，素材存放在 `assets/images/scenes/`。替换为原画时，将图片放入该素材目录，并在对应场景记录中设置 `image` 文件名。修改后运行构建与检查命令。
