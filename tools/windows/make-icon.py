# Vẽ biểu tượng ứng dụng assets/app.ico (bộ cài + lối tắt Windows): bảng clapper trắng trên nền xanh MISA, vẽ bằng code.
# Không dùng logo MISA ở đây: logo phải là bản đầy đủ có khẩu hiệu, không thu nhỏ được về cỡ 16–256 px.
#   uv run tools/windows/make-icon.py
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
S = 1024
BLUE, WHITE, DARK = (36, 95, 223, 255), (255, 255, 255, 255), (23, 61, 145, 255)

img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([40, 40, S - 40, S - 40], radius=200, fill=BLUE)
# thân bảng
d.rounded_rectangle([200, 430, 824, 800], radius=56, fill=WHITE)
# thanh kẹp nghiêng phía trên, sọc chéo
bar = Image.new("RGBA", (680, 150), (0, 0, 0, 0))
b = ImageDraw.Draw(bar)
b.rounded_rectangle([0, 0, 679, 149], radius=40, fill=WHITE)
for x in range(-120, 700, 150):
    b.polygon([(x + 60, 0), (x + 130, 0), (x + 70, 149), (x, 149)], fill=DARK)
bar = bar.rotate(14, resample=Image.BICUBIC, expand=True)
img.alpha_composite(bar, (175, 200))
# chân thanh kẹp (bản lề)
d.rounded_rectangle([200, 380, 824, 440], radius=24, fill=WHITE)
for x in range(230, 800, 150):
    d.polygon([(x + 40, 382), (x + 105, 382), (x + 65, 438), (x, 438)], fill=DARK)
# nút play trên thân bảng
d.polygon([(450, 520), (450, 710), (610, 615)], fill=BLUE)

out = ROOT / "assets" / "app.ico"
img.save(out, sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
img.resize((256, 256), Image.LANCZOS).save(ROOT / "assets" / "app-256.png")
print(out)
