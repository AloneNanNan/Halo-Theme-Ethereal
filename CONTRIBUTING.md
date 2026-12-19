# 贡献指南

欢迎参与 **Ethereal** 的开发。Ethereal 是基于 Astro 构建的 Halo 主题，构建方式与普通前端项目略有不同，动手前建议先看一下这份说明。

这里只写参与贡献的流程：准备环境、本地自检、提交 PR。构建细节、目录约定、Halo / Thymeleaf 用法以及常见坑统一放在根目录的 [`AGENTS.md`](./AGENTS.md)，修改代码前请先读对应章节。使用 AI 辅助开发时，也请先让工具阅读 AGENTS.md 的「硬规则」，并由你自己把关提交与推送。

## 开始之前

- 小改动（错别字、源码注释、样式微调等）可以直接提 PR。
- 新功能或较大的改动，建议先开 [Issue](https://github.com/AloneNanNan/halo-theme-ethereal/issues/new/choose) 说明想法，确认方向后再动手。
- Bug 反馈请使用 Issue 模板；使用上的问题可以到 [QQ 交流群](https://qm.qq.com/q/onMpJjYvgQ) 讨论。

## 快速开始

环境要求：Node.js >= 22.12.0（推荐 24.x，见 `.nvmrc`），包管理器使用 pnpm。

```bash
# 克隆项目（Fork 后请 clone 你自己的仓库）
git clone https://github.com/AloneNanNan/halo-theme-ethereal.git
cd halo-theme-ethereal

# 安装依赖
pnpm install
```

常用命令：

| 命令               | 作用                                      |
| ------------------ | ----------------------------------------- |
| `pnpm dev`         | 开发模式，监听 `src/` 变更自动重建        |
| `pnpm build:only`  | 仅执行 `astro build`，输出到 `templates/` |
| `pnpm build`       | 完整构建 + 打包发布 zip（输出到 `dist/`） |
| `pnpm astro check` | 类型检查，提交前务必确认 0 error          |
| `pnpm format`      | prettier 格式化全项目                     |

> 说明：`templates/`、`dist/`、`public/assets/*.js`、`README-Halo.md` 都是构建或生成出来的文件，不要直接修改。需要调整时改 `src/` 再重新构建；脚本编译与 README-Halo 转换的细节见 AGENTS.md。

## 提交前自检

PR 阶段不会自动运行 CI，提交前请先在本机跑一遍：

```bash
pnpm astro check   # 确认 0 error
pnpm build:only    # 确认构建通过
pnpm format        # 统一代码风格
```

想在本机 Halo 里看实际效果：运行 `pnpm build`，在后台「主题 → 安装」上传 `dist/*.zip`，或者直接加载 `templates/` 目录。

## 交互与视觉一致性

新增功能时，请先参考主题已有的组件和样式（按钮点击反馈、卡片悬浮、toast 提示等），能复用就直接复用，保持和全站一致的交互效果，不要自己另写一套。

## 提 PR 流程

整体流程：Fork 仓库 → 新建分支 → 修改代码 → 本地自检 → 提交 → 发起 PR。

### 1. 建分支

```bash
git checkout -b feat/xxx   # 新功能用 feat/ 前缀
git checkout -b fix/xxx    # 修复用 fix/ 前缀
```

### 2. 提交信息规范

格式：`<type>: <中文描述> (#N)`

- 常用 `type`：`feat`（新功能）、`fix`（修复）、`style`（界面样式调整）、`perf`（性能）、`refactor`（重构）、`docs`（文档）；另有 `build`（构建、依赖）、`ci`（工作流）、`chore`（杂项，如版本号）、`revert`（回滚）。各类型的选取原则见 [AGENTS.md](./AGENTS.md) 的「提交规范」。
- 关联的 issue 编号写在括号里，多个用空格分隔（如 `(#17 #19)`）。
- 复杂改动可在正文用 `-` 逐项列出；只说明最终交付的改动，不要写开发过程。

示例：

```
feat: 新增前台语言切换面板并补齐全站 i18n
fix: 修复文章分享海报保存无反应与公告小组件 PC 端无法关闭 (#21 #22)
```

> 完整规则（含 AI 侧约束）见 AGENTS.md 的「提交规范」。仓库配置了 husky + lint-staged，提交时会自动格式化暂存文件；如果自动改动了文件，重新 `git add` 再提交。维护者更新 `README.md` 时会自动重新生成本地 `README-Halo.md`，该文件为生成产物，不提交。

### 3. PR 描述模板

PR 描述可以参考下面的结构，方便维护者快速了解改动：

```markdown
## 改动内容

（这次改了什么，一句话或列表说明）

## 为什么需要

（修复的问题 / 需求背景）

## 验证方式

（本地跑过哪些命令，如何验证效果）

## 是否涉及主题设置 / 访客开关

（改动了 settings.yaml / 新增了访客开关？是的话写明）

## 参考的开源项目

（如有参考或复用其他开源项目，请注明项目、链接与许可证；没有可写「无」）
```

## 其他

- **注意事项**：不要修改 `README.md`、`release.md` 和 `theme.yaml` 的 `version`（项目说明、发布说明与版本号由维护者随发布流程统一维护），也不要直接提交构建产物；版本号与构建产物相关说明见 AGENTS.md 的「硬规则」。
- **发布 / CI 流程文件**：`.github/workflows/`、`scripts/check-version-bump.mjs`、`scripts/package-theme.mjs` 等涉及自动构建、发版和 Halo 应用市场同步，确需调整时请先开 Issue 沟通。
- **功能与设置项**：不要擅自删除已有功能、修改默认值或公开行为；调整 `settings.yaml` 设置项时不要随意改 `group` 名（会导致用户已保存设置失效），并同步 `src/types/config.ts` 与读取该设置的模板。
- **参考开源项目与第三方资源**：参考或复用其他开源项目的代码、样式或思路时，请在 PR 中注明项目、链接与许可证；不要删除 `src/scripts/vendor/` 等第三方资源已有的版权 / 许可证信息。
- **PR 范围**：一个 PR 尽量聚焦一件事，不要夹带无关重构或修改；运行 `pnpm format` 时注意不要整仓格式化未改动文件。
- **敏感信息**：不要把 `.env`、个人令牌、后台账号、接口密钥，以及本地测试页面或临时文件带进提交和 PR。
- **许可证**：本项目基于 [MIT License](./LICENSE) 开源，衍生自 [halo-theme-fuwari](https://github.com/jiewenhuang/halo-theme-fuwari)。提交贡献即表示同意以同一许可证发布。
