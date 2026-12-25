"""Icon M10: 5 dụng cụ (từ chính model, cùng đèn và góc với clinic_icons.py) và 14 nhiệm vụ (vẽ VẤN ĐỀ, cùng nét với clinic_quest_icons.py).
sh art/blender/run.sh m10_icons.py [tên...]  -> art/m10/renders/icon/*.png (512)
python art/blender/m10_icons.py              -> art/m10/icons/*.webp (256) + art/m10/icons/128/q_*.webp (cỡ của 19 icon nhiệm vụ đang có) + bảng ảnh
"""
import sys, os
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, H)
TOOLS = ['glove', 'clipper', 'polish', 'mist', 'ribbon']
QUESTS = ['fleece', 'film', 'dull_shell', 'stuck', 'sand_ear', 'cough', 'gash', 'quill', 'shed', 'ice', 'rinse', 'vines', 'shell', 'locket']
SRC, DST = os.path.join(H, '..', 'm10', 'renders', 'icon'), os.path.join(H, '..', 'm10', 'icons')
# (quay quanh trục đứng, ngửa, xoay trong mặt ảnh) theo độ
POSE = {'glove': (196, 14, 12), 'clipper': (-20, 26, 22), 'polish': (-24, 8, 0), 'mist': (16, 8, 0), 'ribbon': (0, 8, 0)}

try:
    import bpy
except ImportError:
    bpy = None

