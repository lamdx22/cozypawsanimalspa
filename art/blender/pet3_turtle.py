"""Rùa con: bò bốn chân, thân xoay 40 độ, cổ vươn ra nhìn người chơi, mai vòm bóng cao hẳn sau đầu.

sh art/blender/run.sh pet3_turtle.py [--shots front:idle,face:happy] [--export] [--shards] [--out wip]
Dựng trong hệ "đầu ở x = 0" (hàm mặt của pet2_lib đối xứng qua x = 0); gốc con thú đặt ở O nên file xuất ra vẫn cân giữa.
"""
import os
import sys
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pet3_kit import *                                              # noqa: E402,F401,F403

COAT = dict(base='#8CC873', second='#B56E38', accent='#F8E2A4', iris='#8A5426')
YAW = math.radians(-40)                                            # thân quay về bên trái màn hình
O = V3(0.31, 0, 0)                                                 # gốc con thú trong hệ của đầu
C0 = O + V3(0.07, 0.16, 0)                                         # tâm thân
RB = np.array([[math.cos(YAW), -math.sin(YAW), 0], [math.sin(YAW), math.cos(YAW), 0], [0, 0, 1]])
W = lambda *q: RB @ V3(*q) + C0                                    # thân -> hệ của đầu
B = lambda P: (np.asarray(P, float) - C0) @ RB                     # ngược lại
D = lambda *q: RB @ V3(*q)                                         # hướng
inb = lambda f: (lambda P: f(B(P)))

# ---------------------------------------------------------------- mai
AX, AY, H, Z0 = 0.41, 0.47, 0.64, 0.30
HEAD, BODY = 4150, 2750                                            # tam giác của đầu và của thân
NM = 22                                                            # số tấm viền
_side = [(.20, -1.02), (.19, -.74), (.36, -.50), (.20, -.25), (.38, .02), (.20, .28), (.36, .52), (.19, .76), (.20, 1.02)]
SEAMS = [_side, [(-x, y) for x, y in _side]] + [[(-x, y), (x, y)] for x, y in (_side[1], _side[3], _side[5], _side[7])]
SEAMS += [[(m * .36, -.50), (m * .72, -.76)] for m in (1, -1)] + [[(m * .38, .02), (m * 1.02, .03)] for m in (1, -1)] + [[(m * .36, .52), (m * .70, .80)] for m in (1, -1)]
SEG = np.array([(a, b) for s in SEAMS for a, b in zip(s[:-1], s[1:])], float)


def flat(Q):
    """Điểm trong hệ thân -> toạ độ phẳng của mai: đỉnh = 0, viền = 1."""
    q = (Q - V3(0, 0, Z0)) / V3(AX, AY, H)
    r = np.linalg.norm(q[:, :2], axis=1)
    th = np.arctan2(r, q[:, 2]) / (math.pi / 2)
    return q[:, :2] / np.maximum(r, 1e-9)[:, None] * th[:, None]


def unflat(p):
    p = np.atleast_2d(np.asarray(p, float))
    r = np.linalg.norm(p, axis=1)
    u = p / np.maximum(r, 1e-9)[:, None]
    t = r * math.pi / 2
    return np.stack([AX * u[:, 0] * np.sin(t), AY * u[:, 1] * np.sin(t), Z0 + H * np.cos(t)], 1)


def seam(Q):
    """Khoảng cách (gần đúng, theo đơn vị thế giới) tới đường ghép gần nhất giữa các tấm mai."""
    p = flat(Q)
    d = np.full(len(p), 9.0)
    for a, b in SEG:
        ab = b - a
        t = np.clip((p - a) @ ab / (ab @ ab), 0, 1)
        d = np.minimum(d, ((p - a - t[:, None] * ab) ** 2).sum(1))
    return np.sqrt(d) * 0.68


def dome(Q):
    d = ell((0, 0, Z0), (AX, AY, H))(Q)
    near = np.abs(d) < 0.08
    s = np.full(len(Q), 0.1)
    s[near] = seam(Q[near])
    return smax(d - 0.017 * (1 - np.exp(-(s / 0.020) ** 1.5)) - 0.012 * ss(0.0, 0.15, s) + 0.012, Z0 - 0.02 + arch(np.arctan2(Q[:, 1] / AY, Q[:, 0] / AX)) - Q[:, 2], 0.03)


arch = lambda a: 0.175 * np.exp(-((a + math.pi / 2) / 0.36) ** 2) + 0.030 * np.exp(-((a - math.pi / 2) / 0.40) ** 2)


def ringpt(a):
    return np.stack([(AX + .018) * np.cos(a), (AY + .018) * np.sin(a), Z0 - 0.005 + arch(a)], -1)


