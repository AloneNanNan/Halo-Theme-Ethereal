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

注释密度高是本项目有意为之（坑位警告、同步点、反直觉因果都要写清），但表达必须收敛——**只描述「当前代码为什么是这样」，不写日期、不写过程叙事**。

**不写的**：

- **日期 / 阶段标注**：「（2026-10）」「（I27 引入）」这类一律删——版本信息 git 历史里有，注释只留结论。
- **过程叙事**：「曾经写在页头区上…已移出」「一度误判…」这类发现问题 → 修复的故事不写；教训有防错价值时压成一句警示。
- **重复表述**：同一信息多处出现时只留一处（靠近定义处 / 更权威的那处）。
- **展开的举例清单**：能压成一行就压成一行；读代码就懂的解释不写。

**必须保留的**：同步点与成对断点的提示；防错警告（「勿再删除」「勿改回 X」并说明后果）；反直觉因果（「不能用 A，因为会 B」）；数值依据与结构契约（换算关系、阈值来源、ASCII 结构图）。

**格式**：一律中文；引用变量 / 选择器直接写标识符、延用「」引号，不用 Markdown `**`；长注释块（>6 行）须有明确理由（结构契约 / 多步约定），否则压到 3 行以内；改代码时顺手修正被改处的过时注释。

**文档分工（新增信息写哪里）**：

- 局部坑（只关乎本文件 / 本段值）→ 写代码处；
- 跨文件契约与同步点 → 写本文「架构契约」，代码处留一行警示；
- 流程类（产物、发布、CI）→ 只写本文与 CONTRIBUTING。

同一事实只在一处展开、另一处一行指针；发现两边都展开的地方，按此收敛。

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
<p align="center">一款专为 Halo 打造的 Fuwari 风格增强型主题</p>

## 更新说明
欢迎语 + 本次更新概述（一段话）+ 设置键变更提醒 + Issue / 交流群入口

## <功能名>
- 新增 …
- 优化 …
- 修复 …

## 设置项迁移
> 从 <旧版本> 升级到 <新版本> 后，以下设置需重新确认。
### <分组名>
- …

## 其它
- 依赖升级…
- 版本号提升至 v<版本>

## 本次更新处理的 Issue 与 PR
### Issue
- #<编号> <Issue 原始标题>
### PR
- #<编号> <说明>

**Full Changelog**: https://github.com/AloneNanNan/Halo-Theme-Ethereal/compare/v<旧版本>...v<新版本>
```

**写作规则**：

- 功能分区用 `##`，分区名取用户能理解的功能名（如「插件兼容」「页面与路由」「分类导航」），不要用「新增与适配」「问题修复」这类按变更类型分的标题；一条修复写进它所属的功能分区。
- 分区内条目一律以 `- 新增 ` / `- 优化 ` / `- 修复 ` 开头，并按「新增 → 优化 → 修复」排列；「优化」只用于体验 / 性能提升，问题修复一律用「修复」。
- 一条一句话，先写用户可见的结果；不复述实现，不照搬提交标题；同类小改动合并成一条，不逐提交罗列。
- 去掉代码标识与实现细节（类名、选择器、`srcset`、`th:*` 等），保留必要的专有名词（canonical、SEO、Banner、Halo）；体积 / 耗时等成果数字可以保留。
- 修复条目写「问题 + 结果」，不要只写方案（方案属于代码注释与提交正文）。
- 「其它」不带前缀，只放格式化、依赖、README、版本号等维护事项；「设置项迁移」只写配置键 / 分组变更与重新设置的位置。
- 不写日期与「发现问题 → 修复」过程；条目末尾不加句号；「更新说明」一段话概括本次更新，不逐条罗列功能。

## 6. 架构契约

### 6.1 构建产物与脚本管线

`templates/`（`astro build`）、`dist/`（`pnpm package`）、`public/assets/*.js`（脚本编译产物）都是构建生成，勿手改；要改就改 `src/` 后重新构建。

**经典脚本资产管线**（`astro.config.mjs` 的 `buildAssets` integration）：

```
src/scripts/assets/*.ts →(esbuild IIFE, build:start)→ public/assets/*.js
src/scripts/vendor/*.js →(原样拷贝, build:start)→ public/assets/*.js
→(astro 拷贝 public/)→ templates/assets/*.js →(esbuild 压缩, build:done)→ 产物
```

- `src/scripts/assets/` 是全部经典脚本源码（含 `// @ts-nocheck` 的 legacy 脚本，统一 `.ts` 后缀，兼容 nodemon watch）；`public/assets/` 是纯产物目录。
- `public/assets/*.js` 已从 git 移除跟踪：新克隆首次构建前没有这些 js 属正常，跑一次构建即可生成；不要把它们重新 `git add` 回来。
- `src/scripts/vendor/` 存放第三方 vendored 资产（如 qrcode.bundle.js UMD），构建期原样拷贝、不经 esbuild 编译。
- `_` 前缀文件（如 `_theme-config.ts`）是被 import 的共享模块，不是独立入口，esbuild 会内联进各入口。
- 产物带 `/*__ETHEMEAL_MINIFIED__*/` 标记；build:done 只压缩白名单内 public 产物，不碰 Astro/Vite 的 hashed module 文件。
- nodemon 的 ext 不含 js 是有意的（防「编译 → 重建」死循环），不要给 nodemon.json 加 js。

