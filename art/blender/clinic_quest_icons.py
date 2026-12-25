"""19 icon loại vết 128x128 cho dòng nhiệm vụ trên HUD: vẽ VẤN ĐỀ, không vẽ dụng cụ; đọc được ở 28 px trên nền #FFF6EC.
Vì cỡ nhỏ nên mỗi icon chỉ có một bóng hình rõ và hai ba màu đậm, không dùng thẳng lưới trong props*.glb (nét quá mảnh) mà dựng lại
cùng màu, cùng dấu hiệu nhận ra: dích dắc của `cut`, sọc của `stinger`, sao của `bump`, chấm của `rash`, gỗ gãy của `splinter`.
sh art/blender/run.sh clinic_quest_icons.py [type...]  -> art/renders/icon/q_<type>.png (384)
python art/blender/clinic_quest_icons.py               -> src/assets/icons/q_<type>.webp + art/renders/quest_icons.png
"""
import sys, os
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, H)
NAMES = ['mud', 'leaf', 'thorn', 'burr', 'scratch', 'tangle', 'flea', 'cut', 'sting', 'bump', 'rash', 'fracture', 'fever', 'tummy', 'red_eye', 'splinter', 'bath', 'grime', 'goo']

try:
    import bpy
except ImportError:
    bpy = None

