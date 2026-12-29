# część narzedzia/postac.py: przeniesienie nagranego ruchu na kości postaci
def bvh(p):
    J, st, ln = [], [], open(p).read().split('\n')
    i = 0
    while 'MOTION' not in ln[i]:
        q = ln[i].split()
        i += 1
        if not q:
            continue
        if q[0] in ('ROOT', 'JOINT', 'End'):
            J.append(dict(n=q[1] if q[0] != 'End' else 'End', r=st[-1] if st else -1, k=[]))
            st.append(len(J) - 1)
        elif q[0] == 'OFFSET':
            J[-1]['o'] = np.array([float(x) for x in q[1:4]])
        elif q[0] == 'CHANNELS':
            J[-1]['k'] = q[2:]
        elif q[0] == '}':
            st.pop()
    n = int(ln[i + 1].split()[1])
    M = np.array([[float(x) for x in l.split()] for l in ln[i + 3:i + 3 + n]])
    c, RG, PG = 0, {}, {}
    for j, b in enumerate(J):
        L = np.tile(np.eye(3), (n, 1, 1))
        t = np.tile(b['o'], (n, 1))
        for k in b['k']:
            v = M[:, c]
            c += 1
            if k.endswith('position'):
                t[:, 'XYZ'.index(k[0])] = v
            else:
                L = L @ Rot.from_rotvec(np.outer(v, np.eye(3)['XYZ'.index(k[0])]), degrees=True).as_matrix()
        if b['r'] < 0:
            RG[j], PG[j] = L, t
        else:
            RG[j] = RG[b['r']] @ L
            PG[j] = PG[b['r']] + np.einsum('nij,nj->ni', RG[b['r']], t)
    ix = {b['n']: j for j, b in enumerate(J) if b['n'] != 'End'}
    # układ gry
    return {k: Q @ RG[j] @ Q.T for k, j in ix.items()}, {k: PG[j] @ Q.T for k, j in ix.items()}


# kość postaci -> kość nagrania
ZRO = {'root': 'Hips', 'spine05': 'LowerBack', 'spine03': 'Spine', 'spine01': 'Spine1', 'neck01': 'Neck', 'neck03': 'Neck1', 'head': 'Head'}
for a, b in (('L', 'Left'), ('R', 'Right')):
    ZRO.update({'clavicle.' + a: b + 'Shoulder', 'upperarm02.' + a: b + 'Arm', 'lowerarm01.' + a: b + 'ForeArm', 'wrist.' + a: b + 'Hand', 'upperleg02.' + a: b + 'UpLeg', 'lowerleg01.' + a: b + 'Leg', 'foot.' + a: b + 'Foot', 'toe2-1.' + a: b + 'ToeBase'})
PARY = {'upperarm02': ('upperarm01', 'lowerarm01', 'Arm', 'ForeArm'), 'lowerarm01': ('lowerarm01', 'wrist', 'ForeArm', 'Hand'), 'upperleg02': ('upperleg01', 'lowerleg01', 'UpLeg', 'Leg'), 'lowerleg01': ('lowerleg01', 'foot', 'Leg', 'Foot')}