**内联脚本压缩**（`astro.config.mjs` 的 `minifyInlineScripts` integration → `scripts/minify-inline-scripts.mjs`）：`is:inline` 脚本不经打包，注释与缩进会原样下发，故 build:done 用 esbuild 就地压缩产物 HTML 的 `<script>` 正文。判定是通用的，新增内联脚本无需登记。

只压「无 `th:*` / `data-th-*` 属性（`th:inline="none"` 除外）且块内无 Thymeleaf 内联语法（`/*[[…]]*/`、`[(#{…})]`）」的块：带 `th:if` 等属性的脚本可能夹带内联表达式，压缩会删注释并改写表达式，服务端渲染直接抛异常。跳过不是缺陷，不要为「压得更多」放宽判定。

**README-Halo 转换**：`scripts/convert-readme.mjs` 把 README.md 转为降级版 README-Halo.md（Halo 应用市场不支持 `<picture>` 徽章，替换为内部首个浅色 `<img>`）。README-Halo.md 是生成产物（已 gitignore / prettierignore），勿手改、不提交；触发方式三选一（`pnpm readme:halo` / `pnpm format` 链尾 / 提交涉及 README 时 pre-commit 自动），产物一致。该文件仅用于发布时手工粘贴到 halo.run 开发者后台的详情页；商店版本说明走 release.md（ci.yaml）。

### 6.2 Swup 与换页时序

**非主题页豁免**：插件自带前台页等非主题页不交给 Swup 接管——接管会让 SwupHeadPlugin 先摘掉整套主题 CSS（导航栏 / 侧栏 / 页脚当场无样式），随后 `replaceContent` 容器不匹配报错并整页刷新。守卫在 `app.ts` 的 `page:load` 钩子：目标页缺任一容器（清单取自 `swup.options.containers`）即 `visit.abort()`，交还浏览器原生跳转；新增主题页面无需任何改动。

**容器清单**：`#swup-container` / `#toc-container` / `#toc-popup` / `#sidebar-toc` / `#right-sidebar-toc`（`astro.config.mjs`）。两侧栏本身不是容器（换页不替换，小组件脚本不重跑）；**新增容器时元素必须在每个主题页都渲染**——不能给容器本身加 `th:if`，页面差异只能写在容器内部（先例：无目录页面渲染空 `#toc-container` / 空目录槽位）。

**两处勿改错**：

- 交还浏览器前必须先 `history.back()` 撤销 Swup 刚 pushState 的占位条目、再 `location.assign`，否则回退只回退地址、不恢复文档（Chrome 实测）；别改回 `location.replace`。
- `visit.abort()` 会跳过 Swup 成功流程末尾的状态复位，必须手动补 `navigating = false` 并清掉 `onVisitEnd`，否则该文档后续前进 / 后退会被静默丢弃。

**换页动画时序（首页 ↔ 非首页：内容区随 is-home 位移）**：横幅 30vh / 全屏 100vh↔35vh，由 `body.is-home` + `enable-banner` 驱动（纯色 / 全屏透明无 `enable-banner`，不涉及）。全屏模式额外挂 `html.home-switch`（`animation:out:start` 判定、`animation:in:end` 移除；同时是标题显隐守卫与锁步回顶判据——改这个类前先搜全部读取方）。四条强耦合约定：

- **回顶与位移锁步**：一般换页用原生平滑；首页↔非首页必须用 `scroll-manager.ts` 的 `lockstepScrollToTop()`（rAF 插值，与位移同曲线、同时长 `--dur-banner`），否则内容（含常驻侧栏）会先下后上地往复。
- **横幅模式的 is-home 不提前切换**：位移统一在 page:view 起跑（新内容以旧定位换入再整体滑动），避免波浪越过内容顶边的 1px 缝隙。
- **标题等落位后再显现（全屏）**：显示由 `revealBannerTitleOnSwitchEnd()`（`animation:in:end` 触发）统一放行；四处守卫（`syncBannerOverlay`、`banner-responsive.ts`、`fullscreen-hero.ts`、`#banner-overlay` 的 `:not(.banner-text-hidden)` 规则）不得各自提前放行。
- **非顶部换页临时显示 `#page-height-extend`（300vh 撑高）**：撑高按「有位移 + is-home 会变 + scrollY > 0」显示；收起必须等回顶（`hidePageHeightExtendWhenAtTop`），提前收起会因文档高度骤降被钳制、产生抖动。

### 6.3 侧边栏小组件

**数据模型**（`settings.yaml` 的 `sidebar` 分组）：`widgets` / `rightWidgets` / `mobileWidgets` 是条目数组，每项只有 `{ value, sticky?, name?, html? }`（`mobileWidgets` 条目没有 `sticky`）。`value` 取值：`profile` / `announcement` / `popular-posts` / `categories` / `tag` / `music` / `hitokoto` / `site-stats` / `weather` / `schedule` / `calendar` / `html`（`name` + `html` 仅自定义HTML）。`profile` / `announcement` 也是普通条目，可自由排序、可勾吸顶；各小组件详细配置**外提为独立分组**（`sidebar.profile` / `announcement` / `siteStats` / `weather` / `hitokoto` / `music` / `schedule` / `calendar`），组件只读 `theme.config?.sidebar?.<组>?.<字段>`（不再从条目里读）；同类型可重复添加、共用同一份配置。站点统计「统计项」为多选数组，数组顺序即前台展示顺序。

