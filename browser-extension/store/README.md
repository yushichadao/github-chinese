# 商店上架材料

本目录只放上架需要的文案、素材与说明；它们不会被打进安装包的根目录。

## 文件清单

- `listing-zh.md`：简体中文商店文案（名称、简短说明、完整描述、类别与标签）。
- `listing-en.md`：英文商店文案，供 Chrome 网上应用店全球区或 Edge 国际站使用。
- `PERMISSIONS.md`：权限与主机权限的逐项说明，审核问询时可直接引用。
- `screenshots/`：1280×800 商店截图。
- `promo-tile-920x680.png`：Chrome 网上应用店宣传小图。
- `marquee-1400x560.png`：Chrome 网上应用店横幅图（可选）。
- `edge/`：Edge 合作伙伴中心专用素材，含 300×300 图标、440×280 小宣传图、1400×560 大宣传图。

安装包的正确位置是仓库根目录的 `github-chinese-extension.zip`，其内部结构为 manifest.json 在压缩包根目录，而不是 `browser-extension/` 子目录。该包由 `tools/package_extension.py` 生成，包含运行所需文件与 LICENSE，不含商店素材。

## 隐私政策托管

隐私政策页面在 `docs/privacy-policy.html`，由 GitHub Pages 从 main 分支的 `/docs` 目录发布，可访问地址是：

https://yushichadao.github.io/github-chinese/privacy-policy.html

把这个地址填入商店的“隐私政策网址”字段。仓库唯一维护分支是 main，旧的 bilingual-contrast 与 gh-pages 已删除。同一页面也随落地页发布在 `https://cub3d-editor.cn/github-chinese/privacy-policy.html`，两者内容一致。

## 提交前检查

1. 确认 `manifest.json` 的 `version` 与每次更新同步递增；更新主脚本后需同步复制到 `browser-extension/github-chinese-bilingual.user.js` 并重新打包。
2. 上传 `github-chinese-extension.zip` 到 Chrome 开发者控制台或 Edge 合作伙伴中心。
3. 填满商店文案、上传 5 张截图、图标、隐私政策 URL；在权限说明里引用 `PERMISSIONS.md`。
4. Chrome 网上应用店需要开发者账号（一次性注册费）；Edge 合作伙伴中心可免费注册。
5. 审核时若被问到 `fanyi.iflyrec.com`，说明这是可选的“描述翻译”开关使用的公共翻译接口，默认不发送文本，可在弹出面板关闭。

## 更新流程

```bash
node _test/rebuild.js
cp github-chinese-bilingual.user.js browser-extension/github-chinese-bilingual.user.js
# 递增 manifest.json 的 version，然后重新生成 zip
```
