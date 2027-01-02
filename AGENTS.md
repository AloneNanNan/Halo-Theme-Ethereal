# AGENTS.md

面向 AI 协作者的开发约定与注意事项（Codex / opencode / Cursor 等）。改代码前先读「硬规则」「注释规范」以及改动范围对应的「架构契约」小节；人类协作流程（Fork / PR / 许可证）见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 0. 硬规则

1. **禁止修改 `theme.yaml` 的 `version`**：版本号由发布流程手工提升，AI 不得改动。
2. **改完必须跑 `pnpm astro check` + `pnpm build:only` 并确认通过**；只交付 `src/` 与根配置 / 脚本改动，构建产物（`templates/`、`dist/`、`public/assets/*.js`）勿手改。
3. **不私自 commit / push**：仅在用户明确要求时提交，先确认范围；禁止 force push，禁止 amend / rebase 已推送的提交；提交默认排除 `theme.yaml` 版本号改动。
4. **先读后改**：动手前读本文对应「架构契约」与「常见坑」；涉及同步点（三处设置、两处开关、成对断点）必须同步修改。
5. **注释按「注释规范」写**：只描述「当前代码为什么这样」，不留日期、过程叙事与重复信息；改代码时顺手修正过时注释。
6. **口径不确定先问用户**：业务语义、删除功能、改默认值与公开行为，决定权不在 AI。

## 1. 快速上手

Ethereal 是一款基于 Astro 构建的 **Halo CMS 主题**：先用 Astro 写组件与模板，构建后输出为 Halo 使用的 **Thymeleaf 模板**，再由 Halo（Spring Boot + Thymeleaf）在服务端渲染最终页面。
核心心智模型：`.astro` 文件里的 `th:xxx` 不是前端语法，而是给 Thymeleaf 的指令，构建后原样保留在 `templates/*.html` 里。
技术栈：Astro（页面 / 路由）+ Svelte 5（交互组件）+ Tailwind CSS 4 + TypeScript + Swup（页面过渡动画）+ Iconify（图标）。

环境：Node.js >= 22.12.0（推荐 24.x，见 `.nvmrc`）与 pnpm。

| 命令               | 作用                                                                     |
| ------------------ | ------------------------------------------------------------------------ |
| `pnpm dev`         | 监听 `src/` 变更自动重建（不打包 zip）                                   |
| `pnpm build:only`  | 仅 `astro build`，输出到 `templates/`（开发调试常用）                    |
| `pnpm build`       | `pnpm check` + `astro build` + `pnpm package`（发布 zip 输出到 `dist/`） |
| `pnpm astro check` | 类型检查，改动后必须 0 error                                             |
| `pnpm format`      | prettier 格式化全项目，随后自动刷新 README-Halo.md                       |
| `pnpm readme:halo` | 单独触发 README→README-Halo 转换（见 6.1 的转换说明）                    |

## 2. 目录结构速览

- `src/pages/*.astro` — 页面模板（`post.astro`、`index.astro`、`category.astro` 等）
- `src/components/*.astro` / `*.svelte` — 可复用组件；`control/` 为分组页共享控件（`FilterTab` / `FilterTabs` / `PageHeader`，表达式以字符串 prop 传入，见 6.6）；`widget/` 为侧边栏小组件（`WidgetSwitch.astro` 是条目分派片段库，见 6.3）
- `src/layouts/*.astro` — 页面布局（`Layout.astro`、`MainGridLayout.astro`）
- `src/styles/*.css` — 全局样式与 CSS 变量（`variables.css` 定义主题色 / 圆角等）
- `src/types/config.ts` — `theme.config` 的类型定义
- `src/utils/*.ts` — 工具（`post-list-config.ts`、`responsive-image.ts`）
- `src/scripts/assets/*.ts` — 经典脚本源码（见 6.1）；`src/scripts/vendor/` — 第三方 vendored 资产
- `settings.yaml` — 后台主题设置表单；`theme.yaml` — 主题元信息，**`version` 禁止修改**
- `i18n/` — 多语言文案；`templates/` / `dist/` — 构建产物（勿手改）

## 3. 注释规范

默认不写注释：能少则少，能不写就不写；只保留必要的「为什么」，不写「做什么」。

**保留项**：

- `@ts-check` / `@ts-nocheck` 等 TS 指令，以及 `@ts-check` 依赖的 JSDoc 类型；
- Thymeleaf 功能性内联表达式（`/*[[...]]*/` 等），删除会破坏服务端渲染；
- 防错警示（勿 / 禁止 / 必须 等），一句话说清后果；
- 非显而易见的数值依据与结构契约。

**不写**：日期 / 阶段标注、过程叙事、重复表述、README 式说明与读代码就懂的解释。

**格式**：中文；变量与选择器直接写标识符，引用用「」；不用 Markdown `**`；过时注释随手修正。

**文档分工**：跨文件契约、同步点与常见坑写本文第 6/7 节；流程类写本文与 CONTRIBUTING；代码处最多留一句警示或指针。

## 4. 提交规范

**AI 侧硬规则见「0. 硬规则」第 3 条**；格式定义与人类侧说明见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