**站点日历的数据契约**（`Calendar.astro`）：`postFinder.listAll()` 在渲染期把公开文章写成 `data-*` 行，客户端一次性读入、无 fetch；代价随文章数线性增长（每篇约 100–200 字节，取决于标题与 permalink 长度），且侧栏不在 Swup 容器内，整段会话拿到的是首次加载的快照。**可见性必须写 `post.spec.visible?.name() == 'PUBLIC'`**：`spec.visible` 是枚举 `VisibleEnum`，SpEL 的 `==` 不做枚举与字符串强转，写成 `visible == 'PUBLIC'` 恒 false（数据源全空），写成 `!= 'PRIVATE'` 恒 true（内部/私有文章混入）。客户端拼进 `innerHTML` 的标题/链接必须自行转义（`getAttribute` 会把服务端转义解码还原）。

**移动端列表**：留空 = 移动端沿用左右栏条目与顺序；非空 = 只显示本列表（`MobileSideBar.astro`，无吸顶、不吃「只留前 2 个」限额）。条目放在 `<template>` 里由 `is:inline` 脚本克隆挂载（桌面端不为「只在移动端用」的小部件白跑请求），挂载成功才给 `<html>` 加 `has-mobile-sidebar`（禁用 JS 时照旧显示两栏）——细节见组件顶部注释。

**吸顶前缀规则**：条目勾选「吸顶」才可能吸顶；未勾选条目**只有在它前面所有条目都未勾选时**才真的不吸顶。判定写作「前缀中未勾选吸顶的条目数 == 当前下标」：

```
widget.sticky == false and widgets.subList(0, widgetStat.index).?[#this.sticky == false].size() == widgetStat.index
```

约束：切片用 List 自身的 `subList(from, to)`（`#lists.subList` 不存在）；选择器 `.?[]` 内部只引用 `#this`，不能引用 Thymeleaf 上下文变量（SpringEL 7 抛 EL1008E）；判定写在 `th:each` 同元素的 `th:if` 上（`th:each` 优先级更高）。`sticky` 复选框默认值是 `true`，不吸顶必须显式写 `sticky: false`，且只能出现在列表前缀。

**默认列表**（只对新安装 / 重置该字段生效）：左栏 `profile`(不吸顶) → `announcement`(不吸顶) → `categories` → `tag`；右栏 `hitokoto` → `site-stats`；移动端留空 = 不启用独立列表（手机端按「内容 → 左栏 → 右栏」）。

**渲染结构**：`SideBar.astro` / `RightSideBar.astro` 把列表切成「不吸顶区 + 吸顶区」，两区与 `MobileSideBar` 模板都经 `th:replace="~{::widgetSwitch(${widget})}"` 引用 `WidgetSwitch.astro` 里**只定义一份**的 `th:switch`——新增 / 调整小组件分派只改它，任何引用处都不要内联第二份（曾因 5 处内联把每页模板从 344 KB 撑到 654 KB）。片段两个硬约束：外层 `<div th:if="false">` 守卫负责「定义处不渲染」，**不能写进片段根元素**（副本会连条件一起复制、渲染结果为空）；片段根元素自带 `class="contents"`（`th:replace` 是整体替换，不保留引用点 div 的属性）。

**TOC 归属**：`post.toc.position`（`left` / 缺省 `right`）决定三栏布局下目录挂在哪个侧栏；两栏布局不受影响（继续用 `#toc-container` 悬浮目录）。两侧栏结构对称：各有一个恒存在的槽位容器 `#sidebar-toc` / `#right-sidebar-toc`，槽位内部由服务端按页条件渲染（文章页 + `enable_toc` + 位置在本栏 + 非两栏），不需要任何客户端 refresh / 显隐代码。卡片本体 `SidebarTOC.astro` 左右栏共用（**勿复制第二份**）；「文章页只留前 2 个吸顶组件」「吸顶块限高」「吸顶组件不参与收缩」三条全部由 `Layout.astro` 的 CSS 承担、门控是 `:has(#sidebar-toc > *)`。卡片与内层滚动区都必须 `flex-auto`（不能改成 `flex-1`），`min-h` 6rem 兜底、空目录时撤掉——原因见 `SidebarTOC.astro` 顶部注释。

**两栏「右栏模式」**（`pageLayout.rightSidebarMode`，仅两栏布局出现）：侧栏与正文交换列位置，改动面四处必须同步——`Layout.astro` 的 `<body>` 类 `layout-two-column-right`（**必须挂 body**：`#main-grid` 与 `#toc-container` 是兄弟节点，只有 body 级类能同时命中）；`#main-grid` 列模板 `1fr 17.5rem`；`#main-column` 与 `#sidebar` 的 `grid-column-start` 互换；`#toc-wrapper` 的 `right: auto; left: calc(-1 * var(--toc-width))`。四处都用 `!important` 覆盖 Tailwind 任意值类（同属性两条任意值类的胜负取决于产物生成顺序，不可靠）。

