#!/usr/bin/env python3
"""Auto z przyszłości MGS: jedna gładka linia od maski po tył, wielkie owalne szyby i zamknięty czarny przód.
Użycie: auto_mgs.py [siatka] [trójkąty]; wynik: js/auta/mgs.js (pół auta, druga połowa to odbicie).
Szyby (kolor 1) gra wycina i rysuje jako prawdziwe szkło, a klapki, koła i wnętrze powstają w js/mgs-auto.js."""
import sys, numpy as np, shapely
from shapely.geometry import Polygon, LineString, Point
import auto_suv as A, auta_sdf as B
from auto_suv import sd, Pole, ss, gs, smax, smin, rzut, wstega, bok, rura, wytlocz
from auta_sdf import Auto, K, wT, wP, zPrzodu, zGory

OKNO = K([(.955, .700), (.840, .865), (.600, .995), (.250, 1.075), (-.150, 1.095), (-.550, 1.050), (-.850, .945), (-.985, .790), (-.950, .610), (-.760, .475), (-.400, .405), (.100, .395), (.560, .430), (.860, .540)], 10)
SZP = K([(1.330, -.2, 1), (1.330, 0), (1.300, .20), (1.190, .40), (.960, .545), (.600, .605), (.150, .600), (-.250, .535), (-.520, .380), (-.640, .180), (-.665, 0), (-.665, -.2, 1)], 10)
PRZOD = K([(-.3, .655, 1), (.20, .652), (.45, .642), (.640, .612), (.735, .555), (.730, .465), (.640, .365), (.45, .312), (.20, .298), (-.3, .296, 1)], 8)
DYF = K([(-.3, .640, 1), (.40, .632), (.660, .590), (.770, .500), (.760, .380), (.690, .270, 1), (-.3, .240, 1)], 8)
POKLAD = K([(-.700, -.2, 1), (-.700, 0), (-.720, .28), (-.830, .50), (-1.100, .655), (-1.480, .700), (-1.800, .650), (-1.985, .500), (-2.050, .26), (-2.060, 0), (-2.060, -.2, 1)], 10)


class Mgs(Auto):
    def szer(s, x, y):
        w = .905 - .16 * ss(1.55, 2.5, x) ** 1.4 - .15 * ss(-1.5, -2.55, x) ** 1.3 + np.interp(y, s._yy, s._ww)
        w = w + .100 * gs(x, s.osP, .50) * gs(y, .60, .42) + .112 * gs(x, s.osT, .56) * gs(y, .64, .44)
        t = ss(s.osP - .30, s.osP - .85, x) * ss(s.osT + .30, s.osT + .85, x); return w - .060 * gs(y, .62, .22) * t + .020 * gs(y, .27, .06) * t

    def __call__(s, x, y, z, wciecia=True):
        z = np.abs(z); q = z / .95; p, t = ss(.4, 1.9, x), ss(-.7, -2.1, x)
        xd = x + p * (.34 * q ** 2.3 + .05 * q ** 2) - t * (.26 * q ** 2.5 + .03 * q ** 2)
        blot = .262 * gs(x, s.osP - .02, .58) * ss(.42, .80, z) + .090 * gs(x, s.osT, .70) * ss(.45, .82, z)          # błotniki wyrastają nad koła
        a = s.pD(xd, y + .205 * q ** 2.1 * ss(.35, .75, y) - blot); b = (z - s.szer(x, y)) * .92; d = smax(a, b, .23); rl = s.kola(x, y); R = s.R
        d = d - .012 * ss(R + .075, R + .045, rl) * ss(R + .005, R + .030, rl) * ss(.6, .8, z)
        # szyby boczne leżą w lekkim zagłębieniu, jak soczewka w oprawie
        o = s.pO(x, y); d = d + .020 * ss(.004, -.030, o) * ss(.40, .50, z)
        if not wciecia: return d
        d = smax(d, -np.maximum(rl - R - .030, .53 - z), .008)
        for P, x0, gl in s.wneki: d = smax(d, -np.maximum(P(z, y), (x0 - xd if gl > 0 else xd + x0)), .010)
        return d

    def pola(s):
        zam = lambda p: np.maximum(np.maximum(s(*p.T, False) + .004, np.minimum(np.abs(p[:, 0] - s.osP), np.abs(p[:, 0] - s.osT)) - s.R - .12), .3 - p[:, 2])
        return [(lambda p: np.maximum(s.kola(p[:, 0], p[:, 1]) - s.R - .11, .62 - p[:, 2]), 10), (lambda p: np.maximum(np.maximum(sd(OKNO, p[:, 0], p[:, 1]) - .030, .40 - p[:, 2]), 0 * p[:, 0] - 1), 2), (lambda p: np.maximum(sd(OKNO, p[:, 0], p[:, 1]), .40 - p[:, 2]), 1),
                (lambda p: np.maximum(sd(SZP, p[:, 0], p[:, 2]) - .018, .90 - p[:, 1]), 2), (lambda p: np.maximum(sd(SZP, p[:, 0], p[:, 2]), .90 - p[:, 1]), 1),
                (wP(PRZOD, 1.6), 2), (wT(DYF, 1.7), 2), (lambda p: np.maximum(np.maximum(s(*p.T, False) + .004, p[:, 0] + 1.9), p[:, 1] - .7), 7), (lambda p: p[:, 1] - .235, 7), (zam, 7)]


