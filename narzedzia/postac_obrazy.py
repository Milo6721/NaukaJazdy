# część narzedzia/postac.py: poprawki tekstur
WYNIK = {}
rng = np.random.default_rng(7)
ar = lambda im: np.asarray(im).astype(float)
img = lambda a: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def szum(h, w, s):
    a = ndimage.gaussian_filter(rng.standard_normal((h, w)), s, mode='wrap')
    return a / a.std()


# ---------- skóra: ciemniejszy, żywszy ton, zarost i drobne pory ----------
a = ar(TX['skora'])
h, w = a.shape[:2]
a = a * [.93, .86, .82]
lum = a.mean(2)
det = lum - ndimage.gaussian_filter(lum, 14)
a += det[..., None] * .55
a *= (1 + .012 * szum(h, w, 1.1) + .016 * szum(h, w, 9))[..., None]
# zarost: szczęka, broda i nad ustami, według położenia punktów twarzy w 3D
P, T, I = CZ['skora']['P'], CZ['skora']['T'], CZ['skora']['I']
oko = CZ['oczy']['P'].mean(0)
usta = GL[NR['jaw']]
y = P[:, 1] - oko[1]
wag = np.clip((-.040 - y) / .03, 0, 1) * np.clip((y + .15) / .045, 0, 1) * np.clip((P[:, 0] - oko[0] + .085) / .03, 0, 1)
mapa = Image.new('F', (w, h), 0)
d = ImageDraw.Draw(mapa)
for t in I.reshape(-1, 3):
    if wag[t].max() > 0:
        d.polygon([(T[i, 0] * w, (1 - T[i, 1]) * h) for i in t], fill=float(wag[t].mean()))
