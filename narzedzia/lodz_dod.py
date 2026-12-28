"""Dodatki do mapy Łodzi: prawdziwe nazwy lokali, zieleń i place ze zdjęć satelitarnych, ukształtowanie terenu.
Źródła: Overture Maps (lokale: CDLA-Permissive-2.0), ESA WorldCover 2021 (CC BY 4.0), Copernicus Sentinel-2, Terrain Tiles (SRTM, EU-DEM).
Przed użyciem: python3 lodz_teren.py KATALOG"""
import math, re, collections, random
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box
# rodzaj lokalu: (typ szyldu, polski podpis)
ET = {}
def _e(typ, podpis, *k):
    for q in k: ET[q] = (typ, podpis)
_e(1, 'Pizzeria', 'pizza_restaurant'); _e(1, 'Sushi', 'sushi_restaurant', 'japanese_restaurant'); _e(1, 'Kebab', 'doner_kebab_restaurant'); _e(1, 'Burgery', 'burger_restaurant'); _e(1, 'Fast food', 'fast_food_restaurant', 'sandwich_shop'); _e(1, 'Bar', 'diner', 'buffet_restaurant', 'breakfast_and_brunch_restaurant')
_e(1, 'Restauracja', 'restaurant', 'polish_restaurant', 'italian_restaurant', 'asian_restaurant', 'european_restaurant', 'eastern_european_restaurant', 'vietnamese_restaurant', 'chinese_restaurant', 'indian_restaurant', 'thai_restaurant', 'american_restaurant', 'barbecue_restaurant'); _e(1, 'Pub', 'bar', 'pub', 'cocktail_bar', 'lounge', 'hookah_bar')
_e(2, 'Kawiarnia', 'coffee_shop', 'cafe', 'tea_room'); _e(2, 'Lody', 'ice_cream_shop'); _e(2, 'Piekarnia', 'bakery'); _e(2, 'Cukiernia', 'dessert_shop', 'candy_store')
_e(3, 'Sklep spożywczy', 'convenience_store', 'grocery_store', 'food_and_beverage_store', 'delicatessen', 'health_food_store'); _e(3, 'Supermarket', 'superstore', 'warehouse_club_store'); _e(3, 'Alkohole', 'liquor_store'); _e(3, 'Mięso i wędliny', 'butcher_shop')
_e(4, 'Apteka', 'pharmacy'); _e(5, 'Bank', 'bank', 'bank_or_credit_union'); _e(5, 'Kantor', 'currency_exchange', 'money_transfer_service'); _e(5, 'Lombard', 'pawn_shop'); _e(5, 'Finanse', 'financial_service', 'mortgage_broker'); _e(5, 'Ubezpieczenia', 'insurance_agency', 'auto_insurance')
_e(6, 'Salon urody', 'beauty_salon', 'spa', 'skin_care_and_makeup', 'laser_hair_removal'); _e(6, 'Fryzjer', 'hair_salon'); _e(6, 'Barber', 'barber'); _e(6, 'Paznokcie', 'nail_salon'); _e(6, 'Solarium', 'tanning_salon'); _e(6, 'Tatuaż', 'tattoo_and_piercing'); _e(6, 'Masaż', 'massage_therapy')
_e(7, 'Odzież', 'clothing_store', 'womens_clothing_store', 'mens_clothing_store', 'childrens_clothing_store', 'fashion_boutique', 'lingerie_store', 'traditional_clothing', 'fashion_and_apparel_store', 'outlet_store', 'sportswear_store'); _e(7, 'Obuwie', 'shoe_store'); _e(7, 'Odzież używana', 'second_hand_store'); _e(7, 'Jubiler', 'jewelry_store'); _e(7, 'Suknie ślubne', 'bridal_shop'); _e(7, 'Krawiec', 'tailor', 'sewing_and_alterations'); _e(7, 'Tkaniny', 'fabric_store', 'linen_store')
_e(8, 'Dentysta', 'dental_clinic', 'general_dentistry'); _e(8, 'Przychodnia', 'doctors_office', 'outpatient_care_facility', 'medical_service_organization'); _e(8, 'Rehabilitacja', 'physical_therapy'); _e(8, 'Szpital', 'hospital'); _e(8, 'Laboratorium', 'laboratory', 'laboratory_testing', 'b2b_clinical_lab'); _e(8, 'Optyk', 'eyewear_store', 'optometry', 'vision_or_eye_care_clinic'); _e(8, 'Weterynarz', 'veterinarian'); _e(8, 'Aparaty słuchowe', 'hearing_aid_store'); _e(8, 'Sklep medyczny', 'medical_supply_store')
_e(9, 'Hotel', 'hotel', 'lodging', 'hostel', 'bed_and_breakfast'); _e(10, 'Szkoła podstawowa', 'elementary_school'); _e(10, 'Szkoła', 'school', 'middle_school', 'high_school', 'vocational_and_technical_school', 'music_school', 'art_school'); _e(10, 'Przedszkole', 'preschool', 'day_care_preschool'); _e(10, 'Uczelnia', 'college_university', 'campus_building', 'medical_school'); _e(10, 'Szkoła językowa', 'language_school'); _e(10, 'Szkoła jazdy', 'driving_school'); _e(10, 'Biblioteka', 'library')
_e(11, 'Warsztat samochodowy', 'automotive_repair', 'automotive_service', 'auto_body_shop', 'motorcycle_repair'); _e(11, 'Części samochodowe', 'auto_parts_store'); _e(11, 'Myjnia', 'car_wash', 'auto_detailing'); _e(11, 'Wulkanizacja', 'tire_dealer_and_repair'); _e(11, 'Salon samochodowy', 'auto_dealer', 'used_auto_dealer', 'motorcycle_dealer', 'truck_dealer'); _e(11, 'Wynajem aut', 'car_rental_service')
_e(12, 'Stacja paliw', 'gas_station', 'fueling_station'); _e(13, 'Poczta', 'post_office'); _e(13, 'Punkt kurierski', 'shipping_center'); _e(14, 'Siłownia', 'gym', 'sport_or_fitness_facility'); _e(14, 'Szkoła tańca', 'dance_studio'); _e(14, 'Joga', 'yoga_studio', 'pilates_studio'); _e(14, 'Basen', 'swimming_pool')
_e(15, 'Muzeum', 'museum', 'history_museum'); _e(15, 'Teatr', 'theatre_venue'); _e(15, 'Kino', 'movie_theater'); _e(15, 'Galeria', 'art_gallery'); _e(15, 'Klub', 'music_venue', 'dance_club'); _e(15, 'Dom kultury', 'community_center', 'cultural_center')
_e(16, 'Kwiaciarnia', 'flowers_and_gifts_store', 'florist'); _e(16, 'Centrum ogrodnicze', 'nursery_and_gardening_store'); _e(17, 'Telefony', 'mobile_phone_store'); _e(17, 'RTV AGD', 'electronics_store', 'appliance_store'); _e(17, 'Komputery', 'computer_store', 'it_service_and_computer_repair')
_e(0, 'Drogeria', 'drugstore', 'cosmetics_and_fragrance_store', 'beauty_supply_store'); _e(0, 'Sklep', 'discount_store', 'shopping', 'department_store', 'home_goods_store'); _e(0, 'Meble', 'furniture_store', 'mattress_store'); _e(0, 'Materiały budowlane', 'building_supply_store', 'home_improvement_store'); _e(0, 'Narzędzia', 'hardware_store'); _e(0, 'Oświetlenie', 'lighting_store'); _e(0, 'Dywany', 'carpet_store'); _e(0, 'Księgarnia', 'bookstore'); _e(0, 'Zoologiczny', 'pet_store'); _e(0, 'Rowery', 'bike_store', 'bike_repair_maintenance'); _e(0, 'Sport', 'sporting_goods_store'); _e(0, 'Zabawki', 'toy_store'); _e(0, 'Tytoń', 'tobacco_shop', 'smoke_and_vape_store'); _e(0, 'Centrum handlowe', 'shopping_mall'); _e(0, 'Pralnia', 'laundromat', 'dry_cleaning'); _e(0, 'Drukarnia', 'printing_service', 't_shirt_printing_service'); _e(0, 'Artykuły papiernicze', 'arts_crafts_and_hobby_store', 'office_supply_store'); _e(0, 'Biuro podróży', 'travel_agent', 'travel_service', 'tour_operator')
_e(18, 'Kancelaria', 'attorney_or_law_firm', 'legal_service'); _e(18, 'Notariusz', 'notary_public'); _e(18, 'Biuro rachunkowe', 'accountant'); _e(18, 'Nieruchomości', 'real_estate_agent', 'real_estate_service', 'property_management'); _e(18, 'Urząd', 'government_office'); _e(18, 'Sąd', 'courthouse'); _e(18, 'Policja', 'police_station'); _e(18, 'Straż pożarna', 'fire_station'); _e(18, 'Zakład pogrzebowy', 'funeral_service')
SKLEP = {0, 1, 2, 3, 4, 5, 6, 7, 11, 13, 16, 17}
OBCE = re.compile(r'\b(Zabrze|Konin\w*|Warszaw\w*|Krak[oó]w\w*|Pozna[nń]\w*|Wroc[lł]aw\w*|Zgierz\w*|Pabianic\w*|Gda[nń]sk\w*|Katowic\w*|Konstantyn[oó]w\w*|Aleksandr[oó]w\w*|Rzg[oó]w\w*|Lublin\w*|Radom\w*|pl)\b', re.I)
def czysc(n):
    n = re.sub(r'[^\w\s&.,\'’+!|/()\-–:"„”*%]', '', n or '').replace('_', ' ').strip()
    for z in (' - ', ' – ', ' | ', ' / ', ': ', ' ('):
        if z in n and len(n.split(z)[0]) > 2: n = n.split(z)[0]
    if len(n) > 26 and ',' in n: n = n.split(',')[0]
    n = re.sub(r'\s+', ' ', n).strip(' -–|,.')
    if len(n) > 30: n = n[:30].rsplit(' ', 1)[0]
    return re.sub(r'\s(w|we|i|z|ze|na|ul|przy|o|do|dla|and|the)$', '', n)