# ---------- własne litery i znak: cienkie kreski z przerwami ----------
def luk(cx, cy, r, a, b, n=12, k=1.0): t = np.radians(np.linspace(a, b, n)); return np.column_stack([cx + np.cos(t) * r, cy + np.sin(t) * r * k])
LIT = {'V': ([[(0, 1), (.36, 0), (.72, 1)]], .72), 'I': ([[(0, 0), (0, 1)]], 0), 'O': ([luk(.42, .5, .42, 0, 360, 30, 1.19)], .84), 'N': ([[(0, 0), (0, 1), (.66, 0), (.66, 1)]], .66),
       'S': ([[(.60, .90), (.50, 1), (.12, 1), (0, .88), (0, .64), (.12, .52), (.48, .52), (.60, .40), (.60, .12), (.48, 0), (.10, 0), (0, .10)]], .60),
       'M': ([[(0, 0), (0, .78), (.06, 1)], [(.10, 1), (.44, .30), (.78, 1)], [(.82, 1), (.88, .78), (.88, 0)]], .88), 'G': ([[(.70, .86), (.56, 1), (.14, 1), (0, .86), (0, .14), (.14, 0), (.56, 0), (.70, .14), (.70, .46), (.38, .46)]], .70)}
def slowo(t, wys, gr, odst, poch=.16):
    """napis z kresek o grubości gr; litery lekko pochylone i szeroko rozstawione"""
    x, g = 0, []
    for c in t: L, w = LIT[c]; g += [LineString([(x + a * wys + b * wys * poch, b * wys) for a, b in q]).buffer(gr / 2, cap_style='flat', join_style='round', quad_segs=2) for q in L]; x += w * wys + odst
    return shapely.union_all(g), x - odst
def znakMgs(Z, zn, y, r, kolo, lop, tlo):
    """okrągły znak marki: pierścień i wirnik z trzema łopatami"""
    p = zPrzodu([(0, y)], zn, 2.9, True)[0]; n = A.grad(p[None], .02, False)[0]; n[2] = 0; n /= np.linalg.norm(n); u = np.cross([0, 1, 0], n); u /= np.linalg.norm(u); w = np.cross(n, u); f = lambda a, b, g: p + np.outer(a, u) + np.outer(b, w) + np.outer(np.asarray(g) + .002, n)
    wytlocz(Z, Point(0, 0).buffer(r, 10).difference(Point(0, 0).buffer(r * .88, 10)), f, kolo, .007); 
    if tlo is not None: wytlocz(Z, Point(0, 0).buffer(r * .88, 10), f, tlo, .002)
    # trzy szerokie, zawinięte łopaty wirnika, takie same jak w znak() w js/mgs-auto.js
    B = [[(-4, -10), (-40, -44), (-30, -92), (14, -97)], [(14, -97), (48, -96), (74, -76), (84, -50)], [(84, -50), (52, -66), (20, -58), (12, -32)], [(12, -32), (8, -20), (4, -14), (-4, -10)]]
    t = np.linspace(0, 1, 8)[:-1, None]; q = np.vstack([(1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in np.array(B, float)]) * [1, -1] * r / 116
    for i in range(3):
        a = np.radians(-120 * i); wytlocz(Z, Polygon(q @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])).buffer(0), f, lop, .006)
def naKlapie(z0, y0):
    """litery stoją na tylnej klapie, czyta się je z tyłu"""
    def f(u, v, g): u, v, g = map(np.asarray, (u, v, g)); p = zPrzodu(np.column_stack([z0 + u, y0 + v]), -1); return p + A.grad(p) * (g[:, None] + .001)
    return f


