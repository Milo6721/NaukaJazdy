#!/usr/bin/env python3
"""Model srebrnego SUV-a: gładka bryła z pola odległości, wycięte szyby, lampy i wloty.
Wynik: js/suv-dane.js (pół auta, druga połowa to odbicie w grze). Przód auta patrzy w +x, y do góry, z w bok."""
import base64, sys, numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
import pyfqmr, shapely, shapely.affinity
from shapely.geometry import Polygon, LineString, Point
from matplotlib.path import Path as _P  # szybkie "czy w środku"

OS_P, OS_T, R_K = 1.535, -1.36, .385
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
gs = lambda x, m, s: np.exp(-((x - m) / s) ** 2)
def smax(a, b, k): h = np.maximum(k - np.abs(a - b), 0); return np.maximum(a, b) + h * h / (4 * k)
def smin(a, b, k): return -smax(-a, -b, k)
def krzywa(p, n=12, zam=False):
    """gładka linia przez punkty (Catmull-Rom); punkt z trzecią liczbą 1 jest ostrym rogiem"""
    q = [np.array(a[:2], float) for a in p]; o = []; N = len(q); L = N if zam else N - 1; r = [len(a) > 2 for a in p]
    for i in range(L):
        a, b = q[i], q[(i + 1) % N]; p0 = q[(i - 1) % N] if (zam or i) else a; p3 = q[(i + 2) % N] if (zam or i + 2 < N) else b
        l = np.linalg.norm(b - a); ma = (b - p0); mb = (p3 - a); la, lb = np.linalg.norm(a - p0), np.linalg.norm(p3 - b)
        ta = (b - a) if r[i] or la < 1e-9 else ma / (la + l) * l; tb = (b - a) if r[(i + 1) % N] or lb < 1e-9 else mb / (lb + l) * l
        for j in range(n): t = j / n; o.append((2*t**3-3*t*t+1)*a + (t**3-2*t*t+t)*ta + (-2*t**3+3*t*t)*b + (t**3-t*t)*tb)
    if not zam: o.append(q[-1])
    return np.array(o)
def sd(P, x, y):
    """odległość ze znakiem od wielokąta (w środku ujemna)"""
    x = np.asarray(x, float); s = x.shape; X = np.stack([x.ravel(), np.asarray(y, float).ravel()], 1); d = np.full(len(X), 1e9)
    for a, b in zip(P, np.roll(P, -1, 0)):
        e = b - a; L = e @ e
        if L < 1e-14: continue
        t = np.clip(((X - a) @ e) / L, 0, 1); d = np.minimum(d, np.hypot(X[:, 0] - a[0] - t * e[0], X[:, 1] - a[1] - t * e[1]))
    return (np.where(_P(np.vstack([P, P[:1]])).contains_points(X), -d, d)).reshape(s)
class Pole:
    """wielokąt policzony na gęstej siatce, lekko rozmyty, więc narożniki są obłe"""
    H = .005
    def __init__(s, P, roz): 
        s.x0, s.y0 = P.min(0) - .5; n = np.ceil((P.max(0) + .5 - [s.x0, s.y0]) / s.H).astype(int) + 1; X, Y = np.meshgrid(np.arange(n[0]) * s.H + s.x0, np.arange(n[1]) * s.H + s.y0, indexing='ij'); s.t = gaussian_filter(sd(P, X, Y), roz / s.H)
    def __call__(s, x, y): return map_coordinates(s.t, [(x - s.x0) / s.H, (y - s.y0) / s.H], order=1, mode='nearest')

# ---------- obrysy z boku ----------
DOL = krzywa([(2.30, .25), (2.43, .33), (2.465, .47), (2.462, .62), (2.435, .75), (2.37, .855), (2.22, .945), (1.95, 1.022), (1.6, 1.082), (1.25, 1.12), (.9, 1.125), (0, 1.13), (-.9, 1.165), (-1.6, 1.175), (-2.05, 1.15), (-2.28, 1.10), (-2.365, 1.045), (-2.385, .96), (-2.39, .85), (-2.435, .74), (-2.465, .62), (-2.45, .46), (-2.38, .33), (-2.2, .26, 1), (2.2, .235, 1)], 10, True)
GORA = krzywa([(1.27, 1.03, 1), (1.12, 1.125), (.86, 1.29), (.55, 1.465), (.28, 1.582), (0, 1.648), (-.4, 1.692), (-.85, 1.692), (-1.3, 1.663), (-1.7, 1.608), (-2.0, 1.552), (-2.15, 1.512, 1), (-2.11, 1.478, 1), (-1.99, 1.468, 1), (-2.10, 1.36), (-2.215, 1.21), (-2.285, 1.09, 1), (-2.2, .9, 1), (1.2, .9, 1)], 10, True)
pD, pG = Pole(DOL, .018), Pole(GORA, .009)
_wy = PchipInterpolator([.1, .24, .32, .45, .58, .72, .86, .95, 1.04, 1.12, 1.3], [-.12, -.085, -.045, -.022, -.008, 0, -.004, -.016, -.042, -.08, -.2])
_yy = np.linspace(-.1, 1.5, 801); _ww = gaussian_filter(_wy(np.clip(_yy, .1, 1.3)), 32); wyj = lambda y: np.interp(y, _yy, _ww)
def szer(x, y):
    w = .928 - .11 * ss(1.5, 2.5, x) ** 1.3 - .10 * ss(-1.5, -2.5, x) ** 1.2 + wyj(np.clip(y, .1, 1.3))
    w = w + .048 * gs(x, OS_P, .46) * gs(y, .70, .34) + .056 * gs(x, OS_T, .52) * gs(y, .76, .36)            # błotniki
    return w - .014 * gs(y, .50, .10) * ss(1.15, .8, x) * ss(-1.0, -.65, x) + .010 * gs(y, .335, .05) * ss(1.2, 1, x) * ss(-1.0, -.8, x)  # wklęsłe drzwi, próg
