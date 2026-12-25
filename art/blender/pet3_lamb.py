"""Lamb lying with folded legs: a cloud of round locks, wider than high, with a short-haired face and legs."""
from pet3_coat import *
from pet3_coat import V3, np

COAT = dict(base='#FBF5EA', second='#E3BF9C', accent='#F6DECB', iris='#9A6630')


def build():
    pet = Pet('lamb', COAT, {'nose': '#B9776C', 'jaw': '#F3DAC4', 'brow': '#C79E78', 'lid': '#E3BF9C', 'lid_second': '#DDB793', 'mouth': '#5A3A33',
                             'lash': '#33231F', 'eye_ball': '#2C1F19', 'eye_shine': '#D9BFA0'})
    pet.sad = dict(lid=19, tilt=11, brow=30, ear=(6, 26, 0))
    pet.head_k, pet.head_dz = 1.16, -0.115
    neck = V3(0, -0.02, 0.58)

    # ---------------- head: narrow skull, long soft muzzle that drops forward, eyes far apart
    base = Sdf().add(ell((0, -0.060, 0.765), (0.194, 0.185, 0.165)))
    base.add(ell((0, -0.140, 0.805), (0.140, 0.110, 0.095)), 0.10)
    base.add2(ell((0.090, -0.140, 0.690), (0.078, 0.115, 0.085)), 0.10)
    base.add(tube([(0, -0.16, 0.735), (0, -0.265, 0.690), (0, -0.350, 0.650)], [0.102, 0.079, 0.061]), 0.07)
    base.add(ell((0, -0.250, 0.640), (0.080, 0.105, 0.058)), 0.05)
    base.add2(ell((0.030, -0.345, 0.625), (0.043, 0.040, 0.033)), 0.035)
    base.add2(ell((0.122, -0.110, 0.755), (0.068, 0.090, 0.080)), 0.06)
    base.add(ell((0, -0.02, 0.645), (0.115, 0.125, 0.100)), 0.08)
    head = pet.eyes(base, 0.113, 0.752, r=0.090, a=0.067, w=0.0540, up=37, down=36, cant=-3, yaw=0.62, pitch=0.15, skew=3, sink=0.004)
    keep_hair, L.LID_HAIR = L.LID_HAIR, 0.13                         # a sheep's face is short all over, lids too
    pet.build_eyes(iris=43, pupil=23, slit=1.30, seg=20, liner=0.0034, gsize=9.0, corner=0.3)
    soft_lids(pet, 0.16)
    sx = pet.eye['sx']
    pet.eye['sx'] = sx * 1.16
    pet.happy_eyes(r=0.0040)
    pet.eye['sx'], L.LID_HAIR = sx, keep_hair
    pet.brows(head, dz=0.026, w=0.020, n=5, length=0.030, r=0.0036)

    nose_c = front(head, 0, 0.662)[0][0] + V3(0, 0.004, 0)
    f = Sdf().add2(ell(nose_c + V3(0.015, 0, 0.004), (0.019, 0.013, 0.012)), 0.012)
    f.add(ell(nose_c + V3(0, 0.001, -0.010), (0.010, 0.012, 0.016)), 0.010)
    holes = [tube([nose_c + V3(sx * 0.008, -0.017, -0.003), nose_c + V3(sx * 0.020, -0.013, 0.001), nose_c + V3(sx * 0.031, -0.004, 0.009)],
                  [0.0030, 0.0036, 0.0028], 8) for sx in (1, -1)]
    dog_nose(pet, f, holes, nose_c, 300, dark=0.30, h=0.0036, box=0.045)
    mouth_kit(pet, head, chin=((0, -0.325, 0.594), (0.036, 0.050, 0.021)), hinge=(0, -0.215, 0.625), corner=(0.072, -0.285, 0.622),
              side=(0.040, -0.368, 0.600), mid=(0, -0.388, 0.611), nose_bottom=nose_c + V3(0, -0.006, -0.024), lip=0.0034, jaw_tris=180, tongue=0.7,
              teeth=0, sad=0.042, dip=0.008)

    # wool on the crown and down the nape, the face stays bare
    def crown(P, N):
        x, y, z = P.T
        top = ss(0.850, 0.868, z + 0.30 * np.clip(y + 0.12, -0.2, 0.2) - 0.35 * np.clip(np.abs(x) - 0.10, 0, 1))
        return np.clip(np.maximum(top, ss(0.020, 0.045, y)), 0, 1)
    capw = Wool(head, (-.24, -.34, .52), (.24, .20, .98), lambda P: 0.066 - 0.016 * ss(0.0, 0.1, P[:, 1]), crown, lift=0.020, seed=9, pack=0.66,
                first=[(tuple(front(head, x, z)[0][0]), r) for x, z, r in ((-0.055, 0.898, 0.050), (0.040, 0.906, 0.055), (0.118, 0.884, 0.040), (-0.126, 0.880, 0.040))])
    woolly = lambda P: ss(0.004, 0.012, head(P)) * pet.eye_mask(P, 1.35, 0.25)

    def head_mask(P, N, S):
        x, y, z = P.T
        w = woolly(P)
        n = noise3(P, 12)
        muz = ss(0.155, 0.075, np.linalg.norm((P - V3(0, -0.345, 0.635)) / V3(1.0, 1.25, 1.0), axis=1) + 0.008 * n)
        ring = ss(1.55, 1.15, pet.eyes_dist(P) + 0.05 * n) * 0.25
        A = 0.13 * (1 - 0.4 * muz) * (0.35 + 0.65 * pet.eye_mask(P, 1.0, 0.3)) + 0.13 * np.exp(-((pet.eyes_dist(P) - 1.38) / 0.16) ** 2)   # longer round the eyes: covers the rim of the lids
        return (1 - w), np.clip(np.maximum(0.95 * muz, ring), 0, 1) * (1 - w), A * (1 - w) + 0.68 * w

    face_flow = flow(((0, -.39, .66), (0, .3, 1), .06), ((0, -.27, .75), (0, .7, .7), .08), ((.05, -.33, .64), (.5, 1, 0), .07),
                     ((-.05, -.33, .64), (-.5, 1, 0), .07), ((0, -.18, .88), (0, .8, .6), .09), ((.16, -.12, .74), (.4, .9, -.3), .08),
                     ((-.16, -.12, .74), (-.4, .9, -.3), .08), ((.12, -.14, .64), (.3, .7, -.7), .08), ((-.12, -.14, .64), (-.3, .7, -.7), .08))
    pet.add_fur('head', capw.field, (-.27, -.44, .50), (.27, .27, 1.02), 0.0105, 2550, neck, None, head_mask, capw.groom(other=face_flow),
                weight=lambda P: np.maximum(pet.face_weight(P), 0.10 * capw.region(P, None)))
    split_locks(pet, 'head', capw, woolly)

    # ---------------- ears: soft leaves that stand out sideways and droop a little
    ep = [(0.140, -0.050, 0.800), (0.215, -0.066, 0.812), (0.305, -0.082, 0.790), (0.385, -0.096, 0.745)]
    en = unit(V3(0.10, -1, -0.30))
    earS, inner = cup_ear(ep, [0.036, 0.058, 0.056, 0.020], en, 0.36, inner=0.62, depth=0.70, shift=0.004, k=0.016)

    def ear_mask(P, N, S):
        i = inner(P, N)
        return 1.0 - 0 * i, 0.9 * i, 0.14 - 0.06 * i
    pet.add_fur('ear_L', earS, (.08, -.19, .66), (.45, .06, .90), 0.0085, 250, (0.150, -0.050, 0.800), 'head', ear_mask, along(ep), mirror='ear_R')

    # ---------------- body: neat lamb underneath, wool on top
    bare = Sdf().add(tube([(-0.150, -0.030, 0.212), (0.080, 0.080, 0.226), (0.325, 0.205, 0.208)], [0.178, 0.190, 0.184], 14))
    bare.add(ell((-0.070, -0.110, 0.225), (0.150, 0.120, 0.150)), 0.08)
    bare.add(ell((0.325, 0.110, 0.180), (0.130, 0.150, 0.150), (0, 0, 20)), 0.08)
    bare.add(tube([(-0.070, -0.070, 0.32), (-0.030, -0.060, 0.46), (0.0, -0.045, 0.62)], [0.135, 0.105, 0.100]), 0.08)
    bare.clip(lambda P: 0.004 - P[:, 2], 0.05)

    def fleece(P, N):
        z = P[:, 2]
        return ss(0.005, 0.10, z + 0.02) * (1 - 0.45 * ss(0.42, 0.50, z) - 0.25 * ss(0.52, 0.60, z))
    wool = Wool(bare, (-.42, -.38, -.03), (.62, .52, .80), lambda P: 0.076 + 0.014 * ss(0.05, 0.25, P[:, 0]) - 0.022 * ss(0.38, 0.48, P[:, 2]) - 0.008 * ss(0.12, 0.04, P[:, 2]),
                fleece, lift=0.040, seed=5, pack=0.70)
    floor = lambda P: smax(wool.field(P), -P[:, 2], 0.02)

    def body_mask(P, N, S):
        return 0.0, 0.10 * ss(0.14, 0.02, P[:, 2]), 0.92
    vis = lambda P: 0.03 + 0.06 * ss(0.20, 0.05, P[:, 1] - 0.5 * P[:, 0])
    pet.add_fur('body', floor, (-.44, -.42, -.03), (.68, .58, .80), 0.0145, 3400, (0, 0, 0), None, body_mask, wool.groom(), weight=vis)
    split_locks(pet, 'body', wool)
    pet.empty('a_collar', V3(-0.018, -0.058, 0.490), 'pet_lamb', 0.180)

    # ---------------- legs: slim, short-haired, cloven hooves
    def hoof(g, c, d, up=(0, 0, 1), s=1.0):
        """Two toes side by side, pointing along d."""
        d = unit(V3(*d))
        u = unit(V3(*up) - np.dot(V3(*up), d) * d)
        sd = np.cross(d, u)
        B = np.stack([sd, d, u], 1)
        for q in (1, -1):
            f = Sdf().add(lambda P, q=q: ell((q * 0.0175, 0.012, -0.004), (0.0170, 0.044, 0.030))(((P - c) @ B) / s) * s)
            f.clip(lambda P: -(((P - c) @ B) / s)[:, 2] * s - 0.024 * s, 0.006)
            V, T, N = mesh_sdf(f, c - 0.07, c + 0.07, 0.010, 50)
            k = 0.80 + 0.25 * ss(-0.03, 0.04, ((V - c) @ B)[:, 2])
            g.put(V, T, 'hoof', N, np.stack([k, k, k, np.ones_like(k)], 1))
        return g

    def limb(name, path, radii, hc, hd, pivot, tris=270, joints=()):
        s = Sdf().add(tube(path, radii, 22))
        for c, r in joints:
            s.add(ell(c, r), 0.025)
        s.clip(lambda P: 0.002 - P[:, 2], 0.015)
        P = np.array(path)
        lo, hi = P.min(0) - 0.10, P.max(0) + 0.10
        hc = V3(*hc)

        def m(Q, N, S):
            return 1.0, 0.0, 0.14 - 0.05 * ss(0.10, 0.03, np.linalg.norm(Q - hc, axis=1))
        pet.add_fur(name, s, lo, hi, 0.0105, tris, pivot, None, m, along(path), extra=hoof(Geo(), hc, hd))
    limb('arm_L', [(0.040, -0.080, 0.240), (0.080, -0.220, 0.130), (0.105, -0.310, 0.066), (0.112, -0.380, 0.046), (0.114, -0.425, 0.043)],
         [0.078, 0.062, 0.050, 0.041, 0.038], (0.116, -0.448, 0.038), (0.05, -1, -0.10), (0.040, -0.100, 0.230), joints=[((0.105, -0.310, 0.066), (0.050, 0.050, 0.048))])
    limb('arm_R', [(-0.150, -0.080, 0.240), (-0.190, -0.230, 0.130), (-0.185, -0.345, 0.062), (-0.110, -0.375, 0.046), (-0.050, -0.385, 0.043)],
         [0.078, 0.062, 0.050, 0.041, 0.038], (-0.026, -0.390, 0.038), (1, -0.22, -0.06), (-0.150, -0.100, 0.230), joints=[((-0.185, -0.345, 0.062), (0.052, 0.050, 0.050))])
    limb('leg_L', [(0.330, 0.080, 0.210), (0.440, 0.000, 0.130), (0.495, -0.020, 0.064), (0.450, -0.110, 0.046), (0.400, -0.190, 0.043)],
         [0.100, 0.075, 0.046, 0.038, 0.036], (0.386, -0.212, 0.038), (-0.5, -1, -0.08), (0.320, 0.100, 0.200))
    limb('leg_R', [(0.220, 0.080, 0.190), (0.260, 0.000, 0.110), (0.270, -0.080, 0.050), (0.235, -0.180, 0.042), (0.205, -0.250, 0.040)],
         [0.090, 0.065, 0.044, 0.037, 0.035], (0.197, -0.272, 0.036), (-0.3, -1, -0.08), (0.230, 0.100, 0.180))

    # ---------------- tail: three small locks at the rump
    tb = Sdf().add(tube([(0.395, 0.300, 0.310), (0.460, 0.345, 0.285), (0.490, 0.360, 0.225)], [0.038, 0.040, 0.026]))
    tw = Wool(tb, (.30, .20, .15), (.62, .46, .42), lambda P: 0.040 + 0 * P[:, 0], lambda P, N: np.ones(len(P)), lift=0.012, seed=2, h=0.014)
    pet.add_fur('tail', tw.field, (.28, .18, .12), (.66, .50, .46), 0.012, 220, (0.400, 0.300, 0.330), None, lambda P, N, S: (0.0, 0.0, 0.9), tw.groom())
    split_locks(pet, 'tail', tw)

    pet.bake()
    cut = {}
    for nm in ('body', 'head', 'tail'):
        p = pet.fur[nm]
        off = p['wool'].shorn(p['V'], 0.004)
        if nm == 'head':
            off *= woolly(p['V'])[:, None]
        else:
            cut[nm] = p['V'] + off
        add_shorn(pet, nm, off)
        add_curl(pet, nm)
    ao_against(pet, ('arm_L', 'arm_R', 'leg_L', 'leg_R'), cut)       # their tops show once the wool is off
    pet.empty('a_hat', V3(0, -0.075, 0.985), 'head')
    pet.empty('a_mouth', V3(0, -0.47, 0.585), 'head')
    return pet, head
