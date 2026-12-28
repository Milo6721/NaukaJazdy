"""Prawdziwe kolory dachów z ortofotomapy GUGiK (Geoportal, usługa WMS, dane otwarte) -> dachy.npz w katalogu z danymi.
Uruchom przed lodz2.py: python3 lodz_dachy.py KATALOG_DANYCH [ix0 iz0 ix1 iz1]
Zdjęcia służą tylko do odczytania koloru dachu, nie trafiają do gry."""
import sys, os, io, math, time, collections, concurrent.futures as cf, urllib.request, urllib.parse
import numpy as np, pyarrow.parquet as pq, shapely
from PIL import Image, ImageDraw
D = sys.argv[1].rstrip('/') + '/'; KAFEL = 750; M = .25 if len(sys.argv) > 2 else .4
LON, LAT = 19.4560, 51.7590; KX = 111320 * math.cos(math.radians(LAT)); KY = 111250
WMS = 'https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/StandardResolution'
OUT = D + 'orto/'; os.makedirs(OUT, exist_ok=True)
t = pq.read_table(D + 'L_building.parquet', columns=['geometry'])
g = shapely.from_wkb(np.array(t['geometry'].to_pylist(), dtype=object))
g = shapely.transform(g, lambda c: np.column_stack([(c[:, 0] - LON) * KX, (LAT - c[:, 1]) * KY])); c = shapely.centroid(g); cx, cy = shapely.get_x(c), shapely.get_y(c)
K = collections.defaultdict(list)
for i, (x, y) in enumerate(zip(cx, cy)): K[(math.floor(x / KAFEL), math.floor(y / KAFEL))].append(i)
if len(sys.argv) > 2: a = list(map(int, sys.argv[2:6])); K = {k: v for k, v in K.items() if a[0] <= k[0] <= a[2] and a[1] <= k[1] <= a[3]}
def zdjecie(k, zapas=30):
    """wycinek z marginesem, w układzie gry: x na wschód, y na południe, M metra na piksel"""
    x0, y0, x1, y1 = k[0] * KAFEL - zapas, k[1] * KAFEL - zapas, (k[0] + 1) * KAFEL + zapas, (k[1] + 1) * KAFEL + zapas; n = round((x1 - x0) / M); f = f'{OUT}{k[0]}_{k[1]}_{int(M * 100)}.jpg'
    if not os.path.exists(f):
        q = urllib.parse.urlencode({'SERVICE': 'WMS', 'VERSION': '1.1.1', 'REQUEST': 'GetMap', 'LAYERS': 'Raster', 'STYLES': '', 'SRS': 'EPSG:4326', 'BBOX': f'{LON + x0 / KX:.8f},{LAT - y1 / KY:.8f},{LON + x1 / KX:.8f},{LAT - y0 / KY:.8f}', 'WIDTH': n, 'HEIGHT': n, 'FORMAT': 'image/jpeg'})
        for proba in range(4):
            try:
                b = urllib.request.urlopen(WMS + '?' + q, timeout=90).read(); Image.open(io.BytesIO(b)).verify(); open(f + '.tmp', 'wb').write(b); os.replace(f + '.tmp', f); break
            except Exception as e:
                if proba == 3: print('brak', k, str(e)[:120], flush=True); return None
                time.sleep(3 * 2 ** proba)
    return np.asarray(Image.open(f).convert('RGB')), x0, y0
def kolor(A, x0, y0, q):
    """kolor oświetlonej części dachu: bez krawędzi, cieni, kominów i okien dachowych"""
    w = q.buffer(-min(1.1, math.sqrt(q.area) * .12)); w = w if not w.is_empty else q; X0, Y0, X1, Y1 = w.bounds; a, b = max(0, int((X0 - x0) / M)), max(0, int((Y0 - y0) / M)); B = A[b:int((Y1 - y0) / M) + 2, a:int((X1 - x0) / M) + 2]
    if B.size < 30: return 0
    m = Image.new('L', (B.shape[1], B.shape[0])); d = ImageDraw.Draw(m)
    for p in shapely.get_parts(w): d.polygon([((x - x0) / M - a, (y - y0) / M - b) for x, y in p.exterior.coords], fill=1)
    P = B[np.asarray(m) > 0].astype(float)
    if len(P) < 12: return 0
    j = P @ (.3, .59, .11); lo, hi = np.percentile(j, [45, 92]); P = P[(j >= lo) & (j <= hi)]; r = np.median(P, axis=0)
    return int(r[0]) << 16 | int(r[1]) << 8 | int(r[2]) | 1 << 24
R = np.zeros(len(g), np.int64); T0 = time.time(); ile = 0
def praca(k):
    z = zdjecie(k)
    if z is None: return 0
    for i in K[k]: R[i] = kolor(*z, g[i])
    return len(K[k])
with cf.ThreadPoolExecutor(3) as e:
    for n, w in enumerate(e.map(praca, sorted(K))):
        ile += w
        if n % 40 == 0: print(n, len(K), ile, round(time.time() - T0), flush=True)
np.savez_compressed(D + 'dachy.npz', x=np.round(cx, 1), y=np.round(cy, 1), k=R); print('dachy', int((R > 0).sum()), 'z', len(R), round(time.time() - T0))