def rim_mesh():
    """Vành mai dựng theo hàng cột: mỗi tấm nhỏ bốn cột, khe giữa hai tấm lõm xuống. Trả về điểm trong hệ thân, mặt, pháp tuyến, độ khe."""
    a, gap, puffy = [], [], []
    for i in range(NM):
        mid = (i + 1.0) * 2 * math.pi / NM - math.pi
        back = RB @ V3(math.cos(mid) / AX, math.sin(mid) / AY, 0) @ V3(0, 1, 0) > 1.35                # tấm ở phía sau, camera không thấy
        for t, g_, p_ in ((0, 1, 0), (.5, 0, 1)) if back else ((0, 1, 0), (.13, 0, .72), (.5, 0, 1), (.87, 0, .72)):
            a.append((i + t + .5) * 2 * math.pi / NM - math.pi)
            gap.append(g_)
            puffy.append(p_)
    a, gap, puffy = np.array(a), np.array(gap, float), np.array(puffy, float)
    c = ringpt(a)
    dc = unit(ringpt(a + .01) - ringpt(a - .01))
    o = unit(np.stack([np.cos(a) / AX, np.sin(a) / AY, a * 0], 1))
    o = unit(o - (o * dc).sum(1)[:, None] * dc)
    up = np.cross(o, dc)
    up *= np.sign(up[:, 2:])
    # mặt cắt: từ chân mai, vồng lên, ra mép, cuộn xuống dưới; hơi chúc ra ngoài
    prof = np.array([(-.046, .052), (-.010, .046), (.030, .030), (.056, .004), (.054, -.022), (.026, -.036), (-.040, -.030)])
    rows = []
    for k, (x, z) in enumerate(prof):
        g_ = 0.60 + 0.40 * puffy if 0 < k < 6 else np.ones_like(a)
        g_ = 1 - (1 - g_) * .75
        rows.append(c + o * (x * (g_ if x > 0 else np.ones_like(a)))[:, None] + up * (z * g_)[:, None])
    m = len(prof)
    V = np.stack(rows, 1).reshape(-1, 3)
    out = V - np.repeat(c - o * .02, m, 0)
    T = orient(V, tris_of(grid_faces(len(a), m, True)), out)
    return V, T, vnormals(V, T), np.repeat(gap, m)


