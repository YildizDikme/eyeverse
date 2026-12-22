"""Derives the eye's surface maps from reference/eye.webp.

The runtime owns geometry, light and motion. This script only prepares three
maps for it. Reflections are taken out of the iris, because the 3D cornea draws
its own, and the parts of the iris hidden behind the eyelids are filled in.

  python3 scripts/bake-textures.py
"""
import json, math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

root = Path(__file__).resolve().parent.parent
A = json.loads((root / "src/eye/anatomy.json").read_text())
I = A["image"]
W, H, CX, CY, PX = I["width"], I["height"], I["irisX"], I["irisY"], I["irisPx"]
out = root / "public/textures"
out.mkdir(parents=True, exist_ok=True)
src = np.asarray(Image.open(root / "reference/eye.webp").convert("RGB")).astype(np.float32) / 255
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def save(name, rgb, q=90):
    Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)).save(out / name, quality=q, method=6)
    print(name, rgb.shape, (out / name).stat().st_size // 1024, "KB")
def sample(img, x, y, mode="nearest"):
    return np.stack([nd.map_coordinates(img[..., c], [y, x], order=1, mode=mode) for c in range(img.shape[2])], -1)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
top = np.interp(np.arange(W), *zip(*A["upper"]))[None, :]
bottom = np.interp(np.arange(W), *zip(*A["lower"]))[None, :]
inside = (yy > top) & (yy < bottom)          # visible eyeball
depth = nd.distance_transform_edt(inside)    # px from the lid margin

# ---------------------------------------------------------------- iris
def patch(img, box, feather=9):
    """Replaces a reflection with the mirrored side of the iris."""
    x0, y0, x1, y1 = box
    m = np.zeros((H, W), np.float32); m[y0:y1, x0:x1] = 1
    m = np.clip(nd.gaussian_filter(m, feather) * 1.6 - 0.3, 0, 1)[..., None]
    return img * (1 - m) + sample(src, 2 * 980.0 - xx, yy) * m
clean = patch(src, (1192, 232, 1352, 378))
clean = patch(clean, (538, 236, 622, 316))
T, Rn = 4096, 1100
rmax = 1.06
th = np.linspace(0, 2 * np.pi, T, endpoint=False)[None, :]
rr = (np.linspace(0, rmax, Rn)[:, None]) * PX
px, py = CX + rr * np.cos(th), CY - rr * np.sin(th)
polar = sample(clean, px, py)
# The shadow of the lids is not part of the iris, so what lies in it is not used.
known = (nd.map_coordinates(depth, [py, px], order=1) > 34) & (py > 150) & (py < 790)
# Fold the fully visible left and right flanks into the sectors behind the lids.
# The fold does not depend on the radius, so fibres stay radial.
deg = np.degrees(th[0])
def fold(d, lo, hi):
    span = hi - lo
    q = (d - lo) % (2 * span)
    return lo + np.where(q > span, 2 * span - q, q)
right = fold((deg + 180) % 360 - 180, -26, 34)
left = fold(deg, 146, 206)
pick = lambda d: polar[:, (np.round((d % 360) / 360 * T).astype(int)) % T]
w = (smooth(-0.2, 0.2, np.cos(np.radians(deg))))[None, :, None]
fill = pick(right) * w + pick(left) * (1 - w)
# A crystal that starts under a lid would have no root. Out there only the
# star field between the crystals continues.
stars = pick(fold((deg + 180) % 360 - 180, -9, 17)) * w + pick(fold(deg, 164, 190)) * (1 - w)
far = smooth(0.52, 0.68, rr / PX)[..., None]
fill = fill * (1 - far) + stars * far
near = np.clip(nd.distance_transform_edt(np.concatenate([known] * 2, 1))[:, T // 2:T // 2 + T] / 120, 0, 1)
near = np.roll(near, T // 2, 1)[..., None]
near = near * near * (3 - 2 * near)
polar = np.where(known[..., None], fill * (1 - near) + polar * near, fill)
size = 2048
v, u = np.mgrid[0:size, 0:size].astype(np.float32)
dx, dy = (u + 0.5) / size * 2 - 1, 1 - (v + 0.5) / size * 2
rad = np.hypot(dx, dy) * 1.05
ang = (np.arctan2(dy, dx) % (2 * np.pi)) / (2 * np.pi) * T
iris = np.stack([nd.map_coordinates(np.concatenate([polar[..., c], polar[:, :1, c]], 1), [rad / rmax * (Rn - 1), ang], order=1, mode="nearest") for c in range(3)], -1)
soft = np.stack([nd.gaussian_filter(iris[..., c], 1.8) for c in range(3)], -1)
iris = np.clip(iris + (iris - soft) * 0.9, 0, 1)
save("iris.webp", iris, 88)
# Data: R gold filament, G relief, B crystal. The shader animates each one.
r, g, b = iris[..., 0], iris[..., 1], iris[..., 2]
lum = 0.3 * r + 0.55 * g + 0.15 * b
gold = np.clip((r - b) * 1.5 - 0.08, 0, 1) * smooth(0.12, 0.6, lum)
sat = (iris.max(-1) - iris.min(-1)) / (iris.max(-1) + 0.05)
crystal = smooth(0.2, 0.75, nd.gaussian_filter(lum * (1 - sat * 0.7), 3))
relief = nd.gaussian_filter(lum, 2) * 0.65 + nd.gaussian_filter(lum, 9) * 0.5 + nd.gaussian_filter(gold, 1.5) * 0.25
relief = np.clip((relief - relief.min()) / (np.percentile(relief, 99.7) - relief.min()), 0, 1)
data = np.stack([gold, relief, crystal], -1)
save("iris-data.webp", np.asarray(Image.fromarray((data * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS)) / 255.0, 90)

# -------------------------------------------------------------- sclera
# Azimuthal map around the gaze axis. Radius 1 is 90 degrees from the pupil.
S = 2048
v, u = np.mgrid[0:S, 0:S].astype(np.float32)
dx, dy = (u + 0.5) / S * 2 - 1, 1 - (v + 0.5) / S * 2
phi, az = np.hypot(dx, dy) * math.pi / 2, np.arctan2(dy, dx)
R = A["eyeRadius"]
P = np.stack([np.sin(phi) * np.cos(az), np.sin(phi) * np.sin(az), np.cos(phi)], -1) * R
half = (H / 2) / PX
D = half / math.tan(math.radians(A["restFov"] / 2))
cam = np.array([(W / 2 - CX) / PX, (CY - H / 2) / PX, A["irisZ"] + D])
t = D / np.maximum(cam[2] - P[..., 2], 1e-3)
ix = CX + (cam[0] + (P[..., 0] - cam[0]) * t) * PX
iy = CY - (cam[1] + (P[..., 1] - cam[1]) * t) * PX
# Even out the light that is painted into the photograph.
scl_mask = inside & (np.hypot(xx - CX, yy - CY) > 500)
def masked_blur(img, m, s):
    d = nd.gaussian_filter(m.astype(np.float32), s) + 1e-4
    return np.stack([nd.gaussian_filter(img[..., c] * m, s) / d for c in range(3)], -1)
low = masked_blur(src, scl_mask, 26)
flat = src / np.maximum(low, 0.13) * np.array([0.80, 0.735, 0.70])
rng = random.Random(7); npr = np.random.default_rng(7)
noise = lambda s, seed: (lambda n: (n - n.min()) / (n.max() - n.min()))(nd.gaussian_filter(np.random.default_rng(seed).standard_normal((S // 4, S // 4)), s))
up = lambda n: np.asarray(Image.fromarray(n.astype(np.float32)).resize((S, S), Image.BICUBIC))
tone = np.array([0.835, 0.775, 0.735])
base = np.ones((S, S, 3), np.float32) * tone
base *= (0.93 + 0.12 * up(noise(24, 1)) + 0.05 * up(noise(5, 2)))[..., None]
veins = Image.new("L", (S * 2, S * 2)); thin = Image.new("L", (S * 2, S * 2))
dv, dt = ImageDraw.Draw(veins), ImageDraw.Draw(thin)
def grow(d, x, y, a, w, n, drift):
    for _ in range(n):
        a += rng.gauss(0, 0.2)
        inward = math.atan2(S - y, S - x)
        a += math.sin(inward - a) * drift
        L = rng.uniform(9, 20)
        x2, y2 = x + math.cos(a) * L, y + math.sin(a) * L
        if math.hypot(x2 - S, y2 - S) < S * 0.345: return
        d.line([(x, y), (x2, y2)], fill=int(min(255, 120 + 26 * w)), width=max(1, round(w)))
        x, y = x2, y2; w = max(0.9, w * 0.985)
        if rng.random() < 0.075: grow(d if w > 2 else dt, x, y, a + rng.choice([-1, 1]) * rng.uniform(0.4, 1.1), w * 0.62, int(n * 0.55), drift * 0.6)
for i in range(46):
    a = rng.uniform(0, 2 * math.pi); q = S * rng.uniform(0.62, 0.98)
    grow(dv, S + math.cos(a) * q, S + math.sin(a) * q, a + math.pi + rng.gauss(0, 0.6), rng.uniform(2.4, 6), 46, 0.05)
for i in range(620):
    a = rng.uniform(0, 2 * math.pi); q = S * rng.uniform(0.35, 0.8)
    grow(dt, S + math.cos(a) * q, S + math.sin(a) * q, rng.uniform(0, 6.3), rng.uniform(0.9, 1.9), 15, 0.02)
def ink(img, blur): return np.asarray(img.filter(ImageFilter.GaussianBlur(blur)).resize((S, S), Image.LANCZOS)).astype(np.float32)[..., None] / 255
base = base * (1 - ink(veins, 9) * 0.5) + np.array([0.78, 0.36, 0.25]) * ink(veins, 9) * 0.5
base = base * (1 - ink(thin, 1.2) * 0.62) + np.array([0.70, 0.27, 0.22]) * ink(thin, 1.2) * 0.62
base = base * (1 - ink(veins, 1.4) * 0.9) + np.array([0.72, 0.20, 0.07]) * ink(veins, 1.4) * 0.9
trust = smooth(16, 60, nd.map_coordinates(depth, [iy, ix], order=1, cval=0)) * smooth(505, 540, np.hypot(ix - CX, iy - CY))
for bx, by, bw, bh in [(448, 372, 52, 74), (1465, 340, 1, 1)]:
    trust *= 1 - np.exp(-(((ix - bx) / bw) ** 2 + ((iy - by) / bh) ** 2) * 1.2)
trust *= smooth(W - 4, W - 90, ix)
trust = np.where((ix > 2) & (ix < W - 3) & (phi < 1.35), trust, 0)[..., None]
save("sclera.webp", base * (1 - trust) + sample(flat, ix, iy) * trust, 88)

# ---------------------------------------------------------------- skin
# The lid geometry unprojects this map from the rest camera. Colour is carried
# past the margin so the inner rim of each lid has something to show.
idx = nd.distance_transform_edt(inside, return_distances=False, return_indices=True)
bleed = src[idx[0], idx[1]]
bleed = np.stack([nd.gaussian_filter(bleed[..., c], 5) for c in range(3)], -1)
m = smooth(0, 5, depth)[..., None]
skin = src * (1 - m) + bleed * m
big = np.asarray(Image.fromarray((skin * 255).astype(np.uint8)).resize((2508, 1412), Image.LANCZOS)).astype(np.float32) / 255
big = big + (big - np.stack([nd.gaussian_filter(big[..., c], 1.6) for c in range(3)], -1)) * 0.55
save("skin.webp", big, 84)
