"""Krok 2: kafle mapy Łodzi (jezdnie, chodniki, domy, drzewa, znaki...) zapisane jako pliki js/lodz/*.js
Użycie: python3 lodz2.py KATALOG_Z_DANYMI KATALOG_WYNIKOW [ix0 iz0 ix1 iz1]"""
import sys, math, json, os, re, pickle, random, collections, multiprocessing as mp, time
import pyarrow.parquet as pq, shapely, numpy as np
from lodz_dod import lokale, przypnij, SKLEP
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import substring
D, W = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'; os.makedirs(W, exist_ok=True)
S = pickle.load(open(D + 'siec.pkl', 'rb')); kr, WZ, nazwy, OBSZAR, MIASTO, GR, Z, ZN, TO, WT = [S[k] for k in ('kr', 'WZ', 'nazwy', 'OBSZAR', 'MIASTO', 'GR', 'Z', 'ZN', 'TO', 'WT')]; st = S['STAN']
KOM, KAF = 250, 6; LON, LAT = 19.4560, 51.7590; KX = 111320 * math.cos(math.radians(LAT)); KY = 111250; T0 = time.time()
def rzut(g): return shapely.transform(g, lambda c: np.column_stack([(c[:, 0] - LON) * KX, (LAT - c[:, 1]) * KY]))
def wczytaj(f, kol):
    t = pq.read_table(D + f'L_{f}.parquet'); g = rzut(shapely.from_wkb(np.array(t['geometry'].to_pylist(), dtype=object))); w = shapely.intersects(OBSZAR, g); r = t.select(kol).to_pylist(); return [(a, b) for a, b, c in zip(r, g, w) if c]
