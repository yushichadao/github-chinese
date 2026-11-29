# 部署说明

目标地址：https://cub3d-editor.cn/github-chinese/

本目录是纯静态站点，不需要后端。把 `site/` 目录里的**内容**（不是 `site/` 目录本身）上传到服务器的 `/github-chinese/` 目录，使 `index.html` 位于该目录下。

## 上传清单

- `index.html`、`privacy-policy.html`
- `assets/`（`cub3d-ui.css`、`style.css`、`app.js`、`downloads.json`、`icon.png`、`screenshots/`）
- `downloads/`（4 个可下载文件）

不要在 URL 后面补 `index.html`，直接访问 https://cub3d-editor.cn/github-chinese/ 即可。所有资源使用相对路径，上传到子目录后无需改代码。

## 链接到作者项目索引

把 `menu-card.html` 里的卡片片段加入 https://cub3d-editor.cn/menu/ 的项目网格末尾即可；卡片链接已指向 https://cub3d-editor.cn/github-chinese/。

## 更新版本

1. 更新仓库根目录的脚本与扩展包。
2. 修改本文件同级的 `tools/generate_site.py` 里的 `VERSION`。
3. 运行 `python tools/generate_site.py` 重新复制文件并生成 `downloads.json`。
4. 同步更新 `site/index.html` 里出现的版本号文案。
5. 重新上传 `site/` 内容。

## 本地预览

在 `site/` 目录运行 `python -m http.server 8000`，然后打开 http://localhost:8000/ 。直接双击 `index.html` 也可以浏览，但 `downloads.json` 会因浏览器本地文件限制加载失败，体积与校验值会保持占位。

## 外部链接

页面中的 GitHub 链接指向 https://github.com/yushichadao/github-chinese ，项目索引链接指向 https://cub3d-editor.cn/menu/ 。公安备案图标使用作者站的绝对路径 `https://cub3d-editor.cn/menu/beian-gongan.png`。
