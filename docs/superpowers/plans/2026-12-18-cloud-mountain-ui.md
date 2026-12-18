# 《梦神录》云海仙山视觉改版实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将《梦神录》静态阅读站改成梦幻仙境气质，以云海青山为底、少量星辉点亮，并保住目录和阅读功能。

**Architecture:** 沿用 `web/build.mjs` 生成站点 HTML 的既有方式和 `web/style.css` 全站样式，不引入新依赖。用 SVG 与 CSS 渐层处理山水氛围，保留已有插画、页面功能和响应式断点。

**Tech Stack:** Node.js、HTML、原生 CSS、原生 JavaScript、marked（现有依赖）。

**Spec:** `docs/superpowers/specs/2026-12-18-cloud-mountain-ui-design.md`

## Global Constraints

- 不新增依赖。
- 不更改小说正文、人物资料与世界设定。
- 保留搜索、卷次筛选、人物分类与图片尺寸、本机记忆、阅读字号、夜间模式、章节导航。
- 在系统「减少动态效果」设置下关闭缓慢位移动效。
- 不虚构缺失人物画像或资料。

## Review Focus

- 1440、900、390 像素视口：导航、首屏和卡片网格不横向溢出。
- 云海与星辉不得压低首屏标题、正文和按钮的对比度。
- 键盘焦点清晰；筛选和尺寸选中状态不只依赖颜色。
- 夜间阅读仍保持文字、链接和按钮的可读对比度。
- 缺图占位、搜索无结果及 localStorage 不可用时页面仍可用。

---

### Task 1: 绘制共享的云海仙山主视觉

**Files:**
- Modify: `web/build.mjs`（共享 SVG 景物、首页 hero 标记与页面文案周边结构）
- Modify: `web/style.css`（tokens、导航、首屏、按钮和全局背景）

**Interfaces:**
- Consumes: 现有 `landscape` SVG、`hero`、`hero-art`、`.site-header` 结构。
- Produces: 首页宽幅云海远山构图；全站沿用月白、青绿、暖金语义色。

- [x] **Step 1: 更新共享山水 SVG 与首页 hero 层级**
  保持标题、简介、七仙女图片与两个阅读入口的内容和顺序；以远近山脊、云层和月轮形成景深，星辉只作少量装饰。
- [x] **Step 2: 建立全局色彩与桌面主视觉样式**
  更新 CSS tokens、导航留白、背景层次和按钮状态；保证文字区域底色稳定、对比清晰。
- [x] **Step 3: 添加首屏响应式与减少动效规则**
  在既有移动断点下重新排版 hero，减少宽度时优先保留文案和阅读入口；`prefers-reduced-motion: reduce` 下禁用所有新增位移动效。

### Task 2: 统一人物、设定与阅读页面

**Files:**
- Modify: `web/build.mjs`（需要时给现有页面增加语义化页面类名，不改业务行为）
- Modify: `web/style.css`（卡片、档案页、人物详情、正文和夜间模式）

**Interfaces:**
- Consumes: Task 1 的全局 tokens 与颜色。
- Produces: 画廊/详情页共用仙卷式卡片；阅读/设定页保留平静正文面。

- [x] **Step 1: 统一档案卡片与控件视觉**
  人物与设定卡片采用青绿细线、暖金小点缀；分类、尺寸按钮在选中状态同时显示底色、边框和 `aria-pressed`。
- [x] **Step 2: 调整阅读与夜间页面**
  保持正文宽度和字号控件，装饰限制在页头与边缘；检查夜间主题下新设色的文本、链接、按钮对比。
- [x] **Step 3: 核对窄屏与键盘焦点**
  在 900 与 390 宽度检查导航、网格、阅读工具栏及人物详情；检查 `:focus-visible` 路径。

### Task 3: 构建并核验现有功能

**Files:**
- Verify: `web/_site/`（构建生成物，不手工修改）
- Verify: `web/check.mjs`

**Interfaces:**
- Consumes: Tasks 1–2 的源文件改动。
- Produces: 可发布静态页面和已核实的交互/视口结果。

- [x] **Step 1: 重新生成网站**
  Run: `node web/build.mjs`
  Expected: 30 章与现有设定页生成成功。
- [x] **Step 2: 运行项目自带页面检查**
  Run: `node web/check.mjs`
  Expected: 站点结构、人物占位和本地链接检查通过。
- [ ] **Step 3: 通过浏览器核对 1440、900、390 宽度**
  检查首页首屏、人物画廊、人物详情、正文页及夜间模式；确认无水平溢出、文字遮挡或交互控件失焦。
- [ ] **Step 4: 核对关键交互**
  搜索和卷次筛选、人物分类与尺寸切换、阅读字号和夜间模式均可操作；无结果与缺图状态可辨认。
- [ ] **Step 5: 核对本机存储不可用时的降级**
  在浏览器中临时让 `localStorage` 读写抛错，确认页面仍能打开、筛选和阅读，字号与夜间模式退回默认值，不出现未处理异常。

**浏览器验收状态：** 当前运行环境没有连接的 Chrome 会话，ego-browser 也无法连接其后台代理；因此页面实际截图、1440/900/390 视口溢出、互动操作与禁用本机存储的实览均未验证。已完成静态构建、99 页本地链接、51 张人物卡片与新增视觉/焦点/窄屏规则检查；完成浏览器验收后再勾选 Task 2 Step 3 和 Task 3 Steps 3–5。