def nadkola(x, y, z):
    r1 = np.minimum(np.hypot(x - OS_P, y - R_K), np.hypot(x - OS_T, y - R_K)); return r1
def bryla(x, y, z, wciecia=True):
    z = np.abs(z); q = z / .9; prz, tyl = ss(.4, 1.7, x), ss(-.7, -1.9, x)
    xd = x + prz * (.27 * q ** 2.6 + .035 * q ** 2) - tyl * (.20 * q ** 2.8 + .02 * q ** 2)
    maska = ss(.95, 1.25, x) * (.020 * gs(z, .70, .13) - .010 * gs(z, .50, .10) + .010 * gs(z, .30, .07)) * ss(2.42, 2.1, x)
    a = pD(xd, y + .045 * q ** 2 * (1 - .55 * prz) - maska); b = (z - szer(x, y)) * .96; d = smax(a, b, .11)
    rl = nadkola(x, y, z); d = d - .013 * ss(.512, .478, rl) * ss(.40, .43, rl) * ss(.6, .8, z)                  # wargi nadkoli
    # kabina
    xg = x + ss(-.1, .8, x) * .20 * z ** 2 - ss(-1.2, -2, x) * .13 * z ** 2; gw = PchipInterpolator([-2.6, -2.1, -1.5, -.8, 0, .7, 1.3], [.70, .735, .80, .842, .852, .845, .80])(np.clip(x, -2.6, 1.3)); g = smax(pG(xg, y + .055 * (z / .7) ** 2), (z - gw + .50 * (y - 1.12) + .10 * np.clip(y - 1.3, 0, 1) ** 2) * .89, .13)
    d = smin(d, g, .045)
    if not wciecia: return d
    # wnęki kół
    k = np.maximum(rl - .432, .60 - z); d = smax(d, -k, .007)
    # wloty z przodu, wnęka tablicy i dyfuzor z tyłu
    for P, x0, gl in WNEKI: d = smax(d, -np.maximum(P(z, y), (x0 - xd if gl > 0 else xd + x0)), .006)
    return d
KR_S = krzywa([(0, .635, 1), (.30, .632), (.585, .622, 1), (.605, .56), (.585, .405, 1), (.30, .392), (0, .388, 1), (-.3, .392, 1), (-.3, .632, 1)], 6, True)       # środkowa atrapa
KR_B = krzywa([(.665, .618, 1), (.80, .628), (.875, .60), (.885, .50), (.855, .425), (.80, .405), (.70, .418, 1), (.672, .50)], 8, True)             # boczne wloty
PAS_G = krzywa([(-.3, .672, 1), (0, .672), (.5, .668), (.80, .648), (.86, .632), (.80, .634), (.5, .650), (0, .655), (-.3, .655, 1)], 6, True)          # czarna szczelina pod maską
DYF = krzywa([(-.3, .40, 1), (.5, .40), (.66, .385), (.72, .30, 1), (.70, .20, 1), (-.3, .20, 1)], 6, True)
mniej = lambda P, o: np.array(Polygon(P).buffer(-o).exterior.coords)[:-1]            # krawędź cięcia chowa się pod ramką
WNEKI = [(Pole(mniej(KR_S, .009), .004), 2.395, 1), (Pole(mniej(KR_B, .010), .004), 2.29, 1), (Pole(DYF, .004), 2.33, -1)]

# ---------- siatka ----------
h = float(sys.argv[1]) if len(sys.argv) > 1 and __name__ == '__main__' else .016
ZAKRES = [2.56, 1.76]  # największe x i y, jakie obejmuje siatka
def gestosc():
    X, Y, Z = np.arange(-ZAKRES[0], ZAKRES[0], h), np.arange(.18, ZAKRES[1], h), np.arange(-2 * h, 1.06, h); F = np.empty((len(X), len(Y), len(Z)), np.float32)
    for i, x in enumerate(X): y, z = np.meshgrid(Y, Z, indexing='ij'); F[i] = bryla(np.full_like(y, x), y, z)
    return F, np.array([X[0], Y[0], Z[0]])
def grad(p, e=.0025, w=True):
    g = np.stack([bryla(*(p + np.eye(3)[i] * e).T, w) - bryla(*(p - np.eye(3)[i] * e).T, w) for i in range(3)], 1); return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-12)
def dociagnij(p, n=3, z0=None):
    for _ in range(n):
        g = grad(p); f = bryla(*p.T); 
        if z0 is not None: g[z0, 2] = 0
        p = p - np.clip(f, -.02, .02)[:, None] * g
        if z0 is not None: p[z0, 2] = 0
    return p
