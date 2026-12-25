"""Red fox cub: slim, sitting a little askew, pointed snout, tall black-backed ears, black stockings and a brush as big as the cub itself."""
from pet3_coat import *
from pet3_coat import V3, np

COAT = dict(base='#D8743A', second='#FBF3E6', accent='#2B2322', iris='#C98E2E')


def build():
    pet = Pet('fox', COAT, {'nose': '#1C1719', 'jaw': '#F8EEE0', 'brow': '#F6E3CB', 'lid': '#D8743A', 'lid_second': '#F0DCC4', 'mouth': '#3A2422',
                            'lash': '#1E1513', 'eye_ball': '#2A1B10', 'eye_shine': '#E2C48A', 'claw': '#3A302E'})
    pet.sad = dict(lid=10, tilt=17, brow=36, ear=(8, 30, 20))
    pet.head_k, pet.head_dz = 1.15, -0.112                          # a cub: big head, short neck
    neck = V3(0, 0.02, 0.665)

    # ---------------- head: broad flat skull, wide cheek ruffs, thin snout
    base = Sdf().add(ell((0, 0.000, 0.835), (0.196, 0.180, 0.150)))
    base.add(ell((0, -0.080, 0.868), (0.140, 0.100, 0.088)), 0.09)
    base.add2(ell((0.126, -0.056, 0.766), (0.098, 0.106, 0.090), (0, 24, 0)), 0.08)
    base.add2(ell((0.186, -0.024, 0.748), (0.060, 0.072, 0.056), (0, 38, 0)), 0.06)
    base.add(tube([(0, -0.13, 0.805), (0, -0.245, 0.768), (0, -0.325, 0.750), (0, -0.372, 0.746)], [0.094, 0.062, 0.043, 0.032]), 0.065)
    base.add(ell((0, -0.225, 0.732), (0.058, 0.110, 0.036)), 0.04)
    base.add(ell((0, 0.02, 0.720), (0.115, 0.115, 0.080)), 0.07)
    head = pet.eyes(base, 0.101, 0.836, r=0.089, a=0.0670, w=0.0562, up=34, down=41, cant=11, yaw=0.64, pitch=0.14, tear=9, rnd=2.3, skew=5, k=0.02)
    keep_hair, L.LID_HAIR = L.LID_HAIR, 0.18
    pet.build_eyes(iris=43, pupil=25, slit=0.66, seg=22, liner=0.0044, gsize=8.2, glint=(0.30, 0.28), corner=0.15, lid_mat='lid_second')
    soft_lids(pet, 0.17)
    pet.face_fur['lid']['tint'] = pet.face_fur['lid']['at'] * V3(1, 1, 0) + V3(0, 0, 0.862)      # plain red, never the white spot over the eye
    pet.face_fur['lid']['A'] *= ss(0.02, 0.34, np.tile(np.linspace(0, 1, 9), len(pet.face_fur['lid']['V']) // 9))      # no hair over the lashes
    sx = pet.eye['sx']
    pet.eye['sx'] = sx * 1.19
    pet.happy_eyes(r=0.0042)
    pet.eye['sx'], L.LID_HAIR = sx, keep_hair
    pet.brows(head, dz=0.027, w=0.018, n=5, length=0.028, r=0.0033)

    nose_c = V3(0, -0.404, 0.754)
    f = Sdf().add(ell(nose_c, (0.027, 0.021, 0.021)))
    f.add2(ell(nose_c + V3(0.014, 0.002, -0.001), (0.016, 0.017, 0.015)), 0.014)
    f.add(ell(nose_c + V3(0, 0.003, -0.014), (0.010, 0.012, 0.010)), 0.012)
    holes = [tube([nose_c + V3(q * 0.0095, -0.023, -0.002), nose_c + V3(q * 0.0205, -0.013, -0.006)], [0.0046, 0.0036], 8) for q in (1, -1)]
    dog_nose(pet, f, holes, nose_c, 280, h=0.0032, box=0.038)
    mouth_kit(pet, head, chin=((0, -0.268, 0.700), (0.028, 0.052, 0.018)), hinge=(0, -0.170, 0.728), corner=(0.076, -0.195, 0.732),
              side=(0.036, -0.302, 0.711), mid=(0, -0.360, 0.719), nose_bottom=(0, -0.400, 0.736), lip=0.0032, jaw_tris=200, tongue=0.6, teeth=0.0052,
              sad=0.062, dip=0.006, drop=26)
    pad = lambda x, z: tuple(front(head, x, z)[0][0])
    whiskers(pet, [(pad(0.036, 0.742), (1, -0.30, 0.14), 0.150, 0.016), (pad(0.040, 0.733), (1, -0.22, 0.0), 0.160, 0.020), (pad(0.036, 0.726), (1, -0.24, -0.16), 0.140, 0.022)])

    def white_face(P, n):
        x, y, z = P.T
        line = 0.792 + 0.17 * np.clip(y + 0.12, -0.4, 0) + 0.05 * ss(0.10, 0.19, np.abs(x))
        w = ss(0.012, -0.012, z - line + 0.010 * n) * ss(0.055, 0.015, y + 0.012 * n)
        spot = 0.80 * ss(0.030, 0.010, np.linalg.norm(np.abs(P) * V3(1, 0, 0) + P * V3(0, 0, 1) - V3(0.070, 0, 0.922), axis=1)) * ss(0, -0.08, y)
        return np.maximum(w, spot)

    def head_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 15)
        w = white_face(P, n)
        tear = 0.62 * ss(0.026, 0.008, np.abs(z - (0.790 + 0.24 * (y + 0.17))) + 0.004 * n) * ss(-0.315, -0.27, y) * ss(-0.13, -0.17, y) * ss(0.02, 0.035, np.abs(x))
        ruff = ss(0.13, 0.20, np.abs(x)) * ss(0.86, 0.78, z)
        snout = ss(-0.16, -0.27, y)
        A = (0.30 + 0.45 * ruff + 0.16 * ss(0, 0.12, y)) * (1 - 0.62 * snout) * (0.32 + 0.68 * pet.eye_mask(P, 1.0, 0.35))
        dark = 0.10 * ss(0.88, 0.97, z)
        return w * (1 - tear), np.maximum(tear, dark * (1 - w)), A
    head_flow = flow(((0, -.42, .76), (0, .4, 1), .04), ((0, -.33, .78), (0, .95, .3), .06), ((0, -.20, .86), (0, .6, .8), .07), ((.035, -.33, .73), (.45, 1, -.05), .05),
                     ((-.035, -.33, .73), (-.45, 1, -.05), .05), ((0, -.05, .98), (0, 1, .35), .10), ((0, .16, .88), (0, .3, -1), .12),
                     ((.13, -.13, .80), (.8, .55, -.25), .06), ((-.13, -.13, .80), (-.8, .55, -.25), .06), ((.20, -.05, .76), (.8, .35, -.55), .07),
                     ((-.20, -.05, .76), (-.8, .35, -.55), .07), ((.09, -.14, .90), (.45, .4, .8), .05), ((-.09, -.14, .90), (-.45, .4, .8), .05),
                     ((0, -.15, .70), (0, .8, -.6), .06))
    pet.add_fur('head', head, (-.30, -.47, .60), (.30, .24, 1.03), 0.0105, 2350, neck, None, head_mask, head_flow, weight=pet.face_weight, sym=True)

    # ---------------- ears: tall, black behind and round the rim, white hair inside
    ep = [(0.112, 0.020, 0.925), (0.148, 0.013, 1.001), (0.178, 0.006, 1.072), (0.197, 0.000, 1.139)]      # drawn smaller: the head is scaled up
    en = unit(V3(0.36, -1, 0.10))
    earS, inner = cup_ear(ep, [0.082, 0.071, 0.047, 0.012], en, 0.38, inner=0.70, depth=0.68, shift=0.004, k=0.014)
    tufts = Geo()
    for q, dx, ln, w, out in ((0.00, 0.030, 0.070, 1.0, .50), (0.05, 0.050, 0.092, 1.1, .34), (0.11, 0.062, 0.105, 1.1, .20), (0.18, 0.064, 0.104, 1.0, .10), (0.26, 0.060, 0.092, .9, .04), (0.35, 0.052, 0.074, .8, .0)):
        c, ln, dx = catmull(ep, 21)[int(q * 20)], ln * 0.89, dx * 0.9
        a = project(earS, (c + V3(-dx, 0, 0) + en * 0.03)[None], 5)[0]
        C = np.stack([a - en * 0.006, a + V3((.30 + out * .5) * ln, 0, 0.42 * ln) + en * 0.010, a + V3((.52 + out) * ln, 0, 0.80 * ln) + en * 0.002])
        tufts.put(*sweep(catmull(C, 4), w * np.array([0.0050, 0.0056, 0.0036, 0.0004]), 4, 0.42, up=np.tile(en, (4, 1))), 'jaw')

    def ear_mask(P, N, S):
        q = inner(P, N)
        up = (P[:, 2] - 0.925) / 0.214
        rim = ss(0.02, 0.30, q) * ss(0.75, 0.45, q)
        back = ss(-0.05, 0.35, N @ -en) * ss(0.10, 0.34, up)
        edge = ss(0.35, 0.60, up) * (1 - ss(0.4, 0.8, q))
        return 0.62 * ss(0.35, 0.9, q), np.clip(np.maximum(np.maximum(back, edge), 0.30 * rim), 0, 1) * (1 - ss(0.55, 0.9, q)), 0.24 - 0.08 * q
    pet.add_fur('ear_L', earS, (-.01, -.14, .80), (.32, .15, 1.24), 0.0085, 660, (0.115, 0.018, 0.935), 'head', ear_mask, along(ep), mirror='ear_R', extra=tufts,
                weight=lambda P: 0.05 + 0.08 * ss(1.06, 1.13, P[:, 2]))

    # ---------------- body: narrow chest, long back, rump set a little to one side
    hip = V3(-0.055, 0.165, 0.150)
    body = Sdf().add(tube([tuple(hip), (-0.030, 0.085, 0.295), (0.0, 0.000, 0.420), (0.0, 0.005, 0.530), (0, 0.010, 0.660)], [0.172, 0.150, 0.140, 0.122, 0.112], 20))
    body.add(ell((0, -0.070, 0.430), (0.120, 0.086, 0.110), (10, 0, 0)), 0.07)
    body.add(ell((0, -0.060, 0.500), (0.132, 0.096, 0.080), (14, 0, 0)), 0.06)
    body.add(ell((-0.03, 0.03, 0.200), (0.125, 0.130, 0.140)), 0.08)
    body.clip(lambda P: -P[:, 2], 0.05)

    def body_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 11, 1)
        bib = ss(0.015, -0.050, y + 0.55 * np.abs(x) + 0.022 * n + 0.10 * ss(0.30, 0.18, z)) * ss(0.05, 0.16, z)
        ruff = ss(0.04, -0.07, y) * ss(0.28, 0.40, z)
        return bib, 0.10 * ss(0.05, 0.2, y) * (1 - bib), 0.52 + 0.46 * ruff + 0.04 * n
    body_flow = flow(((0, -.10, .57), (0, -.55, -1), .10), ((0, -.16, .43), (0, -.10, -1), .12), ((0, -.08, .28), (0, .25, -1), .12),
                     ((.13, 0, .45), (.3, .3, -1), .12), ((-.13, 0, .45), (-.3, .3, -1), .12), ((0, .15, .55), (0, .45, -1), .14), ((-.05, .32, .25), (0, .4, -1), .15))
    pet.add_fur('body', body, (-.29, -.25, -.03), (.24, .38, .78), 0.0150, 1200, (0, 0, 0), None, body_mask, body_flow)
    pet.empty('a_collar', V3(0, -0.010, 0.500), 'pet_fox', collar_radius(body, 0.500, 0.022))

    # ---------------- front legs: thin, close together, black to the elbow
    path = [(0.064, -0.005, 0.405), (0.098, -0.052, 0.300), (0.088, -0.078, 0.190), (0.074, -0.110, 0.102), (0.070, -0.125, 0.055)]
    arm = Sdf().add(tube(path, [0.054, 0.063, 0.047, 0.038, 0.037], 24))
    paw = V3(0.071, -0.150, 0.039)
    arm.add(ell(paw, (0.047, 0.062, 0.038)), 0.024)
    toes(arm, paw, (-0.029, -0.0102, 0.0102, 0.029), -0.052, -0.006, (0.0150, 0.025, 0.023), 0.007)
    arm.clip(lambda P: -P[:, 2], 0.015)

    def sock(z, n, top):
        return ss(top + 0.035, top - 0.035, z + 0.030 * n)

    def arm_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 16, 5)
        k = sock(z, n, 0.195)
        return 0.9 * ss(0.075, 0.045, x) * ss(0.22, 0.28, z), 0.94 * k, 0.15 + 0.10 * ss(0.05, 0.10, z) + 0.25 * ss(0.17, 0.32, z)
    pet.add_fur('arm_L', arm, (-.01, -.25, -.02), (.18, .08, .55), 0.0100, 520, (0.080, -0.010, 0.370), None, arm_mask,
                along(path + [(0.067, -0.17, 0.045), (0.067, -0.23, 0.020)]), mirror='arm_R', weight=lambda P: 0.06 + 0.10 * ss(0.09, 0.05, P[:, 2]))

    # ---------------- hind legs: long haunch, black foot beside the front paws
    def leg_of(sd, sh):
        m = lambda P: (P - V3(sh, 0, 0)) * V3(sd, 1, 1)
        leg = Sdf().add(ell((0.140, 0.110, 0.150), (0.072, 0.142, 0.135), (-24, 0, 10)))
        leg.add(ell((0.168, 0.010, 0.125), (0.050, 0.080, 0.085), (-10, 0, 12)), 0.06)
        leg.add(tube([(0.176, 0.150, 0.040), (0.190, 0.030, 0.036), (0.200, -0.060, 0.035)], [0.034, 0.034, 0.034]), 0.03)
        foot = V3(0.203, -0.085, 0.035)
        leg.add(ell(foot, (0.038, 0.058, 0.034), (0, 0, 8)), 0.024)
        toes(leg, foot + V3(0.004, 0, 0), (-0.024, -0.008, 0.008, 0.024), -0.047, -0.006, (0.0125, 0.021, 0.020), 0.007)
        leg.clip(lambda P: -P[:, 2], 0.015)

        def mask(P, N, S):
            x, y, z = m(P).T
            n = noise3(P, 16, 8)
            k = np.maximum(sock(z, n, 0.060) * ss(0.16, 0.06, y), 0.9 * ss(-0.03, -0.06, y + 0.02 * n))
            return 0.0, 0.94 * k, 0.15 + 0.34 * ss(0.05, 0.14, z) * ss(-0.05, 0.03, y)
        fl = flow(((.15, .12, .28), (.25, -.35, -1), .11), ((.22, .05, .18), (.2, -.65, -.8), .10), ((.21, -.05, .13), (.1, -.5, -1), .07), ((.19, .12, .05), (.1, -1, -.15), .08),
                  ((.2, -.05, .07), (0, -1, -.2), .07), ((.205, -.13, .04), (0, -1, -.4), .06))
        nm = 'leg_L' if sd > 0 else 'leg_R'
        a, b = np.sort([sh + sd * 0.03, sh + sd * 0.29])
        pet.add_fur(nm, lambda P: leg(m(P)), (a, -.19, -.02), (b, .30, .33), 0.0110, 440, (sh + sd * 0.120, 0.120, 0.160), None, mask, lambda P: fl(m(P)) * V3(sd, 1, 1),
                    weight=lambda P: 0.06 + 0.10 * ss(0.0, -0.06, P[:, 1]))
    leg_of(1, -0.035)
    leg_of(-1, -0.045)

    # ---------------- the brush: out behind the rump, up beside the body, tip leaning forward
    tp = [(-0.020, 0.290, 0.110), (0.110, 0.375, 0.100), (0.270, 0.350, 0.125), (0.405, 0.215, 0.185), (0.480, 0.050, 0.305), (0.482, -0.070, 0.445), (0.448, -0.140, 0.575), (0.425, -0.160, 0.650)]
    tl = Sdf().add(tube(tp, [0.042, 0.066, 0.100, 0.130, 0.140, 0.122, 0.070, 0.016], 40))
    tl.clip(lambda P: 0.004 - P[:, 2], 0.03)
    C = catmull(tp, 101)

    def tail_mask(P, N, S):
        i = ((P[:, None] - C[None]) ** 2).sum(-1).argmin(1)
        n = noise3(P, 17, 3)
        tip = ss(66, 71, i + 5.0 * n)
        smoke = 0.20 * ss(48, 63, i + 6 * n) * (1 - tip) + 0.10 * ss(10, 30, i) * ss(-0.1, 0.6, N[:, 1])
        return tip, smoke, 0.90 - 0.20 * ss(88, 100, i)
    pet.add_fur('tail', tl, (-.10, -.32, -.02), (.66, .52, .76), 0.0165, 900, (-0.010, 0.290, 0.115), None, tail_mask, along(tp, 40))

    pet.bake()
    pet.empty('a_hat', project(head, V3(0, 0.0, 0.99)[None], 8)[0] - V3(0, 0, .004), 'head')
    pet.empty('a_mouth', V3(0, -0.44, 0.694), 'head')
    return pet, head
