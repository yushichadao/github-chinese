# GitHub 中文化插件 · 内地译法增强版

Fork 自 [maboloshi/github-chinese](https://github.com/maboloshi/github-chinese)，GPL-3.0。

## 与原版的区别

原版已把界面译成中文。本分支做三件事：

1. **译法清洗**：把港台式和不规范译法统一为内地译法，共清洗 570 处译文。
2. **补全漏翻**：补充上游词库未覆盖的界面文案（顶部导航菜单、无障碍标签、登录/错误页、议题与拉取请求筛选控件、筛选下拉项等），共 383 条，全部为纯中文，不再以括号展示英文原文。
3. **修好时间翻译**：上游把 `time-regexp` 定义好了却从未接入主流程，`<relative-time>` 组件也只移除介词不翻译内容，导致相对时间和日期一直是英文。本分支接入时间正则、翻译组件 shadow DOM 与 title 属性，并加了短时补扫应对 React 异步渲染：现在 `6 hours ago` → 6 小时之前、`last week` → 上周、`Nov 29, 2026, 15:14 GMT+8` → 2026年11月29日, 15:14 GMT+8。

界面文案统一为纯中文。例如：Fork → 派生、Star → 星标、Assignee → 负责人、Sign in with a passkey → 使用通行密钥登录、Filter issues by state → 按状态筛选议题、Assigned to me → 分配给我。

主要译法对照：

| 英文原文 | 原版 | 本分支 |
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

补充的 383 条词条涵盖：全站无障碍标签（关闭对话框、复制代码到剪贴板等）、登录态切换提示、顶部产品导航菜单及其下拉项、议题/拉取请求筛选与显示密度控件、筛选下拉项（分配给我、由我创建、提及我的等）、仓库页操作、首页营销文案等。这些词通过译法覆盖表注入到每个页面的静态词典，既覆盖已有译文，也补齐词库缺失的键。

保持英文的内容：编程语言名、用户名、仓库名、文件名、GitHub/Copilot/Actions 等品牌与产品名、搜索语法关键字（`is:issue state:open`）、代码与提交消息、用户 README 正文。这些不是界面文案，翻译反而破坏可用性。

## 安装

本仓库提供两种脚本，选一个装：

1. **`github-chinese-bilingual.user.js`**（推荐，全合一单文件）
   词库、译法补丁、主脚本已内联，不依赖 `@require` 远程加载。装一个文件即可，断网也能用本地词库。

2. **`main.user.js` + `bilingual-patch.js`**（模块化，跟随上游更新）
   需要一起安装：先装 `bilingual-patch.js`，再装 `main.user.js`。`main.user.js` 用 `@require` 从上游加载词库，能自动跟随上游词库更新；`bilingual-patch.js` 提供译法覆盖表。
   - 注意：这个方案依赖 `raw.githubusercontent.com`，若本地 hosts 屏蔽了该域名，请改用全合一版本。

安装步骤（以 Edge 为例）：
1. 安装 Tampermonkey 或 Violentmonkey 扩展。
2. Edge 地址栏打开 `edge://extensions/`，开启「开发者模式」，并进入 Tampermonkey 详情开启「允许运行用户脚本」（Chrome 132+ 必须，最容易漏）。
3. 点击脚本文件，浏览器脚本管理器会提示安装；或在管理器里选择「新建脚本」粘贴文件内容。
4. 打开 github.com，按 Ctrl+Shift+R 强制刷新。

两个版本同时装会冲突，只装一个。

## 维护说明

- 译法覆盖表在 `bilingual-patch.js`（`GH_BILINGUAL_TERMS` 对象）。改译法或补词条只需改这里，然后重新生成全合一脚本。
- 上游合并：本分支只改了 `main.user.js` 的元数据头、`applyTermContrast` 函数、`buildPageConfig` 里 2 行调用，上游更新后 rebase 冲突很小。
- `applyTermContrast` 现在既覆盖词库已有键，也把覆盖表里词库缺失的键注入静态词典，因此补词无需改动 2.2MB 的词库文件。

```bash
# 重新生成全合一脚本（见 _test/rebuild.js）
node _test/rebuild.js
```

## 验证记录

在真实浏览器（Edge + CDP，走代理访问 github.com）加载全合一脚本，逐页验证：登录页、仓库页、议题页、拉取请求页的界面文案均为纯中文，无「中文（English）」括号对照残留。仓库 About 里的括号来自 README 正文（用户内容），不属于界面文案。截图见 `screenshots/v2-*.png`。
