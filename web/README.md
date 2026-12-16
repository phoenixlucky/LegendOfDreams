# 梦神录阅读网站

网站从仓库的 `章节/` 和 `world/` Markdown 自动生成。首页提供目录搜索、卷次筛选和阅读入口，正文支持字号、夜间模式和本机阅读记录。卷次筛选按每十章分为一组。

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
