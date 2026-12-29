#!/usr/bin/env python3
"""Składa dodatkowe stroje na tę samą postać co narzedzia/postac.py.

garnitur: granatowy garnitur i czarne buty (js/postac-garnitur.js),
bean: brązowa tweedowa marynarka, czerwony krawat i własna, zabawna twarz (js/postac-bean.js).
Siatki i tekstury: MakeHuman, licencja CC0 1.0. Użycie: python3 narzedzia/postac_garnitur.py KATALOG garnitur|bean
"""
import sys, os
TU = os.path.dirname(os.path.abspath(__file__)) + '/'
JAKI = sys.argv[2] if len(sys.argv) > 2 else 'garnitur'
sys.argv[2:] = []
BEAN = JAKI == 'bean'
zr = open(TU + 'postac.py', encoding='utf8').read()
glowa = zr[:zr.index('# ---------------------------------------------------------------- tekstury')]
if BEAN:
    E = 'expression/units/caucasian/'
    MINA = [('chin/chin-prominent-incr', -.15), ('chin/chin-width-incr', -.1), ('cheek/l-cheek-bones-incr', -.2), ('cheek/r-cheek-bones-incr', -.2), ('cheek/l-cheek-volume-incr', .45), ('cheek/r-cheek-volume-incr', .45),
            ('head/head-age-incr', .4), ('head/head-oval', .35), ('ears/l-ear-wing-incr', .5), ('ears/r-ear-wing-incr', .5), ('ears/l-ear-scale-incr', .25), ('ears/r-ear-scale-incr', .25),
            ('nose/nose-volume-incr', .35), ('nose/nose-point-width-incr', .4), ('nose/nose-width3-incr', .3), ('eyes/l-eye-scale-incr', .35), ('eyes/r-eye-scale-incr', .35), ('eyes/l-eye-bag-incr', .3), ('eyes/r-eye-bag-incr', .3),
            ('mouth/mouth-scale-horiz-incr', .35), ('mouth/mouth-laugh-lines-out', .6), ('mouth/mouth-dimples-in', .5),
            (E + 'mouth-corner-puller', .75), (E + 'mouth-retraction', .2), (E + 'eyebrows-left-up', 1.35), (E + 'eyebrows-right-up', .8), (E + 'eyebrows-right-extern-up', .7), (E + 'eye-left-opened-up', 1), (E + 'eye-right-opened-up', .8)]
    glowa = glowa.replace('\ndef obj(p):', '\nCEL += MINA\n\n\ndef obj(p):', 1).replace('clothes/male_casualsuit05/male_casualsuit05', 'clothes/male_elegantsuit01/male_elegantsuit01').replace('clothes/shoes05/shoes05', 'clothes/shoes03/shoes03').replace("if n == 'ubr':", "if False:")
exec(glowa)
if not BEAN:
    CZ.clear()
    for n, p in dict(ubr='clothes/male_elegantsuit01/male_elegantsuit01', buty='clothes/shoes03/shoes03').items():
        P, W, T, F, u = ubierz(SYS + p + '.mhclo')
        P, W, T, F = wygladz(P, W, T, F)
        czesc(n, P, W, T, F)
        CZ[n]['P'] = prz(CZ[n]['P'])
        CZ[n]['N'] = CZ[n]['N'] @ Q.T
# podeszwa na tej samej wysokości co w zwykłych butach
b = CZ['buty']['P']
b[:, 1] -= b[:, 1].min() * np.clip(1 - b[:, 1] / .09, 0, 1)

rng = np.random.default_rng(5)
obr = lambda a: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
los = lambda h, w, s: (lambda q: q / q.std())(ndimage.gaussian_filter(rng.standard_normal((h, w)), s, mode='wrap'))
im = Image.open(SYS + 'clothes/male_elegantsuit01/male_elegantsuit01_diffuse.png').convert('RGBA')
a = np.asarray(im).astype(float)
al, a = a[..., 3] > 100, a[..., :3]
h, w = al.shape
_, (iy, ix) = ndimage.distance_transform_edt(~al, return_indices=True)
a = a[iy, ix]
lum = a.mean(2)
# materiał marynarki i spodni; biała koszula zostaje
tk = np.clip((105 - lum) / 25, 0, 1) * np.clip((26 - (a.max(2) - a.min(2))) / 10, 0, 1)
tk = ndimage.gaussian_filter(tk, 1)[..., None]
yy, xx = np.mgrid[0:h, 0:w]
if BEAN:
    # tweed: jodełka z jasnymi i ciemnymi nitkami
    jod = np.abs((xx % 24) - 12) + yy
    tw = 1 + .16 * np.sign(np.sin(jod * .9)) + .13 * los(h, w, .8) + .05 * los(h, w, 14)
    nit = np.clip(los(h, w, .7) - 1.7, 0, 1)[..., None]
    mar = lum[..., None] / 44 * (np.array([98, 82, 60]) * tw[..., None] * (1 - nit) + np.array([176, 150, 112]) * nit)
    spo = np.maximum(lum, 34)[..., None] / 44 * np.array([66, 56, 50]) * (1 + .05 * np.sin((xx + yy) * 1.3) + .03 * los(h, w, 1))[..., None]
    nogi = ndimage.gaussian_filter(((yy > h * .462) & (xx < w * .74)).astype(float), 1)[..., None]
    g = mar * (1 - nogi) + spo * nogi