**其余约定**：右栏 aside 断点——`<768px` 作为第三项可见、`768–1279px` 隐藏、`≥1280px` 三栏可见 / 两栏隐藏；右栏不吸顶区间距只写 `mb-4 xl:mb-0`（xl 起 aside 自身 `flex + gap-4`，再加 margin 会双倍）；多实例组件内部钩子用 `data-*` 不用 `id`（`data-toc-indicator` / `data-toc-empty`，查询一律走实例作用域）；小组件空卡守卫（勾选项全落空时整卡不渲染）必须放在 `th:with` 的**外层**元素上（同元素 `th:if` 先于 `th:with` 执行）；`#sidebar-sticky` / `#right-sidebar-sticky` 两个 id 被 `Layout.astro` 与 `global.css` 引用，勿改名。

### 6.4 主题设置（settings.yaml → theme.config）

`settings.yaml` 里每个 `group` 对应后台一个设置页分组；每个 `name` 会出现在前端的 `theme.config?.<group>?.<name>`。

**改动设置项需要同步修改三处（务必一致）**：

1. `settings.yaml` — 新增 / 修改表单项
2. `src/types/config.ts` — 给对应 interface 增加字段
3. 使用它的 `.astro` 模板 — 通过 `theme.config?.xxx?.yyy` 读取

读取默认值时用安全导航，例如 `theme.config?.layout?.postList?.descriptionLines == 0`。

**分组键即数据键**：Halo 按顶层分组名整包存储设置（ConfigMap 里每分组一个键、值为该分组的 JSON），改 `group` 名会使该分组已存设置回落默认，必须同步所有读取处；`$formkit: group` 的嵌套 `name` 也进入数据路径（如 `theme.config?.misc?.seo?.enable_metadata`）。

**`help` 文案要短**：一句话说清「这个设置做什么 / 取值怎么选」，可读性优先——不写长篇大论、不解释实现原理、不用「本选项将…」式公文腔；互斥 / 取值等必要信息用短句补齐即可。正面例（settings.yaml 现有写法）：`经典：单栏居中的细线页脚；卡片：整块卡片式页脚`。

### 6.5 访客样式面板与展示层开关

- **面板结构**：后台开关在 `layout.mobileMenu.visitorStyle` 子组，缺省视为开启；开关为**标签页级**（外观 / 壁纸 / 特效），仅在总开关 `enable` 开启时显示；Tab 栏由 `DisplaySettings.svelte` 的 `visibleTabs` 驱动（≥2 个显示 Tab 栏、=1 个直接渲染该分区）。`Navbar.astro` 显示设置按钮的 `th:if` 与 `ConfigCarrier.astro` 的 `th:data-visitor-*` 一一对应——**新增 / 删除标签页开关两处必须同步**（Thymeleaf 无法从 data 属性推导）。
- **localStorage 键清单（改键名需三处同步）**：`postListLayout`、`cardBorder`、`cardFollowTheme`、`navbarBlur`、`postListMasonry`、`wallpaperOpacity`、`wallpaperBlur`、`wallpaperCardAlpha`、`bannerDisplay`、`bannerWave`、`bannerTitle`、`sakuraEnabled`。开关关闭时对应键会被忽略并清理（与 `fixed` 固定色调、`__eecs` 语义一致）。**`cardHoverLift` 已退役**（卡片悬浮恒用后台默认），首帧脚本仅清理其残留键。
- **默认值链路**：后台 `theme.config` → `ConfigCarrier.astro` 的 `th:data-*` 属性 → `setting-utils.ts` 读取；重置默认值也从 ConfigCarrier 读，勿依赖 body 内联变量（被 JS 覆盖后原值丢失）。
- **Banner 展示体系**：`#banner-wrapper` / `#scroll-down-indicator` / `#banner-credit` / 波浪容器恒渲染（已去 `th:if`），显隐与定位全由 `html[data-banner-display]` 门控（`components.css`）；`applyBannerDisplay` 同时切 `body.enable-banner` 并按模式重算 `--banner-height-extend` px（全屏 65vh / 横幅 30vh，数值来自 `constants.ts`）；波浪开关用 `body.wave-disabled`。
- **高度换算基准**：`cssVhViewportHeight()`（与 CSS 100vh 同基准，**不能**用 `window.innerHeight`——动态地址栏浏览器会露缝）；写入统一走 `writeBannerHeightExtend()`（含写守卫）。同步点：`variables.css` 默认值、`Layout.astro` 两处内联脚本（探针手写拷贝）、`banner-sync.ts`。
- **模式切换过渡**：窗口类 `html.banner-mode-transitioning` 由 `applyBannerDisplay` 临时挂、结束移除；`components.css` 内分四组（窗口过渡 / 层化清单 / 移动端瞬时化 / 媒体层桌面专属）。三个同步点：窗口内**新增带过渡的元素**要加进瞬时化清单；层化容器内**新增 fixed 元素**要移出；两处 **768px 断点**联动。细节见 `components.css` 对应注释块；**勿凭直觉改动**（撤掉移动端层化会回归切换卡顿）。
- **导航栏显隐**：固定 / 非固定两种模式在桌面端（≥1024px）都是 fixed，区别只在 `navbar-hidden` 是否生效（固定模式强制 `translate:none` 永不隐藏）；**别把非固定模式退回 sticky**（sticky 粘附范围只有 `#top-row`，滚出后上滑回不来）。方向判定有 8px 死区（`SCROLL_DIRECTION_DEADZONE_PX`）；状态统一在 `scrollFunction` 末尾落定（含移动端 / 固定 / 无导航栏的清理），隐藏态同步加 `inert`。隐藏时给 body 加 `dynamic-navbar-hidden`，`Layout.astro` 用它把 `--navbar-sticky-offset` 归零，侧栏吸顶 top 与目录 max-height 统一引用。
- **脚本顺序与门控**：`visitor-post-layout.js`（同步、首帧换布局类）必须在 `post-list-layout.js`（defer、瀑布流）之前，后者暴露 `window.__postListRelayout` 供换类后重排；文章页三件套 `post-like / post-share / post-reward` 按 `actionBar.*` 子开关 `th:if` 门控（`post-reward` 还要 `rewardFinder != null`，插件停用即不渲染），`qrcode.bundle.js` 由 `post-share.js` 首次生成海报时经 `data-qr-src` 注入；banner 6 个脚本按 `mode == 'carousel'` / `isVideo` / `mobileActive` 门控（与 `#banner-wrapper` 的 `th:with` 同源）；`friends.bundle.js` 按列表非空门控、`links.bundle.js` 恒加载（外部门控已改脚本内守卫）；`window.__themeConfig` 缓存契约——首个消费脚本 parse 并写入、其余复用，不得各自 `JSON.parse`；樱花特效门控见 `Layout.astro` 尾部（默认值走 `data-sakura-default`，参数在 `_sakura-config.ts`、绘制核心 `_sakura-core.ts` 共享）。
- **面板文案 i18n**：`display.*` 键需同时维护 `i18n/*.properties` 与 `Layout.astro` 的 `i18nInlineScript` 两处。
- **插件配色契约**：`html` 根节点的 `data-color-scheme`（auto/light/dark）+ `color-scheme-*` 类供插件前台组件跟随主题明暗；同步点：`Layout.astro` / `pages/layout.astro` 的 html 标签与启动脚本、`setting-utils.applyThemeToDocument`（改一处必须同步其余）。