if bpy:
    from m10_lib import *
    import m10_tools as MT
    from m10_props import split, centroid
    from clinic_quest_icons import m, INK, SHINE, at, radial, lobes, blob, line, drop, tear
    catmull = C.catmull

    def eyes(p, x, y, z, r=.034, dx=0):
        for s in (-1, 1):
            p.append(at(ball(r, 14, 10, INK(), (1, 1.2, .5)), dx + s * x, y, z))
            p.append(at(ball(r * .36, 8, 5, SHINE(), (1, 1, .5)), dx + s * x - r * .3, y + r * .45, z + r * .5))

    def swirl(x, y, r, z, mt, w=.022, turns=1.3, a0=0, n=22):
        q = [(x + r * (1 - .82 * i / n) * cos(a0 + 2 * pi * turns * i / n), y + r * (1 - .82 * i / n) * sin(a0 + 2 * pi * turns * i / n)) for i in range(n + 1)]
        return line(q, w, mt, z, .6, cap=2)

    def spiky(n, r0, r1, rot=0, sharp=.5):
        """Viền gai: n chóp, chân r0, đỉnh r1."""
        out = []
        for i in range(n):
            a = 2 * pi * i / n + rot
            for k, r in ((-.5, r0), (-.5 + sharp * .5, r0 + (r1 - r0) * .45), (0, r1), (.5 - sharp * .5, r0 + (r1 - r0) * .45)):
                t = a + k * 2 * pi / n
                out.append((r * cos(t), r * sin(t)))
        return out

    # ------------------------------------------------------------ 14 nhiệm vụ
    def fleece():
        """Cừu con chìm trong đám len phồng to, chỉ ló cái mặt."""
        w, e, f, c = m('wool', '#fffdf4', .8), m('woolE', '#d8b483', .8), m('lamb', '#b9794a', .6), m('woolC', '#dcb888', .8)
        p = []
        for x in (-.17, .17):
            p.append(line([(x, -.30), (x, -.47)], .062, m('hoof', '#7a4526', .6), -.05, 1))
        ring = [(.335 * cos(radians(a)), .02 + .275 * sin(radians(a)), r) for a, r in ((90, .165), (48, .160), (8, .165), (-32, .160), (-72, .150), (-108, .150), (-148, .160), (172, .165), (132, .160))]
        for x, y, r in ring:
            p.append(at(ball(r + .032, 20, 12, e, (1, 1, .45)), x * 1.02, y * 1.02, -.09))
            p.append(at(ball(r, 22, 14, w, (1, 1, .75)), x, y, .0))
        p.append(at(ball(.33, 28, 16, w, (1, .9, .55)), 0, .02, 0))
        for s in (-1, 1):
            p.append(at(ball(.105, 16, 10, f, (1.35, .62, .5)), s * .235, -.055, .215, s * -22))
        p.append(at(ball(.180, 26, 16, f, (1, .95, .6)), 0, -.085, .19))
        for x, y, r in ((-.115, .070, .080), (0, .100, .092), (.115, .070, .080)):
            p.append(at(ball(r, 18, 12, w, (1, 1, .8)), x, y, .255))
        eyes(p, .078, -.075, .285, .032)
        p.append(at(ball(.030, 12, 8, m('pinkn', '#ff9aa8', .4), (1.3, .8, .5)), 0, -.150, .290))
        for x, y, r, a in ((-.335, .06, .080, 1), (.335, .06, .080, 2.6), (-.165, .270, .075, .5), (.185, .270, .075, 3.6), (-.215, -.225, .065, 2), (.215, -.225, .065, 0)):
            p.append(swirl(x, y, r, .115, c, .020, a0=a))
        return p

    def film():
        """Lớp sơn khô xanh dính trên da, một góc bong cuộn lại."""
        s, d, u = m('film', '#25b8d9', .22), m('filmD', '#0f86a8', .5), m('filmU', '#b9f1ff', .3)
        p = [at(blob(radial(lobes(.47, [(20, .05, 30), (140, .05, 30), (260, .04, 30)]), 72), .06, m('skin', '#ff9f98', .6), .5), .02, .01, -.10)]
        body = [(-.36, .29), (-.20, .34), (-.10, .31), (-.03, .33), (.31, -.03), (.29, -.12), (.33, -.25), (.25, -.33), (.08, -.30), (-.10, -.35), (-.31, -.30), (-.35, -.10), (-.32, .12)]
        p.append(at(T.fat2d(chaikin(body, 1), .09, .022, 2, s), z=.0))
        for q in ([(-.31, -.02), (-.18, .03), (-.10, -.07), (.03, -.04)], [(-.03, -.31), (-.05, -.20), (.04, -.14)]):
            p.append(line(q, .013, d, .048, .5, 10, True, 1))
        # góc cuộn: ống loe dọc đường chéo, xoắn ốc ở đầu
        a, b = Vector((-.045, .345, .05)), Vector((.335, -.055, .05))
        ax = (b - a).normalized()
        n = Vector((-ax.y, ax.x, 0)) * -1
        if n.x + n.y > 0:
            n = -n                                   # cuộn về phía miếng
        K, L = 26, 9
        vs, fs = [], []
        for i in range(L + 1):
            t = i / L
            R = .085 + .030 * sin(pi * t)
            o = a.lerp(b, t)
            for k in range(K + 1):
                q = k / K
                ang = -pi / 2 + 2 * pi * 1.35 * q
                r = R * (1 - .42 * q)
                vs.append(o + Vector((0, 0, R)) + n * (r * cos(ang) * -1 + 0) + Vector((0, 0, r * sin(ang))))
        for i in range(L):
            for k in range(K):
                z = i * (K + 1) + k
                fs.append((z, z + 1, z + K + 2, z + K + 1))
        o = obj('roll', vs, fs, u)
        md = o.modifiers.new('s', 'SOLIDIFY')
        md.thickness, md.offset = .022, 0
        select_only([o])
        bpy.ops.object.modifier_apply(modifier=md.name)
        p.append(o)
        p.append(at(dome(.03, 12, 3, SHINE(), (2.2, .7, .25)), -.22, .235, .044, -8))
        return p

    def plates(kind):
        """Ô mai rùa nhìn nghiêng: ba ô giữa, hai ô mép."""
        return [[(-.10, .30), (.10, .30), (.155, .10), (.075, -.07), (-.075, -.07), (-.155, .10)],
                [(-.155, .285), (-.205, .10), (-.13, -.07), (-.33, -.07), (-.375, .06), (-.30, .20)],
                [(.155, .285), (.205, .10), (.13, -.07), (.33, -.07), (.375, .06), (.30, .20)]]

    def turtle(dull):
        g, r = m('shell', '#2f8f57', .22), m('shellR', '#f2c14e', .3)
        sk = m('turtle', '#8fd05c', .5)
        p = []
        for x, a in ((-.25, 0), (.20, 0)):
            p.append(at(ball(.095, 18, 12, sk, (1, 1.15, .8)), x, -.235, -.03))
        p.append(at(ball(.150, 24, 16, sk, (1.05, 1, .8)), .425, .015, .02))
        p.append(at(ball(.030, 12, 8, INK(), (1, 1.25, .5)), .455, .045, .130))
        p.append(at(ball(.011, 7, 5, SHINE(), (1, 1, .5)), .447, .062, .147))
        p.append(line([(.455, -.045), (.495, -.060), (.535, -.040)], .013, INK(), .100, .7, 6))
        dome2 = [(.43 * cos(radians(a)), -.12 + .52 * sin(radians(a)) ** .9) for a in range(0, 181, 6)]
        p.append(at(blob([(x, y - .02) for x, y in dome2] + [(-.30, -.175), (0, -.19), (.30, -.175)], .20, g, .6)))
        return p, r

    def dull_shell():
        """Rùa con: nửa mai trái mờ bụi xám, nửa phải sáng loáng, có tia lấp lánh."""
        p, r = turtle(True)
        base = p[-1]
        lo, hi, dl = m('shellM', '#57b866', .2), m('shellP', '#8be37c', .12), m('dullp', '#b3a897', .95)

        def lay(q, h, mt, k=1.0):
            c = centroid(q)
            o = puff([((x - c[0]) * k, (y - c[1]) * k) for x, y in chaikin(q, 1)], h, 3, mt, back=0, power=.45)
            p.append(conform(at(o, *c), base, far=1))
        dirt = [(-.43, -.12), (-.41, .05), (-.33, .22), (-.19, .355), (-.03, .405), (.02, .28), (-.03, .16), (.03, .02), (-.02, -.12)]
        lay(dirt, .012, m('dullb', '#7d7466', .95))                   # nửa trái phủ bụi
        for i, q in enumerate(plates(0)):
            if i == 0:                                                # ô giữa: nửa bụi, nửa bóng
                a, b = sorted(split(q, [(.0, .5), (.02, .28), (-.03, .16), (.03, .02), (.0, -.3)]), key=lambda t: centroid(t)[0])
                lay(a, .036, dl, .92)
                lay(b, .040, hi, .92)
            else:
                lay(q, .036, dl if i == 1 else hi, .90)
        for x, y, q in ((-.30, .03, .030), (-.22, .215, .026), (-.075, .20, .026), (-.33, -.045, .020)):
            z = (T.on_surface(base, (x, y, 1), (0, 0, -1))[0] or Vector((0, 0, .1))).z
            p.append(at(dome(q, 12, 2, m('dust', '#efe8da', .95), (1.4, .9, .4), sink=.5), x, y, z + .030))
        p.append(line([(-.435, -.140), (0, -.165), (.435, -.140)], .052, r, .10, .9, 10))
        z = T.on_surface(base, (.30, .10, 1), (0, 0, -1))[0].z
        p.append(at(dome(.030, 12, 3, SHINE(), (.7, 2.0, .4)), .285, .135, z + .035, 24))
        for x, y, s in ((.36, .40, .150), (.13, .465, .085)):
            st = [(s * (1 if i % 2 == 0 else .30) * cos(pi * i / 4 + pi / 2), s * (1 if i % 2 == 0 else .30) * sin(pi * i / 4 + pi / 2)) for i in range(8)]
            p.append(at(T.fat2d(st, .05, .010, 1, m('spark', '#ffb400', .3)), x, y, .16))
        return p

    def stuck():
        """Mèo con ngồi, xô vàng úp kín đầu, hai tai ló ra trên, đuôi cong bên phải."""
        o, i, k, d = m('cat', '#f08a32', .6), m('catin', '#ffb3b0', .6), m('catw', '#fff3df', .6), m('catd', '#c05f14', .6)
        y, pk, mt = m('bkt', '#ffc21f', .25), m('bktR', '#ff5f9e', .3), m('mintS', '#2cc79c', .3)
        p = []
        for s in (-1, 1):
            p.append(at(blob(chaikin([(-.115, -.10), (.115, -.10), (.030, .165), (-.030, .165)], 2), .06, o, .6), s * .165, .375, -.05, s * -12))
            p.append(at(blob(chaikin([(-.062, -.07), (.062, -.07), (.014, .095), (-.014, .095)], 2), .05, i, .6), s * .162, .362, .005, s * -12))
        p.append(line([(.10, -.415), (.32, -.43), (.455, -.32), (.405, -.19), (.455, -.10)], .052, o, -.10, 1, 12, cap=3))
        p.append(at(ball(.052, 14, 9, k), .456, -.095, -.10))
        p.append(at(ball(.225, 26, 16, o, (1, .95, .7)), 0, -.300, -.08))
        p.append(at(ball(.120, 20, 12, k, (1, 1.05, .5)), 0, -.300, .035))
        for s in (-1, 1):
            p.append(at(ball(.098, 20, 12, o, (1.15, .72, .8)), s * .135, -.430, .070))
            for q in (-.030, .030):
                p.append(line([(s * .135 + q, -.480), (s * .135 + q, -.440)], .010, d, .135, .8))
        body = chaikin([(-.235, .305), (.235, .305), (.330, -.150), (-.330, -.150)], 0)
        q = [body[0], (0, .328), body[1], (.266, .15), (.300, -.01), body[2], (0, -.188), body[3], (-.300, -.01), (-.266, .15)]
        p.append(at(blob(chaikin(q, 1), .20, y, .55), z=.02))
        p.append(line([(-.283, .115), (-.14, .092), (0, .087), (.14, .092), (.283, .115)], .040, pk, .205, .5, 12))
        p.append(at(blob(star2d(.125, .54, 5, 3, .4), .05, mt, .7), 0, .082, .228))
        p.append(line([(-.340, -.142), (-.18, -.176), (0, -.186), (.18, -.176), (.340, -.142)], .052, pk, .10, 1, 14))
        p.append(at(dome(.032, 12, 3, SHINE(), (.7, 1.7, .3)), -.185, .225, .165, -8))
        return p

    def sand_ear():
        """Đầu thỏ: một tai dựng, một tai rủ sang phải, cát vàng chảy từ tai ra thành ụ."""
        f, i, s, d = m('bun', '#b57d52', .6), m('bunin', '#ffa9b0', .55), m('sand', '#ffc62e', .7), m('sandD', '#d98f1d', .8)
        k = m('bunw', '#fff0da', .6)
        out = [(.115 * sin(pi * t ** .62) ** .8, -.24 + .48 * t) for t in [k_ / 20 for k_ in range(21)]]
        E = lambda sx, sy: [(x * sx, y * sy) for x, y in out] + [(-x * sx, y * sy) for x, y in out[-2:0:-1]]
        cx, p = -.175, []
        for x, y, r in ((cx - .115, .255, 10), (cx + .335, .155, -112)):           # tai dựng, tai rủ
            p_ = [at(blob(E(1.05, 1.02), .075, f, .6), x, y, -.02, r), at(blob(E(.62, .78), .05, i, .6), x, y, .035, r)]
            p += p_
        p.append(line([(cx + .06, .06), (cx + .15, .175), (cx + .25, .185)], .085, f, -.04, .8, 8))
        p.append(at(ball(.285, 30, 18, f, (1, .90, .6)), cx, -.120, .02))
        p.append(at(ball(.130, 22, 14, k, (1.2, .80, .5)), cx, -.215, .135))
        eyes(p, .120, -.085, .165, .036, cx)
        p.append(at(ball(.027, 12, 8, m('nose', '#e8607a', .3), (1.3, .8, .5)), cx, -.165, .205))
        p.append(line([(cx - .045, -.232), (cx - .020, -.250), (cx, -.225), (cx + .020, -.250), (cx + .045, -.232)], .011, INK(), .200, .8, 8))
        a = radians(-112)
        tip = Vector((cx + .335 - sin(a) * .20, .155 + cos(a) * .20))
        p.append(line([(tip.x - .085, tip.y + .045), (tip.x + .000, tip.y + .005), (tip.x + .035, tip.y - .13), (tip.x + .035, tip.y - .38)], .046, s, .06, 1, 12))
        p.append(at(blob(chaikin([(-.235, -.05), (.235, -.05), (.150, .045), (.055, .135), (-.045, .135), (-.150, .035)], 2), .13, s, .6), tip.x + .005, -.400, .06))
        for x, y, r in ((-.10, -.410, .018), (.02, -.360, .017), (.11, -.415, .018), (-.03, -.430, .014)):
            p.append(at(dome(r, 10, 2, d, (1, 1, .5)), tip.x + x, y, .165))
        for x, y, r in ((.115, -.10, .022), (-.055, -.17, .019), (.120, -.23, .017)):
            p.append(at(ball(r, 10, 7, s), tip.x + x, tip.y + y, .08))
        return p

    def cough():
        """Mèo cam ho: mắt nhắm, há miệng, ba cụm hơi bay sang phải."""
        o, k, i = m('cat', '#f08a32', .6), m('catw', '#fff0da', .6), m('catin', '#ffb3b0', .6)
        a, b = m('puffA', '#9cc9f2', .6), m('puffB', '#6fa8e0', .7)
        p = []
        for s in (-1, 1):
            p.append(at(blob(chaikin([(-.105, -.09), (.105, -.09), (.026, .150), (-.026, .150)], 2), .06, o, .6), -.150 + s * .205, .305, -.05, s * -20))
            p.append(at(blob(chaikin([(-.055, -.06), (.055, -.06), (.012, .080), (-.012, .080)], 2), .05, i, .6), -.150 + s * .200, .288, .0, s * -20))
        p.append(at(ball(.335, 32, 20, o, (1, .88, .55)), -.150, .015))
        p.append(at(ball(.175, 24, 14, k, (1.15, .80, .5)), -.095, -.130, .115))
        for s in (-1, 1):                                             # mắt nhắm nghiền > <
            x = -.130 + s * .145
            p.append(line([(x + s * .058, .115), (x - s * .048, .060), (x + s * .058, .005)], .022, INK(), .165, .8))
        p.append(at(ball(.028, 12, 8, m('nose', '#d9566b', .3), (1.3, .8, .5)), -.085, -.040, .215))
        p.append(at(blob(radial(lambda t: .082, 36), .03, m('mouthD', '#8c1f3a', .4), .6), -.070, -.150, .190, 0, (.95, 1.05, 1)))
        p.append(at(blob(radial(lambda t: .048, 28), .03, m('tongue', '#ff7f95', .4), .6), -.070, -.185, .205, 0, (1, .7, 1)))
        for x, y, s in ((.215, -.175, .55), (.345, -.035, .72), (.425, -.235, .95)):     # hơi ho
            for q, mt, z in ((1.22, b, .02), (1, a, .06)):
                for dx, dy, r in ((-.075, -.01, .070), (0, .045, .085), (.078, .0, .072), (.005, -.045, .070)):
                    p.append(at(ball(r * s * q, 16, 10, mt, (1, 1, .6)), x + dx * s, y + dy * s, z))
        return p

    def gash():
        """Vết rách dài hình lá, mỗi mép hai miếng dán lỗ vàng, ruy băng đan một chữ X."""
        t, gd, rb = m('tab', '#2cc79c', .4), m('gold', '#f5b021', .25), m('rib', '#ff3d8e', .3)
        p = [at(blob(radial(lobes(.42, [(50, .05, 30), (170, .05, 30), (290, .05, 30)]), 72), .10, m('skin', '#ffb9ae', .6), .55), 0, 0, -.03, 0, (1.02, 1.08, 1))]
        lens = lambda w, h: [(w * sin(pi * k / 16) ** .8, -h + 2 * h * k / 16) for k in range(17)] + [(-w * sin(pi * k / 16) ** .8, h - 2 * h * k / 16) for k in range(1, 16)]
        p.append(at(blob(lens(.170, .430), .06, m('lipL', '#fff0ee'), .6), z=.045))
        p.append(at(blob(lens(.108, .360), .05, m('raw', '#c4124c', .3), .6), z=.075))
        X, Y = .270, .165
        for sy in (-1, 1):
            for s in (-1, 1):
                x, y = s * X, sy * Y
                p.append(at(ball(.112, 20, 12, t, (1.05, 1, .45)), x, y, .075))
                for k in (-1, 0, 1):
                    p.append(at(ball(.045, 12, 8, t, (1.1, 1, .6)), x + s * (.118 - .018 * abs(k)), y + k * .080, .075))
                p.append(at(lathe([(.036, 0), (.064, .0), (.068, .020), (.056, .038), (.036, .034)], 20, gd), x, y, .110))
                p.append(at(lathe([(.040, 0), (0, .001)], 14, INK()), x, y, .125))
        for s, z in ((1, .165), (-1, .205)):
            p.append(line([(-s * X, -Y), (0, 0), (s * X, Y)], .042, rb, z, .45, 6, cap=2))
        return [at(o, r=-24) for o in p]

    def quill():
        """Nhím con, táo và lá cắm trên gai."""
        q, d = m('quill', '#7a5236', .6), m('quillD', '#4f3220', .7)
        p = [at(blob(spiky(20, .325, .475, .1), .10, d, .5), 0, 0, -.12)]
        p.append(at(blob(spiky(18, .275, .420, .26), .15, q, .5), 0, 0, -.03))
        fc = m('hogface', '#ffe3bf', .6)
        p.append(at(ball(.245, 28, 18, fc, (1.08, .92, .55)), 0, -.115, .085))
        for s in (-1, 1):
            p.append(at(ball(.064, 14, 10, m('hogear', '#c98d66', .6), (1, 1, .6)), s * .215, .075, .10))
            p.append(at(dome(.040, 12, 2, m('cheek', '#ff9f8e'), (1.2, .75, .2), sink=1), s * .150, -.165, .185))
        eyes(p, .098, -.080, .205, .038)
        p.append(at(ball(.044, 14, 10, INK(), (1.15, .85, .8)), 0, -.140, .245))
        p.append(line([(-.055, -.215), (0, -.240), (.055, -.215)], .015, INK(), .200, .7, 8))
        ap = m('apple', '#f22f35', .2)                                # táo
        p.append(at(blob(radial(lambda a: .150 * (1 - .16 * math.exp(-(((a - 90 + 180) % 360 - 180) / 20) ** 2) - .06 * math.exp(-(((a - 270 + 180) % 360 - 180) / 16) ** 2)), 48), .12, ap, .55), .235, .285, .10, -14))
        p.append(line([(.255, .400), (.275, .480)], .017, m('stemA', '#5d3417', .6), .13, 1))
        p.append(at(blob([(x * .9, y) for x, y in ellipse2d(.042, .085, 24)], .03, m('leaf', '#4fb52c'), .7), .350, .440, .12, -62))
        p.append(at(dome(.026, 10, 3, SHINE(), (.8, 1.5, .35)), .180, .325, .205, -20))
        lf = [(0, -.13), (.055, -.06), (.080, .02), (.050, .10), (0, .16), (-.050, .10), (-.080, .02), (-.055, -.06)]   # lá cam
        p.append(at(blob(chaikin(lf, 2), .04, m('maple', '#ff8a1f', .4), .7), -.275, .275, .10, 38))
        p.append(at(line([(0, -.15), (0, .10)], .013, m('mapleV', '#ffe0a3', .5), .038, .6), -.275, .275, .10, 38))
        return p

    def shed():
        """Cục lông tơ vàng nhạt rối xù, hai mắt to, sợi lông rụng bay quanh. Lọn cong dài ngắn khác nhau để không thành mặt trời."""
        a, e, b = m('fluff', '#eec48a', .85), m('fluffE', '#b3763a', .85), m('fluffL', '#ffe7bf', .85)
        rnd = random.Random(4)
        c = Vector((0, -.03, 0))
        p = [at(ball(.300, 30, 18, a, (1, .96, .60)), c.x, c.y, 0), at(ball(.330, 30, 18, e, (1, .96, .30)), c.x, c.y, -.10)]
        for i in range(21):                                           # lọn quanh viền: có viền nâu phía sau
            t = 2 * pi * i / 21 + rnd.uniform(-.10, .10)
            L = rnd.uniform(.10, .185)
            u, v = Vector((cos(t), sin(t), 0)), Vector((-sin(t), cos(t), 0)) * (1 if rnd.random() < .78 else -1)
            q = catmull([c + u * .24, c + u * (.25 + L * .6) + v * .035, c + u * (.25 + L) + v * (.09 + L * .35)], 8)
            for w, mt, z in ((.088, e, -.10), (.064, a if i % 3 else b, -.02)):
                p.append(tube([k + Vector((0, 0, z)) for k in q], [w * (1 - j / 8) ** .7 + .010 for j in range(9)], 10, mt, round_cap=2))
        for r, n, k in ((.235, 13, .9), (.145, 8, .8)):                # lọn trên thân
            for i in range(n):
                t = 2 * pi * (i + .5 * (n % 2)) / n
                x, y = r * cos(t), r * sin(t)
                if y < .10 and abs(x) < .17:
                    continue
                u, v = Vector((cos(t), sin(t), 0)), Vector((-sin(t), cos(t), 0))
                h = .175 * math.sqrt(max(.05, 1 - (r / .32) ** 2))
                q = catmull([c + u * (r - .05) + Vector((0, 0, h)), c + u * (r + .03) + v * .025 + Vector((0, 0, h - .005)), c + u * (r + .085) + v * .075 + Vector((0, 0, h - .05))], 6)
                p.append(tube(q, [.044 * k * (1 - j / 6) ** .7 + .007 for j in range(7)], 9, b if i % 2 else a, round_cap=2))
        for s in (-1, 1):
            p.append(xf(ball(.112, 22, 14, SHINE(), (1, 1.12, .5)), (s * .112, -.005, .205)))
            p.append(xf(ball(.064, 16, 12, INK(), (1, 1.15, .5)), (s * .100, -.013, .257)))
            p.append(xf(ball(.023, 10, 7, SHINE(), (1, 1, .5)), (s * .100 - .020, .016, .289)))
        p.append(line([(-.055, -.165), (0, -.200), (.055, -.165)], .019, INK(), .190, .7, 8))
        for q in ([(-.47, .34), (-.41, .42), (-.33, .41), (-.27, .48)], [(.30, .47), (.36, .40), (.44, .41), (.49, .33)], [(.36, -.47), (.42, -.40), (.49, -.41)]):
            p.append(line(q, .019, e, 0, 1, 12, True, 2))
        return p

    def ice():
        """Bàn chân kẹt trong khối băng vuông phủ tuyết."""
        i, e, sn = m('ice', '#8ddcff', .12), m('iceE', '#2f8fd6', .2), m('snow', '#ffffff', .6)
        f, t = m('icepaw', '#e8a659', .5), m('icetoe', '#8f5320', .6)
        rc = lambda w, y0, y1, r: [(sx * (w - r) + r * cos(radians(a)), (y1 - r if sy > 0 else y0 + r) + r * sin(radians(a))) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in range(a0, a0 + 91, 18)]
        p = [at(T.fat2d(rc(.440, -.440, .215, .070), .16, .030, 3, e), z=-.07), at(T.fat2d(rc(.395, -.395, .200, .045), .18, .030, 3, i), z=-.03)]
        side = [(.395, -.395), (.395, .20), (.440, .16), (.440, -.440)]
        sk = m('icesock', '#fff3df', .6)
        p.append(line([(0, .46), (0, .30), (0, .02)], .130, f, .02, .60, 6))      # cẳng chân chui từ trên xuống
        p.append(at(ball(.225, 26, 16, sk, (1.12, .78, .45)), 0, -.120, .075))
        for x, y in ((-.165, -.225), (0, -.250), (.165, -.225)):
            p.append(at(ball(.105, 18, 12, sk, (.90, 1, .65)), x, y, .125))
        for x in (-.083, .083):
            p.append(line([(x, -.315), (x, -.205)], .015, t, .160, .8))
        for x, y, r in ((-.375, .215, .092), (-.235, .235, .100), (.235, .235, .100), (.375, .215, .092)):
            p.append(at(ball(r, 18, 12, sn, (1.1, .68, .9)), x, y, .06))
        for x, h in ((-.405, .17), (-.285, .10), (.27, .12), (.385, .19)):
            p.append(line([(x, .20), (x, .20 - h)], .034, sn, .09, .9))
        for q in ([(-.35, -.19), (-.27, -.05)], [(-.35, -.32), (-.21, -.08)], [(.24, -.33), (.35, -.14)]):
            p.append(line(q, .021, SHINE(), .075, .5, cap=2))
        return p

    def rinse():
        """Một bàn chân lấm bùn dưới ba giọt nước to: rửa đúng chỗ đó thôi."""
        f, pk = m('rpaw', '#f2b06a', .6), m('rpad', '#ff8fa6', .5)
        mud, l = m('mud', '#7a3f1a', .3), m('mudL', '#b56a30', .3)
        toes = ((-.215, .070, .088), (-.078, .150, .098), (.078, .150, .098), (.215, .070, .088))
        p = [at(ball(.255, 30, 18, f, (1.08, .92, .45)), 0, -.105)]
        for x, y, r in toes:
            p.append(at(ball(r * 1.12, 18, 12, f, (1, 1.12, .6)), x, y, .0))
            p.append(at(ball(r * .60, 14, 9, pk, (1, 1.15, .4)), x, y + .010, .055))
        p.append(at(blob(chaikin([(-.135, -.085), (-.075, -.150), (.075, -.150), (.135, -.085), (.075, .055), (-.075, .055)], 2), .05, pk, .6), 0, -.100, .095))
        f2 = lobes(.21, [(10, .08, 22), (75, .07, 20), (140, .06, 20), (200, .09, 22), (255, .06, 18), (310, .08, 20)])   # bùn phủ góc dưới
        p.append(at(blob(radial(f2, 80), .09, mud, .6), -.165, -.250, .115, 0, (1.05, .82, 1)))
        p.append(at(blob(radial(lobes(1, [(20, .12, 40), (190, .15, 40)]), 40), .03, l, .6), -.190, -.240, .195, 0, (.115, .062, 1)))
        p.append(at(ball(.036, 12, 8, mud, (1, 1, .6)), .115, -.330, .10))
        tear(p, -.255, .335, .088, 0, .06)
        tear(p, .015, .400, .108, 0, .06)
        tear(p, .275, .330, .088, 0, .06)
        return p

    def vines():
        """Dây leo thắt nút, có chỗ đè trên chỗ luồn dưới, lá và ngôi sao ở đầu dây."""
        g, gd, lf, st = m('vine', '#43a83a', .35), m('vineD', '#1f6e33', .5), m('leaf2', '#8fdc4a', .35), m('star', '#ffb400', .28)
        K = [(-.44, -.30, 0), (-.20, -.33, .02), (.10, -.18, .13), (.27, .06, .0), (.16, .30, -.10), (-.06, .33, -.02), (-.24, .16, .12), (-.23, -.08, .06), (-.04, -.22, -.12), (.20, -.30, -.04), (.44, -.24, .03)]
        q = catmull([(x, y, z) for x, y, z in K], 90)
        p = [tube([v + Vector((0, 0, -.035)) for v in q], .094, 14, gd, round_cap=3), tube(q, .071, 14, g, round_cap=3)]
        # sợi thứ hai đè chéo qua nút
        q2 = catmull([(-.40, .22, .05), (-.18, .02, .24), (.06, .05, .22), (.24, .20, .20), (.43, .33, .05)], 60)
        p += [tube([v + Vector((0, 0, -.035)) for v in q2], .080, 12, m('vineP2', '#5a2a9c', .5), round_cap=3), tube(q2, .058, 12, m('vineP', '#a068f0', .35), round_cap=3)]
        L = [(.075 * sin(pi * t) ** .8, -.13 + .26 * t) for t in [i / 14 for i in range(15)]]
        leaf = L + [(-x, y) for x, y in L[-2:0:-1]]
        for x, y, z, a, s in ((-.445, -.185, .06, 28, 1.05), (-.330, -.440, .04, 122, .85), (.330, -.395, .03, -118, .9), (.020, .440, .02, -20, .95)):
            p.append(at(blob(leaf, .04, lf, .7), x, y, z, a, s))
        p.append(at(soften(puff(star2d(.135, .52, 5, 3, .32), .05, 4, st, back=.02), 1), .445, .375, .10, 10))
        p.append(at(soften(puff(star2d(.110, .52, 5, 3, .32), .05, 4, st, back=.02), 1), -.425, .265, .10, -14))
        return p

    def shell():
        """Mai rùa nhìn từ trên, thiếu một mảnh; mảnh đó nằm lệch bên ngoài."""
        g, r, h, hi = m('shell', '#2f8f57', .25), m('shellR', '#f2c14e', .3), m('hole', '#7c5a2c', .8), m('shellP', '#7fd67a', .2)
        p = [at(blob(ellipse2d(.430, .385, 64), .06, r, .5), -.03, -.05, -.05), at(blob(ellipse2d(.375, .330, 64), .15, g, .55), -.03, -.05, 0)]
        hexa = lambda R, a0=30: [(R * cos(radians(a0 + 60 * i)), R * sin(radians(a0 + 60 * i))) for i in range(6)]
        z = lambda x, y: .15 * max(0, 1 - (x / .375) ** 2 - (y / .33) ** 2) ** .55
        for i in range(-1, 6):
            x, y = (0, 0) if i < 0 else (.222 * cos(radians(60 * i)), .205 * sin(radians(60 * i)))
            if i == 1:                                                # chỗ trống
                p.append(at(T.fat2d(hexa(.138), .07, .010, 1, h), x - .03, y - .05, z(x, y) - .004))
                continue
            p.append(at(T.fat2d(hexa(.120), .06, .018, 2, hi), x - .03, y - .05, z(x, y) + .010))
        p.append(at(T.fat2d(hexa(.165), .09, .014, 1, g), .350, .335, .16, 14))
        p.append(at(T.fat2d(hexa(.128), .06, .018, 2, hi), .350, .335, .205, 14))
        p.append(at(dome(.026, 10, 3, SHINE(), (.7, 1.7, .3)), -.275, .110, .120, -40))
        for a, l in ((38, .10), (62, .09), (14, .09)):                # vạch động
            u = Vector((cos(radians(a)), sin(radians(a))))
            c = Vector((.345, .335)) + u * .190
            p.append(line([c, c + u * l * .75], .022, m('star', '#ffb400', .28), .10, .9))
        return p

    def locket():
        """Mặt dây trái tim viền vàng vỡ ba mảnh tách nhau."""
        pk, gd, lt = m('locket', '#ff4a8d', .18), m('gold', '#f5b021', .22), m('locketL', '#ffc0da', .25)
        out = []
        for q in heart2d(64, .86):
            if not out or (Vector(q) - Vector(out[-1])).length > .022:
                out.append(q)
        up = [(-1, .03), (-.30, .03), (-.18, .10), (-.05, .00), (.09, .09), (.21, -.01), (.31, .05), (1, .05)]
        v = [(.012, 1), (.012, .165), (-.030, .120), (.045, .075), (.045, -.3)]
        side = lambda pr, k: sorted(pr, key=lambda s: centroid(s)[k])
        bot, top = side(split(out, up), 1)
        a, b = side(split(top, v), 0)
        a = [q for q in a if q[0] < .001 or q[1] < .15]              # bỏ dải mảnh lấn qua khe trái tim
        E = [Vector(q) for q in out]

        def edge(q):
            q = Vector(q)
            for s, t in zip(E, E[1:] + E[:1]):
                d = t - s
                k = max(0, min(1, (q - s).dot(d) / d.length_squared))
                if (s + d * k - q).length < 5e-4:
                    return True
            return False
        p = []
        for q, dx, dy, r in ((a, -.055, .035, 5), (b, .060, .045, -7), (bot, .0, -.055, 3)):
            c = centroid(q)
            q = [tuple(w) for w in tidy(q, .015)]
            part = [chunk(q, .13, .022, pk, rings=2)]
            f = [edge(w) for w in q]
            k = next(i for i in range(len(q)) if f[i] and not f[i - 1])
            run = []
            while f[k % len(q)] and len(run) < len(q):
                run.append(q[k % len(q)])
                k += 1
            part.append(line(run, .036, gd, .045, 1, cap=2))
            for o in part:
                xf(o, (-c[0], -c[1], 0))
                p.append(at(o, c[0] + dx, c[1] + dy, 0, r))
        p.append(at(dome(.034, 12, 3, SHINE(), (.8, 1.8, .3)), -.265, .225, .062, -36))
        ring = [(.065 * cos(2 * pi * i / 24), .335 + .065 * sin(2 * pi * i / 24), 0) for i in range(24)]
        p.append(at(tube(ring, .020, 10, gd, closed=True), .0, .065, -.02))
        for x, y, r in ((-.115, -.205, .0), ):
            pass
        for s, x, y, a in ((.060, -.385, -.255, 20), (.046, .400, -.215, -15)):   # vụn bay
            p.append(at(T.fat2d([(-s, -s * .6), (s, -s * .4), (.1 * s, s)], .05, .010, 1, lt), x, y, .02, a))
        return p

    # ------------------------------------------------------------ chụp
    def lights():
        world('#fff0ee', .70)
        area((-1.8, -2.6, 3.0), (0, 0, 0), 1.6, 105, '#fff6ea', 'key', 'SQUARE')
        area((2.6, -1.8, .4), (0, 0, 0), 1.6, 38, '#ffd6ea', 'fill')
        area((.8, 2.4, 2.2), (0, 0, 0), 1.4, 70, '#ffffff', 'rim')

    def snap(o, name):
        lo, hi = (Vector([f(v.co[k] for v in o.data.vertices) for k in range(3)]) for f in (min, max))
        xf(o, -(lo + hi) / 2)
        xf(o, scale=.95 / max(hi.x - lo.x, hi.z - lo.z))
        cam = camera((0, -6, 0), (0, 0, 0), ortho=1.0)
        render(os.path.join(SRC, name + '.png'))
        bpy.data.objects.remove(cam)
        bpy.data.objects.remove(o)

    def shoot():
        only = [a for a in sys.argv if a in TOOLS + QUESTS] or TOOLS + QUESTS
        reset()
        lights()
        cycles(110, (512, 512), transparent=True)
        for n in [q for q in only if q in QUESTS]:
            o = join('q_' + n, globals()[n]())
            xf(o, rot=(90, 0, 0))
            xf(o, rot=(6, 0, 0))
            for q in o.data.materials:
                b = q.node_tree.nodes['Principled BSDF']
                if b.inputs['Roughness'].default_value < .5:
                    b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = .30, .15
            snap(o, 'q_' + n)
        todo = [q for q in only if q in TOOLS]
        if not todo:
            return
        reset()
        P = palette()
        objs = {}
        for f in MT.ALL:
            n = f.__name__.replace('_tool', '')
            if n not in todo:
                continue
            o = f(P)
            kids = list(o.children)
            for c in kids:
                c.parent = None
                xf(c, c.location)
                c.location = (0, 0, 0)
            objs[n] = join(n, [o] + kids)
            weighted_normals(objs[n])
            if n != 'ribbon':
                md = objs[n].modifiers.new('sub', 'SUBSURF')
                md.levels = md.render_levels = 1
                select_only([objs[n]])
                bpy.ops.object.modifier_apply(modifier=md.name)
            objs[n].hide_render = True
        for q in bpy.data.materials:
            b = q.node_tree.nodes.get('Principled BSDF') if q.node_tree else None
            if b and not any(k in q.name for k in ('cuff', 'tuft', 'bubble')):
                b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = .55, .10
        b = bpy.data.materials['m10_bubble'].node_tree.nodes['Principled BSDF']
        b.inputs['Alpha'].default_value, b.inputs['Base Color'].default_value = .72, (*rgb('#7ccfff'), 1)
        world('#fff0ee', .62)
        area((-1.8, -2.6, 3.0), (0, 0, 0), 1.6, 125, '#fff6ea', 'key', 'SQUARE')
        area((2.6, -1.8, .4), (0, 0, 0), 1.6, 45, '#ffd6ea', 'fill')
        area((.8, 2.4, 2.2), (0, 0, 0), 1.4, 130, '#ffffff', 'rim')
        cycles(128, (512, 512), transparent=True)
        for n, o in list(objs.items()):
            o.hide_render = False
            yaw, pitch, roll = POSE[n]
            xm(o, Matrix.Rotation(radians(roll), 4, 'Y') @ Matrix.Rotation(radians(pitch), 4, 'X') @ Matrix.Rotation(radians(yaw), 4, 'Z'))
            snap(o, n)


