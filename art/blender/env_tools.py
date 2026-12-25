"""Tám dụng cụ -> src/assets/tools.glb. Gốc mỗi món = điểm chạm vào thú.
Blender: phần làm việc hướng +Y (vào thú), người chơi nhìn từ -Y.
Chạy: blender --background --factory-startup --python art/blender/env_tools.py [-- preview]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
from mathutils.bvhtree import BVHTree


def palette():
    return dict(
        pink=mat('tool_pink', '#ff5fa2', 0.28), pinkD=mat('tool_pink_dark', '#e23c86', 0.3), pinkL=mat('tool_pink_light', '#ffb3d0', 0.4),
        white=mat('tool_white', '#fff6f2', 0.35), gold=mat('tool_gold', '#ffc42e', 0.25), purple=mat('tool_purple', '#8d4be8', 0.22),
        purpleD=mat('tool_purple_dark', '#6a32c4', 0.3), silver=mat('tool_silver', '#d9e2ee', 0.22, 0.35), dark=mat('tool_hole', '#5b6b94', 0.6),
        blue=mat('tool_blue', '#2f7df0', 0.28), teal=mat('tool_teal', '#22c1cd', 0.28), tealD=mat('tool_teal_dark', '#0f8f9f', 0.4),
        tan=mat('tool_tan', '#f3b878', 0.45), cream=mat('tool_cream', '#ffe9cf', 0.5), ink=mat('tool_ink', '#4a2b26', 0.3),
        blush=mat('tool_blush', '#ff9a94', 0.5), yellow=mat('tool_sponge_yellow', '#ffd23f', 0.75), yellowD=mat('tool_sponge_hole', '#eda01c', 0.85),
        foam=mat('tool_foam', '#f3f1ff', 0.35), mint=mat('tool_mint', '#46d07f', 0.26), mintD=mat('tool_mint_dark', '#22a35c', 0.35),
        biscuit=mat('tool_biscuit', '#eda553', 0.6), biscuitD=mat('tool_biscuit_dark', '#c9772b', 0.7), icing=mat('tool_icing', '#ffd2dc', 0.35),
    )


def tilt(parts, deg):
    for o in parts:
        xf(o, rot=(deg, 0, 0))


def tweezers(P):
    L = 0.38
    parts = []
    zs = [i / 11 for i in range(12)]
    f = lambda t: 0.018 * (1 - t) + 0.006 + 0.050 * sin(pi * t ** 0.95) ** 1.15
    for s in (-1, 1):
        arm = [(s * f(t), 0, 0.085 + (L - 0.10) * t) for t in zs]
        rad = [(0.0125 + 0.0095 * min(1, t * 2.2), 0.017 + 0.019 * sin(pi * min(1, 0.12 + t * 0.8))) for t in zs]
        parts.append(tube(arm, rad, 10, P['pink'], ref=(1, 0, 0)))
        tip = [(s * (0.0075 + 0.0115 * t), 0, 0.004 + 0.105 * t) for t in (0, 0.35, 0.7, 1)]
        parts.append(tube(tip, [(0.0075, 0.011), (0.0105, 0.015), (0.013, 0.018), (0.014, 0.019)], 8, P['white'], ref=(1, 0, 0)))
        # gân tay cầm
        for k in (0.36, 0.46, 0.56):
            c = Vector((s * (f(k) + 0.0205), 0, 0.085 + (L - 0.10) * k))
            parts.append(ball(0.0085, 8, 5, P['pinkL'], (0.7, 2.6, 0.75), c))
    parts.append(ball(0.041, 16, 10, P['pinkD'], (1.0, 0.95, 1.05), (0, 0, L - 0.004)))
    parts.append(xf(puff(heart2d(20, 0.046), 0.011, 3, P['gold'], back=0), (0, -0.035, L), (90, 0, 0)))
    tilt(parts, 27)
    return join('tool_tweezers', parts)


def superball(sx, sy, sz, e=0.42, seg=26, rings=14, m=None):
    """Khối vuông tròn (superellipsoid)."""
    sg = lambda v: math.copysign(abs(v) ** e, v)
    verts, faces = [(0, 0, -sz)], []
    for i in range(1, rings):
        a = -pi / 2 + pi * i / rings
        for k in range(seg):
            b = 2 * pi * k / seg
            verts.append((sx * sg(cos(a)) * sg(cos(b)), sy * sg(cos(a)) * sg(sin(b)), sz * sg(sin(a))))
    verts.append((0, 0, sz))
    top = len(verts) - 1
    r = lambda i, k: 1 + (i - 1) * seg + k % seg
    for k in range(seg):
        faces.append((0, r(1, k + 1), r(1, k)))
        faces.append((top, r(rings - 1, k), r(rings - 1, k + 1)))
        for i in range(1, rings - 1):
            faces.append((r(i, k), r(i, k + 1), r(i + 1, k + 1), r(i + 1, k)))
    return obj('superball', verts, faces, m)


def on_surface(o, origin, direction):
    bvh = BVHTree.FromPolygons([v.co[:] for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
    hit = bvh.ray_cast(Vector(origin), Vector(direction))
    return hit[0], hit[1]


def sponge(P):
    parts = []
    # trục dày của superball là Z cục bộ -> xoay cho mặt lớn hướng về người chơi
    noise.seed_set(1798141829)                       # Blender gieo noise theo đồng hồ: không khoá thì mỗi lần chạy ra một miếng khác
    b = superball(0.175, 0.125, 0.075, 0.44, 28, 14, P['yellow'])
    for v in b.data.vertices:  # eo nhẹ + méo cho mềm
        v.co.y *= 1 - 0.10 * (1 - min(1, abs(v.co.x) / 0.13)) ** 1.0
        v.co += noise.noise_vector(v.co * 14) * 0.006
    xf(b, rot=(90, 0, 0))
    parts.append(b)
    rnd = random.Random(5)
    holes = [(-0.115, -0.055, .017), (-0.06, 0.03, .024), (-0.125, 0.055, .012), (0.0, -0.05, .015), (0.045, 0.045, .014), (0.105, -0.04, .022),
             (0.125, 0.05, .014), (-0.03, -0.085, .009), (0.055, -0.005, .009), (-0.09, -0.01, .008), (0.0, 0.082, .010), (0.07, -0.085, .009)]
    for x, z, r in holes:
        p, n = on_surface(b, (x, -1, z), (0, 1, 0))
        h = dome(r, 10, 2, P['yellowD'], (1, rnd.uniform(.75, 1.1), 0.18), sink=1.2)
        xm(h, frame(p - n * r * 0.02, n))
        parts.append(h)
    for x, y, r in ((-0.10, 0.012, .013), (0.02, -0.018, .016), (0.10, 0.02, .011)):
        for sgn in (1, -1):
            p, n = on_surface(b, (x, y, sgn), (0, 0, -sgn))
            h = dome(r, 8, 2, P['yellowD'], (1, .85, 0.18), sink=1.2)
            xm(h, frame(p, n))
            parts.append(h)
    # bọt bám
    for x, y, z, r in ((-0.155, -0.075, 0.115, .042), (-0.105, -0.09, 0.135, .034), (-0.175, -0.10, 0.07, .028), (0.165, -0.07, -0.095, .036), (0.12, -0.10, -0.118, .026)):
        parts.append(ball(r, 12, 8, P['foam'], (1, 1, .94), (x, y, z)))
    for o in parts:
        xf(o, (0, -0.072, 0), (12, 0, 0))
    return join('tool_sponge', parts)


def shower(P):
    n = Vector((0, cos(radians(38)), -sin(radians(38))))   # hướng tia nước
    up = Vector((0, 0, 1))
    parts = []
    # đầu sen dựng dọc +Z cục bộ = hướng nước
    head = lathe([(0, -0.082)] + arc(0.030, -0.052, 0.030, -80, -50, 2) + [(0.074, -0.056), (0.106, -0.036), (0.122, -0.012), (0.124, 0.004), (0.118, 0.014), (0.108, 0.016)], 28, P['purple'])
    parts.append(head)
    parts.append(lathe([(0.108, 0.010), (0.108, 0.019), (0.100, 0.024), (0, 0.028)], 28, P['silver']))
    parts.append(tube([(0.118 * cos(2 * pi * i / 24), 0.118 * sin(2 * pi * i / 24), 0.010) for i in range(24)], 0.0095, 6, P['purpleD'], closed=True))
    for ring, r in ((1, 0), (6, 0.036), (12, 0.073)):
        for i in range(ring):
            a = 2 * pi * i / ring + ring
            d = lathe([(0, 0.0015), (0.0085, 0.0)][::-1], 6, P['dark'])
            xf(d, (r * cos(a), r * sin(a), 0.0295 - r * 0.03))
            parts.append(d)
    M = frame(-n * 0.125, n, up)
    for o in parts:
        xm(o, M)
    # cổ và tay cầm: từ sau đầu sen vòng lên về phía người chơi
    base = -n * 0.125 - n * 0.060
    d = Vector((0, -sin(radians(30)), cos(radians(30))))
    neck = bez(base, base - n * 0.055, base - n * 0.055 + d * 0.02, base - n * 0.045 + d * 0.075, 7)
    parts.append(tube(neck, [0.030, 0.028, 0.025, 0.023, 0.022, 0.022, 0.022, 0.022], 12, P['silver'], cap=False))
    e = neck[-1]
    grip = [e + d * t for t in (0, 0.012, 0.05, 0.10, 0.15, 0.185, 0.196)]
    parts.append(tube(grip, [0.027, 0.033, 0.034, 0.031, 0.034, 0.033, 0.027], 14, P['pink']))
    for t in (0.075, 0.100, 0.125):
        c = e + d * t
        parts.append(xm(lathe(arc(0.029, 0, 0.0075, -90, 90, 3), 14, P['pinkL']), frame(c, d)))
    hose = bez(grip[-1], grip[-1] + d * 0.05, grip[-1] + d * 0.075 + Vector((0.0, -0.02, 0)), grip[-1] + d * 0.09 + Vector((0.0, -0.045, 0)), 5)
    parts.append(tube(hose, 0.0175, 10, P['blue']))
    o = join('tool_shower', parts)
    empty('a_shower_nozzle', -n * 0.10, o)
    return o


def dryer(P):
    n = Vector((0, cos(radians(16)), -sin(radians(16))))
    parts = []
    # trục cục bộ: +Z = hướng gió, +Y = lên
    parts.append(ball(0.118, 20, 12, P['tan'], (1.08, 0.98, 1.0)))
    parts.append(lathe([(0.082, 0.070), (0.086, 0.088), (0.078, 0.105), (0.074, 0.125), (0.082, 0.150), (0.094, 0.166), (0.098, 0.176), (0.094, 0.184), (0.082, 0.184), (0.076, 0.172)], 18, P['teal']))
    parts.append(lathe([(0.079, 0.172), (0, 0.176)], 20, P['tealD']))
    for i in range(9):
        a = 2 * pi * i / 9
        parts.append(dome(0.0095, 6, 2, P['teal'], (1, 1, .6), (0.054 * cos(a), 0.054 * sin(a), 0.177)))
    parts.append(dome(0.022, 10, 3, P['teal'], (1, 1, .5), (0, 0, 0.176)))
    # tai
    for s in (-1, 1):
        ear = puff([(-0.052, 0), (-0.046, 0.030), (-0.028, 0.072), (-0.012, 0.096), (0.0, 0.101), (0.012, 0.096), (0.028, 0.072), (0.046, 0.030), (0.052, 0), (0, -0.016)], 0.026, 3, P['tan'])
        inn = puff([(-0.032, 0.008), (-0.026, 0.030), (-0.012, 0.058), (0, 0.068), (0.012, 0.058), (0.026, 0.030), (0.032, 0.008), (0, -0.004)], 0.030, 2, P['blush'], back=0)
        xf(inn, (0, 0.006, 0))
        for o in (ear, inn):
            # mặt trước tai hướng về -Z cục bộ (người chơi)
            xf(o, (0, 0, 0), (0, 180, 0))
            xf(o, (s * 0.070, 0.074, 0.004), (0, 0, -s * 24))
            parts.append(o)
    # mặt mèo ở phía người chơi (-Z cục bộ)
    body = parts[0]

    def stick(o, x, y, lift=0.0):
        p, nn = on_surface(body, (x, y, -1), (0, 0, 1))
        xm(o, frame(p + nn * lift, nn, (0, 1, 0)))
        parts.append(o)
    for s in (-1, 1):
        stick(dome(0.0185, 14, 4, P['ink'], (0.85, 1.12, 0.5), sink=.5), s * 0.050, 0.012, 0.000)
        stick(dome(0.0062, 8, 2, P['white'], (1, 1, .6)), s * 0.050 - 0.005, 0.021, 0.0085)
        stick(dome(0.019, 10, 2, P['blush'], (1.15, 0.72, 0.16), sink=1.0), s * 0.082, -0.024, 0.0)
    muz = dome(0.041, 16, 4, P['cream'], (1.25, 0.85, 0.42), sink=.4)
    stick(muz, 0, -0.030, 0.0)
    nose = puff([(-0.013, 0.008), (0, 0.0105), (0.013, 0.008), (0.010, -0.002), (0, -0.010), (-0.010, -0.002)], 0.007, 2, P['pinkD'])
    stick(nose, 0, -0.016, 0.0165)
    for s in (-1, 1):
        w = [(s * 0.001, -0.026, 0), (s * 0.006, -0.036, 0), (s * 0.015, -0.038, 0), (s * 0.022, -0.031, 0)]
        pts = []
        bvh = BVHTree.FromPolygons([v.co[:] for v in muz.data.vertices], [q.vertices[:] for q in muz.data.polygons])
        for x, y, _ in w:
            h = bvh.ray_cast(Vector((x, y - 0.006, -1)), Vector((0, 0, 1)))[0]
            pts.append(h if h else Vector((x, y - 0.006, -0.12)))
        parts.append(tube(pts, 0.0030, 5, P['ink'], round_cap=1))
    # tay cầm xanh hướng xuống, hơi về phía người chơi
    hd = Vector((0, -0.95, -0.22)).normalized()
    h0 = Vector((0, -0.085, 0.004))
    parts.append(xm(lathe([(0.038, 0.0), (0.050, 0.010), (0.050, 0.026), (0.040, 0.034)], 16, P['teal']), frame(h0 + hd * 0.012, hd, (0, 0, 1))))
    g = [h0 + hd * t for t in (0.03, 0.07, 0.12, 0.17, 0.205, 0.218)]
    parts.append(tube(g, [0.034, 0.036, 0.034, 0.038, 0.038, 0.031], 12, P['blue']))
    parts.append(xm(rbox((0.026, 0.060, 0.020), 0.0085, 1, P['gold']), frame(h0 + hd * 0.085 + Vector((0, 0.0, -0.036)), (0, 0, -1), -hd)))
    M = frame(-n * 0.275, n, (0, 0, 1))
    for o in parts:
        xm(o, M)
    o = join('tool_dryer', parts)
    empty('a_dryer_nozzle', -n * 0.095, o)
    return o


def strip(L, W, T, m, seg=18, bend=0.0, cross=8):
    """Dải băng bo tròn hai đầu, cong quanh trục ngang; mặt ngoài +Z."""
    out = []
    n = seg
    r = W / 2
    pts = []
    for i in range(n + 1):
        a = -pi / 2 + pi * i / n
        pts.append((L / 2 - r + r * cos(a), r * sin(a)))
    for i in range(n + 1):
        a = pi / 2 + pi * i / n
        pts.append((-L / 2 + r + r * cos(a), r * sin(a)))
    return pts


def bandage_shape(P, L, W, T, bend, dots=True, heart=0.075, rings=3, capseg=7, pad=True, cols=9):
    """Miếng băng cong nhẹ; mặt ngoài +Z, mặt dính ở z = 0."""
    parts = []
    bow = lambda x: -bend * (x / (L / 2)) ** 2

    def pill(l, w, t, z0, m, nx):
        verts, faces = [], []
        sect = [(-1.0, 0.0), (-0.985, 0.55), (-0.90, 0.92), (-0.5, 1.0), (0.5, 1.0), (0.90, 0.92), (0.985, 0.55), (1.0, 0.0)]
        r = w / 2
        xs = []
        for i in range(capseg):
            xs.append(-l / 2 + r * (1 - cos(pi / 2 * i / capseg)))
        for i in range(nx + 1):
            xs.append(-l / 2 + r + (l - 2 * r) * i / nx)
        for i in range(capseg - 1, -1, -1):
            xs.append(l / 2 - r * (1 - cos(pi / 2 * i / capseg)))
        for x in xs:
            e = max(0.0, abs(x) - (l / 2 - r))
            hw = max(0.0015, math.sqrt(max(0, r * r - e * e)))
            q = min(1, hw / (r * 0.35)) ** 0.5
            for a, b in sect:
                verts.append((x, a * hw, z0 + bow(x) + b * t * q))
        k = len(sect)
        for i in range(len(xs) - 1):
            for j in range(k - 1):
                faces.append((i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1))
            faces.append((i * k + k - 1, (i + 1) * k + k - 1, (i + 1) * k, i * k))
        o = obj('pill', verts, faces, m)
        return fix_normals(o)
    parts.append(pill(L, W, T, 0, P['pink'], cols))
    if pad:
        parts.append(pill(L * 0.40, W * 0.92, T * 0.55, T * 0.75, P['pinkL'], 3))
    if dots:
        for s in (-1, 1):
            for i in range(3):
                for j in (-1, 0, 1):
                    if i == 2 and j == 0:
                        pass
                    x = s * (L * 0.255 + i * W * 0.25)
                    y = j * W * 0.26
                    if abs(x) > L / 2 - W * 0.12 or (i == 2 and j != 0):
                        continue
                    d = lathe([(W * 0.055, 0), (0, 0.0008)], 6, P['pinkD'])
                    parts.append(xf(d, (x, y, bow(x) + T * 1.005), (0, 2 * bend * x / (L / 2) ** 2 * 57.3, 0)))
    if heart:
        parts.append(xf(puff(heart2d(22, heart), T * 0.75, rings, P['gold'], back=0), (0, 0, T * 1.22 + bow(0))))
    return parts


def bandage(P):
    parts = bandage_shape(P, 0.40, 0.135, 0.026, 0.022, heart=0.088)
    for o in parts:
        xf(o, (0, 0, 0.0), (90, 0, 0))     # mặt ngoài -> -Y (người chơi)
        xf(o, (0, 0, 0), (0, -14, 0))
    return join('tool_bandage', parts)


def brush(P):
    parts = []
    # trục cục bộ: +Z = vào thú; tay cầm theo +Y
    R = 0.122
    parts.append(lathe([(0, -0.056), (0.045, -0.053), (0.085, -0.043), (0.112, -0.024), (R, -0.004), (R - 0.004, 0.010), (0.108, 0.016)], 28, P['mint']))
    parts.append(lathe([(0.110, 0.012), (0.104, 0.020), (0.060, 0.027), (0, 0.030)], 24, P['white']))
    parts.append(conform(xf(paw(P['pinkL'], 0.150, 0.095, 2, 12), rot=(0, 180, 0)), parts[0], (0, 0, -1)))
    for ring, r in ((1, 0), (6, 0.040), (12, 0.080)):
        for i in range(ring):
            a = 2 * pi * i / ring + 0.2 * ring
            x, y = r * cos(a), r * sin(a)
            lean = 0.12 * r / 0.08
            tip = Vector((x + cos(a) * lean * 0.09, y + sin(a) * lean * 0.09, 0.088 - r * 0.05))
            parts.append(tube([(x, y, 0.024 - r * 0.05), tip], [(0.0085, 0.0085), (0.0072, 0.0072)], 6, P['blue'], round_cap=1))
    grip = [(0, 0.105, -0.012), (0, 0.14, -0.018), (0, 0.18, -0.022), (0, 0.235, -0.026), (0, 0.285, -0.030), (0, 0.305, -0.031)]
    parts.append(tube(grip, [(0.021, 0.034), (0.018, 0.024), (0.019, 0.025), (0.023, 0.032), (0.021, 0.029), (0.015, 0.020)], 14, P['mint'], ref=(0, 0, 1)))
    parts.append(xm(lathe([(0.027, -0.012), (0.034, -0.006), (0.034, 0.006), (0.027, 0.012)], 14, P['mintD']), Matrix.Translation((0, 0.142, -0.018)) @ Matrix.Rotation(radians(-90), 4, 'X') @ Matrix.Diagonal((0.86, 0.66, 1, 1))))
    # nghiêng: tay cầm lên và về phía người chơi
    zdir = Vector((0, cos(radians(22)), -sin(radians(22))))
    M = frame((0, 0, 0), zdir, (0, 0, 1)) @ Matrix.Translation((0, 0, -0.088))
    for o in parts:
        xm(o, M)
    return join('tool_brush', parts)


def scrubber(P):
    """Bàn chải cọ: lưng bầu dục xanh lá non, núm tròn để nắm, hai hàng túm lông xanh dương to khít nhau, bọt bám (ref/3.jpg)."""
    g, gl = mat('scrub_green', '#5fbf1c', 0.26), mat('scrub_lime', '#b4ea4a', 0.28)
    b1, b2 = mat('scrub_blue', '#1f5fe0', 0.4), mat('scrub_blue_light', '#4c9dff', 0.4)
    A, B, L = 0.150, 0.104, 0.112
    # trục cục bộ: +Z = lông vào thú, -Z = núm về phía người chơi, X = chiều dài
    parts = [xf(lathe([(0, -.046), (.50, -.043), (.80, -.034), (.95, -.018), (1.0, 0), (.97, .012), (.80, .016)], 28, g), scale=(A, B, 1)),
             tube([(A * .99 * cos(2 * pi * i / 28), B * .99 * sin(2 * pi * i / 28), .008) for i in range(28)], .0105, 5, gl, closed=True)]

    def oval(k, n, off=0.0):                          # n điểm cách đều theo chiều dài cung
        q = [(A * k * cos(2 * pi * i / 400), B * k * sin(2 * pi * i / 400)) for i in range(400)]
        s = [0]
        for i in range(400):
            s.append(s[-1] + math.dist(q[i], q[(i + 1) % 400]))
        out, i = [], 0
        for t in range(n):
            while s[i] < s[-1] * ((t + off) / n):
                i += 1
            out.append(q[i % 400])
        return out
    for n, k, lean, seg, r in ((16, .86, .034, 7, .0205), (8, .44, .010, 5, .0225)):
        for i, (x, y) in enumerate(oval(k, n, .25)):
            d = Vector((x / A ** 2, y / B ** 2, 0)).normalized() * lean + Vector((0, 0, L - .010 - .007 * (i % 2)))
            o = lathe([(.80, 0), (1.0, .55), (1.10, .93), (.82, 1.0), (0, .97)], seg, b2 if i % 2 else b1)
            parts.append(xm(o, frame((x, y, .008), d, (1, 0, 0)) @ Matrix.Diagonal((r, r, d.length, 1))))
    # núm tròn, cổ thắt có vòng lá non
    parts.append(lathe([(0, -.152), (.030, -.148), (.050, -.134), (.059, -.112), (.052, -.090), (.036, -.072), (.034, -.058), (.048, -.040)], 18, g))
    parts.append(xf(lathe(arc(.036, 0, .0095, -90, 90, 3), 16, gl), (0, 0, -.066)))
    parts.append(xf(lathe([(1, 0), (.7, .0016), (0, .002)], 12, gl), (0, 0, -.1515), (180, 0, 0), (.021, .021, 1)))
    for v in parts[-1].data.vertices:                # chấm lá non ôm đỉnh núm
        v.co.z += 5.0 * (v.co.x ** 2 + v.co.y ** 2)
    for x, y, z, r in ((-.128, .060, -.018, .034), (-.090, .092, -.006, .025), (.128, -.062, -.012, .028)):
        parts.append(ball(r, 10, 7, P['foam'], (1, 1, .94), (x, y, z)))
    # nghiêng: núm ngửa lên phía người chơi, hàng lông dưới lộ ra; trục dài hơi chéo
    zdir = Vector((0, cos(radians(38)), -sin(radians(38))))
    F = frame((0, 0, 0), zdir, (0, 0, 1)) @ Matrix.Rotation(radians(192), 4, 'Z') @ Matrix.Translation((0, 0, -L))
    for o in parts:
        xm(o, F)
    return join('tool_scrubber', parts)


def bone2d(L=0.34, w=0.082, k=0.062, n=9):
    """Viền xương: hai đầu mỗi đầu hai cục tròn bán kính k."""
    pts = []
    cx, cy = L / 2 - k, k * 0.80
    def arcp(ax, ay, a0, a1):
        for i in range(n + 1):
            a = radians(a0 + (a1 - a0) * i / n)
            pts.append((ax + k * cos(a), ay + k * sin(a)))
    arcp(cx, -cy, -148, 48)
    arcp(cx, cy, -48, 148)
    pts.extend([(L * 0.10, w * 0.47), (0, w * 0.45), (-L * 0.10, w * 0.47)])
    arcp(-cx, cy, 32, 228)
    arcp(-cx, -cy, 132, 328)
    pts.extend([(-L * 0.10, -w * 0.47), (0, -w * 0.45), (L * 0.10, -w * 0.47)])
    return pts


def fat2d(pts, depth, bevel, seg, m, name='fat'):
    """Hình 2D dày, cạnh bo tròn; nằm trong XY, tâm dày ở z = 0."""
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions = '2D'
    c.fill_mode = 'BOTH'
    s = c.splines.new('POLY')
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (q[0], q[1], 0, 1)
    s.use_cyclic_u = True
    c.extrude = depth / 2 - bevel
    c.bevel_depth = bevel
    c.bevel_resolution = seg
    c.offset = -bevel
    o = bpy.data.objects.new(name, c)
    bpy.context.scene.collection.objects.link(o)
    select_only([o])
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.view_layer.objects.active
    o.data.materials.clear()
    if m:
        o.data.materials.append(m)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()
    return o


def treat(P):
    parts = [fat2d(bone2d(0.36, 0.086, 0.064, 10), 0.068, 0.028, 3, P['biscuit'])]
    ic = fat2d(bone2d(0.292, 0.050, 0.046, 9), 0.020, 0.008, 1, P['icing'])
    parts.append(xf(ic, (0, 0, 0.034)))
    for x, y in ((-0.045, 0.0), (0.0, 0.0), (0.045, 0.0)):
        parts.append(ball(0.0085, 8, 4, P['biscuitD'], (1, 1, .5), (x, y, 0.045)))
    parts.append(xf(puff(heart2d(18, 0.040), 0.010, 3, P['pinkD'], back=0), (-0.118, 0.0, 0.044), (0, 0, 0)))
    parts.append(xf(puff(heart2d(18, 0.040), 0.010, 3, P['pinkD'], back=0), (0.118, 0.0, 0.044), (0, 0, 0)))
    for o in parts:
        xf(o, rot=(90, 0, 0))                  # mặt kem hướng người chơi
        xf(o, (0, -0.036, 0.0), (0, -18, 0))
    return join('tool_treat', parts)


def build():
    P = palette()
    objs = [f(P) for f in (tweezers, sponge, shower, dryer, bandage, brush, treat, scrubber)]
    for o in objs:
        weighted_normals(o)
    return objs


def studio(world_strength=0.55):
    world('#fff1ea', world_strength)
    area((-1.6, -2.4, 2.6), (0, 0, 0), 1.6, 95, '#fff3e4', 'key')
    area((2.2, -1.6, 1.0), (0, 0, 0), 1.6, 38, '#ffd9ea', 'fill')
    area((0.4, 2.2, 1.8), (0, 0, 0), 1.2, 70, '#dff0ff', 'rim')


def sheet(objs, path, yaw=0, step=0.5, cols=4, pitch=8):
    """Bày các món theo lưới rồi chụp một tấm."""
    rows = math.ceil(len(objs) / cols)
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = o not in objs
    keep = []
    for i, o in enumerate(objs):
        keep.append((o, o.location.copy(), o.rotation_euler.copy()))
        o.rotation_euler = (radians(pitch), 0, radians(yaw))
        R3 = o.rotation_euler.to_matrix()
        pts = [R3 @ v.co for v in o.data.vertices]
        c = [(min(p[k] for p in pts) + max(p[k] for p in pts)) / 2 for k in range(3)]
        o.location = ((i % cols - (cols - 1) / 2) * step - c[0], -c[1], ((rows - 1) / 2 - i // cols) * step - c[2])
    cam = camera((0, -6, 0), (0, 0, 0), ortho=max(cols, rows) * step)
    cycles(48, (330 * cols, 330 * rows))
    render(path)
    for o, l, r in keep:
        o.location, o.rotation_euler = l, r
    bpy.data.objects.remove(cam)


if __name__ == '__main__':
    reset()
    objs = build()
    check_normals(objs)
    export(os.path.join(ASSETS, 'tools.glb'), objs)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'art', 'env_tools.blend'))
    if 'preview' in sys.argv:
        studio()
        sheet(objs, os.path.join(RENDERS, 'env_tools_front.png'))
        sheet(objs, os.path.join(RENDERS, 'env_tools_34.png'), yaw=130, pitch=10)
