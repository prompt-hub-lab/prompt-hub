#!/usr/bin/env python3
"""
scripts/generate_article_ogps.py
各プロンプト記事ごとの専用OGP・X添付用サムネイル（1200x630 PNG）を自動生成する。
"""
import re
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BASE_DIR = Path(__file__).resolve().parent.parent
PROMPTS_DIR = BASE_DIR / "src" / "content" / "prompts"
OUT_DIR = BASE_DIR / "public" / "ogp"
OUT_DIR.mkdir(parents=True, exist_ok=True)

def _find_font(candidates):
    for p in candidates:
        if Path(p).exists():
            return p
    raise FileNotFoundError(f"日本語フォントが見つかりません: {candidates}")

# macOS（ローカル）とUbuntu（GitHub Actions: fonts-noto-cjk）の両対応
FONT_BOLD = _find_font([
    "/System/Library/Fonts/ヒラギノ角ゴシック W8.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
])
FONT_MED = _find_font([
    "/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
])

CAT_COLORS = {
    "SEO・ブログ": (16, 185, 129),        # Emerald
    "SNS・X運用": (56, 189, 248),         # Sky
    "LP・コピーライティング": (245, 158, 11), # Amber
    "Claude Code自動化": (168, 85, 247),  # Purple
    "ディレクション": (244, 63, 94),       # Rose
}

def wrap_japanese(text: str, font: ImageFont.FreeTypeFont, max_width: int, draw: ImageDraw.ImageDraw):
    lines = []
    current = ""
    for ch in text:
        test = current + ch
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] > max_width and current:
            lines.append(current)
            current = ch
        else:
            current = test
    if current:
        lines.append(current)
    return lines[:3]

def generate_card(slug: str, title: str, category: str, time_saved: str):
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), (10, 15, 30))
    draw = ImageDraw.Draw(img)

    accent = CAT_COLORS.get(category, (56, 189, 248))

    # Subtle background gradient & grid accent
    for y in range(H):
        r = int(10 + (y / H) * 8)
        g = int(15 + (y / H) * 14)
        b = int(30 + (y / H) * 24)
        draw.line([(0, y), (W, y)], fill=(r, g, b))

    # Outer sleek border card
    draw.rounded_rectangle([(36, 36), (W - 36, H - 36)], radius=24, fill=(15, 23, 42), outline=(51, 65, 85), width=2)
    # Top accent bar
    draw.rounded_rectangle([(36, 36), (W - 36, 48)], radius=6, fill=accent)

    font_cat = ImageFont.truetype(FONT_BOLD, 28)
    font_title = ImageFont.truetype(FONT_BOLD, 54)
    font_meta = ImageFont.truetype(FONT_MED, 26)
    font_brand = ImageFont.truetype(FONT_BOLD, 30)

    # Category pill
    cat_label = f"  {category or 'AIプロンプト'}  "
    cb = draw.textbbox((0, 0), cat_label, font=font_cat)
    cw, ch = cb[2] - cb[0], cb[3] - cb[1]
    draw.rounded_rectangle([(84, 88), (84 + cw + 24, 88 + ch + 22)], radius=12, fill=accent)
    draw.text((96, 98), cat_label, font=font_cat, fill=(10, 15, 30))

    # Free badge on right
    free_label = "無料コピペOK"
    fb = draw.textbbox((0, 0), free_label, font=font_cat)
    fw = fb[2] - fb[0]
    draw.rounded_rectangle([(W - 84 - fw - 36, 88), (W - 84, 88 + ch + 22)], radius=12, fill=(30, 41, 59), outline=accent, width=2)
    draw.text((W - 84 - fw - 18, 98), free_label, font=font_cat, fill=(248, 250, 252))

    # Title (wrapped up to 3 lines)
    lines = wrap_japanese(title, font_title, W - 168, draw)
    y_pos = 185 if len(lines) == 3 else 215
    for line in lines:
        draw.text((84, y_pos), line, font=font_title, fill=(248, 250, 252))
        y_pos += 78

    # Divider line
    draw.line([(84, 485), (W - 84, 485)], fill=(51, 65, 85), width=2)

    # Footer left: Time saved
    if time_saved:
        draw.text((84, 515), f"時短効果: {time_saved}", font=font_meta, fill=(148, 163, 184))

    # Footer right: Brand
    brand_text = "PromptHub Lab"
    bb = draw.textbbox((0, 0), brand_text, font=font_brand)
    bw = bb[2] - bb[0]
    draw.text((W - 84 - bw, 512), brand_text, font=font_brand, fill=accent)

    out_path = OUT_DIR / f"{slug}.png"
    img.save(out_path, "PNG", optimize=True)
    return out_path

def main():
    force = "--force" in sys.argv
    files = sorted(PROMPTS_DIR.glob("*.md"))
    count = 0
    skipped = 0
    for f in files:
        slug = f.stem
        # 既存画像は作り直さない（見た目の統一・不要な差分防止）。強制再生成は --force
        if not force and (OUT_DIR / f"{slug}.png").exists():
            skipped += 1
            continue
        raw = f.read_text(encoding="utf-8")
        t_m = re.search(r'^title:\s*["\']?(.+?)["\']?\s*$', raw, re.M)
        c_m = re.search(r'^category:\s*["\']?(.+?)["\']?\s*$', raw, re.M)
        s_m = re.search(r'^timeSaved:\s*["\']?(.+?)["\']?\s*$', raw, re.M)
        title = t_m.group(1) if t_m else slug
        category = c_m.group(1) if c_m else "AIプロンプト"
        time_saved = s_m.group(1) if s_m else ""
        generate_card(slug, title, category, time_saved)
        count += 1
    print(f"Generated {count} new OGP thumbnails (skipped {skipped} existing) in {OUT_DIR}")

if __name__ == "__main__":
    main()