def build():
    pet = SkinPet('turtle', COAT, {'nose': '#3E5A35', 'jaw': '#F3DFA0', 'brow': '#6FA957', 'lid': '#83BE6B', 'lash': '#2B2A1C', 'mouth': '#4A3A22', 'mouth_in': '#8E3B40',
                                   'tongue': '#F08E93', 'claw': '#FBEFD0', 'eye_ball': '#2A2016', 'eye_shine': '#D9C49A', 'shard_edge': ('#FBE9BE', 0.45, 0.35), 'shard_bed': ('#FFDCCB', 0.95, 0.1)})
    root = 'pet_turtle'
    pet.pivot[root] = O
    pet.sad = dict(lid=21, tilt=8, brow=22, ear=(0, 0, 0))
    neck = V3(0.045, -0.250, 0.375)

    # ---------------- đầu: tròn, trán cao, mõm ngắn tù có mỏ nhỏ
    hc = V3(0, -0.440, 0.610)
    base = Sdf().add(ell(hc, (0.232, 0.212, 0.196)))
    base.add2(ell(hc + V3(0.110, -0.050, -0.055), (0.118, 0.130, 0.110)), 0.10)
    base.add(ell(hc + V3(0, -0.135, -0.060), (0.150, 0.105, 0.082)), 0.09)
    base.add(ell(hc + V3(0, -0.198, -0.028), (0.052, 0.045, 0.034)), 0.05)
    base.add(tube([(0.105, -0.185, 0.335), (0.055, -0.245, 0.370), (0.015, -0.330, 0.430), (0, -0.390, 0.520)], [0.080, 0.106, 0.112, 0.130]), 0.07)
    head = pet.eyes(base, 0.118, 0.640, r=0.097, a=0.076, w=0.0635, up=40, down=37, cant=-3, yaw=0.78, pitch=0.12, skew=3, bowl=0.17)
    pet.build_eyes(iris=43, pupil=24, seg=20, liner=0.0036, gsize=9.0)
    long_lid(pet)
    smooth_happy(pet, r=0.0050, ext=1.38)
    brow_ridge(pet, head, dx=0.004, dz=0.022)

    # mũi: hai lỗ nhỏ trên chóp mõm
    np_, nn = front(head, [0.017, -0.017], [hc[2] - 0.022] * 2)
    g = Geo()
    for p, n in zip(np_, nn):
        g.put(*ball(p - n * 0.0015, 1, 8, 5, (0.0062, 0.0040, 0.0050)), 'nose', C=np.full((8 * 4 + 2, 4), 1.0))
    pet.mesh('nose', g, np_.mean(0), 'head')
    at = lambda x, z: front(head, x, z)[0][0]
    soft_mouth(pet, head, [at(0, .540), at(.040, .532), at(.082, .540), at(.116, .562)], [at(0, .536), at(.034, .532), at(.066, .518), at(.092, .498)], 0.074, lip=0.0046, n=21)

    neck_in = tube([W(0, -0.24, 0.300), V3(0.135, -0.150, 0.300), V3(0.055, -0.245, 0.345), V3(0.018, -0.315, 0.410)], [0.125, 0.118, 0.104, 0.092])

    # ---------------- thân: mai, vành, yếm, gốc cổ
    body = Sdf().add(inb(ell((0, 0.01, 0.255), (0.335, 0.405, 0.120))))
    body.add(tube([W(0, -0.24, 0.300), V3(0.135, -0.150, 0.300), V3(0.055, -0.245, 0.345), V3(0.018, -0.315, 0.410)], [0.125, 0.118, 0.104, 0.092]), 0.05)
    body.add(inb(dome), 0.012)
    dm = inb(dome)
    lines = []
    for s in SEAMS:
        p = np.vstack([np.linspace(a, b, 7)[:-1] for a, b in zip(s[:-1], s[1:])] + [np.array(s[-1:])])
        p = p[np.linalg.norm(p, axis=1) < 1.0]
        q = project(body, C0 + unflat(p) @ RB.T, 6)
        q = q[seen(body, q) > -.05]                                                            # đường ghép ở mặt khuất: chỉ tô bằng màu, không tốn lưới
        if len(q):
            lines.append((q, 0.0125, 1.0))
    def head_mask(P, N, S):
        x, y, z = P.T
        muz = ss(1.12, 0.80, np.linalg.norm((P - (hc + V3(0, -0.170, -0.110))) / V3(0.190, 0.16, 0.092), axis=1)) * ss(-0.30, -0.40, y)
        ao = pet.fur['head']['ao']                                                             # phần cổ giấu trong thân: đừng để tối, quay đầu sẽ lộ
        if len(ao) == len(P):                                                                  # mặt nạ này còn được gọi lại với đỉnh của mí mắt
            pet.fur['head']['ao'] = np.maximum(ao, 0.88 * ss(0.030, 0.0, neck_in(P)))
        thr = ss(0.49, 0.45, z) * ss(0.375, 0.435, z) * ss(0.5, -0.1, N[:, 1])
        return 0.0, np.clip(np.maximum(muz, 0.8 * thr), 0, 1), 0.0
    down = lambda P: np.tile(V3(0, 0.2, -1), (len(P), 1))

    def head_weight(P):
        """Dày ở dải làm nên đường viền đầu khi nhìn từ camera (kể cả lúc quay đầu 25 độ), thưa sau gáy và phần cổ giấu trong thân."""
        q = unit(grad(base, P)) @ V3(0, -1, 0)
        out = ss(-0.62, -0.30, q) * ss(0.75, 0.45, q) * ss(0.40, 0.46, P[:, 2])
        w = pet.face_weight(P, 0.05 + 0.13 * out)
        return np.where((q < -0.62) | (body(P) < -0.006), 0.0, w)
    pet.add_fur('head', head, (-.30, -.74, .22), (.30, -.10, .88), 0.0105, HEAD, neck, None, head_mask, down, weight=head_weight)

    # ---------------- thân (hình khối `body` đã có ở trên)
    def body_mask(P, N, S):
        Q = B(P)
        sh = ss(0.016, 0.004, np.abs(dm(P))) * ss(Z0 - .02, Z0 + .02, Q[:, 2])
        star = ss(0.050, 0.120, seam(Q)) * sh                                                  # giữa mỗi tấm sáng hơn
        belly = ss(0.24, 0.19, Q[:, 2]) * (1 - sh)
        hid = ss(0.020, 0.0, head(P)) * (1 - sh)
        S = np.maximum(S, ss(.014, .004, seam(Q)) * (seen(body, P) < 0))
        pet.fur['body']['ao'] = np.maximum(pet.fur['body']['ao'], 0.86 * hid) * (1 - 0.50 * S * sh)                      # đường ghép sẫm, ghi vào kênh B
        return sh, np.clip(np.maximum(belly, 0.34 * star * (1 - S)), 0, 1), 0.0
    pet.add_fur('body', body, (-.16, -.44, .08), (.96, .76, 1.02), 0.0125, BODY, O, None, body_mask, down, stripes=lines,
                weight=lambda P: 0.09 * ss(-0.15, 0.10, seen(body, P)) * ss(0.13, 0.20, P[:, 2]) * (head(P) > .004))
    f = pet.fur['body']                                            # mặt bóng: pháp tuyến lấy trên khoảng rộng hơn cho vệt sáng liền, đường ghép vẫn sẫm nhờ kênh B
    on_dome = ss(0.03, 0.01, np.abs(dm(f['V'])))[:, None]
    n = unit(grad(body, f['V'], 0.016))
    n = unit(0.5 * n + 0.5 * neighbour_mean(n, f['T']))
    n = unit(f['N'] * (1 - on_dome) + n * on_dome)
    fn = np.cross(f['V'][f['T'][:, 1]] - f['V'][f['T'][:, 0]], f['V'][f['T'][:, 2]] - f['V'][f['T'][:, 0]])
    turned = np.unique(f['T'][(fn * n[f['T']].sum(1)).sum(1) <= 0])
    n[turned] = f['N'][turned]
    f['N'] = n
    V, T, N, gap = rim_mesh()

    def rim_mask(P, N, S):
        pet.fur['rim']['ao'] = pet.fur['rim']['ao'] * (1 - 0.42 * gap)
        return np.ones(len(P)), 1 - 0.45 * gap, 0.0
    pet.add_part('rim', 'body', C0 + V @ RB.T, T, N @ RB.T, rim_mask)
    pet.empty('a_collar', V3(0.030, -0.285, 0.385), root, 0.118)

    # ---------------- chân: cột mập, bàn tròn như chân voi con, móng ngắn, vảy lớn phía trước
    def leg(name, hip, knee, foot, yaw, r=0.098, scales=True, tris=350):
        k = math.radians(yaw)
        fd = V3(math.sin(k), -math.cos(k), 0)                                                  # hướng bàn chân trong hệ thân
        sd = V3(math.cos(k), math.sin(k), 0)
        f = Sdf().add(inb(tube([hip, knee, (foot[0], foot[1], 0.075)], [r * 1.06, r, r * 0.98], 14)))
        f.add(inb(ell((foot[0] + fd[0] * .022, foot[1] + fd[1] * .022, 0.050), (r * 1.17, r * 1.17, 0.056))), 0.035)
        c = V3(*foot) + V3(0, 0, 0)
        f.clip(lambda P: -P[:, 2], 0.02)
        g = Geo()
        for u in (-48, -16, 16, 48):
            u = math.radians(u)
            d_ = fd * math.cos(u) + sd * math.sin(u)
            q = project(f, W(*(c + d_ * r * 1.30 + V3(0, 0, .030)))[None], 6)[0]
            dw = RB @ d_
            R = np.stack([np.cross(V3(0, 0, 1), dw), dw, V3(0, 0, 1)], 1)
            g.put(*ball(q - dw * .004, 1, 8, 4, (0.0205, 0.0150, 0.0225), R), 'claw')
        if scales:                                                                             # vảy phồng nhạt màu, xếp so le ở mặt trước
            for z, n_, sz in ((.100, 2, .024), (.140, 3, .026), (.183, 2, .024), (.221, 3, .019)):
                for i in range(n_):
                    u = math.radians((i - (n_ - 1) / 2) * 31)
                    d_ = fd * math.cos(u) + sd * math.sin(u)
                    t = ss(.06, .24, z)
                    m = np.array(foot) * (1 - t) + np.array(knee) * t
                    q = project(f, W(*(V3(m[0], m[1], z) + d_ * r))[None], 6)[0]
                    nn = unit(grad(f, q[None]))[0]
                    e1 = unit(np.cross(nn, V3(0, 0, 1)))
                    e2 = np.cross(e1, nn)
                    al = np.linspace(0, 2 * math.pi, 6, endpoint=False)
                    P = [q + nn * .0075] + [q + (e1 * math.cos(b) * 1.08 + e2 * math.sin(b) * .92) * sz * k + nn * h for k, h in ((.62, .0055), (1.0, -.004)) for b in al]
                    P = np.array(P)
                    P[7:] = project(f, P[7:], 5) - nn * .002
                    Tt = [(0, 1 + b, 1 + (b + 1) % 6) for b in range(6)] + [x for b in range(6) for x in ((1 + b, 7 + b, 7 + (b + 1) % 6), (1 + b, 7 + (b + 1) % 6, 1 + (b + 1) % 6))]
                    Tt = orient(P, np.array(Tt), np.tile(nn, (13, 1)))
                    Nn = unit(vnormals(P, Tt) + 0.6 * nn)
                    pet.add_part(f'{name}_v{len(pet.fur)}', name, P, Tt, Nn, lambda P, N, S: (0.0, np.where(np.arange(len(P)) < 7, .52, .30), 0.0))

        def mask(P, N, S):
            z = P[:, 2]
            return 0.0, 0.0, 0.0
        pts = np.array([W(*hip), W(*knee), W(*foot)])
        lo_, hi_ = pts.min(0) - .17, pts.max(0) + .17
        lo_[2] = -.02
        pet.add_fur(name, f, lo_, hi_, 0.0125, tris, W(*hip), None, mask, down, extra=g,
                    weight=lambda P: 0.08 * ss(-0.1, 0.15, seen(f, P)) * (body(P) > -.004))
    leg('arm_L', (0.225, -0.255, 0.250), (0.300, -0.345, 0.170), (0.315, -0.390, 0), 22)
    leg('arm_R', (-0.225, -0.255, 0.250), (-0.290, -0.290, 0.170), (-0.300, -0.265, 0), -20)
    leg('leg_L', (0.220, 0.250, 0.240), (0.295, 0.290, 0.165), (0.310, 0.265, 0), 34)
    leg('leg_R', (-0.220, 0.250, 0.240), (-0.290, 0.330, 0.165), (-0.300, 0.360, 0), -30, scales=False, tris=200)

    # ---------------- đuôi ngắn, ló ra bên phải màn hình
    tp = [W(0.02, 0.40, 0.235), W(0.09, 0.505, 0.215), W(0.19, 0.570, 0.170), W(0.275, 0.575, 0.150)]
    t = Sdf().add(tube(tp, [0.062, 0.048, 0.030, 0.012], 16))
    tl, th = np.min(tp, 0) - .08, np.max(tp, 0) + .08
    pet.add_fur('tail', t, tl, th, 0.0125, 150, tp[0], None, lambda P, N, S: (0.0, 0.0, 0.0), down)

    pet.bake()
    for q, x in (('ear_L', .20), ('ear_R', -.20)):
        pet.empty(q, V3(x, hc[1] + .05, hc[2] + .10), 'head')
    pet.empty('a_hat', project(head, V3(0, -0.40, 0.81)[None], 8)[0] - V3(0, 0, .003), 'head')
    pet.empty('a_mouth', V3(0, -0.72, 0.52), 'head')
    # vùng ghép mảnh mai
    p = project(body, C0 + unflat((0.59, -0.34)) @ RB.T, 6)[0]
    n = unit(grad(inb(ell((0, 0, Z0), (AX, AY, H))), p[None]))[0]
    x = unit(np.cross(V3(0, 0, 1), n))
    e = pet.empty('a_shell', p, 'body')
    e.rotation_mode = 'QUATERNION'
    e.rotation_quaternion = Matrix(np.stack([x, -n, np.cross(n, x)], 1).tolist()).to_quaternion()   # -Y của Blender = +Z của glTF
    pet.shell = dict(p=p, n=n, x=x, z=np.cross(n, x), body=body)
    return pet, head


