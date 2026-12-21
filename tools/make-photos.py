#!/usr/bin/env python3
"""Erzeugt die Website-Fotos (assets/photos/*.webp) aus Originalen: Zuschnitt, dezente Markenfärbung (Duoton Tinte→Papier,
gemischt mit dem entsättigten Original), Größen 480/800/1200 px. Originale liegen NICHT im Repo (siehe docs/IMAGES.md).
Aufruf: python3 tools/make-photos.py <ordner-mit-originalen>"""
import sys, os
from PIL import Image, ImageOps, ImageEnhance
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'photos')
INK = (11, 47, 49); PAPER = (246, 242, 234)
# name: (datei, ratio b/h, Fokus x,y (0..1), Mischung Duoton)
JOBS = {
  'krankengymnastik': ('5e8fbf2d57fe41118ebe959cf4857f7c.png', 4/3, (.5, .52), .55),
  'taping':           ('5c0f22c00fdb41ea9d978731b86a5288.jpg', 4/5, (.62, .55), .55),
  'seniorengymnastik':('bb71633f1c4e4e5abbd5da6daed3c106.jpg', 4/3, (.72, .5), .55),
  'uebungsbaender':   ('4da96ef253da4121a9f3ff778aba34d1.jpg', 3/2, (.5, .5), .55),
  'team':             ('0c7561_ec58a3add3a647008649c4a0b389e8f9~mv2_d_1920_1281_s_2.jpg', 3/2, (.5, .5), .6),
}
def crop(im, ratio, fx, fy):
    w, h = im.size
    if w / h > ratio: nw, nh = int(h * ratio), h
    else: nw, nh = w, int(w / ratio)
    x = min(max(int(fx * w - nw / 2), 0), w - nw); y = min(max(int(fy * h - nh / 2), 0), h - nh)
    return im.crop((x, y, x + nw, y + nh))
def treat(im, mix):
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1)
    duo = ImageOps.colorize(g, INK, PAPER, mid=(120, 150, 145))
    soft = ImageEnhance.Color(im).enhance(.55)
    return Image.blend(soft, duo, mix)
for name, (f, ratio, (fx, fy), mix) in JOBS.items():
    im = Image.open(os.path.join(SRC, f)).convert('RGB')
    im.thumbnail((2400, 2400), Image.LANCZOS)
    im = treat(crop(im, ratio, fx, fy), mix)
    for w in (480, 800, 1200):
        if w > im.width: continue
        r = im.resize((w, round(w / ratio)), Image.LANCZOS)
        r.save(os.path.join(OUT, f'{name}-{w}.webp'), 'WEBP', quality=76, method=6)
    print(name, im.size)
