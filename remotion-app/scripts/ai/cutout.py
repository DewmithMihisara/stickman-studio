"""Removes the white background around an outlined sticker: cutout.py in.png out.png"""
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

MIN_V = 150
MAX_S = 40
SIZE = 512


def cutout(src: str, dst: str) -> None:
    img = Image.open(src).convert("RGB")
    img.thumbnail((SIZE, SIZE), Image.LANCZOS)
    w, h = img.size
    # 255 where bright and grey (paper, gradient or sticker rim), 0 elsewhere
    _, s, v = img.convert("HSV").split()
    bright = v.point(lambda x: 255 if x >= MIN_V else 0)
    grey = s.point(lambda x: 255 if x <= MAX_S else 0)
    mask = ImageChops.multiply(bright, grey)
    seeds = [(x, 0) for x in range(0, w, 8)] + [(x, h - 1) for x in range(0, w, 8)]
    seeds += [(0, y) for y in range(0, h, 8)] + [(w - 1, y) for y in range(0, h, 8)]
    for s in seeds:
        if mask.getpixel(s) == 255:
            ImageDraw.floodfill(mask, s, 128)
    alpha = mask.point(lambda v: 0 if v == 128 else 255)
    # grow the kept area by 1px and soften the edge
    alpha = alpha.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = img.convert("RGBA")
    out.putalpha(alpha)
    box = alpha.point(lambda v: 255 if v > 20 else 0).getbbox()
    if not box:
        raise SystemExit("empty cutout")
    out = out.crop(box)
    pad = Image.new("RGBA", (out.width + 16, out.height + 16), (0, 0, 0, 0))
    pad.paste(out, (8, 8))
    pad.save(dst)
    kept = sum(alpha.histogram()[129:]) / (w * h)
    if box[2] - box[0] >= w * 0.97 and box[3] - box[1] >= h * 0.97:
        kept = 1.0  # object fills the frame, not a sticker
    print(f"{kept:.3f}")


if __name__ == "__main__":
    cutout(sys.argv[1], sys.argv[2])
