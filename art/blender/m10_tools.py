"""Năm dụng cụ M10 -> art/m10/tools_m10.glb. Gốc = điểm chạm vào thú, +Y Blender = vào thú, người chơi nhìn từ -Y.
Bàn tay người chơi đi từ dưới màn hình lên, nên găng và tông đơ có cổ tay / cán hướng XUỐNG và về phía người chơi: trong game không cần `turn`.
Node con: tool_mist/bubble (gốc ở miệng vòi, code kéo to nhỏ).
sh art/blender/run.sh m10_tools.py [preview]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from m10_lib import *


def glove(P):
    """Găng chân thú nhìn từ mu bàn tay: ba ngón mập, ngón cái bên trái, cổ găng bông; lòng bàn tay có đệm hồng."""
    skin = [xf(T.superball(0.112, 0.062, 0.094, 0.80, 24, 14), (0, 0, -0.012))]
    fing = [(-0.062, 0.050, -0.088, 0.092, .050), (0.002, 0.060, 0.002, 0.114, .052), (0.064, 0.050, 0.092, 0.090, .050)]
    for x0, z0, x1, z1, r in fing:
        skin.append(capsule((x0, 0, z0 - .03), (x1, 0.012, z1), r * .98, r))
    skin.append(capsule((-0.070, 0.004, -0.050), (-0.142, 0.018, -0.002), .043, .044))
    skin.append(capsule((0, 0, -0.080), (0, 0, -0.130), .076, .073))
    body = blend(skin, .0078, 5, 1000, P['lilac'])
    parts = [body]
    # đệm chân ở lòng bàn tay (+Y) và dấu chân nhỏ trên mu (-Y)
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons([v.co[:] for v in body.data.vertices], [p.vertices[:] for p in body.data.polygons])

    def lay(o, side):
        """o phẳng XY, dày +Z -> áp vào mặt side (+1 lòng, -1 mu); X, Y cục bộ thành X, Z."""
        for v in o.data.vertices:
            x, y, h = v.co
            hit = bvh.ray_cast(Vector((x, side, y)), Vector((0, -side, 0)))
            v.co = hit[0] + hit[1] * (h - .002) if hit[0] is not None else Vector((x, 0, y))
        if side > 0:
            o.data.flip_normals()
        o.data.update()
        parts.append(o)
    for x0, z0, x1, z1, r in fing:
        lay(xf(puff(ellipse2d(.029, .034, 14), .013, 2, P['pad'], back=0), (x1 * .985, z1 + .002, 0)), 1)
    lay(xf(puff([(x * 1.12, y * 1.06) for x, y in chaikin([(-.066, -.022), (-.046, -.052), (-.014, -.049), (.014, -.049), (.046, -.052), (.066, -.022), (.034, .030), (0, .048), (-.034, .030)], 2)], .018, 3, P['pad'], back=0), (0, -.022, 0)), 1)
    lay(xf(paw(P['pinkL'], .112, .075, 2, 10), (0, -.020, 0)), -1)
    # cổ găng: vành bông trắng và dải vàng
    cz = -0.118
    parts.append(xf(lathe([(.060, -.030), (.080, -.027), (.084, -.014), (.082, .002), (.072, .010)], 20, P['gold']), (0, 0, cz - .012)))
    roll = lathe(arc(.072, 0, .026, -100, 100, 6), 24, P['cuff'])
    for v in roll.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        k = 1 + .055 * cos(8 * a)
        v.co.x *= k
        v.co.y *= k
    parts.append(xf(roll, (0, 0, cz - .052)))
    parts.append(xf(lathe([(.074, 0), (.056, .010), (0, .012)], 16, P['lilacD']), (0, 0, cz - .070), (180, 0, 0)))
    for o in parts:
        xf(o, scale=(1, .92, 1))
    for o in parts:
        xf(o, (0, -.070, 0), (-20, 0, 0))
    return join('tool_glove', parts)


def clipper(P):
    """Tông đơ gấu bạc hà: lưỡi lược thép ở trên cùng, mặt gấu dưới lưỡi, cán hồng dốc xuống về phía người chơi."""
    parts = []
    # thân: đầu gấu phình, eo, cán
    sec = [(-.352, 0, 0, 1), (-.350, .020, .018, 1), (-.340, .036, .033, .95), (-.318, .044, .040, .92), (-.270, .043, .039, .92), (-.215, .040, .037, .92),
           (-.178, .043, .040, .92), (-.166, .046, .043, .92)]
    parts.append(C.loft(sec, 18, P['pink']))
    parts.append(xf(lathe([(.044, -.012), (.053, -.008), (.055, 0), (.053, .008), (.044, .012)], 16, P['gold']), (0, 0, -.162), scale=(1, .93, 1)))
    head = C.loft([(-.160, .040, .038, .95), (-.148, .062, .050, .9), (-.125, .078, .057, .86), (-.098, .083, .058, .84), (-.070, .077, .052, .84), (-.052, .066, .042, .84), (-.044, .050, .030, .86), (-.042, 0, 0, 1)], 20, P['bear'])
    parts.append(head)
    for s in (-1, 1):
        parts.append(xf(ball(.030, 10, 7, P['bear'], (1, .62, 1)), (s * .070, .002, -.050)))
        parts.append(xf(dome(.0175, 10, 2, P['pinkL'], (1, 1, .35)), (s * .072, -.0145, -.050), (90, 0, 0)))
    # mõm, mũi, mắt, má
    muz = dome(.032, 12, 2, P['cuff'], (1.2, .84, .42), sink=.5)
    p, n = C.stick_on(parts, head, muz, 0, -.121)
    parts.append(xm(dome(.0098, 9, 2, P['ink'], (1.25, .85, .6), sink=.3), frame(p + n * .0125 + Vector((0, 0, .010)), n, (0, 0, 1))))
    parts.append(tube([p + n * .0135 + Vector((x, 0, z)) for x, z in ((-.010, -.0065), (-.005, -.011), (0, -.0075), (.005, -.011), (.010, -.0065))], .0024, 5, P['ink'], round_cap=1))
    for s in (-1, 1):
        C.stick_on(parts, head, dome(.0118, 10, 3, P['ink'], (.86, 1.15, .45), sink=.5), s * .037, -.093)
        C.stick_on(parts, head, dome(.0042, 6, 1, P['white'], (1, 1, .6)), s * .037 - .0035, -.0885, .0045)
        C.stick_on(parts, head, dome(.0125, 9, 1, P['blush'], (1.15, .72, .14), sink=1), s * .060, -.115)
    # lưỡi: bệ thép, lược dưới 9 răng, lưỡi chạy hồng nhỏ phía trước
    parts.append(xf(rbox((.118, .034, .026), .008, 1, P['steelD']), (0, .010, -.034)))
    parts.append(xf(rbox((.146, .016, .028), .006, 1, P['steel']), (0, .012, -.015)))
    for i in range(7):
        x = (i - 3) * .0205
        parts.append(tube([(x, .012, -.010), (x, .012, .021)], [(.0072, .0080), (.0062, .0068)], 7, P['steel'], ref=(0, 1, 0), round_cap=1))
    parts.append(xf(rbox((.112, .012, .018), .005, 1, P['gold']), (0, -.004, -.008)))
    # gân cầm tay và nút trượt vàng ở mặt trước
    for z in (-.232, -.252, -.272, -.292):
        for s in (-1, 1):
            parts.append(xf(ball(.0085, 6, 4, P['pinkL'], (.55, 1.9, .6)), (s * .0405, 0, z)))
    grip = parts[0]
    C.stick_on(parts, grip, rbox((.024, .040, .012), .0055, 1, P['gold']), 0, -.205, .002)
    C.stick_on(parts, grip, puff(heart2d(16, .034), .008, 2, P['pinkL'], back=0), 0, -.275, -.0005)
    for o in parts:
        xf(o, (0, -.022, -.030))
        xf(o, rot=(-30, 0, 0), scale=1.22)
    return join('tool_clipper', parts)


def polish(P):
    """Miếng đánh bóng tròn: vành bông trắng dày, lưng bạc hà, quai hồng, sao vàng."""
    parts = []
    # trục cục bộ +Z = lưng (về người chơi); mặt bông ở z = 0
    N = 40
    prof = [(0, .004), (.070, .000), (.118, .003), (.146, .016), (.156, .036), (.150, .055), (.128, .066), (.104, .068)]
    pad = lathe(prof, N, P['tuft'])
    for v in pad.data.vertices:                      # các múi bông quanh vành
        r = math.hypot(v.co.x, v.co.y)
        a = math.atan2(v.co.y, v.co.x)
        k = max(0, (r - .10) / .056)
        f = 1 + .085 * k * (abs(cos(5 * a)) ** .8 - .45)
        v.co.x *= f
        v.co.y *= f
        v.co.z += .005 * k * cos(10 * a)
    parts.append(pad)
    parts.append(lathe([(.118, .058), (.124, .064), (.124, .074), (.117, .082)], 32, P['gold']))
    back = lathe([(.118, .078), (.112, .092), (.094, .108), (.064, .119), (.030, .123), (0, .124)], 28, P['bear'])
    parts.append(back)
    # quai cầm hồng bắc ngang lưng
    pts = bez((-.094, 0, .098), (-.066, 0, .182), (.066, 0, .182), (.094, 0, .098), 12)
    parts.append(tube(pts, [(.0105, .030 + .006 * sin(pi * i / 12)) for i in range(13)], 10, P['pink'], ref=(0, 0, 1), cap=False))
    for s in (-1, 1):
        parts.append(xm(dome(.018, 10, 2, P['gold'], (1, 1, .55)), frame((s * .092, 0, .109), (s * .75, 0, 1))))
    parts.append(xf(puff(star2d(.030, .56, 5, 2, .4), .011, 2, P['gold'], back=0), (0, 0, .1705)))
    # hai vệt sáng hoạt hình trên lưng tím
    for a, l in ((128, 24), (158, 7)):
        q = []
        for i in range(5 if l > 9 else 3):
            t = radians(a - l / 2 + l * i / (4 if l > 9 else 2))
            q.append((.098 * cos(t), .098 * sin(t), .1075))
        parts.append(tube(q, [(.0022, .0062)] * len(q), 5, P['shine'], ref=(0, 0, 1), round_cap=1))
    for o in parts:
        xf(o, rot=(90, 0, 0))                        # +Z cục bộ -> -Y (người chơi)
        xf(o, rot=(0, -14, 0))
    return join('tool_polish', parts)


def cloud(m, w=.1, h=.02, seg=8, rings=2):
    """Đám mây dẹt hướng +Z: bốn múi tròn trên đáy phẳng."""
    out = []
    for cx, cy, r in ((-.28, -.02, .22), (-.04, .13, .27), (.24, .02, .235), (.40, -.10, .15), (-.44, -.10, .14)):
        out.append(xf(dome(r, 11, 2, m, (1, 1, h / w / r * .9 * (r / .27)), sink=.3), (cx, cy, 0)))
    o = blend_flat(out)
    return xf(o, scale=(w, w, w))


def blend_flat(parts):
    return join('cloud', parts)


def mist(P):
    """Mặt nạ hơi ấm: chén tím nhạt, đệm hồng ôm mõm, mây trắng, vòi vàng thổi bong bóng, dây xanh cong xuống."""
    parts = []
    # cục bộ +Z = về người chơi; miệng chén ở z = -0.035 (bọc quanh mõm)
    cup = lathe([(.112, -.030), (.116, -.010), (.110, .022), (.094, .056), (.066, .082), (.034, .094), (0, .097)], 26, P['orchid'])
    parts.append(cup)
    parts.append(lathe([(0, .088), (.034, .085), (.064, .073), (.090, .050), (.104, .020), (.109, -.010), (.108, -.030)][::-1], 16, P['lilacD']))
    ring = lathe(arc(.118, -.030, .0255, 0, 360, 7)[:-1] + [arc(.118, -.030, .0255, 0, 360, 7)[0]], 26, P['pink'])
    parts.append(fix_normals(weld(ring)))
    for o in parts:
        xf(o, scale=(1, .92, 1))
    cl = cloud(P['white'], .128, .022)
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons([v.co[:] for v in cup.data.vertices], [p.vertices[:] for p in cup.data.polygons])
    for v in cl.data.vertices:
        hit = bvh.ray_cast(Vector((v.co.x, v.co.y - .010, 1)), Vector((0, 0, -1)))
        v.co = hit[0] + hit[1] * v.co.z
    cl.data.update()
    parts.append(cl)
    # vòi vàng chếch sang phải: bong bóng phồng trên má, không che mắt và mũi
    d = Vector((.88, -.04, .46)).normalized()
    b = Vector((.078, -.004, .058))
    parts.append(xm(lathe([(.022, -.020), (.022, .018), (.029, .022), (.031, .030), (.028, .038), (.020, .040), (.017, .030), (0, .028)], 16, P['gold']), frame(b, d, (0, 0, 1))))
    tip = b + d * .036
    # dây dẫn hơi từ đáy chén cong xuống
    h = bez((0, -.076, .052), (0, -.120, .085), (.012, -.165, .105), (.052, -.196, .102), 9)
    parts.append(xm(lathe([(.018, -.010), (.025, -.006), (.026, .006), (.020, .012)], 14, P['gold']), frame(h[1], h[2] - h[1], (1, 0, 0))))
    parts.append(tube(h, [.0165 + .0030 * (i % 2) for i in range(10)], 9, P['blue']))
    R = Matrix.Rotation(radians(90), 4, 'X')
    for o in parts:
        xm(o, R)
    o = join('tool_mist', parts)
    bub = ball(.074, 18, 11, P['bubble'])
    out = [bub]
    for a, l, w, r in ((128, 40, .0085, .0745), (165, 6, .0075, .0745)):
        q = []
        n = 5 if l > 9 else 2
        for i in range(n + 1):
            t = radians(a - l / 2 + l * i / n)
            e = radians(38)
            q.append(Vector((r * cos(t) * cos(e), r * sin(t) * cos(e), r * sin(e))))
        out.append(tube(q, [(.0016, w * (.6 + .4 * sin(pi * i / n))) for i in range(n + 1)], 5, P['bubbleL'], ref=(0, 0, 1), round_cap=1))
    k = d * .068
    for q in out:
        xf(q, k)
        xm(q, R)
    C.child(join('bubble', out), o, R @ tip)
    return o


def weld(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.to_mesh(o.data)
    bm.free()
    return o


def even(pts, n):
    """Chia lại đường cong thành n đoạn dài bằng nhau."""
    d = [0]
    for a, b in zip(pts, pts[1:]):
        d.append(d[-1] + (b - a).length)
    out, k = [], 0
    for i in range(n + 1):
        s = d[-1] * i / n
        while k < len(d) - 2 and d[k + 1] < s:
            k += 1
        out.append(pts[k].lerp(pts[k + 1], (s - d[k]) / max(1e-9, d[k + 1] - d[k])))
    return out


def ribbon_tool(P):
    """Cuộn ruy băng: hai má vàng, ruy băng hồng viền sáng, đuôi uốn thả xuống, đầu bịt vàng chạm vào lỗ."""
    parts = []
    # cuộn dựng dọc trục Z rồi xoay cho trục nằm ngang, má phải hé về người chơi
    W, R = .074, .092
    parts.append(lathe([(R, -W / 2), (R + .002, -W * .30), (R + .002, W * .30), (R, W / 2)], 26, P['rib']))
    for s in (-1, 1):
        parts.append(xf(lathe([(R + .0008, -.0045), (R + .0034, -.0035), (R + .0034, .0035), (R + .0008, .0045)], 26, P['ribL']), (0, 0, s * W * .33)))
        fl = lathe([(.030, -.004), (.102, -.004), (.115, .000), (.117, .009), (.110, .017), (.096, .019), (.040, .019), (.030, .013)], 26, P['gold'])
        xf(fl, (0, 0, W / 2), scale=1)
        if s < 0:
            xf(fl, scale=(1, 1, -1))
        parts.append(fl)
    parts.append(lathe([(.030, W / 2 + .013), (.030, -W / 2 - .013)], 12, P['purpleD']))
    for k in range(5):                               # chấm tím quanh má phía người chơi
        a = 2 * pi * k / 5 + pi / 2
        parts.append(xf(dome(.0135, 8, 2, P['purple'], (1, 1, .5)), (.072 * cos(a), .072 * sin(a), W / 2 + .0185)))
    c = Vector((.004, -.094, .262))
    M = Matrix.Translation(c) @ Matrix.Rotation(radians(48), 4, 'Z') @ Matrix.Rotation(radians(90), 4, 'X')
    ax = Vector((sin(radians(48)), -cos(radians(48)), 0))  # trục cuộn, má thấy được ở bên phải
    out = Vector((-ax.y, ax.x, 0)) * -1                    # hướng kính, về phía người chơi
    for o in parts:
        xm(o, M)
    if out.y > 0:
        out = -out
    r = R + .0045
    top = [c + out * r * cos(radians(a)) + Vector((0, 0, r * sin(radians(a)))) for a in (40, 18, 0)]
    e = top[-1]
    pts = C.catmull(top + [e + Vector((.002, -.004, -.050)), (e.x * .80, -.156, .158), (-.012, -.132, .118), (.020, -.092, .086), (.020, -.052, .056), (.004, -.018, .024)], 60)
    pts = even(pts, 24)
    n = len(pts) - 1
    ups = []
    for i, p in enumerate(pts):                      # bề ngang: từ trục cuộn xoay dần về X để mặt dải hướng người chơi
        t = (pts[min(i + 1, n)] - pts[max(i - 1, 0)]).normalized()
        side = ax.lerp(Vector((1, -.10, .10)), min(1, i / n * 1.6)).normalized()
        q = t.cross(side).normalized()
        ups.append(q if not ups or q.dot(ups[-1]) > 0 else -q)
    if ups[0].dot(out) < 0:
        ups = [-u for u in ups]
    tap = [1 - .66 * max(0, (i / n - .74) / .26) for i in range(n + 1)]
    parts.append(ribbon(pts, .062, ups, P['rib'], .0042, P['ribL'], tap))
    e = pts[-1]
    parts.append(tube([Vector((0, .002, .0)), Vector((0, -.004, .010)), e + Vector((0, -.004, .010))], [.0060, .0108, .0140], 10, P['gold'], round_cap=2))
    return join('tool_ribbon', parts)


ALL = (glove, clipper, polish, mist, ribbon_tool)


def build():
    P = palette()
    return [f(P) for f in ALL]


if __name__ == '__main__':
    reset()
    objs = build()
    finish(objs, 2500)
    ship('tools_m10', objs)
    if 'preview' in sys.argv:
        T.studio()
        sheet(objs, os.path.join(SHOTS, 'tools_front.png'))
        sheet(objs, os.path.join(SHOTS, 'tools_34.png'), yaw=42, pitch=12)
        sheet(objs, os.path.join(SHOTS, 'tools_back.png'), yaw=160, pitch=8)