def tnij(V, T, g):
    """rozcina trójkąty wzdłuż linii g = 0; zwraca siatkę i znak każdego trójkąta"""
    g = np.where(np.abs(g) < 1e-6, 1e-6, g); s = g[T] > 0; m = s.all(1) | (~s).all(1); O = [T[m]]; Zn = [s[m][:, 0]]; V = list(V); E = {}; D = []; W = []
    def sr(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in E: t = g[k[0]] / (g[k[0]] - g[k[1]]); E[k] = len(V); V.append(V[k[0]] * (1 - t) + V[k[1]] * t)
        return E[k]
    for t, q in zip(T[~m], s[~m]):
        i = int(np.argmax(q)) if q.sum() == 1 else int(np.argmin(q)); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; u, w = sr(a, b), sr(a, c); D += [(a, u, w), (u, b, c), (u, c, w)]; z = q.sum() == 1; W += [z, not z, not z]
    return np.array(V), np.vstack(O + [np.array(D, int).reshape(-1, 3)]), np.concatenate(Zn + [np.array(W, bool)])

# ---------- obszary: szyby, lampy ----------
OKNO = krzywa([(.865, 1.130, 1), (.5, 1.130), (0, 1.142), (-.8, 1.170), (-1.45, 1.198), (-1.68, 1.222), (-1.765, 1.280), (-1.735, 1.355), (-1.58, 1.445), (-1.32, 1.518), (-.95, 1.568), (-.5, 1.588), (-.1, 1.570), (.17, 1.508), (.41, 1.404), (.645, 1.272)], 10, True)
def ob_okno(p): x, y, z = p.T; return np.maximum(sd(OKNO, x, y), .45 - z)
SZ_P = krzywa([(-.3, 1.135, 1), (.3, 1.135), (.62, 1.135), (.725, 1.165), (.715, 1.25), (.655, 1.40), (.590, 1.525), (.54, 1.572), (.3, 1.592), (-.3, 1.597, 1)], 8, True)
def ob_szybaP(p): x, y, z = p.T; return np.maximum(sd(SZ_P, z, y), .15 - x)
SZ_T = krzywa([(-.3, 1.135, 1), (.45, 1.142), (.585, 1.165), (.625, 1.215), (.60, 1.34), (.565, 1.462, 1), (-.3, 1.472, 1)], 8, True)
def ob_szybaT(p): x, y, z = p.T; return np.maximum(sd(SZ_T, z, y), x + 1.90)
# czarne policzki po bokach tylnej szyby, szersze przy spojlerze
def ob_ramaT(p): x, y, z = p.T; return np.maximum(sd(SZ_T, z, y) - .012 - .062 * ss(1.24, 1.46, y), x + 1.90)
# reflektor: rzut z ukosa (przód-bok), u rośnie do tyłu auta
_a = np.radians(52); LU, LN = np.array([-np.sin(_a), 0, np.cos(_a)]), np.array([np.cos(_a), 0, np.sin(_a)])
LC = np.array([2.13, .80, .74])
REFL = krzywa([(-.235, -.055), (-.215, -.095), (-.12, -.118), (.05, -.112), (.18, -.080), (.265, -.015), (.285, .05), (.250, .098), (.16, .118), (.04, .100), (-.10, .045), (-.20, -.01)], 10, True) * [1.10, 1.12]
def lamp_uv(p): d = p - LC; return d @ LU, d[:, 1]
def ob_refl(p): u, v = lamp_uv(p); return np.maximum(sd(REFL, u, v), .5 - (p @ LN - LC @ LN) - .75)
# tył: czarna listwa przez całą szerokość, na boku schodzi w ostrze
def yl(x): return .925 + .030 * ss(-2.33, -2.0, x)
def ob_listwa(p): x, y, z = p.T; t = np.clip((-1.985 - x) / .30, 0, 1) ** .75; return np.maximum(np.abs(y - yl(x)) - .064 * t, x + 1.985)
def ob_szkloL(p): x, y, z = p.T; t = np.clip((-2.03 - x) / .26, 0, 1) ** .8; return np.maximum(np.maximum(np.abs(y - yl(x)) - .050 * t, x + 2.03), .665 - z)
def ob_czerw(p): x, y, z = p.T; t = np.clip((-2.09 - x) / .2, 0, 1) ** .7; return np.maximum(np.abs(y - yl(x) - .010) - .024 * t, x + 2.09)
def wn(P, x0, zn):
    def f(p): x, y, z = p.T; return np.maximum(sd(P, z, y) - .003, (x0 - x) * zn)
    return f
def ob_dol(p): x, y, z = p.T; return y - (.30 + .02 * ss(1.6, 2.3, x) - .0 * x)       # czarny dół progów i zderzaków
def ob_wneka(p): x, y, z = p.T; return np.maximum(np.maximum(bryla(x, y, z, False) + .004, np.minimum(np.abs(x - OS_P), np.abs(x - OS_T)) - .5), .3 - z)
def wglab(zn, y0, y1):
    def f(p): x, y, z = p.T; return np.maximum(np.maximum(bryla(x, y, z, False) + .003, 1.95 - x * zn), np.maximum(y0 - y, y - y1))
    return f
KOLORY = ['lakier', 'szyba', 'czarny', 'reflektor', 'czerwony', 'klosz', 'chrom', 'mat', 'atrapa', 'srebro']
# pierścień wokół kół zostaje gęsty, żeby wargi nadkoli były gładkie; na końcu dostaje kolor lakieru
def ob_warga(p): x, y, z = p.T; return np.maximum(nadkola(x, y, z) - .545, .62 - z)
OBSZARY = [(ob_warga, 10), (ob_okno, 1), (ob_szybaP, 1), (ob_ramaT, 2), (ob_szybaT, 1), (ob_refl, 3), (ob_listwa, 2), (ob_szkloL, 5), (ob_czerw, 4), (ob_dol, 7), (wn(PAS_G, 2.0, 1), 2), (wglab(1, .3, .7), 8), (wglab(-1, .1, .5), 7), (ob_wneka, 7)]

def bryla_auta(ile):
    F, o = gestosc(); V, T, _, _ = marching_cubes(F, 0, spacing=(h, h, h)); V = V.astype(float) + o
    # przytnij do z >= 0
    V, T, s = tnij(V, T, V[:, 2]); T = T[s]; u, inv = np.unique(T, return_inverse=True); V = V[u]; T = inv.reshape(-1, 3); z0 = V[:, 2] < 1e-4; V[z0, 2] = 0; V = dociagnij(V, 3, z0)
    kol = np.zeros(len(T), int)
    for f, k in OBSZARY:
        idV = f(V)
        V2, T2, s2 = tnij_k(V, T, idV, kol); V, T, kol, s = V2, T2[0], T2[1], s2; kol = np.where(s, kol, k)
        z0 = V[:, 2] < 1e-5
    zm = kol; W = []
    pole = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1); A = pole.sum()
    for c in np.unique(kol):
        t = T[kol == c]; u, inv = np.unique(t, return_inverse=True); v, t = V[u], inv.reshape(-1, 3); m = pyfqmr.Simplify(); m.setMesh(v, t); cel = max(60, int(ile * pole[kol == c].sum() / A)); cel = int(cel * {10: 2.6, 0: 2.1, 1: .55, 7: .5, 8: 1.2, 3: 1.6}.get(c, 1)); m.simplify_mesh(target_count=cel, aggressiveness=4, preserve_border=True, verbose=0); v, t, _ = m.getMesh(); W.append((v, t.astype(int), 0 if c == 10 else c))
    return W
