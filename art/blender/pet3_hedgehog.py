"""Hedgehog baby sitting up: a ball with a crown of real spines, cream velvet face and belly, pointed snout, tiny hands and feet."""
from pet3_coat import *
from pet3_coat import V3, np

COAT = dict(base='#8C6A53', second='#F8EAD4', accent='#E7AE98', iris='#4A2C1C')


def build():
    pet = Pet('hedgehog', COAT, {'nose': '#1D1719', 'jaw': '#F1DCC2', 'brow': '#B08A6C', 'lid': '#F3E0C6', 'lid_second': '#EED9BE', 'mouth': '#4A2F2A',
                                 'lash': '#2A1B18', 'eye_ball': '#1E1412', 'eye_shine': '#A88A78', 'claw': '#8A6A5C'})
    pet.sad = dict(lid=20, tilt=10, brow=26, ear=(8, 14, 0))
    neck = V3(0, 0.02, 0.56)

    # ---------------- head: a wide ball that runs out into a short snout with the nose up
    base = Sdf().add(ell((0, -0.050, 0.712), (0.258, 0.235, 0.216)))
    base.add2(ell((0.108, -0.155, 0.646), (0.092, 0.105, 0.088)), 0.10)
    base.add(tube([(0, -0.20, 0.680), (0, -0.330, 0.655), (0, -0.425, 0.668)], [0.118, 0.066, 0.034]), 0.09)
    base.add(ell((0, -0.260, 0.612), (0.076, 0.090, 0.046)), 0.05)
    head = pet.eyes(base, 0.122, 0.728, r=0.086, a=0.066, w=0.0545, up=37, down=37, cant=2, yaw=0.70, pitch=0.12, rnd=2.2)
    keep_hair, L.LID_HAIR = L.LID_HAIR, 0.15
    pet.build_eyes(iris=44, pupil=31, seg=20, liner=0.0034, gsize=10.0, corner=0.2)
    soft_lids(pet, 0.22)
    sx = pet.eye['sx']
    pet.eye['sx'] = sx * 1.12
    pet.happy_eyes(r=0.0040)
    pet.eye['sx'], L.LID_HAIR = sx, keep_hair
    pet.brows(head, dz=0.024, w=0.018, n=4, length=0.026, r=0.0034)

    nose_c = V3(0, -0.462, 0.682)
    f = Sdf().add(ell(nose_c, (0.036, 0.030, 0.030)))
    f.add2(ell(nose_c + V3(0.016, -0.004, -0.002), (0.020, 0.022, 0.020)), 0.02)
    holes = [tube([nose_c + V3(sx_ * 0.014, -0.034, -0.004), nose_c + V3(sx_ * 0.026, -0.020, -0.007)], [0.0058, 0.0044], 8) for sx_ in (1, -1)]
    dog_nose(pet, f, holes, nose_c, 280, h=0.0042, box=0.050)
    mouth_kit(pet, head, chin=((0, -0.322, 0.586), (0.036, 0.050, 0.020)), hinge=(0, -0.215, 0.620), corner=(0.078, -0.268, 0.606),
              side=(0.040, -0.350, 0.594), mid=(0, -0.392, 0.612), nose_bottom=(0, -0.445, 0.650), lip=0.0034, jaw_tris=180, tongue=0.6, teeth=0,
              sad=0.038, dip=0.008)

    hair = lambda P: (P[:, 2] - 0.700) + 0.95 * (P[:, 1] + 0.05) + 0.10 * np.exp(-(P[:, 0] / 0.055) ** 2) * ss(0.78, 0.88, P[:, 2])   # > 0: spines; a peak on the brow

    def head_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 12)
        s = hair(P) + 0.010 * n
        cream = ss(0.010, -0.045, s)
        mask = 0.55 * ss(0.090, 0.030, np.linalg.norm((np.abs(P) * V3(1, 0, 0) + P * V3(0, 1, 1) - V3(0.062, -0.285, 0.700)) * V3(1, 0.8, 1.2), axis=1) + 0.008 * n)
        bridge = 0.22 * ss(0.050, 0.018, np.abs(x) + 0.006 * n) * ss(-0.24, -0.33, y) * ss(0.63, 0.67, z)
        cheek = 0.30 * ss(0.075, 0.020, np.linalg.norm((P * V3(1, 1, 1) - V3(0, -0.215, 0.640)) * V3(1, 1, 1) - np.sign(x)[:, None] * V3(0.150, 0, 0), axis=1))
        A = 0.16 + 0.34 * np.exp(-((s + 0.010) / 0.035) ** 2) + 0.10 * ss(0, 0.1, s)
        snout = ss(-0.22, -0.32, y)
        A = A * (1 - 0.45 * snout) * (0.4 + 0.6 * pet.eye_mask(P, 1.0, 0.3)) + 0.14 * np.exp(-((pet.eyes_dist(P) - 1.38) / 0.16) ** 2) * (1 - 0.8 * snout)
        return cream * (1 - np.maximum(bridge, mask)), cheek * cream, A
    head_flow = flow(((0, -.44, .69), (0, .5, 1), .05), ((0, -.33, .72), (0, 1, .4), .07), ((.05, -.33, .65), (.4, 1, 0), .07), ((-.05, -.33, .65), (-.4, 1, 0), .07),
                     ((0, -.24, .82), (0, .6, .9), .10), ((.2, -.14, .72), (.5, .8, .1), .10), ((-.2, -.14, .72), (-.5, .8, .1), .10),
                     ((.14, -.2, .62), (.5, .7, -.4), .08), ((-.14, -.2, .62), (-.5, .7, -.4), .08), ((0, .1, .85), (0, 1, 0), .2))
    pet.add_fur('head', head, (-.33, -.50, .46), (.33, .24, .97), 0.0125, 2200, neck, None, head_mask, head_flow, weight=pet.face_weight, sym=True)

    # ---------------- ears: small round shells in front of the spines
    ep = [(0.188, -0.130, 0.838), (0.222, -0.150, 0.878), (0.240, -0.158, 0.912)]
    earS, inner = cup_ear(ep, [0.042, 0.056, 0.040], unit(V3(0.25, -1, 0.10)), 0.42, inner=0.66, depth=0.66, k=0.014)
    pet.add_fur('ear_L', earS, (.10, -.24, .77), (.34, -.05, .99), 0.0085, 230, (0.190, -0.125, 0.840), 'head',
                lambda P, N, S: (0.30, 0.85 * inner(P, N), 0.14 - 0.05 * inner(P, N)), along(ep), mirror='ear_R')

    # ---------------- body: a ball with a soft belly
    body = Sdf().add(ell((0, 0.080, 0.340), (0.362, 0.320, 0.335)))
    body.add(ell((0, -0.075, 0.300), (0.285, 0.235, 0.265)), 0.10)
    body.add(ell((0, 0.02, 0.560), (0.205, 0.190, 0.130)), 0.08)
    body.clip(lambda P: 0.002 - P[:, 2], 0.05)
    side = lambda P: (P[:, 1] - 0.015) + 0.10 * (P[:, 2] - 0.34)                                    # > 0: spines

    def body_mask(P, N, S):
        s = side(P) + 0.012 * noise3(P, 10, 4)
        cream = ss(0.0, -0.060, s)
        return cream, 0.0, 0.17 + 0.42 * np.exp(-((s + 0.020) / 0.045) ** 2) + 0.12 * ss(0, 0.1, s)
    body_flow = flow(((0, -.28, .45), (0, -.2, -1), .14), ((0, -.28, .22), (0, .1, -1), .14), ((.25, -.1, .35), (.5, .6, -.6), .12), ((-.25, -.1, .35), (-.5, .6, -.6), .12),
                     ((0, .3, .4), (0, .4, -1), .2))
    pet.add_fur('body', body, (-.42, -.36, -.03), (.42, .44, .76), 0.0175, 1000, (0, 0, 0), None, body_mask, body_flow, sym=True)
    pet.empty('a_collar', V3(0, -0.02, 0.520), 'pet_hedgehog', collar_radius(body, 0.520, 0.020))

    # ---------------- hands held in front of the chest
    path = [(0.225, -0.130, 0.455), (0.238, -0.225, 0.415), (0.195, -0.305, 0.415), (0.162, -0.328, 0.428)]
    arm = Sdf().add(tube(path, [0.052, 0.044, 0.033, 0.028], 18))
    paw = V3(0.150, -0.342, 0.432)
    arm.add(ell(paw, (0.031, 0.029, 0.029)), 0.022)
    for a, e in ((-50, 0.029), (-12, 0.034), (26, 0.032), (62, 0.026)):
        q = V3(-math.cos(math.radians(a)) * 0.6, -0.55, math.sin(math.radians(a)) * 0.8)
        q = unit(q)
        arm.add(tube([paw + q * 0.018, paw + q * (e + 0.012)], [0.0118, 0.0095], 5), 0.008)

    def limb_mask(P, N, S):
        k = ss(0.075, 0.045, np.linalg.norm(P - paw, axis=1))
        return 0.86 - 0.0 * k, 0.85 * k, 0.17 - 0.09 * k
    pet.add_fur('arm_L', arm, (.03, -.44, .32), (.31, -.02, .56), 0.0095, 400, (0.220, -0.130, 0.455), None, limb_mask, along(path), mirror='arm_R')

    # ---------------- feet: long narrow soles, toes up a little
    foot = V3(0.170, -0.305, 0.046)
    leg = Sdf().add(ell((0.195, -0.135, 0.100), (0.092, 0.140, 0.088)))
    leg.add(ell(foot + V3(-0.004, 0.030, -0.004), (0.048, 0.096, 0.038), (0, 0, 10)), 0.04)
    for dx in (-0.036, -0.013, 0.011, 0.034):
        leg.add(ell(foot + V3(dx + 0.010, -0.074 + abs(dx) * 0.5, 0.004), (0.0150, 0.030, 0.020), (0, 0, dx * 260)), 0.009)
    leg.clip(lambda P: 0.002 - P[:, 2], 0.02)

    def leg_mask(P, N, S):
        k = ss(-0.22, -0.28, P[:, 1])
        return 0.86 - 0 * k, 0.85 * k, 0.17 - 0.09 * k
    pet.add_fur('leg_L', leg, (.03, -.44, -.02), (.32, .06, .25), 0.0105, 400, (0.170, -0.080, 0.120), None, leg_mask,
                flow(((.18, -.1, .2), (0, -1, -.3), .1), ((.17, -.3, .08), (0, -1, -.1), .1)), mirror='leg_R')
    tl = Sdf().add(tube([(0, 0.330, 0.110), (0, 0.390, 0.085), (0, 0.425, 0.070)], [0.034, 0.024, 0.012]))
    pet.add_fur('tail', tl, (-.06, .28, .02), (.06, .46, .17), 0.012, 60, (0, 0.335, 0.105), None, lambda P, N, S: (0.3, 0.3, 0.2), along([(0, .33, .11), (0, .42, .07)]))

    # ---------------- spines
    rng = np.random.default_rng(11)
    dark, mid = V3(0.20, 0.135, 0.105), V3(0.42, 0.31, 0.245)
    count = [0, 0]

    def quills(f, lo, hi, gap, region, seed, put, length, lean, fine):
        C, D = scatter(f, lo, hi, gap, region, seed)
        g = Geo()
        for i, (c, n) in enumerate(zip(C, D)):
            ln = length(c) * (rng.uniform(0.92, 1.12) if rng.random() < 0.58 else rng.uniform(0.62, 0.78))
            d = unit(unit(n) + lean(c, n) + rng.normal(0, 0.10, 3))
            tip = (c + d * ln)[2]
            if tip < 0.02:                                           # the lowest ones bend up, none goes through the floor
                d = unit(d + V3(0, 0, (0.03 - tip) / ln))
            t = rng.uniform(0.85, 1.15)
            spine(g, c - n * 0.008, d, ln, 0.0078 + 0.050 * ln, (dark * t, mid * t), fine(c), bend=V3(0, 0.10, -0.06))
            count[0] += 1
        put(g)
    in_body, in_head = (lambda P: body(P) < 0.015), (lambda P: head(P) < 0.035)
    at_ear = lambda P: np.linalg.norm(np.abs(P) * V3(1, 0, 0) + P * V3(0, 1, 1) - V3(0.198, -0.140, 0.850), axis=1) < 0.050
    crown = lambda P, N: np.where(in_body(P) | (hair(P) < 0.0) | at_ear(P), -1, 1)
    quills(head, (-.33, -.50, .46), (.33, .24, .97), lambda P: 0.0325 + 0.016 * ss(0.02, 0.14, P[:, 1]), crown, 3,
           lambda g: [pet.head_extra.put(v, t - t.min(), 'spine', n, c) for v, t, n, c in zip(g.V, g.T, g.N, g.C)],
           lambda c: 0.095 + 0.050 * abs(c[0]) / 0.26 + 0.075 * float(ss(0.0, 0.10, np.array([hair(c[None])[0]]))[0]),
           lambda c, n: V3(c[0] * 1.2, 0.10, 0.35 * max(c[2] - 0.70, 0) / 0.2), lambda c: c[1] < 0.03)
    ex = Geo()
    quills(body, (-.42, -.36, -.03), (.42, .44, .76), lambda P: 0.0385 + 0.013 * ss(0.10, 0.26, P[:, 1]),
           lambda P, N: np.where(in_head(P) | (side(P) < 0.0) | (P[:, 2] < 0.07), -1, 1), 7,
           lambda g: [ex.put(v, t - t.min(), 'spine', n, c) for v, t, n, c in zip(g.V, g.T, g.N, g.C)],
           lambda c: 0.165, lambda c, n: V3(c[0] * 0.5, 0.05, 0.12), lambda c: c[1] < 0.10)
    pet.fur['body']['extra'] = ex
    print('spines', count[0])

    pet.bake()
    pet.empty('a_hat', V3(0, -0.070, 0.925), 'head')
    pet.empty('a_mouth', V3(0, -0.49, 0.585), 'head')
    return pet, head
