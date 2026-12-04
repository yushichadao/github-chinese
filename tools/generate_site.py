"""生成官网下载站的可下载文件、校验信息、项目索引卡片与部署说明。"""
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
STORE = ROOT / "browser-extension" / "store"

VERSION = "1.9.6.1"
DEPLOY_URL = "https://cub3d-editor.cn/github-chinese/"
MENU_URL = "https://cub3d-editor.cn/menu/"

DOWNLOADS = [
    ("github-chinese-bilingual.user.js", "全合一油猴脚本", "浏览器扩展 / 油猴脚本"),
    ("github-chinese-extension.zip", "Chrome / Edge 扩展包", "浏览器扩展"),
    ("main.user.js", "模块化主脚本", "油猴脚本"),
    ("bilingual-patch.js", "内地译法补丁", "油猴脚本"),
]

SCREENSHOTS = [
    "01-repository.png",
    "02-issues.png",
    "03-badges.png",
    "04-marketplace.png",
    "05-404.png",
]


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def copy_assets():
    (SITE / "downloads").mkdir(parents=True, exist_ok=True)
    (SITE / "assets" / "screenshots").mkdir(parents=True, exist_ok=True)

    shutil.copy2(ROOT / "browser-extension" / "icons" / "icon128.png", SITE / "assets" / "icon.png")
    shutil.copy2(ROOT / "docs" / "privacy-policy.html", SITE / "privacy-policy.html")

    for name, _, _ in DOWNLOADS:
        src = ROOT / name
        dst = SITE / "downloads" / name
        shutil.copy2(src, dst)
        # GitHub 会把文本入库为 LF；下载页的 size/sha256 也按 LF 字节生成，
        # 否则 Windows 工作区的 CRLF 会让远端文件与元数据不一致。
        if name.endswith(".js"):
            dst.write_bytes(dst.read_bytes().replace(b"\r\n", b"\n"))
    for name in SCREENSHOTS:
        shutil.copy2(STORE / "screenshots" / name, SITE / "assets" / "screenshots" / name)


def write_downloads_json():
    files = {}
    for name, title, category in DOWNLOADS:
        path = SITE / "downloads" / name
        files[name] = {
            "title": title,
            "category": category,
            "version": VERSION,
            "size": path.stat().st_size,
            "sha256": sha256(path),
            "url": "downloads/" + name,
        }
    (SITE / "assets" / "downloads.json").write_text(
        json.dumps({"version": VERSION, "files": files}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def write_menu_card():
    html = """<!-- 添加到 https://cub3d-editor.cn/menu/ 的“全部项目”网格末尾 -->
<a class="card" href="https://cub3d-editor.cn/github-chinese/" target="_blank" rel="noopener">
  <div class="card-top"><span class="num">43</span><span class="ico">GH</span></div>
  <h3 class="title">GitHub中文化增强版</h3>
  <p class="desc">以英文为可信源，按内地译法增强 GitHub 全站与 Docs 的简体中文显示；补全悬停提示、徽章与 404 插图。提供油猴脚本与浏览器扩展。</p>
  <div class="tags"><span class="tag">浏览器扩展 / 油猴脚本</span></div>
</a>
"""
    (SITE / "menu-card.html").write_text(html, encoding="utf-8")


def write_deploy_doc():
    lines = [
        "# 部署说明",
        "",
        "目标地址：" + DEPLOY_URL,
        "",
        "本目录是纯静态站点，不需要后端。把 `site/` 目录里的**内容**（不是 `site/` 目录本身）上传到服务器的 `/github-chinese/` 目录，使 `index.html` 位于该目录下。",
        "",
        "## 上传清单",
        "",
        "- `index.html`、`privacy-policy.html`",
        "- `assets/`（`cub3d-ui.css`、`style.css`、`app.js`、`downloads.json`、`icon.png`、`screenshots/`）",
        "- `downloads/`（4 个可下载文件）",
        "",
        "不要在 URL 后面补 `index.html`，直接访问 " + DEPLOY_URL + " 即可。所有资源使用相对路径，上传到子目录后无需改代码。",
        "",
        "## 链接到作者项目索引",
        "",
        "把 `menu-card.html` 里的卡片片段加入 " + MENU_URL + " 的项目网格末尾即可；卡片链接已指向 " + DEPLOY_URL + "。",
        "",
        "## 更新版本",
        "",
        "1. 更新仓库根目录的脚本与扩展包。",
        "2. 修改本文件同级的 `tools/generate_site.py` 里的 `VERSION`。",
        "3. 运行 `python tools/generate_site.py` 重新复制文件并生成 `downloads.json`。",
        "4. 同步更新 `site/index.html` 里出现的版本号文案。",
        "5. 重新上传 `site/` 内容。",
        "",
        "## 本地预览",
        "",
        "在 `site/` 目录运行 `python -m http.server 8000`，然后打开 http://localhost:8000/ 。直接双击 `index.html` 也可以浏览，但 `downloads.json` 会因浏览器本地文件限制加载失败，体积与校验值会保持占位。",
        "",
        "## 外部链接",
        "",
        "页面中的 GitHub 链接指向 https://github.com/yushichadao/github-chinese ，项目索引链接指向 " + MENU_URL + " 。公安备案图标使用作者站的绝对路径 `https://cub3d-editor.cn/menu/beian-gongan.png`。",
        "",
    ]
    (SITE / "DEPLOY.md").write_text("\n".join(lines), encoding="utf-8")


def main():
    copy_assets()
    write_downloads_json()
    write_menu_card()
    write_deploy_doc()
    print("site assets refreshed:", DEPLOY_URL)


if __name__ == "__main__":
    main()
