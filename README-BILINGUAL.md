# GitHub中文化增强版

以 GPL-3.0 许可发布的深度改造项目，上游来源见文末许可说明。

官网下载站：<https://cub3d-editor.cn/github-chinese/>；源码、更新与问题反馈见 [GitHub 仓库](https://github.com/yushichadao/github-chinese)。

## 改造重点

在基础词库之上，本项目做五件事：

1. **译法清洗**：把港台式和不规范译法统一为内地译法，共清洗 570 处译文。
2. **补全漏翻**：补充基础词库未覆盖的界面文案（顶部导航菜单、无障碍标签、登录/错误页、议题与拉取请求筛选控件、筛选下拉项、开发者设置页、设置页、悬停标签、Actions 菜单等），共 623 条，全部为纯中文，不再以括号展示英文原文。
3. **修好时间翻译**：基础词库虽定义了 `time-regexp` 却未接入主流程，`<relative-time>` 组件也只移除介词不翻译内容，导致相对时间和日期一直是英文。本项目接入时间正则、翻译组件 shadow DOM 与 title 属性，并加了短时补扫应对 React 异步渲染：现在 `6 hours ago` → 6 小时之前、`last week` → 上周、`Nov 29, 2026, 15:14 GMT+8` → 2026年11月29日, 15:14 GMT+8。
4. **悬停标签（title）与图片标签（alt）**：原实现只翻译 BUTTON/A/SPAN 三个标签的 `title`，DIV/IMG/INPUT/LABEL 等元素的悬停提示（如“Star this repository”“Permalink…”）一直是英文。改为对所有元素按 `getAttribute` 统一翻译；图片标签（img 的 alt，如 `GitHub stars`、`license GPL-3.0`、`version 1.2.3`、`language JavaScript`）用公式化翻译器处理——品牌名、语言名、版本号、数字原样保留，只翻关键词。
5. **图片里的文字**：界面上有些英文是画在图片里的，DOM 替换碰不到。运行时改写图片本身：404 页插图的英文提示（矢量路径，viewBox 805×274）盖白底叠中文；shields.io 徽章用公式化翻译器处理——解码 camo/原始 URL 后，对 query 的 `label`/`message` 和路径式 `/badge/label-message-color` 两段文案统一做“URL 解码 → 归一化（大小写、复数、连字符/下划线）→ 词典 + 数字后缀规则”，因此 `Star`/`Stars`/`stars`、`Version`/`version`、`GreasyFork Installs`、`BACK_TO_TOP`、`pr_welcome` 等变体一并覆盖，版本号和颜色代码原样保留。未识别页面（如 404）回退到公共词典，页脚和搜索框也能翻。

另加低频文本补扫，兜底菜单展开前后“隐藏→可见”导致遍历漏掉的悬停标签；所有属性翻译统一走 `getAttribute` 写回，避免 DOM 属性与真实属性不同步。

界面文案统一为纯中文。例如：Fork → 派生、Star → 星标、Assignee → 负责人、Sign in with a passkey → 使用通行密钥登录、Filter issues by state → 按状态筛选议题、Assigned to me → 分配给我。

主要译法对照：

| 英文原文 | 基础词库 | 本项目 |
| --- | --- | --- |
| Fork | 复刻 | 派生 |
| Commit | 提交 | 提交 |
| Repository | 仓库 | 仓库 |
| Issues | 议题 | 议题 |
| Pull requests | 拉取请求 | 拉取请求 |
| Star | 标星 | 星标 |
| Assignee | 受理人 | 负责人 |
| Profile | 个人资料页 | 个人信息 |
| Sign out | 登出 | 退出登录 |
| Sign in with a passkey | （未翻译） | 使用通行密钥登录 |
| Filter issues by state | （未翻译） | 按状态筛选议题 |

清洗的港台式译法：受理人→负责人、标星→星标、复刻→派生、个人资料→个人信息、登出→退出登录、使用者→用户、栏目→分组/列、设定→设置、自述文件→README 文件、还原→恢复等，共 570 处。

补充的 601 条词条涵盖：全站无障碍标签（关闭对话框、复制代码到剪贴板等）、登录态切换提示、顶部产品导航菜单及其下拉项、议题/拉取请求筛选与显示密度控件、筛选下拉项（分配给我、由我创建、提及我的等）、仓库页操作、首页营销文案、开发者设置页（OAuth 应用、个人访问令牌、细粒度令牌等）、设置页左栏与表单项、悬停标签（title/tooltip）等。这些词通过译法覆盖表注入到每个页面的静态词典，既覆盖已有译文，也补齐词库缺失的键。

保持英文的内容：编程语言名、用户名、仓库名、文件名、GitHub/Copilot/Actions 等品牌与产品名、搜索语法关键字（`is:issue state:open`）、代码与提交消息、用户 README 正文。这些不是界面文案，翻译反而破坏可用性。

## 安装

本仓库提供两种脚本，选一个装：

1. **`github-chinese-bilingual.user.js`**（推荐，全合一单文件）
   词库、译法补丁、主脚本已内联，不依赖 `@require` 远程加载。装一个文件即可，断网也能用本地词库。

2. **`main.user.js` + `bilingual-patch.js`**（模块化）
   需要一起安装：先装 `bilingual-patch.js`，再装 `main.user.js`。`main.user.js` 用 `@require` 加载词库，能跟随词库更新；`bilingual-patch.js` 提供译法覆盖表。
   - 注意：这个方案依赖 `raw.githubusercontent.com`，若本地 hosts 屏蔽了该域名，请改用全合一版本。

安装步骤（以 Edge 为例）：
1. 安装 Tampermonkey 或 Violentmonkey 扩展。
2. Edge 地址栏打开 `edge://extensions/`，开启“开发者模式”，并进入 Tampermonkey 详情开启“允许运行用户脚本”（Chrome 132+ 必须，最容易漏）。
3. 点击脚本文件，浏览器脚本管理器会提示安装；或在管理器里选择“新建脚本”粘贴文件内容。
4. 打开 github.com，按 Ctrl+Shift+R 强制刷新。

两个版本同时装会冲突，只装一个。

## 维护说明

- 译法覆盖表在 `bilingual-patch.js`（`GH_BILINGUAL_TERMS` 对象）。改译法或补词条只需改这里，然后重新生成全合一脚本。
- 词库更新：本项目改造集中在 `main.user.js` 的元数据头、`applyTermContrast` 函数与 `buildPageConfig` 的少量调用，更新词库时冲突很小。
- `applyTermContrast` 现在既覆盖词库已有键，也把覆盖表里词库缺失的键注入静态词典，因此补词无需改动 2.2MB 的词库文件。

```bash
# 重新生成全合一脚本（见 _test/rebuild.js）
node _test/rebuild.js
```

## 验证记录

在真实浏览器（Edge + CDP，走代理访问 github.com）加载全合一脚本，逐页验证：登录页、仓库页、议题页、拉取请求页的界面文案均为纯中文，无“中文（English）”括号对照残留。仓库 About 里的括号来自 README 正文（用户内容），不属于界面文案。截图见 `screenshots/v2-*.png`。

## 许可

本项目以 GPL-3.0 许可发布。GPL 全文与原作者版权声明按许可证要求原样保留在 `LICENSE`，属于对上游开源成果的合规继承；本项目的改造与新增部分同样遵循 GPL-3.0。上游来源：<https://github.com/maboloshi/github-chinese>，更早源于 <https://github.com/52cik/github-hans>。
