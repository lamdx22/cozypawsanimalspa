"""Đồ vật M10 -> art/m10/props_m10.glb. Gốc = điểm gắn; Blender +Z (game +Y) hướng ra khỏi da, đồ đứng có mặt trước -Y (game +Z).
Node con để code điều khiển: ice/ice_1..3 (gốc ở chân từng khối, thu nhỏ dần là tan), bowl/liquid (gốc ở tâm mặt nước), heart_whole/lid (gốc ở bản lề trái).
Mảnh xương và mảnh tim: gốc mỗi mảnh ở tâm mảnh; vị trí khi ghép xong ghi ở translation của node và in ra lúc xuất.
sh art/blender/run.sh m10_props.py [preview]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from m10_lib import *


def M():
    P = palette()
    P.update(
        bkt=mat('m10_bucket', '#ffc93a', 0.34), bktD=mat('m10_bucket_in', '#d98a12', 0.6), bktR=mat('m10_bucket_rim', '#ff6fa8', 0.34), slot=mat('m10_slot', '#8a4a16', 0.8),
        ice=C.clear('m10_ice', '#9fe0ff', 0.55), frost=mat('m10_frost', '#f6fdff', 0.55), iceS=mat('m10_ice_shine', '#ffffff', 0.15),
        fluff=mat('m10_fluff', '#ffc97e', 0.95), fluffL=mat('m10_fluff_light', '#ffe9bf', 0.95), wool=mat('m10_wool', '#fffaf0', 0.95), woolD=mat('m10_wool_curl', '#eedcc2', 0.95),
        apple=mat('m10_apple', '#ff4a4a', 0.24), stem=mat('m10_stem', '#7b431f', 0.7), green=mat('m10_green', '#59c04a', 0.42), greenL=mat('m10_green_light', '#b9ec74', 0.5),
        maple=mat('m10_maple', '#ff8a2b', 0.5), mapleL=mat('m10_maple_vein', '#ffd08a', 0.55), paper=mat('m10_paper', '#4fd0e8', 0.7), paperD=mat('m10_paper_dot', '#ffe04a', 0.6),
        film=mat('m10_film', '#f2eefa', 0.16), tab=mat('m10_tab', '#5fe3bd', 0.5), tabD=mat('m10_tab_hole', '#1c6e5e', 0.7),
        bone=mat('m10_bone', '#fff3dc', 0.38), boneM=mat('m10_bone_mark', '#ff6fa3', 0.4), heartP=mat('m10_locket', '#ff5d95', 0.2), heartIn=mat('m10_locket_in', '#ffe3ee', 0.45),
        red=mat('m10_red', '#ff3d4f', 0.12), yel=mat('m10_yellow', '#ffcb1f', 0.12), blu=mat('m10_blue', '#2f8dff', 0.12), whi=mat('m10_white', '#f4f6ff', 0.14),
        skyL=mat('m10_label_sky', '#6cbcf5', 0.45), label=mat('m10_label', '#fffaf0', 0.55), cork=mat('m10_cork', '#d79b5c', 0.8), honey=mat('m10_honey', '#f0a04a', 0.16),
        bowl=mat('m10_bowl', '#ffd9e6', 0.25), bowlIn=mat('m10_bowl_in', '#ffeef4', 0.35), liquid=mat('m10_liquid', '#ffffff', 0.08),
        gStar=mat('m10_germ_star', '#ffb21a', 0.3), gRound=mat('m10_germ_round', '#6fd14a', 0.3), gMoon=mat('m10_germ_moon', '#6a7bff', 0.3), gDrop=mat('m10_germ_drop', '#ff66b0', 0.3),
        dot=mat('m10_germ_dot', '#4a2333', 0.4),
    )
    return P


# ---------------------------------------------------------------- hình 2D
def split(poly, line):
    """Cắt đa giác bằng đường gấp khúc xuyên qua nó đúng hai lần. Trả (phần bên trái đường, phần bên phải), hai mép khớp khít."""
    hits = []
    n = len(poly)
    for i in range(len(line) - 1):
        a, b = Vector(line[i]), Vector(line[i + 1])
        for j in range(n):
            c, d = Vector(poly[j]), Vector(poly[(j + 1) % n])
            r, s = b - a, d - c
            q = r.x * s.y - r.y * s.x
            if abs(q) < 1e-12:
                continue
            t = ((c - a).x * s.y - (c - a).y * s.x) / q
            u = ((c - a).x * r.y - (c - a).y * r.x) / q
            if 0 <= t < 1 and 0 <= u < 1:
                hits.append((i + t, j + u, a + r * t))
    hits.sort(key=lambda h: h[0])
    assert len(hits) == 2, f'cắt {len(hits)} lần'
    (t0, u0, p0), (t1, u1, p1) = hits
    mid = [Vector(line[k]) for k in range(len(line)) if t0 < k < t1]
    cut = [p0] + mid + [p1]

    def walk(u, v):
        out, k = [], int(u) + 1
        end = v if v > u else v + n
        while k <= end:
            if abs(k - end) > 1e-9:
                out.append(Vector(poly[k % n]))
            k += 1
        return out
    A = cut + walk(u1, u0)                           # từ p1 theo viền về p0
    B = cut[::-1] + walk(u0, u1)
    area = lambda P: sum(p.x * q.y - q.x * p.y for p, q in zip(P, P[1:] + P[:1]))
    clean = lambda P: [tuple(p) for i, p in enumerate(P) if (p - P[i - 1]).length > 1e-4]
    A, B = clean(A), clean(B)
    ccw = area([Vector(p) for p in poly]) > 0
    return (A, B) if (area([Vector(p) for p in A]) > 0) == ccw else (B, A)


def centroid(P):
    a = cx = cy = 0
    for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1]):
        k = x0 * y1 - x1 * y0
        a += k
        cx += (x0 + x1) * k
        cy += (y0 + y1) * k
    return cx / (3 * a), cy / (3 * a)


def stand(o):
    """Vẽ trong XY dày +Z -> dựng đứng, mặt trước -Y."""
    return xf(o, rot=(90, 0, 0))


def pivot(o, p):
    """Dời gốc của lưới tới p, giữ nguyên chỗ đứng."""
    p = Vector(p)
    xf(o, -p)
    o.location = p
    return o


def smile(parts, P, body, z, eye, gap, w=0.02, blush=True, look='ok'):
    C.face(P, parts, body, z, eye=eye, gap=gap, w=w, blush=blush, smile=.0034, by=-eye * 1.25, bx=1.62, fine=False)


def up_face(parts, P, top, e=.0165, gap=.024, y=.008, mouth=-.018, blush=True, mad=False):
    """Mặt nhìn thẳng ra +Z cho vi trùng: mắt trắng to, con ngươi, miệng cười, má hồng. top(x, y) -> z."""
    for s in (-1, 1):
        z = top(s * gap, y)
        parts.append(dome(e, 10, 2, P['white'], (1, 1.18, .60), (s * gap, y, z), sink=.8))
        parts.append(dome(e * .56, 8, 2, P['ink'], (1, 1.2, .55), (s * gap - s * .0022, y - .001, z + e * .46)))
        parts.append(dome(e * .20, 5, 1, P['white'], (1, 1, .8), (s * gap - s * .0022 - e * .2, y + e * .28, z + e * .74)))
        if blush:
            x, yy = s * (gap + e * .95), y - e * 1.25
            parts.append(dome(e * .50, 7, 1, P['blush'], (1.3, .85, .18), (x, yy, top(x, yy)), sink=1))
    pts = [(-.0105, mouth), (-.0045, mouth - .0062), (.0045, mouth - .0062), (.0105, mouth)]
    parts.append(tube([(a, b, top(a, b) + .0012) for a, b in pts], .0029, 4, P['ink'], round_cap=0))


# ---------------------------------------------------------------- nhóm 2: việc nhỏ
def bucket(P):
    """Xô cát đồ chơi úp ngược. Gốc trùng a_hat của mèo con; tai chui qua hai khe trên nắp. Ép xẹp lông đầu khi đang úp."""
    S = 24
    parts = []
    parts.append(lathe([(.505, -.555), (.468, -.330)], S, P['bkt']))
    parts.append(lathe([(.468, -.330), (.452, -.235)], S, P['bktR']))
    parts.append(lathe([(.452, -.235), (.405, .005), (.390, .036), (.352, .052), (0, .050)], S, P['bkt']))
    parts.append(lathe([(.490, -.606), (.530, -.606), (.544, -.576), (.530, -.546), (.500, -.544)], S, P['bktR']))
    parts.append(lathe([(.490, -.606), (.385, 0), (0, .02)][::-1], 14, P['bktD']))
    for s in (-1, 1):                                # khe tai: lòng tối và gờ hồng
        parts.append(xf(lathe([(1, 0), (0, .0004)], 10, P['slot']), (s * .192, .012, .0535), scale=(.122, .078, 1)))
        parts.append(tube([(s * .192 + .126 * cos(2 * pi * i / 10), .012 + .082 * sin(2 * pi * i / 10), .054) for i in range(10)], [(.012, .015)] * 10, 4, P['bktR'], closed=True, ref=(0, 0, 1)))
    f = lambda z: .452 + .067 * (-.235 - z) / .32
    st = puff(star2d(.155, .56, 5, 2, .50), .055, 2, P['aqua'], back=0)
    for v in st.data.vertices:                       # sao biển dán theo mặt cong phía trước
        x, y, h = v.co
        z = -.285 + y
        r = f(z) + h + .002
        v.co = Vector((r * sin(x / .45), -r * cos(x / .45), z))
    st.data.update()
    parts.append(st)
    # quai xô thả xuống trước ngực
    pts = bez((.530, -.10, -.575), (.44, -.52, -.80), (-.44, -.52, -.80), (-.530, -.10, -.575), 12)
    parts.append(tube(pts, .021, 5, P['blue'], round_cap=0))
    return join('bucket', parts)


def ice(P):
    """Tảng băng bọc hai chân trước, cắt chữ Y thành ba khối: trái, trước, phải. Gốc: tâm đáy tảng băng, trên mặt bàn."""
    W, D, H = .335, .195, .235                      # nửa rộng, nửa sâu, cao
    root = obj('ice', [], [])
    out = [(-W, D), (-W - .015, -.02), (-W + .05, -D + .03), (-.10, -D - .02), (.12, -D - .015), (W - .05, -D + .04), (W + .015, 0), (W, D)]
    out = [(x, y) for x, y in out]
    apex = (0, D)
    # chóp chữ Y ở mép sau; hai đường chéo ra hai góc trước
    L = [(-W, D), (-W - .015, -.02), (-W + .06, -D + .03), (-.010, D)]
    F = [(-W + .06, -D + .03), (-.10, -D - .022), (.12, -D - .016), (W - .06, -D + .04), (.0, D)]
    R = [(W - .06, -D + .04), (W + .015, 0), (W, D), (.010, D)]
    for k, (pl, hh) in enumerate(((L, H * .92), (F, H), (R, H * .84))):
        parts = []
        c = centroid(pl)
        n = len(pl)
        # thân nở nhẹ ở chân, mép trên vát; đỉnh gợn
        ring = lambda q, z: [(c[0] + (x - c[0]) * q, c[1] + (y - c[1]) * q, z) for x, y in pl]
        vs = ring(1.0, 0) + ring(.985, hh * .55) + ring(.94, hh * .90) + ring(.80, hh)
        vs = [(x, y, z + (.012 * sin(9 * x + 5 * y + k) if z > hh * .8 else 0)) for x, y, z in vs]
        fs = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(3) for i in range(n)]
        fs += [tuple(range(3 * n, 4 * n)), tuple(reversed(range(n)))]
        b = obj('b', vs, fs, P['ice'])
        fix_normals(b)
        select_only([b])
        md = b.modifiers.new('bv', 'BEVEL')
        md.width, md.segments, md.limit_method, md.angle_limit = .012, 1, 'ANGLE', radians(24)
        bpy.ops.object.modifier_apply(modifier=md.name)
        b.data.shade_smooth()
        parts.append(b)
        # chỏm tuyết trên đỉnh, rủ mép
        cap = chaikin([(c[0] + (x - c[0]) * .80, c[1] + (y - c[1]) * .80) for x, y in pl], 2)
        cap = [((x - c[0]) * (1 + .06 * sin(5 * i)), (y - c[1]) * (1 + .06 * sin(5 * i))) for i, (x, y) in enumerate(cap)]
        s = puff(cap, .026, 2, P['frost'], back=.012)
        parts.append(xf(s, (c[0], c[1], hh - .002)))
        # vệt sáng ở mặt ngoài
        fx, fy = {0: (-W + .0, -.12), 1: (-.075, -D - .022), 2: (W - .012, -.075)}[k]
        nr = {0: Vector((-1, -.55, 0)), 1: Vector((-.1, -1, 0)), 2: Vector((1, -.45, 0))}[k].normalized()
        side = Vector((-nr.y, nr.x, 0))
        for dx, l in ((0, .075), (.030, .034)):
            a = Vector((fx, fy, hh * .60)) + side * dx + nr * .004
            up = Vector((0, 0, 1)) + side * .35
            parts.append(tube([a - up * l / 2, a, a + up * l / 2], [(.004, .0055), (.004, .0085), (.004, .0055)], 5, P['iceS'], ref=nr, round_cap=1))
        o = join(f'ice_{k + 1}', parts)
        C.child(xf(o, (-c[0], -c[1], 0)), root, (c[0], c[1], 0))
    return root


def furball(P):
    """Cục lông rụng vo tròn, xù như bông, hai mắt to. Gốc ở đáy, mặt trước -Y."""
    r = .076
    parts = []
    body = ball(r * 1.0, 14, 8, P['fluff'], loc=(0, 0, r))
    parts.append(round_normals(body, (0, 0, r)))
    c = Vector((0, 0, r))
    N = 34
    k = 0
    for i in range(N):                               # chỏm lông cong, xếp xoáy quanh quả bông
        z = 1 - 2 * (i + .5) / N
        a = i * 2.39996 + .4
        q = math.sqrt(1 - z * z)
        d = Vector((q * cos(a), q * sin(a), z))
        if d.y < -.70 and -.6 < d.z < .62:           # chừa chỗ cho mặt
            continue
        s = Vector((0, 0, 1)).cross(d)
        s = (s.normalized() if s.length > .1 else Vector((1, 0, 0))) + Vector((0, 0, .6))
        w = r * .34
        t = tube([c + d * r * .84, c + d * r * 1.08 + s * r * .08, c + d * r * 1.34 + s * r * .30], [w, w * .72, .0004], 4, P['fluff' if k % 3 else 'fluffL'], cap=False)
        parts.append(round_normals(t, c, .72))
        k += 1
    for s in (-1, 1):
        e = Vector((s * .0290, -.0665, .084))
        n = Vector((s * .25, -1, .08))
        parts.append(xm(dome(.0265, 12, 1, P['white'], (1, 1.12, .55), sink=.7), frame(e, n, (0, 0, 1))))
        parts.append(xm(dome(.0155, 9, 2, P['ink'], (1, 1.15, .50)), frame(e + Vector((-s * .003, -.0125, -.001)), Vector((0, -1, .05)), (0, 0, 1))))
        parts.append(xm(dome(.0052, 6, 1, P['white'], (1, 1, .7)), frame(e + Vector((-s * .003 - .005, -.0195, .006)), (0, -1, 0), (0, 0, 1))))
    parts.append(tube([(x, -.0775 + .10 * abs(x), z) for x, z in ((-.011, .054), (-.004, .048), (.004, .048), (.011, .054))], .0033, 4, P['ink'], round_cap=0))
    o = join('furball', parts)
    o['keep'] = 1
    return o


def quill_apple(P):
    """Quả táo nhỏ bị gai đâm xuyên dọc lõi. Gốc ở đáy quả."""
    a = lathe([(0, .014), (.018, .004), (.036, .006), (.053, .026), (.060, .054), (.055, .080), (.038, .096), (.018, .096), (.006, .086), (0, .084)], 18, P['apple'])
    for v in a.data.vertices:
        k = max(0, .05 - v.co.z) / .05
        t = math.atan2(v.co.y, v.co.x)
        v.co.z += .006 * k * cos(5 * t)
    parts = [a, tube([(.004, 0, .084), (.007, 0, .104), (.016, 0, .120)], [.0042, .0040, .0052], 6, P['stem'], round_cap=1)]
    lf = puff([(0, -.034), (.013, -.014), (.015, .008), (.008, .026), (0, .036), (-.008, .026), (-.015, .008), (-.013, -.014)], .005, 2, P['green'])
    parts.append(xm(lf, frame((.036, -.004, .112), (-.35, -.45, 1), (1, 0, .30))))
    parts.append(xm(dome(1, 8, 2, P['shine'], (.0075, .0140, .0022), sink=1), frame((-.036, -.036, .072), (-.62, -.62, .42), (0, 0, 1))))
    return xf(join('quill_apple', parts), scale=1.25)


def quill_leaf(P):
    """Lá phong cam vểnh mép, gai xuyên qua giữa lá. Gốc dưới lá 0.04."""
    key = [(90, 1.0), (72, .56), (58, .62), (38, .98), (22, .56), (8, .60), (-14, .86), (-36, .46), (-62, .40), (-84, .20)]
    out = [(.090 * r * cos(radians(a)), .090 * r * sin(radians(a))) for a, r in key]
    out = [p for p in out] + [(-x, y) for x, y in out[::-1] if abs(x) > .002]
    out = chaikin(out, 1)
    lf = puff(out, .009, 2, P['maple'], back=.004)
    parts = [lf]
    for a, l in ((90, .066), (38, .066), (142, .066), (-14, .054), (194, .054)):
        d = Vector((cos(radians(a)), sin(radians(a)), 0))
        parts.append(tube([d * .004 + Vector((0, 0, .0085)), d * l * .6 + Vector((0, 0, .0068)), d * l + Vector((0, 0, .0032))], [.0040, .0030, .0014], 4, P['mapleL'], round_cap=0))
    parts.append(tube([(0, -.010, .006), (.002, -.050, -.002), (.008, -.080, .008)], [.0044, .0038, .0046], 5, P['stem'], round_cap=1))
    for o in parts:
        for v in o.data.vertices:
            v.co.z += 3.2 * (v.co.x ** 2) + 1.4 * v.co.y ** 2 - .8 * v.co.x * v.co.y
        o.data.update()
        xf(o, (0, 0, .030), (10, -8, 0))
    return xf(join('quill_leaf', parts), scale=1.25)


def quill_paper(P):
    """Mảnh giấy màu gấp nếp có chấm vàng, một góc quăn. Gốc dưới giấy 0.04."""
    nx, ny, w, l = 10, 5, .150, .118
    bend = lambda x, y: .017 * abs(((x / w + .5) * 3 + .25) % 1 - .5) * 2 + 2.4 * max(0, x + y - .072) ** 1.5 + .9 * y * y
    vs, fs = [], []
    for side in (0, 1):
        for j in range(ny + 1):
            for i in range(nx + 1):
                x, y = (i / nx - .5) * w, (j / ny - .5) * l * (1 - .10 * (i / nx))
                vs.append((x, y + .008 * sin(5 * i), bend(x, y) - .0022 * side))
    N = (nx + 1) * (ny + 1)
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            q = (a, a + 1, a + nx + 2, a + nx + 1)
            fs += [q, tuple(N + k for k in reversed(q))]
    edge = [i for i in range(nx + 1)] + [j * (nx + 1) + nx for j in range(1, ny + 1)] + [ny * (nx + 1) + i for i in range(nx - 1, -1, -1)] + [j * (nx + 1) for j in range(ny - 1, 0, -1)]
    fs += [(b, a, N + a, N + b) for a, b in zip(edge, edge[1:] + edge[:1])]
    o = obj('p', vs, fs, P['paper'])
    o.data.set_sharp_from_angle(angle=radians(28))
    parts = [o]
    for x, y in ((-.048, -.026), (-.046, .030), (-.006, .004), (.030, -.032), (.034, .024), (-.010, -.040), (.004, .042)):
        d = lathe([(.0110, .0002), (.0088, .0020), (0, .0020)], 8, P['paperD'])
        for v in d.data.vertices:
            v.co.x += x
            v.co.y += y
            v.co.z += bend(v.co.x, v.co.y) + .0006
        d.data.update()
        parts.append(d)
    for o in parts:
        xf(o, (0, 0, .030), (-8, 6, 14))
    return xf(join('quill_paper', parts), scale=1.2)


def curl(P, c, r, n=11, turns=1.35, rad=.0062, normal=(0, 0, 1), hint=(0, 1, 0), m='woolD', a0=0):
    """Lọn len xoắn ốc nổi trên mặt."""
    pts = []
    for i in range(n + 1):
        t = i / n
        a = 2 * pi * turns * t + a0
        q = r * (1 - .80 * t)
        pts.append((q * cos(a), q * sin(a), rad * .35 * (1 + t)))
    return xm(tube(pts, [rad * (.55 + .45 * min(1, i / 2)) for i in range(n + 1)], 4, P[m], round_cap=0), frame(c, normal, hint))


def wool_strip(P):
    """Dải len vừa cắt: một đầu cuộn tròn, đuôi dài gợn sóng. Gốc giữa, bên dưới; trục cuộn dọc X (ngang màn hình), đuôi về -Y."""
    pts = []
    for i in range(17):                              # phần cuộn trong mặt YZ
        t = i / 16
        a = radians(-90 - 560 * (1 - t))
        r = .024 + .046 * t
        pts.append(Vector((0, .055 + r * cos(a), .090 + r * sin(a))))
    pts += [Vector((0, y, z)) for y, z in ((.020, .022), (-.015, .026), (-.050, .020), (-.085, .024), (-.120, .018))]
    n = len(pts)
    rad = [(.0185 + .0045 * (i % 2), .062 + .006 * (i % 2)) for i in range(n)]
    rad[-1] = (.012, .050)
    parts = [tube(pts, [(b, a) for a, b in rad], 10, P['wool'], ref=(1, 0, 0), round_cap=1)]
    o = parts[0]
    for x, y, s in ((.026, -.050, 2), (-.024, -.092, 1)):
        parts.append(curl(P, (x, y, .043), .021, 11, 1.25, .0050, a0=s))
    for x, z, s in ((-.030, .108, 1), (.028, .078, 3)):
        parts.append(curl(P, (x, .055 - .086, z), .021, 11, 1.25, .0050, (0, -1, .1), (0, 0, 1), a0=s))
    return join('wool_strip', parts)


def wool_pile(P):
    """Đống len dưới chân: ụ mềm nhiều múi, vài lọn xoắn. Gốc giữa đáy."""
    B = [(-.165, .02, .105, .110), (.0, .035, .130, .160), (.160, .025, .108, .118), (-.090, -.080, .090, .085), (.078, -.090, .096, .092), (-.005, -.125, .062, .048), (-.250, -.035, .058, .046), (.250, -.040, .062, .050)]
    lumps = [ball(1, 18, 12, None, (r, r, r * .92), (x, y, h - r * .80)) for x, y, r, h in B]
    o = blend(lumps, .014, 1, 560, P['wool'])
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()
    parts = [o]
    for x, y, r, s in ((-.160, -.040, .036, 0), (.004, -.045, .044, 2), (.165, -.040, .038, 4), (-.080, -.130, .029, 1), (.088, -.145, .031, 3)):
        p, n = T.on_surface(o, (x, y - .10, .22), (0, .42, -.9))
        if p is not None:
            parts.append(curl(P, p + n * .002, r, 11, 1.3, .0075, n, a0=s))
    return join('wool_pile', parts)


def film(P):
    """Miếng khô dính trên da, hai mặt, lưới 16 x 11 chia đều theo X để code cuộn từ +X về -X. Góc +X +Y đã vênh sẵn. Màu nhạt để nhuộm."""
    nx, ny, w, l = 16, 11, .240, .170
    ragged = lambda t, s: 1 - .055 * (.5 + .5 * sin(17 * t + s)) - .035 * (.5 + .5 * sin(31 * t + 2 * s))
    vs = []
    for side in (0, 1):
        for j in range(ny + 1):
            v = j / ny * 2 - 1
            for i in range(nx + 1):
                u = i / nx * 2 - 1
                x = w / 2 * u * ragged(v, 1) * math.sqrt(1 - .16 * v * v)
                y = l / 2 * v * ragged(u, 4) * math.sqrt(1 - .20 * u * u)
                c = max(0, (x / (w / 2) + y / (l / 2)) - 1.02)
                vs.append((x, y, .012 + .070 * c ** 1.5 + .0018 * sin(6 * u + 3) * sin(5 * v) - .0030 * side))
    N = (nx + 1) * (ny + 1)
    fs = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            q = (a, a + 1, a + nx + 2, a + nx + 1)
            fs += [q, tuple(N + k for k in reversed(q))]
    edge = list(range(nx + 1)) + [j * (nx + 1) + nx for j in range(1, ny + 1)] + [ny * (nx + 1) + i for i in range(nx - 1, -1, -1)] + [j * (nx + 1) for j in range(ny - 1, 0, -1)]
    fs += [(b, a, N + a, N + b) for a, b in zip(edge, edge[1:] + edge[:1])]
    o = obj('film', vs, fs, P['film'])
    return o


def gash_tab(P):
    """Miếng dán bàn chân, lỗ xỏ dây ở giữa đệm chính. Gốc = tâm lỗ, ngón chân hướng +Y Blender (ra xa mép vết)."""
    parts = []
    pad = lathe([(.0370, -.008), (.0385, .008), (.0340, .0150), (.0250, .0175), (.0150, .0165)], 16, P['tab'])
    for v in pad.data.vertices:
        r = math.hypot(v.co.x, v.co.y)
        if r > .02:
            v.co.x *= 1.10 - .10 * v.co.y / .036
            v.co.y *= .92
    parts.append(pad)
    parts.append(lathe([(.0170, .0130), (.0185, .0190), (.0150, .0220), (.0108, .0195), (.0108, .0100)], 12, P['gold']))
    parts.append(lathe([(.0112, .0108), (0, .0106)], 8, P['tabD']))
    for x, y, rx, ry, a in ((-.0380, .0330, .0125, .0165, 30), (-.0140, .0500, .0130, .0175, 8), (.0140, .0500, .0130, .0175, -8), (.0380, .0330, .0125, .0165, -30)):
        parts.append(xf(dome(1, 9, 2, P['tab'], (rx, ry, .0140), sink=.6), (x, y, .003), (0, 0, a)))
    return join('gash_tab', parts)


def ribbon_bow(P):
    """Nơ ruy băng nằm trên da, mặt ra +Z, đuôi về -Y. Gốc dưới nút thắt."""
    parts = []
    lobe = chaikin([(-.064, .010), (-.022, .032), (.026, .052), (.058, .046), (.066, .006), (.058, -.034), (.024, -.042), (-.022, -.024), (-.064, -.010)], 1)
    for s in (-1, 1):
        S = Matrix.Diagonal((s, 1, 1, 1)) @ Matrix.Translation((.072, .004, .020)) @ Matrix.Rotation(radians(12), 4, 'Z') @ Matrix.Rotation(radians(-10), 4, 'Y')
        o = puff(lobe, .032, 3, P['rib'], back=.008)
        q = []
        for x, y, _ in C.catmull([(-.036, .012, 0), (.000, .027, 0), (.034, .036, 0), (.046, .004, 0), (.034, -.027, 0), (.000, -.019, 0), (-.036, -.008, 0)], 9):
            p, n = T.on_surface(o, (x, y, 1), (0, 0, -1))
            q.append(p + n * .0006)
        parts.append(xm(tube(q, [(.0022, .0046)] * len(q), 4, P['ribL'], ref=(0, 0, 1), round_cap=1), S))   # sọc sáng chạy quanh thuỳ
        parts.append(xm(o, S))
        tl = C.catmull([(s * .006, -.006, .020), (s * .026, -.040, .024), (s * .040, -.076, .015), (s * .066, -.112, .018)], 6)
        o = ribbon(tl, .044, Vector((0, 0, 1)), P['rib'], .0065, P['ribL'], [.55, .75, .9, 1, 1, 1, 1])
        d = (tl[-1] - tl[-2]).normalized()
        e = tl[-1]
        for v in o.data.vertices:                    # đuôi cắt chữ V
            if (v.co - e).dot(d) > -.004:
                off = abs((v.co - e).cross(d).length) / .022
                v.co += d * (.014 * off - .004)
        o.data.update()
        parts.append(o)
    parts.append(ball(.0240, 12, 7, P['ribD'], (.92, 1.05, .84), (0, 0, .034)))
    parts.append(xf(puff(heart2d(14, .028), .007, 2, P['gold'], back=0), (0, 0, .0525)))
    return join('ribbon_bow', parts)


# ---------------------------------------------------------------- nhóm 3: câu đố
def collar(P, m='gold'):
    return lathe([(.0165, -.004), (.0225, .000), (.0235, .010), (.0205, .020), (.0120, .026), (0, .027)], 12, P[m])


def vine_end_leaf(P):
    """Đầu dây kiểu lá. Gốc = chỗ nối vào thân dây (bán kính dây 0.016), +Z = hướng dây đi ra, mặt lá -Y."""
    parts = [collar(P, 'greenL')]
    out = lambda L, W: [(W * sin(pi * t) ** .75 * (1 - .25 * t) * s, L * t) for s, ts in ((1, [i / 7 for i in range(8)]), (-1, [i / 7 for i in range(6, 0, -1)])) for t in ts]
    for L, W, a, z in ((.120, .040, 0, .016), (.088, .031, 52, .010), (.088, .031, -52, .010)):
        q = [(x, y - L / 2) for x, y in out(L, W)]
        o = xf(puff(q, .0125, 2, P['green'], back=.005), (0, L / 2, 0))
        v = tube([(0, .004, .0085), (0, L * .5, .0128), (0, L * .84, .0060)], [.0040, .0034, .0014], 4, P['greenL'], round_cap=0)
        for g in (o, v):
            for w in g.data.vertices:
                w.co.z += 1.3 * w.co.y ** 2
            g.data.update()
            parts.append(xf(stand(g), (0, -.002 if a else -.010, z), (0, a, 0)))
    return join('vine_end_leaf', parts)


def vine_end_star(P):
    """Đầu dây kiểu ngôi sao. Gốc và trục như vine_end_leaf."""
    parts = [collar(P, 'pink')]
    st = puff(star2d(.066, .56, 5, 2, .42), .028, 3, P['gold'], back=.020)
    parts.append(xf(stand(st), (0, 0, .062)))
    for s in (-1, 1):
        parts.append(xm(dome(.0068, 7, 2, P['ink'], (.9, 1.25, .5), sink=.8), frame((s * .0165, -.0245, .066), (0, -1, .1), (0, 0, 1))))
    parts.append(tube([(x, -.0265 + 3 * x * x, z) for x, z in ((-.0085, .0535), (-.003, .0495), (.003, .0495), (.0085, .0535))], .0024, 4, P['ink'], round_cap=0))
    return join('vine_end_star', parts)


def slab(poly, th, bev, m, seg=1):
    o = T.fat2d(poly, th, bev, seg, m)
    return o


def bone_shards(P):
    """Xương hoạt hình cắt ngang ba nhát răng cưa. Vân lượn sóng hồng chạy suốt qua các mép. Dọc trục Z Blender (game Y), mặt trước -Y."""
    L, w, k, th = .62, .120, .078, .070
    out = tidy(T.bone2d(L, w, k, 8), .010)                       # dọc trục X
    hw = w / 2
    zig = lambda x, a, b: [(x - .006, .3), (x - .006, hw * .98), (x + a, hw * .36), (x - b, -hw * .30), (x + .010, -hw * .98), (x + .010, -.3)]
    cuts = [zig(-.124, .016, .018), zig(.000, .019, .013), zig(.124, .014, .018)]
    pieces, rest = [], out
    for c in cuts:
        a, b = split(rest, c)
        l, r = (a, b) if centroid(a)[0] < centroid(b)[0] else (b, a)
        pieces.append(l)
        rest = r
    pieces.append(rest)
    wave = lambda x: .0230 * sin(x / .124 * pi)
    # dải vân: chia theo các đường cắt
    n = 60
    X = [-.262 + .524 * i / n for i in range(n + 1)]
    fat = lambda x: .0105 * min(1, (.270 - abs(x)) / .03) ** .5
    band = [(x, wave(x) + fat(x)) for x in X] + [(x, wave(x) - fat(x)) for x in reversed(X)]
    bands, rest = [], band
    for c in cuts:
        a, b = split(rest, c)
        l, r = (a, b) if centroid(a)[0] < centroid(b)[0] else (b, a)
        bands.append(l)
        rest = r
    bands.append(rest)
    objs = []
    for i, (p, b) in enumerate(zip(pieces, bands)):
        p = tidy(p, .008)
        parts = [chunk(p, th, .016, P['bone'], rings=2), chunk(thin(b, .0045), .010, .003, P['boneM'], False, th / 2)]
        c = centroid(p)
        o = join(f'bone_shard_{i + 1}', [xf(stand(q), rot=(0, -90, 0), scale=.78) for q in parts])
        pivot(o, xf_pt(c) * .78)
        objs.append(o)
    return objs


def xf_pt(c):
    """Điểm (x, y) trên hình 2D dọc X -> chỗ đứng khi xương dựng dọc trục Z."""
    return (Matrix.Rotation(radians(-90), 4, 'Y') @ Matrix.Rotation(radians(90), 4, 'X')) @ Vector((c[0], c[1], 0))


def thin(poly, tol):
    """Bỏ bớt điểm gần thẳng hàng (Douglas-Peucker trên vòng kín)."""
    P = [Vector(p) for p in poly]

    def dp(a):
        if len(a) < 3:
            return a
        s, e = a[0], a[-1]
        d = e - s
        far, k = 0, 0
        for i in range(1, len(a) - 1):
            v = a[i] - s
            h = abs(v.x * d.y - v.y * d.x) / d.length if d.length > 1e-9 else v.length
            if h > far:
                far, k = h, i
        return [s, e] if far < tol * .25 else dp(a[:k + 1])[:-1] + dp(a[k:])
    m = len(P) // 2
    out = dp(P[:m + 1])[:-1] + dp(P[m:] + [P[0]])[:-1]
    return [tuple(p) for p in out]


HW = .340                                            # bề ngang mặt dây trái tim
TH = .052


def heart_outline(n=44, gap=.0195):
    """Viền tim, bỏ các điểm dồn sát nhau ở khe trên và mũi dưới."""
    out = []
    for p in heart2d(n, HW):
        if not out or (Vector(p) - Vector(out[-1])).length > gap:
            out.append(p)
    if (Vector(out[-1]) - Vector(out[0])).length < gap * .8:
        out.pop()
    return out


def paw2d(c=(0, .000), s=1.0):
    """Dấu chân: đệm chính đối xứng qua x = 0 và bốn ngón, không ngón nào nằm trên đường giữa."""
    pad = chaikin([(-.040, -.022), (-.022, -.034), (0, -.029), (.022, -.034), (.040, -.022), (.024, .010), (0, .022), (-.024, .010)], 1)
    toes = [(-.044, .024, .0115, .0150, 24), (-.0175, .042, .0118, .0165, 6), (.0175, .042, .0118, .0165, -6), (.044, .024, .0115, .0150, -24)]
    T_ = []
    for x, y, rx, ry, a in toes:
        R = Matrix.Rotation(radians(a), 2)
        T_.append([tuple(R @ Vector(p) + Vector((x, y))) for p in ellipse2d(rx, ry, 7)])
    f = lambda pl: [(c[0] + x * s, c[1] + y * s) for x, y in pl]
    return f(pad), [f(t) for t in T_]


PAW_C, PAW_S = (0, -.034), .96


def rim(P, pts, closed=False):
    """Khung vàng ôm mép ngoài trái tim. pts ngược chiều kim đồng hồ."""
    Q = [Vector(p) for p in pts]
    n = len(Q)
    N = miter(Q, closed)
    rows = [(.005, -TH / 2 + .003), (.005, TH / 2 - .003), (-.001, TH / 2 + .005), (-.012, TH / 2 + .004), (-.015, TH / 2 - .004)]
    vs = [(*(p + k * d), z) for d, z in rows for p, k in zip(Q, N)]
    fs = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(3 if closed else 4) for i in range(n if closed else n - 1)]
    if not closed:
        fs += [tuple(r * n for r in range(5)), tuple(r * n + n - 1 for r in reversed(range(5)))]
    return obj('rim', vs, fs, P['gold'])


def roll(poly, p):
    """Xoay danh sách đỉnh cho đỉnh gần p nhất đứng đầu."""
    k = min(range(len(poly)), key=lambda i: (Vector(poly[i]) - Vector(p)).length)
    return poly[k:] + poly[:k]


def heart_shards(P):
    """Năm mảnh: hai vai tròn, hai mảnh giữa mang hai nửa dấu chân, một mảnh đáy nhọn. Mảnh x: thừa, không viền, không dấu."""
    out = heart_outline()
    up = [(-.30, .034), (-.122, .024), (-.080, .046), (-.034, .030), (.030, .044), (.078, .024), (.118, .042), (.30, .030)]
    low = [(-.30, -.092), (-.075, -.076), (-.035, -.095), (.012, -.076), (.050, -.094), (.30, -.074)]
    v1 = [(.0030, .30), (.0030, .064), (-.008, .055), (.006, .046), (.006, .01)]
    v2 = [(.0005, .10), (.0005, .026), (-.008, .012), (.007, -.006), (-.010, -.030), (.010, -.052), (0, -.070), (0, -.12)]
    side = lambda pr, k: sorted(pr, key=lambda q: centroid(q)[k])
    rest, top = side(split(out, up), 1)
    s1, s2 = side(split(top, v1), 0)
    tip, mid = side(split(rest, low), 1)
    m1, m2 = side(split(mid, v2), 0)
    notch = min(out, key=lambda q: abs(q[0]) + (q[1] < 0))   # nhát cắt trên phải bắt đầu đúng ở khe trái tim
    s1, s2 = ([notch] + [q for q in s if (Vector(q) - Vector(notch)).length > .016] for s in (roll(s1, notch), roll(s2, notch)))
    pad, toes = paw2d(PAW_C, PAW_S)
    pl, pr = side(split(pad, v2), 0)
    marks = {3: [pl] + toes[:2], 4: [pr] + toes[2:]}
    edge = [Vector(p) for p in out]

    def on_edge(p):
        v = Vector(p)
        for a, b in zip(edge, edge[1:] + edge[:1]):
            d = b - a
            t = max(0, min(1, (v - a).dot(d) / d.length_squared))
            if (a + d * t - v).length < 2e-4:
                return True
        return False
    objs = []
    for i, p in enumerate((s1, s2, m1, m2, tip)):
        p = [tuple(q) for q in ccw(tidy(p, .007))]
        parts = [chunk(p, TH, .0075, P['heartP'])]
        # đoạn viền liền mạch nằm trên mép ngoài
        fl = [on_edge(q) for q in p]
        n = len(p)
        for k in range(n):
            if fl[k] and not fl[k - 1]:
                run = []
                j = k
                while fl[j % n] and len(run) < n:
                    run.append(p[j % n])
                    j += 1
                if len(run) > 1:
                    parts.append(rim(P, run))
        for q in marks.get(i + 1, []):
            parts.append(chunk(q, .012, .003, P['gold'], False, TH / 2))
        o = join(f'heart_shard_{i + 1}', [stand(q) for q in parts])
        c = centroid(p)
        pivot(o, (c[0], 0, c[1]))
        objs.append(o)
    x = [(-.062, -.020), (-.030, -.052), (.012, -.040), (.052, -.050), (.066, .004), (.030, .046), (-.006, .030), (-.044, .044)]
    o = join('heart_shard_x', [stand(chunk(x, TH, .0075, P['heartP']))])
    objs.append(o)
    return objs


def heart_whole(P):
    """Mặt dây lành: cùng cỡ, cùng gốc với năm mảnh đã ghép. Nắp trước là node con `lid`, quay quanh bản lề trái; bên trong có chú vịt Quack."""
    out = heart_outline()
    back = chunk(out, TH / 2, 0, P['heartP'], True, -TH / 4, rings=0)
    parts = [back]
    inn = [(x * .82, y * .82) for x, y in heart_outline(28, .024)]
    parts.append(obj('inn', [(x, y, .0030) for x, y in ccw(inn)], [tuple(range(len(inn)))], P['heartIn']))
    # vịt vàng nổi
    y, br = P['yel'], P['maple']
    duck = [xf(puff(chaikin([(-.060, .012), (-.040, -.022), (.0, -.032), (.040, -.022), (.052, .008), (.020, .014), (-.030, .010)], 1), .013, 2, y, back=0), (-.002, -.030, .004), scale=(1.25, 1.25, 1)),
            xf(dome(.034, 12, 2, y, (1, 1, .46), sink=.2), (.024, .014, .004)),
            xf(puff([(0, .009), (.020, .005), (.026, 0), (.020, -.005), (0, -.008)], .006, 1, br, back=0), (.054, .010, .006)),
            xf(dome(.0052, 7, 1, P['ink'], (1, 1.2, .5)), (.032, .021, .0175))]
    parts += duck
    # khoen treo
    parts.append(tube([(.022 * cos(2 * pi * i / 8), .104 + .022 * sin(2 * pi * i / 8), -.002) for i in range(8)], .0065, 4, P['gold'], closed=True))
    o = join('heart_whole', [stand(q) for q in parts])
    lid = [chunk(out, TH / 2, 0, P['heartP'], True, TH / 4, rings=0), rim(P, out, True)]
    pad, toes = paw2d(PAW_C, PAW_S)
    for q in [thin(pad, .003)] + toes:
        lid.append(chunk(q, .012, 0, P['gold'], False, TH / 2, rings=0))
    d = join('lid', [stand(q) for q in lid])
    hinge = Vector((min(x for x, _ in out), 0, .040))
    C.child(xf(d, -hinge), o, hinge)
    return o


def emblem(kind, m, w, h, back=0, rings=2):
    if kind == 'heart':
        return puff(heart2d(16, w), h, rings, m, back=back)
    if kind == 'star':
        return puff(star2d(w * .56, .54, 5, 1, .40), h, rings, m, back=back)
    if kind == 'drop':
        r = w * .36
        out = [(r * sin(a) * (1 if a < 2.2 else max(0, (pi - a) / (pi - 2.2)) ** .9 * .98), -r * .45 - r * cos(a) * (1 if a < 1.6 else 1 + 1.05 * ((a - 1.6) / 1.55) ** 1.7)) for a in [pi * i / 9 for i in range(10)]]
        return puff(out + [(-x, y) for x, y in out[8:0:-1]], h, rings, m, back=back)
    out = []                                         # mây
    for i in range(26):
        a = 2 * pi * i / 26
        d = Vector((cos(a), sin(a)))
        t = 0
        for cx, cy, r in ((-.30, -.06, .20), (-.06, .08, .27), (.24, .0, .24), (0, -.10, .18), (.12, -.12, .15), (-.15, -.12, .15)):
            q = d.dot(Vector((cx, cy)))
            k = r * r - (cx * cx + cy * cy - q * q)
            if k > 0:
                t = max(t, q + math.sqrt(k))
        out.append((d.x * t * w, d.y * t * w))
    return puff(out, h, rings, m, back=back)


def bottle(P, name, kind, body, emb, label='label', stop=None):
    """Lọ thuốc pha: bầu tròn màu, nhãn tròn có hình, nút lọ cũng là hình đó. Gốc ở đáy, mặt trước -Y."""
    parts = []
    b = lathe([(0, .002), (.036, .000), (.052, .010), (.064, .034), (.066, .056), (.058, .082), (.040, .101), (.028, .110), (.026, .126)], 20, P[body])
    for v in b.data.vertices:                        # mặt trước vát phẳng để dán nhãn
        if .012 < v.co.z < .10:
            v.co.y = max(v.co.y, -.0530)
    b.data.update()
    parts.append(b)
    parts.append(lathe([(.024, .124), (.034, .126), (.036, .133), (.032, .140), (0, .141)], 14, P['cork']))
    parts.append(xf(stand(lathe([(.0405, -.004), (.0405, .0020), (.037, .0045), (0, .0045)], 18, P[label])), (0, -.0525, .053)))
    parts.append(xf(stand(emblem(kind, P[emb], .058, .0085)), (0, -.0568, .053)))
    top = emblem(kind, P[stop or emb], .078, .020, .020)
    z0 = min(v.co.y for v in top.data.vertices)
    parts.append(xf(stand(top), (0, 0, .136 - z0)))
    parts.append(xm(dome(1, 7, 1, P['shine'], (.0055, .0130, .0016), sink=1), frame((-.0475, -.0290, .080), (-.80, -.50, .45), (0, 0, 1))))
    return join(name, parts)


def medicine(P, i):
    """Lọ thuốc nhãn trống: thân hộp bo, nhãn phẳng tâm (0, 0.066, 0.0475) game, rộng 0.080 cao 0.070, nhìn +Z game. Nắp mỗi lọ một màu."""
    parts = [C.loft([(0, 0, 0, 1), (0, .040, .032, .6), (.008, .050, .040, .55), (.110, .050, .040, .55), (.126, .040, .032, .6), (.134, .026, .024, .9), (.140, .026, .024, .9)], 18, P['honey'])]
    parts[0].data.update()
    parts.append(xf(rbox((.084, .074, .010), .0045, 1, P['label']), (0, -.0425, .066), (90, 0, 0)))
    parts.append(lathe([(.030, .136), (.0355, .139), (.0355, .164), (.030, .172), (0, .173)], 16, P[('purple', 'aqua', 'gold', 'pink')[i - 1]]))
    return join(f'medicine_{i}', parts)


def bowl(P):
    """Bát trộn có mặt cười (bát biết ợ). Gốc giữa đáy. Mặt nước là node con `liquid`, gốc ở tâm mặt, bán kính 0.128 ở mức đầy."""
    prof = [(.052, .000), (.054, .012), (.084, .030), (.118, .060), (.136, .094), (.142, .122)]
    b = lathe(prof, 24, P['bowl'])
    parts = [b, lathe([(.140, .116), (.153, .124), (.149, .135), (.136, .134), (.131, .122)], 24, P['pink'])]
    parts.append(lathe([(0, .024), (.080, .042), (.120, .082), (.134, .127)][::-1], 24, P['bowlIn']))
    C.face(P, parts, b, .076, eye=.0165, gap=.043, w=.019, smile=.0034, by=-.016, bx=1.72, fine=False)
    o = join('bowl', parts)
    d = lathe([(.128, 0), (0, .0010)], 24, P['liquid'], 'liquid')
    C.child(d, o, (0, 0, .106))
    return o


def germ_star(P):
    """Vi trùng sao, nằm trên da, mặt nhìn ra +Z, đỉnh trên +Y."""
    b = puff(star2d(.080, .60, 5, 2, .46), .046, 4, P['gStar'], back=.012, power=.8)
    parts = [xf(b, (0, 0, .012))]
    top = lambda x, y: T.on_surface(b, (x, y, 1), (0, 0, -1))[0].z
    up_face(parts, P, top, .0170, .0205, .006, -.016)
    return join('germ_star', parts)


def germ_round(P):
    b = ball(.062, 18, 9, P['gRound'], (1, 1, .74), (0, 0, .040))
    parts = [b]
    for i in range(9):                               # núm tròn quanh viền
        a = 2 * pi * (i + .5) / 9
        parts.append(xm(dome(.0145, 7, 2, P['gRound'], (1, 1, 1.0), sink=.4), frame((.060 * cos(a), .060 * sin(a), .036), (cos(a), sin(a), .15))))
    top = lambda x, y: T.on_surface(b, (x, y, 1), (0, 0, -1))[0].z
    up_face(parts, P, top, .0180, .0225, .008, -.016)
    return join('germ_round', parts)


def germ_moon(P):
    """Trăng khuyết quay lưng sang trái."""
    pts, rad = [], []
    for i in range(15):
        t = i / 14
        a = radians(62 + 236 * t)
        pts.append((.020 + .056 * cos(a), .056 * sin(a), .036))
        k = sin(pi * t) ** .75
        rad.append((.006 + .026 * k, .005 + .031 * k))
    b = tube(pts, rad, 12, P['gMoon'], ref=(0, 0, 1), round_cap=2)
    parts = [b]
    top = lambda x, y: (T.on_surface(b, (x, y, 1), (0, 0, -1))[0] or Vector((0, 0, .05))).z
    n0 = len(parts)
    for s, y in ((1, .021), (-1, -.013)):
        x = -.036
        z = top(x, y)
        parts.append(dome(.0165, 10, 2, P['white'], (1.0, 1.0, .58), (x, y, z), sink=.8))
        parts.append(dome(.0092, 8, 2, P['ink'], (1, 1.1, .55), (x + .0025, y, z + .0075)))
        parts.append(dome(.0034, 5, 1, P['white'], (1, 1, .8), (x - .0005, y + .0045, z + .0122)))
    parts.append(tube([(a, c, top(a, c) + .0012) for a, c in ((-.026, -.0330), (-.0195, -.0385), (-.0110, -.0385))], .0029, 4, P['ink'], round_cap=0))
    return join('germ_moon', parts)


def germ_drop(P):
    r = .058
    out = []
    for i in range(24):
        a = 2 * pi * i / 24
        d = abs((a - pi / 2 + pi) % (2 * pi) - pi)
        out.append((r * (1 + .80 * math.exp(-(d / .50) ** 1.4)) * cos(a), r * (1 + .80 * math.exp(-(d / .50) ** 1.4)) * sin(a)))
    b = puff(out, .046, 4, P['gDrop'], back=.012, power=.75)
    parts = [xf(b, (0, -.012, .012))]
    top = lambda x, y: T.on_surface(b, (x, y, 1), (0, 0, -1))[0].z
    up_face(parts, P, top, .0175, .0215, .002, -.024)
    return join('germ_drop', parts)


def dots(P, name, pts, r=.0068):
    """Chấm rời để dev gắn lên vi trùng ở câu đố đếm chấm. Cùng gốc với vi trùng, xếp vòng quanh mặt."""
    return join(name, [dome(r, 8, 1, P['dot'], (1, 1, .45), p, sink=.8) for p in pts])


GROUP2 = (bucket, ice, furball, quill_apple, quill_leaf, quill_paper, wool_strip, wool_pile, film, gash_tab, ribbon_bow)


def build(P):
    a = [f(P) for f in GROUP2]
    b = [vine_end_leaf(P), vine_end_star(P)]
    s = bone_shards(P) + heart_shards(P)
    c = [heart_whole(P), bottle(P, 'bottle_red', 'heart', 'red', 'red'), bottle(P, 'bottle_yellow', 'star', 'yel', 'yel'), bottle(P, 'bottle_blue', 'drop', 'blu', 'blu'),
         bottle(P, 'bottle_white', 'cloud', 'whi', 'white', 'skyL')]
    c += [medicine(P, i) for i in (1, 2, 3, 4)] + [bowl(P)]
    g = [germ_star(P), germ_round(P), germ_moon(P), germ_drop(P)]
    st = g[0]
    top = lambda o, x, y: T.on_surface(o, (x, y, 1), (0, 0, -1))[0]
    ring = lambda o, r, n, a0: [tuple(top(o, r * cos(radians(a0 + 360 * i / n)), r * sin(radians(a0 + 360 * i / n)))) for i in range(n)]
    g += [dots(P, 'germ_star_dots3', [tuple(top(st, .056 * cos(radians(a)), .056 * sin(radians(a)))) for a in (90, 234, 306)]),
          dots(P, 'germ_star_dots5', ring(st, .056, 5, 90)),
          dots(P, 'germ_round_dots3', [tuple(top(g[1], .046 * cos(radians(a)), .046 * sin(radians(a)))) for a in (90, 215, 325)])]
    return a, b, s, c, g


def layout(objs):
    return {o.name: tuple(round(v, 4) for v in G_inv(o.location)) for o in objs}


def G_inv(v):
    return (v.x, v.z, -v.y)


if __name__ == '__main__':
    reset()
    P = M()
    a, b, s, c, g = build(P)
    objs = a + b + s + c + g
    finish(objs, 900)
    print('[ghép xong: vị trí game]', layout(s))
    ship('props_m10', objs)
    if 'preview' in sys.argv:
        T.studio()
        spin2 = {o.name: (24, 34) for o in objs}
        spin2.update({n: (20, 12) for n in ('bucket', 'ice', 'furball')})
        spin2['film'] = spin2['gash_tab'] = spin2['ribbon_bow'] = (-14, 52)
        sheet(a, os.path.join(SHOTS, 'props_viec_nho.png'), cols=6, fit=True, spin=spin2, step=.5, px=280)
        spin3 = {o.name: (10, 8) for o in objs}
        spin3.update({o.name: (0, 78) for o in g})
        for o in objs:
            o.location = o.location if o in s else (0, 0, 0)
        sheet(b + s + c[:1], os.path.join(SHOTS, 'props_manh_ghep.png'), cols=7, fit=True, spin=spin3, step=.5, px=250)
        sheet(c[1:] + g, os.path.join(SHOTS, 'props_lo_vi_trung.png'), cols=8, fit=True, spin=spin3, step=.5, px=240)
