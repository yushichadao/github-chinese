"""重新打扩展包并做上架前静态校验。"""
import hashlib
import json
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXT = ROOT / "browser-extension"
ZIP = ROOT / "github-chinese-extension.zip"

RUNTIME_FILES = [
    "manifest.json",
    "gm-shim.js",
    "github-chinese-bilingual.user.js",
    "background.js",
    "popup.html",
    "popup.js",
    "icons/icon16.png",
    "icons/icon48.png",
    "icons/icon128.png",
]


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    src = ROOT / "github-chinese-bilingual.user.js"
    bundled = EXT / "github-chinese-bilingual.user.js"
    if sha256(src) != sha256(bundled):
        raise SystemExit("主脚本不一致：请先复制根目录的 github-chinese-bilingual.user.js")

    manifest = json.loads((EXT / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["manifest_version"] == 3, "必须是 MV3"
    assert manifest["background"]["service_worker"] == "background.js"
    js = manifest["content_scripts"][0]["js"]
    assert js[0] == "gm-shim.js" and js[1].endswith(".user.js"), "注入顺序错误"
    required_hosts = {"github.com", "fanyi.iflyrec.com"}
    hosts = manifest["host_permissions"]
    assert all(any(h in host for host in hosts) for h in required_hosts), "缺少主机权限"

    script_text = src.read_text(encoding="utf-8", errors="ignore")
    assert not re.search(r"\beval\s*\(", script_text), "发现 eval"
    assert "new Function" not in script_text, "发现 new Function"
    assert "// @require" not in script_text, "发现远程 @require"

    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for rel in RUNTIME_FILES:
            z.write(EXT / rel, rel)
        z.write(ROOT / "LICENSE", "LICENSE")
        z.write(ROOT / "NOTICE", "NOTICE")

    with zipfile.ZipFile(ZIP) as z:
        bad = z.testzip()
        if bad:
            raise SystemExit("压缩包损坏：" + bad)
        names = z.namelist()
        assert "manifest.json" in names, "压缩包根目录缺少 manifest.json"
        assert not any(n.startswith("browser-extension/") for n in names), "zip 含多余目录前缀"
        assert "store/" not in " ".join(names), "商店素材不应进入安装包"
        print("zip entries:", len(names))

    print("manifest version:", manifest["version"])
    print("sha256 main script:", sha256(src)[:16])
    print("zip size:", ZIP.stat().st_size, "bytes")
    print("static checks: OK")


if __name__ == "__main__":
    main()