### 6.6 组件表达式 prop 约定

`src/components/control/` 下的 `FilterTab.astro` / `FilterTabs.astro` / `PageHeader.astro` 把 Thymeleaf 表达式当**字符串 prop** 传，务必遵守（否则只在 Halo 渲染期才暴露错误）：

- `activeExpr` / `allActiveExpr` 传**裸布尔表达式**（无 `${}`，如 `#lists.contains(param.group, group.spec.displayName)`）；组件会把它注入 `th:classappend` 的三元追加激活类。
- 其余表达式 prop（`hrefExpr` / `labelExpr` / `countExpr` / `showIfExpr` / `withExpr` / `countShowIfExpr` / `subExpr` / `titleExpr` / `descriptionExpr` / `filteredExpr` / `sepShowIfExpr` 及 `all*` 系列）传**完整表达式**（含 `${}` 或 `#{}`）。
- 动态 tab 列表用 `<div class="contents" th:each=...>` 包裹（组件标签上的 `th:each` 不会转发到根元素）。
- `iconClass` 只传 `icon-[...]` 名字面量：同一份名字既作眉题行内图标（组件补 `text-[0.9rem]`，颜色随眉题行）又作右下角水印；图标名必须留在页面源码（内容扫描才能生成图标规则），勿用 `icon-[${name}]` 动态拼接。
- **沉默 footgun**：把字面量误当表达式传（或漏写 `${}`）时 `astro build` 不报错，只在 Halo 服务端渲染时抛 Thymeleaf 解析异常。改这些组件前先读懂对应 `.astro` 文件顶部的传参注释。
- `WidgetSwitch.astro` 不吃表达式 prop：片段内固定用参数 `widget`（引用处传 `${widget}`），自定义 HTML 条目取 `${widget.html}`。

### 6.7 Halo/Thymeleaf 特有约定

- `th:text`、`th:if` / `th:unless`、`th:each`、`th:href`、`th:classappend` 等是 Thymeleaf 指令，不是前端属性。
- 模板变量来自 Halo 的 Finder API 与上下文：`post`、`posts`、`site`、`theme.config`、`theme.metadata` 等。
- `theme.config?.xxx` 用 `?.` 安全导航；字面值可写成 `|${...}|` 拼接。
- 静态资源用 `#theme.assets("/assets/...")` 或 `@{/assets/...}` 引用，构建后路径带 `/themes/Ethereal` 前缀。
- 响应式图片统一用 Halo 官方 `thumbnail.gen(uri, size)`（档位 s/m/l/xl = 400/800/1200/1600，见 `src/utils/responsive-image.ts`），不要在模板里自己拼图片 URL 参数；外部图床的图片由 Halo 重定向回原图。
- **`<halo:footer />` 页脚注入挂载点**：位于 `src/layouts/Layout.astro` 的 `</body>` 前（`<Fragment set:html={...} />` 字符串注入）。后台「代码注入 → 页脚」与页脚类插件（`TemplateFooterProcessor`）的输出都依赖它，**勿删除、勿移入 Swup 容器**（容器外才能换页不重建、注入内容跨页常驻）；全站只此一份，别在 `MainGridLayout` 等处重复添加。head 注入无需模板标签（Halo 直接处理 `<head>` 元素）。
- **favicon 由 Halo 注入**（系统设置里配置）：主题布局不输出 `<link rel="icon">`，否则与注入重复（未配置时主题侧只会渲染出空 href 的无用标签）。
- **description 的最终归属**：Halo 注入的描述排在主题之后、渲染末尾同名 `name`-meta 只保留最后一条（`theme-color` / `robots` 除外）→ **文章 / 独立页最终 = 页面「摘要」**（未填摘要会输出空标签；主题手写值会被顶掉，要改描述就填「摘要」）；分类 / 标签 = 站长配置优先（未配置时展示主题描述）；首页 = 系统 SEO 描述、未配置时回退主题 bio（首页注入与主题描述并存，主题在 `index.astro` 经 `descriptionShowIfExpr` 让位）。

