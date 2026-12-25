"""Pug con: ngồi bệt, ngực rộng, đầu vuông, mõm tẹt, mặt nạ đen, nếp nhăn thật trên lưới, tai nhỏ gập, đuôi xoắn ló bên hông.

sh art/blender/run.sh pet3_pug.py [--shots front:idle,face:happy] [--export] [--pose] [--final] [--bare] [--out wip]
"""
import os
import sys
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pet3_kit import *                                              # noqa: E402,F401,F403
from pet2_lib import claws, collar_radius, dog_nose, flat_tube, mouth_kit, toes  # noqa: E402

COAT = dict(base='#F0D3A4', second='#3A2E2D', accent='#FFF3E0', iris='#8A5228')
FACE = (0, -0.26, 0.745)


def box(c, half, r):
    """Khối hộp bo tròn."""
    c, half = V3(*c), V3(*half) - r

    def f(P):
        q = np.abs(P - c) - half
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f


def domed(f, high=0.038, wide=0.21, deep=0.235, z0=0.885, z1=0.975):
    """Đỉnh đầu vồng nhẹ, cao nhất ở giữa, hết dần ở gốc tai. Chỉ kéo phần trên z0 nên trán và nếp trán giữ nguyên chỗ."""
    def g(P):
        up = high * np.cos(np.clip(P[:, 0] / wide, -1, 1) * math.pi / 2) ** 2 * np.cos(np.clip((P[:, 1] + .01) / deep, -1, 1) * math.pi / 2) ** 2
        Q = P.copy()
        Q[:, 2] -= up * ss(z0, z1, P[:, 2])
        return f(Q)
    return Sdf().add(g)


class Fold:
    """Một nếp da: rãnh lõm ở giữa, hai mép phồng. pts là các điểm (x, z) nhìn từ trước, chiếu lên bề mặt."""

    def __init__(self, base, pts, w=0.011, deep=0.012, puff=0.010, y0=-1.0):
        P = np.array([front(base, x, z)[0][0] for x, z in pts])
        self.C = project(base, catmull(P, 41), 5)
        self.w, self.deep, self.puff = w, deep, puff
        L_ = np.linalg.norm(np.diff(self.C, axis=0), axis=1)
        self.s = np.concatenate([[0], np.cumsum(L_)]) / L_.sum()
        self.len = float(L_.sum())

    def near(self, P):
        d2 = ((P[:, None] - self.C[None]) ** 2).sum(-1)
        i = d2.argmin(1)
        return np.sqrt(d2[np.arange(len(P)), i]), np.clip(np.sin(math.pi * np.clip(self.s[i], .02, .98)), 0, 1) ** 0.55

    def __call__(self, P):
        d, e = self.near(P)
        return e * (self.puff * np.exp(-((d - 1.75 * self.w) / self.w) ** 2) - self.deep * np.exp(-(d / (0.62 * self.w)) ** 2))

    def frame(self, f):
        """Giữa nếp: vị trí, hướng dọc nếp, pháp tuyến."""
        i = int(np.argmin(np.abs(self.s - .5)))
        p = project(f, self.C[i][None], 6)[0]
        n = unit(grad(f, p[None], 0.03))[0]
        x = unit(self.C[i + 4] - self.C[i - 4])
        x = unit(x - (x @ n) * n)
        return p, x, n


def folded(base, folds):
    """Trừ độ phồng của các nếp vào trường khoảng cách; chỉ tính gần bề mặt."""
    def f(P):
        d = base(P)
        k = np.abs(d) < 0.05
        if k.any():
            d = d.copy()
            d[k] -= sum(q(P[k]) for q in folds)
        return d
    return Sdf().add(f)


