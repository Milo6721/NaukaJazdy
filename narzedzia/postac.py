#!/usr/bin/env python3
"""Składa postać gracza (js/postac-dane.js) z wolnych zasobów.

Ciało, twarz, ubranie, włosy, buty i tekstury: MakeHuman, licencja CC0 1.0.
Ruch: nagrania ludzi z CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), do dowolnego użytku.

Użycie: python3 narzedzia/postac.py KATALOG
W katalogu: dane/ (base.obj, default.mhskel, default_weights.mhw), targets.npz, sys/ (paczka zasobów MakeHuman) i bvh/.
"""
import sys, json, base64, io, math
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy.spatial.transform import Rotation as Rot, Slerp
from scipy import ndimage

K = sys.argv[1].rstrip('/') + '/'
WY = sys.argv[2] if len(sys.argv) > 2 else 'js/postac-dane.js'
TG = np.load(K + 'targets.npz')
SYS = K + 'sys/'
WZROST = 1.80

# ---------------------------------------------------------------- budowa ciała
CEL = [
    ('macrodetails/caucasian-male-young', 1),
    ('macrodetails/universal-male-young-averagemuscle-averageweight', .8),
    ('macrodetails/universal-male-young-averagemuscle-minweight', .2),
    ('macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions', .7),
    ('chin/chin-jaw-drop-decr', .15), ('chin/chin-width-incr', .15), ('chin/chin-prominent-incr', .15),
    ('cheek/l-cheek-bones-incr', .35), ('cheek/r-cheek-bones-incr', .3),
    ('cheek/l-cheek-volume-decr', .25), ('cheek/r-cheek-volume-decr', .25),
    ('eyebrows/eyebrows-trans-down', .15),
    ('mouth/mouth-lowerlip-volume-incr', .15), ('mouth/mouth-angles-up', .12),
    ('nose/nose-point-up', .1), ('nose/nose-scale-horiz-decr', .2),
    ('eyes/l-eye-scale-decr', .12), ('eyes/r-eye-scale-decr', .1),
    ('neck/neck-scale-horiz-incr', .2), ('neck/neck-scale-depth-incr', .2),
]


def obj(p):
    V, T, F, G = [], [], [], []
    g = ''
    for l in open(p, encoding='utf8', errors='replace'):
        q = l.split()
        if not q:
            continue
        if q[0] == 'v':
            V.append([float(x) for x in q[1:4]])
        elif q[0] == 'vt':
            T.append([float(x) for x in q[1:3]])
        elif q[0] == 'g':
            g = q[1]
        elif q[0] == 'f':
            F.append([[int(a or 0) - 1 for a in (x.split('/') + ['0'])[:2]] for x in q[1:]])
            G.append(g)
    return np.array(V), np.array(T), F, G


def mhclo(p):
    O = dict(skala={}, w=[], usun=set())
    tryb = ''
    for l in open(p, encoding='utf8', errors='replace'):
        q = l.split()
        if not q or q[0][0] == '#':
            continue
        if q[0] in ('x_scale', 'y_scale', 'z_scale'):
            O['skala'][q[0][0]] = (int(q[1]), int(q[2]), float(q[3]))
        elif q[0] == 'verts':
            tryb = 'v'
        elif q[0] == 'delete_verts':
            tryb = 'd'
        elif q[0] == 'obj_file':
            O['obj'] = q[1]
        elif tryb == 'v':
            try:
                a = [float(x) for x in q]
            except ValueError:
                continue
            if len(a) not in (1, 9):
                continue
            if len(a) == 1:
                O['w'].append(([int(a[0])] * 3, [1, 0, 0], [0, 0, 0]))
            else:
                O['w'].append(([int(x) for x in a[:3]], a[3:6], a[6:9]))
        elif tryb == 'd':
            i = 0
            while i < len(q):
                if i + 2 < len(q) and q[i + 1] == '-':
                    O['usun'].update(range(int(q[i]), int(q[i + 2]) + 1))
                    i += 3
                else:
                    O['usun'].add(int(q[i]))
                    i += 1
    return O


