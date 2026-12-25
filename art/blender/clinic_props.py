"""Vết thương và đồ nhỏ phòng khám -> src/assets/props_clinic.glb. Cùng luật với env_props.py:
gốc = điểm gắn trên da, Blender +Z (game +Y) hướng ra khỏi da; "phía trên" của hình dán là +Y Blender.
Lông dài khoảng 0.05 nên phần cần thấy của mỗi vết phải nằm cao hơn mức đó.
Mọi vết đều có ba lớp tương phản (viền rất sáng, thịt hồng, nét đậm) để đọc được trên lông trắng, cam và đen.
Hai khúc xương dựng dọc trục Z Blender (game Y), mặt trước -Y (game +Z), gốc ở giữa.
Chạy: sh art/blender/run.sh clinic_props.py [preview] [onpet]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
import env_tools as T
from env_props import chaikin
import clinic_tools as C


def M():
    return dict(
        rim=mat('wound_rim', '#ffd6d0', 0.6), skin=mat('wound_skin', '#ff9db0', 0.5), lip=mat('wound_lip', '#ffc9cf', 0.45), sore=mat('wound_sore', '#e0265f', 0.3),
        deep=mat('wound_deep', '#a80f45', 0.35), dirt=mat('wound_dirt', '#7a4a26', 0.7), dirtL=mat('wound_dirt_light', '#b07a42', 0.7),
        shine=mat('wound_shine', '#ffffff', 0.2), hot=mat('wound_hot', '#ff5583', 0.28), itch=mat('wound_itch', '#ffbcc6', 0.55), hotD=mat('wound_hot_dark', '#ee2f68', 0.3),
        mint=mat('cream_mint', '#7fecc8', 0.28), mintL=mat('cream_white', '#f6fffb', 0.3),
        bee=mat('sting_yellow', '#ffcf1f', 0.3), ink=mat('sting_ink', '#38231f', 0.35), tip=mat('sting_tip', '#fff1cf', 0.35),
        wood=mat('wood_light', '#f6c98a', 0.65), woodD=mat('wood_bark', '#7b431f', 0.75), woodL=mat('wood_cut', '#fff0cf', 0.6),
        bone=mat('bone', '#f4fbff', 0.35), boneD=mat('bone_line', '#24457f', 0.5), blush=mat('bone_blush', '#ff9fb4', 0.5), ouch=mat('bone_ouch', '#ffcc33', 0.35),
        heart=mat('sticker_heart', '#ff4f8f', 0.25), white=mat('sticker_white', '#fffaf5', 0.4), inkS=mat('sticker_ink', '#4a2b26', 0.35), cheek=mat('sticker_cheek', '#ffa9c4', 0.45),
        gold=mat('sticker_gold', '#ffc42e', 0.25),
    )


def pad(outline, h, m, rings=4, z=0.0, foot=0.030, power=1.0):
    """Mảng da phồng: mặt trên là puff, chân váy kéo xuống dưới lông để không thấy khe trên mặt cong."""
    o = puff(outline, h, rings, m, back=0, power=power)
    n = len(outline)
    vs = [tuple(v.co) for v in o.data.vertices]
    ring = [i for i in range(len(vs)) if abs(vs[i][2]) < 1e-9][:n]
    base = len(vs)
    vs += [(vs[i][0] * 0.93, vs[i][1] * 0.93, -foot) for i in ring]
    fs = [tuple(p.vertices) for p in o.data.polygons]
    fs += [(base + k, base + (k + 1) % n, ring[(k + 1) % n], ring[k]) for k in range(n)]
    bpy.data.objects.remove(o)
    return xf(obj('pad', vs, fs, m), (0, 0, z))


def blob2d(rx, ry, n=28, w=((3, .05, .4), (5, .03, 1.7))):
    """Viền tròn méo mềm."""
    out = []
    for i in range(n):
        a = 2 * pi * i / n
        f = 1 + sum(k * cos(m * a + p) for m, k, p in w)
        out.append((rx * f * cos(a), ry * f * sin(a)))
    return out


def on(o, x, y):
    p, n = T.on_surface(o, (x, y, 1), (0, 0, -1))
    return (p, n) if p is not None else (Vector((x, y, 0)), Vector((0, 0, 1)))


def spot(parts, base, r, m, x, y, k=(1, 1, .5), seg=9, rings=2, sink=.6, lift=0.0, rot=0):
    p, n = on(base, x, y)
    parts.append(xm(dome(r, seg, rings, m, k, sink=sink), frame(p + n * lift, n, (0, 1, 0)) @ Matrix.Rotation(radians(rot), 4, 'Z')))


def stroke(parts, base, pts, rad, m, seg=6, lift=0.0, cap=1):
    out = []
    for x, y in pts:
        p, n = on(base, x, y)
        out.append(p + n * lift)
    parts.append(tube(out, rad, seg, m, ref=(0, 0, 1), round_cap=cap))


def cut_base(Q, seg=7):
    """Một vết toạc dích dắc duy nhất dọc trục X, mép phồng sáng; khác hẳn dấu X của `scratch` và không giống cái miệng."""
    skin = pad(blob2d(0.103, 0.080, 24, ((3, .045, 1.2), (4, .03, .3))), 0.049, Q['rim'], 4, 0.006, 0.014, .85)
    parts = [skin]
    mid = pad(blob2d(0.084, 0.060, 20, ((3, .05, 1.2), (4, .04, .3))), 0.008, Q['skin'], 3, 0.0015, 0.004, .6)
    parts.append(conform(mid, skin, far=1))
    key = [(-0.072, -0.013), (-0.028, 0.017), (0.016, -0.018), (0.072, 0.012)]

    def curve(t):                                    # t từ -1 tới 1, góc dích dắc hơi bo
        u = (t + 1) / 2 * 3
        f = lambda q: [key[min(2, int(q))][k] + (key[min(2, int(q)) + 1][k] - key[min(2, int(q))][k]) * (q - min(2, int(q))) for k in (0, 1)]
        a, b, c = f(max(0, u - .16)), f(u), f(min(3, u + .16))
        return tuple((a[k] + b[k] * 2 + c[k]) / 4 for k in (0, 1))
    ts = [-1, -.72, -.45, -1 / 3, -.21, 0, .21, 1 / 3, .45, .72, 1]
    w = lambda t: max(0.0, 1 - abs(t) ** 2.4)
    stroke(parts, mid, [curve(t) for t in ts], [(0.0060 + 0.0030 * w(t), 0.0085 + 0.0095 * w(t)) for t in ts], Q['lip'], seg, 0.0010)
    stroke(parts, mid, [curve(t * .93) for t in ts], [(0.0070 + 0.0042 * w(t), 0.0040 + 0.0072 * w(t)) for t in ts], Q['sore'], seg, 0.0032)
    return parts, skin, mid, curve


def cut_clean(Q):
    parts, skin, mid, curve = cut_base(Q)
    # sạch bóng: đốm sáng và hai lấp lánh nhỏ
    spot(parts, skin, 1, Q['shine'], -0.058, 0.044, (.0165, .0066, .0022), 9, 1, 1, .001, 34)
    spot(parts, skin, 1, Q['shine'], -0.080, 0.024, (.0056, .0050, .0022), 7, 1, 1, .001, 34)
    for x, y, r in ((0.048, 0.034, .0150), (-0.034, -0.036, .0120)):
        o = puff([(r * (1 if i % 2 == 0 else .34) * cos(pi * i / 4), r * (1 if i % 2 == 0 else .34) * sin(pi * i / 4)) for i in range(8)], 0.0045, 2, Q['shine'], back=0)
        parts.append(conform(xf(o, (x, y, 0.0088)), skin))
    return join('cut_clean', parts)


def cut_grimy(Q):
    parts, skin, mid, curve = cut_base(Q, 6)
    # bùn khô dính quanh và vắt qua vết: mảng bẹt méo + hạt
    for x, y, rx, ry, a, m in ((-0.046, 0.036, .029, .019, 18, 'dirt'), (0.040, -0.038, .031, .018, -10, 'dirt'), (0.056, 0.028, .019, .015, 30, 'dirt'), (-0.038, -0.036, .021, .014, 8, 'dirtL'), (0.010, 0.046, .019, .011, -6, 'dirtL')):
        o = puff(blob2d(rx, ry, 9, ((3, .13, x * 90), (4, .07, y * 70))), 0.0100, 2, Q[m], back=0)
        parts.append(conform(xf(o, (x, y, 0.0010), (0, 0, a)), skin))
    for x, y, r, m in ((-0.006, 0.000, .0105, 'dirt'), (0.042, 0.002, .0085, 'dirtL'), (-0.050, 0.002, .0080, 'dirt'), (0.082, -0.010, .0078, 'dirtL'), (-0.080, 0.002, .0085, 'dirt')):
        spot(parts, mid if abs(x) < .06 and abs(y) < .03 else skin, r, Q[m], x, y, (1.15, .95, .75), 6, 1, .6, 0.006 if abs(x) < .06 and abs(y) < .01 else 0)
    return join('cut_grimy', parts)


def cream(Q):
    """Cục kem xoáy: chân bạc hà, vân trắng quấn lên chóp."""
    parts = []
    pts, rad = [], []
    n, turns, R, H = 28, 2.55, 0.050, 0.056
    for i in range(n + 1):
        t = i / n
        a = 2 * pi * turns * t - 1.2
        w = 0.0190 * (1 - t) ** .62 + 0.0058
        q = (R - 0.0195) * (1 - t) ** .95
        pts.append((q * cos(a), q * sin(a), 0.026 + H * t ** 1.12))
        rad.append((w, w * 1.02))
    pts[-1] = (0.004, 0.0, 0.026 + H * 1.12)
    rad[-1] = (0.0036, 0.0036)
    body = tube(pts, rad, 8, Q['mint'], ref=(0, 0, 1), round_cap=1)
    parts.append(body)
    parts.append(lathe([(0.030, 0.0), (0.040, 0.010), (0.037, 0.026), (0, 0.030)], 14, Q['mint']))
    # vân trắng chạy trên lưng xoáy
    vein = []
    for (x, y, z), (a, b) in list(zip(pts, rad))[1:-3]:
        d = Vector((x, y, 0))
        d = d.normalized() if d.length > 1e-4 else Vector((0, 0, 0))
        vein.append(Vector((x, y, z)) + d * b * .66 + Vector((0, 0, a * .72)))
    parts.append(tube(vein, [0.0052 * (1 - .55 * i / len(vein)) for i in range(len(vein))], 4, Q['mintL'], ref=(0, 0, 1), round_cap=1))
    return join('cream', parts)


def stinger(Q):
    """Ngòi ong: bầu sọc vàng nâu mập, ngả nghiêng để nhìn từ trên hay từ trước đều thấy sọc; mũi nhọn cắm vào da."""
    path = bez((0, 0, -0.012), (0, 0, 0.064), (0.006, 0.010, 0.104), (0.062, 0.088, 0.142), 24)
    r = lambda t: 0.0015 + 0.0085 * min(1, t / .30) if t < .36 else 0.010 + 0.0345 * sin(pi * min(1, (t - .36) / .64) ** .80) ** .60
    parts = []
    cuts = [(0, 9, 'ink'), (9, 13, 'bee'), (13, 16, 'ink'), (16, 19, 'bee'), (19, 21, 'ink'), (21, 24, 'bee')]
    rad = [max(0.0012, r(i / 24)) for i in range(25)]
    whole = tube(path, rad, 14, Q['ink'], round_cap=0)
    for m in ('bee',):
        whole.data.materials.append(Q[m])
    for f in whole.data.polygons[:]:
        ring = min(v // 14 for v in f.vertices)
        for a, b, m in cuts:
            if a <= ring < b and m == 'bee':
                f.material_index = 1
        if len(f.vertices) > 4 and ring > 5:
            f.material_index = 1
    parts.append(whole)
    d = (path[21] - path[15]).normalized()
    c = path[18]
    n = (Vector((-.45, -.05, 1)) - d * d.dot(Vector((-.45, -.05, 1)))).normalized()
    parts.append(xm(dome(1, 9, 2, Q['shine'], (.0065, .0150, .003), sink=1), frame(c + n * rad[18] * 1.0, n, d)))
    return join('stinger', parts)


def bump(Q):
    """Cục u: vòm tròn hồng bóng, chân loe sáng, đáy phẳng; nét xoáy trên đỉnh và mấy ngôi sao vàng kiểu cốc đầu trong truyện tranh."""
    parts = [lathe([(0.100, -0.010), (0.1015, 0.004), (0.098, 0.018), (0.090, 0.033), (0.076, 0.045)], 24, Q['rim'])]
    top = lathe([(0.076, 0.041), (0.0745, 0.060), (0.067, 0.082), (0.052, 0.100), (0.030, 0.111), (0, 0.115)], 24, Q['hot'])
    parts.append(top)
    parts.append(lathe([(0.082, 0.036), (0.0805, 0.046), (0.0755, 0.052)], 24, Q['skin']))
    p, n = T.on_surface(top, (-0.030, 0.030, 1), (0, 0, -1))
    parts.append(xm(dome(1, 10, 2, Q['shine'], (.0195, .0105, .003), sink=1), frame(p, n, (0, 1, 0)) @ Matrix.Rotation(radians(35), 4, 'Z')))
    p, n = T.on_surface(top, (-0.050, 0.008, 1), (0, 0, -1))
    parts.append(xm(dome(.0062, 8, 1, Q['shine'], (1, 1, .4), sink=1), frame(p, n)))
    pts, rad = [], []                                # nét xoáy lệch tâm
    for i in range(13):
        t = i / 12
        a, q = -1.1 + 2 * pi * 1.25 * t, .008 + .024 * t
        h, m = T.on_surface(top, (.014 + q * cos(a), -.012 + q * sin(a), 1), (0, 0, -1))
        pts.append(h + m * .0006)
        rad.append((.0022 + .0030 * sin(pi * min(1, .2 + t * .8)), .0060 * sin(pi * min(1, .25 + t * .70)) + .0012))
    parts.append(tube(pts, rad, 5, Q['hotD'], ref=(0, 0, 1), round_cap=1))
    for a, r, w in ((22, .101, .0230), (143, .102, .0205), (262, .103, .0230)):
        o = puff(star2d(w, .55, 5, 1, .30), .0085, 1, Q['bee'], back=.004)
        c = Vector((r * cos(radians(a)), r * sin(radians(a)), .056))
        parts.append(xm(o, frame(c, Vector((cos(radians(a)) * .55, sin(radians(a)) * .55, 1)), (0, 1, 0)) @ Matrix.Rotation(radians(a), 4, 'Z')))
    return join('bump', parts)


def rash(Q):
    """Phát ban: mảng hồng cong nhẹ viền sáng, chấm hồng đậm nổi hạt to nhỏ."""
    base = pad(blob2d(0.103, 0.093, 26, ((5, .05, .4), (3, .03, 1.5))), 0.047, Q['rim'], 4, 0.006, 0.014, .85)
    parts = [base]
    mid = pad(blob2d(0.088, 0.078, 22, ((5, .055, .4), (3, .035, 1.5))), 0.0070, Q['itch'], 3, 0.0015, 0.004, .6)
    parts.append(conform(mid, base))
    for x, y, r in ((0.004, 0.004, .0195), (-0.044, 0.020, .0155), (0.046, 0.024, .0170), (0.034, -0.034, .0145), (-0.024, -0.037, .0165), (0.002, 0.050, .0130), (-0.066, -0.012, .0105), (0.071, -0.010, .0105),
                    (-0.040, 0.053, .0085), (0.004, -0.060, .0095)):
        big = r > .0140
        if big:
            spot(parts, mid, r * 1.28, Q['skin'], x, y, (1, 1, .16), 10, 1, 1)
        spot(parts, mid, r * (.86 if big else 1), Q['sore'], x, y, (1, 1, .62), 10 if big else 7, 2 if big else 1, .5)
    return join('rash', parts)


def splinter(Q):
    """Dằm gỗ mập: thân gỗ sáng, vỏ nâu chạy dọc hai cạnh, đầu gãy răng cưa màu kem."""
    d = Vector((0.62, 0.30, 0.86)).normalized()
    side = d.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(d).normalized()
    L = 0.168
    prof = [(-0.020, .10), (0.020, .42), (0.060, .72), (0.100, .92), (L * .80, 1.0)]
    out = [(-1.0, .10), (-.72, .72), (0, .95), (.72, .72), (1.0, .10), (.72, -.62), (0, -.85), (-.72, -.62)]
    W, H = 0.0275, 0.0205
    verts, faces, mi = [], [], []
    for t, k in prof:
        for a, b in out:
            verts.append(d * t + side * a * W * k + up * b * H * k)
    n = len(out)
    jag = [0.012, 0.030, 0.008, 0.036, 0.016, 0.028, 0.006, 0.022]
    for (a, b), j in zip(out, jag):
        verts.append(d * (L * .80 + j) + side * a * W * .96 + up * b * H * .96)
    rows = len(prof) + 1
    for r in range(rows - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append((r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i))
            mi.append(1 if i in (0, 3, 4, 7) else 0)
    c = len(verts)
    verts.append(d * (L * .80 + 0.004))
    for i in range(n):
        faces.append(((rows - 1) * n + i, (rows - 1) * n + (i + 1) % n, c))
        mi.append(2)
    faces.append(tuple(reversed(range(n))))
    mi.append(1)
    o = obj('splinter', verts, faces, Q['wood'])
    o.data.materials.append(Q['woodD']); o.data.materials.append(Q['woodL'])
    for f, i in zip(o.data.polygons, mi):
        f.material_index = i
    fix_normals_local(o)
    o.data.set_sharp_from_angle(angle=radians(38))
    parts = [o]
    # vân gỗ và một xơ tách
    for a, t0, t1 in ((-.30, .050, .118), (.32, .072, .126)):
        pts = [d * t + side * a * W * k + up * (H * (.95 - .30 * abs(a)) * k + .0006) for t, k in ((t0, .66), ((t0 + t1) / 2, .84), (t1, .95))]
        parts.append(tube(pts, [.0012, .0024, .0014], 5, Q['woodD'], round_cap=0))
    b = d * .088 + side * W * .72
    parts.append(tube([b, b + d * .018 + side * .010, b + d * .040 + side * .015 + up * .004], [.0062, .0050, .0012], 5, Q['woodD'], round_cap=0))
    return join('splinter', parts)


def fix_normals_local(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    c = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    if sum(f.normal.dot(f.calc_center_median() - c) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()


BL, BW, BK = 0.34, 0.086, 0.054        # dài, eo, bán kính đầu


def bone_face(Q, parts, z, mood, y):
    """Mặt nhỏ ở đầu xương trên."""
    f = lambda x, zz: Vector((x, y, z + zz))
    for s in (-1, 1):
        if mood == 'ok':
            parts.append(tube([f(s * .026 - .0115, -.003), f(s * .026 - .006, .0065), f(s * .026 + .006, .0065), f(s * .026 + .0115, -.003)], .0036, 5, Q['boneD'], round_cap=1))
        else:
            parts.append(xm(dome(.0085, 8, 1, Q['boneD'], (.9, 1.15, .45), sink=.6), frame(f(s * .026, 0), (0, -1, 0), (0, 0, 1))))
            parts.append(xm(dome(.0030, 5, 1, Q['bone'], (1, 1, .5), sink=.6), frame(f(s * .026 - .0025, .0035) + Vector((0, -.0034, 0)), (0, -1, 0), (0, 0, 1))))
            parts.append(tube([f(s * .016, .0175), f(s * .026, .0170), f(s * .036, .0115)], .0028, 4, Q['boneD'], round_cap=1))
        parts.append(xm(dome(.0088, 8, 1, Q['blush'], (1.25, .8, .16), sink=1), frame(f(s * .047, -.0135), (0, -1, 0), (0, 0, 1))))
    c, d = (-.0140, -.0195) if mood == 'ok' else (-.0205, -.0150)
    parts.append(tube([f(-.0095, c), f(-.0045, d), f(.0045, d), f(.0095, c)], .0030, 5, Q['boneD'], round_cap=1))


def bone_ok(Q):
    out = T.bone2d(BL, BW, BK, 7)
    o = xf(T.fat2d(out, 0.056, 0.022, 2, Q['bone']), rot=(90, 0, 0))
    parts = [xf(o, rot=(0, 90, 0))]
    bone_face(Q, parts, BL / 2 - BK * 1.02, 'ok', -0.0285)
    # tim nhỏ ở chỗ vừa lành
    parts.append(xf(puff(heart2d(18, 0.050), 0.009, 2, Q['heart'], back=0), (0, -0.0275, -0.004), (90, 0, 0)))
    return join('bone_ok', parts)


def bone_icon(Q):
    """Chỉ dùng cho icon: xương trơn, một vết nứt to đậm để đọc được ở 56 px."""
    o = xf(xf(T.fat2d(T.bone2d(BL, BW + .012, BK, 10), 0.056, 0.022, 3, Q['bone']), rot=(90, 0, 0)), rot=(0, 90, 0))
    zig = [(-0.052, .020), (-0.020, .014), (-0.004, -.016), (0.016, .014), (0.034, -.014), (0.052, -.018)]
    k = tube([(x, -0.030, z) for x, z in zig], [(.0065, .0065)] * len(zig), 6, Q['boneD'], ref=(0, 1, 0), round_cap=1)
    return join('bone_icon', [o, k])


def bone_crack(Q):
    """Xương nứt: khe răng cưa đậm cắt đôi thân, hai nửa gập nhẹ, mấy tia "ui da" vàng."""
    o = xf(T.fat2d(T.bone2d(BL, BW, BK, 5)[::1], 0.056, 0.020, 1, Q['bone']), rot=(90, 0, 0))
    xf(o, rot=(0, 90, 0))
    zig = [(-0.085, .016), (-0.030, .016), (-0.012, -.012), (0.010, .013), (0.028, -.014), (0.085, -.014)]
    gap = 0.0055
    verts, faces = [], []
    for y in (-.06, .06):
        verts += [(x, y, z + gap) for x, z in zig] + [(x, y, z - gap) for x, z in reversed(zig)]
    n = len(zig) * 2
    faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    k = obj('khe', verts, faces, Q['boneD'], False)
    bm = bmesh.new(); bm.from_mesh(k.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(k.data); bm.free()
    while o.data.uv_layers:
        o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.materials.append(Q['boneD'])
    select_only([o])
    md = o.modifiers.new('b', 'BOOLEAN')
    md.object, md.operation, md.solver = k, 'DIFFERENCE', 'EXACT'
    md.material_mode = 'TRANSFER'
    bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.data.objects.remove(k)
    # nửa nào nằm trên khe thì gập sang phải, nửa dưới gập sang trái: tách theo mảnh rời
    bm = bmesh.new(); bm.from_mesh(o.data)
    seen = set()
    for v0 in bm.verts:
        if v0 in seen:
            continue
        st, part = [v0], []
        seen.add(v0)
        while st:
            v = st.pop(); part.append(v)
            for e in v.link_edges:
                w = e.other_vert(v)
                if w not in seen:
                    seen.add(w); st.append(w)
        s = 1 if sum(v.co.z for v in part) > 0 else -1
        R = Matrix.Translation((0, 0, s * .0015)) @ Matrix.Rotation(radians(5.5 * s), 4, 'Y')
        for v in part:
            v.co = R @ v.co
    bm.to_mesh(o.data); bm.free()
    o.data.set_sharp_from_angle(angle=radians(48))
    parts = [o, xf(rbox((0.058, 0.026, 0.050), 0, 1, Q['boneD']), (0, 0.006, 0))]
    m0 = len(parts)
    bone_face(Q, parts, BL / 2 - BK * 1.02, 'sad', -0.0285)
    for q in parts[m0:]:
        xf(q, (0, 0, .0015), (0, 5.5, 0))
    for pts in ([(0.012, .022), (0.021, .036), (0.014, .050)], [(-0.016, -.018), (-0.025, -.034), (-0.018, -.047)]):
        parts.append(tube([(x, -0.0283, z) for x, z in pts], [.0034, .0028, .0010], 4, Q['boneD'], round_cap=0))
    for s in (-1, 1):
        for a, r0, r1 in ((26, .064, .088), (-2, .060, .090), (-30, .064, .088)):
            u = Vector((s * cos(radians(a)), 0, sin(radians(a))))
            parts.append(tube([u * r0 + Vector((0, -.012, 0)), u * r1 + Vector((0, -.012, 0))], [(.0066, .0066), (.0044, .0044)], 5, Q['ouch'], round_cap=0))
    return join('bone_crack', parts)


def heart_round(w, n=30):
    """Tim mập mũi tròn (heart2d có mũi nhọn, bo sẽ ra gai)."""
    p = [q for q in heart2d(n, w)]
    for _ in range(2):
        p = [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) if b[1] < -.12 * w else b for a, b, c in zip(p[-1:] + p[:-1], p, p[1:] + p[:1])]
    return p


def sticker(Q):
    """Miếng dán khen: tim hồng cười, viền trắng cắt bế, mép vàng mảnh."""
    parts = []
    W = 0.140
    bow = lambda x, y: -3.2 * x * x - .6 * y * y        # ôm quanh tay chân đã quấn bột
    def layer(w, h, m, z, rings):
        o = puff(heart_round(w, 26), h, rings, m, back=0)
        return xf(o, (0, 0, z))
    parts.append(pad(heart_round(W, 26), 0.006, Q['white'], 2, 0.006, 0.006, .6))
    g = layer(W * .800, 0.012, Q['heart'], 0.0110, 3)
    parts.append(xf(g, (0, .0015, 0)))
    y0 = 0.006
    for s in (-1, 1):
        spot(parts, g, .0085, Q['inkS'], s * .0200, y0 + .006, (.88, 1.18, .40), 9, 2, .6)
        p, n = on(g, s * .0200 - .0026, y0 + .0105)
        parts.append(dome(.0030, 5, 1, Q['white'], (1, 1, .5), loc=p + Vector((0, 0, .0028))))
        spot(parts, g, .0095, Q['cheek'], s * .0355, y0 - .006, (1.15, .75, .14), 8, 1, 1)
    pts = []
    for x, y in ((-.0120, -.0070), (-.0068, -.0126), (0, -.0145), (.0068, -.0126), (.0120, -.0070)):
        p, n = on(g, x, y0 + y)
        pts.append(p + n * .0008)
    parts.append(tube(pts, .0032, 5, Q['inkS'], round_cap=1))
    spot(parts, g, 1, Q['white'], -0.0365, 0.030, (.0085, .0050, .0018), 8, 1, 1, 0, 38)
    for o in parts:
        for v in o.data.vertices:
            v.co.z += bow(v.co.x, v.co.y)
        o.data.update()
    return xf(join('sticker', parts), (0, 0, 0.022))


ORDER = ('cut_grimy', 'cut_clean', 'cream', 'stinger', 'bump', 'rash', 'splinter', 'bone_crack', 'bone_ok', 'sticker')


def build():
    Q = M()
    objs = [globals()[n](Q) for n in ORDER]
    for o in objs:
        while o.data.uv_layers:
            o.data.uv_layers.remove(o.data.uv_layers[0])
        weighted_normals(o)
        if tris(o) > 900:
            print('!! QUÁ 900 tam giác:', o.name, tris(o))
    return objs


if __name__ == '__main__':
    reset()
    objs = build()
    check_normals(objs)
    export(os.path.join(ASSETS, 'props_clinic.glb'), objs)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'art', 'clinic_props.blend'))
    if 'preview' in sys.argv:
        T.studio()
        flat, stand = objs[:7] + objs[9:], objs[7:9]
        for o in flat:                               # vết dán: dựng đứng cho thấy như trên bụng thú
            xf(o, rot=(90, 0, 0))
        C.sheet(objs, os.path.join(RENDERS, 'clinic_props_front.png'), step=0.36, pitch=0)
        C.sheet(objs, os.path.join(RENDERS, 'clinic_props_34.png'), step=0.36, yaw=48, pitch=14)
