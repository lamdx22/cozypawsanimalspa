"""Cánh cụt con: đứng thẳng, thân quả trứng, lông tơ xám mịn, mặt trắng viền đen, bụng trắng, hai cánh buông, chân màng cam.

sh art/blender/run.sh pet3_penguin.py [--shots front:idle,face:happy] [--export] [--pose] [--final] [--bare] [--out wip]
"""
import os
import sys
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pet3_kit import *                                              # noqa: E402,F401,F403
from pet2_lib import collar_radius, flat_tube, mesh_sdf              # noqa: E402

COAT = dict(base='#A3AABB', second='#25232E', accent='#FFFCF5', iris='#7A5230')
L.VCOL.update({'beak', 'foot'})                                    # hai material này có tô sáng tối theo đỉnh
FACE = (0, -0.25, 0.86)
HC = V3(0, -0.015, 0.872)                                          # tâm đầu
RF = 0.25


def face_xy(P):
    """Trải mặt đầu ra phẳng quanh trục nhìn: X sang bên, Z lên trên, đơn vị gần bằng đơn vị thế giới."""
    q = unit(P - HC)
    return np.arctan2(q[:, 0], -q[:, 1]) * RF, np.arcsin(np.clip(q[:, 2], -1, 1)) * RF


def heart(P):
    """< 0 trong mảng mặt trắng: hai thuỳ quanh mắt nhập với má và cằm, trán lõm nhọn xuống."""
    X, Z = face_xy(P)
    X = np.abs(X)
    lobe = np.hypot((X - 0.092) / 1.0, (Z - 0.022) / 1.05) - 0.116
    cheek = (np.hypot(X / 0.168, (Z + 0.078) / 0.100) - 1) * 0.10
    return smin(lobe, cheek, 0.045)


def turn(P, o, deg):
    """Xoay quanh trục X qua điểm o; dương = mũi mỏ chúc xuống."""
    a = math.radians(deg)
    q = np.asarray(P, float) - o
    c, s = math.cos(a), math.sin(a)
    return np.stack([q[:, 0], q[:, 1] * c - q[:, 2] * s, q[:, 1] * s + q[:, 2] * c], 1) + o


class Beak:
    """Mỏ ngắn: nửa trên và nửa dưới dựng theo hàng cột, chung bản lề ở gốc mỏ."""
    LEN, WID, UP, LOW = 0.092, 0.044, 0.034, 0.020

    def __init__(self, o, tilt):
        self.o, self.d = o, unit(V3(0, -math.cos(math.radians(tilt)), -math.sin(math.radians(tilt))))
        self.u = np.cross(V3(1, 0, 0), self.d) * -1
        self.u *= np.sign(self.u[2])
        self.t = np.array([-.30, 0, .22, .44, .64, .82, .94, 1.0])

    def half(self, sign, k=1.0, n=9):
        """Lưới nửa mỏ (sign 1 trên, -1 dưới) và mép của nó."""
        t = self.t
        s = np.clip(t, 0, 1)
        w = self.WID * k * np.maximum(1 - s ** 1.9, 0.012) ** 0.62
        h = (self.UP if sign > 0 else self.LOW) * np.maximum(1 - s ** 2.1, 0.02) ** 0.60
        a = np.linspace(0, math.pi, n)
        drop = -0.010 * s ** 2.2 * (1 if sign > 0 else .6)
        V = [self.o + self.d * self.LEN * k_ * (k if sign < 0 else 1) + V3(1, 0, 0) * w[i] * math.cos(b) + self.u * (drop[i] + sign * h[i] * math.sin(b) ** .9)
             for i, k_ in enumerate(t) for b in a]
        return np.array(V), len(t), n

    def put(self, g, sign, deg=0.0, k=1.0, inside='beak'):
        V, m, n = self.half(sign, k)
        hinge = self.o - self.d * self.LEN * .25
        V = turn(V, hinge, deg) if deg else V
        G = V.reshape(m, n, 3)
        mid = G[:, [0, -1]].mean(1)
        out = (V - np.repeat(mid - self.u * sign * .02, n, 0))
        T = orient(V, tris_of(grid_faces(m, n)), out)
        q = np.repeat(np.clip(self.t, 0, 1), n)
        c = 0.86 + 0.16 * ss(0, .25, q) - 0.10 * ss(.75, 1.0, q)
        c = c * (1.0 if sign > 0 else 0.90)
        g.put(V, T, 'beak', vnormals(V, T), np.stack([c, c, c, np.ones_like(c)], 1))
        # mặt trong, phẳng
        E = np.stack([G[:, 0], G[:, -1]], 1).reshape(-1, 3)
        T = orient(E, tris_of(grid_faces(m, 2)), np.tile(-self.u * sign, (len(E), 1)))
        g.put(E, T, inside, np.tile(unit(-self.u * sign + self.d * .2), (len(E), 1)), np.ones((len(E), 4)))
        return G


