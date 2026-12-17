# 人物画廊补齐实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将《人物小传》“正式角色小传”中的有名或有稳定称谓角色补入人物画廊，并为没有原图的角色提供统一可识别占位。

**Architecture:** 继续使用 `web/characters.json` 作为唯一人物目录。构建器从 `assets/images/characters/` 判断每个角色是否有原图；有图时沿用现有 WebP，无图时引用一张本地 SVG 占位并在卡片和详情页中标注“画像待补”。人物仍生成独立详情页，详情页关联已有完整小传或对应设定文档。

**Tech Stack:** Node.js 静态生成、原生 JavaScript、CSS、Markdown 设定文档。

**Spec:** `docs/superpowers/specs/2026-12-17-character-gallery-design.md`

## Global Constraints

- 收录《人物小传》“正式角色小传”中的有名或有稳定称谓角色；不收录“仅在正文或现行设定中被提及的人物”中的辨名对象，不把无名群体拆成多个个体。
- 不虚构未载外貌、性情、经历或结局；简介只使用现有人物小传和设定文档事实。
- 保留人物分类筛选、独立详情页、已有画像和桌面四列/窄屏两列布局。
- 缺少画像文件时使用 `assets/images/characters/placeholder.svg`，构建不得因缺图失败。
- 生成产物写入 `web/_site/`；不引入新依赖。

## Review Focus

- 角色目录完整性：51 个正式角色条目均可在 `characters.json` 和画廊中找到；仅被提及人物没有被错误加入。
- 缺图路径：无图角色显示占位并保留 `alt` 文本，构建和本地链接检查均通过。
- 分类筛选：全部和五个分类按钮只显示匹配分组，空分类不生成。
- 关联设定：每个角色的 `lore` 都能解析到已有世界设定页面，详情页链接有效。
- 响应式布局：桌面四列、窄屏两列，长简介和长名称不造成横向溢出。

---

### Task 1：修订人物目录与缺图数据模型

**Files:**
- Modify: `web/characters.json`
- Create: `assets/images/characters/placeholder.svg`

**Interfaces:**
- `characters.json` 每项继续提供 `id`、`name`、`subtitle`、`category`、`description`、`lore`；无 `image` 字段时由构建器按文件是否存在决定使用占位。
- 占位文件为本地 SVG，文字明确显示“画像待补”，不依赖外部资源。

- [x] 将正式角色小传中尚未收录的角色补入 JSON，使用现有五类：仙门、天庭、冥界、科技纪元、旧界；集合性稳定称谓只保留一个群体条目。
- [x] 为新增条目填写来自小传的简短事实简介，并将 `lore` 指向“人物小传”“七仙女传”或“世界树与科技纪元”等已有设定。
- [x] 创建统一 SVG 占位，保证无原图角色仍有等比例、可读的肖像区域。

### Task 2：让静态构建器支持占位与新增分类

**Files:**
- Modify: `web/build.mjs`
- Modify: `web/app.js`
- Modify: `web/style.css`
- Generated: `web/_site/`

**Interfaces:**
- `characterCard(c, base, showDescription)` 保持现有调用形式，内部根据 `assets/images/characters/<id>.webp` 是否存在选择原图或 `placeholder.svg`。
- 分类数组扩展为 `['仙门','天庭','冥界','科技纪元','旧界']`，只输出非空分组。

- [x] 构建前读取角色图片目录；卡片和详情页对缺图角色使用占位并把替代文本写为“角色画像待补”。
- [x] 复制占位文件到 `_site/images/characters/`，只对实际存在的角色原图执行复制。
- [x] 保留现有筛选按钮逻辑和卡片详情链接，补齐新分类的样式间距与占位视觉。

### Task 3：构建并执行项目复核

**Files:**
- Modify: `web/check.mjs`（如现有检查需要覆盖占位和分类）
- Generated: `web/_site/`

**Interfaces:**
- `node web/build.mjs` 生成完整静态站点。
- `node web/check.mjs` 检查所有生成页面的本地链接、分类组、简介和详情页。

- [x] 构建并确认正式角色数量、分类数量和无图占位数量与 JSON 一致。
- [x] 运行已有链接检查，确认详情页、世界设定链接、原图和占位文件都可访问。
- [x] 检查画廊 HTML 中“全部”和五类筛选、占位标记、卡片简介与详情链接；记录未覆盖的视觉检查范围。

## Completion Criteria

- `characters.json` 覆盖正式角色小传的 51 个条目，排除仅被提及人物和无名群体拆分项。
- 构建成功，所有新增角色均有可点击详情页；无图角色显示统一占位。
- `node web/check.mjs` 通过，且变更回写 `MEMORY.md`。
