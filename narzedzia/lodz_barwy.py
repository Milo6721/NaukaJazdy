"""Prawdziwy kolor pól, łąk i trawników ze zdjęć Sentinel-2 -> js/lodz/barwy.js (jedna mapa kolorów całego obszaru, ok. 13 m na piksel).
Dachy, drogi, wodę i drzewa zastępuje kolorem najbliższej trawy, bo te rzeczy gra rysuje osobno.
python3 lodz_barwy.py KATALOG_DANYCH KATALOG_ZDJEC KATALOG_WYNIKOW   (zdjęcia pobiera lodz_satelita_pob.py)"""
import sys, io, json, glob, math, base64, pickle, numpy as np, pyarrow.parquet as pq, shapely
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import transform
D, Z, W = [a.rstrip('/') + '/' for a in sys.argv[1:4]]; LON, LAT = 19.4560, 51.7590; KX = 111320 * math.cos(math.radians(LAT)); KY = 111250; B = json.load(open(Z + 'bb.json'))
X0, Z0, X1, Z1 = -10600, -12100, 16600, 9100; N = 2048; ST = (X1 - X0) / N; M = int(round((Z1 - Z0) / ST))
# lato z dwóch stron: zielony czerwiec i lipiec po żniwach, dzięki temu widać prawdziwe paski pól
L = [np.load(f).astype(np.float32) / 255 * .3558 for d in ('20250615', '20260730', '20260814') for f in sorted(glob.glob(Z + f'S2*_{d}_*.npy'))[:1]]; print('zdjęcia', len(L)); A = sum(L) / len(L)
xs = X0 + (np.arange(N) + .5) * ST; zs = Z0 + (np.arange(M) + .5) * ST; gx, gz = np.meshgrid(xs, zs); E, Q = transform('EPSG:4326', 'EPSG:32634', (LON + gx / KX).ravel(), (LAT - gz / KY).ravel()); co = np.array([(B[3] - np.array(Q)) / 10 - .5, (np.array(E) - B[0]) / 10 - .5])
P = np.stack([map_coordinates(A[i], co, order=1, mode='nearest').reshape(M, N) for i in range(3)])
# co zasłania ziemię
rz = lambda g: shapely.transform(g, lambda c: np.column_stack([(c[:, 0] - LON) * KX, (LAT - c[:, 1]) * KY])); wcz = lambda f, k=None: rz(shapely.from_wkb(np.array(pq.read_table(D + f'L_{f}.parquet', columns=['geometry'], filters=k)['geometry'].to_pylist(), dtype=object)))
T = from_origin(X0, -Z0, ST / 4, ST / 4); odw = lambda g: shapely.transform(g, lambda c: c * [1, -1]); R = np.zeros((M * 4, N * 4), np.uint8)
S = pickle.load(open(D + 'siec.pkl', 'rb')); dr = [shapely.LineString(e['g']) if not hasattr(e['g'], 'buffer') else e['g'] for e in S['kr']]; ks = [q for q in list(odw(wcz('building'))) + list(shapely.buffer(odw(np.array(dr, dtype=object)), 5.5)) + list(shapely.buffer(odw(wcz('water')), 3)) if not q.is_empty]
rasterize(((q, 1) for q in ks), out=R, transform=T); zas = gaussian_filter(R.reshape(M, 4, N, 4).mean((1, 3)).astype(np.float32), .7)
q = np.load(D + 'siatka10.npz'); i = np.clip(((zs - q['Z0']) // 10).astype(int), 0, q['po'].shape[0] - 1); j = np.clip(((xs - q['X0']) // 10).astype(int), 0, q['po'].shape[1] - 1); PO = q['po'][np.ix_(i, j)]; ND = q['nd'][np.ix_(i, j)]
w = np.clip(1 - zas * 3.2, 0, 1) ** 2; w[PO == 10] *= .02; w[PO == 80] = 0; w[(PO == 50) & (ND < 45)] *= .02; w[P.max(0) > .3] *= .1; w[P.min(0) < .004] = 0; w = w.astype(np.float32)
# wypełnienie dziur kolorem z okolicy, coraz szerszym pędzlem
O = P.copy(); wz = w.copy()
for s in (1.2, 2.5, 5, 12, 40): m = gaussian_filter(w, s); F = np.stack([gaussian_filter(P[k] * w, s) for k in range(3)]) / (m + 1e-6); a = np.clip(m * 6, 0, 1) * (1 - np.clip(wz * 1.5, 0, 1)); O = np.where(wz > .66, O, O * np.clip(wz * 1.5, 0, 1) + F * a + O * 0); O = O / np.maximum(np.clip(wz * 1.5, 0, 1) + a, 1e-3) if s else O; wz = np.maximum(wz, np.clip(m * 6, 0, 1))
# odbicie -> kolory gry: typowa łąka ma dostać kolor łąki z gry, a kontrast jest trochę mniejszy niż z kosmosu
lin = lambda h: np.array([((h >> k & 255) / 255) ** 2.2 for k in (16, 8, 0)]); lak = np.array([np.median(O[k][(PO == 30) & (w > .8)]) for k in range(3)]); C = np.stack([lin(0x86955c)[k] * np.clip(O[k] / lak[k], .05, 9) for k in range(3)]); y = C.mean(0); y0 = lin(0x86955c).mean(); C = C / y * (y0 * (y / y0) ** .72); # w zabudowie satelita widzi głównie dachy i asfalt, więc tam zostaje zwykła trawa z gry
pew = np.clip(w * np.where(PO == 50, np.clip((ND - 50) / 25., 0, 1), 1), 0, 1); pew = np.clip(gaussian_filter(pew.astype(np.float32), 1.5) * 1.5, 0, 1); C = C * pew + lin(0x778a5a)[:, None, None] * (1 - pew); C = np.clip(C, .03, .62) ** (1 / 2.2)
im = Image.fromarray((np.moveaxis(C, 0, 2) * 255).round().astype(np.uint8)); b = io.BytesIO(); im.save(b, 'JPEG', quality=72, optimize=True, subsampling=2); im.save(D + 'barwy.png')
open(W + 'barwy.js', 'w').write(f"var LODZ_BARWY={{x0:{X0},z0:{Z0},x1:{X1},z1:{Z0 + M * ST:.1f},u:'data:image/jpeg;base64,{base64.b64encode(b.getvalue()).decode()}'}};\n"); print(N, M, 'bajtów', b.tell(), 'łąka', lak.round(3))
