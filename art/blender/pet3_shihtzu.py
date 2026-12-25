"""Shih Tzu with a floor-length coat: a bell of straight locks, tied topknot, moustache, and a fringe that hides most of both eyes until it is cut."""
from pet3_coat import *
from pet3_coat import V3, np

COAT = dict(base='#FCF5EA', second='#9E6539', accent='#54362A', iris='#7A4622')


def build():
    pet = Pet('shihtzu', COAT, {'nose': '#1D1718', 'jaw': '#F6EADB', 'brow': '#8A5632', 'lid': '#9E6539', 'lid_second': '#B98A62', 'mouth': '#3E2622',
                                'lash': '#1F1512', 'eye_ball': '#21140E', 'eye_shine': '#C08A5A', 'band': ('#E8718A', 0.55, 0.35)})
    pet.sad = dict(lid=17, tilt=13, brow=30, ear=(6, -5, 0))
    pet.long = 0.18
    pet.head_k, pet.head_dz = 1.17, -0.050
    neck = V3(0, 0.03, 0.560)

    # ---------------- head: round skull, very short broad muzzle, hair pulled up into a knot
    base = Sdf().add(ell((0, -0.010, 0.705), (0.205, 0.195, 0.175)))
    base.add(ell((0, -0.110, 0.770), (0.150, 0.095, 0.085)), 0.08)
    base.add2(ell((0.120, -0.090, 0.625), (0.085, 0.095, 0.080)), 0.07)
    base.add2(ell((0.038, -0.205, 0.622), (0.052, 0.074, 0.043)), 0.035)
    base.add(ell((0, -0.205, 0.600), (0.058, 0.066, 0.040)), 0.03)
    base.add(ell((0, 0.03, 0.600), (0.160, 0.140, 0.100)), 0.08)
    base.add(tube([(0, -0.030, 0.800), (0, -0.020, 0.880), (0, -0.018, 0.925)], [0.100, 0.052, 0.032]), 0.035)
    # topknot: a little fountain above the band
    for x, y, z, ye, ze, r_ in ((0.000, -0.062, 1.010, -0.140, 0.965, .023), (0.052, -0.052, 1.028, -0.090, 0.972, .024), (0.090, -0.006, 1.012, 0.000, 0.935, .025),
                                (0.066, 0.046, 1.022, 0.085, 0.950, .024), (0.022, 0.060, 1.035, 0.125, 0.985, .024), (0.026, -0.006, 1.062, 0.000, 1.075, .022)):
        lk = tube([(x * .10, -0.018 + y * .15, 0.925), (x * .45, y * .5 - .010, 0.985), (x, y, z), (x * 1.55, ye, ze)], [0.017, r_ * .90, r_ * .78, 0.001], 18)
        base.add2(lk, 0.005) if x else base.add(lk, 0.005)
    # moustache and beard
    for pts, rr in (([(0.062, -0.236, 0.606), (0.098, -0.244, 0.578), (0.118, -0.232, 0.525), (0.122, -0.216, 0.462)], [0.018, 0.027, 0.024, 0.004]),
                    ([(0.066, -0.222, 0.622), (0.118, -0.222, 0.600), (0.156, -0.200, 0.548), (0.168, -0.184, 0.488)], [0.018, 0.031, 0.026, 0.004]),
                    ([(0.070, -0.200, 0.600), (0.150, -0.170, 0.585), (0.190, -0.145, 0.535), (0.200, -0.130, 0.470)], [0.030, 0.038, 0.030, 0.004]),
                    ([(0.030, -0.205, 0.575), (0.052, -0.222, 0.520), (0.058, -0.214, 0.460), (0.056, -0.200, 0.415)], [0.026, 0.028, 0.022, 0.004])):
        base.add2(tube(pts, rr, 16), 0.010)
    base.add(tube([(0, -0.200, 0.575), (0, -0.226, 0.515), (0, -0.216, 0.450), (0, -0.202, 0.395)], [0.028, 0.030, 0.023, 0.004], 16), 0.010)
    head = pet.eyes(base, 0.098, 0.702, r=0.092, a=0.0690, w=0.0590, up=39, down=39, cant=-3, yaw=0.62, pitch=0.12, rnd=2.2, skew=2, k=0.02)
    keep_hair, L.LID_HAIR = L.LID_HAIR, 0.18
    pet.build_eyes(iris=47, pupil=27, seg=22, liner=0.0040, gsize=10.0, corner=0.25, lid_mat='lid_second')
    soft_lids(pet, 0.18)
    pet.face_fur['lid']['tint'] = np.tile(V3(0.215, -0.050, 0.700), (len(pet.face_fur['lid']['V']), 1))        # chestnut, never the white blaze
    pet.face_fur['lid']['ao'] *= 0.66 + 0.34 * ss(0.0, 0.40, np.tile(np.linspace(0, 1, 9), len(pet.face_fur['lid']['V']) // 9))
    sx = pet.eye['sx']
    pet.eye['sx'] = sx * 1.15
    pet.happy_eyes(r=0.0044)
    pet.eye['sx'], L.LID_HAIR = sx, keep_hair
    pet.brows(head, dz=0.016, w=0.024, n=6, length=0.034, r=0.0042)

    nose_c = V3(0, -0.286, 0.655)
    f = Sdf().add(ell(nose_c, (0.031, 0.020, 0.021)))
    f.add2(ell(nose_c + V3(0.018, 0.002, -0.002), (0.018, 0.017, 0.016)), 0.014)
    f.add(ell(nose_c + V3(0, 0.003, -0.015), (0.011, 0.012, 0.010)), 0.012)
    holes = [tube([nose_c + V3(q * 0.011, -0.022, -0.002), nose_c + V3(q * 0.024, -0.012, -0.006)], [0.0050, 0.0038], 8) for q in (1, -1)]
    dog_nose(pet, f, holes, nose_c, 280, h=0.0034, box=0.042)
    mouth_kit(pet, head, chin=((0, -0.243, 0.577), (0.036, 0.040, 0.019)), hinge=(0, -0.150, 0.605), corner=(0.062, -0.244, 0.617),
              side=(0.034, -0.274, 0.586), mid=(0, -0.276, 0.602), nose_bottom=(0, -0.284, 0.636), lip=0.0034, jaw_tris=190, tongue=0.8, teeth=0,
              sad=0.036, dip=0.007, drop=25)

    def face_colour(P, n):
        """chestnut mask over eyes, cheeks and ears; white blaze, muzzle and beard"""
        x, y, z = P.T
        ax = np.abs(x)
        blaze = ss(0.030, 0.052, ax + 0.008 * n + 0.10 * ss(0.66, 0.58, z) * ss(-0.10, -0.2, y))
        m = blaze * ss(0.600, 0.640, z + 0.25 * np.clip(ax - 0.10, 0, 1) + 0.012 * n)
        return np.maximum(m * ss(0.93, 0.89, z), ss(-0.02, 0.06, y + 0.01 * n) * ss(0.95, 0.90, z))

    def head_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 14)
        c = face_colour(P, n)
        knot = ss(0.915, 0.94, z)
        whisk = ss(0.12, 0.17, np.linalg.norm((P - V3(0, -0.24, 0.625)) / V3(1.1, 1, 1), axis=1))
        A = np.where(z > 0.915, 0.60 - 0.30 * ss(0.10, 0.16, np.linalg.norm(P - V3(0, -0.018, 0.93), axis=1)), (0.22 + 0.42 * whisk * ss(0.66, 0.58, z) + 0.30 * ss(-0.05, 0.08, y)) * (0.34 + 0.66 * pet.eye_mask(P, 1.0, 0.35)))
        rim = 0.20 * ss(1.55, 1.05, pet.eyes_dist(P) + 0.06 * n)
        tip = 0.45 * knot * ss(0.03, 0.10, np.linalg.norm(P - V3(0, -0.018, 0.93), axis=1))
        return np.maximum(c, 0.35 * knot * ss(0.2, -0.4, noise3(P, 30, 2))), np.maximum(rim * 0.7, tip * 0.4), A

    up_ = V3(0, -0.018, 0.94)

    def head_flow(P):
        """up to the band on the crown, down the cheeks, along the moustache"""
        x, y, z = P.T
        sg = np.sign(x) * ss(0, 0.03, np.abs(x))
        crown = unit(up_ - P)
        fall = np.stack([0.35 * sg, 0 * y - 0.05, 0 * z - 1.0], 1)
        fount = unit(P - V3(0, -0.018, 0.90)) * V3(1, 1, 0.35)
        w = ss(0.70, 0.78, z)[:, None]
        g = unit(crown * w + unit(fall) * (1 - w))
        k = ss(0.915, 0.935, z)[:, None]
        mz = (ss(0.085, 0.045, np.linalg.norm(P - V3(0, -0.27, 0.655), axis=1)))[:, None]
        g = g * (1 - mz) + unit(np.stack([sg * 1.0, 0.5 + 0 * y, (z - 0.65) * 12], 1)) * mz
        return g * (1 - k) + fount * k
    pet.add_fur('head', head, (-.27, -.35, .36), (.27, .28, 1.07), 0.0105, 2700, neck, None, head_mask, head_flow, weight=pet.face_weight, sym=True)

    # ribbon round the knot, with a small bow
    a = np.linspace(0, 2 * math.pi, 12)
    C = np.stack([0.036 * np.cos(a), -0.018 + 0.036 * np.sin(a), 0.924 + 0 * a], 1)
    V, T = sweep(C, np.full(12, 0.0085), 4)
    pet.head_extra.put(V, T, 'band')
    bow = Sdf().add(ell((0, -0.064, 0.924), (0.013, 0.012, 0.014)))
    bow.add2(ell((0.040, -0.064, 0.930), (0.030, 0.013, 0.021), (0, -14, 0)), 0.004)
    bow.sub2(ell((0.050, -0.078, 0.931), (0.014, 0.012, 0.009), (0, -14, 0)), 0.004)
    V, T, N = mesh_sdf(bow, (-.09, -.10, .88), (.09, -.03, .97), 0.006, 150)
    pet.head_extra.put(V, T, 'band', N)

    # ---------------- fringe: loose locks from the band over the brows and eyes
    strands = []
    rng = np.random.default_rng(4)
    rows = [(0.008, 0.884, 0.020, 0.800, 0.026, 0.722, .015, 0.0, .42), (0.022, 0.886, 0.046, 0.795, 0.050, 0.676, .018, 0.0, .36), (0.038, 0.884, 0.078, 0.790, 0.082, 0.660, .020, 0.35, .34),
            (0.058, 0.876, 0.120, 0.780, 0.129, 0.655, .020, 1.0, .37), (0.074, 0.868, 0.158, 0.760, 0.168, 0.640, .021, 1.0, .37), (0.088, 0.852, 0.184, 0.735, 0.196, 0.640, .020, 1.0, .40)]
    for sd in (1, -1):
        for xr, zr, xm, zm, xe, ze, w, col, left in rows:
            j = rng.uniform(-1, 1, 3) * 0.006
            pts = [(xr, zr, -0.008), ((xr + xm) / 2 + .004, (zr + zm) / 2 + .014, .016), (xm + j[0], zm, .026), ((xm + xe) / 2 + j[0] + .004, (zm + ze) / 2, .030), (xe + j[1], ze + j[2] * 1.5, .022)]
            x, z = np.array([p[0] for p in pts]), np.array([p[1] for p in pts])
            P = front(base, np.minimum(x, 0.15), z)[0]
            P = project(base, np.stack([x, P[:, 1], z], 1), 8)
            N = unit(unit(grad(base, P, 0.01)) * V3(0.9, 1, 0.25)) * V3(sd, 1, 1)
            C = P * V3(sd, 1, 1) + N * np.array([p[2] for p in pts])[:, None]
            strands.append((C, w * np.array([0.62, 0.95, 1.0, 0.80, 0.10]), N, left, col, 0.10 * (col > 0.5)))
    add_fringe(pet, 'head', strands, seg=5, n=7)

    # ---------------- ears: long curtains that fall over the shoulders
    en = unit(V3(0.80, -0.55, 0.12))
    ear = locks([([(0.158, -0.040 + dy * .35, 0.778), (0.228 + dx, -0.050 + dy * .8, 0.742), (0.282 + dx, -0.050 + dy, 0.640), (0.306 + dx, -0.050 + dy * 1.1, 0.540), (0.338 + dx, -0.052 + dy * 1.15, ze)],
                  [0.024, 0.036, 0.040, 0.034, 0.003]) for dx, dy, ze in ((-.012, -.078, .475), (.004, -.032, .420), (.012, .014, .445), (.004, .060, .422), (-.014, .100, .478))], 0.010)
    ep = [(0.158, -0.030, 0.785), (0.228, -0.040, 0.740), (0.282, -0.040, 0.640), (0.315, -0.040, 0.530), (0.338, -0.040, 0.430)]

    def ear_mask(P, N, S):
        z, n = P[:, 2], noise3(P, 14, 3)
        return 1.0, 0.85 * ss(0.66, 0.48, z + 0.03 * n), 0.62 + 0.25 * ss(0.75, 0.6, z)
    pet.add_fur('ear_L', ear, (.08, -.20, .36), (.41, .16, .86), 0.0110, 620, (0.158, -0.030, 0.772), 'head', ear_mask, along(ep), mirror='ear_R')

    # ---------------- body: a bell of hair. Two layers of locks, pointed at the ends, the lower one reaches the floor
    zz = [-.1, 0.0, .08, .18, .30, .40, .50, .60, .80]
    rr = [.440, .435, .416, .360, .272, .205, .165, .135, .11]
    yc = lambda z: 0.075 - 0.055 * ss(0.25, 0.60, z)

    def polar(P):
        q = (P[:, 1] - yc(P[:, 2])) * 1.10
        return np.hypot(P[:, 0], q), np.arctan2(q, P[:, 0])

    def body(P):
        z = P[:, 2]
        rho, th = polar(P)
        R = sum(np.interp(z + d, zz, rr) for d in (-.03, 0, .03)) / 3
        d0 = (rho - R) * 0.86
        i, u = comb(th, z, 25, 1.7)
        low = d0 - 0.022 * (1 - np.abs(u) ** 2.0) * ss(0.62, 0.35, z) + 0.007 * rnd(i, 3) * (1 - u ** 4)
        hem = 0.003 + 0.030 * u * u + 0.012 * rnd(i, 9) * (1 - u ** 4)
        d = smax(low, hem - z, 0.008)
        i, u = comb(th, z, 21, 4.1)
        q = (z - (0.150 + 0.110 * rnd(i, 5) * (1 - u ** 4))) / 0.10 - np.abs(u) ** 1.7
        d = np.minimum(d, d0 - (0.010 + 0.027 * (1 - np.abs(u) ** 1.9) - 0.006 * rnd(i, 2) * (1 - u ** 4)) * ss(0.70, 0.42, z) * ss(-0.05, 0.75, q))
        return smax(d, z - 0.660, 0.04)

    def body_mask(P, N, S):
        x, y, z = P.T
        n = noise3(P, 9, 1)
        rho, th = polar(P)
        i, u = comb(th, z, 21, 4.1)
        saddle = ss(-0.02, 0.05, y - 0.03 + 0.05 * (rnd(i, 7) - .5) + 0.02 * n) * ss(0.105, 0.150, z + 0.05 * rnd(i, 5) + 0.015 * n)
        return saddle, 0.35 * saddle * ss(0.30, 0.16, z), 0.66 + 0.05 * n
    pet.add_fur('body', body, (-.50, -.42, -.02), (.50, .54, .70), 0.0140, 3250, (0, 0, 0), None, body_mask,
                lambda P: np.stack([0.25 * P[:, 0], 0.25 * (P[:, 1] - .05), 0 * P[:, 0] - 1.0], 1), weight=lambda P: 0.05 + 0.05 * ss(0.15, -0.10, P[:, 1]))
    pet.empty('a_collar', V3(0, 0.020, 0.440), 'pet_shihtzu', collar_radius(body, 0.440, 0.020))

    # ---------------- legs: under the coat, only the toes look out below the hem
    def paw(nm, x, y, turn, top, piv, tris):
        c = V3(x, y, 0.034)
        d = V3(math.sin(math.radians(turn)), -math.cos(math.radians(turn)), 0)
        s = Sdf().add(tube([top, tuple((V3(*top) + c) / 2 - d * 0.022), tuple(c - d * 0.03)], [0.056, 0.052, 0.042], 14))
        s.add(ell(c, (0.044, 0.050, 0.032), (0, 0, turn)), 0.02)
        side = V3(-d[1], d[0], 0)
        for q in (-0.030, -0.0102, 0.0102, 0.030):
            s.add(ell(c + side * q + d * (0.048 - abs(q) * 0.25) + V3(0, 0, -0.006), (0.0118, 0.026, 0.023), (0, 0, turn)), 0.0035)
        s.clip(lambda P: -P[:, 2], 0.015)
        pts = [top, tuple(c + d * 0.02), tuple(c + d * 0.09)]
        P = np.array([top, tuple(c)])

        def gaps(P):
            q, f = (P - c) @ side, (P - c) @ d
            return 0.55 * np.exp(-((np.abs(np.abs(q) - 0.010) - 0.010) / 0.0035) ** 2) * ss(0.030, 0.050, f) * ss(0.038, 0.030, np.abs(q))
        pet.add_fur(nm + '_L', s, P.min(0) - 0.12, P.max(0) + 0.12, 0.0085, tris, piv, None,
                    lambda P, N, S: (0.0, gaps(P), 0.10 + 0.50 * ss(0.05, 0.11, P[:, 2])), along(pts), mirror=nm + '_R',
                    weight=lambda P: 0.008 + 0.30 * ss(0.075, 0.055, P[:, 2]) * ss(0.0, 0.03, (P - c) @ d))
    paw('arm', 0.085, -0.338, -4, (0.095, -0.150, 0.300), (0.095, -0.150, 0.320), 340)
    paw('leg', 0.306, -0.182, 34, (0.200, -0.020, 0.180), (0.200, 0.000, 0.190), 250)

    # ---------------- tail: a plume that arches up from the back and falls to one side
    fan = []
    for dx, dy, dz, e in ((0, 0, 0, 0), (.055, .020, -.030, .00), (-.050, .045, .012, .07), (.030, -.055, .004, -.03), (.030, .080, -.010, .05), (-.080, -.030, -.010, .12), (.090, -.030, -.060, -.02)):
        fan.append(([(0.060, 0.375, 0.320), (0.170 + dx * .25, 0.440 + dy * .25, 0.470 + dz * .3), (0.310 + dx * .8, 0.410 + dy * .8, 0.590 + dz), (0.445 + dx, 0.340 + dy, 0.545 + dz), (0.520 + dx * 1.05, 0.290 + dy * 1.2, 0.395 + dz + e)],
                    [0.030, 0.041, 0.050, 0.038, 0.002]))
    tl = locks(fan, 0.006)
    tp = fan[0][0]
    pet.add_fur('tail', tl, (-.02, .16, .20), (.68, .62, .70), 0.0140, 640, (0.060, 0.395, 0.340), None,
                lambda P, N, S: (0.95 * ss(0.42, 0.30, P[:, 0] + 0.02 * noise3(P, 12, 4)), 0.0, 0.92), along(tp, 30))

    bake_without(pet, 'head')
    add_shorn(pet, 'head', pet.fur['head']['cut'])
    add_curl(pet, 'head')
    pet.empty('a_hat', V3(0, -0.020, 0.900), 'head')
    pet.empty('a_mouth', V3(0, -0.34, 0.560), 'head')
    return pet, head