BV, BT, BF, BG = obj(K + 'dane/base.obj')
V = BV.copy()
for n, w in CEL:
    k = 'targets/' + n
    if k + '.index' not in TG:
        print('brak', n)
        continue
    v = TG[k + '.vector'].astype(float)
    if np.issubdtype(TG[k + '.vector'].dtype, np.integer):
        v = v * 1e-3
    V[TG[k + '.index']] += v * w

# ---------------------------------------------------------------- kości
SK = json.load(open(K + 'dane/default.mhskel'))
WG = json.load(open(K + 'dane/default_weights.mhw'))['weights']
staw = lambda n: V[SK['joints'][n]].mean(0)
ZOST = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head', 'jaw']
for s in 'LR':
    ZOST += [b + '.' + s for b in ['eye', 'orbicularis03', 'orbicularis04', 'clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist'] + ['finger%d-%d' % (i, j) for i in range(1, 6) for j in range(1, 4)] + ['upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', 'toe2-1']]
NR = {b: i for i, b in enumerate(ZOST)}


def przodek(b):
    if b.startswith('toe'):
        return 'toe2-1.' + b[-1]
    while b not in NR:
        b = SK['bones'][b]['parent']
    return b


ROD = []
for b in ZOST:
    p = SK['bones'][b]['parent']
    ROD.append(NR[przodek(p)] if p else -1)
NB = len(ZOST)
WB = np.zeros((len(V), NB))
for b, l in WG.items():
    j = NR[przodek(b)]
    for i, w in l:
        WB[int(i), j] += w
WB /= np.maximum(WB.sum(1, keepdims=True), 1e-9)
GL = np.array([staw(SK['bones'][b]['head']) for b in ZOST])
OG = np.array([staw(SK['bones'][b]['tail']) for b in ZOST])


# ---------------------------------------------------------------- ubranie na ciele
def ubierz(p):
    O = mhclo(p)
    s = np.array([abs(V[O['skala'][a][0]] - V[O['skala'][a][1]])[i] / O['skala'][a][2] if a in O['skala'] else 1 for i, a in enumerate('xyz')])
    I = np.array([w[0] for w in O['w']], int)
    B = np.array([w[1] for w in O['w']])
    D = np.array([w[2] for w in O['w']])
    P = np.einsum('ij,ijk->ik', B, V[I]) + D * s
    W = np.clip(np.einsum('ij,ijk->ik', B, WB[I]), 0, None)
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    _, T, F, _ = obj(p.rsplit('/', 1)[0] + '/' + O['obj'])
    return P, W, T, F, O['usun']