### 6.8 卡片悬浮语言

- **卡片底色**：需要悬浮反馈的卡片统一走 `--btn-card-bg-hover`——`.btn-card` 自带，`.card-base` 卡片补 `hover:bg-(--btn-card-bg-hover)`；深色取值只比 `--card-bg` 亮一档（见 `variables.css` 注释），保持「浅浅的」、不泛主题色。
- **主色淡底只用于小型卡片 / 条目**（如关于页的 `.about-proj` / `.about-friend`）；大卡片（时间轴、打赏收款码）不加悬浮底色，也不叠主色。别再给卡片加 `group-hover` 渐变遮罩——会与统一底色叠加成双层效果。
- 上浮 + 主题色阴影由 `.card-hover-lift` 与后台「卡片悬浮效果」开关统一控制，不要各自另写。
- **过渡时长统一**：唯一取值是 `--card-hover-duration`（`variables.css`，300ms）。`.card-hover-lift` 在 `components.css` 的非分层段统一兜底（原因见该处注释）；关于页卡、页脚友链、状态弹窗、打赏模态框直接引用该变量，勿写死 `0.3s`。

### 6.9 移动端菜单的 `#` 占位项

`href` 填 `#` 的菜单项只作分组标题、不承担跳转。三处依赖该约定：`navbar.ts` 手风琴样式下该行兼作子菜单展开器、`NavMenuPanel.astro` 抽屉样式下不渲染该父项、`navbar.ts` 抽屉高亮跳过占位链接——改约定（如再支持 `javascript:;`）须三处同步。

### 6.10 导航栏账户面板

- **两套 DOM 只渲染其一**：`UserPanel.astro` 用 `sec:authorize` 输出匿名 / 已登录面板，SSR 不请求用户数据；未登录态的注册入口由 `site.allowRegistration`（后台「用户设置 → 开放注册」）决定，链接为 `/signup`。
- **首屏预热 + 打开面板刷新**：整页加载先拉一次资料与未读数（头像 / 未读红点不等面板打开），打开面板再刷新消息列表。导航栏角标只是一枚红点、不显示条数；未读布尔值缓存在 sessionStorage（`ethereal_user_unread`，资料缓存 `ethereal_user_profile`），刷新先用缓存渲染、以接口结果为准，退出登录清空两份缓存。
- **接口**：`GET /apis/uc.api.halo.run/v1alpha1/users/-` 返回 `{ user: { metadata.name, spec.displayName, spec.avatar }, roles }`（用户名不在顶层）；通知 `GET /apis/api.notification.halo.run/v1alpha1/userspaces/{username}/notifications?page=0&size=10`；未读数同路径加 `fieldSelector=spec.unread=true` 取 `total`；全部已读用 `PUT …/notifications/-/mark-specified-as-read` + `{ names }`（2.27 角色无 `mark-all-as-read` 权限，会 403）。列表下方常显「查看全部消息」（`/uc/notifications`），消息条目复用同一链接。
- **退出登录必须是 `POST /logout` 表单**（`th:action` 由 Spring Security 方言补 CSRF），不能改成 `<a href="/logout">`。
- **时段问候**：`[data-user-greet-sub]` 上的 `th:data-greet-*` 五段文案由服务端按语言下发，`user-panel.ts` 按访客本地小时挑一条写进副行，每次打开面板重算；区间 05–11 早 / 11–14 中 / 14–18 下午 / 18–23 晚，**23–05 深夜跨午夜单独判断**（写成连续区间会漏掉 0–4 点）。改文案只改 i18n，别在脚本里写死。
- **桌面双栏 / 手机单列共用一份 DOM**：`.user-panel-rail` 在 <640px 变 `display:contents`，身份 / 导航 / 退出被提升为 `.user-panel-body` 的直接子项，用 `order` 重排成「身份行 → 消息 → 三宫格导航 → 页脚退出」。注意 `display:contents` 只去掉盒子、不去掉继承：左栏的 `text-align: center` 仍会传给拆出来的子元素，移动端块已用 `text-align: start` 复位——改布局时别只改桌面那套。
- **手机（<640px）是底部抽屉**（`user-panel.css` 末尾移动端块）：`.user-panel` 改 `fixed` 贴视口底 + 把手，关闭态下滑收起的 `translate` 覆盖要写在媒体查询里。fixed 成立的前提是导航栏祖先没有 transform——<1024px 的 `navbar-hidden` 被 `translate: none !important` 顶掉；桌面端导航栏整条移出视口，别把抽屉规则扩到桌面。开合由面板脚本切 `body.user-panel-open`，样式侧据此收起 `.floating-controls`（它 `z-index: 999`，在导航栏层之上会压住抽屉）。
- **状态区是一枚胶囊**：所有登录用户都可点，点击复用 `profile-status.ts` 的 `openStatusModal`（经 `window.__etherealStatusApi` 桥接，插件页没有 app.ts 时整块隐藏）；没有主题配置权限的账号由模态框自己弹「暂无权限」。状态变化由该文件的 `ethereal:status-changed` 事件广播给胶囊。胶囊读状态走 `getThemeConfig()`，而写回在 app 主 bundle、读取在经典脚本——两边共用 `window.__themeConfig`（见 6.5），退回模块级缓存会让胶囊停在 SSR 的旧状态。
- 脚本随组件加载（不依赖 app.ts 主 bundle）；导航栏在 Swup 容器外，换页靠 `page:load` 收起面板，勿把面板移进 `#swup-container`。