def tnij_k(V, T, g, kol):
    g = np.where(np.abs(g) < 1e-6, 1e-6, g); s = g[T] > 0; m = s.all(1) | (~s).all(1); lV = list(V); E = {}; D, W, K = [], [], []
    def sr(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in E: t = g[k[0]] / (g[k[0]] - g[k[1]]); E[k] = len(lV); lV.append(lV[k[0]] * (1 - t) + lV[k[1]] * t)
        return E[k]
    for t, q, c in zip(T[~m], s[~m], kol[~m]):
        i = int(np.argmax(q)) if q.sum() == 1 else int(np.argmin(q)); a, b, d = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; u, w = sr(a, b), sr(a, d); D += [(a, u, w), (u, b, d), (u, d, w)]; z = q.sum() == 1; W += [z, not z, not z]; K += [c] * 3
    return np.array(lV), (np.vstack([T[m], np.array(D, int).reshape(-1, 3)]), np.concatenate([kol[m], np.array(K, int)])), np.concatenate([s[m][:, 0], np.array(W, bool)])

# ---------- dodatki ----------
class Zbior:
    def __init__(s): s.v, s.n, s.k, s.t, s.il = [], [], [], [], 0
    def dodaj(s, v, n, k, t): s.v.append(v); s.n.append(n); s.k.append(np.full(len(v), k)); s.t.append(np.asarray(t, int) + s.il); s.il += len(v)
    def plaskie(s, v, t, k):
        v = np.asarray(v, float); t = np.asarray(t, int); q = v[t].reshape(-1, 3); n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; s.dodaj(q, np.repeat(n, 3, 0), k, np.arange(len(q)).reshape(-1, 3))
def rzut(p, kier, pelna=False):
    """marsz punktów wzdłuż kierunku aż do powierzchni"""
    p = np.array(p, float); k = np.asarray(kier, float); k = k / np.linalg.norm(k, axis=-1, keepdims=True); 
    for _ in range(80): p = p + np.clip(bryla(*p.T, not pelna), -.05, .08)[:, None] * .7 * k
    return p
SIATKA = []
def na_siatke(L, N):
    """punkty przesunięte wzdłuż normalnej na prawdziwe trójkąty nadwozia, żeby linie nigdzie nie znikały"""
    A, E1, E2 = SIATKA; o = L + N * .03; w = np.full(len(L), 1e9); e = 1e-9
    for i, (p, d) in enumerate(zip(o, -N)):
        m = np.abs(A - p).max(1) < .30; a, u, v = A[m], E1[m], E2[m]; q = np.cross(d, v); det = (u * q).sum(1); ok = np.abs(det) > 1e-12; det = np.where(ok, det, 1); T = p - a; b = (T * q).sum(1) / det; r_ = np.cross(T, u); c = r_ @ d / det; t = (v * r_).sum(1) / det; ok &= (b > -1e-3) & (c > -1e-3) & (b + c < 1.001) & (t > 0) & (t < .06)
        if ok.any(): w[i] = t[ok].min()
    w = np.where(w > 1, .03, w); return o - N * w[:, None]
def wstega(Z, L, szer_, wys, kol, zam=False, zwez=False, pel=False):
    """listwa leżąca na powierzchni: L to punkty, szer_ szerokość, wys grubość"""
    N = grad(L, .006, False) if pel else grad(L); L = L if pel else na_siatke(L, N); n = len(L); st = (np.roll(L, -1, 0) - np.roll(L, 1, 0)); 
    if not zam: st[0] = L[1] - L[0]; st[-1] = L[-1] - L[-2]
    st /= np.linalg.norm(st, axis=1, keepdims=True) + 1e-12; B = np.cross(N, st); w = np.full(n, szer_ / 2) if np.isscalar(szer_) else np.asarray(szer_) / 2
    if zwez: w = w * np.minimum(1, np.minimum(np.arange(n), n - 1 - np.arange(n)) / 3 + .15)
    P = [L + B * w[:, None] - N * .004, L + B * w[:, None] * .82 + N * wys, L - B * w[:, None] * .82 + N * wys, L - B * w[:, None] - N * .004]; NN = [B * .8 + N * .6, B * .25 + N, -B * .25 + N, -B * .8 + N * .6]; NN = [a / np.linalg.norm(a, axis=1, keepdims=True) for a in NN]
    t = []; m = n if zam else n - 1
    for j in range(3):
        for i in range(m): a, b = j * n + i, j * n + (i + 1) % n; c, d = a + n, b + n; t += [(a, b, d), (a, d, c)]
    v, nn, t = np.vstack(P), np.vstack(NN), np.array(t); q = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); zle = (q * nn[t[:, 0]]).sum(1) < 0; t[zle] = t[zle][:, ::-1]; Z.dodaj(v, nn, kol, t)