def settle(part, f, least=0.45, rounds=30):
    """Bước giảm tam giác để lại vài chỗ hai mép nếp dính vào nhau, thành mẩu sáng bắc ngang rãnh. Tháo chóp dính, lật cạnh xấu, rồi nới đỉnh."""
    V, T = part['V'].copy(), [tuple(map(int, t)) for t in part['T']]

    def unpinch():
        """Đỉnh có hơn ba tam giác mà ba cái trong đó đã quây kín thành chóp: bề mặt bị kẹp ở đây, thay chóp bằng đáy của nó."""
        n = 0
        for v in range(len(V)):
            link = {}
            for a, b, c in T:
                if v in (a, b, c):
                    x, y = (b, c) if a == v else (c, a) if b == v else (a, b)
                    link.setdefault(x, []).append(y)
            if sum(map(len, link.values())) < 4:
                continue
            ring = next(((a, b, c) for a in link for b in link[a] for c in link.get(b, ()) if a in link.get(c, ())), None)
            if ring:
                a, b, c = ring
                dead = [{v, a, b}, {v, b, c}, {v, c, a}]
                T[:] = [t for t in T if set(t) not in dead] + [ring]
                n += 1
        return n

    def quality(A, N):
        A = np.asarray(A)
        fn = unit(np.cross(V[A[:, 1]] - V[A[:, 0]], V[A[:, 2]] - V[A[:, 0]]))
        return (fn[:, None] * N[A]).sum(-1).mean(1)

    def flip(N):
        n = 0
        for k in np.nonzero(quality(T, N) < least)[0]:
            own = {}
            for m, t in enumerate(T):
                for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                    own[e] = m
            best = (min(quality([T[k]], N)) + .05, None)
            for a, b, c in (T[k], T[k][1:] + T[k][:1], T[k][2:] + T[k][:2]):
                m = own.get((b, a))
                if m is None:
                    continue
                d = (set(T[m]) - {a, b}).pop()
                if d == c or (c, d) in own or (d, c) in own:
                    continue
                pair = [(a, d, c), (d, b, c)]
                q = min(quality(pair, N))
                if q > best[0]:
                    best = (q, (m, pair))
            if best[1]:
                m, pair = best[1]
                T[k], T[m] = pair
                n += 1
        return n
    N = unit(grad(f, V, 0.004))
    n0, cut, turned = int((quality(T, N) < least).sum()), unpinch(), 0
    for r in range(rounds):
        turned += flip(N)
        cut += unpinch() if r == 0 else 0
        q = quality(T, N)
        if not (q < least).any():
            break
        hot = np.unique(np.asarray(T)[q < least])
        V[hot] = project(f, V[hot] + 0.5 * (L.neighbour_mean(V, np.asarray(T))[hot] - V[hot]), 3)
        N = unit(grad(f, V, 0.004))
    print('settle', n0, 'tam giác xấu ->', int((quality(T, N) < least).sum()), '| tháo', cut, 'chóp, lật', turned, 'cạnh')
    T = np.asarray(T)
    part.update(V=V, T=T, N=N, G=unit(part['G'] - (part['G'] * N).sum(1)[:, None] * N))


