<p align="center">
  <sub>
    <strong>HALO 2 博客主题</strong>
  </sub>
</p>

<h1 align="center">Halo-Theme-Ethereal 2.3.0</h1>

<p align="center">
  一款专为 Halo 打造的 Fuwari 风格增强型主题
</p>

## 更新说明

欢迎使用 **Ethereal 主题 v2.3.0**。本次更新新增菜单栏登录面板，访客与登录用户可通过同一入口完成登录、查看站内消息与快捷导航；菜单栏新增「登录面板」开关，配色切换动画精简并移除「擦除」样式与速度曲线等设置，同时重绘了主题 Logo。

本次移除了配色切换动画中的「擦除」样式及其角度、速度曲线设置（详见下方「[设置项迁移](#设置项迁移)」），其余新增设置均为可选项，升级后原有配置保持不变。

主题使用中遇到问题或者建议，欢迎在 [Issue](https://github.com/AloneNanNan/halo-theme-ethereal/issues) 中提交，也可前往 [主题交流群](https://qm.qq.com/q/onMpJjYvgQ) 进行讨论

## 菜单栏

- 新增 菜单栏登录面板：未登录访客可打开登录 / 注册引导（注册入口跟随后台「开放注册」开关），登录用户可查看头像、昵称、最近通知与写文章、个人中心等快捷导航
- 重构 深浅色切换动画，保留淡入淡出与圆形扩散，移除擦除样式与速度曲线设置

## 显示与视觉

- 优化 重绘主题 Logo

## 设置项迁移

> 从 2.2.0 升级到 2.3.0 后，以下设置需重新确认。

### 配色方案

- 「配色切换动画」移除「擦除」样式及关联的「速度曲线」「擦除角度」设置；此前选择「擦除」的站点将回落为默认「淡入淡出」，可在「样式设置 → 配色方案 → 配色切换动画 → 切换动画样式」重新选择

## 其它

- 依赖升级：lint-staged 17.7.0、prettier 3.10.2
- 版本号提升至 v2.3.0

## 本次更新处理的 Issue 与 PR

### PR

- #119 升级 lint-staged 与 prettier 依赖

**Full Changelog**: https://github.com/AloneNanNan/Halo-Theme-Ethereal/compare/v2.2.0...v2.3.0
