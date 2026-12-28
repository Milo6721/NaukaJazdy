"""Kolory dachów ze zdjęć satelitarnych Sentinel-2 (10 m, dane otwarte Copernicus) -> dachy.npz w katalogu z danymi.
Dom jest zwykle mniejszy niż piksel, więc kolor dachu wychodzi z układu równań: każdy piksel to mieszanka dachów i otoczenia.
Uruchom przed lodz2.py: python3 lodz_satelita.py KATALOG_DANYCH KATALOG_ZDJEC   (zdjęcia pobiera lodz_satelita_pob.py)"""
import sys, math, json, glob, time, numpy as np, pyarrow.parquet as pq, shapely, scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.ndimage import gaussian_filter
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import transform
D, Z = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'; T0 = time.time(); czas = lambda *a: print(*a, round(time.time() - T0), flush=True)
LON, LAT = 19.4560, 51.7590; KX = 111320 * math.cos(math.radians(LAT)); KY = 111250
B = json.load(open(Z + 'bb.json')); L = [np.load(f) for f in sorted(glob.glob(Z + 'S2*.npy'))]; L = [a for a in L if (a.min(0) > 0).mean() > .9]
M = np.median(np.stack(L), axis=0).astype(np.float32); czas('zdjęć', len(L), M.shape)
# TCI: 255 odpowiada odbiciu ok. 0,36
M = M / 255 * .3558; H, Wd = M.shape[1:]
t = pq.read_table(D + 'L_building.parquet', columns=['geometry', 'roof_color', 'is_underground'])
g0 = shapely.from_wkb(np.array(t['geometry'].to_pylist(), dtype=object)); c = shapely.centroid(g0); gx, gy = (shapely.get_x(c) - LON) * KX, (LAT - shapely.get_y(c)) * KY
def utm(q): E, N = transform('EPSG:4326', 'EPSG:32634', q[:, 0], q[:, 1]); return np.column_stack([E, N])
g = shapely.transform(g0, utm); pole = shapely.area(g); czas('budynki', len(g))
# 1. budynki na siatce 2 m, potem udział każdego w pikselach satelity (rozmycie optyki ok. 6 m)
S = 2.0; SIG = 6.0; r = int(10 / S); BL = 200; T = shapely.STRtree(g); I, J, V = [], [], []; pod = np.array([bool(q) for q in t['is_underground'].to_pylist()])
for by in range(0, H, BL):
    for bx in range(0, Wd, BL):
        x0, y1 = B[0] + bx * 10, B[3] - by * 10; w, h = min(BL, Wd - bx), min(BL, H - by); ids = T.query(shapely.box(x0, y1 - h * 10, x0 + w * 10, y1)); ids = ids[~pod[ids]]
        if not len(ids): continue
        R = rasterize(((g[i], int(i) + 1) for i in ids), (h * r, w * r), transform=from_origin(x0, y1, S, S), dtype='int32', all_touched=False); yy, xx = np.nonzero(R); n = R[yy, xx] - 1
        X = bx + (xx + .5) / r - .5; Y = by + (yy + .5) / r - .5; X0 = np.floor(X).astype(int); Y0 = np.floor(Y).astype(int)
        a = []
        for dy in range(-1, 3):
            for dx in range(-1, 3):
                k = S * S / (2 * math.pi * SIG ** 2) * np.exp(-((X0 + dx - X) ** 2 + (Y0 + dy - Y) ** 2) * 100 / (2 * SIG ** 2)) * 100 / 100; ok = (X0 + dx >= 0) & (X0 + dx < Wd) & (Y0 + dy >= 0) & (Y0 + dy < H); a.append((n[ok], ((Y0 + dy) * Wd + X0 + dx)[ok], k[ok]))
        q = sp.coo_matrix((np.concatenate([z[2] for z in a]), (np.concatenate([z[1] for z in a]), np.concatenate([z[0] for z in a]))), shape=(H * Wd, len(g))); q.sum_duplicates(); I.append(q.row); J.append(q.col); V.append(q.data.astype(np.float32))
A = sp.csr_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), shape=(H * Wd, len(g))); czas('udziały', A.nnz)
s = np.asarray(A.sum(1)).ravel().clip(0, 1).reshape(H, Wd)
# 2. otoczenie: średnia z pikseli bez budynków w promieniu ok. 25 m
wg = (1 - s) ** 6 * (M.min(0) > 0) + 1e-6; m = gaussian_filter(wg, 1.6); b = np.stack([gaussian_filter(M[i] * wg, 1.6) / m for i in range(3)])
uz = np.nonzero((s.ravel() > .08) & (M.min(0).ravel() > 0))[0]; A = A[uz]; ss = s.ravel()[uz]; moc = np.asarray(A.power(2).sum(0)).ravel(); LAM = .06
c0 = np.array([np.median(M[i].ravel()[uz][ss > .85]) for i in range(3)]); czas('typowy dach', c0.round(3))
K = np.zeros((len(g), 3), np.float32); N = (A.T @ A + sp.identity(len(g)) * LAM).tocsr()
for i in range(3):
    y = M[i].ravel()[uz] - (1 - ss) * b[i].ravel()[uz]; x, inf = sl.cg(N, A.T @ (y - A @ np.full(len(g), c0[i])), rtol=1e-4, maxiter=300); K[:, i] = x + c0[i]
czas('rozwiązane', inf)
np.savez_compressed(D + 'satelita.npz', x=np.round(gx, 1), y=np.round(gy, 1), k=K, moc=moc.astype(np.float32), pole=pole.astype(np.float32)); czas('pewność mediana', np.median(moc).round(3))
# 3. odbicie -> kolor w grze; małe dachy dostają kolor tylko wtedy, gdy satelita widzi je dość wyraźnie, a ich barwa trzyma się prawdziwych pokryć (dachówka, papa, blacha)
def kolory(K, moc, pole):
    y = np.clip(K.mean(1), .036, .55); u = np.clip(K / np.maximum(K.mean(1), .02)[:, None], 0, 3); duze = np.clip((moc - .8) / 1.4, 0, 1)[:, None]
    # mały dach: tylko odcień między szarą papą a czerwoną dachówką; duży: własna barwa
    c = np.clip(((K[:, 0] - K[:, 1]) / (y + .02) - .13) / .5, 0, 1)[:, None]; maly = np.array([1.03, 1.0, .97]) * (1 - c) + np.array([1.72, .76, .52]) * c; u = np.clip(u, [.72, .8, .5], [1.8, 1.15, 1.3]); u = 1 + (u - 1) * 1.2; u = maly * (1 - duze) + u * duze; u = u / u.mean(1)[:, None]
    v = np.clip(y[:, None] * u * 1.18, .006, 1) ** (1 / 2.2) * 255; q = np.round(np.clip(v, 14, 236)).astype(int); k = q[:, 0] << 16 | q[:, 1] << 8 | q[:, 2]; return np.where((moc > .11) & (pole > 38), k, 0)
R = kolory(K, moc, pole); np.savez_compressed(D + 'dachy.npz', x=np.round(gx, 1), y=np.round(gy, 1), k=R, satelita=np.ones(1)); czas('dachy z kolorem', int((R > 0).sum()), 'z', len(R))