def obrot(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v = np.cross(a, b)
    s, c = np.linalg.norm(v), a @ b
    return np.eye(3) if s < 1e-9 else Rot.from_rotvec(v / s * math.atan2(s, c)).as_matrix()


# w pliku zapisane są obroty tych kości względem poprzedniej z listy ruchomych
RK = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head']
for s in 'LR':
    RK += [b + '.' + s for b in ['clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist', 'upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', 'toe2-1']]


def polowa(A, B, t):
    """obrót pomiędzy A i B"""
    d = Rot.from_matrix(np.swapaxes(A, 1, 2) @ B).as_rotvec() * t
    return A @ Rot.from_rotvec(d).as_matrix()


def przenies(p):
    R, P = bvh(p)
    n = len(P['Hips'])
    G = {}
    for b, z in ZRO.items():
        D = R[z] @ R[z][0].T
        c, s = b.split('.') if '.' in b else (b, '')
        A = np.eye(3)
        if c == 'wrist':
            c = 'lowerarm01'
        if c in PARY:
            a, e, za, ze = PARY[c]
            pr = {'L': 'Left', 'R': 'Right'}[s]
            A = obrot(GL[NR[e + '.' + s]] - GL[NR[a + '.' + s]], P[pr + ze][0] - P[pr + za][0])
        G[b] = D @ A
    # głowa i tułów: nagranie ma inną postawę spoczynkową, więc średnie pochylenie ustawiam sam
    for b, cel in (('spine01', PLECY), ('head', GLOWA)):
        d = np.unwrap(np.arctan2(G[b][:, 1, 0], np.hypot(G[b][:, 0, 0], G[b][:, 2, 0])))[1:].mean()
        lanc = [('spine05', .25), ('spine03', .6), ('spine01', 1)] if b == 'spine01' else [('neck01', .35), ('neck03', .7), ('head', 1)]
        for q, w in lanc:
            yaw = np.arctan2(G[q][:, 2, 0], G[q][:, 0, 0])
            osie = np.stack([-np.sin(yaw), 0 * yaw, np.cos(yaw)], 1)
            G[q] = Rot.from_rotvec(osie * (cel - d) * w).as_matrix() @ G[q]
        print('     ', b, 'średnie pochylenie %.1f°' % math.degrees(d))
    G['spine04'] = polowa(G['spine05'], G['spine03'], .5)
    G['spine02'] = polowa(G['spine03'], G['spine01'], .5)
    G['neck02'] = polowa(G['neck01'], G['neck03'], .5)
    for s in 'LR':
        # skręt rozłożony na dwie części kończyny
        for a, b, r in (('upperarm01', 'upperarm02', 'clavicle'), ('upperleg01', 'upperleg02', 'root')):
            G[a + '.' + s] = bez_skretu(G[r + ('.' + s if r != 'root' else '')], G[b + '.' + s], GL[NR[('lowerarm01.' if 'arm' in a else 'lowerleg01.') + s]] - GL[NR[a + '.' + s]], .5)
        G['shoulder01.' + s] = polowa(G['clavicle.' + s], G['upperarm01.' + s], .25)
        kier = GL[NR['wrist.' + s]] - GL[NR['lowerarm01.' + s]]
        G['lowerarm02.' + s] = ze_skretem(G['lowerarm01.' + s], G['wrist.' + s], kier, .6)
        G['lowerleg02.' + s] = G['lowerleg01.' + s]
    return G, {k: v for k, v in P.items()}


def skret(L, os_):
    """kąt obrotu L wokół osi (rozkład na skręt i wychylenie)"""
    os_ = os_ / np.linalg.norm(os_)
    q = Rot.from_matrix(L).as_quat()
    a = 2 * np.arctan2(q[:, :3] @ os_, q[:, 3])
    return (a + np.pi) % (2 * np.pi) - np.pi, os_


def bez_skretu(A, B, os_, t):
    """B z odjętą częścią t skrętu względem A"""
    a, o = skret(np.swapaxes(A, 1, 2) @ B, os_)
    return B @ Rot.from_rotvec(-np.outer(a, o) * t).as_matrix()


def ze_skretem(A, B, os_, t):
    a, o = skret(np.swapaxes(A, 1, 2) @ B, os_)
    return A @ Rot.from_rotvec(np.outer(a, o) * t).as_matrix()


def lokalne(G):
    L = np.zeros((len(G['root']), len(RK), 4))
    for i, b in enumerate(RK):
        r = ROD[NR[b]]
        while r >= 0 and ZOST[r] not in RK:
            r = ROD[r]
        M = G[b] if r < 0 else np.swapaxes(G[ZOST[r]], 1, 2) @ G[b]
        L[:, i] = Rot.from_matrix(M).as_quat()
    for i in range(1, len(L)):
        z = (L[i] * L[i - 1]).sum(1) < 0
        L[i][z] *= -1
    return L


NOGI = np.linalg.norm(GL[NR['upperleg01.L']] - GL[NR['lowerleg01.L']]) + np.linalg.norm(GL[NR['lowerleg01.L']] - GL[NR['foot.L']])


def skala(P):
    return NOGI / (np.linalg.norm(P['LeftUpLeg'][0] - P['LeftLeg'][0]) + np.linalg.norm(P['LeftLeg'][0] - P['LeftFoot'][0]))


def usr(a, b, t):
    """średnia dwóch zestawów kwaternionów"""
    z = np.where((a * b).sum(-1, keepdims=True) < 0, -1, 1)
    c = a * (1 - t) + b * z * t
    return c / np.linalg.norm(c, axis=-1, keepdims=True)


def przeprobkuj(L, t):
    i = np.clip(np.floor(t).astype(int), 0, len(L) - 2)
    f = (t - i)[:, None, None]
    return usr(L[i], L[i + 1], f)


def prosto(G, P):
    """obraca nagranie tak, żeby marsz szedł w stronę +x"""
    d = P['Hips'][-1] - P['Hips'][1]
    a = math.atan2(d[2], d[0])
    R = Rot.from_rotvec([0, a, 0]).as_matrix()
    return {k: R @ v for k, v in G.items()}, {k: v @ R.T for k, v in P.items()}


def krok(plik, ile, faza=0):
    """jeden pełny krok (lewa i prawa noga) jako zamknięta pętla"""
    G, P = przenies(K + 'bvh/' + plik + '.bvh')
    G = {k: v[1:] for k, v in G.items()}
    s = skala(P)
    P0 = {k: v[:1] for k, v in P.items()}
    P = {k: v[1:] for k, v in P.items()}
    G, P = prosto(G, P)
    # okres: różnica położenia stóp do przodu
    r = P['LeftFoot'][:, 0] - P['RightFoot'][:, 0]
    r = ndimage.gaussian_filter1d(r, 3)
    n = len(r)
    naj = None
    L = lokalne(G)
    for T in range(45, min(200, int(n * .8))):
        a, b = L[:n - T], L[T:]
        e = (1 - np.abs((a * b).sum(-1))).mean(1)
        j = np.argmin(e)
        w = e[j] * (1 + T / 1500)
        if naj is None or w < naj[0]:
            naj = (w, T, j)
    _, T, t0 = naj
    v = (P['Hips'][t0 + T] - P['Hips'][t0]) * s / (T / 120)
    # początek pętli: lewa stopa najdalej z przodu
    rr = r[t0:t0 + T]
    prz = int(np.argmax(rr))
    t = np.arange(ile) / ile * T
    def pr(X, t, li):
        t = t % T
        a = li(X, t0 + t)
        # zszycie końca z początkiem
        z = t0 + t - T
        w = np.clip((t - T * .82) / (T * .18), 0, 1)
        w = w * w * (3 - 2 * w)
        return a, z, w
    tt = (t + prz) % T
    lq = przeprobkuj(L, t0 + tt)
    # odchyłka na zszyciu rozłożona na całą pętlę
    q0, q1 = Rot.from_quat(L[t0]), Rot.from_quat(L[t0 + T])
    od = (q0 * q1.inv()).as_rotvec()
    for i in range(ile):
        f = tt[i] / T
        lq[i] = (Rot.from_rotvec(od * (f - .5)) * Rot.from_quat(lq[i])).as_quat()
    H = P['Hips'] * s
    h = np.stack([np.interp(t0 + tt, np.arange(n), H[:, k]) for k in range(3)], 1)
    dr = (H[t0 + T] - H[t0]) / T
    h -= dr * tt[:, None]
    h -= h.mean(0) * [1, 0, 1]
    h[:, 1] -= (P0['Hips'][0][1]) * s
    print('  ', plik, 'okres %.2f s, prędkość %.2f m/s, błąd zszycia %.4f' % (T / 120, np.hypot(v[0], v[2]), naj[0]))
    for i in range(1, ile):
        z = (lq[i] * lq[i - 1]).sum(1) < 0
        lq[i][z] *= -1
    return dict(q=lq, p=h, opis=dict(n=ile, T=round(T / 120, 4), v=round(float(np.hypot(v[0], v[2])), 3), petla=1))


def odcinek(plik, a, b, ile, petla=0, zszyj=60, przod=0):
    """wycinek nagrania (klatki 120 na sekundę); pętla dostaje miękkie przejście"""
    G, P = przenies(K + 'bvh/' + plik + '.bvh')
    s = skala(P)
    P0 = (P['Hips'][b - 5:b, 1].mean() if przod else P['Hips'][0][1]) * s  # wysokość bioder w staniu
    G = {k: v[a:b + (zszyj if petla else 0)] for k, v in G.items()}
    H = P['Hips'][a:b + (zszyj if petla else 0)] * s
    # przód postaci: średni kierunek bioder
    f = G['root'][przod:, :, 0].mean(0)
    k = math.atan2(f[2], f[0])
    R = Rot.from_rotvec([0, k, 0]).as_matrix()
    G = {q: R @ v for q, v in G.items()}
    H = H @ R.T
    L = lokalne(G)
    n = b - a
    if petla:
        for i in range(zszyj):
            w = i / zszyj
            w = w * w * (3 - 2 * w)
            L[i] = usr(L[n + i], L[i], w)
            H[i] = H[n + i] * (1 - w) + H[i] * w
        L, H = L[:n], H[:n]
    t = np.linspace(0, n - (n / ile if petla else 1), ile)
    q = przeprobkuj(L, t)
    h = np.stack([np.interp(t, np.arange(n), H[:, k]) for k in range(3)], 1)
    h -= (h.mean(0) if petla else h[-1]) * [1, 0, 1]
    h[:, 1] -= P0
    for i in range(1, ile):
        z = (q[i] * q[i - 1]).sum(1) < 0
        q[i][z] *= -1
    return dict(q=q, p=h, opis=dict(n=ile, T=round(n / 120, 4), v=0, petla=petla))


RUCH = {}
PLECY, GLOWA = math.radians(-3), math.radians(-2)
RUCH['chod'] = krok('07_01', 32)
PLECY, GLOWA = math.radians(-9), math.radians(-2)
RUCH['trucht'] = krok('35_17', 24)
PLECY, GLOWA = math.radians(-13), math.radians(-3)
RUCH['bieg'] = krok('09_01', 20)
PLECY, GLOWA = math.radians(-1), math.radians(-2)
RUCH['stoi'] = odcinek('77_02', 60, 780, 180, 1)
# siadanie, wstawanie z fotela i podnoszenie się z ziemi
RUCH['siada'] = odcinek('75_18', 26, 92, 14)
RUCH['wstaje'] = odcinek('75_18', 194, 262, 14)
RUCH['zziemi'] = odcinek('140_09', 90, 610, 56, przod=-25)
