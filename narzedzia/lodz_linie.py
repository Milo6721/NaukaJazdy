"""Linie wysokiego napięcia w Łodzi: trasy z mapy (Overture/OpenStreetMap) -> js/lodz/linie.js
   Użycie: python3 lodz_linie.py <folder z danymi mapy> <plik wynikowy>
   Zapisuje odcinki od masztu do masztu: [napięcie kV, liczba przewodów, x, z, dx, dz, ...] w decymetrach."""
import sys, json, pickle
import numpy as np, shapely, pyarrow.parquet as pq
D = sys.argv[1] + '/'; W = sys.argv[2]
LON, LAT = 19.4560, 51.7590; KX = 111320 * np.cos(np.radians(LAT)); KY = 111250
S = pickle.load(open(D + 'siec.pkl', 'rb')); OBSZAR = S['OBSZAR']; shapely.prepare(OBSZAR)
def rzut(g): return shapely.transform(g, lambda c: np.column_stack([(c[:, 0] - LON) * KX, (LAT - c[:, 1]) * KY]))
t = pq.read_table(D + 'L_infrastructure.parquet', columns=['geometry', 'class', 'source_tags']).to_pylist()
M = np.array([[g.x, g.y] for g in (rzut(shapely.from_wkb(q['geometry'])).centroid for q in t if q['class'] == 'power_tower')]); TR = shapely.STRtree([shapely.Point(p) for p in M]); o = []; n = 0
for q in t:
    if q['class'] != 'power_line': continue
    g = rzut(shapely.from_wkb(q['geometry'])); tg = dict(q['source_tags'] or []); kv = max([int(v) for v in str(tg.get('voltage', '110000')).split(';') if v.isdigit()] or [110000]) // 1000; ka = max([int(v) for v in str(tg.get('cables', '3')).split(';') if v.isdigit()] or [3]); seg = []
    def koniec():
        global n
        if len(seg) > 1: r = [kv, 6 if ka >= 6 else 3, *seg[0]]; [r.extend([b[0] - a[0], b[1] - a[1]]) for a, b in zip(seg, seg[1:])]; o.append(r); n += len(seg) - 1
        seg.clear()
    for x, z in g.coords:
        p = shapely.Point(x, z); i = TR.nearest(p); jest = OBSZAR.intersects(p) and np.hypot(*(M[i] - (x, z))) < 2
        if not jest: koniec(); continue
        k = [round(float(M[i][0]) * 10), round(float(M[i][1]) * 10)]
        if seg and np.hypot(k[0] - seg[-1][0], k[1] - seg[-1][1]) > 6500: koniec()
        if not seg or seg[-1] != k: seg.append(k)
    koniec()
open(W, 'w').write('const LODZ_LINIE=' + json.dumps(o, separators=(',', ':')) + ';\n'); print(len(o), 'linii', n, 'przęseł', len(open(W).read()), 'bajtów')