def build():
    pet = SkinPet('penguin', COAT, {'beak': ('#F6A04A', 0.42, 0.35), 'foot': ('#F59A47', 0.55, 0.3), 'nose': '#3A3140', 'brow': '#5A5868', 'lid': '#F6F1EA', 'lid_second': '#F2EDE6',
                                    'lash': '#24212C', 'mouth': '#5B3328', 'mouth_in': '#A8453F', 'tongue': '#F28F93', 'eye_ball': '#1D1A22', 'eye_shine': '#A9A3B8', 'claw': '#4B4350'})
    pet.hairless = False
    L.STRAND = 215                                                 # chỉ để xem trước: sợi tơ mịn hơn lông thú
    root = 'pet_penguin'
    pet.sad = dict(lid=21, tilt=9, brow=22, ear=(0, 0, 0))
    neck = V3(0, 0.010, 0.665)

    # ---------------- đầu
    base = Sdf().add(ell(HC, (0.262, 0.244, 0.230)))
    base.add2(ell(HC + V3(0.098, -0.095, -0.060), (0.122, 0.108, 0.098)), 0.10)
    base.add(ell(HC + V3(0, -0.170, -0.045), (0.080, 0.062, 0.060)), 0.08)
    base.add(ell((0, 0.010, 0.665), (0.205, 0.190, 0.110)), 0.06)
    head = pet.eyes(base, 0.103, 0.894, r=0.092, a=0.071, w=0.0595, up=38, down=37, cant=1, yaw=0.72, pitch=0.12, rnd=2.05)
    keep, L.LID_HAIR = L.LID_HAIR, 0.12
    pet.build_eyes(iris=45, pupil=29, seg=20, liner=0.0050, gsize=10.5, corner=0.2)
    long_lid(pet, top=135, dip=0.0, hair=0.12)
    pet.happy_eyes(r=0.0044)
    L.LID_HAIR = keep
    # mày: vệt lông đen ngắn nằm trên lông mặt
    x0, z0 = 0.104, 0.894 + 0.071 + 0.016
    q = np.linspace(-1, 1, 7)
    P, N = front(head, x0 + q * .027, z0 + .007 * (1 - q * q))
    g = Geo().put(*sweep(P + N * .0125, 0.0068 * np.array([.35, .8, 1, 1.05, 1, .75, .3]), 6, 0.7, up=N), 'brow')
    pet.mesh('brow_L', g, P[3], 'head')
    pet.mesh('brow_R', g.mirrored(), P[3] * MIR, 'head')
    pet.clear.append((np.vstack([P, P * MIR]), 0.010, 0.016, 0.30))

    # ---------------- mỏ: nửa trên ở `nose`, nửa dưới và nét cười ở ba miệng
    zb = 0.808
    b0 = front(head, 0, zb)[0][0]
    bk = Beak(b0 + V3(0, 0.004, 0), 9)
    g = Geo()
    up = bk.put(g, 1)
    for s in (1, -1):
        p = bk.o + bk.d * bk.LEN * .26 + bk.u * .0245 + V3(s * .0185, 0, 0)
        g.put(*ball(p, 1, 6, 4, (.0026, .0070, .0024)), 'nose', C=np.full((6 * 3 + 2, 4), 1.0))
    pet.mesh('nose', g, b0, 'head')
    piv = b0
    rim = lambda G: np.vstack([G[1:, 0], G[1:, -1][::-1]])                                     # mép mỏ: khoé trái, ra mũi, về khoé phải
    corner = up[1, 0]

    def cheek(g, *pts):
        for s in (1, -1):
            m = V3(s, 1, 1)
            C = project(head, catmull([np.asarray(corner) * m] + [np.asarray(q) * m for q in pts], 8), 6)
            N = unit(grad(head, C))
            C = C + N * .0022
            C[0] = corner * m
            g.put(*sweep(C, np.interp(np.linspace(0, 1, 8), [0, .8, 1], [.0038, .0038, .0030]), 5, up=N), 'mouth')
            g.put(*ball(C[-1], .0040, 6, 3), 'mouth')
            pet.clear.append((C, 0.004, 0.022, 0.15))
    fix = lambda x, dz: V3(x, front(head, x, zb + dz)[0][0][1], zb + dz)
    for name, line in (('mouth_smile', ((.057, -.0085), (.072, -.0085), (.086, .0035))), ('mouth_sad', ((.056, -.010), (.068, -.024), (.076, -.044)))):
        g = Geo()
        bk.put(g, -1, 0, .90)
        E = rim(up)
        g.put(*sweep(E - bk.u * .0005, np.full(len(E), .0026), 4, up=np.tile(bk.u, (len(E), 1))), 'mouth')
        cheek(g, *(fix(*q) for q in line))
        pet.mesh(name, g, piv, 'head')
    g = Geo()
    lo = bk.put(g, -1, 34, .92, 'mouth_in')
    # lòng miệng: từ mép mỏ trên xuống mép mỏ dưới, và vách sau
    for a in (0, -1):
        A, B_ = up[1:, a], lo[1:, a]
        k = 5
        V = np.stack([A[:k], B_[:k]], 1).reshape(-1, 3)
        V[:, 0] *= np.tile(np.interp(np.arange(k), [0, k - 1], [.96, .55]), (2, 1)).T.ravel()
        T = tris_of(grid_faces(k, 2))
        nn = np.tile(V3(-1 if a == 0 else 1, -.6, 0), (len(V), 1))
        c = np.repeat(np.interp(np.arange(k), [0, k - 1], [.62, .85]), 2)
    back = np.array([up[1, 0], up[1, -1], lo[1, 0], lo[1, -1]]) + bk.d * .003
    T = orient(back, np.array([(0, 1, 2), (1, 3, 2)]), np.tile(bk.d, (4, 1)))
    g.put(back, T, 'mouth_in', np.tile(bk.d, (4, 1)), np.tile([.55, .55, .55, 1], (4, 1)))
    floor = lo[:, [0, -1]].mean(1)
    td = unit(floor[4] - floor[1])
    tu = np.cross(V3(1, 0, 0), td)
    tu = tu * np.sign(tu[2])
    g.put(*ball(floor[2] + td * .010 + tu * .004, 1, 12, 6, (.0215, .036, .0085), np.stack([V3(1, 0, 0), td, tu], 1)), 'tongue', C=np.full((12 * 5 + 2, 4), 1.0))
    cheek(g, fix(.057, -.0070), fix(.073, -.0050), fix(.087, .0080))
    pet.mesh('mouth_open', g, piv, 'head')
    ring = project(head, b0 + np.array([(x * .050, 0, z * .036) for x, z in zip(np.cos(np.linspace(0, 6.28, 14)), np.sin(np.linspace(0, 6.28, 14)))]), 6)
    pet.clear.append((ring, 0.006, 0.030, 0.10))

    def head_mask(P, N, S):
        X, Z = face_xy(P)
        n = 0.003 * noise3(P, 16)
        d = heart(P)
        white = ss(0.007, -0.007, d + n)
        cap = 0.105 - Z - 0.055 * ss(0.22, 0.60, np.abs(X))                                      # mũ đen trên đỉnh, thấp dần ra sau gáy, bo tròn vào viền mặt
        soft = 0.016 + 0.026 * ss(0.30, 0.60, np.abs(X))                                         # sau gáy lưới thưa: chuyển màu rộng cho khỏi răng cưa
        black = ss(soft, -soft, smin(cap, d - 0.034, 0.085) + 2.5 * n) * ss(-0.225, -0.190, Z)
        if len(P) != len(pet.fur['head']['V']):                                                 # mí mắt và mắt cười: luôn trắng như da mặt quanh mắt
            white, black = np.ones(len(P)), np.zeros(len(P))
        A = 0.44 - 0.20 * white
        A = A * (0.10 + 0.90 * pet.eye_mask(P, 1.02, 0.55)) + 0.05 * np.exp(-((pet.eyes_dist(P) - 1.36) / 0.16) ** 2)
        return black, white, A
    head_flow = flow(((0, -.27, .90), (0, .3, 1), .06), ((0, -.24, .99), (0, .7, .7), .08), ((.12, -.22, .96), (.5, .4, .8), .08), ((-.12, -.22, .96), (-.5, .4, .8), .08),
                     ((.18, -.16, .86), (.7, .7, -.2), .08), ((-.18, -.16, .86), (-.7, .7, -.2), .08), ((.10, -.22, .76), (.5, .2, -.8), .08), ((-.10, -.22, .76), (-.5, .2, -.8), .08),
                     ((0, -.2, .73), (0, .3, -1), .08), ((0, .1, 1.05), (0, 1, -.1), .14), ((0, .2, .85), (0, .3, -1), .16))

    def head_weight(P):
        q = unit(grad(base, P)) @ V3(0, -1, 0)
        w = 0.05 + 0.07 * ss(-0.5, -0.2, q) * ss(0.75, 0.45, q)
        w = np.maximum(w, 0.05 + 0.13 * ss(0.022, 0.008, np.abs(heart(P))) + 0.07 * ss(0.022, 0.008, np.abs(heart(P) - .036)))
        return np.where((q < -.62) | (P[:, 2] < .665), 0.0, pet.face_weight(P, w))
    pet.add_fur('head', head, (-.31, -.36, .52), (.31, .27, 1.13), 0.0120, 3300, neck, None, head_mask, head_flow, weight=head_weight, sym=True, skin_edge=lambda V, N: heart(V))

    # ---------------- thân quả trứng
    body = Sdf().add(ell((0, 0.030, 0.375), (0.325, 0.292, 0.318)))
    body.add(ell((0, -0.030, 0.330), (0.270, 0.262, 0.240)), 0.10)
    body.add(ell((0, 0.018, 0.620), (0.222, 0.206, 0.170)), 0.13)

    def belly(P):
        X = np.arctan2(P[:, 0], -(P[:, 1] - .04)) * .31
        return ((np.abs(X / 0.200) ** 2.3 + np.abs((P[:, 2] - 0.330) / 0.290) ** 2.3) ** (1 / 2.3) - 1) * .20

    def body_mask(P, N, S):
        n = 0.010 * noise3(P, 9, 3)
        w = ss(0.018, -0.018, belly(P) + n)
        back = ss(0.02, 0.22, P[:, 1])
        return 0.26 * back, w, 0.56 - 0.22 * w
    body_flow = flow(((0, -.28, .5), (0, -.2, -1), .16), ((0, -.28, .2), (0, .3, -1), .14), ((.28, -.05, .4), (.4, .2, -1), .14), ((-.28, -.05, .4), (-.4, .2, -1), .14), ((0, .3, .4), (0, .3, -1), .2))
    pet.add_fur('body', body, (-.40, -.37, -.02), (.40, .40, .86), 0.0165, 1720, (0, 0, 0), None, body_mask, body_flow, sym=True,
                weight=lambda P: 0.07 * ss(-.3, 0, seen(body, P)) * (head(P) > .012) + 0.05 * ss(.03, .01, np.abs(belly(P))))
    pet.empty('a_collar', V3(0, 0.010, 0.690), root, collar_radius(body, 0.690))

    # ---------------- cánh: mái chèo dẹt, buông xa thân, đầu cánh hất ra
    sh = V3(0.232, 0.010, 0.625)
    wp = [sh, (0.318, -0.010, 0.545), (0.392, -0.022, 0.430), (0.452, -0.026, 0.325), (0.498, -0.026, 0.262)]
    wing, wn = flat_tube(wp, [0.060, 0.074, 0.076, 0.060, 0.030], V3(0.50, -0.82, 0.30), 0.36)
    ax = unit(V3(*wp[-1]) - sh)
    ln = np.linalg.norm(V3(*wp[-1]) - sh)

    def wing_mask(P, N, S):
        t = ((P - sh) @ ax) / ln
        side = N @ wn                                                                          # 1: mặt ngoài, -1: mặt trong
        edge = ss(0.75, 0.25, np.abs(side)) * ss(.10, .3, t)
        return np.clip(0.18 + 0.40 * ss(0.55, 1.0, t) + 0.30 * edge, 0, .8), 0.55 * ss(-.2, -.7, side), 0.44 - 0.16 * ss(.7, 1.05, t)
    pet.add_fur('arm_L', wing, (.12, -.16, .17), (.60, .14, .74), 0.0110, 660, sh, None, wing_mask, along(wp), mirror='arm_R',
                weight=lambda P: 0.05 * (body(P) > -.004))

    # ---------------- chân: ống lông ngắn, bàn chân màng ba ngón
    hip, ank = V3(0.128, 0.000, 0.170), V3(0.140, -0.050, 0.088)
    stub = Sdf().add(tube([hip, ank], [0.092, 0.054], 10))
    yaw = math.radians(15)
    fwd = lambda a: V3(math.sin(yaw + a), -math.cos(yaw + a), 0)
    heel = V3(0.140, -0.030, 0.036)
    SPL = 0.50                                                     # góc xoè giữa hai ngón
    foot = Sdf().add(tube([ank + V3(0, 0, .02), heel + V3(0, -.012, .006)], [0.036, 0.036], 8))
    tips = []
    for a, ln_ in ((-SPL, .222), (0.0, .250), (SPL, .222)):
        tip = heel + fwd(a) * ln_ + V3(0, 0, -.006)
        knuck = heel + fwd(a) * ln_ * .5 + V3(0, 0, .010)
        foot.add(tube([heel + V3(0, 0, .004), knuck, tip], [0.028, 0.0235, 0.0285], 12), 0.014)
        tips.append((tip, fwd(a)))

    def web(P):
        q = P - heel
        x_, y_ = q @ np.cross(fwd(0), V3(0, 0, -1)), q @ fwd(0)
        rr, an = np.hypot(x_, y_), np.arctan2(x_, y_)
        far = 0.226 + 0.018 * np.abs(np.cos(math.pi * np.clip(an / SPL, -1, 1))) ** 1.5               # mép màng lõm giữa hai ngón
        z_ = heel[2] + 0.004 + 0.010 * ss(0.0, 0.11, rr) - 0.026 * ss(0.10, 0.24, rr)
        return smax(smax(np.abs(P[:, 2] - z_) - 0.0145, rr - far, 0.012), (np.abs(an) - SPL) * rr, 0.008)
    foot.add(web, 0.010)
    foot.clip(lambda P: 0.001 - P[:, 2], 0.012)
    V, T, N = mesh_sdf(foot, (-.02, -.36, -.03), (.36, .07, .15), 0.0085, 520, lambda P: 0.06 * ss(.004, .012, P[:, 2]) * ss(.13, .10, P[:, 2]))
    dt = np.min([np.abs((V - heel) @ np.cross(V3(0, 0, 1), d)) + 9 * (((V - heel) @ d) < 0) for _, d in tips], 0)
    c = (0.87 + 0.13 * ss(.032, .008, dt)) * (0.88 + 0.12 * ss(0.0, .025, V[:, 2])) * (0.80 + 0.20 * ss(.02, .10, np.linalg.norm((V - heel)[:, :2], axis=1)))
    g = Geo().put(V, T, 'foot', N, np.stack([c, c ** 1.15, c ** 1.2, np.ones_like(c)], 1))
    for tip, d in tips:
        R = np.stack([np.cross(V3(0, 0, 1), d), d, V3(0, 0, 1)], 1)
        g.put(*ball(tip + d * .026 + V3(0, 0, .006), 1, 7, 4, (0.0075, 0.0150, 0.0070), R), 'claw')
    pet.add_fur('leg_L', stub, (.0, -.17, -.02), (.26, .13, .30), 0.0120, 260, hip, None, lambda P, N, S: (0.12, 0.35 * ss(.02, -.05, P[:, 1]), 0.42),
                lambda P: np.tile(V3(0, -.1, -1), (len(P), 1)), extra=g, mirror='leg_R')

    # ---------------- đuôi: chóp ngắn chạm gần đất
    tp = [(0, 0.255, 0.185), (0, 0.330, 0.120), (0, 0.390, 0.070)]
    tail, _ = flat_tube(tp, [0.070, 0.052, 0.020], V3(0, .55, .8), 0.5)
    pet.add_fur('tail', tail, (-.12, .12, .0), (.12, .46, .30), 0.0125, 130, tp[0], None, lambda P, N, S: (0.45, 0.0, 0.40), along(tp))

    pet.bake()
    for q, x in (('ear_L', .22), ('ear_R', -.22)):
        pet.empty(q, V3(x, 0, .93), 'head')
    pet.empty('a_hat', project(head, V3(0, 0.0, 1.10)[None], 8)[0] - V3(0, 0, .003), 'head')
    pet.empty('a_mouth', bk.o + bk.d * (bk.LEN + .05) + V3(0, 0, -.01), 'head')
    pet.body = body
    return pet, head