- 格式 `<type>: <中文描述> (#N)`：issue 编号写在括号里，多个用空格分隔（如 `(#17 #19)`）；复杂改动在正文用 `-` 逐项列出。`type` 取值：

  | type       | 用途                                                           |
  | ---------- | -------------------------------------------------------------- |
  | `feat`     | 新功能，以及新增设置项 / 交互 / 页面                           |
  | `fix`      | 修复缺陷                                                       |
  | `perf`     | 性能优化（外观与行为不变）                                     |
  | `refactor` | 重构（外部行为不变）                                           |
  | `style`    | 界面视觉表现调整（布局、间距、配色、动效）；批量格式化也归此类 |
  | `docs`     | 文档（README / AGENTS / CONTRIBUTING 等）                      |
  | `build`    | 构建脚本、依赖、打包                                           |
  | `ci`       | CI / 工作流配置                                                |
  | `chore`    | 杂项（版本号、目录调整等）                                     |
  | `revert`   | 回滚既有提交                                                   |

- 类型按「这次交付的主体」选：一次提交只表达一件事；既修缺陷又加能力时按主体归类；纯视觉调整用 `style`，同时新增了用户可感知的能力（设置项 / 交互）则用 `feat`。
- 提交信息只描述该提交相对上一个提交的**交付差异**，不写开发过程叙述（「发现问题 → 修复」属于开发日志）。
- AI 提交时默认排除 `theme.yaml` 的版本号改动，除非用户明确要求包含。

## 5. 更新日志规范

`release.md` 是当前版本的发布说明（GitHub Release 与 Halo 应用市场共用），每次发布前整篇重写，不保留历史版本；历史版本见 GitHub Releases。正文**按功能分区，不按新增 / 优化 / 修复分区**。

**结构**（自上而下；「设置项迁移」无内容时整节省略）：

```
<p align="center">…「HALO 2 博客主题」…</p>
<h1 align="center">Halo-Theme-Ethereal <版本号></h1>
<p align="center"><a href="…">反馈与建议</a> ｜ <a href="…">主题交流群</a> ｜ <a href="…">主题文档</a></p>

## 更新说明
欢迎语 + 本次更新概述（一段话）+ 设置键变更提醒

## <功能名>
- 新增 … by @<作者> in #<PR编号>
- 优化 … by @<作者> in #<PR编号>
- 修复 … by @<作者> in #<PR编号>

## 设置项迁移
> 从 <旧版本> 升级到 <新版本> 后，以下设置需重新确认。
### <分组名>
- …

## 其它
- 依赖升级…
- 版本号提升至 v<版本>

## 本次更新处理的 Issue
- #<编号> <Issue 原始标题>

**Full Changelog**: https://github.com/AloneNanNan/Halo-Theme-Ethereal/compare/v<旧版本>...v<新版本>
```

**写作规则**：

- 功能分区用 `##`，分区名取用户能理解的功能名（如「插件兼容」「页面与路由」「分类导航」），不要用「新增与适配」「问题修复」这类按变更类型分的标题；一条修复写进它所属的功能分区。
- 分区内条目一律以 `- 新增 ` / `- 优化 ` / `- 修复 ` 开头，并按「新增 → 优化 → 修复」排列；「优化」只用于体验 / 性能提升，问题修复一律用「修复」。
- 一条一句话，先写用户可见的结果；不复述实现，不照搬提交标题；同类小改动合并成一条，不逐提交罗列。
- 去掉代码标识与实现细节（类名、选择器、`srcset`、`th:*` 等），保留必要的专有名词（canonical、SEO、Banner、Halo）；体积 / 耗时等成果数字可以保留。
- 涉及 PR 的条目在句末标注 `by @<作者> in #<PR编号>`；没有对应 PR 的提交只写 `by @<作者>`；多个 PR 用 `in #<编号> #<编号>` 或顿号分隔。PR 不再单独罗列，Issue 列表保留在文末。
- 修复条目写修复的问题即可，不写实现方案（方案属于代码注释与提交正文）。
- 「其它」不带前缀，只放格式化、依赖、README、版本号等维护事项；「设置项迁移」只写配置键 / 分组变更与重新设置的位置。
- 不写日期与「发现问题 → 修复」过程；条目末尾不加句号；「更新说明」一段话概括本次更新，不逐条罗列功能。

## 6. 架构契约

### 6.1 构建产物与脚本管线

`templates/`（`astro build`）、`dist/`（`pnpm package`）、`public/assets/*.js`（脚本编译产物）均为产物，勿手改。

```
src/scripts/assets/*.ts →(esbuild IIFE, build:start)→ public/assets/*.js
src/scripts/vendor/*.js →(原样拷贝, build:start)→ public/assets/*.js
→(astro 拷贝 public/)→ templates/assets/*.js →(esbuild 压缩, build:done)→ 产物
```

- `src/scripts/assets/` 是经典脚本源码（legacy 带 `// @ts-nocheck`，统一 `.ts` 后缀兼容 nodemon）；`_` 前缀文件是被 import 的共享模块，不是独立入口。
- `public/assets/*.js` 纯产物、不入库；新克隆首次构建前不存在属正常，勿 `git add`。
- 产物带 `/*__ETHEMEAL_MINIFIED__*/` 标记；build:done 只压白名单内 public 产物，不碰 Astro/Vite hashed module；`nodemon.json` 不要加 js（防编译 → 重建死循环）。
- 内联脚本压缩只处理无 `th:*` / `data-th-*`（`th:inline="none"` 除外）且块内无 `/*[[…]]*/`、`[(#{…})]` 的 `<script>`；带 Thymeleaf 解析的脚本压缩后会抛异常，勿放宽判定。
- `README-Halo.md` 由 `pnpm readme:halo` / `pnpm format` / pre-commit 从 README.md 生成，已 gitignore / prettierignore，勿手改；商店说明走 `release.md`。

