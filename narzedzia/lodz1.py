"""Krok 1: sieć ulic Łodzi z otwartej mapy (Overture Maps / OpenStreetMap, licencja ODbL).
Użycie: python3 lodz1.py KATALOG_Z_PLIKAMI_PARQUET"""
import sys, math, json, heapq, collections, pickle
import pyarrow.parquet as pq, shapely, numpy as np
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
D = sys.argv[1].rstrip('/') + '/'
LON, LAT = 19.4560, 51.7590; KX = 111320 * math.cos(math.radians(LAT)); KY = 111250
def rzut(g): return shapely.transform(g, lambda c: np.column_stack([(c[:, 0] - LON) * KX, (LAT - c[:, 1]) * KY]))
def geom(t): return rzut(shapely.from_wkb(np.array(t['geometry'].to_pylist(), dtype=object)))
def tagi(r): return dict(r['source_tags'] or [])
# obszar: miasto Łódź i gmina Nowosolna
t = pq.read_table(D + 'L_div.parquet'); g = geom(t); ob = []
for r, q in zip(t.select(['subtype', 'class', 'names', 'bbox']).to_pylist(), g):
    n = r['names']['primary']
    if n == 'Łódź' and r['subtype'] == 'county' or n == 'Nowosolna' and r['subtype'] == 'locality' and r['class'] == 'land': ob.append(q)
OBSZAR = unary_union(ob).buffer(260).simplify(20); shapely.prepare(OBSZAR); MIASTO = max(ob, key=lambda q: q.area)
print('obszar km2', round(OBSZAR.area / 1e6))
dziel = [(r['names']['primary'], q) for r, q in zip(t.select(['names', 'subtype', 'class']).to_pylist(), g) if r['subtype'] in ('neighborhood', 'microhood', 'locality') and r['class'] == 'land' and not r['names']['primary'].startswith(('Łódź', 'Plac', 'Skwer', 'Art Park')) and q.area < 4e7 and OBSZAR.contains(q.representative_point())]
KLASY = {'motorway': 0, 'trunk': 1, 'primary': 1, 'secondary': 2, 'tertiary': 3, 'unclassified': 4, 'residential': 5, 'living_street': 6, 'pedestrian': 7}
t = pq.read_table(D + 'L_segment.parquet'); G = geom(t); R = t.drop(['geometry', 'sources']).to_pylist(); wys = shapely.intersects(OBSZAR, G)
nazwy, nrN = [''], {'': 0}
def nazwa(r):
    n = (r['names'] or {}).get('primary') or ''
    if n not in nrN: nrN[n] = len(nazwy); nazwy.append(n)
    return nrN[n]
