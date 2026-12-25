"""Vết bẩn, đồ nhỏ, phụ kiện -> src/assets/props.glb. Gốc = điểm gắn; Blender +Z (game +Y) hướng ra khỏi da.
Món dán lên da: nhìn từ ngoài vào, "phía trên" của hình là +Y Blender. Món đứng (tim, sao, vịt, mũ): mặt trước là -Y Blender.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
import env_tools as T


def chaikin(pts, k=1):
    for _ in range(k):
        out = []
        for a, b in zip(pts, pts[1:] + pts[:1]):
            out += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        pts = out
    return pts


def thorn():
    body, tip, g = mat('prop_thorn', '#b4502f', 0.45), mat('prop_thorn_tip', '#ffdca6', 0.4), mat('prop_thorn_base', '#6fb345', 0.55)
    p = bez((0, 0, 0.0), (0, 0, 0.06), (0, 0.010, 0.10), (0, 0.048, 0.150), 7)
    a = tube(p[:6], [0.030, 0.0265, 0.023, 0.0195, 0.016, 0.0125], 12, body, round_cap=1)
    b = tube(p[5:], [0.0128, 0.0085, 0.0035], 10, tip, round_cap=1)
    c = lathe([(0.018, -0.012), (0.040, -0.004), (0.043, 0.010), (0.034, 0.024), (0.022, 0.030)], 14, g)
    d = tube(bez((0.026, 0, 0.012), (0.05, 0, 0.02), (0.058, 0, 0.035), (0.062, 0, 0.060), 4), [0.012, 0.010, 0.008, 0.005, 0.002], 8, body, round_cap=1)
    return join('thorn', [a, b, c, d])


def leaf():
    m, v = mat('prop_leaf', '#74c93a', 0.45), mat('prop_leaf_vein', '#c6ef7e', 0.5)
    o2 = []
    for i in range(13):
        t = i / 12
        o2.append((0.052 * sin(pi * t ** 0.8) ** 0.85, -0.095 + 0.19 * t))
    out = o2 + [(-x, y) for x, y in o2[-2:0:-1]]
    a = puff(out, 0.012, 3, m)
    curve = lambda x, y: 0.045 + 0.030 * cos((y + 0.02) * 14) - 3.4 * x * x * 0.8
    top = lambda x, y: (T.on_surface(a, (x, y, 1), (0, 0, -1))[0] or Vector((x, y, 0.0)))
    vein = [(0, -0.135, 0.0)] + [top(0, y) for y in (-0.092, -0.045, 0, 0.045, 0.078)]
    parts = [a, tube(vein, [0.0065, 0.006, 0.0055, 0.005, 0.004, 0.002], 6, v, round_cap=1)]
    for y in (-0.045, 0.0, 0.040):
        for s in (-1, 1):
            w = 0.030 - 0.10 * abs(y + 0.01)
            parts.append(tube([top(0, y), top(s * w * .5, y + 0.012), top(s * w, y + 0.027)], [0.0036, 0.0028, 0.0012], 5, v, round_cap=0))
    o = join('leaf', parts)
    for p in o.data.vertices:
        p.co.z += curve(p.co.x, p.co.y) - 0.03
    return xf(o, (0, 0, 0.0), (0, 0, -28))


def burr():
    b, s = mat('prop_burr', '#8a5a2c', 0.7), mat('prop_burr_spike', '#c99544', 0.55)
    parts = [ball(0.050, 14, 9, b, (1, 1, .92), (0, 0, 0.040))]
    N = 34
    for i in range(N):
        z = 1 - 2 * (i + .5) / N
        if z < -0.62:
            continue
        a = i * 2.39996
        r = math.sqrt(1 - z * z)
        d = Vector((r * cos(a), r * sin(a), z))
        side = d.cross(Vector((0, 0, 1))).normalized() * 0.006
        c = Vector((0, 0, 0.040))
        parts.append(tube([c + d * 0.046, c + d * 0.068 + side * 0.4, c + d * 0.082 + side * 1.6], [0.0100, 0.0062, 0.0020], 5, s, cap=False))
    return join('burr', parts)


def flea():
    b, l = mat('prop_flea', '#7a4a9e', 0.3), mat('prop_flea_leg', '#4d2b69', 0.4)
    belly, w, k = mat('prop_flea_band', '#b98ae0', 0.35), mat('prop_white', '#ffffff', 0.2), mat('prop_ink', '#2b1a33', 0.25)
    pk = mat('prop_blush', '#ff8fa8', 0.5)
    body = ball(0.058, 16, 8, b, (1, 1.08, 0.80), (0, 0, 0.040))
    parts = [body]
    for s in (-1, 1):
        for y, dy in ((0.028, 0.030), (0.0, 0.0), (-0.030, -0.028)):
            parts.append(tube([(s * 0.045, y, 0.030), (s * 0.070, y + dy * .5, 0.046), (s * 0.088, y + dy * 1.1, 0.012)], [0.0085, 0.0075, 0.0060], 5, l, cap=False))
        parts.append(tube(bez((s * 0.016, 0.050, 0.055), (s * 0.02, 0.075, 0.07), (s * 0.03, 0.088, 0.07), (s * 0.040, 0.092, 0.066), 2), 0.0042, 4, l, cap=False))
        parts.append(ball(0.0095, 7, 4, belly, loc=(s * 0.040, 0.093, 0.066)))
        p, n = T.on_surface(body, (s * 0.022, 0.018, 1), (0, 0, -1))
        parts.append(xm(dome(0.0215, 10, 2, w, (1, 1.12, .65)), frame(p, (n + Vector((0, 0, 1))).normalized())))
        parts.append(xm(dome(0.0125, 8, 2, k, (1, 1.15, .6)), frame(p + Vector((-s * 0.003, -0.001, 0.0105)), (n * .4 + Vector((0, 0, 1))).normalized())))
        parts.append(dome(0.0040, 5, 1, w, loc=p + Vector((-s * 0.003 - 0.004, 0.006, 0.0165))))
        p, n = T.on_surface(body, (s * 0.036, -0.012, 1), (0, 0, -1))
        parts.append(xm(dome(0.0085, 7, 1, pk, (1.2, .8, .2), sink=1), frame(p, n)))
    pts = []
    for x, y in ((-0.012, -0.012), (-0.006, -0.0185), (0.006, -0.0185), (0.012, -0.012)):
        p, n = T.on_surface(body, (x, y, 1), (0, 0, -1))
        pts.append(p + n * 0.001)
    parts.append(tube(pts, 0.0028, 4, k, round_cap=0))
    return join('flea', parts)


def plaster(P):
    parts = T.bandage_shape(P, 0.215, 0.082, 0.020, 0.022, heart=0.052, rings=3, capseg=6, cols=6)
    for o in parts:
        xf(o, (0, 0, 0.034), (0, 0, 24))
    return join('plaster', parts)


def skin_pad(outline, h, m, z=0.006, foot=0.014, rings=4, power=.85, drape=0.0):
    """Mảng phồng sát da: mép ở sát chân lông nên lông tự che, không thành cái đĩa đặt trên lông. drape: mép rủ theo thân cong."""
    n = len(outline)
    o = puff(outline, h, rings, m, back=0, power=power)
    vs = [tuple(v.co) for v in o.data.vertices]
    fs = [tuple(p.vertices) for p in o.data.polygons]
    base = len(vs)
    vs += [(x * .93, y * .93, -foot) for x, y, _ in vs[:n]]
    fs += [(base + k, base + (k + 1) % n, (k + 1) % n, k) for k in range(n)]
    bpy.data.objects.remove(o)
    o = obj('pad', [(x, y, zz + z - drape * (x * x + y * y)) for x, y, zz in vs], fs, m)
    return o


def scratch():
    """Vết xước nhẹ: ba vạch mảnh song song chéo trên da hồng nhạt. Nhỏ và nhạt hơn `cut` (một vết dích dắc to, đậm)."""
    skin, red, lt = mat('prop_scratch_skin', '#ffcfcd', 0.6), mat('prop_scratch', '#ff4f73', 0.4), mat('prop_scratch_light', '#ffa3b2', 0.5)
    out = []
    for i in range(24):
        a = 2 * pi * i / 24
        f = 1 + 0.045 * cos(3 * a + 1.2) + 0.03 * cos(5 * a)
        out.append((0.086 * f * cos(a), 0.074 * f * sin(a)))
    base = skin_pad(out, 0.046, skin, z=0.004, foot=0.020, power=.95, drape=1.3)
    parts = [base]
    d = Vector((cos(radians(58)), sin(radians(58)), 0))
    nrm = Vector((-d.y, d.x, 0))
    for off, L, sh in ((-0.034, 0.036, -0.004), (0.0, 0.050, 0.0), (0.034, 0.036, 0.004)):
        pts = []
        for i in range(7):
            t = -1 + 2 * i / 6
            q = d * (L * t + sh) - nrm * (off + 0.006 * (1 - t * t))
            pts.append(T.on_surface(base, (q.x, q.y, 1), (0, 0, -1)))
        w = [max(0.0, 1 - (-1 + 2 * i / 6) ** 2) ** .7 for i in range(7)]
        # viền hồng bẹt rộng, vạch đỏ hồng gọn nằm trên
        parts.append(tube([p + n * .0004 for p, n in pts], [(.0040 + .0085 * k, .0030 + .0020 * k) for k in w], 5, lt, ref=nrm, round_cap=1))
        parts.append(tube([p + n * .0032 for p, n in pts], [(.0014 + .0056 * k, .0016 + .0024 * k) for k in w], 5, red, ref=nrm, round_cap=1))
    return join('scratch', parts)


def goo():
    """Mảng kẹo nhầy hồng: thân dày bo mép, sáu múi chảy đầu tròn, giữa vuốt thành chóp mềm (ref/4.jpg). Hồng nhạt ở mép mỏng, đậm
    ở chỗ dày, có bọt khí cho cảm giác trong. Không có khối rời: code kéo scale.y tới 4 lần thì thành cục kẹo vuốt lên."""
    thin, mid = mat('prop_goo_light', '#ff86c6', 0.08), mat('prop_goo', '#ff4fa9', 0.08)
    w, bub = mat('prop_white', '#ffffff', 0.2), mat('prop_goo_bubble', '#ffb4dd', 0.12)
    # tay: góc, khoảng cách tâm đầu giọt, bán kính đầu giọt
    arms = [(8, .072, .0290), (66, .054, .0290), (136, .074, .0300), (204, .058, .0290), (262, .090, .0235), (314, .068, .0260)]
    dist = lambda a, b: abs((a - b + 180) % 360 - 180)

    def raw(a):
        best = .067
        for c, d, q in arms:
            t = d * sin(radians(min(90, dist(a, c))))
            if t < q:
                best = max(best, d * cos(radians(dist(a, c))) + math.sqrt(q * q - t * t))
        return best
    R = lambda a: sum(raw(a + k) for k in range(-3, 4)) / 7          # vuốt mềm khe giữa hai tay
    angs = [360 * i / 56 for i in range(56)]
    us = [0, .18, .40, .62, .82, .95, 1.0]
    rim = [Vector((R(a) * cos(radians(a)), R(a) * sin(radians(a)))) for a in angs]
    drape = lambda r: -1.2 * r * r

    def edge(p):                                     # khoảng cách tới viền
        out = 9
        for i, a in enumerate(rim):
            b = rim[(i + 1) % len(rim)]
            t = max(0, min(1, (p - a).dot(b - a) / (b - a).length_squared))
            out = min(out, (p - a - (b - a) * t).length)
        return out

    def z(x, y):                                     # gối phồng theo khoảng cách tới viền nên không nổi gân dọc tay
        r, e = math.hypot(x, y), min(1, edge(Vector((x, y))) / .034)
        return .048 * math.sqrt(1 - (1 - e) ** 2.6) + .040 * math.exp(-(r / .040) ** 2.4) + drape(r)
    verts, faces, band = [(0, 0, z(0, 0))], [], []
    n = len(angs)
    for u in us[1:]:
        for a in angs:
            rr = R(a) * u
            verts.append((rr * cos(radians(a)), rr * sin(radians(a)), z(rr * cos(radians(a)), rr * sin(radians(a)))))
    for a in angs:                                   # chân chìm vào lông
        rr = R(a) * .94
        verts.append((rr * cos(radians(a)), rr * sin(radians(a)), drape(rr) - .020))
    for i in range(n):
        j = (i + 1) % n
        faces.append((0, 1 + i, 1 + j))
        band.append(1)
        for k in range(len(us) - 1):
            p, q = 1 + k * n, 1 + (k + 1) * n
            faces.append((p + i, q + i, q + j, p + j))
            band.append(1 if k < 4 else 0)
    body = obj('goo', verts, faces, thin)
    body.data.materials.append(mid)
    for f, b in zip(body.data.polygons, band):
        f.material_index = b
    parts = [body]

    def lens(x, y, rx, ry, rot, mt, seg):            # thấu kính bẹt, mép chìm dưới mặt nên kéo dãn không hở
        o = xf(lathe([(1, -.0020), (.80, .0008), (0, .0016)], seg, mt), scale=(rx, ry, 1))
        xf(o, (x, y, 0), (0, 0, rot))
        for v in o.data.vertices:
            p, nn = T.on_surface(body, (v.co.x, v.co.y, 1), (0, 0, -1))
            if p is not None:
                v.co = p + nn * v.co.z
        o.data.update()
        parts.append(o)
    for x, y, q in ((.036, -.026, .0085), (.014, -.046, .0055), (-.036, -.026, .0065), (.050, .008, .0050)):
        lens(x, y, q, q, 0, bub, 7)
    lens(-.024, .028, .0165, .0080, 41, w, 10)
    lens(-.043, .008, .0055, .0050, 0, w, 7)
    return join('goo', parts)


def grime_chip():
    """Mảnh bẩn khô vỡ: miếng méo cong như vảy bùn, mặt trên nâu xám #4E4136 (GDD) có vệt nứt, mép gãy sáng để nổi trên lông đen, đáy sẫm."""
    a, b, c = mat('prop_grime', '#4e4136', 0.85), mat('prop_grime_dark', '#2c241d', 0.9), mat('prop_grime_light', '#a39380', 0.85)
    top = [(-.036, -.006), (-.026, .021), (-.004, .019), (.012, .033), (.035, .016), (.030, -.014), (.006, -.021), (-.014, -.033)]
    n = len(top)
    zt = lambda x, y: .024 - 9.0 * (x * x + .5 * y * y)
    rim = [(x, y, zt(x, y) - .005) for x, y in top]
    verts = [(x * .82, y * .82, zt(x, y) + .001) for x, y in top] + rim + [(x * .74, y * .78, zt(x, y) - .019) for x, y in top] + [(-.004, .003, .0275), (0, 0, .004)]
    up = [(i, (i + 1) % n, 3 * n) for i in range(n)] + [(n + i, n + (i + 1) % n, (i + 1) % n, i) for i in range(n)]
    dn = [(2 * n + i, 2 * n + (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(2 * n + (i + 1) % n, 2 * n + i, 3 * n + 1) for i in range(n)]
    o = obj('grime_chip', verts, up + dn, a)
    o.data.materials.append(b)
    o.data.materials.append(c)
    for k, f in enumerate(o.data.polygons):
        f.material_index = 1 if k >= len(up) else 2 if n <= k else 0
    fix_normals(o)
    o.data.set_sharp_from_angle(angle=radians(35))
    # vệt nứt chạy từ khấc vào giữa
    crack = tube([(-.003, .0165, .0225), (.003, .006, .0268), (-.004, -.003, .0272), (.004, -.011, .0245)], [(.0026, .0016), (.0030, .0018), (.0026, .0016), (.0006, .0006)], 4, b, ref=(1, 0, 0), round_cap=0)
    return join('grime_chip', [o, crack])


def duck():
    y, o, k, w = mat('prop_duck', '#ffd21f', 0.22), mat('prop_beak', '#ff8a2b', 0.3), mat('prop_ink', '#2b1a33', 0.25), mat('prop_white', '#ffffff', 0.2)
    yd = mat('prop_duck_wing', '#ffbd14', 0.25)
    body = ball(1, 16, 10, y, (0.105, 0.130, 0.082), (0, 0.015, 0.078))
    for v in body.data.vertices:            # đuôi vểnh, ngực đầy
        t = max(0, (v.co.y - 0.04) / 0.10)
        v.co.z += 0.060 * t * t
        v.co.y += 0.012 * t * t
        v.co.x *= 1 - 0.30 * t * t
        if v.co.z < 0.018:
            v.co.z = 0.018 - (0.018 - v.co.z) * 0.6
    parts = [body, ball(0.076, 14, 9, y, (1, 0.98, 0.98), (0, -0.052, 0.200))]
    bk = puff(chaikin([(-0.030, 0.0), (-0.034, 0.014), (0, 0.020), (0.034, 0.014), (0.030, 0.0), (0.020, -0.014), (0, -0.018), (-0.020, -0.014)]), 0.040, 3, o, back=0)
    parts.append(xf(bk, (0, -0.116, 0.190), (90, 0, 0)))
    for s in (-1, 1):
        parts.append(xm(dome(0.0135, 10, 3, k, (.9, 1.2, .5)), frame((s * 0.034, -0.114, 0.219), (s * 0.45, -1, 0.25), (0, 0, 1))))
        parts.append(ball(0.0042, 6, 4, w, loc=(s * 0.034 - 0.003, -0.1215, 0.226)))
        wing = puff(chaikin([(-0.055, 0.02), (-0.02, 0.035), (0.03, 0.03), (0.070, 0.045), (0.055, 0.0), (0.02, -0.028), (-0.03, -0.025)]), 0.022, 2, yd, back=0)
        parts.append(conform(xm(wing, Matrix.Translation((0, 0.018, 0.096)) @ Matrix(((0, 0, s, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))), body, (s, 0, 0)))
    return xf(join('duck', parts), (0, 0, -0.012))


def heart():
    m, w = mat('prop_heart', '#ff3f7f', 0.2), mat('prop_heart_shine', '#ffc2d8', 0.2)
    o = soften(puff(heart2d(32, 0.24), 0.074, 5, m), 5)
    g = xf(dome(1, 10, 2, w, (0.0125, 0.026, 0.006), sink=.8), (0, 0, 0))
    p, n = T.on_surface(o, (-0.066, 0.045, 1), (0, 0, -1))
    xm(g, frame(p, n, (0.5, 1, 0)))
    return xf(join('heart', [o, g]), rot=(90, 0, 0))


def star():
    m, w = mat('prop_star', '#ffc81e', 0.2), mat('prop_star_shine', '#fff3c0', 0.2)
    o = soften(puff(star2d(0.138, 0.62, 5, 2, 0.34), 0.062, 5, m), 4)
    p, n = T.on_surface(o, (-0.035, 0.040, 1), (0, 0, -1))
    g = xm(dome(1, 10, 2, w, (0.010, 0.022, 0.005), sink=.8), frame(p, n, (0.7, 1, 0)))
    return xf(join('star', [o, g]), rot=(90, 0, 0))


def towel():
    a, b = mat('prop_towel', '#ff86b4', 0.9), mat('prop_towel_stripe', '#fff0f4', 0.9)
    n, turns, r0, r1, th = 44, 2.6, 0.018, 0.078, 0.021
    xs = [(-0.185, .55), (-0.180, 1), (-0.135, 1), (-0.105, 1), (0.105, 1), (0.135, 1), (0.180, 1), (0.185, .55)]
    verts, faces, mi = [], [], []
    ring = []
    for i in range(n + 1):
        t = i / n
        ang = 2 * pi * turns * t - 2.6
        r = r0 + (r1 - r0) * t
        ring.append((Vector((0, cos(ang), sin(ang))), r))
    m = len(xs)
    for d, r in ring:
        for x, k in xs:
            verts.append(d * (r + th / 2 * k) + Vector((x, 0, 0)))
        for x, k in xs:
            verts.append(d * (r - th / 2 * k) + Vector((x, 0, 0)))
    W = 2 * m
    for i in range(n):
        p, q = i * W, (i + 1) * W
        for k in range(m - 1):
            if i >= n * 0.60:
                faces.append((p + k, p + k + 1, q + k + 1, q + k)); mi.append(1 if k in (2, 4) else 0)
        for k in (0, m - 1):
            faces.append((p + k, q + k, q + m + k, p + m + k)); mi.append(0)
    p = n * W
    for k in range(m - 1):
        faces.append((p + k, p + m + k, p + m + k + 1, p + k + 1)); mi.append(1 if k in (2, 4) else 0)
    o = obj('towel', verts, faces, a)
    o.data.materials.append(b)
    for f, i in zip(o.data.polygons, mi):
        f.material_index = i
    fix_normals(o)
    # mặt trụ phải quay ra ngoài
    o.data.set_sharp_from_angle(angle=radians(55))
    lo = min(v.co.z for v in o.data.vertices)
    return xf(o, (0, 0, -lo))


def bow():
    m, d, l = mat('acc_pink', '#ff5fa2', 0.35), mat('acc_pink_dark', '#e23c86', 0.4), mat('acc_pink_light', '#ffd0e2', 0.45)
    parts = []
    lobe = chaikin([(-0.085, 0.018), (-0.03, 0.052), (0.035, 0.092), (0.082, 0.085), (0.095, 0.020), (0.088, -0.055), (0.040, -0.072), (-0.03, -0.045), (-0.085, -0.018)])
    for s in (-1, 1):
        o = soften(puff(lobe, 0.052, 4, m), 2)
        for x, y, r in ((0.052, 0.044, .0135), (0.022, -0.020, .012), (0.066, -0.020, .012)):
            p, n = T.on_surface(o, (x, y, 1), (0, 0, -1))
            c = xm(dome(r, 8, 1, l, (1, 1, .28), sink=.6), frame(p, n))
            o2 = c
            parts.append(xm(o2, Matrix.Diagonal((s, 1, 1, 1)) @ Matrix.Translation((0.100, 0, 0)) @ Matrix.Rotation(radians(6), 4, 'Z')))
        parts.append(xm(o, Matrix.Diagonal((s, 1, 1, 1)) @ Matrix.Translation((0.100, 0, 0)) @ Matrix.Rotation(radians(6), 4, 'Z')))
        t = puff(chaikin([(-0.020, 0.0), (0.020, 0.0), (0.036, -0.085), (0.002, -0.072), (-0.034, -0.092)]), 0.018, 2, d, back=0)
        parts.append(xf(t, (s * 0.030, -0.012, -0.012), (0, 0, s * 26)))
    parts.append(ball(0.036, 12, 7, d, (0.92, 1.05, 1.0)))
    for o in parts:
        xf(o, rot=(90, 0, 0))
        xf(o, (0, -0.065, 0.078), (-8, 0, 0))     # nhích ra trước để chỏm lông thỏ không che
    return join('acc_bow', parts)


def flower():
    p, c, g, c2 = mat('acc_petal', '#b07cff', 0.4), mat('acc_flower_core', '#ffcf2e', 0.5), mat('acc_leaf', '#59c04a', 0.45), mat('acc_flower_dot', '#ff9d1f', 0.6)
    parts = []
    pet = chaikin([(0, -0.055), (0.028, -0.035), (0.044, 0.012), (0.030, 0.050), (0, 0.060), (-0.030, 0.050), (-0.044, 0.012), (-0.028, -0.035)])
    for i in range(6):
        o = puff(pet, 0.020, 2, p, back=0)
        xf(o, (0, 0.066, 0.0), (14, 0, 0))
        parts.append(xf(o, (0, 0, 0.0025 * (i % 2)), (0, 0, 60 * i)))
    parts.append(ball(0.036, 12, 7, c, (1, 1, .62), (0, 0, 0.014)))
    for i in range(5):
        a = 2 * pi * i / 5
        parts.append(dome(0.0062, 5, 1, c2, loc=(0.018 * cos(a), 0.018 * sin(a), 0.032)))
    for s in (-1, 1):
        l = puff(chaikin([(0, -0.05), (0.022, -0.01), (0.018, 0.03), (0, 0.055), (-0.018, 0.03), (-0.022, -0.01)]), 0.010, 2, g, back=0)
        parts.append(xf(l, (s * 0.085, -0.072, -0.022), (0, 0, s * -118)))
    for o in parts:
        xf(o, rot=(62, 0, 0))
        xf(o, (0, -0.065, 0.082))
    return join('acc_flower', parts)


def crown():
    g, r, b = mat('acc_gold', '#ffc22b', 0.2, 0.15), mat('acc_gem_pink', '#ff4f8f', 0.12), mat('acc_gem_blue', '#3fb6ff', 0.12)
    N, n = 5, 25
    R0, R1, t = 0.130, 0.155, 0.013
    verts, faces = [], []
    hs = []
    for i in range(n):
        ph = (i / n * N) % 1
        up = abs(ph - 0.5) * 2
        hs.append(0.062 + 0.085 * up ** 1.25)
    for i in range(n):
        a = 2 * pi * i / n - pi / 2 
        d = Vector((cos(a), sin(a), 0))
        f = lambda h: R0 + (R1 - R0) * h / 0.147
        h = hs[i]
        prof = [(f(0) - t, 0.004), (f(0) + 0.004, 0.0), (f(.02) + 0.010, 0.014), (f(.03) + 0.004, 0.030), (f(h), h), (f(h) - t * .8, h + 0.002), (f(.03) - t, 0.030)]
        verts += [d * r_ + Vector((0, 0, z)) for r_, z in prof]
    k = 7
    for i in range(n):
        j = (i + 1) % n
        for q in range(k):
            w = (q + 1) % k
            faces.append((i * k + q, j * k + q, j * k + w, i * k + w))
    o = fix_normals(obj('crown', verts, faces, g))
    o.data.set_sharp_from_angle(angle=radians(70))
    parts = [o]
    for i in range(N):
        a = 2 * pi * i / N - pi / 2
        parts.append(ball(0.0195, 8, 5, g, loc=(R1 * 1.005 * cos(a), R1 * 1.005 * sin(a), 0.156)))
        a2 = a
        c = Vector((cos(a2), sin(a2), 0))
        parts.append(xm(dome(0.0175, 8, 2, r if i % 2 == 0 else b, (1, 1.25, .7)), frame(c * (R0 + 0.013) + Vector((0, 0, 0.062)), c, (0, 0, 1))))
    return join('acc_crown', parts)


def partyhat():
    c, y, p, w = mat('acc_cyan', '#27c3e6', 0.35), mat('acc_yellow', '#ffd43a', 0.35), mat('acc_pink', '#ff5fa2', 0.35), mat('acc_white', '#fff7f4', 0.6)
    H, R = 0.30, 0.125
    f = lambda t: (R * (1 - t) + 0.010 * t, H * t)
    cuts = [0, .16, .27, .45, .56, .74, .85, 1]
    mats = [c, y, c, p, c, y, c]
    parts = [lathe([f(a), f(b)], 20, m) for a, b, m in zip(cuts, cuts[1:], mats)]
    for i in range(9):
        a = 2 * pi * i / 9
        parts.append(ball(0.036, 8, 4, w, (1, 1, .72), (0.118 * cos(a), 0.118 * sin(a), 0.012)))
    parts.append(ball(0.036, 10, 7, p, loc=(0, 0, H + 0.014)))
    o = join('acc_partyhat', parts)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.to_mesh(o.data); bm.free()
    return o


def leafhat():
    g, v, s = mat('acc_leafhat', '#6cc83f', 0.4), mat('acc_leafhat_vein', '#b9ec78', 0.45), mat('acc_leaf', '#59c04a', 0.45)
    n, R = 32, 0.235
    out = []
    for i in range(n):
        a = 2 * pi * i / n
        r = R * (1 + 0.035 * cos(9 * a))
        d = abs(((a - pi / 2 + pi) % (2 * pi)) - pi)      # khía ở phía sau
        r *= 1 - 0.30 * math.exp(-(d / 0.16) ** 2)
        out.append((r * cos(a), r * sin(a)))
    o = puff(out, 0.012, 4, g)
    drape = lambda x, y: 0.062 - 1.9 * (x * x + y * y) + 0.006 * sin(9 * math.atan2(y, x)) * min(1, (x * x + y * y) / 0.05)
    parts = [o]
    for i in range(7):
        a = -pi / 2 + (i - 3) * 0.80
        L = 0.205
        parts.append(tube([(L * t * cos(a), L * t * sin(a), 0.0125 * cos(t * pi / 2 * .92) + 0.001) for t in (0.0, .35, .7, 1)], [0.0065, 0.005, 0.0035, 0.002], 5, v, cap=False))
    for q in parts:
        for p in q.data.vertices:
            p.co.z += drape(p.co.x, p.co.y)
    st = bez((0, 0, 0.070), (0, 0, 0.10), (0.005, 0, 0.125), (0.010, 0, 0.150), 4)
    parts.append(tube(st, 0.0075, 6, s, round_cap=1))
    for sg in (-1, 1):
        l = puff(chaikin([(0, -0.045), (0.026, -0.012), (0.022, 0.026), (0, 0.045), (-0.022, 0.026), (-0.026, -0.012)]), 0.010, 2, s)
        xf(l, (0, 0.040, 0), (0, 0, 0))
        parts.append(xm(l, Matrix.Translation((0.010, 0, 0.150)) @ Matrix.Rotation(radians(-90 * sg), 4, 'Z') @ Matrix.Rotation(radians(28), 4, 'X')))
    return join('acc_leafhat', parts)


def collar():
    b, g, k = mat('acc_collar', '#8d4be8', 0.3), mat('acc_gold', '#ffc22b', 0.2, 0.15), mat('acc_bell_slot', '#8a4b16', 0.6)
    prof = [(0.96, 0.10), (0.96, -0.10), (1.03, -0.155), (1.09, -0.10), (1.09, 0.10), (1.03, 0.155), (0.96, 0.10)]
    parts = [lathe(prof, 32, b)]
    bm = bmesh.new(); bm.from_mesh(parts[0].data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(parts[0].data); bm.free()
    c = Vector((0, -1.22, -0.30))
    parts.append(ball(0.25, 14, 9, g, loc=c))
    parts.append(xf(lathe([(0.250, -0.035), (0.275, 0.0), (0.250, 0.035)], 14, g), c + Vector((0, 0, 0.01))))
    parts.append(tube([c + Vector((0.085 * cos(a), 0.0, 0.27 + 0.07 * sin(a))) for a in [2 * pi * i / 10 for i in range(10)]], 0.028, 5, g, closed=True))
    pts = [c + Vector((0, -0.246 * cos(a), -0.246 * sin(a))) for a in (0.25, 0.6, 0.95, 1.3)]
    parts.append(tube(pts, [(0.018, 0.010)] * 4, 5, k, ref=(1, 0, 0), round_cap=1))
    parts.append(xm(dome(0.045, 8, 2, k, (1, 1, .3)), frame(c + Vector((0, -0.242, -0.045)), (0, -1, -0.15), (0, 0, 1))))
    return join('acc_collar', parts)


def build():
    P = T.palette()
    objs = [thorn(), leaf(), burr(), flea(), plaster(P), scratch(), duck(), heart(), star(), towel(), bow(), flower(), crown(), partyhat(), leafhat(), collar(), goo(), grime_chip()]
    for o in objs:
        if o.name != 'goo':                          # kẹo nhầy cần pháp tuyến trơn đều, không chia theo mặt
            weighted_normals(o)
        if tris(o) > 900:
            print('!! QUÁ 900 tam giác:', o.name, tris(o))
    return objs


if __name__ == '__main__':
    reset()
    objs = build()
    check_normals(objs)
    export(os.path.join(ASSETS, 'props.glb'), objs)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'art', 'env_props.blend'))
    if 'preview' in sys.argv:
        T.studio()
        for o in objs:
            if o.name == 'acc_collar':
                xf(o, scale=0.14)
        T.sheet(objs, os.path.join(RENDERS, 'env_props_front.png'), cols=6, step=0.42, pitch=12, yaw=-18)
        T.sheet(objs[:6], os.path.join(RENDERS, 'env_props_top.png'), cols=3, step=0.25, pitch=80)
