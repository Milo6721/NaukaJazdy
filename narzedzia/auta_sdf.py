#!/usr/bin/env python3
"""Kolejne auta tą samą metodą co srebrny SUV (auto_suv.py): gładka bryła z pola odległości,
wycięte szyby, lampy i wloty. Każde auto to jeden słownik z obrysami i szczegółami.
Użycie: auta_sdf.py nazwa [siatka] [trójkąty]; wynik: js/auta/<nazwa>.js (pół auta, druga połowa to odbicie)."""
import sys, json, base64, numpy as np, shapely, shapely.affinity
from scipy.ndimage import gaussian_filter
from scipy.interpolate import PchipInterpolator
from shapely.geometry import Polygon, LineString, Point
import auto_suv as A
from auto_suv import krzywa, sd, Pole, ss, gs, smax, smin, rzut, wstega, bok, rura, elipsoida, wytlocz

K = lambda p, n=10, zam=True: krzywa(p, n, zam)
WY0 = ([.1, .24, .32, .45, .58, .72, .86, .95, 1.04, 1.12, 1.3], [-.12, -.085, -.045, -.022, -.008, 0, -.004, -.016, -.042, -.08, -.2])


class Auto:
    """wartości domyślne; słownik auta je nadpisuje"""
    osP, osT, R, L, W = 1.5, -1.36, .37, 2.37, .915
    zP, zT = (.11, 1.4, 1.3), (.10, 1.4, 1.2)          # zwężenie przodu i tyłu: ile, od jakiego x, wykładnik
    bP, bT = (.048, .46, .70, .34), (.056, .52, .76, .36)      # błotniki: ile, zasięg x, środek y, zasięg y
    pP, pT = (.27, 2.6, .035), (.20, 2.8, .02)          # zaokrąglenie przodu i tyłu widziane z góry
    rP, rT = (.4, 1.7), (-.7, -1.9)
    wy, kr, dr, zk = WY0, .11, .014, .045
    gw = ([-2.6, -2.1, -1.5, -.8, 0, .7, 1.3], [.70, .735, .80, .842, .852, .845, .80]); poch = .50; pasG = 1.12
    prz = staticmethod(lambda x, y: 0.0)               # przetłoczenia boków
    maska = staticmethod(lambda x, z: 0.0)
    wneki, obszary, luk, warga, wciecie = [], [], .047, .013, .60
    dol, prog = .30, .02
    szP, szT = None, None; tylX = 1.85

    def __init__(s, **k):
        for a, b in k.items(): setattr(s, a, b)
        s.pD, s.pG = Pole(s.DOL, .016), Pole(s.GORA, .009); gy = max(1.3, s.wy[0][-1]); yy = np.arange(-.1, gy + .201, .002); w = PchipInterpolator(*s.wy)(np.clip(yy, .1, gy)); s._yy, s._ww = yy, gaussian_filter(w, 26); s.gwI = PchipInterpolator(*s.gw)

    def szer(s, x, y):
        w = s.W - s.zP[0] * ss(s.zP[1], s.L + .06, x) ** s.zP[2] - s.zT[0] * ss(-s.zT[1], -s.L - .06, x) ** s.zT[2] + np.interp(y, s._yy, s._ww)
        w = w + s.bP[0] * gs(x, s.osP, s.bP[1]) * gs(y, s.bP[2], s.bP[3]) + s.bT[0] * gs(x, s.osT, s.bT[1]) * gs(y, s.bT[2], s.bT[3])
        d = ss(s.osP - .38, s.osP - .74, x) * ss(s.osT + .34, s.osT + .70, x); return w - s.dr * gs(y, .50, .10) * d + .010 * gs(y, .335, .05) * d + s.prz(x, y)

    def kola(s, x, y): return np.minimum(np.hypot(x - s.osP, y - s.R), np.hypot(x - s.osT, y - s.R))

    def __call__(s, x, y, z, wciecia=True):
        z = np.abs(z); q = z / .9; p, t = ss(*s.rP, x), ss(*s.rT, x); xd = x + p * (s.pP[0] * q ** s.pP[1] + s.pP[2] * q ** 2) - t * (s.pT[0] * q ** s.pT[1] + s.pT[2] * q ** 2)
        a = s.pD(xd, y + .045 * q ** 2 * (1 - .55 * p) - s.maska(x, z)); b = (z - s.szer(x, y)) * .96; d = smax(a, b, s.kr); rl = s.kola(x, y); R = s.R
        d = d - s.warga * ss(R + .127, R + .093, rl) * ss(R + .015, R + .045, rl) * ss(.6, .8, z)
        xg = x + ss(-.1, .8, x) * .20 * z ** 2 - ss(-1.2, -2, x) * .13 * z ** 2; g = smax(s.pG(xg, y + .055 * (z / .7) ** 2), (z - s.gwI(np.clip(x, s.gw[0][0], s.gw[0][-1])) + s.poch * (y - s.pasG) + .10 * np.clip(y - s.pasG - .18, 0, 1) ** 2) * .89, .13); d = smin(d, g, s.zk)
        if not wciecia: return d
        d = smax(d, -np.maximum(rl - R - s.luk, s.wciecie - z), .007)
        for P, x0, gl in s.wneki: d = smax(d, -np.maximum(P(z, y), (x0 - xd if gl > 0 else xd + x0)), .006)
        return d

    # ---------- obszary kolorów ----------
    def kat(s, zn, kat, c):
        """rzut z ukosa: u rośnie od środka auta w bok, v w górę"""
        a = np.radians(kat); N = np.array([zn * np.cos(a), 0, np.sin(a)]); U = np.array([-zn * np.sin(a), 0, np.cos(a)]); C = np.array(c, float); return C, U, N

    def lampa(s, zn, kt, c, P, kol, gl=.75):
        C, U, N = s.kat(zn, kt, c); P = np.asarray(P)
        return (lambda p: np.maximum(sd(P, (p - C) @ U, p[:, 1] - C[1]), -(p - C) @ N - gl + .5), kol)

    def naLampie(s, zn, kt, c):
        C, U, N = s.kat(zn, kt, c)
        def f(u, v, g): u, v, g = map(np.asarray, (u, v, g)); p = C + u[:, None] * U + np.column_stack([0 * v, v, 0 * v]) + N * .6; p = rzut(p, -N); return p + A.grad(p) * (g[:, None] + .0012)
        return f

    def pola(s):
        o = [(lambda p: np.maximum(s.kola(p[:, 0], p[:, 1]) - s.R - .16, .62 - p[:, 2]), 10), (lambda p: np.maximum(sd(s.OKNO, p[:, 0], p[:, 1]), .42 - p[:, 2]), 1), (lambda p: np.maximum(sd(s.szP, p[:, 2], p[:, 1]), .10 - p[:, 0]), 1)]
        if s.szT is not None: o += [(lambda p: np.maximum(sd(s.szT, p[:, 2], p[:, 1]) - .016, p[:, 0] + s.szTx), 2), (lambda p: np.maximum(sd(s.szT, p[:, 2], p[:, 1]), p[:, 0] + s.szTx), 1)]
        o += [f if isinstance(f, tuple) else f(s) for f in s.obszary]
        o += [(lambda p: p[:, 1] - s.dol - s.prog * ss(1.5, 2.2, p[:, 0]), 7)]
        w = lambda zn, y0, y1: (lambda p: np.maximum(np.maximum(s(*p.T, False) + .003, s.L - .57 - p[:, 0] * zn), np.maximum(y0 - p[:, 1], p[:, 1] - y1)))
        o += [(w(1, .15, 1.0), 8), (w(-1, .1, .62), 7), (lambda p: np.maximum(np.maximum(s(*p.T, False) + .004, np.minimum(np.abs(p[:, 0] - s.osP), np.abs(p[:, 0] - s.osT)) - s.R - .12), .3 - p[:, 2]), 7)]
        return o


def zPrzodu(P, zn=1, x0=2.9, pel=False):
    P = np.asarray(P, float); return rzut(np.column_stack([np.full(len(P), zn * x0), P[:, 1], P[:, 0]]), [-zn, 0, 0], pel)