STACJE = [(r'orlen|bliska', 'ORLEN'), (r'shell', 'Shell'), (r'^bp\b', 'BP'), (r'circle k|statoil', 'Circle K'), (r'moya', 'MOYA'), (r'amic|lukoil', 'AMIC'), (r'\bmol\b', 'MOL'), (r'lotos', 'Lotos'), (r'avia', 'Avia')]
def stacja(n):
    """nazwa stacji paliw bez numerów i dopisków; None, gdy to myjnia, hurtownia albo ładowarka"""
    if re.search(r'myjni|hurt|serwis|olej|ładowan|sprzeda|paliwa$|gondzio', n, re.I): return None
    for w, m in STACJE:
        if re.search(w, n, re.I): return m
    return 'Stacja paliw' if re.search(r'\d|\bl[oó]d[zź]\b|łódź', n, re.I) else n
def lokale(PL):
    """PL: [(rekord, punkt)] z Overture; zwraca [(x, z, typ, nazwa, podpis, paczkomat)] bez powtórek"""
    o = []; bylo = collections.defaultdict(list)
    for r, q in sorted(PL, key=lambda x: -x[0]['confidence']):
        k = (r['taxonomy'] or {}).get('primary'); n0 = (r['names'] or {}).get('primary') or ''
        if r['operating_status'] == 'permanently_closed' or r['confidence'] < .45: continue
        if k == 'package_locker': n, t, p = ('InPost' if 'InPost' in n0 else 'Automat paczkowy'), 20, ''
        elif k in ET and r['confidence'] >= (.55 if ET[k][0] in SKLEP else .7) and not OBCE.search(n0): (t, p), n = ET[k], czysc(n0)
        else: continue
        if t == 12:
            if re.search('paczka', n, re.I): n, t, p = 'ORLEN Paczka', 20, ''
            else:
                n = stacja(n)
                if not n: continue
                i = next((i for i, s in enumerate(o) if s[2] == 12 and math.hypot(s[0] - q.x, s[1] - q.y) < 90), None)
                if i is not None:
                    if o[i][3] == 'Stacja paliw' or n in dict((m, 1) for _, m in STACJE) and o[i][3] not in dict((m, 1) for _, m in STACJE): o[i] = o[i][:3] + (n,) + o[i][4:]
                    continue
        if len(n) < 2: continue
        kl = re.sub(r'\W', '', n.lower())[:14]
        if any(math.hypot(q.x - a, q.y - b) < (25 if t == 20 else 110) for a, b in bylo[kl]): continue
        bylo[kl].append((q.x, q.y)); a = p.lower().split()[0][:6] if p else ''
        o.append((q.x, q.y, t, n, '' if a and a in n.lower() else p))
    return o