class PugPet(L.Pet):
    """Miệng cười ngậm có thêm chút lưỡi thè ra: trên mặt nạ đen, nét môi không đủ để đọc được là đang vui."""
    def mesh(self, name, geo, pivot, parent, groom=None):
        if name == 'mouth_smile':
            c = self.blep
            tp = [c + V3(0, .030, .008), c + V3(0, .006, .004), c + V3(0, -.010, -.010), c + V3(0, -.011, -.028)]
            C, w, k = catmull(tp, 9), np.interp(np.linspace(0, 1, 9), [0, .55, .85, 1], [.024, .026, .021, .009]), 9          # dải cong có gờ lõm ở giữa
            u = np.linspace(-1, 1, k)
            d = unit(np.gradient(C, axis=0))
            n = unit(np.cross(d, V3(1, 0, 0)))
            n *= -np.sign(n[len(C) // 2, 1])
            top = np.stack([C + V3(1, 0, 0) * (w * x)[:, None] + n * (.0085 * math.sqrt(max(1 - x * x, 0)) - .0030 * math.exp(-(x / .22) ** 2)) for x in u], 1).reshape(-1, 3)
            low = np.stack([C + V3(1, 0, 0) * (w * x)[:, None] - n * .004 * math.sqrt(max(1 - x * x, 0)) for x in u], 1).reshape(-1, 3)
            for V, m in ((top, 1), (low, -1)):
                T = orient(V, tris_of(grid_faces(len(C), k)), np.repeat(n * m, k, 0))
                q = np.repeat(np.linspace(.72, 1, len(C)), k) * (1 - .16 * np.exp(-(np.tile(u, len(C)) / .16) ** 2))
                geo.put(V, T, 'tongue', vnormals(V, T), np.stack([q, q, q, np.ones_like(q)], 1))
        return super().mesh(name, geo, pivot, parent, groom)


def build():
    L.STRAND = 230                                                 # chỉ để xem trước: lông nhung mịn hơn lông thú thường
    pet = PugPet('pug', COAT, {'nose': '#1E1719', 'jaw': '#4A3A37', 'brow': '#4A3A36', 'lid': '#B0936C', 'lid_second': '#B0936C', 'lash': '#1E1616', 'mouth': '#130D0E',
                              'mouth_in': '#8A3A42', 'tongue': '#F28C98', 'eye_ball': '#F4EADF', 'eye_shine': '#D8BFA6', 'claw': '#3A2D2B'})
    root = 'pet_pug'
    pet.sad = dict(lid=19, tilt=9, brow=16, ear=(10, 6, 0))
    neck = V3(0, 0.020, 0.560)

    # ---------------- đầu: hộp vuông bo tròn, trán phẳng, mõm tẹt rộng, má xệ
    base = Sdf().add(box((0, -0.010, 0.755), (0.262, 0.215, 0.205), 0.150))
    base.add2(ell((0.150, -0.110, 0.655), (0.112, 0.112, 0.098)), 0.09)
    base.add(ell((0, -0.215, 0.660), (0.128, 0.092, 0.080)), 0.045)
    base.add2(ell((0.054, -0.248, 0.632), (0.064, 0.068, 0.060)), 0.035)
    base.add(ell((0, 0.010, 0.560), (0.205, 0.180, 0.110)), 0.08)
    base = domed(base)
    folds = [Fold(base, [(-.122, .872), (-.066, .886), (0, .856), (.066, .886), (.122, .872)], .0130, .016, .013)]
    side = [(.050, .742), (.083, .700), (.120, .672), (.156, .628), (.166, .575)]
    folds += [Fold(base, side, .0130, .017, .015), Fold(base, [(-x, z) for x, z in side][::-1], .0130, .017, .015)]
    folds += [Fold(base, [(-.046, .756), (0, .780), (.046, .756)], .0120, .013, .016),                     # cuộn da trên mũi
              Fold(base, [(-.084, .926), (0, .908), (.084, .926)], .0115, .012, .010)]
    skin = folded(base, folds)
    head = pet.eyes(skin, 0.134, 0.776, r=0.100, a=0.076, w=0.0650, up=37, down=36, cant=-4, yaw=0.70, pitch=0.10, skew=4, sink=-0.005, bowl=0.17)
    keep, L.LID_HAIR = L.LID_HAIR, 0.10
    pet.build_eyes(iris=41, pupil=25, seg=20, liner=0.0038, gsize=9.5, corner=0.0)
    long_lid(pet, top=135, dip=0.05, hair=0.08, edge=(0.03, 0.14))
    pet.happy_eyes(r=0.0046)
    L.LID_HAIR = keep
    # mày: đầu trong nhướn lên cho vẻ lo lắng
    q = np.linspace(-1, 1, 7)
    P, N = front(skin, 0.118 + q * .028, 0.868 - .006 * q - .004 * q * q)
    g = Geo().put(*sweep(P + N * .0075, 0.0072 * np.array([.4, .85, 1.05, 1, .9, .65, .25]), 6, 0.7, up=N), 'brow')
    pet.mesh('brow_L', g, P[3], 'head')
    pet.mesh('brow_R', g.mirrored(), P[3] * MIR, 'head')

    nose_c = front(head, 0, 0.716)[0][0] + V3(0, -0.004, 0)
    f = Sdf().add(ell(nose_c, (0.043, 0.024, 0.027)))
    f.add2(ell(nose_c + V3(0.024, 0.002, -0.004), (0.021, 0.022, 0.018)), 0.018)
    holes = [tube([nose_c + V3(s * 0.0150, -0.032, -0.003), nose_c + V3(s * 0.0220, -0.022, -0.006), nose_c + V3(s * 0.035, -0.012, -0.010)], [0.0066, 0.0062, 0.0048], 8) for s in (1, -1)]
    dog_nose(pet, f, holes, nose_c, 280, h=0.0040, box=0.060)
    pet.blep = V3(0, front(head, 0, .612)[0][0][1] - .006, 0.604)
    mouth_kit(pet, head, chin=((0, -0.232, 0.586), (0.058, 0.066, 0.028)), hinge=(0, -0.110, 0.630), corner=(0.126, -0.225, 0.648),
              side=(0.066, -0.302, 0.600), mid=(0, -0.312, 0.628), nose_bottom=(0, -0.316, 0.690), lip=0.0044, jaw_tris=160, tongue=1.5, teeth=0.007, sad=0.056, dip=0.004)

    ec = pet.eye['c'] + pet.eye['n'] * pet.eye['r']

    def head_mask(P, N, S):
        x, y, z = P.T
        ax = np.abs(x)
        n = noise3(P, 11)
        Q = np.stack([ax, y, z], 1)
        muz = ss(1.10, 0.86, np.linalg.norm((Q - V3(0, -0.250, 0.650)) / V3(0.150, 0.150, 0.105), axis=1) + 0.04 * n)
        ring = ss(0.118, 0.084, np.linalg.norm((Q - ec) * V3(1, .8, 1) + V3(0.012, 0, 0.018), axis=1) + 0.006 * n)      # quầng quanh mắt, lệch vào trong và xuống dưới
        mark = 0.45 * ss(0.030, 0.010, ax + 0.006 * n) * ss(.800, .83, z) * ss(.95, .90, z) * ss(0, -.1, y)
        R = np.maximum.reduce([muz, 0.58 * ring, mark, 0.62 * S])
        cheek = 0.45 * ss(.09, .03, np.linalg.norm(Q - V3(.215, -.175, .66), axis=1)) * (1 - R)
        A = 0.15 * (0.15 + 0.85 * pet.eye_mask(P, 1.02, 0.4)) * (1 - 0.7 * muz) * (1 - 0.5 * S)
        A = np.maximum(A, 0.056)                                                                  # shader của game bỏ lông khi A < 0,04: thấp hơn là mặt trọc loang lổ
        if len(P) == len(pet.fur['head']['V']):
            pet.fur['head']['ao'] = pet.fur['head']['ao'] * (1 - 0.42 * S)                       # đáy nếp sẫm
        return np.clip(R, 0, 1), cheek, A
    head_flow = flow(((0, -.32, .74), (0, .3, 1), .06), ((0, -.24, .82), (0, .5, .9), .09), ((0, -.18, .93), (0, .9, .5), .10), ((.13, -.24, .69), (.7, .6, -.3), .08), ((-.13, -.24, .69), (-.7, .6, -.3), .08),
                     ((.07, -.30, .63), (.7, .5, -.5), .07), ((-.07, -.30, .63), (-.7, .5, -.5), .07), ((.2, -.1, .8), (.4, .9, 0), .12), ((-.2, -.1, .8), (-.4, .9, 0), .12), ((0, .15, .8), (0, .3, -1), .2))

    def head_weight(P):
        d = np.min([q.near(P)[0] for q in folds], 0)
        out = unit(grad(base, P)) @ V3(0, -1, 0)
        w = 0.05 + 0.05 * ss(-.5, -.1, out) * ss(.8, .5, out) + 0.17 * ss(.042, .022, d) + 0.07 * ss(.93, .97, P[:, 2]) * ss(.12, .05, P[:, 1])
        return np.where((out < -.55) | (P[:, 2] < .53), 0.0, pet.face_weight(P, w))
    stripes = [(project(head, q.C[2:-2], 6), .0085, s) for q, s in zip(folds, (1, 1, 1, .9, .85))]
    pet.add_fur('head', head, (-.34, -.38, .43), (.34, .27, 1.05), 0.0095, 3500, neck, None, head_mask, head_flow, weight=head_weight, stripes=stripes)
    settle(pet.fur['head'], head)

    # ---------------- tai: tam giác nhỏ gập xuống ở hai góc đầu
    ep = [(0.140, 0.005, 0.925), (0.196, -0.045, 0.957), (0.246, -0.112, 0.918), (0.272, -0.158, 0.820)]
    ear, _ = flat_tube(ep, [0.058, 0.078, 0.052, 0.022], (0.42, -0.80, 0.42), 0.24, 24)
    pet.add_fur('ear_L', Sdf().add(ear), (.04, -.24, .75), (.38, .10, 1.06), 0.0075, 250, (0.155, -0.005, 0.930), 'head', lambda P, N, S: (0.96, 0.0, 0.12), along(ep), mirror='ear_R')

    # ---------------- thân: vai rộng nhất, ngực vuông, mông ngồi bệt
    body = Sdf().add(box((0, 0.000, 0.380), (0.288, 0.190, 0.190), 0.150))
    body.add2(ell((0.190, -0.020, 0.445), (0.132, 0.138, 0.125)), 0.08)
    body.add(ell((0, 0.110, 0.205), (0.275, 0.235, 0.205)), 0.10)
    body.add(ell((0, -0.130, 0.400), (0.170, 0.095, 0.150)), 0.08)
    body.add(tube([(0, 0.02, 0.45), (0, 0.0, 0.60)], [0.215, 0.195], 6), 0.06)
    body.clip(lambda P: -P[:, 2], 0.05)

    def body_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 9, 1)
        cream = 0.85 * ss(1.1, 0.7, np.hypot(x / .19, (z - .33) / .26) + .05 * n) * ss(0.0, -.10, y)
        back = 0.40 * ss(0.05, 0.22, y + 0.03 * n) * ss(.16, .05, np.abs(x))
        return back, cream, 0.15
    body_flow = flow(((0, -.20, .50), (0, -.1, -1), .14), ((0, -.2, .28), (0, .2, -1), .14), ((.25, -.02, .42), (.3, .3, -1), .14), ((-.25, -.02, .42), (-.3, .3, -1), .14), ((0, .25, .35), (0, .4, -1), .2))
    pet.add_fur('body', body, (-.36, -.30, -.03), (.36, .40, .78), 0.0165, 1050, (0, 0, 0), None, body_mask, body_flow, sym=True,
                weight=lambda P: 0.06 * ss(-.3, 0, seen(body, P)) * (head(P) > .004))
    pet.empty('a_collar', V3(0, -0.005, 0.530), root, collar_radius(body, 0.530, 0.016))

    # ---------------- chân trước: ngắn, mập, hơi vòng kiềng
    path = [(0.190, -0.060, 0.400), (0.210, -0.110, 0.270), (0.180, -0.170, 0.140), (0.162, -0.195, 0.065)]
    arm = Sdf().add(tube(path, [0.098, 0.083, 0.066, 0.060], 20))
    paw = V3(0.162, -0.236, 0.050)
    arm.add(ell(paw, (0.074, 0.078, 0.049)), 0.035)
    toes(arm, paw, (-0.047, -0.016, 0.016, 0.047), -0.060, -0.008, (0.0225, 0.030, 0.031), 0.008)
    arm.clip(lambda P: -P[:, 2], 0.02)
    ac = claws(arm, paw, (-0.047, -0.016, 0.016, 0.047), -0.060, -0.014, 0.0080)
    pet.add_fur('arm_L', arm, (.04, -.36, -.02), (.35, .10, .54), 0.0120, 540, (0.195, -0.060, 0.390), None,
                lambda P, N, S: (0.55 * ss(.075, .035, P[:, 2] + .01 * noise3(P, 12, 5)), 0.35 * ss(.16, .08, P[:, 0]) * ss(.07, .12, P[:, 2]), 0.13),
                along(path + [(0.162, -0.25, 0.045), (0.162, -0.34, 0.02)]), mirror='arm_R', extra=ac, weight=lambda P: 0.05 * (body(P) > -.004) + 0.12 * ss(0.12, 0.06, P[:, 2]))

    # ---------------- chân sau: đùi tròn xoè ra, bàn chân đặt bệt
    leg = Sdf().add(ell((0.262, 0.065, 0.160), (0.108, 0.165, 0.135), (-12, 0, 14)))
    foot = V3(0.322, -0.120, 0.046)
    leg.add(tube([(0.304, 0.08, 0.055), (0.322, -0.09, 0.048)], [0.052, 0.052], 8), 0.05)
    leg.add(ell(foot, (0.064, 0.080, 0.045), (0, 0, 12)), 0.03)
    toes(leg, foot + V3(0.012, 0, 0), (-0.040, -0.0135, 0.0135, 0.040), -0.060, -0.007, (0.0195, 0.028, 0.027), 0.008)
    leg.clip(lambda P: -P[:, 2], 0.02)
    lc = claws(leg, foot + V3(0.012, 0, 0), (-0.040, -0.0135, 0.0135, 0.040), -0.060, -0.012)
    pet.add_fur('leg_L', leg, (.10, -.26, -.02), (.45, .28, .36), 0.0130, 460, (0.200, 0.090, 0.190), None,
                lambda P, N, S: (0.55 * ss(.070, .030, P[:, 2] + .01 * noise3(P, 12, 8)) * ss(0, -.08, P[:, 1]), 0.0, 0.13),
                flow(((.25, .05, .28), (.2, -.4, -1), .13), ((.33, 0, .15), (.2, -.7, -.7), .12), ((.30, -.15, .07), (0, -1, -.3), .10)), mirror='leg_R', extra=lc,
                weight=lambda P: 0.05 + 0.10 * ss(-0.03, -0.10, P[:, 1]))

    # ---------------- đuôi: xoắn tròn, mặt xoắn quay về camera
    tc = V3(0.396, 0.150, 0.400)
    a = np.radians(np.linspace(-130, 400, 23))
    r = np.linspace(0.096, 0.024, 23)
    spin = np.stack([tc[0] - np.cos(a) * r * -1, tc[1] - np.linspace(0, .055, 23), tc[2] + np.sin(a) * r], 1)
    tp = np.vstack([[(0.120, 0.285, 0.300), (0.225, 0.255, 0.300)], spin])
    rad = np.concatenate([[0.050, 0.043], np.linspace(0.036, 0.019, 23)])
    tail = tube(tp, rad, 90)
    pet.add_fur('tail', tail, (.02, .02, .18), (.57, .38, .57), 0.0090, 500, (0.130, 0.280, 0.300), None, lambda P, N, S: (0.10, 0.25, 0.14), along(tp, 60))

    pet.bake()
    hat = project(head, V3(0, 0.0, 1.0)[None], 8)[0]
    pet.empty('a_hat', hat - V3(0, 0, .003), 'head')
    print('a_hat', hat.round(4), 'cách mặt', float(head(hat[None])[0]))
    pet.empty('a_mouth', V3(0, -0.40, 0.58), 'head')
    pet.folds = []
    for i, q in enumerate(folds[:3]):
        p, x, n = q.frame(head)
        e = pet.empty(f'a_fold_{i + 1}', p, 'head')
        e.rotation_mode = 'QUATERNION'
        e.rotation_quaternion = Matrix(np.stack([x, -n, np.cross(n, x)], 1).tolist()).to_quaternion()     # -Y của Blender = +Z của glTF
        pet.folds.append(dict(p=p, x=x, n=n, len=q.len, C=q.C))
    return pet, head


FOLDS = ('a_fold_1', 'a_fold_2', 'a_fold_3')

if __name__ == '__main__':
    t0 = time.time()
    L.stage()
    pet, _ = build()
    print('build', round(time.time() - t0, 1), {k: len(o.data.polygons) for k, o in pet.objs.items() if o.type == 'MESH'})
    for i, q in enumerate(pet.folds):
        print(f'a_fold_{i + 1}', 'dài %.3f' % q['len'], 'tại', q['p'].round(3), 'dọc', q['x'].round(2), 'ra ngoài', q['n'].round(2))
    if has('--export'):
        print(json.dumps(export(pet, no_ears=False, extra=FOLDS, groom=True, strip=True), ensure_ascii=False, indent=0))
    if not has('--bare'):
        L.shells(pet)
    for s in (arg('--shots') or '').split(','):
        if s:
            v, m, *z = s.split(':')
            shot(pet, f"{arg('--out', 'wip')}_pug_{v}_{m}" + ('_z' if z else ''), v, m, face=FACE, zoom=float(z[0]) if z else 1.0,
                 target=tuple(map(float, z[1:])) if len(z) > 1 else None)
    if has('--pose'):
        for i, (v, rot, m) in enumerate((('front', dict(head=(0, 12, 14), arm_L=(-55, 0, 0), tail=(0, 14, 0)), 'happy'), ('q', dict(head=(-12, 0, -16), leg_L=(-18, 0, 0), ear_L=(0, 18, 0)), 'idle'),
                                         ('front', dict(head=(14, 0, -10), arm_R=(-30, 0, 0), tail=(0, -14, 0)), 'sad'))):
            for k, e in rot.items():
                pet.objs[k].rotation_euler = [math.radians(a) for a in e]
            shot(pet, f'wip_pug_pose{i}', v, m)
            for k in rot:
                pet.objs[k].rotation_euler = (0, 0, 0)
    if has('--final'):
        for name, v, m in (('front', 'front', 'idle'), ('34', 'ql', 'idle'), ('34b', 'q', 'idle'), ('side', 'side', 'idle')):
            shot(pet, f'pug_{name}', v, m, (900, 1000))
        for m in ('happy', 'sad', 'blink'):
            shot(pet, f'pug_{m}', 'face', m, (900, 1000), face=FACE)
    if has('--folds'):                                             # ảnh kiểm: đường hồng = nếp, chấm và que = a_fold_* với +Z hướng ra
        m = L.mat_simple('fold_mark', '#FF3D7F', .5)
        for i, q in enumerate(pet.folds):
            g = Geo().put(*sweep(q['C'] + q['n'] * .016, np.full(len(q['C']), .0035), 6), 'mark')
            V, T, N, *_ = g.arrays()
            me = bpy.data.meshes.new('mark')
            me.from_pydata((V - pet.pivot['head']).tolist(), [], T.tolist())
            me.materials.append(m)
            o = bpy.data.objects.new('mark', me)
            pet.col.objects.link(o)
            o.parent = pet.objs['head']
            for a, b, r in ((V3(0, 0, 0), V3(0, -.075, 0), .004), (V3(-.03, -.03, 0), V3(.03, -.03, 0), .003)):      # que dài: +Z của glTF; que ngang: trục X
                V, T = sweep(np.linspace(a, b, 3), np.full(3, r), 6)[:2]
                me = bpy.data.meshes.new('mark')
                me.from_pydata(V.tolist(), [], T.tolist())
                me.materials.append(L.mat_simple('fold_axis', '#2B7BFF', .5))
                o = bpy.data.objects.new('mark', me)
                pet.col.objects.link(o)
                o.parent = pet.objs[f'a_fold_{i + 1}']
        shot(pet, 'pug_folds', 'face', 'idle', (900, 1000), face=FACE)
    print('total', round(time.time() - t0, 1))