def bok(P, z=1.3): P = np.asarray(P); return rzut(np.column_stack([P[:, 0], P[:, 1], np.full(len(P), z)]), [0, 0, -1])
def rura(Z, L, r, kol, n=8, sc=(1, 1), konce=True):
    L = np.asarray(L, float); st = np.gradient(L, axis=0); st /= np.linalg.norm(st, axis=1, keepdims=True); g = np.array([0, 1, 0.]); v, nn, t = [], [], []; r = np.full(len(L), r) if np.isscalar(r) else np.asarray(r)
    for p, s, q in zip(L, st, r):
        a = np.cross(s, g if abs(s[1]) < .95 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(a, s)
        for i in range(n): f = i / n * 2 * np.pi; d = a * np.cos(f) * sc[0] + b * np.sin(f) * sc[1]; v.append(p + d * q); m = a * np.cos(f) / sc[0] + b * np.sin(f) / sc[1]; nn.append(m / np.linalg.norm(m))
    for i in range(len(L) - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; t += [(a, b, b + n), (a, b + n, a + n)]
    if konce:
        for q in (0, len(L) - 1): 
            for j in range(1, n - 1): t.append((q * n, q * n + j, q * n + j + 1))
    v, nn, t = np.array(v), np.array(nn), np.array(t); q = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); zle = (q * nn[t].sum(1)).sum(1) < 0; t[zle] = t[zle][:, ::-1]; Z.dodaj(v, nn, kol, t)
def elipsoida(Z, c, r, kol, f=lambda p: p, n=20, m=12, ex=2.0):
    """zaokrąglona bryła (superelipsoida) po przekształceniu f"""
    pot = lambda a: np.sign(a) * np.abs(a) ** (2 / ex); u = np.linspace(0, 2 * np.pi, n, endpoint=False); w = np.linspace(-np.pi / 2, np.pi / 2, m); P = np.array([[pot(np.cos(b)) * pot(np.cos(a)) * r[0], pot(np.sin(b)) * r[1], pot(np.cos(b)) * pot(np.sin(a)) * r[2]] for b in w for a in u]); P = f(P) + np.array(c); t = []
    for i in range(m - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; t += [(a, b, b + n), (a, b + n, a + n)]
    t = np.array(t); q = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); zle = (q * (P[t].mean(1) - P.mean(0))).sum(1) < 0; t[zle] = t[zle][:, ::-1]; q[zle] *= -1; nn = np.zeros_like(P); [np.add.at(nn, t[:, i], q) for i in range(3)]
    for i in (0, m - 1): nn[i * n:(i + 1) * n] = nn[i * n:(i + 1) * n].mean(0)
    Z.dodaj(P, nn / (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12), kol, t)
def wytlocz(Z, w, f, kol, gr):
    """płaski kształt (shapely) z grubością gr; f(u, v, g) daje punkt w aucie"""
    # z przodu auta u i v są odbite: kształt odwraca się tak, żeby zawsze było go widać z zewnątrz
    p = w.representative_point(); P = f(np.array([p.x, p.x + .004, p.x, p.x]), np.array([p.y, p.y, p.y + .004, p.y]), np.array([0, 0, 0, .004])); lustro = np.cross(P[1] - P[0], P[2] - P[0]) @ (P[3] - P[0]) < 0
    for q in getattr(w, 'geoms', [w]):
        tr = [g for g in shapely.constrained_delaunay_triangles(q).geoms]; v, t = [], []
        for g in tr: c = np.array(g.exterior.coords)[:3]; c = c if (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) > (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]) else c[::-1]; t.append(len(v) + np.arange(3)); v += list(c)
        v = np.array(v); t = np.array(t); Z.plaskie(f(v[:, 0], v[:, 1], np.full(len(v), gr)), t[:, ::-1] if lustro else t, kol)
        for r in [q.exterior, *q.interiors]:
            c = np.array(r.coords); a, b = c[:-1], c[1:]; n = len(a); P = np.vstack([f(a[:, 0], a[:, 1], np.zeros(n)), f(b[:, 0], b[:, 1], np.zeros(n)), f(b[:, 0], b[:, 1], np.full(n, gr)), f(a[:, 0], a[:, 1], np.full(n, gr))]); i = np.arange(n); t = np.vstack([np.column_stack([i, i + n, i + 2 * n]), np.column_stack([i, i + 2 * n, i + 3 * n])]); t = t if r.is_ccw != lustro else t[:, ::-1]; Z.plaskie(P, t, kol)