def wygladz(P, W, T, F, ile=1):
    """podział Catmulla i Clarka: wierzchołki i wagi według powierzchni, tekstura liniowo"""
    from scipy.sparse import coo_matrix
    for _ in range(ile):
        n, m = len(P), len(F)
        kr, kt = {}, {}
        for f, q in enumerate(F):
            c = len(q)
            for i in range(c):
                a, b = q[i], q[(i + 1) % c]
                kr.setdefault((min(a[0], b[0]), max(a[0], b[0])), []).append(f)
                kt.setdefault((min(a[1], b[1]), max(a[1], b[1])), len(kt))
        nk = {e: i for i, e in enumerate(kr)}
        R, C, X = [], [], []
        do = lambda r, c, x: (R.append(r), C.append(c), X.append(x))
        for f, q in enumerate(F):
            for a in q:
                do(n + f, a[0], 1 / len(q))
        sasF = [[] for _ in range(n)]
        sasE = [[] for _ in range(n)]
        for f, q in enumerate(F):
            for a in q:
                sasF[a[0]].append(f)
        for e, l in kr.items():
            r = n + m + nk[e]
            sasE[e[0]].append(e)
            sasE[e[1]].append(e)
            if len(l) == 2:
                do(r, e[0], .25), do(r, e[1], .25)
                for f in l:
                    for a in F[f]:
                        do(r, a[0], .25 / len(F[f]))
            else:
                do(r, e[0], .5), do(r, e[1], .5)
        for v in range(n):
            brz = [e for e in sasE[v] if len(kr[e]) != 2]
            if not sasE[v]:
                do(v, v, 1)
            elif brz:
                if len(brz) == 2:
                    do(v, v, .75)
                    for e in brz:
                        do(v, e[0] if e[1] == v else e[1], .125)
                else:
                    do(v, v, 1)
            else:
                k = len(sasF[v])
                do(v, v, (k - 3) / k)
                for f in sasF[v]:
                    for a in F[f]:
                        do(v, a[0], 1 / k / k / len(F[f]))
                ke = len(sasE[v])
                for e in sasE[v]:
                    do(v, e[0], 1 / k / ke), do(v, e[1], 1 / k / ke)
        M = coo_matrix((X, (R, C)), shape=(n + m + len(nk), n)).tocsr()
        P, W = M @ P, M @ W
        nt = len(T)
        T2 = np.zeros((nt + m + len(kt), 2))
        T2[:nt] = T
        for f, q in enumerate(F):
            T2[nt + f] = np.mean([T[a[1]] for a in q], 0)
        for e, i in kt.items():
            T2[nt + m + i] = (T[e[0]] + T[e[1]]) / 2
        G = []
        for f, q in enumerate(F):
            c = len(q)
            kv = [n + m + nk[(min(q[i][0], q[(i + 1) % c][0]), max(q[i][0], q[(i + 1) % c][0]))] for i in range(c)]
            ku = [nt + m + kt[(min(q[i][1], q[(i + 1) % c][1]), max(q[i][1], q[(i + 1) % c][1]))] for i in range(c)]
            for i in range(c):
                G.append([q[i], [kv[i], ku[i]], [n + f, nt + f], [kv[i - 1], ku[i - 1]]])
        T, F = T2, G
    return P, W, T, F


CZ = {}


def czesc(n, P, W, T, F):
    N = np.zeros_like(P)
    tr = []
    for q in F:
        p = [P[a[0]] for a in q]
        nn = np.cross(p[2] - p[0], p[3 % len(p)] - p[1]) if len(p) == 4 else np.cross(p[1] - p[0], p[2] - p[0])
        for a in q:
            N[a[0]] += nn
        for i in range(1, len(q) - 1):
            tr.append((q[0], q[i], q[i + 1]))
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    nr, I, vi, ti = {}, [], [], []
    for t in tr:
        for a in t:
            k = (a[0], a[1])
            if k not in nr:
                nr[k] = len(nr)
                vi.append(a[0])
                ti.append(a[1])
            I.append(nr[k])
    CZ[n] = dict(P=P[vi], N=N[vi], W=W[vi], T=np.array(T)[ti], I=np.array(I))


import os
WYB = dict(ubr='clothes/male_casualsuit05/male_casualsuit05', buty='clothes/shoes05/shoes05', wlosy='hair/short04/short04', brwi='eyebrows/eyebrow009/eyebrow009', rzesy='eyelashes/eyelashes01/eyelashes01', oczy='eyes/high-poly/high-poly')
if os.environ.get('WL'):
    WYB['wlosy'] = 'hair/%s/%s' % ((os.environ['WL'],) * 2)
if os.environ.get('BR'):
    WYB['brwi'] = 'eyebrows/%s/%s' % ((os.environ['BR'],) * 2)
usun = set()
for n, p in WYB.items():
    P, W, T, F, u = ubierz(SYS + p + '.mhclo')
    usun |= u
    if n == 'ubr':
        # węższe rękawy: punkty przysunięte do osi ramienia i przedramienia
        for s_ in 'LR':
            for a, b, w, ile in (('upperarm01', 'lowerarm01', ('upperarm01', 'upperarm02'), .17), ('lowerarm01', 'wrist', ('lowerarm01', 'lowerarm02'), .12)):
                A_, B_ = GL[NR[a + '.' + s_]], GL[NR[b + '.' + s_]]
                o_ = (B_ - A_) / np.linalg.norm(B_ - A_)
                r_ = P - A_
                r_ -= np.outer(r_ @ o_, o_)
                P = P - r_ * (W[:, [NR[q + '.' + s_] for q in w]].sum(1) * ile)[:, None]
    if n in ('ubr', 'buty'):
        P, W, T, F = wygladz(P, W, T, F)
    czesc(n, P, W, T, F)