# ---------------------------------------------------------------- mảnh mai vỡ
RHO = 0.222                                                        # bán kính vùng vỡ, bề ngang khoảng 0,45
# điểm nối và vết nứt trong mặt phẳng a_shell (x phải, y lên). Vết nứt ra mép ghi bằng góc (độ).
CRACKS = {
    3: dict(J=[(-.015, .020)], links=[], rays=[(0, 78), (0, 205), (0, 322)]),
    4: dict(J=[(-.062, .034), (.060, -.022)], links=[(0, 1)], rays=[(0, 112), (0, 212), (1, 30), (1, 286)]),
    5: dict(J=[(-.080, .012), (.010, -.030), (.084, .038)], links=[(0, 1), (1, 2)], rays=[(0, 126), (0, 208), (1, 276), (2, 62), (2, 338)]),
}


def outline(n=36):
    """Mép vùng vỡ: đa giác gãy khúc, giống nhau cho cả ba bộ."""
    a = np.arange(n) * 2 * math.pi / n
    k = np.array([1.0, .955, .985, .935])[np.arange(n) % 4] + 0.030 * np.sin(3 * a + 1.0)
    return a, np.stack([np.cos(a) * RHO * k * 1.02, np.sin(a) * RHO * k * .96], 1)


def zigzag(a, b, amp, seed, n=4):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    nr = np.array([-d[1], d[0]]) / np.linalg.norm(d)
    t = np.linspace(0, 1, n + 1)
    w = np.array([0] + [(1 if (i + seed) % 2 else -1) * (.75 + .25 * math.sin(i * 2.3 + seed)) for i in range(1, n)] + [0]) * amp
    return a + t[:, None] * d + w[:, None] * nr