z = ndimage.gaussian_filter(np.asarray(mapa).astype(float), 9)
czerw = (a[..., 0] - a[..., 1]) - ndimage.gaussian_filter(a[..., 0] - a[..., 1], 60)
z *= np.clip(1 - czerw / 14, 0, 1)
wl = np.clip(ndimage.gaussian_filter(rng.standard_normal((h, w)), (1.1, .55)) * 3.2 - .25, 0, 1)
a = a * (1 - (z * (.12 + .2 * wl))[..., None]) + np.array([92, 76, 68]) * (z * (.12 + .2 * wl))[..., None]
WYNIK['skora'] = (img(a), 88)
# wypukłości skóry z drobnych różnic jasności
wys = det * .55 + 1.1 * szum(h, w, 1.4) - 5 * z * wl
gx, gy = ndimage.sobel(wys, 1) / 8, ndimage.sobel(wys, 0) / 8
sila = .10
n = np.dstack([-gx * sila, gy * sila, np.ones_like(gx)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
WYNIK['skoraN'] = (img(n * 127.5 + 127.5).resize((w * 3 // 4, h * 3 // 4), Image.LANCZOS), 80)

# ---------- ubranie ----------
a = ar(TX['ubr'])[..., :3]
ao = ar(TX['ubrAO'].resize(TX['ubr'].size)) / 255
h, w = a.shape[:2]
pelne = ndimage.binary_closing(a.max(2) > 14, iterations=9)
lb, n = ndimage.label(pelne)
rg = ndimage.mean(a[..., 0] - a[..., 1], lb, range(1, n + 1))
nb = ndimage.mean(a[..., 2] - a[..., 0], lb, range(1, n + 1))
ile = ndimage.sum(pelne, lb, range(1, n + 1))
kosz = np.isin(lb, [i + 1 for i in range(n) if rg[i] > 12 and ile[i] > 900])
dz = np.isin(lb, [i + 1 for i in range(n) if nb[i] > 25 and ile[i] > 900])
kur = pelne & ~kosz & ~dz
kosz = ndimage.binary_dilation(kosz, iterations=8)
print('  koszula %.3f, dżinsy %.3f, kurtka %.3f' % (kosz.mean(), dz.mean(), kur.mean()))
yy, xx = np.mgrid[0:h, 0:w]
splot = 1 + .05 * np.sin(xx * 1.55) * np.sin(yy * 1.55) + .035 * szum(h, w, 1) + .03 * szum(h, w, 30)
bi = np.array([206, 203, 197]) * splot[..., None]
a = np.where(kosz[..., None], bi, a)
# dżinsy: ciemniejszy granat, mniej przetarć
sr = a[dz].mean(0) if dz.any() else np.zeros(3)
j = (a - sr) * [.72, .74, .78] + sr * [.62, .66, .74]
a = np.where(dz[..., None], j, a)
# kurtka: ciepła oliwka z widocznym splotem
k = a * [1.02, .98, .84] * (1 + .05 * szum(h, w, .8) + .03 * szum(h, w, 40))[..., None]
a = np.where(kur[..., None], k, a)
a *= (.35 + .65 * ao)[..., None]
# tło w kolorze sąsiada, żeby na szwach nie było czarnych kresek
dist, (iy, ix) = ndimage.distance_transform_edt(~(pelne | kosz), return_indices=True)
a = a[iy, ix]
WYNIK['ubr'] = (img(a), 80)
WYNIK['ubrN'] = (TX['ubrN'].resize((1024, 1024), Image.LANCZOS), 86)

# ---------- buty: jednolity biały bok, bez znaków i zielonych wstawek ----------
a = ar(TX['buty'])
h, w = a.shape[:2]
sz = a.mean(2, keepdims=True)
ziel = np.clip((a[..., 1:2] - np.maximum(a[..., 0:1], a[..., 2:3]) - 4) / 20, 0, 1)
a = a * (1 - ziel) + sz * ziel * .95
for x0, y0, x1, y1 in ((125, 330, 262, 480), (365, 322, 522, 480)):
    q = 1024 / 648
    b = tuple(int(v * q) for v in (y0, y1, x0, x1))
    c = a[b[0]:b[1], b[2]:b[3]]
    g = np.dstack([ndimage.grey_closing(c[..., i], size=(41, 41)) for i in range(3)])
    g = np.dstack([ndimage.gaussian_filter(g[..., i], 4) for i in range(3)]) * (1 + .03 * szum(*c.shape[:2], 1.2))[..., None]
    m = np.zeros(c.shape[:2])
    m[14:-14, 14:-14] = 1
    # tylko tam, gdzie wokół jest biały materiał
    m = ndimage.gaussian_filter(m, 7) * np.clip((g.mean(2) - 95) / 40, 0, 1)
    a[b[0]:b[1], b[2]:b[3]] = c * (1 - m[..., None]) + g * m[..., None]
a[40:240, 250:380] = a[40:240, 250:380].mean((0, 1)) * (1 + .05 * szum(200, 130, 2))[..., None]
WYNIK['buty'] = (img(a), 82)

# ---------- włosy, brwi, rzęsy, oczy ----------
def kolor(im, c, kontr=1.15):
    b = ar(im)
    l = b[..., :3].mean(2)
    s = l[b[..., 3] > 128].mean()
    l = np.clip((l / s - 1) * kontr + 1, .08, 2.6)
    b[..., :3] = l[..., None] * c
    return b


b = kolor(TX['wlosy'], [58, 41, 29])
al = b[..., 3]
m = al > 90
_, (iy, ix) = ndimage.distance_transform_edt(~m, return_indices=True)
b[..., :3] = b[iy, ix, :3]
WYNIK['wlosy'] = (img(b).resize((1024, 1024), Image.LANCZOS), 84)
b = ar(TX['brwi'])
b[..., :3] = [44, 32, 25]
WYNIK['brwi'] = (img(b).resize((256, 256), Image.LANCZOS), 85)
b = ar(TX['rzesy'])
b[..., :3] = [28, 21, 18]
WYNIK['rzesy'] = (img(b).resize((256, 256), Image.LANCZOS), 85)
WYNIK['oczy'] = (TX['oczy'].resize((512, 512), Image.LANCZOS), 88)