F = [f for f, g in zip(BF, BG) if g == 'body' and not all(a[0] in usun for a in f)]
# zostaje głowa z szyją i dłonie; reszta ciała jest pod ubraniem
WH = WB[:, [NR[b] for b in ZOST if b.startswith(('neck', 'head', 'jaw', 'eye', 'orb'))]].sum(1)
czesc('skora', V, WB, BT, F)

# ---------------------------------------------------------------- układ gry: przód = +x, góra = +y, prawa = +z; metry
dol = CZ['buty']['P'][:, 1].min()
S_ = WZROST / (V[:13380, 1].max() - dol)
Q = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)
srZ = staw(SK['bones']['upperleg01.L']['head'])[2]
prz = lambda P: ((P - [0, dol, srZ * .5]) * S_) @ Q.T
for c in CZ.values():
    c['P'] = prz(c['P'])
    c['N'] = c['N'] @ Q.T
GL, OG = prz(GL), prz(OG)


# ---------------------------------------------------------------- tekstury
def webp(im, q):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, method=6)
    print('  tekstura', im.size, im.mode, len(b.getvalue()) // 1024, 'kB')
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()


TX = {}
ob = lambda p: Image.open(SYS + p)
# skóra: głowa i dłonie ułożone ciaśniej na jednym obrazie
sk = ob('skins/young_caucasian_male2/young_lightskinned_male_diffuse2.png').convert('RGB')
U = CZ['skora']['T']
r1 = (.632, .150, .992, .815)  # głowa (x0, v0, x1, v1), v od dołu
r2 = (.360, .000, .775, .215)  # dłonie
w1 = (U[:, 0] > r1[0]) & (U[:, 1] > r1[1])
r3 = (.02, .80, .64, 1.0)  # kark i dekolt
w3 = ~w1 & (U[:, 1] > r3[1]) & (U[:, 0] < r3[2])
w2 = ~w1 & (U[:, 0] > r2[0] - .02) & (U[:, 1] < r2[3])
np.set_printoptions(precision=2, suppress=True)
pz = ~w1 & ~w2 & ~w3
print('poza: uv', np.histogram2d(U[pz, 0], U[pz, 1], bins=6, range=[[0, 1], [0, 1]])[0].astype(int).tolist(), 'wys', np.histogram(CZ['skora']['P'][pz, 1], bins=10, range=(0, 1.8))[0])
print('punkty skóry: głowa', w1.sum(), 'dłonie', w2.sum(), 'poza', (~w1 & ~w2).sum())
px = 2048
A = [int(round(r1[0] * px)), int(round((1 - r1[3]) * px)), int(round(r1[2] * px)), int(round((1 - r1[1]) * px))]
B = [int(round(r2[0] * px)), int(round((1 - r2[3]) * px)), int(round(r2[2] * px)), px]
wa, ha, wb, hb = A[2] - A[0], A[3] - A[1], B[2] - B[0], B[3] - B[1]
C3 = sk.crop([int(r3[0] * px), 0, int(r3[2] * px), int((1 - r3[1]) * px)])
h3 = round(C3.height * max(wa, wb) / C3.width)
AT = Image.new('RGB', (max(wa, wb), ha + hb + h3 + 40), (150, 70, 66))
AT.paste(sk.crop(A), (0, 0))
AT.paste(sk.crop(B), (0, ha))
AT.paste(C3.resize((AT.width, h3), Image.LANCZOS), (0, ha + hb))
U2 = np.zeros_like(U)
X, Y = U[:, 0] * px, (1 - U[:, 1]) * px
U2[:, 0] = np.where(w1, X - A[0], np.where(w2, X - B[0], np.where(w3, (X - r3[0] * px) * AT.width / C3.width, AT.width * .5))) / AT.width
U2[:, 1] = np.where(w1, Y - A[1], np.where(w2, Y - B[1] + ha, np.where(w3, Y * AT.width / C3.width + ha + hb, AT.height - 20))) / AT.height
CZ['skora']['T'] = np.stack([U2[:, 0], 1 - U2[:, 1]], 1)
TX['skora'] = AT

TX['ubr'] = ob(WYB['ubr'] + '_diffuse.png').convert('RGBA')
TX['ubrN'] = ob(WYB['ubr'] + '_normal.png').convert('RGB').resize((2048, 2048), Image.LANCZOS)
TX['ubrAO'] = ob(WYB['ubr'] + '_ao.png').convert('L')
TX['buty'] = ob(WYB['buty'] + '_diffuse.png').convert('RGB')
TX['wlosy'] = ob(WYB['wlosy'] + '_diffuse.png').convert('RGBA')
TX['brwi'] = ob(WYB['brwi'] + '.png').convert('RGBA')
TX['rzesy'] = ob(WYB['rzesy'] + '.png').convert('RGBA')
TX['oczy'] = ob('eyes/materials/brown_eye.png').convert('RGBA')
exec(open(__file__.rsplit('/', 1)[0] + '/postac_obrazy.py', encoding='utf8').read())
exec(open(__file__.rsplit('/', 1)[0] + '/postac_ruch.py', encoding='utf8').read())

# ---------------------------------------------------------------- zapis
blob = bytearray()


def dodaj(a):
    while len(blob) % 4:
        blob.append(0)
    o = len(blob)
    blob.extend(a.tobytes())
    return [o, a.size]


NAG = dict(kosci=[[b, r] + [round(float(x), 5) for x in g] for b, r, g in zip(ZOST, ROD, GL)], ogony=[[round(float(x), 5) for x in g] for g in OG], cz={}, ruch={}, tx={})
for n, c in CZ.items():
    W = c['W']
    o = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, o, 1)
    w /= w.sum(1, keepdims=True)
    wi = np.round(w * 255).astype(int)
    wi[:, 0] += 255 - wi.sum(1)
    a, b = c['P'].min(0), c['P'].max(0)
    T = c['T'].copy()
    m = c['I'].astype(np.uint16 if len(c['P']) < 65536 else np.uint32)
    NAG['cz'][n] = dict(n=len(c['P']), a=[round(float(x), 5) for x in a], b=[round(float(x), 5) for x in b], P=dodaj(np.round((c['P'] - a) / (b - a) * 65535).astype(np.uint16)), N=dodaj(np.round(c['N'] * 127).astype(np.int8)), T=dodaj(np.round(np.clip(T, 0, 1) * 65535).astype(np.uint16)), K=dodaj(o.astype(np.uint8)), W=dodaj(wi.astype(np.uint8)), I=dodaj(m), d=m.itemsize)
    print(n, len(c['P']), 'punktów', len(c['I']) // 3, 'trójkątów')
for n, r in RUCH.items():
    NAG['ruch'][n] = dict(r['opis'], q=dodaj(np.round(r['q'] * 32767).astype(np.int16)), p=dodaj(np.round(r['p'] * 10000).astype(np.int16)))
NAG['ruchKosci'] = RK
for n, (im, q) in WYNIK.items():
    NAG['tx'][n] = webp(im, q)
with open(WY, 'w', encoding='utf8') as f:
    f.write("/* Postać gracza: siatki, kości, ruch i tekstury. Plik tworzy narzedzia/postac.py.\n   Ciało i ubranie: MakeHuman (CC0 1.0). Ruch: mocap.cs.cmu.edu, baza powstała dzięki NSF EIA-0196217. */\nwindow.POSTAC_DANE=" + json.dumps(NAG, separators=(',', ':')) + ";\nwindow.POSTAC_DANE.b='" + base64.b64encode(bytes(blob)).decode() + "';\n")
import os
print('zapisane', os.path.getsize(WY) // 1024, 'kB, siatki i ruch', len(blob) // 1024, 'kB')
