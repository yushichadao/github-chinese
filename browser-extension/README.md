# GitHub中文化增强版 · 浏览器扩展

把油猴脚本 `github-chinese-bilingual.user.js` 打包成 Chrome/Edge 扩展（Manifest V3），无需安装油猴或任何脚本管理器。

## 安装

### Chrome / Edge（开发者模式加载）

1. 打开 `chrome://extensions/`（Edge 用 `edge://extensions/`）
2. 右上角打开「开发者模式」
3. 点「加载已解压的扩展程序」，选择本目录（`browser-extension`）
4. 打开任意 GitHub 页面即自动汉化

> 也可以用仓库发布的 `github-chinese-extension.zip`：解压后选择解压出来的文件夹加载。

## 功能

- 自动汉化 GitHub 界面，采用内地译法（Star=星标、Fork=派生、Issue=议题 等）
- 补全基础词库未覆盖的文案，修正相对时间与日期翻译
- 图片里的英文（404 插图、shields.io 徽章）运行时替换
- 悬停标签（title / aria-label）翻译
- Markdown 正文（README）里的图片标签属于作者内容，不翻译
- 点击工具栏图标可开关「正则功能」「描述翻译」

## 目录结构

```
browser-extension/
├── manifest.json                    # MV3 清单：权限、匹配域名、注入顺序
├── gm-shim.js                       # 油猴 API 适配层（GM_* → chrome API）
├── github-chinese-bilingual.user.js # 主脚本（与仓库根目录的同名文件一致）
├── background.js                    # service worker：跨域请求/菜单/通知中转
├── popup.html / popup.js            # 工具栏弹出面板
└── icons/                           # 扩展图标
```

## 油猴 API 适配说明

| 油猴 API | 扩展实现 |
| --- | --- |
| `GM_getValue` / `GM_setValue` | localStorage，保持同步语义（前缀 `github-chinese-ext:`） |
| `GM_addStyle` | 插入 `<style>` 节点 |
| `GM_xmlhttpRequest` | 转发到 background service worker，用 `fetch` 发跨域请求 |
| `GM_registerMenuCommand` | 注册到工具栏 popup 菜单 |
| `GM_notification` | `chrome.notifications` |

## 更新脚本

主脚本由仓库的构建流程生成。更新后同步到扩展目录即可：

```bash
node _test/rebuild.js
cp github-chinese-bilingual.user.js browser-extension/github-chinese-bilingual.user.js
```

然后在扩展管理页点「重新加载」。

## 商店上架

`store/` 目录放着上架所需的中英文文案、权限说明、1280×800 截图和宣传图；`tools/generate_store_assets.py` 可从仓库已有截图重新生成这些素材，`tools/package_extension.py` 负责重新打包并做静态校验。

仓库根目录的 `github-chinese-extension.zip` 就是上传包，manifest.json 位于压缩包根目录。隐私政策页面在 `docs/privacy-policy.html`，上架前需在仓库 Settings → Pages 中把 Source 设为 `main` 分支的 `/docs` 目录，使 `https://yushichadao.github.io/github-chinese/privacy-policy.html` 可访问。详细说明见 `store/README.md`。

## 许可

以 GPL-3.0 许可发布，合规继承上游开源成果，详见仓库根目录 `LICENSE`。