def zGory(P): P = np.asarray(P, float); return rzut(np.column_stack([P[:, 0], np.full(len(P), 1.8), P[:, 1]]), [0, -1, 0])
def krazek(Z, c, n, r, kol, gr=.004, m=28, r0=0):
    """płaski krążek albo pierścień leżący na karoserii"""
    c, n = np.asarray(c, float), np.asarray(n, float) / np.linalg.norm(n); u = np.cross([0, 1, 0], n); u = u / np.linalg.norm(u); w = np.cross(n, u); f = lambda a, b, g: c + np.outer(a, u) + np.outer(b, w) + np.outer(g, n); q = Point(0, 0).buffer(r, m // 4); q = q.difference(Point(0, 0).buffer(r0, m // 4)) if r0 else q; wytlocz(Z, q, f, kol, gr)
def tekst(t, wys, **k):
    """litery z czcionki jako płaskie wielokąty; szerokość liczona od zera"""
    from matplotlib.textpath import TextPath; from matplotlib.font_manager import FontProperties
    P = [q for q in TextPath((0, 0), t, size=1, prop=FontProperties(family='DejaVu Sans', **k)).to_polygons() if len(q) > 3]; g = None
    for q in P: q = Polygon(q).buffer(0); g = q if g is None else g.symmetric_difference(q)
    x0, y0, x1, y1 = g.bounds; s = wys / (y1 - y0); return shapely.affinity.scale(shapely.affinity.translate(g, -x0, -y0), s, s, origin=(0, 0)), (x1 - x0) * s


def wspolne(Z, c):
    """to, co ma każde auto: szczeliny, listwy przy szybach, nadkola, klamki, lusterka, wydech"""
    for P, w in getattr(c, 'szczeliny', []): wstega(Z, bok(krzywa(P, 10)), w, .0022, 2)
    for P, w in getattr(c, 'gorne', []): wstega(Z, zGory(krzywa(P, 12)), w, .0022, 2)
    for P, w in getattr(c, 'tylne', []): wstega(Z, zPrzodu(krzywa(P, 10), -1, 2.75), w, .0022, 2)
    r = krzywa([tuple(p) for p in Polygon(c.OKNO).buffer(.004).exterior.coords[:-1:3]], 2, True); b = bok(r); wstega(Z, b, .014, .005, c.ramka, True)
    for a, d, w in c.slupki: t = np.linspace(0, 1, 14)[:, None]; wstega(Z, bok(np.array(a) * (1 - t) + np.array(d) * t), w, .003, 2)
    for ox in (c.osP, c.osT):
        a = np.linspace(np.radians(-22), np.radians(202), 90); r = c.R + .068; q = np.column_stack([ox + np.cos(a) * r, c.R + np.sin(a) * r, np.full(90, 1.3)]); q = q[q[:, 1] > c.dol - .035]; wstega(Z, rzut(q, [0, 0, -1], True), .050, .006, c.nadkola, pel=True)
    for x, y in c.klamki: p = bok([(x, y)])[0]; elipsoida(Z, p + [0, 0, .012], (.108, .018, .017), c.klamkaK, n=18, m=8, ex=2.6); elipsoida(Z, p + [.02, -.012, -.001], (.055, .020, .006), 2, n=14, m=6)
    def lus(p): p = p.copy(); f = np.clip((p[:, 2] + .13) / .26, 0, 1); p[:, 1] *= 1 - .22 * f; g = -.052 - .10 * f * f - .055 * f; p[:, 0] -= .055 * f + .10 * f * f; p[:, 0] = np.where(p[:, 0] < g, g, p[:, 0]); return p
    gor = lambda p: lus(np.column_stack([p[:, 0], np.maximum(p[:, 1], -.012), p[:, 2]])); x, y, z = c.lusterko; C = np.array([x, y, z]); elipsoida(Z, C, (.100, .078, .125), 0, gor, 26, 14, 2.35); elipsoida(Z, C, (.0955, .073, .121), 2, lus, 22, 12, 2.35); elipsoida(Z, C + [-.050, -.004, -.004], (.020, .062, .104), 9, lambda p: p - np.column_stack([.055 * np.clip((p[:, 2] + .13) / .26, 0, 1) + .10 * np.clip((p[:, 2] + .13) / .26, 0, 1) ** 2, 0 * p[:, 0], 0 * p[:, 0]]), 18, 8, 2.4)
    rura(Z, [[x, y - .095, z - .165], [x + .005, y - .085, z - .12], [x, y - .065, z - .07], [x - .015, y - .04, z - .025]], [.040, .034, .030, .030], 2, 10, (1.25, .62))
    for z, y, r in getattr(c, 'wydech', []): X = zPrzodu([(z, y + .06)], -1)[0, 0]; t = np.linspace(X - .012, X + .11, 4); rura(Z, np.column_stack([t, np.full(4, y), np.full(4, z)]), r, 9, 16, (1, .9), False); rura(Z, np.column_stack([[X - .006, X + .004], [y, y], [z, z]]), r * .87, 2, 14, (1, .9))


# ====================================================================== BMW X4
def bmw_dodatki(Z, c):
    # nerki: dwie duże ramki z pionowymi żebrami
    q = np.array(Polygon(NERKA).buffer(-.002).exterior.coords)[:-1]; wstega(Z, zPrzodu(q, 1, 2.9, True), .017, .012, 6, True, pel=True)
    for z in np.linspace(.062, .300, 8):
        m = LineString([(z, .4), (z, 1.1)]).intersection(Polygon(NERKA)); y = np.array(m.coords)[:, 1]; t = np.linspace(y.min() + .008, y.max() - .008, 7); X = zPrzodu(np.column_stack([np.full(7, z), t]), 1, 2.9, True); rura(Z, X - [.014, 0, 0], .0068, 9, 6, (1, 1.5))
    # wloty w zderzaku
    ramka(Z, BMW_DOL, 1, .012, .003, 2)
    q = np.array(Polygon(BMW_BOK).buffer(-.003).exterior.coords)[:-1]; wstega(Z, zPrzodu(q, 1, 2.9, True), .014, .003, 2, True, pel=True)
    for y in (.335, .385, .435): z = np.linspace(0, .50, 12); x = zPrzodu(np.column_stack([z, np.full(12, y)]), 1, 2.9, True)[:, 0] - .020; rura(Z, np.column_stack([x, np.full(12, y), z]), .008, 2, 6, (1.4, .8))
    z = np.linspace(0, .76, 18); x = zPrzodu(np.column_stack([z, np.full(18, .285)]))[:, 0]; rura(Z, np.column_stack([x - .012, np.full(18, .268), z]), .024, 9, 8, (1.0, .6))
    # reflektor: dwa pierścienie LED ścięte u dołu i jasna brew
    f = c.naLampie(*BMW_L);
    for u in (-.150, .015):
        k = Point(u, -.004).buffer(.046, 2).intersection(shapely.box(-1, -.040, 1, .034)); r = k.difference(k.buffer(-.012)); wytlocz(Z, shapely.segmentize(r, .02), f, 5, .005); wytlocz(Z, shapely.segmentize(k.buffer(-.014), .02), f, 9, .003); wytlocz(Z, Point(u, -.004).buffer(.018, 4), f, 5, .006)
    wytlocz(Z, shapely.segmentize(Polygon([(.09, .034), (.26, .046), (.255, .036), (.09, .020)]), .025), f, 5, .004)
    r = np.array(Polygon(BMW_REFL).exterior.coords[:-1:3]); wstega(Z, f(r[:, 0], r[:, 1], 0 * r[:, 0]), .010, .0014, 2, True)
    # tylne lampy: jaśniejszy klosz w środku
    f = c.naLampie(*BMW_T);
    for a, b, y, h, k in [(-.185, .10, .030, .013, 5), (-.10, .20, -.014, .010, 4)]: wytlocz(Z, shapely.segmentize(shapely.box(a, y - h, b, y + h).buffer(.004), .025), f, k, .004)
    # znaczek z przodu i z tyłu oraz napis X4
    for zn, y in ((1, .945), (-1, 1.035)):
        p = zPrzodu([(0, y)], zn)[0]; n = A.grad(p[None])[0]; n[2] = 0; krazek(Z, p, n, .043, 6, .004, r0=.036); krazek(Z, p, n, .037, 2, .003, r0=.024); krazek(Z, p, n, .0245, 9, .0035)
        for i in (0, 1): a = np.linspace(i * np.pi, i * np.pi + np.pi / 2, 9); q = Polygon([(0, 0)] + [(np.cos(b) * .023, np.sin(b) * .023) for b in a]); nn = n / np.linalg.norm(n); u = np.cross([0, 1, 0], nn); u /= np.linalg.norm(u); w = np.cross(nn, u); wytlocz(Z, q, lambda a, b, g: p + np.outer(a, u) + np.outer(b, w) + np.outer(g + .001, nn), 11, .0036)
    # chromowane kły w zderzaku i listwa na progu
    wstega(Z, bok(krzywa([(.86, .375), (.2, .365), (-.55, .37), (-.80, .385)], 8)), .020, .006, 9)
    z = np.linspace(0, .16, 6); x = zPrzodu(np.column_stack([z, np.full(6, 1.505)]), -1)[:, 0]


NERKA = K([(.030, .60), (.055, .575), (.17, .565), (.275, .585), (.325, .66), (.338, .76), (.325, .845), (.27, .872), (.15, .880), (.055, .872), (.030, .83), (.026, .72)], 8)
BMW_DOL = K([(-.3, .300, 1), (.40, .300), (.52, .315), (.56, .37), (.52, .455), (.40, .468), (-.3, .468, 1)], 6)
BMW_BOK = K([(.655, .335, 1), (.76, .345), (.835, .40), (.850, .52), (.835, .60, 1), (.77, .565), (.70, .47)], 8)
BMW_DYF = K([(-.3, .40, 1), (.42, .40), (.50, .33), (.50, .20, 1), (-.3, .20, 1)], 6)
BMW_L = (1, 50, (2.17, .800, .655)); BMW_REFL = K([(-.255, -.020), (-.235, -.046, 1), (-.10, -.056), (.05, -.048), (.18, -.016), (.285, .030), (.300, .050), (.22, .056), (.05, .053), (-.12, .046), (-.235, .030)], 10)
BMW_T = (-1, 48, (-2.13, .985, .70)); BMW_TYL = K([(-.29, .036), (-.27, .060), (-.10, .066), (.10, .058), (.27, .030), (.30, .002), (.24, -.034), (.06, -.060), (-.02, -.075), (-.075, -.066), (-.10, -.020), (-.20, -.008), (-.28, .008)], 10)
AUTA = {}
AUTA['bmwx4'] = lambda: Auto(
    osP=1.495, osT=-1.369, R=.372, L=2.376, W=.898, dol=.335, prog=.02, warga=.012, nadkola=7, ramka=2, klamkaK=0,
    DOL=K([(2.20, .255), (2.325, .32), (2.362, .45), (2.366, .62), (2.352, .77), (2.318, .875), (2.235, .945), (2.05, 1.000), (1.75, 1.050), (1.4, 1.090), (1.05, 1.112), (.6, 1.110), (0, 1.120), (-.9, 1.155), (-1.6, 1.180), (-2.0, 1.172), (-2.19, 1.148), (-2.262, 1.100), (-2.272, 1.00), (-2.280, .87), (-2.325, .745), (-2.362, .62), (-2.352, .46), (-2.29, .33), (-2.1, .275, 1), (2.1, .240, 1)]),
    GORA=K([(1.20, 1.02, 1), (1.05, 1.115), (.80, 1.268), (.50, 1.425), (.22, 1.535), (-.06, 1.597), (-.4, 1.621), (-.75, 1.605), (-1.10, 1.555), (-1.45, 1.474), (-1.75, 1.374), (-2.02, 1.262), (-2.20, 1.190, 1), (-2.195, 1.165, 1), (-2.10, .9, 1), (1.1, .9, 1)]),
    gw=([-2.6, -2.1, -1.6, -1.0, 0, .7, 1.3], [.60, .665, .745, .815, .838, .828, .78]), poch=.52, pasG=1.10,
    zP=(.10, 1.4, 1.3), zT=(.10, 1.5, 1.2), bP=(.046, .47, .72, .33), bT=(.066, .56, .78, .33),
    prz=lambda x, y: .010 * ss(.905, .935, y - .02 * ss(.6, -1.6, x)) * ss(1.0, .5, x) * ss(-2.1, -1.4, x) - .012 * gs(y, .66, .06) * ss(.95, .5, x) * ss(-1.0, -.6, x),
    maska=lambda x, z: ss(.95, 1.25, x) * (.016 * ss(.36, .44, z) * ss(.70, .60, z) + .012 * ss(.20, .10, z)) * ss(2.30, 1.95, x),
    OKNO=K([(.80, 1.128, 1), (.5, 1.124), (0, 1.132), (-.8, 1.160), (-1.32, 1.186), (-1.585, 1.232), (-1.655, 1.275), (-1.56, 1.332), (-1.32, 1.405), (-1.0, 1.473), (-.6, 1.520), (-.2, 1.526), (.10, 1.480), (.36, 1.376), (.60, 1.248)]),
    szP=K([(-.3, 1.125, 1), (.3, 1.125), (.60, 1.130), (.700, 1.160), (.690, 1.25), (.630, 1.38), (.565, 1.49), (.50, 1.525), (.3, 1.540), (-.3, 1.545, 1)], 8),
    szT=K([(-.3, 1.215, 1), (.42, 1.218), (.545, 1.235), (.575, 1.275), (.545, 1.38), (.50, 1.468), (.44, 1.487), (-.3, 1.492, 1)], 8), szTx=1.05,
    wneki=[(Pole(A.mniej(NERKA, .010), .004), 2.335, 1), (Pole(A.mniej(BMW_DOL, .009), .004), 2.285, 1), (Pole(A.mniej(BMW_BOK, .009), .004), 2.225, 1), (Pole(BMW_DYF, .004), 2.24, -1)],
    obszary=[lambda s: s.lampa(*BMW_L, BMW_REFL, 3), lambda s: s.lampa(*BMW_T, BMW_TYL, 4), (lambda p: np.maximum(np.abs(p[:, 1] - .372) - .055, np.maximum(np.abs(p[:, 0]) - 1.02, .7 - p[:, 2])), 7), (lambda p: np.maximum(np.maximum(p[:, 1] - .44 - .12 * ss(.5, .85, p[:, 2]), p[:, 0] + 1.92), 0 * p[:, 0] - 1), 7)],
    szczeliny=[([(.98, 1.098), (.975, .98), (.95, .80), (.92, .60), (.90, .43)], .0048), ([(-.165, 1.135), (-.17, .9), (-.165, .6), (-.155, .43)], .0048), ([(-1.12, 1.172), (-1.105, 1.05), (-1.02, .95), (-.95, .84), (-.915, .75)], .0048), ([(-.87, .60), (-.852, .50), (-.845, .43)], .0048), ([(.90, .43), (.4, .425), (-.845, .43)], .0045), ([(1.93, .66), (2.0, .70), (2.08, .74)], .0045), ([(-1.88, .66), (-2.0, .70), (-2.10, .73)], .0045)],
    gorne=[([(1.12, .800), (1.45, .800), (1.75, .775), (1.98, .715), (2.10, .60), (2.165, .45), (2.205, .30), (2.225, .14), (2.232, 0)], .0055)],
    tylne=[([(.66, 1.15), (.690, 1.06), (.690, 1.0)], .005), ([(.670, .90), (.665, .83), (.64, .775), (.58, .745), (.3, .735), (0, .733)], .005)],
    slupki=[((-.130, 1.140), (-.215, 1.512), .080), ((-1.085, 1.178), (-1.18, 1.43), .034), ((.47, 1.128), (.42, 1.34), .020)], klamki=[(.03, .985), (-1.0, 1.015)], lusterko=(.67, 1.155, 1.030), wydech=[(.560, .345, .046)], dod=bmw_dodatki, napisy=lambda C, c: napisz(C, 'X4', .40, .795, .056, 6, -1, weight='bold'))


# ---------- wspólne kawałki kolejnych aut ----------
def znak(Z, y, zn, r, kolo, litera=None, elipsa=1.0, tlo=2):
    """własny, prosty znaczek: pierścień z krótkim napisem albo kreskami"""
    p = zPrzodu([(0, y)], zn, 2.9, True)[0]; n = A.grad(p[None], .006, False)[0]; n[2] = 0; n /= np.linalg.norm(n); u = np.cross([0, 1, 0], n); u /= np.linalg.norm(u); w = np.cross(n, u); f = lambda a, b, g: p + np.outer(a, u) + np.outer(b, w) + np.outer(np.asarray(g) + .001, n)
    e = lambda q: shapely.affinity.scale(Point(0, 0).buffer(q, 7), elipsa, 1); wytlocz(Z, e(r).difference(e(r * .82)), f, kolo, .006); wytlocz(Z, e(r * .82), f, tlo, .003)
    return f
def napisz(C, t, z0, y0, wys, kol=6, zn=-1, **k):
    """litery na klapie; z tyłu czyta się je w stronę +z"""
    g, sz = tekst(t, wys, **k)
    def f(u, v, g): u, v, g = map(np.asarray, (u, v, g)); p = zPrzodu(np.column_stack([z0 + u * -zn, y0 + v]), zn); return p + A.grad(p) * (g[:, None] + .001)
    wytlocz(C, shapely.segmentize(g, .02), f, kol, .003)
def obwodka(Z, f, P, w=.010, kol=2, co=3): r = np.array(Polygon(P).exterior.coords[:-1:co]); wstega(Z, f(r[:, 0], r[:, 1], 0 * r[:, 0]), w, .0014, kol, True)
def ramka(Z, P, zn, w, gr, kol, wsun=.002): q = np.array(Polygon(P).buffer(-wsun).exterior.coords)[:-1]; wstega(Z, zPrzodu(q, zn, 2.9, True), w, gr, kol, True, pel=True)
def zebra(Z, P, ys, r, kol, wgl=.016, sc=(1.4, .8), n=12):
    """poziome listwy w atrapie"""
    for y in ys:
        m = LineString([(0, y), (1.2, y)]).intersection(Polygon(P)); m = max(getattr(m, 'geoms', [m]), key=lambda g: g.length); z = np.array(m.coords)[:, 0]; t = np.linspace(z.min() + (.006 if z.min() > .01 else 0), z.max() - .008, n); X = zPrzodu(np.column_stack([t, np.full(n, y)]), 1, 2.9, True); rura(Z, X - [wgl, 0, 0], r, kol, 6, sc)
def zeberka(Z, P, zs, r, kol, wgl=.014, sc=(1, 1.5)):
    """pionowe żebra w atrapie"""
    for z in zs:
        m = LineString([(z, .1), (z, 1.2)]).intersection(Polygon(P))
        if m.is_empty: continue
        y = np.array(m.coords)[:, 1]; t = np.linspace(y.min() + .006, y.max() - .006, 6); X = zPrzodu(np.column_stack([np.full(6, z), t]), 1, 2.9, True); rura(Z, X - [wgl, 0, 0], r, kol, 6, sc)
def dolnaListwa(Z, y, zz, r, kol, zn=1, sc=(1, .6)): z = np.linspace(0, zz, 16); x = zPrzodu(np.column_stack([z, np.full(16, y + .018)]), zn)[:, 0]; rura(Z, np.column_stack([x - .010 * zn, np.full(16, y), z]), r, kol, 8, sc)
wT = lambda P, x0: (lambda p: np.maximum(sd(P, p[:, 2], p[:, 1]), p[:, 0] + x0))      # obszar widziany z tyłu
wP = lambda P, x0: (lambda p: np.maximum(sd(P, p[:, 2], p[:, 1]), x0 - p[:, 0]))      # obszar widziany z przodu
skalaY = lambda q: ([v * q for v in WY0[0]], WY0[1])


# ====================================================================== Hyundai i20
I_KR = K([(-.3, .655, 1), (.36, .652), (.535, .628), (.60, .588, 1), (.565, .50), (.485, .385), (.43, .338), (.33, .322), (-.3, .318, 1)], 7)
I_BOK = K([(.655, .470, 1), (.735, .492), (.790, .470, 1), (.775, .375), (.735, .325, 1), (.655, .345)], 6)
I_DOL = K([(-.3, .288, 1), (.46, .290), (.52, .268, 1), (.48, .235), (-.3, .232, 1)], 5)
I_L = (1, 48, (1.80, .720, .620)); I_REFL = K([(-.215, -.062), (-.185, -.078, 1), (-.06, -.062), (.08, -.022), (.205, .040), (.262, .082), (.225, .088), (.10, .068), (-.04, .036), (-.16, -.006), (-.212, -.036)], 9)
I_T = (-1, 46, (-1.80, .865, .610)); I_TYL = K([(-.20, .030), (-.19, .062), (-.06, .078), (.10, .082), (.215, .060), (.250, .020), (.215, -.022), (.10, -.040), (.03, -.095), (-.045, -.100), (-.075, -.040), (-.18, -.018)], 9)
I_LIS = K([(-.3, .886, 1), (.55, .888), (.55, .862), (-.3, .860, 1)], 4)
def i20_dodatki(Z, c):
    ramka(Z, I_KR, 1, .014, .004, 2); ramka(Z, I_BOK, 1, .012, .003, 2)
    for y in np.linspace(.350, .630, 9): zebra(Z, I_KR, [y], .0052, 2, .016)
    zeberka(Z, I_KR, np.linspace(.03, .57, 13), .0042, 3, .014, (1, 1.2)); ramka(Z, I_DOL, 1, .012, .003, 9); dolnaListwa(Z, .232, .66, .016, 2)
    f = c.naLampie(*I_L); obwodka(Z, f, I_REFL)
    for u, v in ((-.120, -.036), (-.010, .000)): wytlocz(Z, Point(u, v).buffer(.026, 5), f, 9, .003); wytlocz(Z, Point(u, v).buffer(.017, 5), f, 5, .005)
    wytlocz(Z, shapely.segmentize(Polygon([(-.185, -.064), (-.06, -.050), (.08, -.010), (.20, .050), (.20, .040), (.08, -.021), (-.05, -.060), (-.18, -.075)]), .025), f, 5, .005)
    f = c.naLampie(*I_T); obwodka(Z, f, I_TYL, .008)
    wytlocz(Z, shapely.segmentize(shapely.box(-.05, .012, .17, .032).buffer(.004), .025), f, 5, .004)
    znak(Z, .760, 1, .040, 6, None, 1.5); znak(Z, .960, -1, .036, 6, None, 1.5)
    r = zPrzodu(K([(0, .505), (.265, .505), (.275, .45), (.265, .36), (0, .358)], 6, False), -1, 2.75); wstega(Z, r, .005, .002, 2)
def i20_napisy(C, c): napisz(C, 'i20', .40, .770, .046, 6, -1, weight='bold')
AUTA['i20'] = lambda: Auto(
    osP=1.190, osT=-1.390, R=.312, L=2.02, W=.832, dol=.268, prog=.0, warga=.012, luk=.040, nadkola=0, ramka=2, klamkaK=0, wciecie=.54, wy=skalaY(.90),
    DOL=K([(1.84, .215), (1.955, .27), (1.998, .385), (2.006, .52), (1.992, .635), (1.945, .730), (1.84, .800), (1.66, .862), (1.4, .920), (1.12, .968), (.85, .992), (.4, .990), (0, .995), (-.9, 1.030), (-1.45, 1.052), (-1.78, 1.045), (-1.925, 1.012), (-1.955, .92), (-1.950, .80), (-1.985, .690), (-2.015, .56), (-2.005, .40), (-1.945, .29), (-1.8, .235, 1), (1.7, .205, 1)]),
    GORA=K([(1.02, .92, 1), (.90, .998), (.66, 1.140), (.38, 1.285), (.12, 1.385), (-.14, 1.432), (-.5, 1.450), (-.95, 1.438), (-1.35, 1.398), (-1.62, 1.345), (-1.775, 1.302, 1), (-1.735, 1.272, 1), (-1.64, 1.262, 1), (-1.78, 1.13), (-1.895, 1.0, 1), (-1.85, .85, 1), (.95, .85, 1)]),
    gw=([-2.2, -1.75, -1.3, -.7, 0, .6, 1.1], [.60, .650, .715, .765, .780, .770, .72]), poch=.46, pasG=1.0,
    zP=(.105, 1.05, 1.3), zT=(.075, 1.25, 1.2), bP=(.040, .40, .60, .28), bT=(.050, .46, .64, .30), pP=(.25, 2.5, .03), pT=(.17, 2.8, .02), rP=(.3, 1.4), rT=(-.7, -1.7), kr=.10,
    prz=lambda x, y: .010 * ss(.800, .825, y - .028 * x) * ss(1.0, .6, x) - .014 * gs(y, .56 + .05 * x, .055) * ss(.75, .35, x) * ss(-.95, -.55, x) + .010 * ss(.02, -.01, y - .905 - .03 * x) * gs(x, -1.5, .5),
    maska=lambda x, z: ss(.75, 1.0, x) * .014 * ss(.40, .47, z) * ss(1.95, 1.6, x),
    OKNO=K([(.640, 1.006, 1), (.3, 1.006), (-.3, 1.018), (-.9, 1.044), (-1.22, 1.075), (-1.40, 1.125), (-1.475, 1.190, 1), (-1.38, 1.255), (-1.1, 1.310), (-.7, 1.352), (-.3, 1.360), (0, 1.330), (.25, 1.240), (.46, 1.125)]),
    szP=K([(-.3, 1.004, 1), (.3, 1.004), (.55, 1.008), (.640, 1.034), (.630, 1.11), (.580, 1.22), (.525, 1.318), (.47, 1.352), (.3, 1.366), (-.3, 1.370, 1)], 8),
    szT=K([(-.3, 1.065, 1), (.42, 1.068), (.520, 1.085), (.545, 1.120), (.520, 1.195), (.485, 1.243), (.43, 1.255), (-.3, 1.258, 1)], 8), szTx=1.50,
    wneki=[(Pole(A.mniej(I_KR, .007), .004), 1.950, 1), (Pole(A.mniej(I_BOK, .007), .004), 1.900, 1), (Pole(A.mniej(I_DOL, .006), .003), 1.955, 1)],
    obszary=[lambda s: s.lampa(*I_L, I_REFL, 3), (wT(I_LIS, 1.6), 4), lambda s: s.lampa(*I_T, I_TYL, 4), (wT(K([(-.3, .42, 1), (.50, .42), (.62, .37), (.66, .20, 1), (-.3, .20, 1)], 6), 1.7), 7)],
    szczeliny=[([(.80, .975), (.795, .87), (.775, .70), (.750, .52), (.735, .345)], .0045), ([(-.20, 1.022), (-.205, .82), (-.20, .55), (-.19, .345)], .0045), ([(-1.16, 1.068), (-1.145, .95), (-1.07, .85), (-1.01, .75), (-.975, .66)], .0045), ([(-.925, .50), (-.905, .42), (-.90, .345)], .0045), ([(.735, .345), (.2, .340), (-.90, .345)], .0042), ([(1.545, .585), (1.62, .625), (1.70, .655)], .0042), ([(-1.775, .585), (-1.86, .615), (-1.92, .635)], .0042)],
    gorne=[([(.96, .700), (1.25, .700), (1.52, .665), (1.70, .585), (1.795, .46), (1.845, .30), (1.865, .14), (1.870, 0)], .005)],
    tylne=[([(.600, 1.00), (.612, .95)], .0045), ([(.590, .755), (.585, .690), (.55, .645), (.3, .635), (0, .633)], .0045)],
    slupki=[((-.165, 1.024), (-.225, 1.350), .070), ((-1.02, 1.056), (-1.13, 1.300), .055), ((.36, 1.010), (.315, 1.200), .016)], klamki=[(-.05, .880), (-1.03, .910)], lusterko=(.525, 1.045, .940), wydech=[(.42, .262, .026)], dod=i20_dodatki, napisy=i20_napisy)


# ====================================================================== Skoda Octavia
O_KR = K([(.018, .735, 1), (.24, .742), (.415, .735), (.470, .700, 1), (.450, .60), (.395, .510), (.33, .490), (.018, .486, 1)], 7)
O_DOL = K([(-.3, .375, 1), (.50, .378), (.70, .405), (.775, .425, 1), (.74, .325), (.66, .275), (-.3, .262, 1)], 6)
O_L = (1, 47, (2.10, .690, .640)); O_REFL = K([(-.225, -.052), (-.205, -.072, 1), (-.08, -.076), (.06, -.058), (.17, -.014), (.275, .046), (.290, .066), (.20, .066), (.04, .058), (-.12, .046), (-.215, .030)], 9)
O_T = (-1, 45, (-2.12, .850, .640)); O_TYL = K([(-.235, .036), (-.215, .058), (-.05, .066), (.13, .060), (.265, .036), (.292, .010), (.24, -.020), (.10, -.042), (.01, -.085), (-.055, -.088), (-.085, -.036), (-.20, -.022), (-.235, .002)], 9)
def okt_dodatki(Z, c):
    ramka(Z, O_KR, 1, .022, .010, 6); zeberka(Z, O_KR, np.linspace(.050, .425, 11), .0078, 2, .008, (1, 1.8)); ramka(Z, O_DOL, 1, .010, .003, 2); zebra(Z, O_DOL, (.300, .330, .360), .0065, 2, .014, (1.4, .8), 14); dolnaListwa(Z, .262, .74, .014, 2)
    f = c.naLampie(*O_L); obwodka(Z, f, O_REFL)
    for u in (-.145, -.030): wytlocz(Z, shapely.segmentize(shapely.box(u - .038, -.040, u + .038, .012).buffer(.006), .03), f, 9, .003); wytlocz(Z, shapely.segmentize(shapely.box(u - .024, -.030, u + .024, .002).buffer(.004), .03), f, 5, .005)
    wytlocz(Z, shapely.segmentize(Polygon([(-.20, .036), (-.05, .050), (.20, .058), (.20, .048), (-.05, .038), (-.20, .025)]), .025), f, 5, .005)
    f = c.naLampie(*O_T); obwodka(Z, f, O_TYL, .008); wytlocz(Z, shapely.segmentize(Polygon([(-.05, -.066), (-.020, -.066), (.02, -.008), (.21, .016), (.21, .030), (-.015, .008)]), .025), f, 5, .004)
    znak(Z, .800, 1, .034, 6, None, 1.0); dolnaListwa(Z, .335, .60, .010, 6, -1)
    wstega(Z, bok(krzywa([(.36, 1.006), (0, 1.006), (-.6, 1.018), (-1.1, 1.040), (-1.42, 1.070)], 8)), .013, .006, 6)
def okt_napisy(C, c): g, w = tekst('ŠKODA', .044, weight='bold'); napisz(C, 'ŠKODA', -w / 2, .880, .052, 6, -1, weight='bold')
AUTA['octavia'] = lambda: Auto(
    osP=1.440, osT=-1.246, R=.325, L=2.345, W=.862, dol=.262, prog=.0, warga=.011, luk=.040, nadkola=0, ramka=2, klamkaK=0, wciecie=.56, wy=skalaY(.90),
    DOL=K([(2.17, .215), (2.285, .27), (2.325, .39), (2.332, .52), (2.318, .655), (2.275, .755), (2.17, .820), (1.95, .872), (1.65, .918), (1.35, .958), (1.05, .985), (.6, .992), (0, .998), (-.9, 1.022), (-1.6, 1.040), (-2.05, 1.035), (-2.225, 1.018), (-2.275, .985), (-2.262, .90), (-2.255, .79), (-2.300, .67), (-2.332, .55), (-2.318, .40), (-2.25, .29), (-2.1, .235, 1), (2.05, .205, 1)]),
    GORA=K([(1.18, .92, 1), (1.05, .990), (.78, 1.130), (.48, 1.280), (.20, 1.388), (-.08, 1.448), (-.45, 1.470), (-.85, 1.458), (-1.20, 1.410), (-1.55, 1.318), (-1.85, 1.200), (-2.10, 1.090), (-2.20, 1.040, 1), (-2.15, .85, 1), (1.05, .85, 1)]),
    gw=([-2.5, -2.05, -1.5, -.8, 0, .7, 1.2], [.60, .655, .735, .788, .800, .790, .74]), poch=.46, pasG=1.0,
    zP=(.095, 1.3, 1.3), zT=(.075, 1.4, 1.2), bP=(.034, .42, .62, .28), bT=(.036, .46, .64, .30), pP=(.24, 2.6, .03), pT=(.17, 3.0, .015), kr=.095,
    prz=lambda x, y: .011 * ss(.815, .840, y - .014 * x) - .010 * gs(y, .60, .06) * ss(.95, .55, x) * ss(-.80, -.45, x),
    maska=lambda x, z: ss(.95, 1.2, x) * (.013 * ss(.42, .48, z) + .008 * ss(.17, .12, z)) * ss(2.28, 1.95, x),
    OKNO=K([(.785, 1.004, 1), (.4, 1.003), (0, 1.008), (-.6, 1.020), (-1.1, 1.042), (-1.40, 1.075), (-1.535, 1.125), (-1.47, 1.190), (-1.25, 1.278), (-.95, 1.345), (-.55, 1.382), (-.15, 1.372), (.12, 1.320), (.36, 1.225), (.60, 1.105)]),
    szP=K([(-.3, 1.002, 1), (.3, 1.002), (.57, 1.006), (.665, 1.032), (.655, 1.11), (.600, 1.23), (.540, 1.335), (.48, 1.372), (.3, 1.386), (-.3, 1.390, 1)], 8),
    szT=K([(-.3, 1.070, 1), (.42, 1.072), (.540, 1.088), (.575, 1.125), (.555, 1.22), (.510, 1.315), (.45, 1.345), (-.3, 1.352, 1)], 8), szTx=1.05,
    wneki=[(Pole(A.mniej(O_KR, .009), .004), 2.290, 1), (Pole(A.mniej(O_DOL, .007), .004), 2.270, 1)],
    obszary=[lambda s: s.lampa(*O_L, O_REFL, 3), lambda s: s.lampa(*O_T, O_TYL, 4), (wT(K([(-.3, .36, 1), (.60, .36), (.68, .32), (.70, .18, 1), (-.3, .18, 1)], 6), 1.9), 7)],
    szczeliny=[([(.985, .972), (.98, .87), (.955, .70), (.925, .52), (.905, .335)], .0045), ([(-.165, 1.014), (-.17, .82), (-.165, .55), (-.155, .335)], .0045), ([(-1.07, 1.045), (-1.05, .95), (-.965, .84), (-.90, .73), (-.865, .64)], .0045), ([(-.80, .50), (-.780, .42), (-.775, .335)], .0045), ([(.905, .335), (.3, .330), (-.775, .335)], .0042), ([(1.825, .585), (1.90, .615), (1.985, .635)], .0042), ([(-1.62, .585), (-1.95, .625), (-2.10, .655), (-2.17, .665)], .0042)],
    gorne=[([(1.12, .745), (1.45, .745), (1.78, .712), (1.98, .625), (2.09, .48), (2.15, .30), (2.175, .14), (2.182, 0)], .005)],
    tylne=[([(.620, 1.015), (.640, .960)], .0045), ([(.625, .745), (.620, .690), (.58, .650), (.3, .640), (0, .638)], .0045)],
    slupki=[((-.130, 1.014), (-.20, 1.372), .070), ((-1.02, 1.044), (-1.11, 1.305), .032), ((.46, 1.004), (.41, 1.195), .016)], klamki=[(-.01, .895), (-.95, .915)], lusterko=(.645, 1.045, .965), dod=okt_dodatki, napisy=okt_napisy)


# ====================================================================== Fiat 500
F_KR = K([(-.3, .408, 1), (.36, .408), (.46, .395), (.500, .355), (.46, .312), (.36, .298), (-.3, .296, 1)], 6)
F_L = (1, 32, (1.60, .685, .520)); F_REFL = shapely.affinity.scale(Point(0, 0).buffer(.098, 10), 1, 1.06); F_REFL = np.array(F_REFL.exterior.coords)[:-1]
F_LD = (1, 32, (1.70, .475, .520)); F_REFLD = np.array(Point(0, 0).buffer(.052, 8).exterior.coords)[:-1]
F_T = (-1, 40, (-1.62, .800, .610)); F_TYL = K([(-.062, .130), (0, .142), (.058, .130), (.072, .05), (.070, -.05), (.055, -.128), (0, -.142), (-.060, -.128), (-.072, -.05), (-.072, .05)], 7)
def f500_dodatki(Z, c):
    ramka(Z, F_KR, 1, .010, .003, 2); zebra(Z, F_KR, (.325, .352, .380), .0055, 2, .012)
    f = c.naLampie(*F_L); r = np.array(Polygon(F_REFL).buffer(.004).exterior.coords)[:-1:2]; wstega(Z, f(r[:, 0], r[:, 1], 0 * r[:, 0]), .014, .008, 6, True); wytlocz(Z, Point(0, 0).buffer(.078, 7), f, 9, .003); wytlocz(Z, Point(0, 0).buffer(.046, 7), f, 5, .006); wytlocz(Z, Point(0, 0).buffer(.092, 9).difference(Point(0, 0).buffer(.081, 9)), f, 5, .005)
    f = c.naLampie(*F_LD); r = np.array(Polygon(F_REFLD).buffer(.003).exterior.coords)[:-1:2]; wstega(Z, f(r[:, 0], r[:, 1], 0 * r[:, 0]), .010, .006, 6, True); wytlocz(Z, Point(0, 0).buffer(.036, 6), f, 5, .005)
    f = c.naLampie(*F_T); r = np.array(Polygon(F_TYL).buffer(.003).exterior.coords)[:-1:3]; wstega(Z, f(r[:, 0], r[:, 1], 0 * r[:, 0]), .013, .008, 6, True); wytlocz(Z, shapely.segmentize(shapely.box(-.030, -.055, .030, .055).buffer(.014), .03), f, 0, .006); wytlocz(Z, shapely.segmentize(shapely.box(-.036, -.108, .036, -.088).buffer(.005), .03), f, 5, .006)
    # chromowane "wąsy" po bokach znaczka
    z = np.linspace(.055, .300, 12); y = .640 - .020 * ((z - .055) / .245) ** 2; L = zPrzodu(np.column_stack([z, y])); wstega(Z, L, .020 * np.linspace(1, .45, 12), .008, 6)
    znak(Z, .640, 1, .046, 6, None, 1.0, 4); znak(Z, .905, -1, .042, 6, None, 1.0, 4)
    for zn, y, zz in ((1, .275, .60), (-1, .330, .58)): z = np.linspace(0, zz, 14); L = zPrzodu(np.column_stack([z, np.full(14, y + .17 if zn > 0 else y + .17)]), zn); wstega(Z, L, .016, .006, 6)
    wstega(Z, bok(krzywa([(.56, .990), (.1, .990), (-.5, 1.000), (-.92, 1.022)], 8)), .012, .006, 6)
def f500_napisy(C, c): napisz(C, '500', -.055, .690, .050, 6, -1, weight='bold', style='italic')
AUTA['fiat500'] = lambda: Auto(
    osP=1.105, osT=-1.195, R=.292, L=1.785, W=.762, dol=.250, prog=.0, warga=.014, luk=.038, nadkola=0, ramka=2, klamkaK=6, wciecie=.50, wy=skalaY(.88),
    DOL=K([(1.62, .220), (1.725, .275), (1.765, .38), (1.768, .50), (1.735, .615), (1.665, .720), (1.55, .800), (1.38, .868), (1.15, .925), (.92, .962), (.5, .975), (0, .980), (-.7, 1.000), (-1.2, 1.015), (-1.50, 1.000), (-1.625, .950), (-1.665, .86), (-1.690, .74), (-1.735, .62), (-1.765, .50), (-1.750, .37), (-1.69, .28), (-1.55, .230, 1), (1.5, .210, 1)]),
    GORA=K([(1.02, .88, 1), (.93, .965), (.73, 1.130), (.50, 1.300), (.27, 1.415), (.02, 1.472), (-.35, 1.488), (-.75, 1.468), (-1.08, 1.412), (-1.32, 1.325), (-1.50, 1.200), (-1.625, 1.040), (-1.655, .95, 1), (-1.5, .82, 1), (.95, .82, 1)]),
    gw=([-1.9, -1.55, -1.15, -.6, 0, .5, 1.05], [.545, .590, .655, .705, .720, .712, .66]), poch=.42, pasG=.98,
    zP=(.115, .85, 1.3), zT=(.085, .95, 1.2), bP=(.046, .36, .56, .28), bT=(.050, .40, .58, .28), pP=(.27, 2.2, .04), pT=(.20, 2.4, .03), rP=(.2, 1.2), rT=(-.6, -1.5), kr=.13,
    prz=lambda x, y: .009 * ss(.835, .850, y) * ss(1.15, .8, x), maska=lambda x, z: 0 * x,
    OKNO=K([(.575, .988, 1), (.3, .988), (-.2, .994), (-.6, 1.004), (-.90, 1.024), (-1.075, 1.070), (-1.085, 1.130), (-.98, 1.235), (-.78, 1.330), (-.45, 1.392), (-.10, 1.395), (.12, 1.350), (.30, 1.250), (.45, 1.120)]),
    szP=K([(-.3, .990, 1), (.3, .990), (.50, .996), (.585, 1.024), (.580, 1.12), (.535, 1.26), (.475, 1.370), (.42, 1.405), (.3, 1.418), (-.3, 1.422, 1)], 8),
    szT=K([(-.3, 1.050, 1), (.36, 1.052), (.470, 1.070), (.500, 1.110), (.480, 1.21), (.430, 1.300), (.37, 1.325), (-.3, 1.332, 1)], 8), szTx=1.05,
    wneki=[(Pole(A.mniej(F_KR, .006), .004), 1.720, 1)],
    obszary=[lambda s: s.lampa(*F_L, F_REFL, 3), lambda s: s.lampa(*F_LD, F_REFLD, 3), lambda s: s.lampa(*F_T, F_TYL, 4), (wT(K([(-.3, .30, 1), (.60, .30), (.62, .18, 1), (-.3, .18, 1)], 6), 1.5), 7)],
    szczeliny=[([(.735, .945), (.73, .82), (.71, .66), (.69, .50), (.68, .330)], .0045), ([(-.42, 1.000), (-.425, .82), (-.42, .60), (-.40, .42), (-.35, .330)], .0045), ([(.68, .330), (.2, .325), (-.35, .330)], .0042), ([(1.42, .50), (1.48, .53), (1.55, .55)], .0042), ([(-1.52, .50), (-1.58, .53), (-1.64, .55)], .0042)],
    gorne=[([(.94, .640), (1.15, .640), (1.35, .600), (1.475, .50), (1.545, .36), (1.580, .20), (1.592, 0)], .005)],
    tylne=[([(.535, 1.06), (.535, .96), (.510, .66), (.46, .585), (.25, .570), (0, .568)], .0045)],
    slupki=[((-.42, 1.002), (-.50, 1.392), .095), ((.33, .992), (.285, 1.200), .016)], klamki=[(-.27, .885)], lusterko=(.475, 1.045, .870), wydech=[(.38, .268, .026)], dod=f500_dodatki, napisy=f500_napisy)


# ====================================================================== Ford Mustang
M_KR = K([(-.3, .690, 1), (.40, .688), (.555, .668), (.610, .632, 1), (.560, .545), (.505, .470, 1), (.36, .455), (-.3, .452, 1)], 7)
M_DOL = K([(-.3, .372, 1), (.44, .372), (.52, .352, 1), (.47, .272), (-.3, .262, 1)], 6)
M_BOK = K([(.655, .440, 1), (.745, .452), (.800, .430, 1), (.775, .335), (.70, .305, 1), (.640, .350)], 6)
M_L = (1, 44, (2.09, .655, .690)); M_REFL = K([(-.195, -.042), (-.170, -.064, 1), (-.05, -.060), (.08, -.034), (.20, .006), (.258, .036), (.200, .048), (.05, .040), (-.10, .022), (-.190, .000)], 9)
M_PAS = K([(-.3, .905, 1), (.62, .902), (.735, .878), (.745, .780), (.70, .742), (.60, .735), (-.3, .732, 1)], 6)
M_TYL = [K([(.330 + .125 * i, .870, 1), (.415 + .125 * i, .866, 1), (.425 + .125 * i, .762, 1), (.345 + .125 * i, .758, 1)], 3) for i in range(3)]
def mus_dodatki(Z, c):
    ramka(Z, M_KR, 1, .014, .004, 2); ramka(Z, M_BOK, 1, .010, .003, 2); ramka(Z, M_DOL, 1, .010, .003, 2)
    zebra(Z, M_KR, np.linspace(.478, .668, 7), .0055, 2, .014, (1.3, .8), 14); zeberka(Z, M_KR, np.linspace(.03, .57, 15), .0045, 2, .016, (1, 1.1)); zebra(Z, M_DOL, (.295, .325, .350), .006, 2, .014); dolnaListwa(Z, .228, .74, .018, 2, 1, (1.6, .5))
    f = c.naLampie(*M_L); obwodka(Z, f, M_REFL)
    for u in (-.10, .0, .10): wytlocz(Z, Polygon([(u - .020, -.040 + u * .22), (u + .004, -.038 + u * .22), (u + .026, .018 + u * .22), (u + .004, .016 + u * .22)]), f, 5, .005)
    # koń: tu własny, prosty znak z trzech ukośnych kresek
    p = zPrzodu([(0, .570)], 1, 2.9, True)[0]
    for i in (0, 1): z = np.linspace(.012 + i * .034, .030 + i * .034, 4); rura(Z, np.column_stack([np.full(4, p[0] - .002), .545 + (z - .012 - i * .034) * 2.8 + 0 * z, z]), .0085, 6, 6)
    # listwa z tyłu między lampami, spojler i okrągły znaczek
    znak(Z, .818, -1, .052, 6, None, 1.0)
    z = np.linspace(0, .70, 16); L = zGory(np.column_stack([-2.205 + .10 * (z / .7) ** 2.4, z])); rura(Z, L + [0, .020, 0], np.linspace(.024, .014, 16), 0, 8, (1.7, .55)); 
    for q in M_TYL: r = np.array(Polygon(q).exterior.coords)[:-1]; wstega(Z, zPrzodu(r, -1, 2.75), .007, .004, 2, True)
    # wlot za drzwiami i wyraźne garby maski
    wstega(Z, bok(krzywa([(-.62, .700), (-.80, .735), (-.93, .800)], 8)), .020, .004, 2)
def mus_napisy(C, c): napisz(C, 'GT', .42, .632, .050, 6, -1, weight='bold')
AUTA['mustang'] = lambda: Auto(
    osP=1.550, osT=-1.170, R=.350, L=2.395, W=.880, dol=.262, prog=.0, warga=.012, luk=.040, nadkola=0, ramka=2, klamkaK=0, wciecie=.57, wy=skalaY(.88),
    DOL=K([(2.21, .205), (2.325, .255), (2.365, .36), (2.380, .49), (2.378, .62), (2.340, .705), (2.23, .765), (1.98, .825), (1.65, .880), (1.35, .925), (1.05, .950), (.6, .955), (0, .955), (-.7, .975), (-1.3, 1.000), (-1.8, 1.005), (-2.15, .992), (-2.275, .965), (-2.300, .90), (-2.285, .80), (-2.300, .70), (-2.360, .60), (-2.380, .49), (-2.355, .36), (-2.28, .27), (-2.1, .225, 1), (2.1, .195, 1)]),
    GORA=K([(1.02, .88, 1), (.90, .955), (.64, 1.090), (.36, 1.225), (.10, 1.320), (-.16, 1.368), (-.45, 1.381), (-.80, 1.355), (-1.15, 1.285), (-1.50, 1.180), (-1.85, 1.070), (-2.05, 1.010), (-2.12, .985, 1), (-2.0, .82, 1), (.95, .82, 1)]),
    gw=([-2.4, -2.0, -1.5, -.9, -.2, .5, 1.05], [.52, .575, .665, .745, .775, .765, .71]), poch=.52, pasG=.97,
    zP=(.085, 1.4, 1.3), zT=(.075, 1.4, 1.2), bP=(.040, .46, .64, .28), bT=(.066, .56, .70, .30), pP=(.20, 2.8, .03), pT=(.13, 3.0, .015), kr=.085,
    prz=lambda x, y: .012 * ss(.775, .805, y - .010 * x) * ss(1.2, .7, x) - .020 * gs(y, .58 - .10 * (x + .2), .075) * ss(.85, .35, x) * ss(-.72, -.55, x),
    maska=lambda x, z: ss(.85, 1.15, x) * (.024 * ss(.40, .33, z) + .010 * ss(.58, .66, z)) * ss(2.33, 1.9, x),
    OKNO=K([(.655, .962, 1), (.3, .960), (-.2, .966), (-.60, .980), (-.90, 1.005), (-1.055, 1.040), (-1.045, 1.085), (-.88, 1.180), (-.62, 1.262), (-.30, 1.300), (-.02, 1.275), (.22, 1.185), (.46, 1.065)]),
    szP=K([(-.3, .964, 1), (.3, .964), (.57, .968), (.660, .992), (.645, 1.06), (.590, 1.17), (.530, 1.265), (.47, 1.296), (.3, 1.308), (-.3, 1.312, 1)], 8),
    szT=K([(-.3, 1.040, 1), (.38, 1.042), (.490, 1.056), (.530, 1.090), (.515, 1.17), (.480, 1.255), (.42, 1.285), (-.3, 1.292, 1)], 8), szTx=.95,
    wneki=[(Pole(A.mniej(M_KR, .007), .004), 2.325, 1), (Pole(A.mniej(M_DOL, .006), .004), 2.315, 1), (Pole(A.mniej(M_BOK, .006), .004), 2.280, 1)],
    obszary=[lambda s: s.lampa(*M_L, M_REFL, 3), (wT(M_PAS, 2.0), 2), (wT(M_TYL[0], 2.0), 4), (wT(M_TYL[1], 2.0), 4), (wT(M_TYL[2], 2.0), 4), (wT(K([(-.3, .40, 1), (.50, .40), (.62, .34), (.66, .18, 1), (-.3, .18, 1)], 6), 1.9), 7)],
    szczeliny=[([(.945, .935), (.94, .83), (.92, .68), (.89, .52), (.87, .335)], .0045), ([(-.50, .982), (-.505, .82), (-.50, .60), (-.47, .42), (-.42, .335)], .0045), ([(.87, .335), (.3, .330), (-.42, .335)], .0042), ([(1.95, .53), (2.03, .555), (2.10, .57)], .0042), ([(-1.57, .56), (-1.90, .600), (-2.12, .640)], .0042)],
    gorne=[([(1.02, .760), (1.40, .760), (1.75, .735), (1.98, .665), (2.13, .53), (2.200, .34), (2.225, .16), (2.232, 0)], .005), ([(-1.78, .705), (-1.98, .700), (-2.12, .688)], .0045)],
    tylne=[([(.690, .975), (.698, .92)], .0045), ([(.640, .728), (.620, .690), (.5, .678), (.25, .672), (0, .671)], .0045)],
    slupki=[((.36, .962), (.315, 1.120), .016), ((-.505, .978), (-.535, 1.275), .018)], klamki=[(-.36, .860)], lusterko=(.535, 1.015, .985), wydech=[(.560, .285, .040), (.465, .285, .040)], dod=mus_dodatki, napisy=mus_napisy)


# ====================================================================== angielskie coupé z lat 70. (Aston Martin V8 Vantage)
def _as(l):
    """punkty zmierzone na zdjęciu z boku: x od środka, y od jezdni; końce auta są tam trochę ściśnięte przez perspektywę"""
    f = lambda x: x + .08 + (.18 * (x - 1.7) if x > 1.7 else .10 * (x + 1.7) if x < -1.7 else 0); return [(f(q[0]), q[1] * 1.045) + tuple(q[2:]) for q in l]
A_KR = K([(-.3, .688, 1), (.27, .686), (.345, .662), (.395, .636), (.485, .628), (.520, .592), (.497, .545), (.430, .518), (.33, .508), (-.3, .506, 1)], 8)
A_DOL = K([(-.3, .372, 1), (.46, .372), (.50, .345), (.47, .292), (-.3, .288, 1)], 6)
A_WL = K(_as([(.655, .690, 1), (.99, .694), (1.030, .672), (1.000, .612, 1), (.665, .606), (.632, .632)]), 7)
A_L = (1, 24, (2.12, .640, .672)); A_REFL = np.array(Point(0, 0).buffer(.094, 12).exterior.coords)[:-1]
A_TYL = [K([(.395 + .118 * i, .700, 1), (.503 + .118 * i, .700, 1), (.503 + .118 * i, .600, 1), (.395 + .118 * i, .600, 1)], 3) for i in range(3)]
def ast_zderzak(Z, zn, z0, x1, y):
    """chromowany zderzak: od środka auta po łuku na bok"""
    a = zPrzodu(np.column_stack([np.linspace(z0, .80, 14), np.full(14, y)]), zn, 2.9, True); xs = np.linspace(a[-1, 0] - .05 * zn, x1, 10); b = bok(np.column_stack([xs, np.full(10, y)])); p = np.vstack([a[:-1], b]); n = A.grad(p, .006, False); n[:, 1] = 0; q = p + n * .030
    q = np.column_stack([gaussian_filter(q[:, 0], 1.0, mode='nearest'), q[:, 1], gaussian_filter(q[:, 2], 1.0, mode='nearest')]); r = np.full(len(q), .036); r[-3:] = (.032, .024, .012); rura(Z, q, r, 6, 12, (.62, 1.0)); rura(Z, q + n * .012, r * .30, 9, 6, (.8, .8))
def ast_dodatki(Z, c):
    # atrapa: chromowana ramka w znanym kształcie, poziome listwy i dwa okrągłe światła
    ramka(Z, A_KR, 1, .020, .012, 6); zebra(Z, A_KR, np.linspace(.528, .668, 7), .0052, 9, .018, (1.6, .7), 14); ramka(Z, A_DOL, 1, .009, .003, 2); zebra(Z, A_DOL, (.31, .33, .35), .006, 2, .014)
    for z in (.250,): X = zPrzodu([(z, .595)], 1, 2.9, True)[0, 0]; krazek(Z, [X - .004, .595, z], [1, 0, .04], .066, 6, .010, 32, .057); krazek(Z, [X - .010, .595, z], [1, 0, .04], .058, 12, .010, 32); krazek(Z, [X, .595, z], [1, 0, .04], .017, 6, .0035, 18)
    # okrągły reflektor w chromowanym pierścieniu
    C, U, N = c.kat(*A_L); f = c.naLampie(*A_L); p0 = f(np.zeros(1), np.zeros(1), np.zeros(1))[0]; V = np.array([0, 1, 0.]); os3 = lambda r, d: (lambda q: q[:, :1] * N * d + q[:, 1:2] * V * r + q[:, 2:] * U * r)
    elipsoida(Z, p0 - N * .006, (1, 1, 1), 12, os3(.087, .024), 28, 14); elipsoida(Z, p0 + N * .012, (1, 1, 1), 6, os3(.016, .009), 12, 8)
    for u in np.linspace(-.066, .066, 9): h = np.sqrt(.080 ** 2 - u * u); t = np.linspace(-h, h, 9); rura(Z, p0 - N * .006 + np.outer(np.sqrt(np.maximum(0, 1 - (t * t + u * u) / .087 ** 2)) * .0243, N) + U * u + np.outer(t, V), .0010, 9, 4)
    a = np.linspace(0, 2 * np.pi, 41); rura(Z, p0 - N * .010 + np.outer(np.sin(a) * .094, V) + np.outer(np.cos(a) * .094, U), .0135, 6, 10, (1, 1), False)
    ast_zderzak(Z, 1, .40, 1.93, .480); ast_zderzak(Z, -1, -.02, -1.83, .480)
    # kierunkowskazy pod zderzakiem i na błotnikach
    wytlocz(Z, shapely.box(.50, .395, .68, .435).buffer(.006), lambda u, v, g: (lambda p: p + A.grad(p) * (np.asarray(g)[:, None] + .001))(zPrzodu(np.column_stack([u, v]))), 13, .006)
    p = bok(_as([(1.86, .650)]))[0]; elipsoida(Z, p, (.044, .021, .010), 13, n=16, m=6)
    # wlot za przednim kołem z chromowaną strzałą
    q = np.array(Polygon(A_WL).exterior.coords)[:-1]; wstega(Z, bok(q), .009, .004, 2, True); b = bok(_as([(x, .652) for x in np.linspace(.60, 1.04, 9)])); rura(Z, b + [0, 0, .004], np.r_[.004, np.full(7, .0095), .004], 6, 8, (.6, 1))
    # chrom: próg, słupki szyb, rynienka nad drzwiami, podszybie
    wstega(Z, bok(_as([(x, .296) for x in np.linspace(.90, -.84, 24)])), .026, .007, 6); wstega(Z, bok(_as([(x, .222) for x in np.linspace(.86, -.83, 24)])), .014, .005, 9)
    for a, b, w in [((-.745, .868), (-.765, 1.135), .050), ((-.085, .862), (-.045, 1.150), .020)]: t = np.linspace(0, 1, 12)[:, None]; P = np.array(_as([a, b])); wstega(Z, bok(P[0] * (1 - t) + P[1] * t), w, .005, 6)
    # listwa szyby przedniej i tylnej, wycieraczki
    for S, zn in ((c.szP, 1), (c.szT, -1)): r = np.array(Polygon(S).buffer(.006).exterior.coords)[:-1:2]; r = r[(r[:, 0] > -.02) & ((r[:, 1] > 1.0) | (r[:, 0] > .43))]; r = r[np.argsort(np.arctan2(r[:, 1] - r[:, 1].mean(), r[:, 0] + .1))]; wstega(Z, zPrzodu(r, zn, 2.75), .014, .004, 6)
    # tył: trzy pola lamp w chromowanej ramce i kaczy ogon
    a, b = A_TYL[0], A_TYL[2]; r = np.array(shapely.segmentize(shapely.box(a[:, 0].min() - .012, .588, b[:, 0].max() + .012, .712), .04).exterior.coords)[:-1]; wstega(Z, zPrzodu(r, -1, 2.75), .010, .005, 6, True)
    for q in A_TYL[:2]: x = q[:, 0].max() + .005; wstega(Z, zPrzodu([(x, y) for y in np.linspace(.60, .70, 5)], -1, 2.75), .008, .004, 2)
    # znaczek ze skrzydłami: prosty, własny
    for zn, y in ((1, .742), (-1, .842)):
        z = np.linspace(.0, .105, 6); X = zPrzodu(np.column_stack([z, np.full(6, y)]), zn, 2.9, True); n = A.grad(X, .006, False); rura(Z, X + n * .004, np.linspace(.012, .004, 6), 6, 8, (1.0, .7))
def ast_napisy(C, c): napisz(C, 'V8', .30, .745, .040, 6, -1, weight='bold', style='italic')
AUTA['aston'] = lambda: Auto(
    osP=1.440, osT=-1.170, R=.345, L=2.255, W=.872, dol=.232, prog=.0, warga=.012, luk=.044, nadkola=0, ramka=6, klamkaK=6, wciecie=.57, wy=skalaY(.86),
    DOL=K(_as([(1.93, .215), (2.005, .235), (2.030, .34), (2.045, .47), (2.075, .60), (2.090, .675), (2.060, .715), (1.95, .768), (1.75, .820), (1.45, .858), (1.1, .876), (.6, .882), (0, .886), (-.7, .892), (-1.2, .892), (-1.6, .872), (-1.95, .845), (-2.14, .826), (-2.225, .805), (-2.235, .775), (-2.215, .70), (-2.215, .60), (-2.235, .50), (-2.215, .38), (-2.13, .285), (-1.95, .235, 1), (1.8, .205, 1)])),
    GORA=K(_as([(.80, .80, 1), (.66, .885), (.42, 1.035), (.18, 1.180), (.03, 1.242), (-.14, 1.268), (-.36, 1.271), (-.60, 1.250), (-.85, 1.205), (-1.12, 1.135), (-1.42, 1.040), (-1.72, .944), (-1.95, .880), (-2.08, .846, 1), (-1.95, .76, 1), (.75, .76, 1)])),
    gw=([-2.3, -1.9, -1.5, -1.0, -.4, .3, .9], [.60, .660, .705, .738, .752, .742, .69]), poch=.56, pasG=.92,
    zP=(.070, 1.35, 1.3), zT=(.085, 1.30, 1.25), bP=(.044, .46, .60, .27), bT=(.056, .52, .60, .28), pP=(.17, 3.0, .03), pT=(.10, 3.2, .015), rP=(.5, 1.8), rT=(-.8, -1.9), kr=.095,
    prz=lambda x, y: .010 * ss(.775, .800, y - .012 * x) * ss(1.9, 1.2, x) * ss(-2.1, -1.5, x) - .016 * gs(y, .46, .10) * ss(.95, .55, x) * ss(-.80, -.55, x),
    maska=lambda x, z: .058 * ss(1.86, 1.44, x) * ss(.430, .270, z) + .016 * ss(.50, .66, z) * ss(2.05, 1.6, x) * ss(.4, .9, x) + .042 * ss(-1.84, -2.20, x) ** 1.4 * ss(.92, .74, z),
    OKNO=K(_as([(.425, .872, 1), (.1, .868), (-.4, .870), (-.8, .876), (-1.06, .892), (-1.145, .925), (-1.165, .982), (-1.115, 1.042), (-.95, 1.094), (-.70, 1.138), (-.40, 1.162), (-.15, 1.164), (-.03, 1.138), (.16, 1.030), (.32, .932)])),
    szP=K([(-.3, .992, 1), (.29, .990), (.40, .950), (.56, .934), (.645, .955), (.630, 1.02), (.585, 1.12), (.530, 1.215), (.47, 1.245), (.3, 1.258), (-.3, 1.262, 1)], 8),
    szT=K([(-.3, 1.010, 1), (.36, 1.012), (.470, 1.026), (.510, 1.060), (.500, 1.12), (.470, 1.185), (.41, 1.212), (-.3, 1.220, 1)], 8), szTx=.95,
    wneki=[(Pole(A.mniej(A_KR, .008), .004), 2.105, 1), (Pole(A.mniej(A_DOL, .006), .004), 2.055, 1)],
    obszary=[lambda s: s.lampa(*A_L, A_REFL, 3)] + [(wT(A_TYL[2], 1.9), 13), (wT(A_TYL[1], 1.9), 4), (wT(A_TYL[0], 1.9), 5), (lambda p: np.maximum(sd(A_WL, p[:, 0], p[:, 1]), .5 - p[:, 2]), 2), (wT(K([(-.3, .43, 1), (.55, .43), (.64, .34), (.66, .20, 1), (-.3, .20, 1)], 6), 1.8), 7), (lambda p: np.maximum(np.maximum(np.abs(p[:, 1] - .272) - .026, np.abs(p[:, 0] - .10) - .87), .6 - p[:, 2]), 7)],
    szczeliny=[(_as([(.440, .862), (.445, .76), (.452, .62), (.455, .46), (.44, .318)]), .0048), (_as([(-.775, .872), (-.785, .78), (-.765, .64), (-.72, .50), (-.665, .400), (-.64, .318)]), .0048)],
    gorne=[([(.83, .690), (1.20, .690), (1.55, .672), (1.86, .610), (2.02, .505), (2.095, .36), (2.120, .18), (2.126, 0)], .0052), ([(-1.72, .560), (-1.98, .585), (-2.16, .600)], .0045)],
    tylne=[([(.600, .872), (.600, .79), (.585, .735), (.40, .725), (0, .722)], .0045)],
    slupki=[], klamki=_as([(-.665, .782)]), lusterko=(.47, .965, .945), wydech=[(.555, .275, .034), (.470, .275, .034)], dod=ast_dodatki, napisy=ast_napisy)


# ====================================================================== radiowóz: własne, niskie auto sportowe policji
R_KR = K([(-.3, .438, 1), (.40, .436), (.505, .420), (.560, .392, 1), (.520, .300), (.460, .238), (.38, .222), (-.3, .218, 1)], 7)
R_BOK = K([(.600, .470, 1), (.720, .500), (.800, .505, 1), (.812, .42), (.780, .300), (.715, .238, 1), (.625, .262), (.590, .36)], 7)
R_L = (1, 46, (2.05, .612, .660)); R_REFL = K([(-.235, -.040), (-.205, -.058, 1), (-.06, -.046), (.09, -.010), (.235, .046), (.290, .078, 1), (.20, .070), (.05, .042), (-.12, .006)], 9)
R_LED = Polygon([(-.205, -.034), (-.05, -.026), (.09, .010), (.225, .056), (.205, .064), (.05, .030), (-.10, .000), (-.215, -.016)])
R_PAN = K([(-.3, .868, 1), (.55, .866), (.72, .850), (.800, .815, 1), (.770, .745), (.70, .722), (.55, .716), (-.3, .714, 1)], 6)
R_LIS = K([(-.3, .822, 1), (.55, .820), (.72, .808), (.784, .786, 1), (.70, .772), (.55, .778), (-.3, .780, 1)], 6)
R_DYF = K([(-.3, .400, 1), (.52, .400), (.66, .345), (.70, .18, 1), (-.3, .18, 1)], 6)
R_WL = K([(-.60, .660, 1), (-.80, .735), (-.98, .800, 1), (-.955, .70), (-.90, .585), (-.80, .520, 1), (-.68, .575)], 7)
# niebieski pas, który z przodu jest cienki, a ku tyłowi się podnosi, i odblaskowa kreska pod nim
R_PAS = K([(2.4, .560, 1), (1.7, .590), (.9, .640), (.1, .700), (-.6, .765), (-1.3, .865), (-2.4, 1.02, 1), (-2.4, .62, 1), (-1.4, .535), (-.6, .470), (.2, .432), (1.0, .430), (1.7, .465), (2.4, .515, 1)], 8)
R_ZOL = K([(2.4, .492, 1), (1.7, .440), (1.0, .404), (.2, .406), (-.6, .444), (-1.4, .508), (-2.4, .592, 1), (-2.4, .548, 1), (-1.4, .462), (-.6, .396), (.2, .358), (1.0, .358), (1.7, .400), (2.4, .458, 1)], 8)
bP2 = lambda P, z0: (lambda p: np.maximum(sd(P, p[:, 0], p[:, 1]), z0 - p[:, 2]))      # obszar widziany z boku
def rad_dodatki(Z, c):
    ramka(Z, R_KR, 1, .012, .004, 2); ramka(Z, R_BOK, 1, .010, .003, 2); zebra(Z, R_KR, np.linspace(.250, .405, 5), .0055, 2, .020, (1.5, .7), 14); zeberka(Z, R_KR, np.linspace(.04, .50, 9), .0045, 2, .024, (1, 1.1)); zebra(Z, A.mniej(R_BOK, .014), (.31, .38, .45), .0055, 2, .018, (1.4, .7), 8)
    # rozdzielacz powietrza z przodu z cienką niebieską krawędzią
    z = np.linspace(0, .80, 18); x = zPrzodu(np.column_stack([z, np.full(18, .215)]), 1, 2.9, True)[:, 0]; rura(Z, np.column_stack([x + .012, np.full(18, .186), z]), .017, 2, 8, (3.2, .8)); rura(Z, np.column_stack([x + .062, np.full(18, .189), z]), .0055, 14, 6)
    # reflektor: jasna kreska LED i trzy małe soczewki
    f = c.naLampie(*R_L); obwodka(Z, f, R_REFL, .009); wytlocz(Z, shapely.segmentize(R_LED, .02), f, 5, .005)
    for u in (-.02, .06, .14): wytlocz(Z, Point(u, -.030 + .22 * (u + .02)).buffer(.0135, 4), f, 12, .006)
    # gwiazda z przodu zamiast znaczka firmy
    for zn, y, pel in ((1, .545, True),):
        p = zPrzodu([(0, y)], zn, 2.9, pel)[0]; n = A.grad(p[None], .006, False)[0]; n[2] = 0; n /= np.linalg.norm(n); u = np.cross([0, 1, 0], n); u /= np.linalg.norm(u); w = np.cross(n, u); g = lambda a, b, h: p + np.outer(a, u) + np.outer(b, w) + np.outer(np.asarray(h) + .001, n)
        r = lambda a, b, m: Polygon([((a if i % 2 == 0 else b) * np.sin(i * np.pi / m), (a if i % 2 == 0 else b) * np.cos(i * np.pi / m)) for i in range(2 * m)]); wytlocz(Z, r(.052, .034, 8), g, 6, .005); wytlocz(Z, Point(0, 0).buffer(.026, 6), g, 14, .0065)
    # wlot za drzwiami, próg i listwy szyb
    q = np.array(Polygon(R_WL).exterior.coords)[:-1]; wstega(Z, bok(q), .010, .004, 2, True); b = bok([(x, .172) for x in np.linspace(.98, -.86, 24)]); rura(Z, b + [0, 0, .012], .018, 2, 8, (1, .8)); rura(Z, b + [0, .004, .031], .0050, 14, 6)
    # świetlna listwa przez cały tył w czarnym polu
    q = np.array(Polygon(R_PAN).exterior.coords)[:-1]; q = q[q[:, 0] > -.02]; wstega(Z, zPrzodu(q, -1, 2.75), .008, .003, 2)
    # dyfuzor z pionowymi płetwami
    for z in (.10, .28, .46): rura(Z, [[-2.03, .165, z], [-2.13, .185, z], [-2.225, .235, z], [-2.255, .315, z]], [.012, .020, .022, .012], 2, 6, (.45, 1.9))
    # wysokie skrzydło na dwóch wspornikach
    z = np.linspace(0, .845, 20); y = 1.150 + .030 * np.cos(z / .845 * np.pi / 2); x = -2.075 - .035 * (z / .845) ** 2; rura(Z, np.column_stack([x, y, z]), .098, 2, 14, (1.0, .155)); rura(Z, np.column_stack([x - .088, y + .016, z]), .012, 14, 8, (1, .9))
    rura(Z, [[-1.93, 1.045, .855], [-2.06, 1.115, .860], [-2.19, 1.185, .855]], [.050, .064, .046], 0, 10, (.17, 1.55))
    rura(Z, [[-1.90, .955, .46], [-1.965, 1.035, .47], [-2.035, 1.150, .48]], [.052, .040, .046], 2, 8, (.30, 1.35))
def rad_napisy(C, c):
    """POLICJA na bokach, masce i z tyłu; każdy bok osobno, żeby po obu stronach dało się czytać"""
    g, sz = tekst('POLICJA', .150, weight='bold', stretch='normal')
    def nad(x): return np.interp(x, [-1.2, -.6, .1, .9], [.690, .612, .562, .533])
    for s in (1, -1):
        def f(u, v, h, s=s):
            u, v, h = map(np.asarray, (u, v, h)); x = -.04 + (u - sz / 2) * s; y = nad(x) - .075 + v + .010; p = bok(np.column_stack([x, y])); p = p + A.grad(p) * (h[:, None] + .001); p[:, 2] *= s; return p
        wytlocz(C, shapely.segmentize(g, .03), f, 12, .003)
    m, sm = tekst('POLICJA', .155, weight='bold')
    def h(u, v, e): u, v, e = map(np.asarray, (u, v, e)); z = -(u - sm / 2); p = zGory(np.column_stack([1.52 - v * 1.15, np.abs(z)])); p = p + A.grad(p) * (e[:, None] + .0045); p[:, 2] *= np.where(z < 0, -1, 1); return p
    m = shapely.segmentize(m, .03); wytlocz(C, m, h, 14, .003)
    r, sr = tekst('POLICJA', .058, weight='bold'); napisz(C, 'POLICJA', -.585, .912, .046, 14, -1, weight='bold'); napisz(C, '112', .455, .912, .046, 14, -1, weight='bold')
AUTA['radiowoz'] = lambda: Auto(
    osP=1.430, osT=-1.300, R=.350, L=2.325, W=.918, dol=.200, prog=.0, warga=.012, luk=.040, nadkola=0, ramka=2, klamkaK=0, wciecie=.58, wy=skalaY(.80),
    DOL=K([(2.17, .165), (2.275, .205), (2.318, .30), (2.325, .42), (2.300, .520), (2.215, .598), (2.02, .672), (1.72, .742), (1.40, .795), (1.05, .832), (.6, .850), (0, .862), (-.6, .890), (-1.2, .938), (-1.7, .968), (-2.05, .980), (-2.225, .985), (-2.275, .955), (-2.235, .88), (-2.225, .80), (-2.240, .70), (-2.300, .58), (-2.318, .46), (-2.285, .33), (-2.18, .235), (-2.0, .185, 1), (2.0, .150, 1)]),
    GORA=K([(1.06, .77, 1), (.90, .850), (.62, .985), (.33, 1.110), (.08, 1.186), (-.16, 1.222), (-.42, 1.228), (-.75, 1.204), (-1.10, 1.142), (-1.45, 1.062), (-1.78, .996), (-1.98, .962, 1), (-1.85, .80, 1), (.95, .77, 1)]),
    gw=([-2.3, -1.9, -1.5, -.9, -.2, .5, 1.0], [.50, .565, .650, .735, .765, .752, .69]), poch=.56, pasG=.90,
    zP=(.085, 1.45, 1.3), zT=(.060, 1.45, 1.2), bP=(.050, .47, .58, .28), bT=(.082, .58, .64, .32), pP=(.24, 2.7, .035), pT=(.13, 3.0, .015), rP=(.5, 1.8), rT=(-.8, -1.9), kr=.075,
    prz=lambda x, y: .012 * ss(.745, .785, y + .055 * x) * ss(1.3, .7, x) * ss(-1.9, -1.2, x) - .034 * gs(y, .52 - .10 * x, .095) * ss(.95, .45, x) * ss(-.95, -.55, x),
    maska=lambda x, z: ss(.90, 1.20, x) * (.034 * ss(.30, .42, z) * ss(.72, .58, z) - .012 * ss(.26, .12, z)) * ss(2.25, 1.85, x) + .068 * gs(x, 1.45, .40) * ss(.44, .74, z),
    OKNO=K([(.60, .876, 1), (.2, .876), (-.3, .886), (-.70, .906), (-1.00, .934), (-1.17, .966), (-1.15, 1.004), (-.96, 1.060), (-.65, 1.118), (-.32, 1.150), (-.04, 1.142), (.18, 1.076), (.40, .975)]),
    szP=K([(-.3, .872, 1), (.3, .872), (.56, .880), (.645, .904), (.634, .96), (.585, 1.05), (.528, 1.128), (.465, 1.156), (.3, 1.166), (-.3, 1.170, 1)], 8),
    szT=K([(-.3, .998, 1), (.36, 1.000), (.465, 1.012), (.500, 1.038), (.485, 1.080), (.45, 1.128), (.39, 1.146), (-.3, 1.152, 1)], 8), szTx=.95,
    wneki=[(Pole(A.mniej(R_KR, .007), .004), 2.255, 1), (Pole(A.mniej(R_BOK, .007), .004), 2.225, 1)],
    obszary=[(lambda p: np.maximum(p[:, 0] + 1.84, .90 - p[:, 1]), 0), (lambda p: np.maximum(np.maximum(sd(R_PAS, p[:, 0], p[:, 1]), .5 - p[:, 2]), np.maximum(p[:, 0] - 2.12, -2.20 - p[:, 0])), 14), (lambda p: np.maximum(np.maximum(sd(R_ZOL, p[:, 0], p[:, 1]), .5 - p[:, 2]), np.maximum(p[:, 0] - 2.10, -2.20 - p[:, 0])), 15), lambda s: s.lampa(*R_L, R_REFL, 3), (wT(R_PAN, 2.0), 2), (wT(R_LIS, 2.0), 4), (wT(R_DYF, 1.85), 7), (bP2(R_WL, .55), 2)],
    szczeliny=[([(.90, .842), (.905, .74), (.90, .60), (.88, .44), (.85, .28)], .0048), ([(-.62, .898), (-.60, .76), (-.56, .60), (-.55, .44), (-.52, .28)], .0048), ([(.85, .28), (.3, .275), (-.52, .28)], .0042)],
    gorne=[([(1.06, .700), (1.40, .700), (1.72, .665), (1.94, .575), (2.06, .44), (2.115, .28), (2.135, .13), (2.14, 0)], .005), ([(.98, .66), (1.02, .40), (1.035, .2), (1.04, 0)], .005)],
    tylne=[([(.690, .700), (.640, .560), (.5, .535), (.25, .528), (0, .527)], .0045)],
    slupki=[((-.60, .902), (-.64, 1.128), .022)], klamki=[(-.42, .800)], lusterko=(.50, .955, 1.000), wydech=[(.205, .420, .052), (.085, .420, .052)], dod=rad_dodatki, napisy=rad_napisy)


# ====================================================================== zapis
def pak(Z):
    v, n, k, t = np.vstack(Z.v), np.vstack(Z.n), np.concatenate(Z.k), np.vstack(Z.t)
    # jednakowe wierzchołki (to samo miejsce, kolor i normalna) łączą się w jeden
    q = np.column_stack([np.round(v * 10000).astype(int), np.round(n * 127).astype(int), k]); u, i, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); t = inv.reshape(-1)[t]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    assert len(u) < 65536; return [len(u), len(t)] + [base64.b64encode(a.tobytes()).decode() for a in (u[:, :3].astype('<i2'), u[:, 3:].astype(np.int8), t.astype('<u2'))]


