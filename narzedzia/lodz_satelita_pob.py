"""Pobiera letnie, bezchmurne zdjęcia Sentinel-2 (10 m) okolic Łodzi z otwartego zbioru na AWS -> KATALOG/S2*.npy i bb.json.
Dane: Copernicus Sentinel-2, warunki pozwalają na dowolne użycie z podaniem źródła. Uruchom przed lodz_satelita.py:
python3 lodz_satelita_pob.py KATALOG_ZDJEC [rok ...]"""
import sys, re, json, math, os, time, urllib.request, concurrent.futures as cf, numpy as np, rasterio
from rasterio.windows import from_bounds
from rasterio.warp import transform
Z = sys.argv[1].rstrip('/') + '/'; LATA = [int(a) for a in sys.argv[2:]] or [2025, 2026]; H = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'; os.makedirs(Z, exist_ok=True)
os.environ.update(AWS_NO_SIGN_REQUEST='YES', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIPLEX='NO', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')
LON, LAT = 19.4560, 51.7590; KX = 111320 * math.cos(math.radians(LAT)); KY = 111250; XS, ZS = [-10600, 16600, -10600, 16600], [-12100, -12100, 9100, 9100]
E, N = transform('EPSG:4326', 'EPSG:32634', [LON + x / KX for x in XS], [LAT - z / KY for z in ZS]); B = [math.floor(min(E) / 10) * 10, math.floor(min(N) / 10) * 10, math.ceil(max(E) / 10) * 10, math.ceil(max(N) / 10) * 10]; json.dump(B, open(Z + 'bb.json', 'w'))
get = lambda u: urllib.request.urlopen(u, timeout=25).read().decode()
L = [p for y in LATA for m in (5, 6, 7, 8, 9) for p in re.findall(r'<Prefix>([^<]*)</Prefix>', get(f'{H}?list-type=2&prefix=sentinel-s2-l2a-cogs/34/U/CC/{y}/{m}/&delimiter=/')) if p.endswith('_L2A/')]
def chmury(p):
    try: return json.loads(get(H + p + p.split('/')[-2] + '.json'))['properties'].get('eo:cloud_cover', 100), p
    except Exception: return 100, p
def pobierz(p):
    f = Z + p.split('/')[-2] + '.npy'; t = time.time()
    if os.path.exists(f): return f, 'jest'
    with rasterio.open('/vsicurl/' + H + p + 'TCI.tif') as s: a = s.read(window=from_bounds(*B, transform=s.transform).round_offsets().round_lengths(), boundless=True, fill_value=0)
    np.save(f, a); return f, a.shape, round(time.time() - t)
with cf.ThreadPoolExecutor(12) as e: W = sorted(e.map(chmury, L))
W = [p for c, p in W if c < 8][:17]; print('zdjęć', len(L), 'bezchmurnych', len(W), flush=True)
with cf.ThreadPoolExecutor(5) as e:
    for q in e.map(pobierz, W): print(*q, flush=True)