def przypnij(LOK, B, jez, pie):
    """przypina każdy szyld do najbliższej ściany od strony ulicy; zwraca {nr budynku: [(sciana, u, szer, rzad, typ, nazwa, podpis)]} i wolno stojące"""
    T = STRtree([b[0] if b[0] is not None else Point(1e7, 1e7) for b in B]); T_J, T_P = STRtree(jez), STRtree(pie); na = collections.defaultdict(list); wolne = []; sc = {}
    def sciany(i):
        if i in sc: return sc[i]
        p = list(shapely.geometry.polygon.orient(B[i][0], 1).exterior.coords); o = []
        for a, b in zip(p, p[1:]):
            d = math.hypot(b[0] - a[0], b[1] - a[1])
            if d < 2.2: continue
            nx, ny = (b[1] - a[1]) / d, -(b[0] - a[0]) / d; m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); l = LineString([(m[0] + nx * .5, m[1] + ny * .5), (m[0] + nx * 13, m[1] + ny * 13)])
            kara = 0 if any(jez[j].intersects(l) for j in T_J.query(l)) else 9 if any(pie[j].intersects(l) for j in T_P.query(l)) else 26
            if any(j != i and B[j][0] is not None and B[j][0].distance(Point(m[0] + nx * 1.2, m[1] + ny * 1.2)) < .6 for j in T.query(Point(m[0] + nx * 1.2, m[1] + ny * 1.2).buffer(.6))): kara += 40
            o.append((a, b, d, kara))
        sc[i] = o; return o
    for x, z, t, n, p in LOK:
        P = Point(x, z)
        if t in (12, 20): wolne.append((x, z, t, n, p)); continue
        kand = [i for i in T.query(P.buffer(30)) if B[i][0] is not None and B[i][0].area > 28 and B[i][2][0] not in (5, 9)]
        if not kand: continue
        i = min(kand, key=lambda i: B[i][0].distance(P)); W = [(LineString([a, b]).distance(P) + k, j) for j, (a, b, d, k) in enumerate(sciany(i))]
        if not W: continue
        w, j = min(W); a, b, d, k = sciany(i)[j]
        if k >= 40: continue
        u = LineString([a, b]).project(P); sz = min(d - .3, max(1.7, min(5.6, .27 * len(n) + .9))); na[i].append([j, a, b, d, u, sz, t, n, p])
    wyn = {}
    for i, l in na.items():
        r = []
        for j in set(q[0] for q in l):
            g = sorted((q for q in l if q[0] == j), key=lambda q: q[4]); rz = [0, 0, 0]
            for q in g:
                _, a, b, d, u, sz, t, n, p = q; kand = [(max(rz[m], min(u - sz / 2, d - sz - .15)), m) for m in range(3)]; ok = [(s, m) for s, m in kand if s + sz <= d + .02]
                if not ok: continue
                s, m = min(ok, key=lambda x: x[1] * 3 + abs(x[0] - (u - sz / 2))); rz[m] = s + sz + .25; r.append((a, b, d, s + sz / 2, sz, m, t, n, p))
        if r: wyn[i] = r
    return wyn, wolne