def zbuduj(nazwa, h=.02, ile=7000):
    c = AUTA[nazwa](); A.h = h; A.bryla = c; A.OBSZARY = c.pola(); A.OS_P, A.OS_T, A.R_K = c.osP, c.osT, c.R; A.SIATKA.clear()
    W = A.bryla_auta(ile); Z = A.Zbior()
    for v, t, k in W:
        n = A.grad(v, .006, False) if k == 0 else A.grad(v); z0 = np.abs(v[:, 2]) < 1e-4; n[z0, 2] = 0; n /= np.linalg.norm(n, axis=1, keepdims=True); q = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
        if ((q * n[t].sum(1)).sum(1) < 0).mean() > .5: t = t[:, ::-1]
        Z.dodaj(v, n, k, t)
    q = np.concatenate([v[t] for v, t, k in W]); A.SIATKA += [q[:, 0], q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]]; n1 = sum(map(len, Z.t)); wspolne(Z, c); c.dod(Z, c); C = A.Zbior()
    if hasattr(c, 'napisy'): c.napisy(C, c)
    a = pak(Z); b = pak(C) if C.v else None; open('/home/user/autoszkola/js/auta/%s.js' % nazwa, 'w').write("/* siatka z narzedzia/auta_sdf.py: połowa nadwozia i napisy */\n(window.AUTA_DANE = window.AUTA_DANE || {}).%s = %s;\n" % (nazwa, json.dumps({'a': a, 'b': b} if b else {'a': a})))
    print(nazwa, 'trójkąty: bryła', n1, 'razem', a[1], 'wierzchołki', a[0], 'napisy', b[1] if b else 0)


if __name__ == '__main__':
    import os; os.makedirs('/home/user/autoszkola/js/auta', exist_ok=True); zbuduj(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else .02, int(sys.argv[3]) if len(sys.argv) > 3 else 7000)