if bpy:
    from env_lib import *
    import env_tools as T
    from env_props import chaikin
    from clinic_tools import catmull

    # Dựng trong mặt phẳng XY, khung khoảng -0.5..0.5, +Z về phía người xem.
    def m(name, color, rough=.38):
        return mat('q_' + name, color, rough)

    INK = lambda: m('ink', '#3a2230')
    SHINE = lambda: m('shine', '#ffffff', .2)

    def at(o, x=0, y=0, z=0, r=0, s=1):
        return xf(o, (x, y, z), (0, 0, r), s)

    def radial(f, n=72):
        """Viền hình sao r = f(góc theo độ)."""
        return [(f(360 * i / n) * cos(2 * pi * i / n), f(360 * i / n) * sin(2 * pi * i / n)) for i in range(n)]

    def lobes(r0, L):
        d = lambda a, b: abs((a - b + 180) % 360 - 180)
        return lambda a: r0 + sum(h * math.exp(-(d(a, c) / w) ** 2) for c, h, w in L)

    def blob(out, h, mt, power=.75, rings=7, back=.02):
        return puff(out, h, rings, mt, back=back, power=power)

    def line(pts, w, mt, z=0.0, flat=.7, n=None, taper=False, cap=3):
        """Nét vẽ: ống dẹt chạy trong mặt phẳng XY."""
        P = catmull([(x, y, 0) for x, y in pts], n) if n else [Vector((x, y, 0)) for x, y in pts]
        k = len(P) - 1
        W = [w * (max(.10, sin(pi * i / k)) ** .7 if taper else 1) for i in range(k + 1)]
        return at(tube(P, [(q * flat, q) for q in W], 12, mt, ref=(0, 0, 1), round_cap=cap), z=z)

    def drop(r, mt):
        """Giọt nước mập, mũi hướng +Y."""
        return blob(radial(lambda a: r * (1 + 0.95 * math.exp(-(abs((a - 90 + 180) % 360 - 180) / 26) ** 1.3)), 48), r * .7, mt)

    def tear(parts, x, y, r, rot=0, z=.2):
        parts.append(at(drop(r, m('water', '#2fa4ff', .2)), x, y, z, rot))
        parts.append(at(dome(r * .26, 10, 3, SHINE(), (1, 1.4, .4)), x - r * .30, y - r * .05, z + r * .66))

    def zig(pts, w):
        return line(pts, w, m('raw', '#cf1550', .3), cap=3)

    # ------------------------------------------------------------ từng loại
    def mud():
        """Vũng bùn tròn bè, các thuỳ tròn, hai giọt bắn lên."""
        c, l = m('mud', '#7a3f1a', .3), m('mudL', '#b56a30', .3)
        f = lobes(.36, [(0, .10, 24), (48, .05, 18), (180, .11, 22), (132, .06, 18), (228, .09, 20), (272, .06, 16), (318, .10, 20)])
        p = [xf(blob(radial(f, 96), .17, c, .62), (0, -.10, 0), scale=(1, .74, 1))]
        p.append(at(blob(radial(lobes(1, [(20, .12, 40), (190, .15, 40)]), 56), .05, l, .6), -.02, -.075, .135, 0, (.245, .125, 1)))
        p.append(at(blob(radial(lambda a: 1, 40), .03, c, .6), -.01, -.075, .170, 0, (.120, .055, 1)))
        p.append(at(dome(.045, 14, 3, SHINE(), (1.6, .6, .25)), -.225, .035, .135, 24))
        for x, y, q, a in ((-.13, .285, .080, 14), (.175, .345, .098, -14)):
            p.append(at(drop(q, c), x, y, .0, a))
        return p

    def leaf():
        R = [(.215 * sin(pi * t ** .82) ** .9, -.40 + .86 * t) for t in [i / 24 for i in range(25)]]
        out = R + [(-x, y) for x, y in R[-2:0:-1]]
        p = [blob(out, .09, m('leaf', '#4fb52c'), .8, 6)]
        v = m('leafV', '#dcf78e')
        p.append(line([(0, -.36), (0, .36)], .021, v, .088, .6, 8, cap=2))
        for y in (-.17, .06):
            for s in (-1, 1):
                p.append(line([(0, y), (s * .125, y + .115)], .017, v, .070, .6, cap=2))
        p.append(line([(0, -.33), (.015, -.45), (.05, -.52)], .036, m('leafS', '#2f8420'), .0, .8, 6))
        return [at(o, r=-42) for o in p]

    def thorn():
        g, r, t = m('stem', '#4c9e35'), m('thorn', '#b5371f', .3), m('thornT', '#ffd694')
        p = [line([(-.42, -.42), (-.16, -.16), (.10, .07), (.30, .44)], .078, g, 0, .9, 14)]
        for x, y, a, k in ((-.215, -.175, 97, .98), (.055, -.005, -6, 1.02)):   # hai gai so le, cùng ngả về ngọn để không thành dấu X
            C = catmull([Vector(q) * k for q in ((-.05, 0, 0), (.13, .0, 0), (.27, .030, 0), (.405, .125, 0))], 12)
            rad = [.140 * k * (1 - i / 12) ** .75 + .012 for i in range(13)]
            p.append(at(tube(C[:10], rad[:10], 18, r, round_cap=0), x, y, .04, a))
            p.append(at(tube(C[9:], rad[9:], 18, t, round_cap=2), x, y, .04, a))
        return p

    def burr():
        p = [ball(.275, 32, 20, m('burr', '#6e3b16', .6))]
        s = m('burrS', '#b4712a', .5)
        dirs = [(cos(2 * pi * i / 11), sin(2 * pi * i / 11), .05) for i in range(11)] + [(.62 * cos(2 * pi * i / 6 + .3), .62 * sin(2 * pi * i / 6 + .3), .78) for i in range(6)] + [(0.05, .05, 1)]
        for d in dirs:
            d = Vector(d).normalized()
            q = d.cross(Vector((0, 0, 1)))
            q = q.normalized() * .045 if q.length > .1 else Vector((0, 0, 0))
            p.append(tube([d * .23, d * .34 + q * .2, d * .455 + q], [.062, .040, .010], 12, s, round_cap=1))
        return p

    def scratch():
        p = []
        for x, L, dy in ((-.235, .60, -.03), (.0, .84, .0), (.235, .60, .03)):     # ba vệt cào song song
            c = [(x - .055, dy - L / 2), (x + .035, dy), (x - .02, dy + L / 2)]
            p.append(line(c, .098, m('lip', '#ff9fb2'), 0, .35, 16, True))
            p.append(line([(a * .985 + .0, b * .90) for a, b in c], .060, m('raw', '#cf1550', .3), .03, .55, 16, True))
        return [at(o, r=-28) for o in p]

    def tangle():
        """Búi rối tròn: sợi mập quấn ba hướng trên lõi sẫm, hai đầu sợi xoăn thò ra. Không có chỏm nhọn (dễ thành quả ké, bông hoa)."""
        d, a, b = m('hairD', '#8a4313', .7), m('hair', '#ee9a30', .5), m('hairL', '#ffcb7a', .5)
        R0 = .315
        p = [ball(R0 * .93, 32, 20, d)]

        def band(rz, off, a0, a1, mt, lift):                     # cung tròn nhỏ của mặt cầu, lệch off, quay rz, chạy từ a0 tới a1
            M3 = Matrix.Rotation(radians(rz), 3, 'Z')
            q = math.sqrt(1 - off * off)
            pts = [M3 @ Vector((q * cos(radians(t)), off + .05 * sin(radians(t * 2 + rz)), q * sin(radians(t)))) * (R0 + lift) for t in [a0 + (a1 - a0) * i / 24 for i in range(25)]]
            p.append(tube(pts, .043, 10, mt, round_cap=3))
        for off, mt in ((-.62, a), (-.26, b), (.12, a), (.50, b), (.80, a)):
            band(28, off, -8, 188, mt, 0)
        for off, mt in ((-.42, b), (-.02, a), (.36, b)):
            band(-62, off, 18, 150, mt, .040)
        band(80, .30, 40, 128, a, .078)
        p.append(line([(.22, -.22), (.36, -.32), (.47, -.24), (.42, -.12), (.52, -.03)], .040, a, .02, .9, 16))
        p.append(line([(-.20, .24), (-.30, .37), (-.42, .35), (-.40, .23), (-.52, .19)], .040, b, .02, .9, 16))
        return p

    def flea():
        k, l = m('flea', '#7b3fb0', .3), m('fleaL', '#4a2470')
        p = [ball(.29, 32, 20, k, (1.05, .96, .85), (0, -.03, 0))]
        for s in (-1, 1):
            for y, dy in ((.06, .10), (-.09, -.02), (-.22, -.15)):
                p.append(line([(s * .20, y), (s * .39, y + dy * .5 + .05), (s * .475, y + dy - .06)], .038, l, -.02, 1))
            p.append(line([(s * .09, .20), (s * .13, .33), (s * .22, .395)], .027, l, 0, 1, 6))
            p.append(ball(.055, 14, 10, m('fleaT', '#c79bf0'), loc=(s * .235, .405, 0)))
            p.append(xf(ball(.128, 24, 14, SHINE(), (1, 1.12, .55)), (s * .125, .055, .20)))
            p.append(xf(ball(.068, 18, 12, INK(), (1, 1.15, .5)), (s * .105, .04, .265)))
            p.append(xf(ball(.024, 10, 8, SHINE(), (1, 1, .5)), (s * .105 - .025, .07, .298)))
        p.append(line([(-.07, -.155), (0, -.195), (.07, -.155)], .019, INK(), .245, .7, 8))
        return p

    def cut():
        p = [blob(radial(lambda a: .43 * (1 + .035 * cos(radians(3 * a + 40))), 64), .13, m('skin', '#ff9db2'), .6)]
        p[0] = xf(p[0], scale=(1.05, .84, 1))
        z = [(-.33, -.085), (-.115, .125), (.095, -.125), (.33, .085)]
        p.append(at(line(z, .098, m('lipL', '#ffe3e4'), 0, .5), z=.115))
        p.append(at(line([(x * .97, y) for x, y in z], .058, m('raw', '#cf1550', .3), 0, .8), z=.14))
        for x, y, rx, ry, a in ((-.235, .225, .115, .078, 28), (.225, -.225, .125, .080, 18)):
            p.append(at(blob(radial(lobes(1, [(40, .18, 30), (200, .2, 40)]), 40), .05, m('mud', '#7a3f1a', .3), .6), x, y, .075, a, (rx, ry, 1)))
        return p

    def sting():
        y, k = m('bee', '#ffc414', .3), INK()
        n, L = 40, .335
        f = lambda t: .232 * max(0, 1 - abs(t) ** 2.5) ** .5
        p = []
        cuts = [(-1.0, -.62, k), (-.62, -.30, y), (-.30, .02, k), (.02, .92, y), (.92, 1.0, y)]
        for a, b, mt in cuts:
            ts = [a + (b - a) * i / 10 for i in range(11)]
            p.append(xf(lathe([(f(t), t * L) for t in ts], 32, mt), rot=(0, 90, 0)))
        p.append(xf(lathe([(.060, 0), (.034, .06), (0, .155)], 16, k), (-.315, 0, 0), (0, -90, 0)))      # ngòi
        p.append(xf(ball(.040, 16, 10, k, (.9, 1.15, .5)), (.175, .045, .195)))
        p.append(xf(ball(.014, 8, 6, SHINE(), (1, 1, .5)), (.165, .062, .216)))
        p.append(line([(.165, -.065), (.205, -.090), (.250, -.065)], .014, k, .165, .8, 6))
        for x, q in ((.20, 58), (.265, 30)):
            p.append(line([(x, .13), (x + .05 * cos(radians(q)) + .02, .25), (x + .16 * cos(radians(q)), .32)], .017, k, 0, 1, 6))
        w = m('wing', '#8fd3ff', .2)
        for x, yy, a, s in ((-.085, .275, 24, 1.0), (.055, .285, -18, .82)):
            o = blob([(.125 * cos(t) * (1 + .22 * sin(t)), .205 * sin(t)) for t in [2 * pi * i / 40 for i in range(40)]], .045, w)
            p.append(at(o, x, yy, .02 if s < 1 else .07, a, s))
        return [at(o, y=-.06, r=-10) for o in p]

    def bump():
        """Đầu bé thú có cục u hồng to trên đỉnh, sao vàng bay quanh."""
        fur, ear, pk = m('head', '#d98f45', .6), m('ear', '#a9622c', .6), m('lip', '#ff9fb2')
        p = [xf(blob(radial(lambda a: .40, 72), .22, fur, .6), (0, -.235, 0), scale=(1.06, .66, 1))]
        for s in (-1, 1):
            p.append(at(blob(radial(lambda a: .125, 40), .08, ear, .6), s * .355, -.075, -.03))
            p.append(line([(s * .235, -.235), (s * .165, -.265), (s * .095, -.235)], .027, INK(), .205, .7, 8))
        p.append(line([(-.055, -.375), (0, -.350), (.055, -.375)], .022, INK(), .205, .7, 8))
        # cục u tròn mọc lệch một bên, da đỏ loang quanh chân; có vành hoặc ở chính giữa thì thành cái mũ
        p.append(at(blob(radial(lambda a: .235, 48), .05, pk, .6), .060, .015, .110, 0, (1.05, .55, 1)))
        p.append(at(ball(1, 36, 22, m('hot', '#ff2f68', .22), (.190, .235, .17)), .060, .105, .10, -10))
        p.append(at(dome(.042, 14, 4, SHINE(), (.85, 1.5, .35)), .010, .195, .235, -24))
        for x, y, r, a in ((-.290, .235, .160, 12), (.400, .250, .125, -14)):
            p.append(at(soften(puff(star2d(r, .52, 5, 4, .30), .055, 5, m('star', '#ffb400', .28), back=.02), 2), x, y, 0, a))
        return p

    def rash():
        p = [blob(radial(lobes(.40, [(20, .06, 24), (95, .05, 24), (170, .06, 26), (245, .05, 24), (310, .05, 22)]), 96), .11, m('patch', '#ffb3bf'), .5)]
        for x, y, r in ((.01, .01, .105), (-.215, .13, .085), (.205, .17, .090), (.215, -.135, .080), (-.13, -.215, .088), (-.02, .29, .058), (.06, -.31, .055), (-.32, -.07, .052)):
            p.append(ball(r, 20, 12, m('dot', '#dd1c50', .3), (1, 1, .55), (x, y, .095)))
        return p

    def fracture():
        full = T.bone2d(1.06, .165, .126, 14)
        big = T.bone2d(1.14, .245, .166, 14)
        zz = [(.030, .30), (.045, .095), (-.055, .028), (.055, -.030), (-.045, -.095), (-.030, -.30)]
        p = []
        for s in (1, -1):
            for out, mt, z, dep, g, bev in ((big, m('boneO', '#2c4a86'), -.05, .10, .046, .02), (full, m('bone', '#f3faff', .3), 0, .13, .088, .030)):
                ins = [q[0] * s > .10 for q in out]
                k = next(i for i in range(len(out)) if ins[i] and not ins[i - 1])
                run = [out[(k + i) % len(out)] for i in range(len(out)) if ins[(k + i) % len(out)]]
                hw = abs(run[0][1])
                edge = [(x + s * g, max(-hw, min(hw, y))) for x, y in zz]
                edge = edge[1:-1] if len(edge) > 4 else edge
                edge = [(edge[0][0], hw)] + edge[1:-1] + [(edge[-1][0], -hw)]
                if run[-1][1] < 0:
                    edge = edge[::-1]
                o = T.fat2d(run + edge, dep, bev, 3, mt)
                p.append(at(o, .015 * s, -.035, z, 15 * s))
        for x, y, a in ((-.12, .235, 112), (.12, .235, 68), (0, .25, 90)):
            u = Vector((cos(radians(a)), sin(radians(a))))
            p.append(line([(x, y), (x + u.x * .12, y + u.y * .12)], .034, m('star', '#ffb400', .28), 0, .9))
        return [at(o, r=38) for o in p]

    def fever():
        p = []
        for i in range(10):
            a = 360 * i / 10 + 18
            ray = blob(chaikin([(-.095, -.06), (.095, -.06), (.022, .17), (-.022, .17)], 3), .05, m('ray', '#ff9a1f'))
            p.append(at(at(ray, 0, .325, -.03), r=a))
        p.append(blob(radial(lambda a: .30, 64), .17, m('hotface', '#f2392f', .3), .6))
        for s in (-1, 1):                                        # mắt lờ đờ
            p.append(line([(s * .060, .050), (s * .105, .000), (s * .150, -.010), (s * .195, .005)], .026, INK(), .165, .7, 8))
            p.append(line([(s * .070, .130), (s * .170, .085)], .020, INK(), .150, .7))
            p.append(at(dome(.05, 14, 3, m('cheek', '#ff8f6e'), (1.2, .7, .15), sink=1), s * .175, -.060, .14))
        p.append(line([(-.085, -.125), (-.04, -.100), (0, -.128), (.04, -.100), (.085, -.125)], .020, INK(), .160, .7, 14))
        tear(p, .245, .165, .098, 14, .16)
        return p

    def tummy():
        """Gấu bông ngồi, mặt nhăn, bụng to tròn có xoáy tím."""
        f, bl, d = m('fur', '#dd8a38', .6), m('belly', '#ffe6bd', .5), m('paw', '#b3611b', .6)
        p = []
        for s in (-1, 1):
            p.append(at(ball(.072, 18, 12, d, (1, 1, .7)), s * .165, .435, -.02))
            p.append(at(ball(.120, 20, 12, d, (1.05, .85, .9)), s * .265, -.435, .06, s * 20))
        p.append(xf(ball(.200, 28, 16, f, (1.10, .90, .8)), (0, .315, .02)))
        p.append(xf(ball(.385, 36, 22, f, (1.0, .92, .62)), (0, -.120, 0)))
        p.append(at(blob(radial(lambda a: .290, 72), .06, bl, .5), 0, -.130, .200))
        for s in (-1, 1):
            p.append(line([(s * .055, .345), (s * .115, .315)], .022, INK(), .175, .8))      # mắt nheo
            p.append(line([(s * .055, .290), (s * .115, .315)], .022, INK(), .175, .8))
            p.append(at(ball(.092, 20, 12, d, (1.3, .85, .7)), s * .335, -.115, .20, s * -30))
        q = [(.022 + .170 * i / 49, radians(-40 + 360 * 1.75 * i / 49)) for i in range(50)]
        p.append(tube([(r * cos(a), -.130 + r * sin(a), .262 - .08 * r) for r, a in q], [(.026, .038)] * 50, 10, m('swirl', '#7a35c9', .35), ref=(0, 0, 1), round_cap=3))
        return p

    def red_eye():
        alm = lambda w, h: [(w * cos(t), h * sin(t) * (1 - .10 * cos(t) ** 2)) for t in [2 * pi * i / 72 for i in range(72)]]
        p = [blob(alm(.485, .375), .07, m('sore', '#ec2f55', .4), .5)]
        p.append(at(blob(alm(.405, .295), .07, m('eyeW', '#ffe6e6', .25), .55), z=.045))
        for s in (-1, 1):                                        # tia đỏ
            for a, b in (((.385, .02), (.245, .035)), ((.33, .135), (.225, .10)), ((.33, -.115), (.225, -.075))):
                p.append(line([(s * a[0], a[1]), (s * b[0], b[1])], .015, m('sore', '#ec2f55', .4), .10, .5, cap=1))
        p.append(at(ball(.195, 32, 16, m('iris', '#8a4a22', .3), (1, 1, .32)), 0, .0, .09))
        p.append(at(ball(.118, 24, 14, INK(), (1, 1, .4)), 0, .0, .118))
        p.append(at(ball(.055, 16, 10, SHINE(), (1, 1, .5)), -.065, .075, .15))
        for a in (52, 90, 128):
            u = Vector((cos(radians(a)) * .46, sin(radians(a)) * .335))
            p.append(line([(u.x, u.y), (u.x * 1.16, u.y + .125)], .030, INK(), .02, .8))
        tear(p, .245, -.265, .135, 0, .15)
        return [at(o, y=.03) for o in p]

    def splinter():
        w, d, c = m('wood', '#e8a255', .6), m('bark', '#6d3410', .7), m('woodC', '#ffe3ae', .6)
        p = [at(blob(radial(lambda a: .20, 48), .07, m('patch2', '#ff7f9c'), .6), -.255, -.285, -.08, 0, (1.15, .85, 1))]
        p.append(at(blob(radial(lambda a: .10, 40), .03, m('raw', '#cf1550', .3), .6), -.255, -.285, -.018, 0, (1.15, .85, 1)))
        # mảnh gỗ dọc trục X: mũi nhọn trái, đầu gãy răng cưa phải
        body = [(-.50, .0), (-.10, -.105), (.36, -.135), (.44, -.065), (.36, -.020), (.50, .045), (.38, .085), (.45, .135), (.30, .140), (-.10, .085)]
        shard = [at(T.fat2d(body, .15, .022, 2, w), z=.06)]
        shard.append(at(T.fat2d([(-.47, -.010), (-.10, -.115), (.36, -.146), (.40, -.095), (.30, -.075), (-.10, -.050)], .17, .012, 2, d), z=.06))
        shard.append(at(T.fat2d([(.31, -.055), (.42, -.065), (.345, -.020), (.475, .045), (.365, .085), (.43, .128), (.31, .118), (.27, .03)], .165, .010, 1, c), z=.06))
        shard.append(line([(-.20, .020), (.0, .040), (.20, .050)], .016, d, .138, .5, 8, True, 1))
        p += [at(o, .035, .035, 0, 46) for o in shard]
        return p

    def bath():
        """Bồn hồng chân vàng đầy bọt, đầu gấu nhỏ ló lên giữa đống bọt."""
        pk, pl, gd = m('tub', '#f2569a', .25), m('tubL', '#ff9cc8', .25), m('gold', '#f5b021', .25)
        f1, f2 = m('foam', '#ffffff', .5), m('foamB', '#c9dcff', .5)
        br, bl = m('fur', '#b8713a', .6), m('muz', '#f3d3a6', .6)
        p = []
        for x in (-.24, .24):
            p.append(at(blob(radial(lambda a: 1, 24), .07, gd), x, -.385, -.06, 0, (.075, .070, 1)))
        tub = [(-.40, -.02), (-.39, -.14), (-.34, -.26), (-.25, -.335), (-.10, -.36), (.10, -.36), (.25, -.335), (.34, -.26), (.39, -.14), (.40, -.02)]
        p.append(at(blob(chaikin(tub, 1), .17, pk, .55), z=0))
        p.append(line([(-.43, -.02), (.43, -.02)], .052, pl, .09, flat=.9))
        p.append(at(dome(.05, 12, 3, SHINE(), (.5, 1.5, .3)), -.28, -.16, .150, 14))
        # đầu gấu
        for x in (-.165, .165):
            p.append(at(ball(.072, 14, 9, br, (1, 1, .6)), x, .385, -.04))
            p.append(at(ball(.038, 12, 7, bl, (1, 1, .5)), x, .385, .005))
        p.append(at(ball(.205, 26, 16, br, (1.08, .95, .6)), 0, .235, -.02))
        p.append(at(ball(.090, 16, 10, bl, (1.15, .8, .5)), 0, .175, .085))
        p.append(at(ball(.030, 10, 7, INK(), (1.3, .9, .6)), 0, .205, .130))
        for x in (-.092, .092):
            p.append(at(ball(.034, 12, 8, INK(), (1, 1.15, .5)), x, .270, .092))
            p.append(at(ball(.012, 8, 5, SHINE(), (1, 1, .5)), x - .008, .284, .110))
        # bọt: hàng sau xanh nhạt, hàng trước trắng, tràn qua vành bồn; một cục trên đầu
        for x, y, q in ((-.33, .10, .100), (.33, .10, .100), (-.20, .12, .085), (.21, .12, .085)):
            p.append(at(ball(q, 16, 11, f2, (1, 1, .7)), x, y, .01))
        for x, y, q in ((-.345, .035, .088), (-.215, .045, .098), (-.075, .035, .085), (.060, .040, .090), (.200, .045, .100), (.340, .030, .085), (-.27, -.075, .058), (.13, -.070, .055)):
            p.append(at(ball(q, 16, 11, f1, (1, 1, .7)), x, y, .13))
        for x, y, q in ((-.035, .425, .062), (.050, .430, .052), (.005, .475, .048)):
            p.append(at(ball(q, 14, 9, f1, (1, 1, .7)), x, y, .03))
        for x, y, q in ((-.40, .36, .050), (.41, .30, .062)):      # bong bóng bay
            p.append(at(ball(q, 16, 10, m('bub', '#7cc4ff', .15), (1, 1, .5)), x, y, 0))
            p.append(at(ball(q * .34, 10, 6, SHINE(), (1, 1, .4)), x - q * .3, y + q * .3, q * .42))
        return p

    def grime():
        """Mảng bẩn khô nâu xám, góc cạnh, nứt toác, hai mảnh bong ra. Không tròn, không bóng như bùn."""
        c, l = m('grime', '#4e4136', .85), m('grimeL', '#a08d77', .85)
        # các mảng khít nhau, khe chỉ hẹp như vết nứt; mảng góc trên phải đã bật ra
        plates = [[(-.40, .10), (-.33, .33), (-.10, .38), (-.03, .22), (-.09, .07), (-.24, .02)],
                  [(-.055, .385), (.13, .36), (.17, .20), (.06, .10), (-.045, .08), (.015, .215)],
                  [(-.42, .055), (-.25, -.025), (-.10, .025), (-.06, -.12), (-.19, -.36), (-.37, -.25)],
                  [(-.055, .035), (.05, .055), (.18, .155), (.36, .06), (.38, -.14), (.17, -.17), (-.015, -.13)],
                  [(-.02, -.175), (.17, -.215), (.36, -.185), (.27, -.36), (.04, -.41), (-.14, -.37)]]

        def slab(q, mv=(0, 0), h=.11):
            n = len(q)
            cx, cy = sum(x for x, _ in q) / n, sum(y for _, y in q) / n
            v = []
            for k, z in ((1.0, 0), (1.0, h * .55), (.84, h)):
                v += [((x - cx) * k + cx + mv[0], (y - cy) * k + cy + mv[1], z) for x, y in q]
            fs = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n + (i + 1) % n, 2 * n + i) for i in range(n)] + [tuple(range(2 * n, 3 * n))]
            o = obj('slab', v, fs, l, smooth=False)
            o.data.materials.append(c)
            o.data.polygons[-1].material_index = 1
            fix_normals(o)
            return o
        p = [slab(q) for q in plates]
        p += [slab([(.22, .22), (.21, .36), (.33, .38), (.40, .27), (.33, .17)], (.045, .055), .13), slab([(.44, .12), (.52, .15), (.52, .06), (.46, .04)], (-.01, .02), .09)]
        return p

    def goo():
        """Kẹo nhầy hồng chảy từ trên xuống, ba dòng giọt dài ngắn, bóng loáng, hai mắt ngộ."""
        c, l = m('goo', '#ff3d9f', .10), m('gooL', '#ffa3d4', .12)
        top = [(-.40, .20), (-.36, .36), (-.20, .42), (-.04, .36), (.12, .44), (.30, .40), (.40, .26), (.39, .10)]
        p = [at(blob(chaikin(top + [(.24, .02), (.02, -.04), (-.22, .0), (-.37, .06)], 2), .17, c, .5), z=0)]
        for x, y, w in ((-.27, -.13, .085), (-.02, -.36, .098), (.255, -.05, .080)):
            p.append(line([(x, .16), (x, (.16 + y) / 2), (x, y + w * .5)], w * .72, c, .02, flat=1.0, n=10))
            p.append(at(ball(w, 20, 14, c, (1, 1.12, .8)), x, y + w * .3, .03))
            p.append(at(dome(w * .30, 10, 3, SHINE(), (.7, 1.3, .35)), x - w * .42, y + w * .45, .03 + w * .66, -14))
        p.append(at(ball(.052, 14, 10, c, (1, 1.15, .8)), .255, -.235, .02))
        p.append(line([(-.29, .29), (-.20, .335), (-.12, .325)], .030, SHINE(), .165, flat=.5, n=8))
        p.append(at(dome(.026, 10, 3, SHINE(), (1, 1, .4)), -.325, .215, .135))
        for x, y, q in ((.19, .29, .045), (.29, .20, .028), (.08, .19, .032), (-.12, .13, .030)):
            p.append(at(dome(q, 14, 3, l, (1, 1, .35)), x, y, .150))
        return p

    def shoot():
        reset()
        world('#fff0ee', .70)
        area((-1.8, -2.6, 3.0), (0, 0, 0), 1.6, 105, '#fff6ea', 'key', 'SQUARE')
        area((2.6, -1.8, .4), (0, 0, 0), 1.6, 38, '#ffd6ea', 'fill')
        area((.8, 2.4, 2.2), (0, 0, 0), 1.4, 70, '#ffffff', 'rim')
        cycles(128, (384, 384), transparent=True)
        only = [a for a in sys.argv if a in NAMES] or NAMES
        for n in only:
            o = join('q_' + n, globals()[n]())
            xf(o, rot=(90, 0, 0))
            xf(o, rot=(6, 0, 0))
            lo = [min(v.co[k] for v in o.data.vertices) for k in range(3)]
            hi = [max(v.co[k] for v in o.data.vertices) for k in range(3)]
            s = .95 / max(hi[0] - lo[0], hi[2] - lo[2])
            xf(o, [-(a + b) / 2 for a, b in zip(lo, hi)])
            xf(o, scale=s)
            for q in o.data.materials:
                b = q.node_tree.nodes['Principled BSDF']
                if b.inputs['Roughness'].default_value < .5:
                    b.inputs['Coat Weight'].default_value = .30
                    b.inputs['Coat Roughness'].default_value = .15
            cam = camera((0, -6, 0), (0, 0, 0), ortho=1.0)
            render(os.path.join(RENDERS, 'icon', f'q_{n}.png'))
            bpy.data.objects.remove(cam)
            bpy.data.objects.remove(o)