def dodatki(Z):
    lin = lambda *p, n=10: krzywa(p, n)
    # szczeliny drzwi, maski, klapy, klapka ładowania
    S = lambda P, w=.0048: wstega(Z, bok(P), w, .0022, 2)
    S(lin((1.02, 1.105), (1.015, .98), (.985, .80), (.955, .60), (.93, .42), (.92, .345)))
    S(lin((-.150, 1.128), (-.155, .9), (-.150, .6), (-.14, .345)))
    S(lin((-1.10, 1.172), (-1.085, 1.05), (-1.0, .95), (-.93, .82), (-.905, .74)))
    S(lin((-.862, .60), (-.845, .50), (-.835, .40), (-.83, .345))); S(lin((.92, .345), (.4, .338), (-.83, .345)))
    S(lin((1.985, .665), (2.02, .69), (2.10, .705)), .0045); S(lin((-1.88, .665), (-2.0, .70), (-2.16, .735)), .0045)
    kl = krzywa([(-1.33 + .115 * np.sign(np.cos(a)) * abs(np.cos(a)) ** .62, 1.005 + .083 * np.sign(np.sin(a)) * abs(np.sin(a)) ** .62) for a in np.linspace(0, 2 * np.pi, 28, endpoint=False)], 2, True); wstega(Z, bok(kl), .0042, .0022, 2, True)
    g = lin((1.18, .795), (1.45, .815), (1.75, .795), (2.0, .725), (2.14, .62), (2.245, .47), (2.325, .30), (2.362, .14), (2.372, 0), (2.362, -.14), n=12); g = g[g[:, 1] > -1e-6]; g[-1, 1] = 0; wstega(Z, rzut(np.column_stack([g[:, 0], np.full(len(g), 1.6), g[:, 1]]), [0, -1, 0]), .0055, .0022, 2)
    # klapa bagażnika: szczelina od szyby w dół przez zderzak
    g = lin((.665, 1.12), (.70, 1.04), (.705, .99)); wstega(Z, rzut(np.column_stack([np.full(len(g), -2.7), g[:, 1], g[:, 0]]), [1, 0, 0]), .0050, .0022, 2); g = lin((.70, .86), (.695, .80), (.66, .735), (.60, .70), (.3, .690), (0, .688)); wstega(Z, rzut(np.column_stack([np.full(len(g), -2.7), g[:, 1], g[:, 0]]), [1, 0, 0]), .0050, .0022, 2)
    # srebrna ramka szyb i czarne słupki
    r = krzywa([tuple(p) for p in Polygon(OKNO).buffer(.004).exterior.coords[:-1:3]], 2, True); b = bok(r); dl = np.ones(len(b)); wstega(Z, b, .015, .005, 6, True)
    for a, c, w in [((-.118, 1.145), (-.205, 1.578), .085), ((-1.062, 1.18), (-1.135, 1.545), .036), ((.50, 1.130), (.44, 1.388), .022)]: t = np.linspace(0, 1, 14)[:, None]; wstega(Z, bok(np.array(a) * (1 - t) + np.array(c) * t), w, .003, 2)
    # szeroka, gładka warga nadkoli w kolorze auta
    for ox in (OS_P, OS_T):
        a = np.linspace(np.radians(-22), np.radians(202), 90); r = .4535; q = np.column_stack([ox + np.cos(a) * r, R_K + np.sin(a) * r, np.full(90, 1.3)]); q = q[q[:, 1] > .262]; wstega(Z, rzut(q, [0, 0, -1], True), .050, .006, 0, pel=True)
    # czarne, gładkie ramki wlotów z przodu
    for P, zam in ((KR_S, False), (KR_B, True)):
        q = np.array(Polygon(P).buffer(-.004).exterior.coords)[:-1]
        if not zam: q = q[np.argsort(np.unwrap(np.arctan2(q[:, 1] - .51, q[:, 0])))]; q = q[q[:, 0] > 0]; q = q[np.argsort(np.arctan2(q[:, 1] - .51, q[:, 0]))]; q = np.vstack([[0, q[0, 1]], q, [0, q[-1, 1]]])
        wstega(Z, rzut(np.column_stack([np.full(len(q), 2.9), q[:, 1], q[:, 0]]), [-1, 0, 0], True), .020, .003, 2, zam, pel=True)
    # klamki
    for x, y in [(.045, 1.0), (-.98, 1.035)]:
        c = bok([(x, y)])[0]; elipsoida(Z, c + [0, 0, .012], (.112, .019, .018), 0, n=18, m=8, ex=2.6); elipsoida(Z, c + [.02, -.012, -.001], (.055, .020, .006), 2, n=14, m=6)
    # relingi
    t = np.linspace(0, 1, 26); xr = .12 - 1.72 * t; q = rzut(np.column_stack([xr, np.full(26, 2.0), .625 - .055 * t ** 2]), [0, -1, 0]); q[:, 1] += .034 * np.minimum(1, np.minimum(t, 1 - t) * 9) ** .6 - .004; rura(Z, q, .017, 9, 8, (1, .85))
    for i in (6, 19): rura(Z, [q[i] + [0, -.045, 0], q[i]], .016, 9, 6)
    # lusterko: obła obudowa w kolorze auta, czarny spód i stopka na drzwiach
    def lus(p): p = p.copy(); f = np.clip((p[:, 2] + .13) / .26, 0, 1); p[:, 1] *= 1 - .22 * f; p[:, 0] -= .055 * f + .10 * f * f; p[:, 0] = np.where(p[:, 0] < -.052 - .10 * f * f - .055 * f, -.052 - .10 * f * f - .055 * f, p[:, 0]); return p
    gor = lambda p: lus(np.column_stack([p[:, 0], np.maximum(p[:, 1], -.012), p[:, 2]])); c = np.array([.70, 1.170, 1.055]); elipsoida(Z, c, (.105, .083, .135), 0, gor, 30, 18, 2.35); elipsoida(Z, c, (.1005, .078, .131), 2, lus, 26, 14, 2.35); elipsoida(Z, c + [-.050, -.004, -.004], (.020, .066, .113), 9, lambda p: p - np.column_stack([.055 * np.clip((p[:, 2] + .13) / .26, 0, 1) + .10 * np.clip((p[:, 2] + .13) / .26, 0, 1) ** 2, 0 * p[:, 0], 0 * p[:, 0]]), 20, 8, 2.4)
    rura(Z, [[.70, 1.075, .885], [.705, 1.085, .93], [.70, 1.105, .985], [.685, 1.13, 1.03]], [.040, .034, .030, .030], 2, 10, (1.25, .62))
    # atrapa: poziome żebra, słupek w kolorze auta jest częścią zderzaka
    for y, w in [(.565, .588), (.487, .592)]: z = np.linspace(0, w, 16); x = rzut(np.column_stack([np.full(16, 2.9), np.full(16, y), z]), [-1, 0, 0], True)[:, 0] - .022; rura(Z, np.column_stack([x, np.full(16, y), z]), .017, 2, 6, (1.5, .75)); rura(Z, np.column_stack([x + .021, np.full(16, y - .003), z]), .0045, 9, 5)
    for y, a, b_ in [(.558, .684, .850), (.488, .686, .842)]: z = np.linspace(a, b_, 8); x = rzut(np.column_stack([np.full(8, 2.9), np.full(8, y), z]), [-1, 0, 0], True)[:, 0] - .040; rura(Z, np.column_stack([x, np.full(8, y), z]), .013, 2, 6, (1.6, .8)); rura(Z, np.column_stack([x + .018, np.full(8, y - .003), z]), .004, 9, 5)
    # dolna listwa przodu
    z = np.linspace(0, .80, 18); x = rzut(np.column_stack([np.full(18, 2.9), np.full(18, .31), z]), [-1, 0, 0])[:, 0]; rura(Z, np.column_stack([x - .020, np.full(18, .292), z]), .036, 7, 8, (1.0, .8))
    # reflektor: wnętrze z czterema kwadratami świateł i cienką linią
    def naL(u, v, g): u, v, g = map(np.asarray, (u, v, g)); p = LC + u[:, None] * LU + np.column_stack([0 * v, v, 0 * v]) + LN * .6; p = rzut(p, -LN); return p + grad(p) * (g[:, None] + .0012)
    for u, v in [(.035, .043), (.150, .050), (.030, -.030), (.145, -.022)]:
        k = shapely.affinity.skew(Point(u, v).buffer(.030, cap_style=3).buffer(.010), 14); k = shapely.affinity.scale(k, 1.15, .72); wytlocz(Z, shapely.segmentize(k, .02), naL, 9, .0035); wytlocz(Z, shapely.segmentize(shapely.affinity.scale(k, .74, .66), .02), naL, 5, .0050)
    r = np.array(Polygon(REFL).exterior.coords[:-1:3]); wstega(Z, naL(r[:, 0], r[:, 1], 0 * r[:, 0]), .016, .0014, 2, True)
    # spojler: ciemne boki przy szybie, wycieraczka, trzecie światło
    z = np.linspace(0, .19, 6); x = rzut(np.column_stack([np.full(6, -2.7), np.full(6, 1.508), z]), [1, 0, 0])[:, 0]; rura(Z, np.column_stack([x + .002, np.full(6, 1.500), z]), .008, 4, 6, (1, .8))
    g = np.array([(.0, 1.150), (.10, 1.158), (.22, 1.168), (.36, 1.178)]); w = rzut(np.column_stack([np.full(4, -2.8), g[:, 1], g[:, 0]]), [1, 0, 0]); w[:, 0] -= .010; rura(Z, w, .009, 2, 6)
    # końcówki wydechu
    for z in (.50, .598): 
        t = np.linspace(-2.335, -2.21, 4); rura(Z, np.column_stack([t, np.full(4, .338), np.full(4, z)]), .044, 9, 16, (1, .9), False); rura(Z, np.column_stack([[-2.330, -2.320], [.338, .338], [z, z]]), .038, 2, 14, (1, .9))
    # wycieraczki przednie pominięte celowo: chowają się pod maską
