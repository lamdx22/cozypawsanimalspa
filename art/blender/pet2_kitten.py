"""Tabby kitten of eight to ten weeks: big head sunk in the chest fur, round trunk, short legs held together, tail round the paws."""
from pet2_lib import *

COAT = dict(base='#B9A084', second='#F6ECDD', accent='#4A392E', iris='#A8A64E')


def build():
    pet = Pet('kitten', COAT, {'nose': '#C4796F', 'jaw': '#F3E7D6', 'brow': '#5E4A38', 'lid': '#B39A7E', 'lid_second': '#EADCC8', 'eye_shine': '#C9CC9A',
                               'lash': '#2B1F1B', 'mouth': '#4A302B', 'claw': '#E9DCCB', 'eye_ball': '#2B2A1C'})
    pet.head_dz, pet.head_k, pet.size = -0.226, 1.34, 1.19
    pet.sad = dict(lid=17, tilt=15, brow=32, ear=(8, 34, 22))
    neck = V3(0, 0.02, 0.62)

    # ---------------- head: round skull, wide cheekbones, very short muzzle, small chin
    base = Sdf().add(ell((0, 0.005, 0.785), (0.178, 0.170, 0.146)))
    base.add(ell((0, -0.070, 0.830), (0.125, 0.092, 0.082)), 0.09)
    base.add2(ell((0.098, -0.060, 0.735), (0.080, 0.088, 0.068)), 0.08)
    base.add(tube([(0, -0.09, 0.805), (0, -0.155, 0.770), (0, -0.192, 0.747)], [0.058, 0.038, 0.022]), 0.045)
    base.add2(ell((0.029, -0.170, 0.713), (0.038, 0.040, 0.028)), 0.028)
    base.add(ell((0, -0.140, 0.700), (0.052, 0.056, 0.030)), 0.03)
    base.add(ell((0, 0.02, 0.680), (0.105, 0.105, 0.070)), 0.07)
    head = pet.eyes(base, 0.086, 0.775, r=0.070, a=0.0535, w=0.0428, up=36, down=32, cant=5, yaw=0.80, pitch=0.12, tear=4, rnd=2.5, skew=8, k=0.02)
    pet.build_eyes(iris=43, pupil=30, slit=0.70, seg=24, liner=0.0030, gsize=8.0, corner=0.2, lid_mat='lid_second')
    pet.happy_eyes(r=0.0030)
    pet.brows(head, dz=0.020, wide=0.64, thick=0.0068, arch=0.0100, slope=-0.20, drop=0.004)

    nose_c = V3(0, -0.208, 0.741)
    f = Sdf().add2(ell(nose_c + V3(0.0085, 0, 0.003), (0.0125, 0.011, 0.0085)), 0.008)
    f.add(ell(nose_c + V3(0, 0.001, -0.006), (0.0075, 0.010, 0.0105)), 0.007)
    f.add(ell(nose_c + V3(0, 0.004, 0.003), (0.014, 0.012, 0.009)), 0.006)
    holes = [tube([nose_c + V3(sx * 0.0075, -0.014, -0.003), nose_c + V3(sx * 0.0165, -0.006, -0.0055)], [0.0026, 0.0018], 6) for sx in (1, -1)]
    dog_nose(pet, f, holes, nose_c, 260, dark=0.35, h=0.0028, box=0.032)

    mouth_kit(pet, head, chin=((0, -0.166, 0.689), (0.027, 0.034, 0.018)), hinge=(0, -0.100, 0.712), corner=(0.054, -0.146, 0.703),
              side=(0.031, -0.188, 0.691), mid=(0, -0.206, 0.703), nose_bottom=(0, -0.213, 0.728), lip=0.0030, jaw_tris=220, tongue='tabby', teeth=0.0045,
              sad=0.034, dip=0.007, drop=26)

    pad = lambda x, z: tuple(front(head, x, z)[0][0])
    whiskers(pet, [(pad(0.046, 0.722), (1, -0.32, 0.16), 0.205, 0.020), (pad(0.052, 0.714), (1, -0.22, 0.02), 0.215, 0.022),
                   (pad(0.050, 0.705), (1, -0.20, -0.12), 0.195, 0.026), (pad(0.040, 0.700), (1, -0.30, -0.26), 0.150, 0.026)])

    # markings: the M on the forehead, thin lines over the crown, two lines across the cheek
    F = lambda *q: np.stack([front(head, x, z)[0][0] for x, z in q])

    def fc(pts, tail=None, n=14):
        return on(head, np.vstack([F(*pts), np.array(tail)]) if tail else F(*pts), n)
    marks = [(fc([(0.040, 0.842), (0.046, 0.870), (0.052, 0.898)], [(0.062, 0.03, 0.935), (0.075, 0.12, 0.900)]), 0.0105, broken([0.55])),
             (fc([(0.012, 0.858), (0.016, 0.888), (0.020, 0.912)], [(0.026, 0.04, 0.945), (0.030, 0.13, 0.905)]), 0.0085, broken([0.40])),
             (fc([(0.088, 0.846), (0.096, 0.864), (0.106, 0.884)], None, 8), 0.0100, broken([])),
             (fc([(0.040, 0.846), (0.062, 0.855), (0.088, 0.848)], None, 7), 0.0070, 0.75),
             (on(head, [(0.136, -0.105, 0.778), (0.158, -0.060, 0.765), (0.176, 0.000, 0.752), (0.170, 0.060, 0.745)], 12), 0.0110, broken([])),
             (on(head, [(0.126, -0.120, 0.735), (0.156, -0.070, 0.715), (0.168, -0.010, 0.705)], 9), 0.0095, broken([])),
             (on(head, [(0.150, 0.070, 0.850), (0.130, 0.130, 0.810), (0.110, 0.160, 0.760)], 8), 0.0110, broken([]))]
    marks = [(C * m, w, s) for C, w, s in marks for m in (V3(1, 1, 1), V3(-1, 1, 1))]

    def head_mask(P, N, S):
        x, y, z = P.T
        ax = np.abs(x)
        n = noise3(P, 14)
        muz = ss(0.092, 0.050, np.linalg.norm((P - V3(0, -0.175, 0.708)) / V3(1.10, 1.2, 0.85), axis=1) + 0.006 * n)
        d = pet.eyes_dist(P)
        spec = ss(1.65, 1.15, d + 0.08 * n) * (0.95 - 0.35 * ss(0.79, 0.82, z))
        thr = ss(0.700, 0.665, z + 0.008 * n) * ss(0.05, -0.05, y)
        cheek = 0.35 * ss(0.75, 0.70, z) * ss(0.03, -0.06, y)
        cream = np.clip(np.maximum(np.maximum(muz, spec), np.maximum(thr, cheek)), 0, 1)
        dark = 0.20 * ss(0.86, 0.93, z) + 0.12 * ss(0.02, 0.14, y)
        G = np.clip(np.maximum(S * (0.92 + 0.10 * n), dark), 0, 0.95) * (1 - 0.9 * muz)
        A = 0.32 + 0.34 * ss(0.10, 0.15, ax) * ss(0.80, 0.74, z) + 0.12 * ss(0.0, 0.12, y)
        A = A * (1 - 0.66 * muz) * (0.28 + 0.72 * pet.eye_mask(P, 1.0, 0.45))
        return cream, G, A

    head_flow = flow(((0, -.20, .755), (0, .25, 1), .05), ((0, -.16, .82), (0, .5, .85), .07), ((.035, -.20, .712), (.8, .8, -.1), .05),
                     ((-.035, -.20, .712), (-.8, .8, -.1), .05), ((0, -.05, .92), (0, 1, .35), .10), ((0, .15, .84), (0, .3, -1), .12),
                     ((.13, -.11, .76), (.7, .75, -.15), .06), ((-.13, -.11, .76), (-.7, .75, -.15), .06), ((.14, -.04, .71), (.55, .55, -.65), .07),
                     ((-.14, -.04, .71), (-.55, .55, -.65), .07), ((.09, -.13, .84), (.45, .4, .8), .05), ((-.09, -.13, .84), (-.45, .4, .8), .05),
                     ((0, -.13, .67), (0, .75, -.6), .06))
    pet.add_fur('head', head, (-.23, -.26, .59), (.23, .23, .97), 0.0092, 3000, neck, None, head_mask, head_flow, 
                weight=pet.face_weight, sym=False, stripes=marks)

    # ---------------- ears: big, pointed, hollow, with hair at the inner edge
    ep = [(0.098, 0.022, 0.862), (0.127, 0.014, 0.925), (0.154, 0.006, 0.980), (0.172, 0.000, 1.026)]
    en = unit(V3(0.42, -1, 0.10))
    earS, inner = cup_ear(ep, [0.090, 0.074, 0.046, 0.017], en, 0.40, inner=0.66, depth=0.66, shift=0.004, k=0.016)
    core, _ = flat_tube([V3(*q) + V3(0.004, 0, -0.006) for q in ep], [0.042, 0.038, 0.020, 0.002], en, 2.0)
    bare = lambda P, N: ss(0.008, -0.008, core(P)) * ss(-0.1, 0.3, N @ en)                    # pink skin only deep in the middle
    tufts = Geo()
    for q, dx, L, w in ((0.02, 0.020, 0.060, 1.0), (0.06, 0.042, 0.074, 1.1), (0.14, 0.054, 0.080, 1.1), (0.24, 0.052, 0.074, 1.0)):
        c = catmull(ep, 21)[int(q * 20)]
        a = project(earS, (c + V3(-dx, 0, 0) + en * 0.03)[None], 5)[0]                      # inner edge, combed outwards and up
        C = np.stack([a - en * 0.004, a + V3(0.40 * L, 0, 0.36 * L) + en * 0.010, a + V3(0.80 * L, 0, 0.62 * L) + en * 0.004])
        tufts.put(*sweep(catmull(C, 4), w * np.array([0.0050, 0.0058, 0.0038, 0.0005]), 4, 0.5, up=np.tile(en, (4, 1))), 'jaw')

    def ear_mask(P, N, S):
        q = inner(P, N)
        edge = ss(0.94, 1.02, P[:, 2])
        back = ss(0.0, 0.5, N @ -en)
        return 0.85 * q, (0.26 * back + 0.30 * edge) * (1 - q), 0.34 - 0.10 * edge + 0.16 * q
    ear_flow = lambda P: along(ep)(P) + np.clip(inner(P, np.tile(en, (len(P), 1))), 0, 1)[:, None] * V3(0.7, 0, 0.2)
    pet.add_fur('ear_L', earS, (-.01, -.13, .75), (.28, .15, 1.08), 0.0090, 520, (0.100, 0.020, 0.872), 'head', ear_mask, ear_flow, mirror='ear_R',
                extra=tufts, skin=lambda P, N: bare(P, N) > 0.5, skin_edge=lambda P, N: bare(P, N) - 0.5,
                weight=lambda P: 0.05 + 0.12 * ss(0.96, 1.02, P[:, 2]))

    # ---------------- body: light, narrow shoulders, small round rump
    body = Sdf().add(ell((0, 0.018, 0.268), (0.150, 0.142, 0.165), (12, 0, 0)))
    body.add(ell((0, 0.115, 0.152), (0.186, 0.172, 0.152)), 0.12)
    body.add(ell((0, -0.055, 0.315), (0.122, 0.086, 0.108), (8, 0, 0)), 0.07)
    body.add(tube([(0, 0.035, 0.36), (0, 0.018, 0.47), (0, 0.012, 0.60)], [0.150, 0.150, 0.130]), 0.08)
    body.add(ell((0, 0.02, 0.160), (0.140, 0.140, 0.130)), 0.08)
    body.clip(lambda P: -P[:, 2], 0.05)
    bs = []
    for c, u, a0, a1, w, gaps in (((0, .030, .415), (0, 1, .15), 18, 100, .0130, []), ((0, .040, .345), (0, 1, .25), 14, 98, .0140, [.55]),
                                  ((0, .060, .275), (0, 1, .35), 16, 96, .0140, []), ((0, .080, .205), (0, 1, .45), 12, 92, .0145, [.42]),
                                  ((0, .105, .135), (0, 1, .50), 14, 84, .0140, [])):
        for sx in (1, -1):
            C = ring(body, c, u, (sx, 0, -0.35), a0, a1, 14)
            C[:, 2] += 0.010 * np.sin(np.linspace(0, 5, 14) + c[2] * 40 + sx)
            bs.append((project(body, C, 3), w, broken([g + 0.05 * sx for g in gaps])))
    spine = [ring(body, (0, y, z), (0, 1, .4), (1, 0, 0), 0, 0, 1)[0] for y, z in ((.02, .46), (.03, .38), (.05, .30), (.08, .22), (.11, .15))]
    bs.append((on(body, spine, 14), 0.0160, lambda t: 0.85 + 0 * t))

    def body_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 12, 1)
        bib = ss(0.02, -0.065, y + 0.42 * np.abs(x) + 0.02 * n)
        back = ss(0.02, 0.16, y - 0.3 * np.abs(x) + 0.02 * n)
        G = np.maximum(S * (0.97 + 0.06 * n), 0.22 * back)
        ruff = ss(0.05, -0.08, y) * ss(0.20, 0.31, z)
        return 0.95 * bib, np.clip(G * (1 - 0.75 * bib), 0, 0.95), 0.50 + 0.46 * ruff + 0.04 * n
    body_flow = flow(((0, -.10, .44), (0, -.55, -1), .09), ((0, -.14, .32), (0, -.10, -1), .10), ((0, -.10, .18), (0, .25, -1), .10),
                     ((.13, 0, .32), (.3, .35, -1), .10), ((-.13, 0, .32), (-.3, .35, -1), .10), ((0, .16, .38), (0, .45, -1), .11),
                     ((0, .27, .22), (0, .4, -1), .12), ((.17, .12, .18), (.4, .4, -1), .12), ((-.17, .12, .18), (-.4, .4, -1), .12))
    pet.add_fur('body', body, (-.25, -.22, -.03), (.25, .36, .66), 0.0130, 1720, (0, 0, 0), None, body_mask, body_flow, stripes=bs)
    pet.empty('a_collar', V3(0, -0.004, 0.375), 'pet_kitten', collar_radius(body, 0.375, 0.022))

    # ---------------- front leg: short and chubby, round paw next to its twin
    path = [(0.066, 0.006, 0.318), (0.112, -0.030, 0.252), (0.106, -0.036, 0.180), (0.082, -0.082, 0.112), (0.070, -0.100, 0.060)]
    arm = Sdf().add(tube(path, [0.050, 0.070, 0.057, 0.048, 0.046], 24))
    paw = V3(0.070, -0.124, 0.043)
    arm.add(ell(paw, (0.056, 0.066, 0.042)), 0.028)
    toes(arm, paw, (-0.036, -0.0125, 0.0125, 0.036), -0.054, -0.007, (0.0180, 0.027, 0.026), 0.008)
    arm.clip(lambda P: -P[:, 2], 0.015)
    ast = [(ring(arm, (0.112, -0.032, 0.232), (1, 0, 0), (0, -1, .1), -110, 75, 12), 0.0125, broken([])),
           (ring(arm, (0.104, -0.044, 0.172), (1, 0, 0), (0, -1, .1), -110, 85, 12), 0.0120, broken([.55])),
           (ring(arm, (0.088, -0.072, 0.124), (1, 0, 0), (0, -1, .1), -100, 80, 10), 0.0105, broken([]))]

    def arm_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 14, 5)
        cream = np.clip(ss(0.105, 0.070, z + 0.010 * n) + 0.75 * ss(0.075, 0.040, x) + 0.30 * ss(-0.07, -0.12, y), 0, 1)
        return cream, np.clip(S * 0.9, 0, 0.9) * (1 - ss(0.10, 0.075, z)), 0.12 + 0.14 * ss(0.04, 0.08, z) + 0.26 * ss(0.10, 0.26, z)
    pet.add_fur('arm_L', arm, (-.01, -.24, -.02), (.21, .09, .40), 0.0095, 740, (0.080, -0.006, 0.292), None, arm_mask,
                along(path + [(0.070, -0.145, 0.045), (0.070, -0.21, 0.020)]), mirror='arm_R', stripes=ast,
                weight=lambda P: 0.06 + 0.10 * ss(0.09, 0.05, P[:, 2]))

    # ---------------- hind leg: round haunch, foot peeping out in front
    leg = Sdf().add(ell((0.148, 0.100, 0.138), (0.080, 0.134, 0.122), (-20, 0, 10)))
    leg.add(ell((0.182, 0.008, 0.112), (0.057, 0.076, 0.078), (-10, 0, 12)), 0.06)
    leg.add(tube([(0.185, 0.130, 0.044), (0.200, 0.020, 0.040), (0.210, -0.050, 0.039)], [0.040, 0.040, 0.040]), 0.03)
    foot = V3(0.214, -0.070, 0.039)
    leg.add(ell(foot, (0.048, 0.060, 0.038), (0, 0, 8)), 0.028)
    toes(leg, foot + V3(0.004, 0, 0), (-0.030, -0.010, 0.010, 0.030), -0.049, -0.007, (0.0150, 0.023, 0.023), 0.008)
    leg.clip(lambda P: -P[:, 2], 0.015)
    lst = [(on(leg, [(0.180, 0.215, 0.195), (0.215, 0.130, 0.205), (0.232, 0.040, 0.170)], 12), 0.0135, broken([.55])),
           (on(leg, [(0.195, 0.215, 0.130), (0.228, 0.120, 0.140), (0.242, 0.030, 0.115)], 12), 0.0135, broken([.40])),
           (on(leg, [(0.200, 0.190, 0.075), (0.232, 0.100, 0.082), (0.242, 0.020, 0.072)], 10), 0.0120, broken([]))]

    def leg_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 14, 8)
        cream = np.clip(ss(0.075, 0.040, z + 0.008 * n) * ss(0.10, -0.01, y) + 0.45 * ss(-0.02, -0.08, y), 0, 1)
        return cream, np.clip(np.maximum(S * 0.9, 0.18 * ss(0.08, 0.2, y)), 0, 0.9) * (1 - cream), \
            0.12 + 0.14 * np.maximum(ss(0.04, 0.08, z), ss(-0.05, 0.02, y)) + 0.28 * ss(0.06, 0.13, z)
    leg_flow = flow(((.15, .12, .26), (.25, -.35, -1), .11), ((.23, .05, .17), (.2, -.65, -.8), .10), ((.22, -.05, .13), (.1, -.5, -1), .07),
                    ((.20, .12, .05), (.1, -1, -.15), .08), ((.21, -.03, .07), (0, -1, -.2), .07), ((.216, -.12, .045), (0, -1, -.4), .06))
    pet.add_fur('leg_L', leg, (.04, -.18, -.02), (.31, .28, .29), 0.0105, 640, (0.125, 0.110, 0.150), None, leg_mask, leg_flow, mirror='leg_R',
                stripes=lst, weight=lambda P: 0.06 + 0.10 * ss(0.0, -0.06, P[:, 1]))

    # ---------------- tail: ringed, round the side and over the paws, far enough out to wag 12 degrees
    tp = [(0.010, 0.270, 0.080), (0.150, 0.345, 0.056), (0.300, 0.270, 0.050), (0.362, 0.085, 0.049), (0.342, -0.110, 0.048), (0.238, -0.262, 0.048),
          (0.100, -0.316, 0.050), (0.005, -0.306, 0.062)]
    tl = Sdf().add(tube(tp, [0.050, 0.046, 0.045, 0.045, 0.045, 0.044, 0.038, 0.018], 34))
    tl.clip(lambda P: -P[:, 2], 0.015)
    C = catmull(tp, 101)
    D = unit(np.gradient(C, axis=0))
    ts = []
    for q in (12, 24, 36, 48, 60, 72):
        side = unit(np.cross(D[q], V3(0, 0, 1)))
        ts.append((ring(tl, C[q], (0, 0, 1), side, -125, 125, 12), 0.0145, lambda t: 1.0 + 0 * t))

    def tail_mask(P, N, S):
        i = ((P[:, None] - C[None]) ** 2).sum(-1).argmin(1)
        tip = ss(84, 91, i + 2 * noise3(P, 20, 3))
        return 0.45 * ss(-0.2, -0.8, N[:, 2]) * (1 - tip), np.clip(np.maximum(S * 0.92, 0.95 * tip), 0, 0.95), 0.52 - 0.1 * tip
    pet.add_fur('tail', tl, (-.08, -.39, -.02), (.44, .42, .17), 0.0110, 760, (0.010, 0.270, 0.080), None, tail_mask, along(tp, 40), stripes=ts,
                weight=lambda P: 0.04 + 0.14 * ss(0.09, 0.03, np.linalg.norm(P - V3(*tp[-1]), axis=1)))
    pet.bake()
    pet.empty('a_hat', project(head, V3(0, 0.0, 0.93)[None], 8)[0] - V3(0, 0, .004), 'head')
    pet.empty('a_mouth', V3(0, -0.245, 0.69), 'head')
    return pet, head