def pack():
    from PIL import Image, ImageEnhance
    src, dst = os.path.join(H, '..', 'renders', 'icon'), os.path.join(H, '..', '..', 'src', 'assets', 'icons')
    bg = '#FFF6EC'
    sheet = Image.new('RGB', (len(NAMES) * 136, 136 + 60 + 8 + 170), bg)
    for i, n in enumerate(NAMES):
        im = Image.open(f'{src}/q_{n}.png').convert('RGBA')
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
        k = 122 / max(im.size)
        im = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')
        c = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
        c.alpha_composite(im, ((128 - im.width) // 2, (128 - im.height) // 2))
        q = 92
        while True:
            c.save(f'{dst}/q_{n}.webp', quality=q, method=6, alpha_quality=90)
            b = os.path.getsize(f'{dst}/q_{n}.webp')
            if b <= 6900 or q < 40:
                break
            q -= 4
        print(f'q_{n:9s} {b:5d} byte q{q}')
        w = Image.open(f'{dst}/q_{n}.webp').convert('RGBA')
        assert w.size == (128, 128) and w.getchannel('A').getextrema() == (0, 255), n
        sheet.paste(w, (i * 136 + 4, 4), w)
        s = w.resize((28, 28), Image.LANCZOS)
        sheet.paste(s, (i * 136 + 54, 148), s)
        z = Image.new('RGB', (28, 28), bg)                      # hàng dưới: đúng 28 px đó phóng 5 lần để soi
        z.paste(s, (0, 0), s)
        sheet.paste(z.resize((132, 132), Image.NEAREST), (i * 136 + 2, 196))
    sheet.save(os.path.join(H, '..', 'renders', 'quest_icons.png'))


if __name__ == '__main__':
    shoot() if bpy else pack()