### 6.2 Swup 与换页时序

**非主题页豁免**：插件前台页不归 Swup 接管（接管会先摘主题 CSS、容器不匹配报错并整页刷新）。`app.ts` 的 `page:load` 在目标页缺任一容器时 `visit.abort()` 交还浏览器原生跳转；新增主题页无需改。

**容器清单**：`#swup-container` / `#toc-container` / `#toc-popup` / `#sidebar-toc` / `#right-sidebar-toc`（`astro.config.mjs`）。两侧栏本身不是容器（换页不替换、脚本不重跑）。**容器必须在每个主题页渲染**，不能给容器加 `th:if`，页面差异写在容器内部。

**两处勿改错**：

- 交还浏览器前必须先 `history.back()` 再 `location.assign`，否则回退只还原地址不恢复文档；别改回 `location.replace`。
- `visit.abort()` 跳过 Swup 状态复位，必须手动补 `navigating = false` 并清 `onVisitEnd`，否则后续历史导航会被静默丢弃。

**首页 ↔ 非首页换页时序**：横幅 30vh / 全屏 100vh↔35vh 由 `body.is-home` + `enable-banner` 驱动；全屏额外挂 `html.home-switch`（`animation:out:start` 判定、`animation:in:end` 移除，改前先搜全部读取方）。四条约定：

- 回顶用 `scroll-manager.ts` 的 `lockstepScrollToTop()`，与位移同曲线同时长 `--dur-banner`。
- 横幅模式 `is-home` 统一在 `page:view` 切换（新内容旧定位换入再整体滑动），避免波浪露 1px 缝。
- 全屏标题由 `revealBannerTitleOnSwitchEnd()` 在 `animation:in:end` 放行；四处守卫（`syncBannerOverlay`、`banner-responsive.ts`、`fullscreen-hero.ts`、`:not(.banner-text-hidden)` 规则）不得提前显示。
- 非顶部换页临时显示 `#page-height-extend`（300vh）；收起必须等回顶（`hidePageHeightExtendWhenAtTop`），提前收起会钳制抖动。

### 6.3 侧边栏小组件

**数据模型**（`settings.yaml` 的 `sidebar`）：`widgets` / `rightWidgets` / `mobileWidgets` 每项为 `{ value, sticky?, name?, html? }`（`mobileWidgets` 无 `sticky`），`value` 见 `WidgetSwitch.astro` 的 `th:case`；`profile` / `announcement` 也是普通条目。各组件详细配置在 `sidebar.<组>` 独立分组，组件只读 `theme.config?.sidebar?.<组>?.<字段>`，同类型可复用同一份配置；站点统计多选数组顺序即展示顺序。

**日历**：`postFinder.listAll()` 渲染期写成 `data-*` 行、客户端一次性读取；可见性必须写 `post.spec.visible?.name() == 'PUBLIC'`（枚举与字符串比较不做强转，`== 'PUBLIC'` 恒 false、`!= 'PRIVATE'` 恒 true）；注入 `innerHTML` 的标题 / 链接必须转义。

**移动端列表**：留空沿用左右栏条目；非空只显示本列表（无吸顶、不吃「前 2 个」限额）。条目放 `<template>`，由紧贴的 `is:inline` 脚本克隆挂载；成功后给 `<html>` 加 `has-mobile-sidebar`（禁用 JS 时仍显示两栏）。

**吸顶前缀规则**：未勾选吸顶的条目只有在它前面所有条目都未勾选时才不吸顶：

```
widget.sticky == false and widgets.subList(0, widgetStat.index).?[#this.sticky == false].size() == widgetStat.index
```

切片用 `subList`（`#lists.subList` 不存在）；`?[]` 内只引用 `#this`（SpringEL 7 引用上下文变量会抛 EL1008E）；判定写在同元素 `th:if`（`th:each` 优先级更高）；`sticky` 默认 `true`，不吸顶显式写 `false`，且只能是列表前缀。

**默认列表**：左栏 `profile`(不吸顶) → `announcement`(不吸顶) → `categories` → `tag`；右栏 `hitokoto` → `site-stats`；移动端留空。

**渲染**：`SideBar.astro` / `RightSideBar.astro` 分为「不吸顶区 + 吸顶区」，与 `MobileSideBar` 都 `th:replace="~{::widgetSwitch(${widget})}"` 引用 `WidgetSwitch.astro` 唯一的 `th:switch`，勿内联第二份。片段外层 `<div th:if="false">` 负责定义处不渲染，不能写进片段根元素；片段根元素自带 `class="contents"`。

