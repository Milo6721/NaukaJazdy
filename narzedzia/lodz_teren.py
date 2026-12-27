"""Krok 0: wysokości terenu, zieleń i pokrycie terenu dla Łodzi, na siatkę 10 m w układzie gry.
Użycie: python3 lodz_teren.py KATALOG   (potrzebne: numpy, scipy, rasterio, pillow)
Źródła: Terrain Tiles na AWS (SRTM, EU-DEM), ESA WorldCover 10 m 2021 v200 (CC BY 4.0), zmodyfikowane dane Copernicus Sentinel-2 (15.06.2025)."""
import math, os, sys, io, urllib.request, numpy as np, rasterio
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds, transform
from scipy.ndimage import gaussian_filter, map_coordinates
os.environ['GDAL_DISABLE_READDIR_ON_OPEN'] = 'EMPTY_DIR'; D = sys.argv[1].rstrip('/') + '/'
LON, LAT = 19.4560, 51.7590; KX = 111320 * math.cos(math.radians(LAT)); KY = 111250; X0, X1, Z0, Z1, st = -13000, 15500, -12500, 12000, 10
gx, gz = np.arange(X0 + 5, X1, st), np.arange(Z0 + 5, Z1, st); lon, lat = LON + gx / KX, LAT - gz / KY; W, E, S, N = lon[0] - .01, lon[-1] + .01, lat[-1] - .01, lat[0] + .01; L, A = np.meshgrid(lon, lat)
# zieleń: czerwień i podczerwień z bezchmurnego dnia
def pasmo(b):
    with rasterio.open('/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/34/U/CC/2025/6/S2C_34UCC_20250615_0_L2A/' + b + '.tif') as r:
        w = from_bounds(*transform_bounds('EPSG:4326', r.crs, W, S, E, N), r.transform).round_offsets().round_lengths(); a = r.read(1, window=w, boundless=True, fill_value=0).astype(np.float32); T = r.window_transform(w); x, y = transform('EPSG:4326', r.crs, L.ravel(), A.ravel())
        return map_coordinates(a, [(np.array(y) - T.f) / T.e - .5, (np.array(x) - T.c) / T.a - .5], order=1).reshape(L.shape)
with ThreadPoolExecutor(2) as ex: R, M = ex.map(pasmo, ('B04', 'B08'))
nd = (M - R) / np.maximum(M + R, 1)
with rasterio.open('/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N51E018_Map.tif') as r:
    w = from_bounds(W, S, E, N, r.transform).round_offsets().round_lengths(); a = r.read(1, window=w); T = r.window_transform(w); po = a[np.clip(((lat - T.f) / T.e).astype(int), 0, a.shape[0] - 1)][:, np.clip(((lon - T.c) / T.a).astype(int), 0, a.shape[1] - 1)]
np.savez_compressed(D + 'siatka10.npz', nd=np.clip(nd * 100, -100, 100).astype(np.int8), po=po, X0=X0, Z0=Z0, st=st)
# wysokości: kafle 13, a drzewa i dachy mają małą wagę, żeby nie udawały górek
Z = 13; m = 2 ** Z; kaf = lambda lo, la: ((lo + 180) / 360 * m, (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * m); x0, y0 = map(int, kaf(W, N)); x1, y1 = map(int, kaf(E, S)); H = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
def pob(a):
    for i in range(5):
        try: return a, urllib.request.urlopen('https://elevation-tiles-prod.s3.amazonaws.com/terrarium/%d/%d/%d.png' % (Z, *a), timeout=30).read()
        except OSError as e: bl = e
    raise bl
with ThreadPoolExecutor(12) as ex:
    for (x, y), b in ex.map(pob, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]): q = np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(np.float32); H[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = q[..., 0] * 256 + q[..., 1] + q[..., 2] / 256 - 32768
h = map_coordinates(H, [((1 - np.arcsinh(np.tan(np.radians(A))) / math.pi) / 2 * m - y0) * 256 - .5, ((L + 180) / 360 * m - x0) * 256 - .5], order=1); w = np.where(po == 10, .06, np.where(po == 50, .5, 1.)); s = 8
g = gaussian_filter(h * w, s) / np.maximum(gaussian_filter(w, s), 1e-4); lo = gaussian_filter(h * w, 22) / gaussian_filter(w, 22); k = np.clip(gaussian_filter(w, s) / .35, 0, 1); g = gaussian_filter(g * k + lo * (1 - k), 4)
np.savez_compressed(D + 'teren10.npz', g=g.astype(np.float32), X0=X0, Z0=Z0, st=st); print('teren', round(float(g.min())), round(float(g.max())), 'm n.p.m.')
