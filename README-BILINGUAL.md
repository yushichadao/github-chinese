# GitHub 中文化插件 · 术语对照版

Fork 自 [maboloshi/github-chinese](https://github.com/maboloshi/github-chinese)，GPL-3.0。

## 与原版的区别

原版把界面全部译成中文。本分支做了两件事：

1. **术语对照**：专业术语以「中文（English）」对照显示，普通文案仍直接汉化。
2. **译法清洗**：把港台式和不规范译法统一为内地译法，共清洗 570 处译文。

主要译法对照：

| 英文原文 | 原版 | 本分支 |
| --- | --- | --- |
| Fork | 复刻 | 派生（Fork） |
| Commit | 提交 | 提交（Commit） |
| Repository | 仓库 | 仓库（Repository） |
| Issues | 议题 | 议题（Issues） |
| Pull requests | 拉取请求 | 拉取请求（Pull requests） |
| Star | 标星 | 星标（Star） |
| Assignee | 受理人 | 负责人（Assignee） |
| Profile | 个人资料页 | 个人信息（Profile） |
| Sign out | 登出 | 退出登录（Sign out） |
| Translate | 翻译 | 翻译（Translate） |

清洗的港台式译法：受理人→负责人、标星→星标、复刻→派生、个人资料→个人信息、登出→退出登录、使用者→用户、栏目→分组/列、设定→设置、自述文件→README 文件、还原→恢复等，共 570 处。术语对照表 150 条，按内地译法生成。

共 131 条术语对照。未命中术语表的界面文案保持词库原译文，长句、代码、表单内容不受影响。

## 安装

本仓库提供两种脚本，选一个装：

1. **`github-chinese-bilingual.user.js`**（推荐，全合一单文件）
   词库、术语补丁、主脚本已内联，不依赖 `@require` 远程加载。装一个文件即可，断网也能用本地词库。

2. **`main.user.js` + `bilingual-patch.js`**（模块化，跟随上游更新）
   需要一起安装：先装 `bilingual-patch.js`，再装 `main.user.js`。`main.user.js` 用 `@require` 从上游加载词库，能自动跟随上游词库更新；`bilingual-patch.js` 提供术语对照表。
   - 注意：这个方案依赖 `raw.githubusercontent.com`，若本地 hosts 屏蔽了该域名，请改用全合一版本。

安装步骤（以 Edge 为例）：
1. 安装 Tampermonkey 或 Violentmonkey 扩展。
2. Edge 地址栏打开 `edge://extensions/`，开启「开发者模式」，并进入 Tampermonkey 详情开启「允许运行用户脚本」（Chrome 132+ 必须，最容易漏）。
3. 点击脚本文件，浏览器脚本管理器会提示安装；或在管理器里选择「新建脚本」粘贴文件内容。
4. 打开 github.com，按 Ctrl+Shift+R 强制刷新。

两个版本同时装会冲突，只装一个。

## 维护说明

- 术语对照表在 `bilingual-patch.js`（`GH_BILINGUAL_TERMS` 对象）。改译法只需改这里，然后重新生成全合一脚本。
- 生成全合一脚本的命令见下方，或手动把 `bilingual-patch.js` 的映射、`locals.js`、改过的 `main.user.js` 按序内联。
- 上游合并：本分支只改了 `main.user.js` 的 3 处（元数据头、`applyTermContrast` 函数、`buildPageConfig` 里 2 行调用），上游更新后 rebase 冲突很小。

```bash
# 重新生成全合一脚本
node -e "
const fs=require('fs');
let main=fs.readFileSync('main.user.js','utf8').replace(/^\\/\\/ @require\\s+.*\\r?\\n/gm,'');
const patch=fs.readFileSync('bilingual-patch.js','utf8');
const locals=fs.readFileSync('locals.js','utf8');
const m=patch.match(/root\\.GH_BILINGUAL_TERMS\\s*=\\s*(\\{[\\s\\S]*?\\});/);
const termDecl='var GH_BILINGUAL_TERMS = '+m[1]+';\\n';
const i=main.indexOf('// ==/UserScript==');
const meta=main.slice(0,i+'// ==/UserScript=='.length);
const body=main.slice(i+'// ==/UserScript=='.length);
fs.writeFileSync('github-chinese-bilingual.user.js',meta+'\\n'+termDecl+'\\n'+locals+'\\n'+body);
"
```

## 验证记录

在真实浏览器加载本地演示页，确认：Fork → 派生（Fork）、Issues → 议题（Issues）、Pull requests → 拉取请求（Pull requests）、Marketplace → 市场（Marketplace）、Star → 标星（Star）、Actions 保留英文，长句与非术语文案不受影响。

## 许可

GPL-3.0，与原项目一致。Fork 改造部分同样遵循 GPL-3.0。