**TOC 归属**：`post.toc.position`（`left` / 默认 `right`）决定三栏布局目录挂哪侧；两栏继续用 `#toc-container`。两侧栏各留恒存在的 `#sidebar-toc` / `#right-sidebar-toc` 槽位，内部按页条件渲染（文章页 + `enable_toc` + 位置在本栏 + 非两栏），无客户端 refresh。卡片 `SidebarTOC.astro` 左右共用（勿复制第二份）；前 2 个吸顶限制 / 限高 / 不参与收缩由 `Layout.astro` 的 CSS 与 `:has(#sidebar-toc > *)` 承担；卡片与内层滚动区必须 `flex-auto`（不能改 `flex-1`），`min-h` 6rem 兜底、空目录时撤掉。

**两栏右栏模式**（`pageLayout.rightSidebarMode`）：四处必须同步——`Layout.astro` 的 `body.layout-two-column-right`（必须挂 body）、`#main-grid` 列模板 `1fr 17.5rem`、`#main-column` / `#sidebar` 的 `grid-column-start` 互换、`#toc-wrapper` 的 `right:auto; left:calc(-1 * var(--toc-width))`；四处都用 `!important` 覆盖 Tailwind 任意值类。

**其余约定**：

- 右栏 aside：`<768px` 第三项可见、`768–1279px` 隐藏、`≥1280px` 三栏可见 / 两栏隐藏；不吸顶区间距只写 `mb-4 xl:mb-0`（xl 起 aside 自带 `flex gap-4`）。
- 多实例内部钩子用 `data-*` 不用 `id`；`#sidebar-sticky` / `#right-sidebar-sticky` 被 `Layout.astro` 与 `global.css` 引用，勿改名。
- 小组件空卡守卫（全落空不渲染）放在 `th:with` 外层元素（同元素 `th:if` 先于 `th:with`）。

### 6.4 主题设置（settings.yaml → theme.config）

`settings.yaml` 的 `group` 对应后台设置页分组，`name` 对应 `theme.config?.<group>?.<name>`。**改动设置项需同步三处**：`settings.yaml` 表单项、`src/types/config.ts` interface、读取它的 `.astro` 模板。

- **分组键即数据键**：Halo 按顶层分组名整包存储（每分组一个 ConfigMap 键）；改 `group` 名会让已存设置回落默认，必须同步所有读取处；`$formkit: group` 的嵌套 `name` 也进入数据路径（如 `theme.config?.misc?.seo?.enable_metadata`）。
- **读默认值用安全导航**，如 `theme.config?.layout?.postList?.descriptionLines == 0`。
- **`help` 文案要短**：一句话说清「做什么 / 取值怎么选」，不解释原理、不用「本选项将…」；示例：`经典：单栏居中的细线页脚；卡片：整块卡片式页脚`。

### 6.5 访客样式面板与展示层开关

- **面板结构**：后台开关在 `layout.mobileMenu.visitorStyle`（缺省开启），按标签页（外观 / 壁纸 / 特效）显示，总开关 `enable` 关闭时不显示；Tab 由 `DisplaySettings.svelte` 的 `visibleTabs` 驱动（≥2 显示 Tab 栏、=1 直接渲染该分区）。`Navbar.astro` 按钮 `th:if` 与 `ConfigCarrier.astro` 的 `th:data-visitor-*` 一一对应，增删标签页开关两处必须同步。
- **localStorage 键**（改键名需三处同步）：`postListLayout`、`cardBorder`、`cardFollowTheme`、`navbarBlur`、`postListMasonry`、`wallpaperOpacity`、`wallpaperBlur`、`wallpaperCardAlpha`、`bannerDisplay`、`bannerWave`、`bannerTitle`、`sakuraEnabled`；对应开关关闭时清键。`cardHoverLift` 已退役，仅清理残留键。
- **默认值链路**：`theme.config` → `ConfigCarrier.astro` 的 `th:data-*` → `setting-utils.ts` 读取；重置默认值也从 ConfigCarrier 读，勿依赖 body 内联变量。
- **Banner 展示**：容器恒渲染，显隐由 `html[data-banner-display]` 门控；`applyBannerDisplay` 切 `body.enable-banner` 并重算 `--banner-height-extend`（全屏 65vh / 横幅 30vh，来自 `constants.ts`）；波浪用 `body.wave-disabled`。
- **高度基准**：`cssVhViewportHeight()` 必须传（同 CSS 100vh，**不能**用 `window.innerHeight`，动态地址栏会露缝）；写入统一走 `writeBannerHeightExtend()`。同步点：`variables.css` 默认值、`Layout.astro` 两处内联脚本、`banner-sync.ts`。
- **模式切换过渡**：`html.banner-mode-transitioning` 由 `applyBannerDisplay` 临时挂、结束移除；`components.css` 分四组（窗口过渡 / 层化清单 / 移动端瞬时化 / 媒体层桌面专属）。三个同步点：窗口内新增带过渡元素加入瞬时化清单、层化容器内新增 fixed 元素移出、两处 768px 断点联动；**勿凭直觉改动**（撤移动端层化会回归切换卡顿）。
- **导航栏显隐**：桌面端（≥1024px）固定 / 非固定模式都是 fixed，区别只在 `navbar-hidden` 是否生效（固定模式强制 `translate:none`）；**别把非固定模式退回 sticky**（sticky 滚出 `#top-row` 后回不来）。方向判定 8px 死区（`SCROLL_DIRECTION_DEADZONE_PX`），状态在 `scrollFunction` 末尾统一落定并同步 `inert`；隐藏时 body 加 `dynamic-navbar-hidden`，`Layout.astro` 据此把 `--navbar-sticky-offset` 归零。
- **脚本顺序**：`visitor-post-layout.js`（同步、首帧换布局类）必须在 `post-list-layout.js`（defer、瀑布流）之前，后者通过 `window.__postListRelayout` 供换类后重排。
- **脚本门控**：文章页 `post-like / post-share / post-reward` 按 `actionBar.*` 子开关 `th:if`（`post-reward` 还需 `rewardFinder != null`）；`qrcode.bundle.js` 由 `post-share.js` 首次生成海报时经 `data-qr-src` 注入；`friends.bundle.js` 按列表非空门控、`links.bundle.js` 恒加载；樱花门控见 `Layout.astro` 尾部（默认值 `data-sakura-default`，参数在 `_sakura-config.ts`、绘制核心 `_sakura-core.ts`）。
- **`window.__themeConfig`**：`#theme-config` 只 parse 一次，挂 `window.__themeConfig` 供 app 主 bundle（`utils/theme-config.ts`）与经典脚本（`scripts/assets/_theme-config.ts`）共用，不得各自 parse；必须挂 window（模块级缓存会与写入方分裂）。
- **i18n / 配色**：`display.*` 键需同步 `i18n/*.properties` 与 `Layout.astro` 的 `i18nInlineScript`；`html` 的 `data-color-scheme` + `color-scheme-*` 同步点为 `Layout.astro` / `pages/layout.astro` 与 `setting-utils.applyThemeToDocument`。