## 7. 常见坑（务必注意）

**构建与产物**

- 不要改 `dist/` / `templates/` / `public/assets/*.js`：都是构建产物，改无效；要改就改 `src/` 后重新构建。
- **Halo 模板缓存**：改完 `templates/` 后 Halo 不会自动重载，必须到后台「主题 → 重载主题」（或重新上传主题包）。服务端渲染中途抛错表现为**浏览器一直转圈（响应流截断）而非报错页**：用 curl 抓页面看是否以 `</html>` 结尾、并到日志搜 `TemplateProcessingException`；直接 `>` 截断 `halo.log` 会因写入偏移错位产生空字节，要用 `strings` 读取。
- **验收 / 发布一律用 CI 产物**（`pnpm install --frozen-lockfile` + `pnpm build`）：本机构建包可能因依赖漂移而「看着正常」，不能当发布依据。
- **`icon-[...]` 图标遮罩的 `-webkit-` 前缀会被构建链裁掉**：Chromium < 120（老微信内置内核、部分国产浏览器等）只认 `-webkit-mask-*`，产物缺声明时图标被裁掉右下角。`scripts/ensure-icon-mask-prefix.mjs`（挂 `astro:build:done`）会兜底补齐并在日志报告「补回 N 条 / 齐全」。**发版前复核**（在临时解包目录跑）：`unzip -q dist/<包>.zip -d /tmp/check && node scripts/ensure-icon-mask-prefix.mjs /tmp/check/templates`——输出「齐全」= 包没问题，输出「已兜底补回」= 该包原本是坏的（别发）；再确认拼接无事故：`grep -oh '.\{0,1\}-webkit-mask-size' /tmp/check/templates/assets/*.css | sort | uniq -c`，每行前导字符必须是 `;`。

**Thymeleaf / SpEL**

- **同元素属性优先级：`th:if` 先于自身 `th:with` 执行**。依赖本元素 `th:with` 变量的条件不能放在同元素的 `th:if` 里（未定义时按 null 比较 → 恒 false，元素静默消失）；解法是外层包一个 `th:with` + `th:remove="tag"` 的元素先算变量。变量出了定义它的元素作用域即失效，跨块使用要么放公共祖先、要么重新计算。
- **`th:case` 与 `th:if` 不要写在同一元素上**（优先级同为 300，行为不可靠）；需要「命中 case 且满足额外条件」时外层用 `<div th:case="...">` 壳、内层再写 `th:if`。
- **`th:each` / `th:switch` 不要直接加在 flex 容器上**：容器会被复制 N 份、行间 `gap-*` 失效；把迭代 / 分派放进容器内部的 `<div class="contents">` 包装层。
- **`th:style` 会整条替换 `style` 属性**，要追加得用 `th:styleappend`（Astro 的 `<style define:vars>` 注入的 CSS 变量会被 `th:style` 静默丢掉）。
- **工具方法与类型坑**：`#strings.toInteger` / `#numbers.createInteger` / `#lists.subList` 都不存在——转数字用 `#conversions.convert(x, 'java.lang.Integer')`，切片用 List 自身 `subList`；`param.xxx` 是 `String[]`（取值用 `[0]` 并先判空）；FormKit number 字段存出来可能是字符串，做算术前先转类型。

**Astro / Svelte / Tailwind / CSS**

