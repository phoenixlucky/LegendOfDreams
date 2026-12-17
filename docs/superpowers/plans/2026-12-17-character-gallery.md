# 人物分类画廊实施计划

> **For agentic workers:** 按任务顺序实施；本计划只有一个实现任务，执行后做一次页面复核。

**Goal:** 将人物目录整理为按既有分类分组的画廊，并让卡片展示人物简介、继续链接到完整小传。

**Architecture:** 在静态站点生成器中按既有分类顺序输出分组容器和卡片；复用现有分类按钮，让客户端筛选切换分组。样式沿用现有色彩与卡片视觉，只补齐简介间距、统一肖像比例并检查响应式排列。

**Tech Stack:** Node.js 静态生成、原生 JavaScript、CSS。

**Spec:** `docs/superpowers/specs/2026-12-17-character-gallery-design.md`

## Global Constraints

- 只复用 `web/characters.json` 中的人物、分类与简介，不新增或改写人物设定。
- 保留顶部“全部、仙门、冥界、科技纪元”筛选和各人物完整小传链接。
- 延用桌面四列、窄屏两列布局，不引入依赖，不重做详情页或整体视觉。
- 生成产物写入 `web/_site/`。

## Review Focus

- 筛选“全部”及各个现有分类后，只呈现匹配分组；空分类不应被凭空创建。
- 卡片简介较长时能自然换行，不挤压或裁切肖像与标题。
- 窄视口下仍为可读的两列，不产生横向溢出。
- 每张人物卡片仍指向正确详情页，肖像替代文本仍对应人物。

---

### Task 1：生成分类分组画廊并复核

**Files:**
- Modify: `web/build.mjs`（画廊组装与人物卡片内容）
- Modify: `web/app.js`（从隐藏单卡切换为隐藏分类组）
- Modify: `web/style.css`（分组标题、简介与卡片排列）
- Generated: `web/_site/`（由构建脚本重建）

**Interfaces:**
- 输入继续使用 `characters.json` 的 `id`、`name`、`subtitle`、`category`、`description`、`lore`。
- 卡片继续链接 `characters/<id>.html`，分组通过 `data-character-group` 标记分类。

- [ ] 在 `build.mjs` 中按筛选按钮既有顺序（仙门、冥界、科技纪元）生成非空分类组；卡片增加 `description` 文本，保留已有肖像、称号和详情链接。
- [ ] 在 `app.js` 中让现有分类按钮筛选分组容器，并继续同步按钮选中态和 `aria-pressed`。
- [ ] 在 `style.css` 中建立清晰的分组标题层级，统一肖像比例和网格间距，简介可换行；沿用桌面四列与移动两列设置。
- [ ] 执行 `node web/build.mjs` 更新静态站点，并在浏览器中查看目录页桌面与窄屏：核对筛选、简介排版、肖像尺寸和详情链接。

## 实施说明

该变更只需一个小实现批次，筛选逻辑、生成结构与样式彼此配套，适合在当前会话中原生完成；无需拆给多个执行者。验收依据是设计稿和任务中的页面复核项。