### 6.6 组件表达式 prop 约定

`src/components/control/` 下的 `FilterTab.astro` / `FilterTabs.astro` / `PageHeader.astro` 把 Thymeleaf 表达式当**字符串 prop** 传，遵守以下规则（否则只在 Halo 渲染期报错）：

- `activeExpr` / `allActiveExpr` 传**裸布尔表达式**（无 `${}`，如 `#lists.contains(param.group, group.spec.displayName)`），组件自动注入 `th:classappend` 三元激活类；其余表达式 prop 传**完整表达式**（含 `${}` 或 `#{}`）。
- 动态 tab 列表用 `<div class="contents" th:each=...>` 包裹（组件标签上的 `th:each` 不会转发到根元素）。
- `iconClass` 只传 `icon-[...]` 字面量：默认兼作眉题图标与右下角水印；需要区分时用 `eyebrowIconClass` 覆盖眉题图标（同样只传字面量）。图标名必须留在源码供内容扫描，勿用 `icon-[${name}]` 动态拼接。
- 把字面量误当表达式传（或漏写 `${}`）时 `astro build` 不报错，只在 Halo 服务端渲染抛 Thymeleaf 解析异常。
- `WidgetSwitch.astro` 不吃表达式 prop：片段内固定用 `widget`（引用处传 `${widget}`），自定义 HTML 条目取 `${widget.html}`。

### 6.7 Halo / Thymeleaf 特有约定

- **静态资源**用 `${import.meta.env.BASE_URL}/assets/...` 或 `@{/assets/...}` 引用，构建后带 `/themes/Ethereal` 前缀。
- **分类自定义图标**：`annotation-setting.yaml` 为 `Category` 定义元数据 `icon`（iconify，`format: svg` + `value-only: true`，值为字符串）；`categories.astro` 用 `#annotations.get(对象, 'icon')` 取值，交由 `CategoryIcon.astro` 按 `data:` / `http` 前缀与 SVG 内容（`/svg>`）分派，无有效值时渲染默认 slot 图标。改字段名或输出格式须同步 YAML、组件与页面读取处。
- **响应式图片**统一用 `thumbnail.gen(uri, size)`（档位 s/m/l/xl = 400/800/1200/1600，见 `responsive-image.ts`），不要在模板里拼 URL 参数；外部图床由 Halo 重定向回原图。
- **`<halo:footer />` 页脚注入挂载点**：位于 `Layout.astro` 的 `</body>` 前（`<Fragment set:html={...} />` 注入）。后台「代码注入 → 页脚」与页脚插件输出都依赖它，**勿删、勿移入 Swup 容器**（容器外才能跨页常驻）；全站只此一份，别在 `MainGridLayout` 重复添加。head 注入由 Halo 直接处理 `<head>`。
- **favicon 由 Halo 注入**：主题不输出 `<link rel="icon">`，避免重复输出空 href。
- **description 归属**：Halo 注入的同名 meta 排在主题之后，末尾只保留最后一条（`theme-color` / `robots` 除外）→ 文章 / 独立页最终用页面「摘要」（未填会输出空标签）；分类 / 标签站长配置优先，未配置用主题描述；首页用系统 SEO 描述，未配置回退 bio（主题在 `index.astro` 经 `descriptionShowIfExpr` 让位）。

### 6.8 卡片悬浮语言