- **带 `src={...}` 或属性声明的 `<script>` 会被当 `is:inline` 处理**，无法使用 TS / 包导入；需要包导入的脚本务必显式加 `is:inline` 或改为模块脚本。
- **组件 `<script>` 与 `<Icon>` 是同一种「只看首次使用处」的坑**：同一组件的脚本全页只输出一次、落在第一个实例处；首个实例若由 Thymeleaf 运行时决定渲不渲染（如侧栏目录卡片可配在左栏或右栏），被 `th:if` 移除时脚本一并丢失，另一栏的自定义元素永远不会 upgrade（表现为目录卡片整体空白）。解法：自定义元素注册放全局无条件的 `src/scripts/app.ts`；`astro-icon` 的 sprite 同理——这类位置改用 span + `icon-[...]`（图标数据随元素自带），确需 `<Icon>` 时加 `is:inline`，且新图标必须先加进 `astro.config.mjs` 的 `icon({ include })` 白名单。
- **Tailwind 任意值里 `calc(.../2)` 的 `/` 会被解析成修饰符**而无法生成；需要除法时改用等价固定单位（如 `top-2`），或把完整 `calc()` 写进 `is:global` 的 `<style>` 块。
- **布局 / 断点覆盖**：网格 vs 列表、移动端 vs 桌面端的样式差异集中在 `PostList.astro` 的 `is:global` `<style>` 块，改卡片样式前先看那里有没有对应覆盖。

**Swup / 脚本**

- **defer 经典脚本绑 Swup 钩子必须用 `swup:enable` 兜底**：swup 实例在 `load` 之后经 `requestIdleCallback` + 动态 import 才创建，defer 脚本执行时 `window.swup` 必然为 undefined，直接写 `window.swup?.hooks?.on(...)` 会**静默丢失**。范式：`if (window.swup?.hooks) bind(); else document.addEventListener("swup:enable", bind);`。另：Swup v3 的 `swup:contentReplaced` 在 v4 已改为 `swup:{hook}` 动态分发（如 `swup:content:replace`），写它永远不会触发；各脚本换页重绑定统一靠 SwupScriptsPlugin 重执行，无需再注册该事件。
- **小组件脚本必须按实例取元素**：`document.getElementById("固定id")` 永远命中文档里**第一个**实例，同一个小部件配两处时第二份就是空壳。三种既有做法：① `document.currentScript.parentElement` 取本实例容器（注意别撞脚本里的局部变量名）；② 每实例随机 id（`MusicPlayer` / `PopularPosts`）；③ `querySelectorAll` 一次性处理所有实例（`Announcement`）。页面级配置节点（`#theme-config`）继续用全局取值。

**Halo FormKit / settings.yaml**

- **条件字段的 `key` / `preserve`**：互斥 `if` 条件的同类型字段必须加唯一 `key`（否则 Vue 复用组件实例导致值丢失）；条件字段默认 `preserve: false`，字段卸载时值会从父数据移除，需要保留就显式加 `preserve: true`；开了 `preserve` 后不同条目的同名字段会互相覆盖，同名字段必须靠字段名区分（现状：`widget_html_*` / `right_widget_html_*` / `mobile_widget_html_*`）。
- **外提分组的配置字段一律不写无条件必填校验**（`validation: required`）：「有没有用这个小组件」不再由字段是否存在表达，加了 `required` 会造成「没启用也保存不了设置」；必填语义由「模板侧优雅降级 + help 文案」承担。
- **`select` 多选（`multiple: true`）是有序选项集合**：提交 `value` 数组、顺序 = 勾选顺序；支持 `maxCount` 与选项 `description`。⚠️ 实测（Halo 2.26）多选下拉**不支持拖动排序**，`sortable: true` 也不生效——help 文案别写成「可拖动排序」，调顺序只能取消后按目标顺序重勾。
- **`array` 的 `itemLabels.label` 只认 `$value.<字段名>` 字面前缀**（Halo 用 `label.split("$value.")[1]` 取路径），写 `||`、拼接、三元都会解析成空 → 条目列表全空白；不写 `itemLabels` 时默认列出条目所有字段。

**滚动锁与弹层**

- **弹层锁滚动要锁 `<html>`，绝不能锁 `<body>`**：主题的自定义滚动条（OverlayScrollbars）会把 `<html>` 变成滚动视口（`html` 出现 `data-overlayscrollbars-viewport`，`overflow-y` 不再是 `visible`），此时 `body` 的 overflow 不再传播到视口——给 body 设 `overflow:hidden` 会让 body 自成滚动容器（内部 `scrollTop` 恒 0），背景页瞬间回顶。统一走 `src/utils/scroll-lock.ts` 的 `lockPageScroll` / `unlockPageScroll`（类名 `html.modal-scroll-locked`，CSS 在 `components.css` 末尾），换页复位用 `resetPageScrollLock()`。新增弹层别再手写 `document.body.style.overflow`。
- 该坑只在 OS 真正接管 `<html>` 的环境复现（本地 macOS headless 下 `cancel.nativeScrollbarsOverlaid` 会取消 OS，看不出问题），验证时要在真实站点上滚动后开弹层看 `window.scrollY` 是否归零。

**i18n 与外部资源**

- **i18n 词条里的字面花括号必须转义**：需要字面 `{location}` 这类占位（非 `{0}` 数字参数）时写成 `'{'location'}'`，否则 MessageFormat 解析抛错、曾导致全站白屏。
- **全局 i18n 助手**：`t()` 读取 `window.i18nResources` 的客户端助手由 `Layout.astro` 统一注入（`window.__etherealI18n` 等），内联脚本复用即可，不要各自复制实现。
- **外链 CDN 封面防盗链**：跨域 `<img>` 加载失败显示坏图、但新窗口能打开，多半是 CDN 检查 `Referer`；给 `<img>` 加 `referrerpolicy="no-referrer"`（见 `src/pages/bangumis.astro`）。