shapely.prepare(OBSZAR); shapely.prepare(MIASTO)
# zieleń i pokrycie terenu z satelity, siatka 10 m (lodz_teren.py)
_q = np.load(D + 'siatka10.npz'); ND, PO, GX0, GZ0 = _q['nd'], _q['po'], int(_q['X0']), int(_q['Z0'])
def piks(x, y): i, j = int((x - GX0) // 10), int((y - GZ0) // 10); return (int(ND[j, i]), int(PO[j, i])) if 0 <= j < ND.shape[0] and 0 <= i < ND.shape[1] else (60, 30)
def maska(X, Y, f):
    i, j = int((X - GX0) // 10), int((Y - GZ0) // 10); a, b = max(0, i - 1), max(0, j - 1); W = f(ND[b:j + 26, a:i + 26], PO[b:j + 26, a:i + 26]); r, c = np.nonzero(W)
    if not len(r): return Polygon()
    x, y = GX0 + (c + a) * 10, GZ0 + (r + b) * 10; return shapely.union_all(shapely.box(x, y, x + 10, y + 10)).buffer(4, quad_segs=2).buffer(-8, quad_segs=2).buffer(3.6, quad_segs=2).simplify(1)
# ---------- kodowanie liczb w tekście ----------
ZN64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def vi(n):
    o = ''
    while n > 31: o += ZN64[32 | (n & 31)]; n >>= 5
    return o + ZN64[n]
def vz(n): n = int(round(n)); return vi(n * 2 if n >= 0 else -n * 2 - 1)
def kpkt(p, px=0, pz=0):
    o = ''
    for x, z in p: X, Zz = round(x * 10), round(z * 10); o += vz(X - px) + vz(Zz - pz); px, pz = X, Zz
    return o
# ---------- wstęgi jezdni przy ziemi ----------
def przyZiemi(e):
    """części osi, które leżą na ziemi (reszta to wiadukt albo tunel)"""
    if not e['h']: return [e['g']]
    n = e['ns']; f = e['g'].length / n; o = []; a = None
    for i in range(n):
        z = abs(e['h'][i]) <= 2 and abs(e['h'][i + 1]) <= 2
        if z and a is None: a = i
        if not z and a is not None: o.append((a, i)); a = None
    if a is not None: o.append((a, n))
    return [substring(e['g'], a * f, b * f) for a, b in o]
WST = []; WSTe = []
for i, e in enumerate(kr):
    for q in przyZiemi(e):
        if q.length > .2: WST.append(q.buffer(e['w'], quad_segs=4)); WSTe.append(i)
T_WST = STRtree(WST)
CALE = [e['g'].buffer(e['w'], cap_style='flat') for e in kr]; T_CALE = STRtree(CALE); T_OS = STRtree([e['g'] for e in kr])
DOLY = [LineString([e['g'].interpolate(min(1, max(0, m / e['ns'])), normalized=True) for m in range(a, b + 1)]).buffer(e['w'] + .35, cap_style='flat') for e in kr if e['h'] and min(e['h']) < -2 for a, b in [(min(m for m, h in enumerate(e['h']) if h < -2), max(m for m, h in enumerate(e['h']) if h < -2))] if b > a]; T_DOLY = STRtree(DOLY)
def wJezdni(P, r, bez=()): return any(WSTe[j] not in bez and WST[j].distance(P) < r for j in T_WST.query(P.buffer(r)))
def pkt(e, s, b=0):
    """punkt na krawędzi: s metrów od początku, b metrów w prawo"""
    g = e['g']; f = g.length / e['L']; d = min(max(s, 0), e['L']) * f; a, c = g.interpolate(max(0, d - .6)), g.interpolate(min(g.length, d + .6)); k = math.atan2(c.y - a.y, c.x - a.x); q = g.interpolate(d); return q.x - math.sin(k) * b, q.y + math.cos(k) * b, k
# ---------- gdzie zaczyna się skrzyżowanie ----------
def cofnij(i, pocz):
    e = kr[i]; w = e['A'] if pocz else e['B']; o = st[w]
    if len(o) < 2: return 0
    if len(o) == 2:
        return 0
    inne = set(j for j, _ in o if j != i)
    for j, z in o:
        if j != i and kr[j]['L'] < 26: inne |= set(k for k, _ in st[kr[j]['B'] if z > 0 else kr[j]['A']] if k != i)
    P = shapely.union_all([CALE[j].buffer(.3) for j in inne]); lim = min(36, e['L'] * .47); r = 0; s = .5
    while s < lim:
        x = [pkt(e, s if pocz else e['L'] - s, b) for b in (-e['w'], 0, e['w'])]
        if any(P.intersects(Point(a, b)) for a, b, _ in x): r = s
        elif s - r > 7: break
        s += .7
    return min(lim, r + 2.2)
for i, e in enumerate(kr): e['S'] = [cofnij(i, True), cofnij(i, False)]
print('cofnięcia', round(time.time() - T0))
# ---------- pierwszeństwo na końcach krawędzi ----------
SWN = {}
for g in GR:
    for w in g: SWN[(w['e'], w['z'])] = w
STOP = {(i, z): t for i, z, t in ZN}
def koniecW(e, z): return e['B'] if z > 0 else e['A']
def dojazdy(w): return [(j, -z) for j, z in st.get(w, []) if not (kr[j]['j'] and z > 0)]
def prior(i, z):
    """0 równorzędne, 1 z pierwszeństwem, 2 ustąp, 3 stop"""
    e = kr[i]; w = koniecW(e, z); o = st[w]
    if len(o) < 3: return 1
    if (i, z) in STOP: return 3 if STOP[(i, z)] == 0 else 2
    if e['r']: return 1
    if any(kr[j]['r'] for j, _ in o): return 2
    kl = [min(kr[j]['k'], 5) if kr[j]['k'] != 6 else 6 for j, _ in o if not kr[j]['li']] or [e['k']]; k = e['k'] + (.5 if e['li'] else 0); m = min(kl); ile = sum(1 for q in kl if q == m)
    if any((j, y) in STOP for j, y in dojazdy(w) if j != i): return 1
    if k == m: return 1 if max(kl) > m or m < 5 else 0
    return 2 if m < 5 or k >= 6 else 0
for i, e in enumerate(kr): e['pr'] = [prior(i, -1), prior(i, 1)]   # [przy początku, przy końcu]
# ---------- znaki pionowe ----------
ZNA = []; KOD = {}
def kodZ(k): return KOD.setdefault(k, len(KOD))
def postaw(i, s, z, kod, b0=.9, y=0):
    """z: kierunek jazdy, dla którego jest znak (stoi po prawej)"""
    e = kr[i]
    if s < 1 or s > e['L'] - 1 or e['h'] and abs(e['h'][min(e['ns'], round(s / e['L'] * e['ns']))]) > 1: return False
    for d in (0, .5, 1, 1.6, 2.4, 3.4):
        x, zz, k = pkt(e, s, z * (e['w'] + b0 + d))
        if not wJezdni(Point(x, zz), .45): ZNA.append((x, zz, k if z > 0 else k + math.pi, kodZ(kod), y)); return True
    return False
for i, e in enumerate(kr):
    dm = 50 if e['m'] or e['k'] == 5 else 90
    for z in (1, -1):
        if z < 0 and e['j']: continue
        w0, w1 = (e['A'], e['B']) if z > 0 else (e['B'], e['A']); s0, s1 = (e['S'][0], e['L'] - e['S'][1]) if z > 0 else (e['L'] - e['S'][1], e['S'][0]); p = e['pr'][1 if z > 0 else 0]; o0, o1 = st[w0], st[w1]
        if len(o1) > 2 and not e['r'] and e['L'] > 16:
            if any(kr[j]['r'] for j, _ in o1): postaw(i, s1 - z * 1.2, z, 'C-12+A-7')
            elif (i, z) not in SWN and not any(abs(w['s'] - s1) < 30 for u, w in SWN.items() if u == (i, z)):
                if p == 3: postaw(i, s1 - z * 1.2, z, 'B-20')
                elif p == 2 and not e['li']: postaw(i, s1 - z * 1.2, z, 'A-7')
                elif p == 1 and e['k'] <= 3 and e['L'] > 45: postaw(i, s1 - z * 9, z, 'D-1')
        if len(o0) > 2 and e['L'] > 50 and not e['r'] and e['k'] < 6:
            inne = [kr[j]['l'] for j, _ in o0 if j != i and kr[j]['n'] == e['n'] and kr[j]['k'] < 6]
            if e['l'] != dm and e['l'] in (20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140) and (not inne or any(q != e['l'] for q in inne) or e['L'] > 260): postaw(i, s0 + z * 9, z, 'B-33:%d' % e['l'])
        if e['k'] == 6 and e['L'] > 30 and any(kr[j]['k'] < 6 for j, _ in o0): postaw(i, s0 + z * 2.5, z, 'D-40')
        if e['j'] and len(o0) > 2 and e['L'] > 45 and not e['r'] and not e['li'] and 3 <= e['k'] < 7 and any(not kr[j]['j'] for j, _ in o0): postaw(i, s0 + 2, 1, 'D-3')
    if e['j'] and len(st[e['B']]) > 2 and e['L'] > 45 and not e['r'] and not e['li'] and 3 <= e['k'] < 7: postaw(i, e['L'] - e['S'][1] - 1.5, -1, 'B-2')
for z in Z:
    if 'nr' not in z:
        for y in ((1,) if kr[z['e']]['j'] else (1, -1)): postaw(z['e'], z['s'] - y * 2.6, y, 'D-6')
for g in GR:
    for w in g:
        e = kr[w['e']]; w['b'] = e['w'] + .8
        for d in (0, .4, .9, 1.5, 2.2):
            x, zz, _ = pkt(e, w['s'], w['z'] * (e['w'] + .7 + d))
            if not wJezdni(Point(x, zz), .35): w['b'] = e['w'] + .7 + d; break
# ---------- tabliczki z nazwami ulic ----------
TAB = []; stoi = []
for w, o in st.items():
    if len(o) < 3: continue
    r = []
    for j, z in o:
        e = kr[j]; x, y, k = pkt(e, min(12, e['L'] / 2) if z > 0 else e['L'] - min(12, e['L'] / 2)); r.append((math.atan2(y - WZ[w][1], x - WZ[w][0]), e['n'], e['w'], k))
    r.sort(); ile = 0
    if len(set(q[1] for q in r if q[1])) < 2 or any(math.hypot(WZ[w][0] - a, WZ[w][1] - b) < 16 for a, b in stoi[-400:]): continue
    luki = sorted(((((r[(i + 1) % len(r)][0] - q[0]) % (2 * math.pi)) or 2 * math.pi, i) for i, q in enumerate(r)), key=lambda x: abs(x[0] - math.pi / 2))
    for l, i in luki:
        a, b = r[i], r[(i + 1) % len(r)]
        if a[1] == b[1] or not a[1] or not b[1] or l < .7 or l > 2.7 or ile > 1: continue
        k = a[0] + l / 2; d = 4
        while d < 24 and wJezdni(Point(WZ[w][0] + math.cos(k) * d, WZ[w][1] + math.sin(k) * d), 1.1): d += .5
        if d < 24: TAB.append((WZ[w][0] + math.cos(k) * d, WZ[w][1] + math.sin(k) * d, a[1], a[3], b[1], b[3])); ile += 1
    if ile: stoi.append(WZ[w])
print('znaki', len(ZNA), 'tabliczki', len(TAB), round(time.time() - T0))
# ---------- pozostałe warstwy ----------
poz0 = lambda r: any(x['value'] for x in r['level_rules'] or [])
PIESZE, ROWER, SERW, POLNE, PCH = [], [], [], [], []
for r, q in S['inne']:
    if poz0(r): continue
    k, s = r['class'], r['subclass']
    if k in ('footway', 'steps'): (PIESZE if s != 'crosswalk' else []).append((q, 1.0)); PCH.append(q) if k == 'footway' and s != 'crosswalk' else None
    elif k == 'cycleway': ROWER.append((q, 1.1))
    elif k == 'path': PIESZE.append((q, .75))
    elif k == 'track': POLNE.append((q, 1.35))
    elif k in ('service', 'unknown', 'living_street'): SERW.append((q, 1.55 if s == 'driveway' else 2.5))
LU = wczytaj('land_use', ['class', 'subtype', 'names']); LA = wczytaj('land', ['class', 'subtype', 'source_tags']); WA = wczytaj('water', ['class', 'subtype', 'level']); IN = wczytaj('infrastructure', ['class', 'subtype', 'source_tags', 'names', 'level']); BU = wczytaj('building', ['class', 'subtype', 'height', 'num_floors', 'is_underground', 'min_height', 'roof_shape', 'names', 'level', 'roof_color', 'facade_color', 'facade_material']); PL = wczytaj('place', ['taxonomy', 'confidence', 'names', 'operating_status'])
pol = lambda q: q.geom_type in ('Polygon', 'MultiPolygon')
P_ = lambda l: [shapely.make_valid(q).simplify(.4) for q in l]
wars = {
 'parking': P_([q for r, q in IN if r['class'] == 'parking' and pol(q) and not r['level']]),
 'plac': P_([q for r, q in LU if r['class'] in ('pedestrian', 'plaza') and pol(q)] + [q for r, q in IN if r['class'] == 'platform' and pol(q) and not r['level']]),
 'woda': P_([q for r, q in WA if pol(q) and not r['level']]) + [q.buffer({'river': 3.2, 'stream': 1.1}[r['class']], quad_segs=1) for r, q in WA if q.geom_type == 'LineString' and r['class'] in ('river', 'stream') and not r['level']],
 'boisko': P_([q for r, q in LU if r['class'] in ('pitch', 'playground', 'track') and pol(q)]), 'piasek': P_([q for r, q in LA if r['subtype'] == 'sand' and pol(q)]),
 'las': P_([q for r, q in LA if r['subtype'] == 'forest' and pol(q)]), 'pole': P_([q for r, q in LU if r['class'] in ('farmland', 'plant_nursery', 'greenhouse_horticulture') and pol(q)]),
 'laka': P_([q for r, q in LU if r['class'] in ('meadow', 'orchard') and pol(q)] + [q for r, q in LA if r['class'] in ('grassland', 'scrub', 'wetland', 'heath') and pol(q)]),
 'trawnik': P_([q for r, q in LU if r['class'] in ('grass', 'park', 'garden', 'village_green', 'flowerbed', 'cemetery', 'allotments') and pol(q)])}
PARKI = P_([q for r, q in LU if r['class'] in ('park', 'cemetery', 'village_green', 'allotments', 'orchard') and pol(q)]); OSIEDLA = P_([q for r, q in LU if r['class'] in ('residential', 'allotments', 'farmyard') and pol(q)]); PRZEM = P_([q for r, q in LU if r['class'] in ('industrial', 'commercial', 'retail', 'railway', 'garages', 'works') and pol(q)])
DR = [q for r, q in LA if r['class'] == 'tree' and q.geom_type == 'Point']; IGL = set(); 
for r, q in LA:
    if r['class'] == 'tree' and q.geom_type == 'Point' and dict(r['source_tags'] or []).get('leaf_type') == 'needleleaved': IGL.add((round(q.x, 1), round(q.y, 1)))
for r, q in LA:
    if r['class'] == 'tree_row' and q.geom_type == 'LineString':
        for i in range(int(q.length // 8) + 1): DR.append(q.interpolate(i * 8))
PLOTY = [(q if not pol(q) else q.exterior if q.geom_type == 'Polygon' else None, {'fence': 0, 'wall': 1, 'hedge': 2, 'guard_rail': 3, 'retaining_wall': 1}[r['class']]) for r, q in IN if r['class'] in ('fence', 'wall', 'hedge', 'guard_rail', 'retaining_wall') and not r['level']]; PLOTY = [x for x in PLOTY if x[0] is not None and x[0].length > 2]
DROB = [(q if q.geom_type == 'Point' else q.centroid, {'bench': 0, 'waste_basket': 1, 'bus_stop': 2, 'waste_disposal': 3, 'recycling': 3, 'fire_hydrant': 4, 'post_box': 5, 'fountain': 6, 'artwork': 7, 'vending_machine': 8, 'power_tower': 9, 'communication_tower': 10, 'mobile_phone_tower': 10, 'silo': 11, 'storage_tank': 11}[r['class']], r) for r, q in IN if r['class'] in ('bench', 'waste_basket', 'bus_stop', 'waste_disposal', 'recycling', 'fire_hydrant', 'post_box', 'fountain', 'artwork', 'vending_machine', 'power_tower', 'communication_tower', 'mobile_phone_tower', 'silo', 'storage_tank')]
LAMP = [q for r, q in IN if r['class'] == 'street_lamp' and q.geom_type == 'Point']
dz = collections.defaultdict(list)
for n, q in S['dziel']: dz[n].append(q)
STARE = shapely.union_all([q for n in ('Centrum', 'Stare Polesie', 'Fabryczna', 'Stare Miasto', 'Górniak', 'Stare Bałuty') for q in dz[n]]); GESTE = shapely.union_all([q for n in ('Centrum', 'Stare Polesie', 'Fabryczna') for q in dz[n]]); shapely.prepare(STARE); shapely.prepare(GESTE)
T_PRZ, T_PCH = STRtree(PRZEM), STRtree(PCH)
# ---------- prawdziwe adresy ----------
ADR = []
if os.path.exists(D + 'adresy.parquet'):
    t_ = pq.read_table(D + 'adresy.parquet'); g_ = rzut(shapely.from_wkb(np.array(t_['geometry'].to_pylist(), dtype=object))); w_ = shapely.intersects(OBSZAR, g_)
    for r, q, w in zip(t_.select(['street', 'number', 'address_levels']).to_pylist(), g_, w_):
        if w and r['number'] and len(r['number']) < 9: ADR.append((q, r['number'].upper(), re.sub(r'^(ul\.|ulica) ', '', r['street'] or r['address_levels'][-1]['value']).strip()))
print('adresy', len(ADR), round(time.time() - T0))
def rodzB(r, q, adr=0):
    """(rodzaj, wysokość) budynku; adr = na budynku stoi numer domu"""
    c, s, A = r['class'], r['subtype'], q.area; h = r['height'] or 0; n = r['num_floors'] or 0; cp = q.representative_point(); stare = STARE.contains(cp); los = random.Random(int(cp.x * 7 + cp.y * 13)); h = h or n * 3.1
    if c in ('roof', 'carport', 'shelter'): return 9, min(h or 3.4, 7)
    if s == 'religious' and c != 'presbytery': return (6 if A > 90 else 5), h or (13 if A > 250 else 7 if A > 90 else 2.6)
    wies = not MIASTO.contains(cp)
    if adr and q.area > 55 and c in ('shed', 'outbuilding', 'hut', 'farm_auxiliary', 'service', 'cabin'): return 0, h or los.choice([4, 6.2, 6.2])
    if c in ('hut', 'cabin') and A > 90: c = 'house'
    if c in ('garage', 'garages', 'shed', 'outbuilding', 'farm_auxiliary', 'service', 'hut', 'allotment_house', 'guardhouse', 'sty', 'kiosk', 'stable'): return 5, h or los.uniform(2.6, 4.4)
    if c in ('industrial', 'warehouse', 'manufacture', 'hangar', 'barn', 'supermarket', 'greenhouse', 'glasshouse', 'transportation') or s in ('industrial', 'agricultural'): return (7 if stare and A > 500 and h > 9 else 4), h or los.uniform(5, 9)
    if c in ('retail', 'commercial') or s == 'commercial' and c not in ('office', 'hotel'): return (8 if (h or 5) < 8 else 3), h or (4.6 if A < 800 else 7)
    if s in ('education', 'medical', 'civic', 'entertainment') or c in ('office', 'hotel'): return 3, h or los.choice([7, 10, 13])
    if c in ('house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'cabin', 'presbytery'): return (0 if (h or 6) < 11.5 else 2 if stare else 1), h or los.choice([4, 6.2, 6.2])
    if c in ('apartments', 'residential', 'dormitory'):
        if wies and not h and A < 900: return 0, los.choice([6.2, 6.2, 8.4]) if A > 260 else los.choice([4, 6.2])
        if stare and (h or 14) < 25: return 2, h or los.choice([10.5, 14, 14, 17])
        return (0 if h and h < 7 and A < 260 else 1), h or los.choice([13, 15.5, 15.5])
    if stare and A > 85 and (h or 12) < 25: return (2 if (h or 12) > 6 else 5), h or los.choice([7, 10.5, 14, 14])
    if A < 42 or h and h < 3 and A < 200: return 5, h or los.uniform(2.6, 3.4)
    if any(PRZEM[i].contains(cp) for i in T_PRZ.query(cp)): return (4 if A > 150 else 5), h or los.uniform(4, 8)
    if A < 330 and (h or 6) < 11: return 0, h or los.choice([4, 6.2, 6.2])
    if (h or 0) >= 11: return 1, h
    return (4 if A > 600 else 0), h or los.uniform(5, 7)
# rodzaj instytucji: 1 szkoła, 2 przedszkole, 3 uczelnia, 4 szpital i przychodnia, 5 biuro, 6 hotel, 7 urząd, biblioteka, straż; z klasy budynku albo z terenu, na którym stoi
INST_K = {'school': 1, 'kindergarten': 2, 'university': 3, 'college': 3, 'hospital': 4, 'office': 5, 'hotel': 6}; INST_S = {'education': 1, 'medical': 4, 'civic': 7}; INST_T = [(INST_K[r['class']], q) for r, q in LU if r['class'] in ('school', 'kindergarten', 'university', 'college', 'hospital') and pol(q)]; T_INST = STRtree([q for _, q in INST_T])
def instytucja(r, q, rd):
    c, s, A = r['class'], r['subtype'], q.area
    if rd == 9 or c in ('dormitory', 'garage', 'garages', 'shed', 'roof', 'service', 'house', 'detached', 'apartments', 'residential', 'terrace', 'semidetached_house') or s in ('religious', 'industrial', 'agricultural', 'outbuilding', 'residential') or A < 90: return 0
    if c in INST_K: return INST_K[c]
    if s in INST_S and rd == 3: return INST_S[s]
    if c is None and A > 150: return next((INST_T[i][0] for i in T_INST.query(q.representative_point(), predicate='within')), 0)
    return 0
B = []
# prawdziwe kolory dachów z ortofotomapy (lodz_dachy.py) albo z satelity (lodz_satelita.py), jeżeli są
DK = {}; DSAT = False
if os.path.exists(D + 'dachy.npz'): _d = np.load(D + 'dachy.npz'); DK = {(float(a), float(b)): int(k) & 0xffffff for a, b, k in zip(_d['x'], _d['y'], _d['k']) if k}; DSAT = 'satelita' in _d.files   # z satelity kolory są już gotowe i ustępują kolorom z mapy
def barwa(k):
    """zdjęcie lotnicze jest blade i jasne, więc kolor wraca do nasycenia materiału"""
    v = [k >> 16 & 255, k >> 8 & 255, k & 255]; j = sum(v) / 3; v = [max(12, min(236, (j + (c - j) * 1.35) * .92 - 6)) for c in v]; return '#%02x%02x%02x' % tuple(round(c) for c in v)
for r, q in BU:
    if DK: _c = q.centroid; _k = DK.get((float(np.round(_c.x, 1)), float(np.round(_c.y, 1)))); r['roof_color'] = r['roof_color'] or (_k and '#%06x' % _k) or None if DSAT else barwa(_k) if _k else r['roof_color']
    if r['is_underground'] or (r['level'] or 0) < 0: continue
    for g in (q.geoms if q.geom_type == 'MultiPolygon' else [q]):
        if g.geom_type != 'Polygon' or g.area < 7: continue
        g = shapely.make_valid(g.simplify(.35))
        if g.geom_type == 'Polygon': B.append([Polygon(g.exterior, [h for h in g.interiors if Polygon(h).area > 12]), r])
T_B = STRtree([b[0] for b in B]); print('budynki', len(B), round(time.time() - T0))
NUM = collections.defaultdict(list)
def przypnijAdresy():
    """każdy adres trafia na budynek, w którym leży, a gdy stoi obok, na najbliższy dom bez numeru"""
    reszta = []; pary = []; male = ('garage', 'garages', 'shed', 'outbuilding', 'service', 'guardhouse', 'kiosk', 'sty', 'stable', 'greenhouse')
    for a, (q, n, u) in enumerate(ADR):
        k = [i for i in T_B.query(q) if B[i][0].contains(q) and B[i][1]['class'] not in ('roof', 'carport', 'shelter')]; k = max(k, key=lambda i: B[i][0].area) if k else None
        if k is None: reszta.append(a)
        elif all(x[1] != n or x[2] != u for x in NUM[k]) and len(NUM[k]) < 4: NUM[k].append((q, n, u))
    for a in reszta:
        for i in T_B.query(ADR[a][0].buffer(32)):
            c = B[i][1]['class']; d = B[i][0].distance(ADR[a][0])
            if d < 32 and i not in NUM and c not in ('roof', 'carport', 'shelter') and B[i][0].area > 28: pary.append((d + (12 if c in male else 0) + (10 if B[i][0].area < 60 else 0), a, int(i)))
    zaj = set(); gdzie = set()
    for d, a, i in sorted(pary):
        if a in gdzie or i in zaj: continue
        gdzie.add(a); zaj.add(i); NUM[i].append(ADR[a])
    print('numery', sum(map(len, NUM.values())), 'bez budynku', len(reszta) - len(gdzie), round(time.time() - T0))
przypnijAdresy()
TYPY = {}
for i, b in enumerate(B):   # dom nigdy nie stoi na jezdni
    k = [WST[j] for j in T_WST.query(b[0]) if WST[j].intersects(b[0])]; rh = rodzB(b[1], b[0], i in NUM); ty = instytucja(b[1], b[0], rh[0]); b.append((3 if ty and rh[1] > 2.9 else rh[0], rh[1])); TYPY[i] = ty
    if k:
        q = b[0].difference(shapely.union_all(k).buffer(.5)); q = max(q.geoms, key=lambda x: x.area) if hasattr(q, 'geoms') and len(q.geoms) else q
        b[0] = q if q.geom_type == 'Polygon' and q.area > 9 else None
    n = (b[1]['names'] or {}).get('primary'); b.append(n); b.append(i)
drz = {k: STRtree(v) for k, v in wars.items()}; T_PI, T_RO, T_SE, T_PO = [STRtree([q for q, _ in l]) for l in (PIESZE, ROWER, SERW, POLNE)]; T_DR = STRtree(DR); T_PL = STRtree([q for q, _ in PLOTY]); T_DB = STRtree([q for q, _, _ in DROB]); T_LA = STRtree(LAMP); T_PA, T_OS_ = STRtree(PARKI), STRtree(OSIEDLA); T_TR = STRtree([LineString(t[2]) for t in TO]); T_KO = STRtree([q for _, q in S['ko']]); LT = [LineString(t[2]) for t in TO]
# po której stronie ulicy trzeba dorysować chodnik (gdy mapa nie ma osobnego)
CHW = {}
def chodnik(i, z):
    e = kr[i]
    if e['k'] in (0, 7) or e['h'] and max(map(abs, e['h'])) > 2 or e['r']: return 0
    n = max(3, int(e['L'] / 14)); jest = 0; dom = 0
    for m in range(n):
        s = (m + .5) * e['L'] / n; a, b = pkt(e, s, z * (e['w'] + .4)), pkt(e, s, z * (e['w'] + 9)); l = LineString([a[:2], b[:2]])
        if any(PCH[j].intersects(l) for j in T_PCH.query(l)): jest += 1
        c = Point(pkt(e, s, z * (e['w'] + 14))[:2])
        if len(T_B.query(c.buffer(14))): dom += 1
        if any(WSTe[j] != i and WST[j].intersects(l) and kr[WSTe[j]]['n'] == e['n'] for j in T_WST.query(l)): jest += 1
    if jest / n > .45: return 0
    if not e['m'] or e['k'] == 6: return 0
    c = e['g'].interpolate(.5, normalized=True)
    if GESTE.contains(c): return 3.2
    return 2.0 if dom / n > .3 and (e['k'] < 5 or STARE.contains(c) or c.distance(Point(0, 0)) < 6500) else 0
CH = []; CHl = []; SCI = []; AUTA = []; ZEK = collections.defaultdict(list)
for z in Z: ZEK[z['e']].append(z)
for i, e in enumerate(kr):
    for z in (1, -1):
        w = CHW[(i, z)] = chodnik(i, z); pk = w > 3 and e['k'] in (4, 5) and (i % 2 == 0) == (z > 0) and e['L'] > 40
        if pk:   # auta zaparkowane przy krawężniku, jak w śródmieściu
            s = e['S'][0] + 9
            while s < e['L'] - e['S'][1] - 9:
                x, y, k = pkt(e, s, z * (e['w'] + 1.02)); P = Point(x, y); s += 5.9
                if random.Random(int(x * 11 + y * 7)).random() < .62 and not any(abs(q['s'] - s + 5.9) < 8 for q in ZEK.get(i, ())) and not any(SERW[j][0].distance(P) < SERW[j][1] + 3.2 for j in T_SE.query(P.buffer(6))): AUTA.append((x, y, k if z > 0 else k + math.pi))
        if w:
            p = e['g'].buffer(z * -(e['w'] + w) if False else e['w'] + w, cap_style='flat', quad_segs=2); o = e['g'].buffer((e['w'] + w) * -z, single_sided=True, cap_style='flat', quad_segs=2)
            CH.append(o)
            l = e['g'].offset_curve(-z * (e['w'] + (2.7 if pk else min(w, 2.4) / 2 + .1))); 
            for q in (l.geoms if l.geom_type == 'MultiLineString' else [l]):
                if q.length > 10: CHl.append(q)
T_CH = STRtree(CH); print('chodniki', len(CH), round(time.time() - T0))
T_CHl = STRtree(CHl)
# ---------- posesje: płoty od ulicy, podjazdy i auta przed domami ----------
KR2 = kr + [dict(g=q, L=q.length, w=w, S=(2, 2), k=6, h=None, m=0, j=0, n=-1) for q, w in SERW if w > 2 and q.length > 55]; T_L2 = STRtree([e['g'] for e in KR2[len(kr):]]) if len(KR2) > len(kr) else None
def droga(c, j):
    """najbliższa droga do domu: ulica albo dojazd bez nazwy"""
    if T_L2 is None: return j
    i = len(kr) + int(T_L2.nearest(c)); return i if KR2[i]['g'].distance(c) + 3 < kr[j]['g'].distance(c) else j
DZI = collections.defaultdict(list); PLOT = []; PODJ = []; KRZ = []; FRO = {}; BRA = {}; cen = [(b[0].representative_point(), b[4]) for b in B if b[0] is not None and b[2][0] == 0]
for (c, i), j in zip(cen, T_OS.nearest([c for c, _ in cen])):
    j = droga(c, int(j)); e = KR2[j]; g = e['g']; FRO[i] = g.interpolate(g.project(c))
    if e['k'] not in (3, 4, 5, 6) or e['h'] and max(map(abs, e['h'])) > 2: continue
    f = g.project(c)
    if g.interpolate(f).distance(c) > e['w'] + 32: continue
    s = f / g.length * e['L']; x, y, k = pkt(e, s); C, Sn = math.cos(k), math.sin(k); bok = 1 if -(c.x - x) * Sn + (c.y - y) * C > 0 else -1; p = list(B[i][0].exterior.coords); la = [(-(a - x) * Sn + (b - y) * C) * bok for a, b in p]; wz = [(a - x) * C + (b - y) * Sn for a, b in p]; DZI[(int(j), bok)].append([s + min(wz), s + max(wz), min(la), max(la), i])
for (j, bok), l in DZI.items():
    e = KR2[j]; l.sort(key=lambda q: q[0] + q[1]); m = []
    for q in l:
        if m and q[0] < m[-1][1] + 1.5:
            if q[2] < m[-1][2]: m[-1] = q
        else: m.append(q)
    for a, q in enumerate(m):
        s0, s1, l0, l1, i = q; los = random.Random(i * 31 + 7); P0 = m[a - 1][1] if a else -99; P1 = m[a + 1][0] if a + 1 < len(m) else 1e9; Lw = max(e['S'][0] + 1, s0 - min(9, (s0 - P0) / 2)); Pw = min(e['L'] - e['S'][1] - 1, s1 + min(9, (P1 - s1) / 2)); w = CHW.get((j, bok), 0); b0 = e['w'] + (w + .3 if w else 1.6); sr = (s0 + s1) / 2; at = lambda s, b: pkt(e, s, b * bok)[:2]
        for _ in range(8):
            P = Point(at(sr, b0))
            if any(PCH[u].distance(P) < 1.5 for u in T_PCH.query(P.buffer(1.6))): b0 += .7
            else: break
        if l0 < e['w'] + .5 or Pw - Lw < 5: continue
        gp, gl = Pw - s1, s0 - Lw; bok_ = max(gp, gl) >= 3.3; g = (s1 + min(gp, 6.5) / 2 if gp >= gl else s0 - min(gl, 6.5) / 2) if bok_ else sr; dg = l0 + 5 if bok_ else l0 - .2
        if dg - e['w'] > 2.5: PODJ.append(LineString([at(g, e['w'] - .2), at(g, dg)]).buffer(1.5, cap_style='flat')); PODJ.append(LineString([at(sr, min(b0 + .5, l0)), at(sr, l0)]).buffer(.7, cap_style='flat')) if bok_ and l0 - b0 > 1.6 else None
        if l0 - b0 > 1.1:
            t = los.choice([4, 4, 4, 5, 5, 6, 7, 7, 2]); li = lambda a, b: [at(a + (b - a) * u / max(1, round((b - a) / 7)), b0) for u in range(max(1, round((b - a) / 7)) + 1)]
            for a_, b_ in ((Lw, g - 1.75), (g + 1.75, Pw)):
                if b_ - a_ > .6: PLOT.append((LineString(li(a_, b_)), t))
            if t != 2: ga = g - 1.95 if g - 1.75 - Lw > .6 else g + 1.95; x, y = at(ga, b0 - .12); BRA[i] = (x, y, pkt(e, g)[2] - math.pi / 2 * bok)   # tabliczka przy bramie
            gleb = l1 + 9; PLOT.append((LineString([at(Pw, b0), at(Pw, gleb)]), 5 if t != 7 else 7))
            if P0 < s0 - 24: PLOT.append((LineString([at(Lw, b0), at(Lw, gleb)]), 5))
            for _ in range(los.randint(0, 4)): KRZ.append((*at(los.uniform(Lw + 1, Pw - 1), b0 + los.uniform(.9, max(1, l0 - b0 - 1))), los.random() < .55, los.uniform(.2, .5)))
        if los.random() < .5 and dg - b0 > 5: x, y = at(g, dg - 2.6); AUTA.append((x, y, pkt(e, g)[2] + (math.pi / 2 if los.random() < .6 else -math.pi / 2)))
T_PT, T_PD, T_KR, T_AU = STRtree([q for q, _ in PLOT]), STRtree(PODJ), STRtree([Point(q[:2]) for q in KRZ]), STRtree([Point(q[:2]) for q in AUTA])
# ---------- prawdziwe lokale: nazwy na ścianach ----------
LOK = lokale(PL); SZY, WOL = przypnij(LOK, B, CALE, PCH + [q.buffer(w) for q, w in SERW] + CH); WOLk = collections.defaultdict(list)
for q in WOL: WOLk[(math.floor(q[0] / KOM), math.floor(q[1] / KOM))].append(q)
def tabliczka(p, q, s):
    """ściana i miejsce na tabliczkę: najbliżej punktu adresu, od strony drogi s"""
    m = None
    for a, b in zip(p, p[1:] + p[:1]):
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        if d < 1.2: continue
        nx, ny = (b[1] - a[1]) / d, -(b[0] - a[0]) / d; u = min(d - .5, max(.5, ((q.x - a[0]) * (b[0] - a[0]) + (q.y - a[1]) * (b[1] - a[1])) / d)); x, y = a[0] + (b[0] - a[0]) * u / d, a[1] + (b[1] - a[1]) * u / d; o = math.hypot(x - q.x, y - q.y); z = (s.x - x) * nx + (s.y - y) * ny; w = o + (0 if z > 0 else 30) + math.hypot(s.x - x, s.y - y) * .3
        if m is None or w < m[0]: m = (w, x, y, math.atan2(ny, nx))
    return m[1:] if m else None
print('posesje', len(PLOT), 'auta', len(AUTA), 'lokale', len(LOK), 'na ścianach', sum(map(len, SZY.values())), round(time.time() - T0))
hexk = lambda t: (lambda v: 1 + ((v >> 20 & 15) << 8 | (v >> 12 & 15) << 4 | v >> 4 & 15))(int(t[1:7], 16)) if t and len(t) == 7 and t[0] == '#' else 0
DACH = {'flat': 1, 'gabled': 2, 'half_hipped': 2, 'gambrel': 2, 'saltbox': 2, 'hipped': 3, 'pyramidal': 4, 'skillion': 5, 'round': 6, 'mansard': 7}
ZNk = collections.defaultdict(list); TBk = collections.defaultdict(list)
for z in ZNA: ZNk[(math.floor(z[0] / KOM), math.floor(z[1] / KOM))].append(z)
for z in TAB: TBk[(math.floor(z[0] / KOM), math.floor(z[1] / KOM))].append(z)
ZEB = [(pkt(kr[z['e']], z['s']), kr[z['e']]['w']) for z in Z]; T_ZEB = STRtree([Point(z[0][:2]) for z in ZEB])
def F_(g):
    """z mieszanych wyników zostają same pola"""
    if g.geom_type != 'GeometryCollection': return g
    l = [q for q in g.geoms if q.geom_type in ('Polygon', 'MultiPolygon')] or [q for q in g.geoms if q.geom_type in ('LineString', 'MultiLineString')]; return shapely.union_all(l) if l else Polygon()
def F1(g, wz): return F_(g)
U = lambda l: F_(shapely.union_all([F_(q) for q in l if not q.is_empty], grid_size=.1)) if l else Polygon()
R_ = lambda a, b: a if b.is_empty or a.is_empty else F1(shapely.difference(F1(a, a), b, grid_size=.1), a)
C_ = lambda a, b: a if a.is_empty else F1(shapely.intersection(a, b, grid_size=.1), a)
print('instytucje', collections.Counter(TYPY.values()))
def pola(g, mn=1.0): return [q for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.geom_type == 'Polygon' and q.area >= mn]
def linie(g, mn=.6):
    if hasattr(g, 'geoms'): return [x for q in g.geoms for x in linie(q, mn)]
    return [g] if g.geom_type in ('LineString', 'LinearRing') and g.length >= mn else []
def kpola(g, X, Y, mn=1.0):
    o = ''
    for q in pola(g, mn):
        rr = [q.exterior] + [h for h in q.interiors if Polygon(h).area > .3]; o += vi(len(rr))
        for r in rr: c = [(x - X, y - Y) for x, y in r.coords[:-1]]; o += vi(len(c)) + kpkt(c)
    return o
def klinie(l, X, Y): return ''.join(vi(len(q.coords)) + kpkt([(x - X, y - Y) for x, y in q.coords]) for q in l)
def komorka(cx, cz):
    X, Y = cx * KOM, cz * KOM; K = box(X, Y, X + KOM, Y + KOM)
    if not OBSZAR.intersects(K): return None
    los = random.Random(cx * 7919 + cz * 104729); M = K.buffer(24, join_style='mitre'); o = {}
    J = T_WST.query(M); as0 = U([C_(WST[j], M) for j in J if WST[j].intersects(M)])
    wz = [Point(WZ[w]).buffer(12 + max(kr[j]['w'] for j, _ in st[w]), quad_segs=3) for w in wezK.get((cx, cz), [])]
    if wz: as0 = U([as0, C_(as0.buffer(4.5, quad_segs=3).buffer(-4.5, quad_segs=3), U(wz))])
    as0 = as0.simplify(.12)
    def wst(T, L, dod=0): return [C_(L[j][0], M).buffer(L[j][1] + dod, quad_segs=1, cap_style='flat') for j in T.query(M) if L[j][0].intersects(M)]
    def wrs(n): return [C_(wars[n][j], M) for j in drz[n].query(M) if wars[n][j].intersects(M)]
    dol = U([DOLY[j] for j in T_DOLY.query(M)])
    park = U(wrs('parking')); se = R_(R_(U([x.simplify(.15) for x in wst(T_SE, SERW)] + [park]), as0), dol); L0 = U([as0, se])
    bud = [b for b in (B[j] for j in T_B.query(M)) if b[0] is not None]
    ro = R_(U(wst(T_RO, ROWER)), L0); pi = R_(R_(U(wst(T_PI, PIESZE) + [C_(CH[j], M) for j in T_CH.query(M)] + wrs('plac')), L0), ro); pi = R_(pi, dol)
    tl = [LT[j] for j in T_TR.query(M)] + [S['ko'][j][1] for j in T_KO.query(M)]; ba = R_(U([C_(q, M).buffer(1.45, quad_segs=1, cap_style='flat') for q in tl]), U([L0, pi, ro, dol])); pg = R_(U(wst(T_PO, POLNE)), U([L0, pi, ro, ba]))
    zabP = U([b[0] for b in bud]); podj = R_(U([C_(PODJ[j], M) for j in T_PD.query(M)]), U([L0, pi, ro, ba, dol])) if len(T_PD.query(M)) else Polygon()
    zaj = U([L0, pi, ro, ba, pg, dol, podj]); wyn = {}
    for n, k in (('woda', 'w'), ('boisko', 't'), ('piasek', 'i'), ('las', 'l'), ('pole', 'f'), ('laka', 'm'), ('trawnik', 'o')):
        g = R_(U(wrs(n)), zaj); wyn[k] = g; zaj = U([zaj, g]) if not g.is_empty else zaj
    gest = GESTE.contains(K.centroid); resz = R_(K, zaj); reszK = 'q' if gest else 'o'
    if gest: zi_ = C_(resz, maska(X, Y, lambda n, p: (n > 57) & (p != 50) | (n > 66))); wyn['o'] = U([wyn['o'], zi_]); wyn['q'] = U([R_(resz, zi_), podj])
    else: br_ = C_(resz, maska(X, Y, lambda n, p: (n < 40) & (p != 40) & (p != 80) & (p != 90))); wyn['q'] = U([br_, podj]); wyn['o'] = U([wyn['o'], R_(resz, br_)])
    wyn.update(a=as0, s=se, p=pi, c=ro, b=ba, g=pg)
    for k, g in wyn.items():
        t = kpola(C_(g, K), X, Y)
        if t: o[k] = t
    # krawężniki
    if not L0.is_empty:
        br = C_(L0.boundary, box(X + .05, Y + .05, X + KOM - .05, Y + KOM - .05)); blisko = U([pi, ro]).buffer(.3); kk = linie(shapely.line_merge(C_(br, blisko))) if not blisko.is_empty else []; rr = linie(shapely.line_merge(R_(br, blisko)))
        # linia obiegu: jezdnia ma być zawsze po prawej stronie linii
        def strona(l):
            c = l.coords; i = len(c) // 2 - 1 if len(c) > 2 else 0; a, b = c[i], c[i + 1]; d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; P = Point((a[0] + b[0]) / 2 - (b[1] - a[1]) / d * .15, (a[1] + b[1]) / 2 + (b[0] - a[0]) / d * .15); return l if L0.contains(P) else LineString(list(c)[::-1])
        if kk: o['k'] = klinie([strona(l) for l in kk], X, Y)
        if rr: o['r'] = klinie([strona(l) for l in rr], X, Y)
    # budynki należące do tej komórki
    bt = ''; nb = 0; zabr = U([b[0].buffer(1.0, quad_segs=1) for b in bud])
    chod = U([pi, L0]); shapely.prepare(chod)
    sz_ = ''; TX = []; kT = {}; ad_ = ''; UX = []; kU = {}
    def ux(t):
        if t not in kU: kU[t] = len(UX); UX.append(t)
        return kU[t]
    def tx(n, p):
        t = n + ('|' + p if p else ''); kT.setdefault(t, len(TX)); TX.append(t) if kT[t] == len(TX) else None; return kT[t]
    for q, r, (rd, h), nz, nrb in bud:
        c = q.representative_point()
        if not K.contains(c): continue
        q = shapely.geometry.polygon.orient(q, 1); p = list(q.exterior.coords)[:-1]; mas = 0
        if rd in (1, 2, 3, 8, 7) and len(p) < 26:
            for i, (a, b) in enumerate(zip(p, p[1:] + p[:1])):
                d = math.hypot(b[0] - a[0], b[1] - a[1])
                if d < 3.5: continue
                nx, ny = (b[1] - a[1]) / d, -(b[0] - a[0]) / d; m = Point((a[0] + b[0]) / 2 + nx * 11, (a[1] + b[1]) / 2 + ny * 11); l = LineString([((a[0] + b[0]) / 2 + nx * .6, (a[1] + b[1]) / 2 + ny * .6), (m.x, m.y)])
                if as0.intersects(l): mas |= 1 << i
        if rd == 0 and nrb in FRO:   # dom jednorodzinny: jedna ściana frontowa, zwrócona do drogi
            s = FRO[nrb]; dx, dy = s.x - c.x, s.y - c.y; dl = math.hypot(dx, dy) or 1; m = (-9, 0); mas = 0
            for i, (a, b) in enumerate(zip(p, p[1:] + p[:1])):
                d = math.hypot(b[0] - a[0], b[1] - a[1])
                if d > 3.4: w = ((b[1] - a[1]) * dx - (b[0] - a[0]) * dy) / d / dl; m = max(m, (min(w, .8) * 3 + min(d, 12) / 12, i))
            if m[0] > 0 and m[1] < 26: mas = 1 << m[1]
        dz_ = [list(i.coords)[:-1] for i in q.interiors]; sg = SZY.get(nrb, ()); fl = (TYPY[nrb] if rd == 3 else 0) << 9 | int(rd == 2 and (any(x[6] in SKLEP for x in sg) or gest and random.Random(nrb).random() < .3)) | DACH.get(r['roof_shape'], 0) << 1 | (16 if r['facade_material'] == 'brick' else 0) | min(15, r['num_floors'] or 0) << 5; bt += vi(rd) + vi(max(1, min(1000, round(h * 4)))) + vi(mas) + vi(fl) + vi(hexk(r['facade_color'])) + vi(hexk(r['roof_color'])) + vi(1 + len(dz_)) + vi(len(p)) + kpkt([(x - X, y - Y) for x, y in p]) + ''.join(vi(len(d)) + kpkt([(x - X, y - Y) for x, y in d]) for d in dz_); nb += 1
        for q1, n, u in NUM.get(nrb, ()):
            s = tabliczka(p, q1, FRO.get(nrb) or kr[T_OS.nearest(c)]['g'].interpolate(kr[T_OS.nearest(c)]['g'].project(c)))
            if nrb in BRA and q1 is NUM[nrb][0][0]: bx, by, bk = BRA[nrb]; ad_ += vi(0) + kpkt([(bx - X, by - Y)]) + vi(round(bk % (2 * math.pi) * 40)) + vi(ux(n)) + vi(ux(u))
            if s: ad_ += vi(nb) + kpkt([(s[0] - X, s[1] - Y)]) + vi(round(s[2] % (2 * math.pi) * 40)) + vi(ux(n)) + vi(ux(u))
        for a, b, d, u, sz, rz, t, n, p in sg: sz_ += vi(nb) + kpkt([(a[0] + (b[0] - a[0]) * u / d - X, a[1] + (b[1] - a[1]) * u / d - Y)]) + vi(round(math.atan2(-(b[0] - a[0]), b[1] - a[1]) % (2 * math.pi) * 40)) + vi(round(sz * 10)) + vi(rz) + vi(t) + vi(tx(n, p))
    if bt: o['B'] = bt
    for x, y, t, n, p in WOLk.get((cx, cz), ()):   # stacje paliw i automaty paczkowe
        P = Point(x, y); i = T_OS.nearest(P); e = kr[i]; s = e['g'].project(P) / e['g'].length * e['L']; x0, y0, k = pkt(e, s); bok = 1 if -(x - x0) * math.sin(k) + (y - y0) * math.cos(k) > 0 else -1
        if t == 12: x, y, _ = pkt(e, s, bok * (e['w'] + 2.6)); k += math.pi / 2; d = 0; ok = math.hypot(x - P.x, y - P.y) < 70
        else:
            b_ = [b[0] for b in bud if b[0].distance(P) < 6]; ok = True
            if b_:
                q = min(b_, key=lambda q: q.distance(P)); g = q.exterior; f = g.project(P); a, b = g.interpolate(max(0, f - .3)), g.interpolate(min(g.length, f + .3)); m = g.interpolate(f); dx, dy = b.y - a.y, -(b.x - a.x); l = math.hypot(dx, dy) or 1; dx, dy = dx / l, dy / l
                if q.contains(Point(m.x + dx * .3, m.y + dy * .3)): dx, dy = -dx, -dy
                x, y, k = m.x + dx * .55, m.y + dy * .55, math.atan2(dy, dx)
            else: k = math.atan2(y0 - y, x0 - x)
        if ok and K.contains(Point(x, y)) and not L0.buffer(.3).contains(Point(x, y)): sz_ += vi(0) + kpkt([(x - X, y - Y)]) + vi(round(k % (2 * math.pi) * 40)) + vi(20) + vi(0) + vi(t) + vi(tx(n, p))
    if sz_: o['R'] = sz_; o['T'] = TX
    if ad_: o['A'] = ad_; o['U'] = UX
    # drzewa
    nie = U([L0.buffer(1.0, quad_segs=1), zabr, pi.buffer(-.5, quad_segs=1), ro.buffer(.4, quad_segs=1), ba.buffer(1.2, quad_segs=1), dol.buffer(1, quad_segs=1), wyn['w'], wyn['t'], podj.buffer(.7, quad_segs=1)]); shapely.prepare(nie); las = wyn['l']; shapely.prepare(las); dr = []; siatka = set()
    def dodaj(x, y, t, s, od):
        kl = (int(x // od), int(y // od))
        if kl in siatka or not (X <= x < X + KOM and Y <= y < Y + KOM): return
        P = Point(x, y)
        if nie.contains(P): return
        siatka.add(kl); dr.append((x, y, t, s))
    for j in T_DR.query(K):
        q = DR[j]
        if not las.contains(q): dodaj(q.x, q.y, 1 if (round(q.x, 1), round(q.y, 1)) in IGL else 0, los.uniform(.75, 1.1), 3)
    for j in T_KR.query(K): x, y, ig, s_ = KRZ[j]; dodaj(x, y, int(ig), s_, 1.6)
    i0, j0 = int((X - GX0) // 10), int((Y - GZ0) // 10); ig0 = .12 if MIASTO.contains(K.centroid) else .3
    for j in range(max(0, j0), min(PO.shape[0], j0 + 25)):   # drzewa tam, gdzie widać je z satelity
        for i in range(max(0, i0), min(PO.shape[1], i0 + 25)):
            if PO[j, i] == 10 and not las.contains(Point(GX0 + i * 10 + 5, GZ0 + j * 10 + 5)):
                for _ in range(1 + (los.random() < .45)): dodaj(GX0 + (i + los.random()) * 10, GZ0 + (j + los.random()) * 10, 1 if los.random() < ig0 else 0, los.uniform(.7, 1.2), 4.2)
    def siej(P, ile, od, igl, sk):
        for q in pola(C_(P, K), 40):
            a, b, c, d = q.bounds; shapely.prepare(q)
            for _ in range(int(q.area / ile + los.random())):
                for _ in range(4):
                    x, y = los.uniform(a, c), los.uniform(b, d)
                    if q.contains(Point(x, y)): (lambda n, p: n > 52 and p != 10)(*piks(x, y)) and dodaj(x, y, 1 if los.random() < igl else 0, los.uniform(*sk), od); break
    siej(R_(U([PARKI[j] for j in T_PA.query(K)]), las), 190, 5, .12, (.8, 1.25))
    if not gest: siej(R_(U([OSIEDLA[j] for j in T_OS_.query(K)]), U([las, wyn['f']])), 430, 6, .35, (.4, .85))
    siej(wyn['m'], 1500, 8, .1, (.4, .9))
    dr.sort(key=lambda d: (int(d[1] - Y) // 12, d[0]))
    if dr:
        t = ''; px = pz = 0
        for x, y, i, s in dr: a, b = round((x - X) * 4), round((y - Y) * 4); t += vz(a - px) + vz(b - pz) + vi(i + 2 * round(s * 12)); px, pz = a, b
        o['D'] = t
    # ogrodzenia
    pl = ''; nieP = U([L0.buffer(.35, quad_segs=1), U([b[0] for b in bud])])
    for j in T_PL.query(K):
        q, t = PLOTY[j]
        for l in linie(R_(C_(q, K), nieP), 1.5): l = l.simplify(.3); pl += vi(t) + vi(len(l.coords)) + kpkt([(x - X, y - Y) for x, y in l.coords])
    if len(T_PT.query(K)):
        nieP = U([L0.buffer(.6, quad_segs=1), pi.buffer(.25, quad_segs=1), ro, zabP.buffer(.3, quad_segs=1), ba.buffer(.6, quad_segs=1), dol, wyn['w'], las] + [PLOTY[j][0].buffer(2.2, quad_segs=1) for j in T_PL.query(K)] + ([q.buffer(2.1, cap_style='flat') for q in []]))
        for j in T_PT.query(K):
            q, t = PLOT[j]
            for l in linie(R_(C_(q, K), nieP), 2.3): pl += vi(t) + vi(len(l.coords)) + kpkt([(x - X, y - Y) for x, y in l.coords])
    if pl: o['F'] = pl
    # latarnie
    la = []
    def lampa(x, y, k, t):
        P = Point(x, y)
        if K.contains(P) and not L0.buffer(.3).contains(P) and not zabr.contains(P) and not any(math.hypot(a - x, b - y) < 15 for a, b, _, _ in la): la.append((x, y, k, t))
    for i in EK.get((cx, cz), []):
        e = kr[i]
        if e['k'] == 0 or e['h'] and max(map(abs, e['h'])) > 2 or e['r'] or not e['m'] and e['k'] < 5 and not any(OSIEDLA[j].distance(e['g']) < 25 for j in T_OS_.query(e['g'].buffer(25))): continue
        n = max(1, round(e['L'] / 34)); z = -1 if i % 2 and not e['j'] else 1
        for m in range(n):
            s = (m + .5) * e['L'] / n; zz = z * (-1 if e['k'] < 3 and not e['j'] and m % 2 else 1); x, y, k = pkt(e, s, zz * (e['w'] + .85))
            if all(math.hypot(ZEB[q][0][0] - x, ZEB[q][0][1] - y) > ZEB[q][1] + 3 for q in T_ZEB.query(Point(x, y).buffer(9))): lampa(x, y, k - math.pi / 2 * zz, 0 if e['k'] < 5 else 1)
    for j in T_LA.query(K):
        q = LAMP[j]; i = T_OS.nearest(q); g = kr[i]['g']; n = g.interpolate(g.project(q)); d = n.distance(q); lampa(q.x, q.y, math.atan2(n.y - q.y, n.x - q.x), 0 if d < 11 and kr[i]['k'] < 5 else 1 if d < 9 else 2)
    if la: o['L'] = ''.join(kpkt([(x - X, y - Y)]) + vi(round((k % (2 * math.pi)) * 20)) + vi(t) for x, y, k, t in la)
    # drobiazgi: ławki, kosze, przystanki...
    dt = ''
    for j in T_DB.query(K):
        q, t, r = DROB[j]
        if L0.contains(q) or zabr.contains(q) and t != 7 or not K.contains(q): continue
        i = T_OS.nearest(q); g = kr[i]['g']; n = g.interpolate(g.project(q)); T = dict(r['source_tags'] or []); k = math.atan2(n.y - q.y, n.x - q.x); dt += vi(t if not (t == 2 and T.get('shelter') == 'yes') else 12) + kpkt([(q.x - X, q.y - Y)]) + vi(round((k % (2 * math.pi)) * 20))
    if dt: o['M'] = dt
    # zaparkowane auta
    pa = ''; miejsca = []
    if not park.is_empty:
        shapely.prepare(park); osie = [SERW[j][0] for j in T_SE.query(K) if SERW[j][0].intersects(park)]; ous = shapely.union_all(osie) if osie else None; zab2 = shapely.prepare(zabr)
        for l in osie:
            for l2 in linie(C_(l, park), 6):
                n = int(l2.length / 2.75)
                for m in range(1, n):
                    p, q = l2.interpolate(m * 2.75), l2.interpolate(m * 2.75 + .3); k = math.atan2(q.y - p.y, q.x - p.x)
                    for z in (1, -1):
                        if los.random() < .42: continue
                        x, y = p.x - math.sin(k) * z * 5.4, p.y + math.cos(k) * z * 5.4; a = LineString([(x - math.sin(k) * 2.2, y + math.cos(k) * 2.2), (x + math.sin(k) * 2.2, y - math.cos(k) * 2.2)]).buffer(.9, cap_style='flat')
                        if K.contains(Point(x, y)) and park.contains(a) and ous.distance(a) > 1.6 and not zabr.intersects(a) and not as0.intersects(a) and all(math.hypot(x - u, y - v) > 2.6 for u, v in miejsca): miejsca.append((x, y)); pa += kpkt([(x - X, y - Y)]) + vi(round(((k + math.pi / 2 + (math.pi if los.random() < .5 else 0)) % (2 * math.pi)) * 20))
    for j in T_AU.query(K):
        x, y, k = AUTA[j]; c, s = math.cos(k) * 2.1, math.sin(k) * 2.1; a = LineString([(x - c, y - s), (x + c, y + s)]).buffer(.88, cap_style='flat')
        if K.contains(Point(x, y)) and not zabP.buffer(.25).intersects(a) and not L0.intersects(a.buffer(-.15)) and all(math.hypot(x - u, y - v) > 2.6 for u, v in miejsca): miejsca.append((x, y)); pa += kpkt([(x - X, y - Y)]) + vi(128 + round((k % (2 * math.pi)) * 20))
    if pa: o['C'] = pa
    # którędy chodzą piesi
    sc = []; zak = U([L0.buffer(.2, quad_segs=1), U([b[0].buffer(.4) for b in bud])])
    for l in [CHl[j] for j in T_CHl.query(K)] + [PCH[j] for j in T_PCH.query(K) if any(kr[i]['g'].distance(PCH[j]) < 20 for i in T_OS.query(PCH[j].buffer(20)))]:
        for q in linie(R_(C_(l, K), zak), 9): sc.append(q.simplify(.4))
    if sc: o['P'] = klinie(sc, X, Y)
    if ZNk.get((cx, cz)): o['Z'] = ''.join(kpkt([(x - X, y - Y)]) + vi(round((k % (2 * math.pi)) * 20)) + vi(c) for x, y, k, c, _ in ZNk[(cx, cz)])
    if TBk.get((cx, cz)): o['N'] = ''.join(kpkt([(x - X, y - Y)]) + vi(a) + vi(round((ka % (2 * math.pi)) * 20)) + vi(b) + vi(round((kb % (2 * math.pi)) * 20)) for x, y, a, ka, b, kb in TBk[(cx, cz)])
    return o
wezK = collections.defaultdict(list)
for w, o in st.items():
    if len(o) > 2:
        x, y = WZ[w]
        for cx in range(math.floor((x - 45) / KOM), math.floor((x + 45) / KOM) + 1):
            for cz in range(math.floor((y - 45) / KOM), math.floor((y + 45) / KOM) + 1): wezK[(cx, cz)].append(w)
EK = collections.defaultdict(set)
for i, e in enumerate(kr):
    for s in range(0, int(e['L']) + 20, 20): x, y, _ = pkt(e, s); EK[(math.floor(x / KOM), math.floor(y / KOM))].add(i)
EK = {k: sorted(v) for k, v in EK.items()}
def kafel(t):
    kx, kz = t; o = []; bl = 0
    for j in range(KAF):
        for i in range(KAF):
            try: o.append(komorka(kx * KAF + i, kz * KAF + j))
            except Exception as ex: o.append({}); bl += 1; print('błąd', kx * KAF + i, kz * KAF + j, repr(ex)[:200], flush=True)
    if not any(o): return t, 0, bl
    tx = 'LODZ_K("%d_%d",%s);\n' % (kx, kz, json.dumps([x if x else 0 for x in o], separators=(',', ':'), ensure_ascii=False)); open(W + 'k%d_%d.js' % (kx, kz), 'w', encoding='utf-8').write(tx); return t, len(tx), bl
if __name__ == '__main__':
    a, b, c, d = OBSZAR.bounds; R = [math.floor(q / KOM / KAF) for q in (a, b, c, d)]
    wyb = [tuple(map(int, q.split(','))) for q in sys.argv[3:] if ',' in q]
    if len(sys.argv) > 6 and not wyb: R = list(map(int, sys.argv[3:7]))
    zad = [(x, z) for x in range(R[0], R[2] + 1) for z in range(R[1], R[3] + 1) if OBSZAR.intersects(box(x * KOM * KAF, z * KOM * KAF, (x + 1) * KOM * KAF, (z + 1) * KOM * KAF))]; print('kafle', len(zad), round(time.time() - T0), flush=True)
    zad = wyb or zad
    with mp.Pool(4) as P: w = list(P.imap_unordered(kafel, zad))
    # wysokości terenu co 50 m, w decymetrach, zapisane jako różnice
    from scipy.ndimage import map_coordinates
    q = np.load(D + 'teren10.npz'); T0_, T1_ = (R[0] - 1) * KOM * KAF, (R[1] - 1) * KOM * KAF; T2_, T3_ = (R[2] + 2) * KOM * KAF, (R[3] + 2) * KOM * KAF; xs = np.arange(T0_, T2_ + 1, 50); zs = np.arange(T1_, T3_ + 1, 50); A, B_ = np.meshgrid(xs, zs); h = np.rint(map_coordinates(q['g'], [(B_ - int(q['Z0']) - 5) / 10, (A - int(q['X0']) - 5) / 10], order=1, mode='nearest') * 10).astype(int); t = ''
    for w_ in range(len(zs)): r = np.diff(h[w_], prepend=h[w_ - 1][0] if w_ else 0); t += ''.join(map(vz, r))
    open(W + 'teren.js', 'w').write('const LODZ_WYS=' + json.dumps(dict(x0=int(T0_), z0=int(T1_), st=50, w=len(xs), h=len(zs), d=t), separators=(',', ':')) + ';\n'); print('teren', len(t), h.min() / 10, h.max() / 10)
    # sieć ulic
    E = []
    for e in kr:
        c = list(e['g'].coords); E.append([e['A'], e['B'], e['n'], e['k'], (1 if e['j'] else 0) | (2 if e['r'] else 0) | (4 if e['li'] else 0) | (8 if e['m'] else 0) | e['pr'][0] << 4 | e['pr'][1] << 6, e['l'], round(e['w'] * 20), round(e['S'][0] * 10), round(e['S'][1] * 10), kpkt(c)] + ([''.join(vz(h) for h in e['h'])] if e['h'] else []))
    ob = OBSZAR.simplify(40); og = lambda l, mn: ''.join(kpola(shapely.transform(q, lambda c: c / 10), 0, 0, mn / 100) for q in l)
    zi = lambda n, pr, mn: [q for q in pola(shapely.intersection(shapely.union_all([x.buffer(12) for x in wars[n] if x.area > pr]).buffer(-12).simplify(9), OBSZAR), mn)]
    js = dict(kom=KOM, kaf=KAF, kafle=sorted('%d_%d' % t for t, n, _ in w if n), nazwy=nazwy, E=E, W=kpkt(WZ), G=[[[x['e'], x['z'], round(x['s'] * 10), x['g'], round(x['b'] * 10)] for x in g] for g in GR], Z=[[z['e'], round(z['s'] * 10)] + ([z['nr'], z['g']] if 'nr' in z else []) for z in Z], T=[[a, b, kpkt(p), d] for a, b, p, d in TO], znaki=[k for k, _ in sorted(KOD.items(), key=lambda x: x[1])], dziel=[[n, round(q.representative_point().x), round(q.representative_point().y), round(q.area / 1e4)] for n, q in S['dziel']] + [['Kalonka', 7650, -7600, 300]], las=og(zi('las', 4000, 9000), 4000), woda=og(zi('woda', 900, 2500), 1500), park=og([q for q in PARKI if q.area > 9000], 4000), granica=og([ob], 0), kolej=''.join(vi(len(q.coords)) + kpkt([(x / 10, y / 10) for x, y in q.coords]) for q in (g.simplify(6) for _, g in S['ko']) if q.length > 60))
    t = 'const LODZ_SIEC=' + json.dumps(js, separators=(',', ':'), ensure_ascii=False) + ';\n'
    if len(sys.argv) < 4 or not os.path.exists(W + 'siec.js'): open(W + 'siec.js', 'w').write(t)
    print('sieć', len(t), 'kafle', sum(1 for x in w if x[1]), 'razem', sum(x[1] for x in w), 'max', max(x[1] for x in w), 'błędy', sum(x[2] for x in w), 'czas', round(time.time() - T0)); print(KOD)
    # spis adresów do wyszukiwarki: ulica -> numery z miejscem (co 1 m, różnice)
    if ADR and (len(sys.argv) < 4 or not os.path.exists(W + 'adresy.js')):
        s = collections.defaultdict(list); nr = lambda n: (int(re.match(r'\d*', n)[0] or 0), n)
        for q, n, u in ADR: s[u].append((n, round(q.x), round(q.y)))
        o = {}
        for u, l in s.items():
            l.sort(key=lambda x: nr(x[0])); px = pz = 0; g = ''; nn = []
            for n, x, z in l:
                if nn and nn[-1] == n and abs(x - px) + abs(z - pz) < 60: continue
                g += vz(x - px) + vz(z - pz); px, pz = x, z; nn.append(n)
            o[u] = [','.join(nn), g]
        t = 'const LODZ_ADRESY=' + json.dumps(o, separators=(',', ':'), ensure_ascii=False) + ';\n'; open(W + 'adresy.js', 'w', encoding='utf-8').write(t); print('spis adresów', len(o), len(t))