def pieces(count):
    """Chia vùng vỡ thành các đa giác khớp khít: đi dọc mép giữa hai vết nứt rồi quay về theo vết nứt."""
    q = CRACKS[count]
    ang, rim = outline()
    m = len(rim)
    J = [np.array(j) for j in q['J']]
    rays = sorted((int(round(d / 360 * m)) % m, j) for j, d in q['rays'])
    line = {k: zigzag(J[j], rim[k], .016, i) for i, (k, j) in enumerate(rays)}
    link = {}
    for i, (a, b) in enumerate(q['links']):
        z = zigzag(J[a], J[b], .013, i + 1, 3)
        link[a, b], link[b, a] = z, z[::-1]
    chain = lambda a, b: [] if a == b else [x for i in range(min(a, b), max(a, b)) for x in ([link[i, i + 1]] if a < b else [])] + [link[i, i - 1] for i in range(a, b, -1) if a > b]
    out = []
    for i, (k, j) in enumerate(rays):
        k2, j2 = rays[(i + 1) % len(rays)]
        arc = [rim[x % m] for x in range(k, k2 + (m if k2 <= k else 0) + 1)]
        P = list(line[k][:-1]) + arc + list(line[k2][::-1][1:])                               # tâm -> mép -> dọc mép -> tâm kế
        for z in chain(j2, j):
            P += list(z[1:])
        P = [p for a, p in enumerate(P) if np.linalg.norm(p - P[a - 1]) > 1e-6]
        out.append(np.array(P))
    return out