- **卡片底色**：需要悬浮反馈的卡片统一走 `--btn-card-bg-hover`（`.btn-card` 自带；`.card-base` 补 `hover:bg-(--btn-card-bg-hover)`）；深色只比 `--card-bg` 亮一档，保持浅色、不泛主题色。
- **主色淡底只用于小型卡片 / 条目**（如 `.about-proj` / `.about-friend`）；大卡片（时间轴、打赏收款码）不加悬浮底色，也不叠主色；别再叠 `group-hover` 渐变遮罩。
- 上浮 + 主题色阴影统一由 `.card-hover-lift` 与后台「卡片悬浮效果」开关控制。
- **过渡时长统一**：唯一取值 `--card-hover-duration`（`variables.css`，300ms）；`.card-hover-lift` 在 `components.css` 非分层段兜底（非分层才能压过 `.card-base` / `.btn-card` 的 150ms）；关于页卡、页脚友链、状态弹窗、打赏模态框直接引用该变量，勿写死 `0.3s`。

### 6.9 移动端菜单的 `#` 占位项

`href` 填 `#` 的菜单项只作分组标题、不跳转。三处依赖该约定：`navbar.ts` 手风琴样式下该行兼作子菜单展开器、`NavMenuPanel.astro` 抽屉样式下不渲染该父项、`navbar.ts` 抽屉高亮跳过占位链接——改约定须三处同步。

### 6.10 导航栏账户面板

- **DOM 与显隐**：`UserPanel.astro` 用 `sec:authorize` 只渲染匿名 / 已登录其中之一，SSR 不请求用户数据；注册入口由 `site.allowRegistration` 决定（`/signup`）。整体显隐由 `layout.mobileMenu.enable_user_panel` 在 `Navbar.astro` 门控，关闭时不输出入口与脚本；缺省开启。
- **加载与缓存**：整页加载先拉资料与未读数，打开面板再刷新消息；导航栏角标只显示红点。未读与资料缓存在 sessionStorage（`ethereal_user_unread` / `ethereal_user_profile`），先渲染缓存、以接口为准，退出登录清空。
- **接口**：`GET /apis/uc.api.halo.run/v1alpha1/users/-` 返回 `{ user: { metadata.name, spec.displayName, spec.avatar }, roles }`；通知 `GET /apis/api.notification.halo.run/v1alpha1/userspaces/{username}/notifications?page=0&size=10`；未读数同路径加 `fieldSelector=spec.unread=true` 取 `total`；全部已读 `PUT …/notifications/-/mark-specified-as-read` + `{ names }`（无 `mark-all-as-read` 权限，会 403）。消息列表下常显「查看全部消息」（`/uc/notifications`）。
- **退出与问候**：退出必须是 `POST /logout` 表单（`th:action` 由 Spring Security 方言补 CSRF），不能改 `<a href="/logout">`。`[data-user-greet-sub]` 的 `th:data-greet-*` 五段文案由服务端按语言下发，`user-panel.ts` 按本地小时选择并每次打开重算；23–05 深夜跨午夜单独判断，文案只改 i18n。
- **移动端布局**：`<640px` 时 `.user-panel-rail` 用 `display:contents` 拆成 `.user-panel-body` 直接子项并 `order` 重排（左栏 `text-align:center` 会继承，块内需 `text-align:start` 复位）；`.user-panel` 改 fixed 底部抽屉 + 把手，关闭态 `translate` 覆盖写在媒体查询里（fixed 前提：导航栏祖先无 transform；勿把抽屉规则扩到桌面）。`body.user-panel-open` 开合，样式侧收起 `.floating-controls`（z-index 999 会压住抽屉）。左右留白只在 <640px 统一（清水平 margin 偏移、保留内部 padding）；`.user-panel-member` 在 <640px 为 flex 列，消息列表是唯一可滚动项（`max-height:none`、`min-height:6rem` 兜底、空列表撤掉），其余行 `flex:none`。
- **状态胶囊**：登录用户可点，点击走 `profile-status.ts` 的 `openStatusModal`（经 `window.__etherealStatusApi` 桥接，无 app.ts 的插件页整块隐藏）；无主题配置权限由模态框提示。状态变化由 `ethereal:status-changed` 事件广播；读写统一 `window.__themeConfig`（见 6.5），避免胶囊停在 SSR 旧状态。
- **挂载位置**：脚本随组件加载（不依赖 app.ts）；导航栏在 Swup 容器外，换页靠 `page:load` 收起；勿把面板移进 `#swup-container`。

### 6.11 全局 toast 通知

- **容器与样式**：常驻容器 `[data-ethereal-toast]` 渲染在 `Layout.astro` 的 `</body>` 前、`<halo:footer />` 之前，必须在 Swup 容器外；`src/styles/toast.css` 需同时被 `src/scripts/app.ts` 与 `pages/layout.astro` 引入（插件页也渲染 Navbar 的样式面板与账户面板，漏引会无样式）。插件页没有 `Layout.astro` 的容器，`toast.ts` 缺失时会兜底创建。
- **调用与共享**：`src/utils/toast.ts` 导出 `toast(message, type)`，`type` 为 `info` / `success` / `error`（`info` / `success` 2200ms，`error` 3200ms），单实例覆盖式；挂 `window.__etherealToast` 供内联脚本调用。经典脚本各自打包一份本模块，计时器必须挂 `window.__etherealToastTimer`，否则多条脚本的提示会互相覆盖/提前消失。
- **层级**：`toast.css` 的 `z-index`（100001）必须高于 `external-link-modal`（100000）与 `link-apply-modal`（9999），否则模态框内的提示会被遮住。
- **文案与边界**：脚本用到的文案走 `window.__etherealI18n`，需同步三份 `i18n/*.properties` 与 `Layout.astro` 的 `i18nInlineScript`（`pages/layout.astro` 无 i18n 注入时走中文 fallback）；提交类模态框成功后不自动关闭；背景加载失败（一言 / 天气 / 音乐 / 热门文章）维持内联展示不弹 toast；页面私有 toast 已统一移除，新增提示一律走全局 toast。