def dodatki(Z, c):
    # cienkie szczeliny: ramka pokładu z klapkami, krawędź drzwi wokół okna
    q = POKLAD[(POKLAD[:, 1] >= 0)]; wstega(Z, zGory(q), .0060, .0016, 2)
    r = np.array(Polygon(OKNO).buffer(.004).exterior.coords[:-1:2]); wstega(Z, bok(r), .020, .009, 6, True)
    r = np.array(Polygon(OKNO).buffer(.066).exterior.coords[:-1:3]); wstega(Z, bok(r), .0045, .0016, 2, True)
    q = SZP[SZP[:, 1] >= 0]; wstega(Z, zGory(q), .012, .004, 2)
    # gładka krawędź nadkoli
    for ox in (c.osP, c.osT):
        a = np.linspace(np.radians(-24), np.radians(204), 100); r = c.R + .052; q = np.column_stack([ox + np.cos(a) * r, c.R + np.sin(a) * r, np.full(100, 1.4)]); q = q[q[:, 1] > .225]; wstega(Z, rzut(q, [0, 0, -1], True), .058, .005, 0, pel=True)
    # wąska biała listwa świetlna z przodu i czerwona z tyłu, obie na całą szerokość
    z = np.linspace(0, .790, 30); y = .668 - .030 * (z / .79) ** 3; wstega(Z, zPrzodu(np.column_stack([z, y]), 1, 2.9), .011, .007, 5, zwez=True)
    z = np.linspace(.60, .80, 9); y = np.linspace(.600, .530, 9); wstega(Z, zPrzodu(np.column_stack([z, y]), 1, 2.9), .008, .007, 5, zwez=True)
    z = np.linspace(0, .905, 34); y = .790 - .020 * (z / .9) ** 2.4; wstega(Z, zPrzodu(np.column_stack([z, y]), -1, 2.9), .016, .009, 4, zwez=True)
    # srebrna płetwa pod przodem, żebra dyfuzora i próg
    z = np.linspace(0, .80, 22); x = zPrzodu(np.column_stack([z, np.full(22, .285)]), 1, 2.9, True)[:, 0]; rura(Z, np.column_stack([x + .012, (.245 + .035 * (z / .8) ** 4), z]), np.linspace(.024, .012, 22), 0, 8, (2.2, .42))
    for zz in (.30, .44, .58, .69): t = np.linspace(0, 1, 7); y = .600 - .30 * t - .09 * (zz / .7) ** 4 * (1 - t); X = zPrzodu(np.column_stack([np.full(7, zz), y]), -1, 2.9, True)[:, 0]; rura(Z, np.column_stack([X + .075, y, np.full(7, zz)]), .0065, 2, 6, (1, 8))
    # kamery zamiast lusterek: małe krople na słupkach
    p = bok([(.86, .955)])[0]; A.elipsoida(Z, p + [0, .004, .020], (.075, .014, .026), 2, n=14, m=8, ex=2.2)
def napisy(C, c):
    g1, s1 = slowo('VISION', .058, .0078, .044); g2, s2 = slowo('MGS', .058, .0078, .052); y = .868; o = .125
    g = lambda z0: (lambda u, v, h: naKlapie(z0, y)(np.asarray(u), v, h))
    wytlocz(C, shapely.segmentize(g1, .02), g(-o - s1), 2, .003); wytlocz(C, shapely.segmentize(g2, .02), g(o), 2, .003)
    znakMgs(C, -1, y + .028, .068, 2, 2, None)
    znakMgs(C, 1, .578, .076, 5, 5, None)  # znaki są tutaj, bo druga połowa auta jest odbiciem pierwszej, a wirnik nie może się odbić


def auto():
    c = Mgs(osP=1.500, osT=-1.430, R=.430, L=2.42, W=.905, OKNO=OKNO, wy=([.1, .20, .30, .45, .62, .80, .95, 1.05, 1.15, 1.25, 1.4], [-.16, -.045, 0, -.012, -.030, -.055, -.105, -.170, -.270, -.420, -.60]),
        DOL=K([(2.18, .200), (2.33, .235), (2.395, .31), (2.415, .43), (2.405, .56), (2.350, .675), (2.22, .770), (1.95, .880), (1.55, 1.005), (1.10, 1.135), (.60, 1.230), (.10, 1.272), (-.40, 1.268), (-.90, 1.220), (-1.40, 1.130), (-1.85, 1.015), (-2.20, .900), (-2.385, .825), (-2.435, .790), (-2.415, .755), (-2.340, .690), (-2.270, .560), (-2.230, .420), (-2.170, .290), (-2.05, .215, 1), (2.05, .190, 1)]),
        GORA=K([(.3, .5, 1), (.3, .6, 1), (-.3, .6, 1), (-.3, .5, 1)]), wneki=[(Pole(A.mniej(DYF, .010), .012), 2.18, -1)], dod=dodatki, napisy=napisy)
    c.pO = Pole(OKNO, .010); return c


B.AUTA['mgs'] = auto; B.wspolne = lambda Z, c: None
if __name__ == '__main__': B.zbuduj('mgs', float(sys.argv[1]) if len(sys.argv) > 1 else .02, int(sys.argv[2]) if len(sys.argv) > 2 else 5200)