def napis():
    """litery z grubych linii, jak na klapie: P O R S C H E"""
    w, hh, g = 1.18, 1.0, .20; L = lambda *p: LineString(p); e = g / 2; W = w - e; H = hh - e; r = .30
    o = lambda p, q=.0: LineString(p).buffer(e, cap_style=2, join_style=2)
    ob = Polygon([(e, e), (W, e), (W, H), (e, H)]).buffer(-r + 0).buffer(r); O = shapely.LinearRing(ob.exterior.coords).buffer(e)
    P = o([(e, 0), (e, hh)]).union(LineString(krzywa([(e, H, 1), (W - .22, H), (W, .72), (W - .22, .44), (e, .44, 1)], 8)).buffer(e, cap_style=2)); R = P.union(o([(.62, .44), (W + .02, 0)]).intersection(shapely.box(0, 0, w + .2, .5)))
    S = LineString(krzywa([(W + .02, H), (.32, H), (e, .75), (.32, .5), (W - .24, .5), (W, .27), (W - .24, e), (e - .04, e)], 8)).buffer(e, cap_style=2); C = LineString(krzywa([(W + .04, H), (.40, H), (e, .70), (e, .30), (.40, e), (W + .04, e)], 8)).buffer(e, cap_style=2)
    Hh = o([(e, 0), (e, hh)]).union(o([(W, 0), (W, hh)])).union(o([(e, .5), (W, .5)])); E_ = o([(e, 0), (e, hh)]).union(o([(e, H), (w, H)])).union(o([(e, .5), (w - .08, .5)])).union(o([(e, e), (w, e)]))
    x = 0; O_ = []
    for l in [P, O, R, S, C, Hh, E_]: O_.append(shapely.affinity.translate(l, x, 0)); x += w + .52
    return O_, x - .52