POSES = (('front', dict(arm_L=(0, -62, 0), arm_R=(0, 62, 0)), 'happy'), ('front', dict(arm_L=(0, -115, 0), arm_R=(0, 115, 0), head=(0, 8, 0)), 'happy'),
         ('q', dict(arm_L=(-50, -20, 0), arm_R=(-50, 20, 0), leg_L=(-16, 0, 0)), 'idle'), ('front', dict(head=(12, 0, 16), leg_R=(-22, 0, 0)), 'sad'))

if __name__ == '__main__':
    t0 = time.time()
    L.stage()
    pet, _ = build()
    print('build', round(time.time() - t0, 1), {k: len(o.data.polygons) for k, o in pet.objs.items() if o.type == 'MESH'})
    if has('--export'):
        print(json.dumps(export(pet, groom=True), ensure_ascii=False, indent=0))
    if not has('--bare'):
        L.shells(pet)
    for s in (arg('--shots') or '').split(','):
        if s:
            v, m, *z = s.split(':')
            shot(pet, f"{arg('--out', 'wip')}_penguin_{v}_{m}" + ('_z' if z else ''), v, m, face=FACE, zoom=float(z[0]) if z else 1.0,
                 target=tuple(map(float, z[1:])) if len(z) > 1 else None)
    if has('--pose'):
        for i, (v, rot, m) in enumerate(POSES):
            for k, e in rot.items():
                pet.objs[k].rotation_euler = [math.radians(a) for a in e]
            shot(pet, f'wip_penguin_pose{i}', v, m)
            for k in rot:
                pet.objs[k].rotation_euler = (0, 0, 0)
    if has('--final'):
        for name, v, m in (('front', 'front', 'idle'), ('34', 'ql', 'idle'), ('34b', 'q', 'idle'), ('side', 'side', 'idle')):
            shot(pet, f'penguin_{name}', v, m, (900, 1000))
        for m in ('happy', 'sad', 'blink'):
            shot(pet, f'penguin_{m}', 'face', m, (900, 1000), face=FACE)
    print('total', round(time.time() - t0, 1))
