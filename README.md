# GitHub中文化增强版

面向内地开发者的 GitHub 界面中文化增强脚本与浏览器扩展。以英文原文为可信源，按内地习惯统一译法、补全漏翻，并重新治理 GitHub Docs 的机器翻译。品牌名、代码标识符、路径、文件名和搜索语法保持原样。

本项目基于 [maboloshi/github-chinese](https://github.com/maboloshi/github-chinese) fork，其上游为 [52cik/github-hans](https://github.com/52cik/github-hans)。保留 GPL-3.0 许可，感谢上游维护者和贡献者。本分支的工作集中在译法规范、Docs 质量治理、分发包与安装体验。

官网下载站：<https://cub3d-editor.cn/github-chinese/>
源码、更新与反馈：<https://github.com/yushichadao/github-chinese>

## 能做什么

- GitHub 主站、Gist、Docs、Skills、Education、状态页等站点的界面文案自动译为中文。
- 译法统一为内地习惯：Fork 译为派生，Star 译为星标，Assignee 译为负责人，Issue 译为议题，Pull request 译为拉取请求。
- Docs 非中文页面默认自动跳到 `/zh/`，随后继续修正官方机翻残留，例如“存储库”改为“仓库”，“选择计划”改为“选择方案”，语境里的“问题”改为“议题”。
- 时间、悬停提示、图片 alt、404 插图和 badges 徽章中的英文也一并处理；代码块、提交信息、用户 README 正文不翻。
- 仓库简介旁可手动点“翻译”调用在线接口；不点就不会发起该请求。
- 扩展面板有三个开关：正则功能、描述翻译、Docs 自动切中文。状态保存在本地，切换后立即生效。

## 安装

### 浏览器扩展（无需脚本管理器）

下载 `github-chinese-extension.zip`，解压到任意目录。在 Edge 或 Chrome 地址栏打开 `edge://extensions` 或 `chrome://extensions`，开启开发者模式，选择“加载已解压的扩展程序”，指向解压后的目录即可。

扩展源码在 `browser-extension/`，商店说明和截图在 `browser-extension/store/`。

### 油猴脚本

先安装 Tampermonkey 或 Violentmonkey，再选择其中一种脚本：

- `github-chinese-bilingual.user.js`：全合一单文件，词库和补丁已内联，离线也能用，推荐。
- `main.user.js` + `bilingual-patch.js`：跟随上游词库更新，但依赖 `raw.githubusercontent.com`。

两个版本不要同时安装，否则会重复翻译。

## 使用

打开受支持的页面后会自动汉化。点浏览器工具栏里的扩展图标可以打开面板：

- 正则功能：控制长句和句式规则翻译。关掉后固定词条和中文正文治理仍生效。
- 描述翻译：控制仓库简介旁的“翻译”按钮。关掉后按钮消失，也不会有在线翻译请求。
- Docs 自动切中文：只对 `docs.github.com` 生效，关掉后不跳转，但汉化规则仍然工作。

## 主要文件

- `main.user.js`：主脚本，包含页面识别、DOM 遍历、正则规则与全量中文治理。
- `bilingual-patch.js`：译法覆盖表与补充词条。
- `locals.js`：上游词库。
- `github-chinese-bilingual.user.js`：全合一分发脚本。
- `browser-extension/`：Manifest V3 扩展源码与商店资料。
- `site/`：官网与下载包。
- `tools/`、`_test/`：构建、打包和真机验证脚本。

## 本地构建

```bash
node _test/rebuild.js
python _test/sync_patch_bundles.py
python tools/generate_site.py
python tools/package_extension.py
python tools/package_site.py
```

## 当前版本

v1.9.5.0：项目更名为 GitHub中文化增强版；Docs 全站译文治理；重做扩展面板和三个开关；同步官网、扩展包与油猴脚本。

## 许可与致谢

本项目使用 GPL-3.0 许可。核心词库和原始实现来自 maboloshi/github-chinese，更早源于 52cik/github-hans。本分支只在其上做增强，不代表上游立场。