### 6.12 全局图片加载占位

- 占位样式在 `src/styles/image-loading.css`，状态脚本是经典脚本 `src/scripts/assets/image-loading.ts`（产物 `image-loading.js`）。样式需同时引入 `src/scripts/app.ts` 与 `src/pages/layout.astro`，脚本需同时输出在 `Layout.astro` 与 `pages/layout.astro`，插件页也要生效，勿只改一处。
- 占位画在 `img` 自身背景；加载完成 / 失败加 `.img-loaded` 移除。捕获阶段监听覆盖后续插入的图片，Swup `content:replace` 后重新扫描。
- 菜单栏的网站 Logo 与账户面板头像纳入占位；自定义菜单图标、页脚、二维码、灯箱、播放器封面等不适用占位的图片必须加入 CSS 排除名单。透明 PNG 或依赖自身背景的图片尤其要排除。

### 6.13 多语言插件（可选）

- **两套语言分层**：主题 `#{...}` 对应固定界面文案；多语言插件按 URL 语言前缀管理文章、设置和其他内容的已发布译文。启用后由插件决定页面语言，不能指望改 `language` Cookie 后重载原地址；主题偏好不得覆盖插件的语言。
- **入口选择**：未安装、停用或当前页没有插件语言数据（`languages()` 为空，含尚未配置语言）时保留主题自带切换；插件活跃时 `enabled() and current() != null` 才显示自定义入口，`builtInSwitcherEnabled()` 为真时两者互斥。自定义入口用 `languages()` 的 `url/locale/dir/current` 和 `th:hreflang`，勿把 `enabled()` 当作插件是否安装。主题和插件切换器之外，无插件请求切勿访问 Finder。
- **模板和脚本**：`html[data-multilingual][data-plugin-language]` 是客户端识别插件语言的标记，两套页面布局需同步输出；搜索与热门文章请求带 `language`，不要依赖浏览器或 Cookie 偏好。`th:data-*` 和内联 URL 改写不会被插件自动扫描；服务端生成后客户端复用的路径需调用 `localizeUrl()`。插件已有语言配置时 `canonical` 由插件独占输出，未安装、停用或未配置语言时由主题输出，避免两边同时缺失或重复。
- **首页与换页**：`body[data-home-url]` 是当前路由语言的首页地址（根路径或翻译前缀），`body.is-home` 是服务端页面身份；横幅、返回首页与分类导航按首页地址判定，不能硬编码 `/`。开启语言入口时，主题自带与插件两套切换器都必须位于常驻的 `data-language-switcher-slot` 内；同语言 Swup 换页整体替换容器内容，同步首页类、横幅覆盖层、返回首页按钮，404 等无入口页面也位于容器内；跨语言仍交还浏览器导航。换页与语言切换后不得复用上一页的 `is-home` 或语言入口状态。
- **路由语言与内容语言**：详情页回退源文时，插件会把 `html[lang][dir]` 改成源文语言，`data-plugin-language`、首页地址和主题固定文案仍属当前路由语言；主题客户端格式化界面文案时取 `data-plugin-language`，不用 `html lang` 判断界面语言。
- **换页和缓存**：热门文章、一言的本地数据必须按语言分开；站外链接、管理和用户中心链接不套语言前缀。主题如读取多语言设置，使用当前请求已投影的值，不手写翻译或后台持久化已投影配置。

## 7. 常见坑（务必注意）

**构建与产物**

- **Halo 模板缓存**：改完 `templates/` 必须后台「重载主题」。服务端渲染中途抛错表现为响应流截断（浏览器一直转圈）：curl 抓页面确认是否以 `</html>` 结尾，并搜日志 `TemplateProcessingException`（读 `halo.log` 用 `strings`，直接 `>` 截断会因写入偏移产生空字节）。
- **验收 / 发布用 CI 产物**（`pnpm install --frozen-lockfile` + `pnpm build`），本机构建校验不能当发布依据。
- **`icon-[...]` 遮罩 `-webkit-` 前缀**：构建链可能裁掉，`scripts/ensure-icon-mask-prefix.mjs` 会在 build:done 兜底并报告。发版前临时解包复核：`unzip -q dist/<包>.zip -d /tmp/check && node scripts/ensure-icon-mask-prefix.mjs /tmp/check/templates`，输出补回即原包有问题；再确认 `grep -oh '.\{0,1\}-webkit-mask-size' /tmp/check/templates/assets/*.css | sort | uniq -c` 每行前导字符必须是 `;`。

**Thymeleaf / SpEL**

