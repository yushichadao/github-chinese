"""打包官网下载站，生成可直接上传到 /github-chinese/ 的 zip。"""
import json
import zipfile
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
ZIP = ROOT / "github-chinese-site.zip"

INCLUDE = ["index.html", "privacy-policy.html", "assets", "downloads"]


class RefParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        for key in ("href", "src"):
            value = data.get(key)
            if value and not value.startswith(("http://", "https://", "mailto:", "#")):
                self.refs.append(value.split("#")[0])


def iter_files():
    for item in INCLUDE:
        path = SITE / item
        if path.is_file():
            yield path, item
        else:
            for file in sorted(path.rglob("*")):
                if file.is_file():
                    yield file, file.relative_to(SITE).as_posix()


def main():
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for path, rel in iter_files():
            z.write(path, rel)

    with zipfile.ZipFile(ZIP) as z:
        bad = z.testzip()
        if bad:
            raise SystemExit("压缩包损坏：" + bad)
        names = set(z.namelist())
        assert "index.html" in names, "根目录缺少 index.html"
        assert not any(n.startswith("site/") for n in names), "zip 含多余 site/ 前缀"
        assert "DEPLOY.md" not in names and "menu-card.html" not in names, "部署包不应含构建说明文件"

        parser = RefParser()
        parser.feed(z.read("index.html").decode("utf-8"))
        missing = [ref for ref in parser.refs if ref and ref not in names]
        assert not missing, "页面引用缺失：" + ", ".join(missing)

        data = json.loads(z.read("assets/downloads.json").decode("utf-8"))
        for name, meta in data["files"].items():
            path = "downloads/" + name
            assert path in names, "缺少下载文件：" + path
            assert len(z.read(path)) == meta["size"], "体积不一致：" + name

    print("zip:", ZIP.name)
    print("entries:", len(names))
    print("size:", ZIP.stat().st_size, "bytes")
    print("static checks: OK")


if __name__ == "__main__":
    main()
