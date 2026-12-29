import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path("docs/media")
FRAMES = OUT / "_frames"

# 1. Build a crisp 2x2 dark studio collage PNG
def make_collage():
    bg = (7, 9, 10)
    border = (31, 39, 40)
    text_col = (242, 245, 244)
    accent = (25, 195, 177)

    items = [
        ("home.png", "01 · Home — Live Interactive Wallet"),
        ("demo.png", "02 · Subscriber Demo — Dual-SIM & Fault Tests"),
        ("operator.png", "03 · Operator Console — Rules, Retry & Reconciliation"),
        ("how-it-works.png", "04 · How It Works — API to Ledger Flow"),
    ]

    pad = 36
    gap = 28
    label_h = 34
    tile_w = 720
    tile_h = 450
    header_h = 84

    canvas_w = pad * 2 + tile_w * 2 + gap
    canvas_h = header_h + pad + tile_h * 2 + label_h * 2 + gap + pad

    canvas = Image.new("RGB", (canvas_w, canvas_h), bg)
    draw = ImageDraw.Draw(canvas)

    try:
        title_font = ImageFont.truetype("arialbd.ttf", 34)
        sub_font = ImageFont.truetype("arial.ttf", 19)
        label_font = ImageFont.truetype("arialbd.ttf", 17)
    except OSError:
        title_font = ImageFont.load_default()
        sub_font = ImageFont.load_default()
        label_font = ImageFont.load_default()

    draw.text((pad, 24), "DataTank — B2B Data Wallet Product Tour", fill=text_col, font=title_font)
    draw.text((pad, 64), "Prototype with a simulated operator API  •  Whole MB  •  10,240 MB cap  •  30-day FIFO expiry", fill=accent, font=sub_font)

    for idx, (fname, label) in enumerate(items):
        col = idx % 2
        row = idx // 2
        x = pad + col * (tile_w + gap)
        y = header_h + pad + row * (tile_h + label_h + gap)

        draw.text((x, y), label, fill=text_col, font=label_font)
        img = Image.open(FRAMES / fname if not (OUT / fname).exists() else OUT / fname).convert("RGB")
        img = img.resize((tile_w, tile_h), Image.Resampling.LANCZOS)

        # Crisp border around each screenshot
        draw.rectangle([x - 2, y + label_h - 2, x + tile_w + 1, y + label_h + tile_h + 1], outline=border, width=2)
        canvas.paste(img, (x, y + label_h))

    out_path = OUT / "datatank-collage.png"
    canvas.save(out_path, optimize=True)
    print(f"Saved {out_path} ({os.path.getsize(out_path)//1024} KB)")

# 2. Build smooth lightweight animated walkthrough GIF
def make_gif():
    frame_names = sorted(p.name for p in FRAMES.glob("*.png"))
    imgs = []
    for name in frame_names:
        im = Image.open(FRAMES / name).convert("RGB")
        im = im.resize((960, 600), Image.Resampling.LANCZOS)
        # Adaptive palette keeps GIF crisp & compact for GitHub README
        imgs.append(im.quantize(colors=128, method=Image.Quantize.MEDIANCUT))

    out_path = OUT / "datatank-tour.gif"
    imgs[0].save(
        out_path,
        save_all=True,
        append_images=imgs[1:],
        duration=1350,
        loop=0,
        optimize=True,
    )
    print(f"Saved {out_path} ({os.path.getsize(out_path)//1024} KB, {len(imgs)} frames)")

if __name__ == "__main__":
    make_collage()
    make_gif()
