"""生成 Chrome/Edge 商店截图与宣传图。素材来自仓库内已有的真实浏览器截图。"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "screenshots"
OUT = ROOT / "browser-extension" / "store"
(OUT / "screenshots").mkdir(parents=True, exist_ok=True)

FONT_REG = Path("C:/Windows/Fonts/msyh.ttc")
FONT_BOLD = Path("C:/Windows/Fonts/msyhbd.ttc")


def font(size, bold=False):
    path = FONT_BOLD if bold and FONT_BOLD.exists() else FONT_REG
    return ImageFont.truetype(str(path), size)


def make_screenshot(src_name, dst_name):
    im = Image.open(SHOTS / src_name).convert("RGB")
    inner_h = 731
    im = im.resize((1280, inner_h), Image.LANCZOS)
    top = im.getpixel((0, 0))
    bottom = im.getpixel((0, inner_h - 1))
    canvas = Image.new("RGB", (1280, 800), top)
    canvas.paste(im, (0, 20))
    ImageDraw.Draw(canvas).rectangle((0, 20 + inner_h, 1280, 800), fill=bottom)
    canvas.save(OUT / "screenshots" / dst_name, optimize=True)
    print("screenshot", dst_name)


def fit_rounded(img, size, radius=18):
    img = ImageOps.fit(img.convert("RGB"), size, Image.LANCZOS)
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255
    )
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def add_bullets(draw, x, y, lines, size=20, gap=38, color=(201, 209, 217)):
    f = font(size)
    for i, line in enumerate(lines):
        yy = y + i * gap
        draw.ellipse((x, yy + 9, x + 8, yy + 17), fill=(88, 166, 255))
        draw.text((x + 20, yy), line, font=f, fill=color)


def make_promo_tile():
    w, h = 920, 680
    im = Image.new("RGB", (w, h), (13, 17, 23))
    d = ImageDraw.Draw(im)
    d.ellipse((620, -140, 1120, 360), fill=(22, 29, 38))

    icon = Image.open(ROOT / "browser-extension/icons/icon128.png").convert("RGBA")
    icon = icon.resize((96, 96), Image.LANCZOS)
    im.paste(icon, (48, 48), icon)

    d.text((48, 172), "GitHub 中文化", font=font(42, True), fill=(240, 246, 252))
    d.text((48, 236), "内地译法增强版", font=font(24), fill=(139, 148, 158))
    add_bullets(
        d,
        50,
        310,
        ["界面译法更地道", "悬停提示、徽章与 404 插图同步汉化", "无需油猴，安装即用"],
    )

    thumb = fit_rounded(Image.open(SHOTS / "extension-repo.png"), (400, 300))
    im.paste(thumb, (480, 150), thumb)
    d.rounded_rectangle((480, 150, 879, 449), radius=18, outline=(48, 58, 68), width=2)
    d.text((480, 466), "真实界面 · 仓库页", font=font(16), fill=(139, 148, 158))

    d.text(
        (48, 620),
        "github.com/yushichadao/github-chinese",
        font=font(16),
        fill=(110, 118, 129),
    )
    im.save(OUT / "promo-tile-920x680.png", optimize=True)
    print("promo-tile-920x680.png")


def make_marquee():
    w, h = 1400, 560
    im = Image.new("RGB", (w, h), (13, 17, 23))
    d = ImageDraw.Draw(im)
    d.ellipse((1080, -180, 1600, 500), fill=(22, 29, 38))

    icon = Image.open(ROOT / "browser-extension/icons/icon128.png").convert("RGBA")
    icon = icon.resize((80, 80), Image.LANCZOS)
    im.paste(icon, (60, 62), icon)

    d.text((60, 172), "GitHub 中文化", font=font(48, True), fill=(240, 246, 252))
    d.text((60, 246), "内地译法增强版 · 把 GitHub 界面完整译成简体中文", font=font(24), fill=(139, 148, 158))
    add_bullets(
        d,
        62,
        316,
        ["570 处译法清洗，623 条漏翻补全", "悬停标签、徽章与 404 插图同步汉化", "默认纯本地替换，不收集个人信息"],
        size=22,
        gap=44,
    )

    thumb = fit_rounded(Image.open(SHOTS / "extension-repo.png"), (600, 400))
    im.paste(thumb, (720, 80), thumb)
    d.rounded_rectangle((720, 80, 1319, 479), radius=18, outline=(48, 58, 68), width=2)

    im.save(OUT / "marquee-1400x560.png", optimize=True)
    print("marquee-1400x560.png")


def main():
    shots = [
        ("extension-repo.png", "01-repository.png"),
        ("03-issues.png", "02-issues.png"),
        ("img-repo-badges.png", "03-badges.png"),
        ("img-marketplace.png", "04-marketplace.png"),
        ("img-404.png", "05-404.png"),
    ]
    for src, dst in shots:
        make_screenshot(src, dst)
    make_promo_tile()
    make_marquee()


if __name__ == "__main__":
    main()