def shards(pet):
    from mathutils.geometry import delaunay_2d_cdt
    sh = pet.shell
    p0, n, ex, ez, f = sh['p'], sh['n'], sh['x'], sh['z'], sh['body']
    bv, bao = pet.fur['body']['V'], pet.fur['body']['ao']
    clean = seam(B(bv)) > 0.035

    def height(q):
        Q = p0 + q[:, :1] * ex + q[:, 1:] * ez
        d = np.full(len(q), 0.12)
        for _ in range(90):
            d = d - np.clip(f(Q + n * d[:, None]) * .8, -.02, .03)
        return d, Q + n * d[:, None]
    # toạ độ Blender của node: x, -ra ngoài, lên  ->  glTF: x, lên, +Z ra ngoài
    loc = lambda q, h: np.stack([q[:, 0], -h, q[:, 1]], 1)
    S0 = np.vstack([np.linspace(a, b, max(2, int(np.linalg.norm(b - a) * 40))) for a, b in SEG])
    S0 = (C0 + unflat(S0) @ RB.T - p0)
    S0 = S0[np.abs(S0 @ n) < .12]
    S2 = np.stack([S0 @ ex, S0 @ ez], 1)

    def fill(poly, step=.034):
        lo, hi = poly.min(0), poly.max(0)
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0], step), np.arange(lo[1], hi[1], step))
        g = np.stack([gx.ravel() + (np.arange(gx.size) // gx.shape[1] % 2) * step / 2, gy.ravel()], 1)
        if len(S2):
            g = g[((g[:, None] - S2[None]) ** 2).sum(-1).min(1) > (step * .55) ** 2]
            g = np.vstack([g, S2])

        def dist(x):
            d = np.full(len(x), 9.)
            for a, b in zip(poly, np.roll(poly, -1, 0)):
                ab = b - a
                t = np.clip((x - a) @ ab / (ab @ ab), 0, 1)
                d = np.minimum(d, np.linalg.norm(x - a - t[:, None] * ab, axis=1))
            return d
        g = g[dist(g) > step * .42]
        m = len(poly)
        v, _, t, *_ = delaunay_2d_cdt([Vector(x) for x in np.vstack([poly, g])], [], [list(range(m))], 1, 1e-6)
        v, t = np.array([tuple(x) for x in v]), np.array([tuple(x) for x in t if len(x) == 3], int)
        used, t = np.unique(t, return_inverse=True)                                            # bỏ các điểm nằm ngoài mảnh
        return v[used], t.reshape(-1, 3)

    def tint(q):
        _, P = height(q)
        Q = B(P)
        d = seam(Q)
        S = ss(.0156, .0031, d)
        ao = bao[clean][nearest(bv[clean], P)].mean(1) * (1 - .5 * S)
        return np.stack([np.ones(len(q)), np.clip(.34 * ss(.05, .12, d) * (1 - S), 0, 1), ao, np.zeros(len(q))], 1)

    def inset(poly, k):
        a, b, c = np.roll(poly, 1, 0), poly, np.roll(poly, -1, 0)
        u, v = unit(b - a), unit(c - b)
        nl = lambda d: np.stack([-d[:, 1], d[:, 0]], 1)
        m = unit(nl(u) + nl(v))
        return b + m * (k / np.maximum((m * nl(u)).sum(1), .5))[:, None]
    def sample(tri, k=6):
        w = np.array([(a, b, k - a - b) for a in range(k + 1) for b in range(k + 1 - a)]) / k
        return np.einsum('kj,tjd->tkd', w, tri).reshape(-1, 3)
    fb = pet.fur['body']
    under = fb['V'][fb['T']] - p0
    under = sample(under[(np.abs(under.mean(1) @ n) < .15) & (np.linalg.norm(under.mean(1), axis=1) < .34)])
    under = np.stack([under @ ex, under @ ez, under @ n], 1)                                   # mẫu trên lưới thân thật: x, z, cao

    def clear(name, v, t, h, low, gap):
        """Lưới đã giảm tam giác lệch vài mm so với SDF: chỗ nào lớp dưới (low) chọc qua lớp này thì nâng lớp này lên."""
        q, hs = low[:, :2], low[:, 2]
        A, h0 = v[t], h.copy()
        d0, d1 = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]
        det = d0[:, 0] * d1[:, 1] - d0[:, 1] * d1[:, 0]
        e = q[:, None] - A[None, :, 0]
        b1 = (e[..., 0] * d1[:, 1] - e[..., 1] * d1[:, 0]) / det
        b2 = (d0[:, 0] * e[..., 1] - d0[:, 1] * e[..., 0]) / det
        i, k = np.nonzero((b1 >= -1e-6) & (b2 >= -1e-6) & (b1 + b2 <= 1 + 1e-6))
        bc = np.stack([1 - b1[i, k] - b2[i, k], b1[i, k], b2[i, k]], 1)
        lack = lambda: hs[i] + gap - (h[t[k]] * bc).sum(1)
        first = lack().max()
        for _ in range(60):
            d = lack()
            if d.max() < 1e-5:
                break
            np.maximum.at(h, t[k], h[t[k]] + np.maximum(d, 0)[:, None] * bc)
        print('ho %-10s thiếu %.4f -> %.4f, nâng nhiều nhất %.4f' % (name, first, lack().max(), (h - h0).max()))
        return h
    tag = 'shards'
    for c in [c for c in bpy.data.collections if c.name.startswith(tag)]:
        for o in list(c.objects):
            bpy.data.objects.remove(o)
        bpy.data.collections.remove(c)
    col = bpy.data.collections.new(tag)
    bpy.context.scene.collection.children.link(col)
    objs, info = [], {}

    def node(name, geo=None, at=V3(0, 0, 0), parent=None):
        me = None
        if geo is not None:
            V, T, N, C, M = geo.arrays()
            me = bpy.data.meshes.new(name)
            me.from_pydata((V - at).tolist(), [], T.tolist())
            for m in geo.mats:
                me.materials.append(pet.mat(m))
            me.polygons.foreach_set('material_index', M.astype(np.int32))
            me.polygons.foreach_set('use_smooth', np.ones(len(T), bool))
            a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', C.astype(np.float32).ravel())
            me.normals_split_custom_set_from_vertices(N.tolist())
        o = bpy.data.objects.new(name, me)
        col.objects.link(o)
        o.location = at
        o.parent = parent
        objs.append(o)
        return o
    root = node('shell_shards')
    # nền dưới chỗ vỡ: lớp trong màu hồng kem, che mặt mai thật
    _, rim = outline()
    v, t = fill(rim * .985, .024)
    h, P = height(v)
    e = ss(0, .035, RHO * .95 - np.linalg.norm(v, axis=1))
    k = .74 + .26 * e
    out = np.tile(V3(0, -1, 0), (len(v), 1))
    h = clear('bed', v, t, h + .0045, under, .0010)
    low = sample(np.column_stack([v, h])[t], 5)
    V = loc(v, h)
    T = orient(V, t, out)
    g = Geo().put(V, T, 'shard_bed', vnormals(V, T), np.stack([k, k, k, np.ones_like(k)], 1))
    node('bed', g, parent=root)
    for count in CRACKS:
        s = node(f'set_{count}', parent=root)
        for i, poly in enumerate(pieces(count)):
            area = .5 * np.sum(poly[:, 0] * np.roll(poly[:, 1], -1) - np.roll(poly[:, 0], -1) * poly[:, 1])
            if area < 0:
                poly = poly[::-1]
            m = len(poly)
            top = inset(poly, .0042)
            v, t = fill(top)
            h, _ = height(v)
            h = h + .0165
            up = clear(f'{count}_{i + 1}', v, t, h, low, .0020)
            rise = (up - h)[:m]                                                                # m đỉnh đầu là viền mảnh
            assert np.allclose(v[:m], top, atol=1e-5)
            V = loc(v, up)
            T = orient(V, t, np.tile(V3(0, -1, 0), (len(v), 1)))
            g = Geo().put(V, T, 'fur', vnormals(V, T), tint(v))
            hp, _ = height(poly)
            ring = [loc(top, up[:m]), loc(poly, hp + .0130 + rise), loc(poly, hp + .0040)]
            R = np.stack(ring, 1).reshape(-1, 3)
            cen = np.append(poly.mean(0), 0)
            F = tris_of(grid_faces(m, 3, True))
            F = orient(R, F, R - V3(cen[0], hp.mean() * -1 + .03, cen[1]))
            g.put(R, F, 'shard_edge', vnormals(R, F))
            tri = v[t]
            w = np.abs(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]))
            c2 = (tri.mean(1) * w[:, None]).sum(0) / w.sum()                                     # trọng tâm mảnh
            at = loc(c2[None], height(c2[None])[0] + .009)[0]
            o = node(f'shard_{count}_{i + 1}', g, at, s)
            info[o.name] = dict(tris=len(o.data.polygons), at=[round(float(x), 3) for x in at], area=round(abs(float(area)), 4))
    return root, objs, info