- **同元素 `th:if` 先于 `th:with`**：条件不能依赖同元素 `th:with` 变量（未定义按 null 恒 false 静默消失）；用外层 `th:with` + `th:remove="tag"` 先算，变量出了定义元素即失效，跨块需放公共祖先或重算。
- **`th:case` 与 `th:if` 不同元素**：同优先级 300 行为不可靠；需额外条件时用 `<div th:case="...">` 壳内再放 `th:if`。
- **`th:each` / `th:switch` 不要加在 flex 容器上**：容器会复制 N 份导致 gap 失效；迭代 / 分派放进容器内的 `<div class="contents">` 包装层。
- **`th:style` 整条替换 `style`**：追加用 `th:styleappend`（会静默丢掉 `<style define:vars>` 注入的 CSS 变量）。
- **SpEL 工具坑**：`#strings.toInteger` / `#numbers.createInteger` / `#lists.subList` 不存在；数字用 `#conversions.convert(x, 'java.lang.Integer')`，切片用 List `subList`；`param.xxx` 是 `String[]`（用 `[0]` 并先判空）；FormKit number 可能是字符串，算术前先转类型。

**Astro / Svelte / Tailwind / CSS**

- **带 `src={...}` 或属性声明的 `<script>` 当 `is:inline` 处理**，无法用 TS / 包导入；需要包导入显式 `is:inline` 或改模块脚本。
- **组件 `<script>` / `<Icon>` 只看首次使用处**：同一组件脚本全页只输出在首个实例；首个实例被 `th:if` 移除时脚本丢失，其他实例自定义元素不会 upgrade（目录卡片空白）。自定义元素注册放全局 `app.ts`；这类位置改用 span + `icon-[...]`，确需 `<Icon>` 加 `is:inline`，新图标先加入 `astro.config.mjs` 的 `icon({ include })` 白名单。
- **Tailwind 任意值 `calc(.../2)` 的 `/` 会被当修饰符**导致不生成；改用固定单位或把完整 `calc()` 写进 `is:global` `<style>`。
- **布局 / 断点覆盖**：网格 vs 列表、移动 vs 桌面样式差异集中在 `PostList.astro` 的 `is:global` `<style>`，改卡片前先看。

**Swup / 脚本**

- **defer 经典脚本绑 Swup 钩子用 `swup:enable` 兜底**：swup 在 load 后异步创建，defer 执行时 `window.swup` 为 undefined，直接绑定会静默丢失；范式 `if (window.swup?.hooks) bind(); else document.addEventListener("swup:enable", bind);`。Swup v4 用 `swup:{hook}` 动态分发（v3 `swup:contentReplaced` 不再触发）；换页重绑靠 SwupScriptsPlugin 重执行。
- **小组件脚本按实例取元素**：`getElementById` 永远命中第一个实例；用 `document.currentScript.parentElement`（避开局部变量名）、每实例随机 id 或 `querySelectorAll` 遍历。页面级配置节点（`#theme-config`）才用全局取值。

**Halo FormKit / settings.yaml**

- **条件字段 `key` / `preserve`**：互斥 `if` 同类型字段必须唯一 `key`（否则 Vue 复用实例丢值）；条件字段默认 `preserve:false` 卸载即删值，需要保留显式 `preserve:true`；开 preserve 后不同条目的同名字段会互相覆盖，必须靠字段名区分（现状 `widget_html_*` / `right_widget_html_*` / `mobile_widget_html_*`）。
- **外提分组字段不写无条件 required**：没启用也保存不了；必填语义由模板降级 + help 承担。
- **`select` 多选**：`value` 数组顺序 = 勾选顺序，支持 `maxCount` / 选项 `description`；多选下拉不支持拖动排序（`sortable:true` 无效），help 勿写「可拖动排序」。
- **`array` 的 `itemLabels.label` 只认 `$value.<字段名>` 字面前缀**（Halo 用 `split("$value.")[1]`），写表达式解析为空导致条目列表空白；不写则列出全部字段。

**滚动锁与弹层**

- **弹层锁滚动只锁 `<html>`，绝不要锁 `<body>`**：自定义滚动条（OverlayScrollbars）把 `<html>` 变成滚动视口，锁 body 会让 body 自成滚动容器且背景瞬间回顶。统一用 `src/utils/scroll-lock.ts` 的 `lockPageScroll` / `unlockPageScroll`（类名 `html.modal-scroll-locked`，CSS 在 `components.css` 末尾），换页复位用 `resetPageScrollLock()`；勿手写 `document.body.style.overflow`。该坑只在 OS 真正接管 `<html>` 的环境复现（本地 macOS headless 会取消 OS 看不出），需在真实站点滚动后开弹层验证 `window.scrollY` 是否归零。

**i18n 与外部资源**

- **插件语言是路径不是主题偏好**：同源普通 `<a>` 由插件负责本地化，含 `?language=` 的公开搜索不进入共享缓存。不要假设插件切换器依赖某个主题选择器（如 `details` 或 `#language-switch`）。

- **i18n 字面花括号必须转义**：字面 `{location}` 写成 `'{'location'}'`，否则 MessageFormat 抛错全站白屏。
- **全局 i18n 助手**：`Layout.astro` 统一注入 `window.__etherealI18n` 等，内联脚本复用，勿各自复制。
- **外链 CDN 封面防盗链**：跨域 `<img>` 失败但新窗口能开，加 `referrerpolicy="no-referrer"`（见 `bangumis.astro`）。