kaw = []; inne = []; tory = []; con = {}
for r, q, w in zip(R, G, wys):
    if not w or q.length < .5: continue
    fl = [(v, x['between'] or [0, 1]) for x in r['road_flags'] or [] for v in x['values']]
    if any(v == 'is_under_construction' for v, _ in fl) and r['class'] not in ('primary', 'secondary'): continue
    if r['subtype'] == 'rail': tory.append((r, q)); continue
    if r['subtype'] != 'road': continue
    if r['class'] not in KLASY: inne.append((r, q)); continue
    ac = [x for x in r['access_restrictions'] or [] if not x['between']]; kier = 0
    for x in ac:
        w_ = x['when'] or {}
        if x['access_type'] == 'denied' and w_.get('heading') and not w_.get('mode') and not w_.get('using') and not w_.get('recognized'): kier = 1 if w_['heading'] == 'backward' else -1
    lim = [x['max_speed']['value'] for x in r['speed_limits'] or [] if x['max_speed'] and x['max_speed']['unit'] == 'km/h']
    L = q.length; at = [(c['at'], c['connector_id']) for c in r['connectors']]; at.sort(); c = list(q.coords); dl = [0]
    for a, b in zip(c, c[1:]): dl.append(dl[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    lev = [(x['value'], x['between'] or [0, 1]) for x in r['level_rules'] or []]
    for (a, ia), (b, ib) in zip(at, at[1:]):
        if b - a < 1e-9: continue
        s0, s1 = a * L, b * L; p = [q.interpolate(s0).coords[0]] + [c[i] for i in range(len(c)) if s0 + .05 < dl[i] < s1 - .05] + [q.interpolate(s1).coords[0]]
        con[ia] = p[0]; con[ib] = p[-1]
        pl = [((max(x, a) - a) * L, (min(y, b) - a) * L, v) for v, (x, y) in lev if v and min(y, b) - max(x, a) > 1e-9]
        tu = [((max(x, a) - a) * L, (min(y, b) - a) * L) for v, (x, y) in fl if v == 'is_tunnel' and min(y, b) - max(x, a) > 1e-9]; mo = [((max(x, a) - a) * L, (min(y, b) - a) * L) for v, (x, y) in fl if v == 'is_bridge' and min(y, b) - max(x, a) > 1e-9]
        if kier < 0: Lk = (b - a) * L; p = p[::-1]; ia_, ib_ = ib, ia; pl = [(Lk - y, Lk - x, v) for x, y, v in pl]; tu = [(Lk - y, Lk - x) for x, y in tu]; mo = [(Lk - y, Lk - x) for x, y in mo]
        else: ia_, ib_ = ia, ib
        kaw.append(dict(a=ia_, b=ib_, p=p, n=nazwa(r), k=KLASY[r['class']], j=1 if kier else 0, l=int(collections.Counter(lim).most_common(1)[0][0]) if lim else 0, li=1 if r['subclass'] == 'link' or any(v == 'is_link' for v, _ in fl) else 0, pl=pl, tu=tu, mo=mo, odw=kier < 0))
print('kawałki', len(kaw), 'inne', len(inne), 'tory', len(tory))
# sklejanie kawałków przez węzły, w których nic się nie rozgałęzia
in_ = collections.defaultdict(list)
for i, e in enumerate(kaw): in_[e['a']].append(i); in_[e['b']].append(i)
def dlg(p): return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(p, p[1:]))
def odwroc(e): L = dlg(e['p']); return dict(e, a=e['b'], b=e['a'], p=e['p'][::-1], odw=not e['odw'], pl=[(L - y, L - x, v) for x, y, v in e['pl']], tu=[(L - y, L - x) for x, y in e['tu']], mo=[(L - y, L - x) for x, y in e['mo']])
klucz = lambda e: (e['n'], e['k'], e['j'], e['l'], e['li'])
def mozna(w): z = in_[w]; return len(z) == 2 and z[0] != z[1] and klucz(kaw[z[0]]) == klucz(kaw[z[1]]) and (not kaw[z[0]]['j'] or (kaw[z[0]]['b'] == w) != (kaw[z[1]]['b'] == w))
uz = [False] * len(kaw); kr = []
def sklej(e, f):
    L = dlg(e['p']); return dict(e, b=f['b'], p=e['p'] + f['p'][1:], pl=e['pl'] + [(x + L, y + L, v) for x, y, v in f['pl']], tu=e['tu'] + [(x + L, y + L) for x, y in f['tu']], mo=e['mo'] + [(x + L, y + L) for x, y in f['mo']])
def ciagnij(i):
    uz[i] = True; e = dict(kaw[i])
    for _ in range(2):
        while mozna(e['b']) and e['b'] != e['a']:
            j = [k for k in in_[e['b']] if not uz[k]]
            if not j: break
            j = j[0]; f = kaw[j]; uz[j] = True
            if f['a'] != e['b']: f = odwroc(f)
            e = sklej(e, f)
        e = odwroc(e)
    return e
for pr in (0, 1):
    for i, e in enumerate(kaw):
        if not uz[i] and (pr or not mozna(e['a']) or not mozna(e['b'])): kr.append(ciagnij(i))
for e in kr:
    e['L'] = dlg(e['p']); q = LineString(e['p']).simplify(.25); e['g'] = q
kr = [e for e in kr if e['L'] > .4]
wz = {}; WZ = []
for e in kr:
    for k in 'ab':
        if e[k] not in wz: wz[e[k]] = len(WZ); WZ.append(con[e[k]])
    e['A'], e['B'] = wz[e['a']], wz[e['b']]
print('krawędzie', len(kr), 'węzły', len(WZ), 'km', round(sum(e['L'] for e in kr) / 1000))
st = collections.defaultdict(list)
for i, e in enumerate(kr): st[e['A']].append((i, 1)); st[e['B']].append((i, -1))
# szerokości (połowa) i domyślne limity
for e in kr:
    k, j, li = e['k'], e['j'], e['li']; m = MIASTO.contains(e['g'].interpolate(.5, normalized=True)); e['m'] = m
    e['w'] = {0: 3.9 if not li else 2.6, 1: (3.6 if not li else 2.4) if j else 4.6, 2: (3.5 if not li else 2.3) if j else 4.4, 3: (2.6 if li or e['L'] < 0 else 3.0) if j else 3.6, 4: 2.3 if j else 3.0, 5: 2.25 if j else 2.9, 6: 2.0 if j else 2.5, 7: 3.6}[k]
    if not e['l']: e['l'] = 120 if k == 0 else 20 if k in (6, 7) else 50 if m or k == 5 else 90 if k < 3 else 70
    if k == 7: e['l'] = 20
# ronda: krótkie, jednokierunkowe pętle w lewo, okrągłe
for i, e in enumerate(kr): e['r'] = 0
wy = collections.defaultdict(list)
for i, e in enumerate(kr):
    if e['j']: wy[e['A']].append(i)
def kon(e, pocz): p = e['p']; a, b = (p[0], p[min(1, len(p) - 1)]) if pocz else (p[-2], p[-1]); return math.atan2(b[1] - a[1], b[0] - a[0])
def kat(a): return (a + math.pi) % (2 * math.pi) - math.pi
for i, e in enumerate(kr):
    if not e['j'] or e['r'] or e['L'] > 160: continue
    c = [i]; L = e['L']; x = e
    while len(c) < 14 and L < 330 and x['B'] != e['A']:
        o = [j for j in wy[x['B']] if j not in c]
        if not o: break
        k0 = kon(x, False); j = min(o, key=lambda j: abs(kat(kon(kr[j], True) - k0) + .5)); c.append(j); x = kr[j]; L += x['L']
    if x['B'] != e['A'] or L < 28: continue
    p = [q for j in c for q in kr[j]['p'][:-1]]
    if len(p) < 6: continue
    P = Polygon(p)
    if not P.is_valid: continue
    pole = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2
    if pole < 0 and 4 * math.pi * P.area / P.length ** 2 > .8:
        for j in c: kr[j]['r'] = 1
print('krawędzie rond', sum(e['r'] for e in kr))
# wysokości: wiadukty w górę, tunele w dół, z łagodnymi najazdami
drob = []; sas = collections.defaultdict(list); K = 8.
for i, e in enumerate(kr):
    n = max(1, round(e['L'] / K)); e['ns'] = n; ids = [('w', e['A'])] + [(i, m) for m in range(1, n)] + [('w', e['B'])]; d = e['L'] / n
    for u, v in zip(ids, ids[1:]): sas[u].append((v, d)); sas[v].append((u, d))
    e['ids'] = ids
from shapely.ops import substring
POD = [q for r, q in tory if r['class'] not in ('subway',)] + [q for r, q in inne if r['class'] in ('service', 'track') and not any(x['value'] for x in r['level_rules'] or [])] + [substring(e['g'], *([0, e['g'].length] if not e['pl'] else [0, max(0, min(x for x, _, _ in e['pl']))])) for e in kr] + [substring(e['g'], min(e['g'].length, max(y for _, y, _ in e['pl'])), e['g'].length) for e in kr if e['pl']]
POD = [q for q in POD if q.length > 6]; TP = STRtree(POD)
def cosPod(e, x, y): q = substring(e['g'], max(0, x - 1), min(e['g'].length, y + 1)); return any(POD[i].intersects(q) and POD[i].intersection(q).distance(Point(e['p'][0])) > 1 and POD[i].intersection(q).distance(Point(e['p'][-1])) > 1 for i in TP.query(q))
def pole_wys(znak):
    H = {}
    for e in kr:
        for x, y, v in e['pl']:
            if v * znak <= 0 or y - x < 3: continue
            if znak < 0 and not e['tu']: continue
            if znak > 0 and not cosPod(e, x, y): continue
            for m, u in enumerate(e['ids']):
                s = m * e['L'] / e['ns']
                if x - 4 <= s <= y + 4: H[u] = max(H.get(u, 0), 5.8 * min(abs(v), 2))
    B = {}
    Q = [(-h, i, u) for i, (u, h) in enumerate(H.items())]; heapq.heapify(Q); nr = len(Q)
    while Q:
        h, _, u = heapq.heappop(Q); h = -h
        if u in B: continue
        B[u] = h
        for v, d in sas[u]:
            if v not in B and h - d * .056 > .02: nr += 1; heapq.heappush(Q, (-(h - d * .056), nr, v))
    return B
GOR, DOL = pole_wys(1), pole_wys(-1); ile = 0
for e in kr:
    h = [round(10 * (GOR.get(u, 0) or -DOL.get(u, 0))) for u in e['ids']]
    e['h'] = h if any(h) else None; ile += e['h'] is not None
print('krawędzie z wysokością', ile)
# sygnalizacja, przejścia i znaki
drz = STRtree([e['g'] for e in kr])
def przyDrodze(P, r):
    b = None
    for i in drz.query(P.buffer(r)):
        d = kr[i]['g'].distance(P)
        if d <= r and (b is None or d < b[0]): b = (d, int(i))
    return b and (b[1], kr[b[1]]['g'].project(P) * kr[b[1]]['L'] / max(kr[b[1]]['g'].length, .01))
t = pq.read_table(D + 'L_infrastructure.parquet'); GI = geom(t); RI = t.select(['class', 'source_tags', 'names']).to_pylist(); wi = shapely.intersects(OBSZAR, GI)
syg, zeb, zn = [], [], []; stW = {i: len(v) for i, v in st.items()}
for r, q, w in zip(RI, GI, wi):
    if not w or q.geom_type != 'Point': continue
    T = tagi(r); k = r['class']
    if k == 'traffic_signals' and T.get('traffic_signals') not in ('blink_mode', 'emergency'): syg.append((q, T))
    elif k == 'crossing': zeb.append((q, T))
    elif k in ('stop', 'give_way'): zn.append((q, T, 0 if k == 'stop' else 1))
rodz = {}
def zn_(i):
    while rodz.setdefault(i, i) != i: i = rodz[i] = rodz[rodz[i]]
    return i
SP = [q for q, _ in syg] + [q for q, T in zeb if T.get('crossing') == 'traffic_signals']; TS = STRtree(SP)
for i, q in enumerate(SP):
    for j in TS.query(q.buffer(34 if i < len(syg) else 24)):
        if j != i and SP[j].distance(q) < 34: rodz[zn_(i)] = zn_(int(j))
wlo = []  # wloty: krawędź, kierunek, s, grupa skrzyżowania, kąt
KLW = {}
def dodW(i, z, s, kl):
    e = kr[i]; s = min(max(s, 1), e['L'] - .5)
    g = e['g']; f = g.length / e['L']; a, b = g.interpolate(max(0, (s - 6) * f)), g.interpolate(min(g.length, (s + 1) * f)); k = math.atan2((b.y - a.y) * z, (b.x - a.x) * z)
    u = (i, z); m = s * z
    if u in KLW:
        for w in KLW[u]:
            if abs(w['s'] - s) < 45: 
                if m < w['s'] * z: w['s'] = s
                return
    KLW.setdefault(u, []).append(dict(e=i, z=z, s=s, kl=kl, k=k)); 
def doWezla(i, z, s, lim=70):
    """odległość do najbliższego prawdziwego skrzyżowania w danym kierunku"""
    e = kr[i]; d = e['L'] - s if z > 0 else s
    return d if stW[e['B'] if z > 0 else e['A']] > 2 else 999
for n, (q, T) in enumerate(syg):
    w = przyDrodze(q, 3)
    if not w: continue
    i, s = w; e = kr[i]; kl_ = zn_(n)
    wezel = e['A'] if s < 3 else e['B'] if s > e['L'] - 3 else None
    if wezel is not None and stW[wezel] > 2:
        for j, z in st[wezel]:
            f = kr[j]
            if f['j'] and z > 0: continue
            if f['L'] < 16 and f['j']:   # krótki łącznik między jezdniami: światła są przed nim
                continue
            dodW(j, -z, f['L'] - 7 if z < 0 else 7, kl_)
    else:
        kie = T.get('traffic_signals:direction') or T.get('direction')
        if e['j']: kk = [1]
        elif kie in ('forward', 'backward'): kk = [(1 if kie == 'forward' else -1) * (-1 if e['odw'] else 1)]
        else:
            a, b = doWezla(i, 1, s), doWezla(i, -1, s); kk = [1, -1] if min(a, b) > 40 else [1 if a < b else -1]
        for z in kk: dodW(i, z, s, kl_)
wlo = [w for l in KLW.values() for w in l]
Z = []; przyK = collections.defaultdict(list); TW = STRtree([kr[w['e']]['g'].interpolate(min(1, w['s'] / kr[w['e']]['L']), normalized=True) for w in wlo]) if wlo else None
for n, (q, T) in enumerate(zeb):
    c, m = T.get('crossing', ''), T.get('crossing:markings', '')
    if c == 'unmarked' or m == 'no' or not c and not m: continue
    w = przyDrodze(q, 2.5)
    if not w: continue
    i, s = w
    if s < 2.5 or s > kr[i]['L'] - 2.5 or any(abs(x - s) < 5 for x in przyK[i]): continue
    przyK[i].append(s); Z.append(dict(e=i, s=s, sw=c == 'traffic_signals', q=q))
for z in Z:
    z['kl'] = None
    if z['sw']:
        l = [(x['s'] - z['s'], x) for u in ((z['e'], 1), (z['e'], -1)) for x in KLW.get(u, []) if abs(x['s'] - z['s']) < 40]
        if l: z['kl'] = min(l, key=lambda x: abs(x[0]))[1]['kl']; z['wl'] = min(l, key=lambda x: abs(x[0]))[1]
        else:
            n = TW.query_nearest(z['q'])[0]; w = wlo[n]
            if kr[w['e']]['g'].interpolate(w['s']).distance(z['q']) < 48: z['kl'] = w['kl']; z['wl'] = None
# linia zatrzymania przed pasami
for w in wlo:
    L = kr[w['e']]['L']
    for z in Z:
        if z['e'] == w['e'] and -11 < (z['s'] - w['s']) * w['z'] < 9: w['s'] = z['s'] - w['z'] * 3.6
    w['s'] = min(max(w['s'], .8), L - .8)
kl = {}; GR = []
for w in wlo: kl.setdefault(w['kl'], []).append(w)
for k, l in kl.items():
    gl = min(l, key=lambda w: (kr[w['e']]['k'], -kr[w['e']]['L']))['k']; nr = len(GR); GR.append(l)
    for w in l: w['nr'] = nr; w['g'] = 0 if abs(math.cos(w['k'] - gl)) > .7071 else 1
for z in Z:
    if z['kl'] in kl:
        z['nr'] = kl[z['kl']][0]['nr']
        if z.get('wl'): z['g'] = z['wl']['g']
        else:
            e = kr[z['e']]; f = e['g'].length / e['L']; a, b = e['g'].interpolate(max(0, (z['s'] - 3) * f)), e['g'].interpolate((z['s'] + 3) * f); gl = min(kl[z['kl']], key=lambda w: (kr[w['e']]['k'], -kr[w['e']]['L']))['k']; z['g'] = 0 if abs(math.cos(math.atan2(b.y - a.y, b.x - a.x) - gl)) > .7071 else 1
print('skrzyżowania ze światłami', len(GR), 'wloty', len(wlo), 'przejścia', len(Z), 'z nimi ze światłami', sum('nr' in z for z in Z))
ZN = []
for q, T, typ in zn:
    w = przyDrodze(q, 3)
    if not w: continue
    i, s = w; e = kr[i]; kie = T.get('direction') or T.get('highway:direction')
    if e['j']: z = 1
    elif kie in ('forward', 'backward'): z = (1 if kie == 'forward' else -1) * (-1 if e['odw'] else 1)
    else: z = 1 if doWezla(i, 1, s) < doWezla(i, -1, s) else -1
    if doWezla(i, z, s) < 45: ZN.append((i, z, typ))
print('znaki stop i ustąp', len(ZN))
# tory tramwajowe z kierunkiem jazdy: drugi tor jest po lewej
tr = []; ko = []
for r, q in tory:
    fl = [v for x in r['road_flags'] or [] for v in x['values']] + [v for x in r['rail_flags'] or [] for v in x['values']]
    (tr if r['class'] == 'tram' else ko if r['class'] in ('standard_gauge',) and 'is_disused' not in fl and 'is_abandoned' not in fl and 'is_tunnel' not in fl else []).append((r, q))
kt = []; ct = {}; it = collections.defaultdict(list)
for r, q in tr:
    L = q.length; c = list(q.coords); dl = [0]
    for a, b in zip(c, c[1:]): dl.append(dl[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    at = sorted((x['at'], x['connector_id']) for x in r['connectors'])
    for (a, ia), (b, ib) in zip(at, at[1:]):
        if (b - a) * L < .3: continue
        s0, s1 = a * L, b * L; p = [q.interpolate(s0).coords[0]] + [c[i] for i in range(len(c)) if s0 + .05 < dl[i] < s1 - .05] + [q.interpolate(s1).coords[0]]; ct[ia] = p[0]; ct[ib] = p[-1]; it[ia].append(len(kt)); it[ib].append(len(kt)); kt.append([ia, ib, p])
uzt = [False] * len(kt); TT = []
def dalej(p, w):
    while len(it[w]) == 2:
        j = [k for k in it[w] if not uzt[k]]
        if not j: break
        a, b, r = kt[j[0]]; uzt[j[0]] = True; p = p + (r if a == w else r[::-1])[1:]; w = b if a == w else a
    return p, w
for i, (a, b, p) in enumerate(kt):
    if uzt[i]: continue
    uzt[i] = True; p, b = dalej(p, b); p, a = dalej(p[::-1], a); TT.append([a, b, p])
gt = [LineString(p) for _, _, p in TT]; TTR = STRtree(gt); wt = {}; WT = []
def wezT(c):
    if c not in wt: wt[c] = len(WT); WT.append(ct[c])
    return wt[c]
TO = []
for n, (a, b, p) in enumerate(TT):
    q = gt[n]; gl = [0, 0]
    for f in (.12, .3, .5, .7, .88):
        o, o1 = q.interpolate(f, normalized=True), q.interpolate(min(1, f + .02), normalized=True); k = math.atan2(o1.y - o.y, o1.x - o.x)
        if o1.distance(o) < .01: continue
        for zn1 in (0, 1):
            zz = 1 if zn1 else -1
            for od in (2.6, 3.0, 3.4, 4.0, 5.0, 6.2):
                P = Point(o.x - math.sin(k) * od * zz, o.y + math.cos(k) * od * zz)
                if any(j != n and gt[j].distance(P) < .5 for j in TTR.query(P.buffer(.6))): gl[zn1] += 1; break
    # strona zn1=0 to lewa (y rośnie na południe)
    TO.append([b, a, p[::-1]] if gl[1] > gl[0] else [a, b, p]); TO[-1].append(1 if gl[0] == gl[1] else 0)
TO = [[wezT(a), wezT(b), p, d] for a, b, p, d in TO if len(p) > 1]
print('tory', len(TO), 'km', round(sum(dlg(x[2]) for x in TO) / 1000), 'bez kierunku', sum(x[3] for x in TO))
pickle.dump(dict(OBSZAR=OBSZAR, MIASTO=MIASTO, kr=kr, WZ=WZ, nazwy=nazwy, inne=inne, GR=GR, Z=Z, ZN=ZN, TO=TO, WT=WT, dziel=dziel, ko=ko, wlo=wlo, STAN=dict(st)), open(D + 'siec.pkl', 'wb'))
C = collections.Counter(e['k'] for e in kr); print('klasy', C, 'limity', collections.Counter(e['l'] for e in kr).most_common(12))