def export_shards(objs, path):
    pre = 'v2turtle.'
    mats = {m for o in objs if o.type == 'MESH' for m in o.data.materials}
    old = {m: m.name for m in mats}
    fur = [m for m in mats if m.name == pre + 'fur'][0]
    clean = L.mat_simple('fur', '#FFFFFF', 0.95)
    for o in objs:
        if o.type == 'MESH':
            for i, m in enumerate(o.data.materials):
                if m == fur:
                    o.data.materials[i] = clean
    for m in mats - {fur}:
        m.name = m.name[len(pre):]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    with contextlib.redirect_stdout(io.StringIO()):
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_yup=True, export_texcoords=False, export_normals=True,
                                  export_materials='EXPORT', export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False,
                                  export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False, export_extras=False)
    for m, nm in old.items():
        m.name = nm
    for o in objs:
        if o.type == 'MESH':
            for i, m in enumerate(o.data.materials):
                if m == clean:
                    o.data.materials[i] = fur


FACE = (-0.31, -0.44, 0.60)
if __name__ == '__main__':
    t0 = time.time()
    L.stage()
    pet, _ = build()
    print('build', round(time.time() - t0, 1), {k: len(o.data.polygons) for k, o in pet.objs.items() if o.type == 'MESH'})
    print('a_shell', pet.shell['p'] - O, pet.shell['n'])
    if has('--export'):
        print(json.dumps(export(pet, extra=('a_shell',)), ensure_ascii=False, indent=0))
    for s in (arg('--shots') or '').split(','):
        if s:
            v, m, *z = s.split(':')                                    # góc:nét mặt[:phóng:x:y:z]
            shot(pet, f"{arg('--out', 'wip')}_turtle_{v}_{m}" + ('_z' if z else ''), v, m, face=FACE, zoom=float(z[0]) if z else 1.0,
                 target=tuple(map(float, z[1:])) if len(z) > 1 else None)
    if has('--pose'):
        for i, (v, rot) in enumerate((('front', dict(head=(0, 0, 16), arm_L=(-24, 0, 0), tail=(0, 0, 18))), ('q', dict(head=(-12, 0, -14), arm_R=(-24, 0, 0), leg_L=(14, 0, 0))),
                                      ('ql', dict(head=(10, 12, 0), leg_R=(-14, 0, 0))))):
            for k, e in rot.items():
                pet.objs[k].rotation_euler = [math.radians(a) for a in e]
            shot(pet, f'wip_turtle_pose{i}', v)
            for k in rot:
                pet.objs[k].rotation_euler = (0, 0, 0)
    if has('--final'):
        for name, v, m in (('front', 'front', 'idle'), ('34', 'ql', 'idle'), ('34b', 'q', 'idle'), ('side', 'side', 'idle')):
            shot(pet, f'turtle_{name}', v, m, (900, 1000))
        for m in ('happy', 'sad', 'blink'):
            shot(pet, f'turtle_{m}', 'face', m, (900, 1000), face=FACE)
    if has('--shards'):
        root, objs, info = shards(pet)
        print(json.dumps(info))
        if has('--export'):
            path = os.path.join(OUT, 'shell_shards.glb')
            export_shards(objs, path)
            j, _, size = read_glb(path)
            print('shell_shards.glb', round(size / 1024, 1), 'KB', [x['name'] for x in j['nodes']], [m['name'] for m in j['materials']])
        root.matrix_parent_inverse.identity()
        root.parent = pet.objs['a_shell']
        by = {o.name: o for o in objs}
        for count in CRACKS:
            for o in objs:
                o.hide_render = not (o.name == 'bed' or o.name.startswith(f'shard_{count}_'))
            for state in ('fit', 'loose'):
                keep = {}
                for i in range(count):
                    o = by[f'shard_{count}_{i + 1}']
                    keep[o] = o.location.copy()
                    if state == 'loose':
                        d = o.location.copy()
                        o.location = (d.x * 1.55, d.y - .05, d.z * 1.55 + .01)
                        o.rotation_euler = (0, math.radians((-1) ** i * 9), 0)
                shot(pet, f'turtle_shards_{count}_{state}', 'front', 'idle' if state == 'loose' else 'happy', zoom=1.7, target=(.13, 0, .60))
                for o, q in keep.items():
                    o.location, o.rotation_euler = q, (0, 0, 0)
    print('total', round(time.time() - t0, 1))