def pack():
    from PIL import Image
    os.makedirs(os.path.join(DST, '128'), exist_ok=True)
    bg = '#FFF6EC'
    names = TOOLS + ['q_' + q for q in QUESTS]
    sheet = Image.new('RGB', (10 * 200, 2 * 330), bg)
    from PIL import ImageDraw
    dr = ImageDraw.Draw(sheet)

    def fit(im, size, inner):
        k = inner / max(im.size)
        im = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')
        c = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        c.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
        return c

    def save(c, path, cap):
        q = 90
        while True:
            c.save(path, quality=q, method=6, alpha_quality=90)
            b = os.path.getsize(path)
            if b <= cap or q < 40:
                return b, q
            q -= 4
    tot = [0, 0]
    for i, n in enumerate(names):
        im = Image.open(f'{SRC}/{n}.png').convert('RGBA')
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
        b, q = save(fit(im, 256, 240), f'{DST}/{n}.webp', 13.8 * 1024)
        tot[0] += b
        s = ''
        if n.startswith('q_'):
            b2, q2 = save(fit(im, 128, 122), f'{DST}/128/{n}.webp', 6900)
            tot[1] += b2
            s = f'   128: {b2 / 1024:.1f} KB q{q2}'
        print(f'{n:13s} {b / 1024:5.1f} KB q{q}{s}')
        w = Image.open(f'{DST}/{n}.webp').convert('RGBA')
        assert w.size == (256, 256)
        x, y = i % 10 * 200, i // 10 * 330
        big = w.resize((184, 184), Image.LANCZOS)
        sheet.paste(big, (x + 8, y + 24), big)
        dr.text((x + 8, y + 6), n, fill='#3a2a35')
        k = 28 if n.startswith('q_') else 56
        small = w.resize((k, k), Image.LANCZOS)
        sheet.paste(small, (x + 16, y + 226), small)
        z = Image.new('RGB', (k, k), bg)                      # đúng cỡ nhỏ đó phóng lên để soi
        z.paste(small, (0, 0), small)
        sheet.paste(z.resize((104, 104), Image.NEAREST), (x + 84, y + 216))
    sheet.save(os.path.join(H, '..', 'm10', 'renders', 'icons.png'))
    print(f'total 256: {tot[0] / 1024:.0f} KB; q_ 128: {tot[1] / 1024:.0f} KB')


if __name__ == '__main__':
    shoot() if bpy else pack()
