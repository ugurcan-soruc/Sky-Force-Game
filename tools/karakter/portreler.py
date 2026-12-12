"""Karakter görselleri: assets/referance_images/<ad>.jpeg (ön/yan/arka sayfası) -> ön görünümden
portre (kare, yüz) ve tam boy (şeffaf arka plan) PNG/WebP. Çıktı: apps/client/public/ui/karakter/
  python tools/karakter/portreler.py
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = "assets/referance_images"
OUT = "apps/client/public/ui/karakter"
# konuşmacı kimliği -> referans dosyası
FILES = {"kontrol": "kontrol", "koca": "koca", "caylak": "caylak", "usta": "usta",
         "ece": "doktor", "kurtarma": "kurtarma", "deniz": "tanık"}

os.makedirs(OUT, exist_ok=True)
for sid, fn in FILES.items():
    im = Image.open(os.path.join(SRC, fn + ".jpeg")).convert("RGB")
    a = np.asarray(im).astype(np.int16)
    h, w = a.shape[:2]
    left = a[:, : int(w * 0.40)]
    bg = np.median(np.concatenate([left[:20].reshape(-1, 3), left[:, :20].reshape(-1, 3)]), axis=0)
    m = np.abs(left - bg).sum(-1) > 45
    m = ndimage.binary_opening(m, iterations=2)
    lab, n = ndimage.label(m)
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    body = lab == (1 + int(np.argmax(sizes)))          # en büyük parça: karakter (yazılar ayrı kalır)
    body = ndimage.binary_fill_holes(ndimage.binary_closing(body, iterations=3))
    ys, xs = np.nonzero(body)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    H = y1 - y0
    # tam boy: şeffaf, yumuşak kenarlı
    alpha = ndimage.gaussian_filter(body.astype(np.float32), 1.0)
    rgba = np.dstack([left.astype(np.uint8), (alpha * 255).astype(np.uint8)])
    full = Image.fromarray(rgba[max(0, y0 - 8): y1 + 8, max(0, x0 - 8): x1 + 8])
    full.thumbnail((420, 900), Image.LANCZOS)
    full.save(os.path.join(OUT, f"{sid}_tam.webp"), quality=88)
    # portre: kafa merkezinin çevresinde kare (kafanın üst %13'ü)
    top = body[y0: y0 + int(H * 0.11)]
    hx = int(np.nonzero(top)[1].mean())
    side = int(H * (0.23 if sid == "deniz" else 0.19))      # çocuk: kafa boyuna göre büyük
    cy = y0 + int(H * 0.075)
    box = (hx - side // 2, cy - int(side * 0.42), hx + side // 2, cy + int(side * 0.58))
    por = im.crop((box[0] + 0, box[1], box[2], box[3])).resize((256, 256), Image.LANCZOS)
    por.save(os.path.join(OUT, f"{sid}.webp"), quality=88)
    print(sid, (x0, y0, x1, y1), "head x", hx, "size", side)