if __name__ == '__main__':
    W = bryla_auta(int(sys.argv[2]) if len(sys.argv) > 2 else 15000); Z = Zbior()
    for v, t, c in W:
        n = grad(v, .006, False) if c == 0 else grad(v); z0 = np.abs(v[:, 2]) < 1e-4; n[z0, 2] = 0; n /= np.linalg.norm(n, axis=1, keepdims=True); q = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); zle = (q * n[t].sum(1)).sum(1) < 0
        if zle.mean() > .5: t = t[:, ::-1]
        Z.dodaj(v, n, c, t)
    q = np.concatenate([v[t] for v, t, c in W]); SIATKA += [q[:, 0], q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]]; print('czarne nadkole', sum(1 for v, t, c in W if c == 7 for a in v[t].mean(1) if .7 < a[2] and np.hypot(a[0] - OS_P, a[1] - R_K) < .45))
    n1 = sum(map(len, Z.t)); dodatki(Z); n2 = sum(map(len, Z.t))
    C = Zbior(); l, sz = napis(); sk = .60 / sz
    def tyl(u, v, g): z = -.30 + np.asarray(u) * sk; y = .866 + np.asarray(v) * .036; p = rzut(np.column_stack([np.full(len(z), -2.8), np.full(len(z), .884), z]), [1, 0, 0]); return np.column_stack([p[:, 0] - .001 - np.asarray(g), y, z])
    for a in l: wytlocz(C, a.simplify(.01), tyl, 9, .008)
    def pak(Z):
        v, n, k, t = np.vstack(Z.v), np.vstack(Z.n), np.concatenate(Z.k), np.vstack(Z.t); k4 = np.column_stack([np.round(n * 127).astype(np.int8), k.astype(np.int8)]); return [len(v), len(t)] + [base64.b64encode(a.tobytes()).decode() for a in (np.round(v * 10000).astype('<i2'), k4, t.astype('<u2' if len(v) < 65536 else '<u4'))]
    a, b = pak(Z), pak(C); open('/home/user/autoszkola/js/suv-dane.js', 'w').write("/* siatka srebrnego SUV-a z narzedzia/auto_suv.py: połowa nadwozia i napis na klapie */\nconst SUV_DANE={a:%s,b:%s};\n" % tuple(__import__('json').dumps(q) for q in (a, b)))
    print('trójkąty: bryła', n1, 'dodatki', n2 - n1, 'napis', b[1], 'wierzchołki', a[0])