else:
    # głęboki granat zamiast szarości
    g = lum[..., None] / 50 * np.array([40, 47, 72]) * (1 + .05 * np.sin((xx + yy) * 1.3) + .03 * los(h, w, 1))[..., None]
k = a * (1 - tk) + g * tk
if BEAN:
    # czerwony krawat w drobne kropki
    pole = (xx > w * .345) & (xx < w * .425) & (yy > h * .072) & (yy < h * .19)
    kr = ndimage.binary_closing(pole & (a[..., 2] - a[..., 1] > 14), iterations=11) & pole
    kr = ndimage.gaussian_filter(kr.astype(float), 1.2)[..., None]
    kro = ((((xx + yy) % 17) < 4) & (((xx - yy) % 17) < 4)).astype(float)[..., None]
    k = k * (1 - kr) + kr * (np.array([126, 14, 26]) * (1 + .05 * los(h, w, 1))[..., None] * (1 - kro) + np.array([206, 158, 130]) * kro)
TXG = {'ubr': (obr(k), 82)}
# zagięcia materiału z różnic jasności
wys = ndimage.gaussian_filter((lum - ndimage.gaussian_filter(lum, 24)) * .5, 1.2)
gx, gy = ndimage.sobel(wys, 1) / 8, ndimage.sobel(wys, 0) / 8
nn = np.dstack([-gx * .28, gy * .28, np.ones_like(gx)])
nn /= np.linalg.norm(nn, axis=2, keepdims=True)
TXG['ubrN'] = (obr(nn * 127.5 + 127.5).resize((1024, 1024), Image.LANCZOS), 82)
TXG['buty'] = (Image.open(SYS + 'clothes/shoes03/shoes03_diffuse.png').convert('RGB').resize((512, 512), Image.LANCZOS), 84)
if BEAN:
    WYNIK, ar, img = {}, lambda im: np.asarray(im).astype(float), obr
    exec(zr[zr.index('TX = {}\n'):zr.index("TX['ubr'] = ob(")].replace('young_caucasian_male2/young_lightskinned_male_diffuse2', 'middleage_caucasian_male/middleage_lightskinned_male_diffuse'))
    a = ar(TX['skora']) * [1.0, .94, .9]
    l = a.mean(2)
    a += (l - ndimage.gaussian_filter(l, 14))[..., None] * .35
    TXG['skora'] = (obr(a), 86)
    ob_ = zr and open(TU + 'postac_obrazy.py', encoding='utf8').read()
    for n in ('wlosy', 'brwi', 'rzesy'):
        TX[n] = ob(WYB[n] + ('_diffuse.png' if n == 'wlosy' else '.png')).convert('RGBA')
    TX['oczy'] = ob('eyes/materials/brown_eye.png').convert('RGBA')
    exec(ob_[ob_.index('def kolor('):].replace('[58, 41, 29]', '[31, 24, 20]').replace('[44, 32, 25]', '[24, 18, 15]'))
    TXG.update({n: WYNIK[n] for n in ('wlosy', 'brwi', 'rzesy', 'oczy')})

blob = bytearray()


def dodaj(a):
    while len(blob) % 4:
        blob.append(0)
    o = len(blob)
    blob.extend(a.tobytes())
    return [o, a.size]


NAG = dict(cz={}, tx={})
exec(zr[zr.index('for n, c in CZ.items():\n    W = c'):zr.index('for n, r in RUCH.items():')])
for n, (im, q) in TXG.items():
    f = io.BytesIO()
    im.save(f, 'WEBP', quality=q, method=6)
    NAG['tx'][n] = 'data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()
    print('tekstura', n, im.size, len(f.getvalue()) // 1024, 'kB')
NAG['b'] = base64.b64encode(bytes(blob)).decode()
WYJ = 'js/postac-%s.js' % JAKI
open(WYJ, 'w', encoding='utf8').write('/* Strój „%s” dla postaci gracza. Plik tworzy narzedzia/postac_garnitur.py. Siatki i tekstury: MakeHuman (CC0 1.0). */\nwindow.%s_DANE=' % (JAKI, JAKI.upper()) + json.dumps(NAG, separators=(',', ':')) + ';\n')
print('zapisane', os.path.getsize(WYJ) // 1024, 'kB')
