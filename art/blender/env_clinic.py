"""Phòng khám nướng sẵn ánh sáng -> src/assets/clinic.glb (node: room, table, sky).
sh art/blender/run.sh env_clinic.py look [dummy] [tên camera]   dựng + chụp thẳng bằng Cycles
sh art/blender/run.sh env_clinic.py bake [test]                 dựng + UV + bake + xuất GLB
Cùng gốc toạ độ, cùng hướng nắng, cùng họ gỗ / vàng / cây với phòng spa (env_room.py); khác màu và khác đồ.
Mặt đệm bàn khám ở y = 0, sàn ở y = -0.75. Không dùng chữ thập đỏ trên nền trắng: chỉ chữ thập trắng trên nền hồng.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
import env_tools as T
import env_room as R

rnd = random.Random(29)
FLOOR = R.FLOOR = -0.75
WALL_Z, TS, XL, XR, ANG, AL, XW, ZW = R.WALL_Z, R.TS, R.XL, R.XR, R.ANG, R.AL, R.XW, R.ZW
RAIL = 0.38                     # mép trên phần ốp gạch kem; phía trên là tường sơn bạc hà
PARTS, add = R.PARTS, R.add
STAND = Matrix.Rotation(radians(90), 4, 'X')      # hình vẽ trong mặt phẳng XY -> dựng đứng, quay về người chơi


def fl(n, a, b):
    return R.fluffy(n, a, b, 30, 0.8, 0.035)


def mats():
    global M
    R.mats()
    M = R.M
    M.update(
        wall=mat('c_wall', '#aeeee6', 0.75), wallP=print_mat('c_wall_paw', '#c6f6ee', 0.75), pawP=print_mat('c_paw_print', '#ffc9d8', 0.6),
        body=mat('c_body', '#fff0df', 0.34, coat=0.25), mint=mat('c_mint', '#8adfd0', 0.30, coat=0.35), mintD=mat('c_mint_d', '#55b7a6', 0.35),
        mintL=mat('c_mint_l', '#c8efe4', 0.4), cush=mat('c_cushion', '#fb90b0', 0.62, coat=0.06), cushL=mat('c_cushion_l', '#ffc3d3', 0.42),
        pipe=mat('c_piping', '#ffe3e6', 0.4), pinkH=mat('c_pink', '#f7689a', 0.22, coat=0.6), whiteG=mat('c_white', '#fffaf4', 0.3, coat=0.3),
        tubeB=mat('c_steth', '#5b9be6', 0.3, coat=0.3), steel=mat('c_steel', '#dfe5ea', 0.22, 0.55), dark=mat('c_dark', '#5a4650', 0.5),
        rug=fl('c_rug', '#bfeadd', '#9fdccb'), rugP=fl('c_rug_paw', '#fff6ea', '#f3dfce'), bulb=mat('c_bulb', '#fff3cf', 0.4, emit=1.1),
        lens=mat('c_lens', '#ffe3ae', 0.25, emit=0.22, coat=0.5), glass=glass(), base=mat('c_base', '#fbe3cf', 0.45), trim=mat('c_trim', '#ffb3c5', 0.35, coat=0.3),
    )


def print_mat(name, color, rough):
    """Hình in phẳng: vô hình với tia thứ cấp, nên mặt nền bên dưới vẫn nhận đủ sáng và không có viền tối quanh hình."""
    m, nt, b = R.nodes(name)
    b.inputs['Base Color'].default_value = (*rgb(color), 1); b.inputs['Roughness'].default_value = rough
    lp = nt.nodes.new('ShaderNodeLightPath')
    fac = None
    for k in ('Is Shadow Ray', 'Is Diffuse Ray', 'Is Glossy Ray'):
        if fac is None:
            fac = lp.outputs[k]
        else:
            a = nt.nodes.new('ShaderNodeMath'); a.operation = 'MAXIMUM'
            nt.links.new(fac, a.inputs[0]); nt.links.new(lp.outputs[k], a.inputs[1]); fac = a.outputs[0]
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(fac, mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(nt.nodes.new('ShaderNodeBsdfTransparent').outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m


def glass():
    """Kính tủ, kính lọ: gần như trong suốt, có hai vệt sáng chéo. Trước khi bake, freeze_glass() chụp đồ sau kính rồi in lên kính."""
    m, nt, b = R.nodes('c_glass')
    g = nt.nodes.new('ShaderNodeNewGeometry')
    d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = (.86, 0, -.51)
    nt.links.new(g.outputs['Position'], d.inputs[0])
    fr = nt.nodes.new('ShaderNodeMath'); fr.operation = 'FLOORED_MODULO'; fr.inputs[1].default_value = 0.40
    nt.links.new(d.outputs['Value'], fr.inputs[0])
    r = nt.nodes.new('ShaderNodeValToRGB')
    e = r.color_ramp.elements
    lo, hi = .07, .40
    for i, (p, v) in enumerate(((0, lo), (.10, lo), (.115, hi), (.205, hi), (.22, lo), (.27, lo), (.28, hi), (.305, hi), (.315, lo))):
        x = e[0] if i == 0 else e.new(p)
        x.position = p; x.color = (v, v, v, 1)
    e[-1].color = (lo, lo, lo, 1)
    dv = nt.nodes.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = 0.40
    nt.links.new(fr.outputs[0], dv.inputs[0]); nt.links.new(dv.outputs[0], r.inputs[0])
    t = nt.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.95, 1, .99, 1)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*rgb('#f2fffb'), 1); em.inputs[1].default_value = .95
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(r.outputs[0], mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m


def box(size, r, seg, m, at, grp='room', w=1.0):
    """Hộp bo cạnh; size và at theo hệ game (rộng x, cao y, sâu z)."""
    sx, sy, sz = size
    return add(xf(rbox((sx, sz, sy), r, seg, m), G(*at)), grp, w)


def upright(o, at, grp='room', w=1.0):
    return add(xm(o, Matrix.Translation(G(*at)) @ STAND), grp, w)


def cross2d(s, k=0.36, r=0.16):
    """Viền chữ thập bo góc, cạnh s."""
    a, b = s / 2, s * k / 2
    raw = [(b, b), (b, a), (-b, a), (-b, b), (-a, b), (-a, -b), (-b, -b), (-b, -a), (b, -a), (b, -b), (a, -b), (a, b)]
    out = []
    N = len(raw)
    for i in range(N):
        p, q, n = Vector(raw[i]), Vector(raw[i - 1]), Vector(raw[(i + 1) % N])
        c = r * s * (.30 if i % 3 == 0 else 1)
        p0, p2 = p + (q - p).normalized() * c, p + (n - p).normalized() * c
        for t in (0, .5, 1):
            out.append(tuple(p0 * (1 - t) ** 2 + p * 2 * t * (1 - t) + p2 * t * t))
    return out


def strip_uv(o, pts, seg, rad, split=1, closed=False):
    """UV dải thẳng cho ống (không nắp): dọc ống theo U, vòng quanh theo V, đường nối nằm ở trục ref (đặt ra sau)."""
    n = len(pts)
    uv = o.data.uv_layers.new(name='strip')
    A = [0.0]
    for a, b in zip(pts, list(pts[1:]) + [pts[0]]):
        A.append(A[-1] + (Vector(a) - Vector(b)).length)
    for p in o.data.polygons:
        i0, k0 = p.index // seg, p.index % seg
        for li in p.loop_indices:
            i, k = divmod(o.data.loops[li].vertex_index, seg)
            a = A[n] if closed and i == 0 and i0 == n - 1 else A[i]
            b = seg if k == 0 and k0 == seg - 1 else k
            uv.data[li].uv = (a, b * 2 * pi * rad / seg + 3 * (i0 * split // n))
    o['uvmode'] = 'strip'
    return o


def pipe(pts, rad, seg, m, split=1):
    """Ống liền, không nắp, đường nối UV ở phía sau."""
    pts = [Vector(p) for p in pts]
    return strip_uv(tube(pts, rad, seg, m, cap=False, ref=(0, 1, 0)), pts, seg, rad, split)


def molding(L, h, d, m, put):
    """Nẹp tường dài L, cao h, dày d, mặt cắt bo tròn; UV một dải. put: (u, v, n) -> toạ độ Blender."""
    prof = [(-h / 2, 0), (-h / 2, d * .55), (-h * .36, d * .88), (-h * .15, d), (h * .15, d), (h * .36, d * .88), (h / 2, d * .55), (h / 2, 0)]
    xs = [L * i / 8 for i in range(9)]
    k = len(prof)
    S = [0.0]
    for a, b in zip(prof, prof[1:]):
        S.append(S[-1] + math.hypot(a[0] - b[0], a[1] - b[1]))
    o = obj('molding', [put(x, v, n) for x in xs for v, n in prof], [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(8) for j in range(k - 1)], m)
    uv = o.data.uv_layers.new(name='strip')
    for l in o.data.loops:
        i, j = divmod(l.vertex_index, k)
        uv.data[l.index].uv = (xs[i], S[j])
    o['uvmode'] = 'strip'
    return o


def badge(size, depth):
    """Trái tim hồng có chữ thập trắng (ref/3.jpg)."""
    h = soften(puff(heart2d(36, size), depth, 5, M['pinkH'], back=0), 3)
    c = xf(puff(cross2d(size * .36), size * .02, 2, M['whiteG'], back=0), (0, -size * .015, 0))
    conform(c, h)
    return whole(join('badge', [h, c]))


def whole(o):
    """Mỗi mảnh rời (hình phồng dán tường) là một đảo UV liền."""
    o['uvmode'] = 'round'
    return o


# ------------------------------------------------------------------ vỏ phòng
def painted(xs, ys, put, hole=None, dens=None):
    """Mảng tường sơn liền một đảo UV; dens(x), dens(y) nén chỗ ít thấy mà không tạo đường nối. put: (x, y) -> toạ độ Blender."""
    dx, dy = dens or (lambda x: 1, lambda y: 1)

    def cum(a, d):
        o = [0]
        for p, q in zip(a, a[1:]):
            o.append(o[-1] + (q - p) * d((p + q) / 2))
        return o
    U, V, n = cum(xs, dx), cum(ys, dy), len(xs)
    f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(ys) - 1) for i in range(n - 1)
         if not (hole and hole[0] < (xs[i] + xs[i + 1]) / 2 < hole[1] and hole[2] < (ys[j] + ys[j + 1]) / 2 < hole[3])]
    o = obj('wall', [put(x, y) for y in ys for x in xs], f, M['wall'], smooth=False)
    uv = o.data.uv_layers.new(name='flat')
    for l in o.data.loops:
        uv.data[l.index].uv = (U[l.vertex_index % n], V[l.vertex_index // n])
    o['uvmode'] = 'flat'
    return add(o, 'room', .62)


def steps(*ks, st=.5):
    out = [ks[0]]
    for a, b in zip(ks, ks[1:]):
        k = max(1, round((b - a) / st))
        out += [a + (b - a) * i / k for i in range(1, k + 1)]
    return out


def shell():
    top = 4.2
    painted(steps(XL, -3.8, -1.3, 1.3, XR), steps(RAIL + .0345, 2.5, top), lambda x, y: G(x, y, WALL_Z), dens=(lambda x: 1 if abs(x) < 1.3 else .9 if x > -3.8 else .5, lambda y: 1 if y < 2.5 else .5))
    R.patch(XL, XR, FLOOR, RAIL, R.tile_mat('c_tile', '#fff1e8', '#ffeadf', '#f4d3c6', TS, 'back'), .85)
    # dấu chân mờ trên tường, chừa khoảng sau đầu thú
    for x, y, s, a in ((-.42, 2.36, .17, 14), (.22, 2.30, .20, -16), (.62, 2.56, .15, 20), (-1.78, 2.28, .20, -14), (-2.02, .92, .17, 18), (-3.00, 1.62, .21, -12), (-3.42, 1.02, .17, 16),
                       (-2.98, .72, .15, -20), (1.32, 1.10, .17, -14), (2.02, 1.52, .17, 14), (1.42, 2.40, .18, 12), (2.12, 2.42, .15, -18), (-4.2, 1.7, .2, 10), (-4.4, .9, .17, -14), (1.52, .64, .14, 20)):
        upright(xf(paw(M['wallP'], s, .012, 1, 12), rot=(0, 0, a)), (x, y, WALL_Z + .001), w=.8)
    # tường chéo có cửa sổ
    ta = R.tile_mat('c_tile_ang', '#fff1e8', '#ffeadf', '#f4d3c6', TS, 'ang')
    u0, u1, v0, v1 = 0.25, 1.33, 0.95, 2.95

    def q(a, b, c, d, m, w, st=0.5):
        o = R.quad_grid((a, c, 0), (b - a, 0, 0), (0, d - c, 0), max(1, round((b - a) / st)), max(1, round((d - c) / st)), m)
        return add(xm(o, ANG), 'room', w)
    painted(steps(0, u0, u1, AL), steps(RAIL + .0345, v0, v1, top), lambda x, y: ANG @ Vector((x, y, 0)), (u0, u1, v0, v1), (lambda x: 1, lambda y: 1 if y < v0 else .75))
    q(0, AL, FLOOR, RAIL, ta, .8)
    D = 0.22
    for p, a, b in (((u0, v0, -D), (0, 0, D), (0, v1 - v0, 0)), ((u1, v0, 0), (0, 0, -D), (0, v1 - v0, 0)),
                    ((u0, v0, 0), (u1 - u0, 0, 0), (0, 0, -D)), ((u0, v1, -D), (u1 - u0, 0, 0), (0, 0, D))):
        add(xm(R.quad_grid(p, a, b, 1, 1, M['cream']), ANG), 'room', 0.6)

    def ab(sx, sy, sz, r, seg, m, x, y, z, w):
        add(xm(xf(rbox((sx, sy, sz), r, seg, m), (x, y, z)), ANG), 'room', w)
    w_, h_, cx, cy, wz = u1 - u0, v1 - v0, (u0 + u1) / 2, (v0 + v1) / 2, -0.13
    ab(.13, h_ + .1, .07, .025, 2, M['cream'], u0 - .045, cy, .03, .7)
    ab(.13, h_ + .1, .07, .025, 2, M['cream'], u1 + .045, cy, .03, .7)
    ab(w_ + .22, .13, .07, .025, 2, M['cream'], cx, v1 + .045, .03, .7)
    ab(w_ + .30, .065, .36, .026, 2, M['cream'], cx, v0 - .02, -.02, .9)
    for x, y, sx, sy in ((u0 + 0.045, cy, 0.09, h_), (u1 - 0.045, cy, 0.09, h_), (cx, v0 + 0.055, w_, 0.09), (cx, v1 - 0.045, w_, 0.09)):
        ab(sx, sy, .09, .022, 2, M['frame'], x, y, wz, .9)
    ab(.055, h_, .055, .016, 1, M['frame'], cx, cy, wz, .9)
    for k in (1, 2):
        ab(w_, .055, .055, .016, 1, M['frame'], cx, v0 + 0.06 + (h_ - .06) * k / 3, wz, .9)
    sk = R.quad_grid((-1.3, 0.2, -1.25), (4.0, 0, 0), (0, 3.6, 0), 10, 9, None, 'sky')
    pic = sk.data.uv_layers.new(name='pic')
    for lp in sk.data.loops:
        c = sk.data.vertices[lp.vertex_index].co
        pic.data[lp.index].uv = ((c.x + 1.3) / 4.0, (c.y - 0.2) / 3.6)
    sk.data.materials.append(R.picture('r_sky', R.SKY_PNG))
    sk.visible_diffuse = False
    sk.visible_shadow = False
    add(xm(sk, ANG), 'sky', 0.75)
    # tường bên: chỉ lộ ở mép khi camera lùi xa
    ts = R.tile_mat('c_tile_side', '#fff1e8', '#ffeadf', '#f4d3c6', TS, 'side')
    for y0, y1, m in ((FLOOR, RAIL, ts), (RAIL, top, M['wall'])):
        add(R.quad_grid(G(XW, y0, ZW), (0, -(5.0 - ZW), 0), (0, 0, y1 - y0), 6, 3, m), 'room', 0.28)
        add(R.quad_grid(G(XL, y0, 5.0), (0, 5.0 - WALL_Z, 0), (0, 0, y1 - y0), 6, 3, m), 'room', 0.28)
    # nẹp hồng trên phần ốp, len chân tường
    L = XR - XL
    add(molding(L, .07, .045, M['trim'], lambda u, v, n: G(XL + u, RAIL + v, WALL_Z + n)), 'room', .9)
    box((L, .15, .05), .02, 1, M['base'], ((XL + XR) / 2, FLOOR + .07, WALL_Z + .02), w=.4)
    add(molding(AL, .07, .045, M['trim'], lambda u, v, n: ANG @ Vector((u, RAIL + v, n))), 'room', .9)
    ab(AL, .15, .05, .02, 1, M['base'], AL / 2, FLOOR + .07, .02, .4)
    # sàn ca rô kem và bạc hà
    F = 0.52
    fm = R.tile_mat('c_floor', '#fff0dd', '#fff0dd', '#f3dcc6', F, 'floor', 0.008, 0.24, 0.3)
    nt = fm.node_tree
    br = next(n for n in nt.nodes if n.type == 'TEX_BRICK')
    ck = nt.nodes.new('ShaderNodeTexChecker')
    ck.inputs['Color1'].default_value = (*rgb('#fff1e3'), 1); ck.inputs['Color2'].default_value = (*rgb('#b4ebe0'), 1); ck.inputs['Scale'].default_value = 1 / F
    nt.links.new(br.inputs['Vector'].links[0].from_socket, ck.inputs['Vector'])
    nt.links.new(ck.outputs[0], br.inputs['Color1']); nt.links.new(ck.outputs[0], br.inputs['Color2'])

    def floor(x0, x1, z0, z1, w, st=0.52):
        add(R.quad_grid(G(x0, FLOOR, z1), (x1 - x0, 0, 0), (0, z1 - z0, 0), max(1, round((x1 - x0) / st)), max(1, round((z1 - z0) / st)), fm), 'room', w)
    floor(-3 * F, 3 * F, 0, 5 * F, .9)
    floor(-3 * F, 3 * F, -4.5 * F, 0, .75)
    floor(-7 * F, -3 * F, -4.5 * F, 5 * F, .85)
    floor(3 * F, 7 * F, -4.5 * F, 5 * F, .85)
    floor(-9.5 * F, -7 * F, -4.5 * F, 5 * F, .45, 1.04)
    floor(-9.5 * F, 7 * F, 5 * F, 5.0, .35, 1.04)


# ------------------------------------------------------------------ đồ bên trái: tủ thuốc kính, tủ thấp, thước đo, ống nghe
def jar(x, y, z, r, h, lid, fill, n=9):
    """Lọ kính đựng bông / viên ngậm."""
    for i in range(n):
        a = 2.4 * i
        k = r * .52 * (i % 3 > 0)
        add(xf(ico(r * .42, 2, fill), G(x + cos(a) * k, y + r * .4 + (h * .62 - r * .4) * i / (n - 1), z + sin(a) * k)), 'room', .5)
    add(xf(lathe([(0, .002), (r * .92, .002), (r, r * .12), (r, h * .74), (r * .86, h * .80)], 18, M['glass']), G(x, y, z)), 'room', 1.1)
    add(xf(lathe([(r * .92, h * .78), (r * .96, h * .80), (r * .96, h * .90), (r * .84, h * .94), (r * .22, h * .945), (r * .26, h * 1.0), (r * .18, h * 1.05), (0, h * 1.06)], 18, lid), G(x, y, z)), 'room', 1.1)


def glass_cabinet():
    x0, x1, y0, y1, d = -1.50, -0.66, 1.17, 2.00, 0.24
    cx, w, h, zf = (x0 + x1) / 2, x1 - x0, y1 - y0, WALL_Z + d
    my, zc, t = (y0 + y1) / 2, WALL_Z + d / 2, .045
    box((w + .09, .055, d + .05), .02, 2, M['woodL'], (cx, y1 + .02, zc + .02))
    box((w + .05, .05, d + .02), .018, 2, M['body'], (cx, y0 - .018, zc))
    for x in (x0 + t / 2, x1 - t / 2):
        box((t, h, d), .012, 1, M['body'], (x, my, zc))
    box((w, h, .02), 0, 1, M['mintL'], (cx, my, WALL_Z + .012), w=.6)
    for y in (y0 + .28, y0 + .55):
        box((w - .06, .022, d - .06), .006, 1, M['body'], (cx, y, zc - .02), w=.6)
    z = WALL_Z + .115
    a, b, c = y0 + .01, y0 + .291, y0 + .561
    W = M['whiteG']
    for x, y, r, hh, bo, ca, la, pu in ((-1.385, a, .052, .20, M['pink'], W, M['pinkL'], False), (-1.265, a, .044, .23, M['yellow'], W, None, True), (-1.165, a, .046, .17, M['mintD'], W, W, False),
                                        (-.985, a, .050, .21, M['blue'], M['blueD'], W, False), (-.795, a, .050, .20, M['lav'], W, None, False),
                                        (-1.39, b, .044, .18, M['yellow'], M['coral'], W, False), (-1.28, b, .040, .20, M['lav'], W, M['pinkL'], False), (-1.18, b, .042, .16, M['pink'], M['pink'], None, False),
                                        (-.80, b, .046, .21, M['coral'], W, M['pinkL'], True), (-1.37, c, .046, .18, M['blue'], W, None, False), (-.79, c, .042, .17, M['yellow'], W, W, False), (-.895, c, .040, .19, M['pink'], W, W, False)):
        R.pump(x, y, z, r, hh, bo, ca, la, pumpy=pu, w=.4)
    upright(lathe([(0, -.05), (.05, -.05), (.056, -.04), (.056, .04), (.05, .05), (.02, .05), (.02, .03), (0, .03)], 16, W), (-.945, b + .056, z + .02), w=.4)
    add(xf(rbox((.17, .10, .09), .02, 2, M['cushL']), G(-1.215, c + .046, z)), 'room', .4)
    # hai cánh cửa kính
    dw = w / 2 - .012
    f = .042
    for s in (-1, 1):
        x = cx + s * (w / 4 + .002)
        for px, py, sx, sy in ((x - dw / 2 + f / 2, my, f, h), (x + dw / 2 - f / 2, my, f, h), (x, y0 + f / 2, dw, f), (x, y1 - f / 2, dw, f)):
            box((sx, sy, .03), .010, 2, M['body'], (px, py, zf + .012), w=1.05)
        add(R.quad_grid(G(x - dw / 2 + f * .8, y0 + f * .8, zf + .008), (dw - f * 1.6, 0, 0), (0, 0, h - f * 1.6), 2, 4, M['glass'], 'pane'), 'room', 1.15)
        add(xf(ball(.021, 12, 8, M['gold']), G(cx + s * .033, my - .02, zf + .045)))
    upright(badge(.30, .055), (cx, y1 + .165, WALL_Z + .10), w=1.15)


def counter():
    x0, x1, zf, top = -2.02, -0.70, -1.70, 0.27
    cx, w, d = (x0 + x1) / 2, x1 - x0, zf - WALL_Z
    cz = WALL_Z + d / 2
    box((w + .08, .06, d + .05), .024, 2, M['woodL'], (cx, top - .03, cz + .02))
    box((w, top - .06 - FLOOR - .09, d), .025, 2, M['body'], (cx, (top - .06 + FLOOR + .09) / 2, cz), w=.95)
    box((w - .08, .10, d - .06), .01, 1, M['woodD'], (cx, FLOOR + .05, cz), w=.6)
    dw = (w - .06) / 2
    for i in range(2):
        x = x0 + .03 + dw * (i + .5)
        box((dw - .04, .19, .03), .016, 2, M['mint'], (x, top - .185, zf + .008))
        add(xf(ball(.030, 12, 8, M['gold'], (1, .8, 1)), G(x, top - .185, zf + .042)))
        box((dw - .04, .50, .03), .018, 2, M['mint'], (x, top - .565, zf + .008))
        upright(whole(puff(heart2d(24, .17), .014, 2, M['cushL'], back=0)), (x, top - .53, zf + .022), w=.9)
        add(xf(ball(.026, 12, 8, M['gold'], (1, .8, 1)), G(x + (dw / 2 - .08) * (1 if i == 0 else -1), top - .43, zf + .040)))
    # hộp cứu thương hồng, chữ thập trắng
    bx, bz, bw, bh, bd = -1.00, -1.93, .46, .29, .22
    y = top + bh / 2 + .004
    box((bw, bh, bd), .055, 4, M['pinkH'], (bx, y, bz), w=1.15)
    box((bw + .012, .022, bd + .012), .010, 2, M['pipe'], (bx, y + .075, bz))
    upright(whole(puff(cross2d(.150), .013, 2, M['whiteG'], back=0)), (bx, y - .034, bz + bd / 2 + .001), w=1.2)
    for s in (-1, 1):
        box((.035, .06, .02), .008, 2, M['gold'], (bx + s * .15, y + .075, bz + bd / 2 + .008))
    t = y + bh / 2
    add(tube([G(bx + a, t + b, bz) for a, b in ((-.085, -.01), (-.085, .045), (-.055, .075), (.055, .075), (.085, .045), (.085, -.01))], .017, 10, M['pipe'], cap=False))
    # lọ bông, lọ kẹo, chai rửa tay, khăn
    jar(-1.36, top, -1.98, .082, .27, M['woodL'], M['whiteG'])
    jar(-1.555, top, -1.90, .068, .21, M['pinkH'], M['cushL'])
    R.pump(-1.74, top, -2.0, .072, .36, M['mintD'], M['whiteG'], M['whiteG'], w=1.0)
    for k, c in enumerate('PWC'):
        add(xf(rbox((.21 - .008 * k, .28, .066), .030, 3, M['towel' + c]), G(-1.925, top + .035 + k * .066, -1.95)), 'room', .9)


def height_chart():
    """Bảng đo chiều cao hình thỏ."""
    x, y0, y1, w = -2.50, -.36, 1.62, .33
    z = WALL_Z + .02
    box((w, y1 - y0, .035), .016, 2, M['body'], (x, (y0 + y1) / 2, z), w=.95)
    for s in (-1, 1):
        box((.035, y1 - y0 + .02, .05), .014, 2, M['wood'], (x + s * w / 2, (y0 + y1) / 2, z), w=.9)
    box((w + .06, .04, .055), .016, 2, M['wood'], (x, y0, z), w=.9)
    cols = (M['pinkH'], M['mintD'], M['yellow'])
    parts = []
    for i in range(19):
        big = i % 3 == 0
        parts.append(xf(rbox((.125 if big else .07, .012, .028 if big else .018), .004, 1, cols[(i // 3) % 3]), G(x - w / 2 + .018 + (.0625 if big else .035), y0 + .09 + i * .098, z + .019)))
    add(join('ticks', parts))
    for i, k in enumerate((4.5, 10.5, 16.5)):
        upright(paw(cols[i], .115, .010, 1, 10), (x + .075, y0 + .09 + k * .098, z + .018))
    head = [puff(ellipse2d(.205, .180, 28), .045, 3, M['whiteG'], back=0)]
    for s in (-1, 1):
        head.append(xf(puff(ellipse2d(.062, .165, 20), .035, 2, M['whiteG'], back=0), (s * .095, .275, 0), (0, 0, -s * 9)))
        head.append(xf(puff(ellipse2d(.032, .115, 16), .012, 1, M['cushL'], back=0), (s * .096, .270, .030), (0, 0, -s * 9)))
        head.append(xf(puff(ellipse2d(.021, .027, 12), .012, 2, M['dark'], back=0), (s * .078, .012, .041)))
        head.append(xf(puff(ellipse2d(.030, .019, 12), .006, 1, M['cushL'], back=0), (s * .128, -.050, .034)))
    head.append(xf(puff(ellipse2d(.022, .015, 12), .014, 2, M['pinkH'], back=0), (0, -.030, .044)))
    upright(whole(join('bunny', head)), (x, y1 + .13, z + .005), w=1.05)
    box((w + .05, .035, .035), .014, 2, M['pinkH'], (x, .96, z + .035))          # con trượt


def stethoscope():
    x, y, z = -1.80, 1.76, WALL_Z + .05
    add(tube([G(x, y, WALL_Z), G(x, y, z + .025)], .017, 10, M['gold']))
    add(xf(ball(.027, 12, 8, M['gold']), G(x, y, z + .035)))

    def P(a, b, c=0):
        return G(x + a, y + b, z + c)
    pts = bez(P(-.105, -.56), P(-.17, -.32), P(-.13, .03), P(-.01, .032), 10) + bez(P(-.01, .032), P(.12, .03), P(.11, -.12), P(.10, -.27), 8)[1:]
    add(pipe(pts, .0145, 8, M['tubeB']), 'room', 1.15)
    parts = []
    for s in (-1, 1):
        parts.append(tube(bez(P(.10, -.27), P(.10 + s * .03, -.34), P(.10 + s * .085, -.38), P(.10 + s * .045, -.52), 8), .0095, 8, M['steel']))
        parts.append(xf(ball(.019, 10, 8, M['dark']), P(.10 + s * .043, -.53)))
    parts.append(xm(lathe([(0, -.012), (.040, -.012), (.060, .002), (.064, .012), (.058, .022), (.050, .022), (.048, .016), (0, .018)], 22, M['steel']), Matrix.Translation(P(-.105, -.60, -.02)) @ STAND))
    parts.append(xm(puff(ellipse2d(.043, .043, 18), .008, 1, M['cushL'], back=0), Matrix.Translation(P(-.105, -.60, -.003)) @ STAND))
    add(join('steth', parts), 'room', 1.05)


# ------------------------------------------------------------------ đồ bên phải: đèn khám, tranh, cân thú, ghế chờ
def exam_lamp():
    bx, bz = 1.24, -1.02
    c = G(.78, 1.60, -.74)
    d = (G(0, .62, .30) - c).normalized()
    add(xf(lathe([(0, 0), (.225, 0), (.235, .015), (.225, .035), (.10, .055), (.045, .075), (.034, .10), (0, .10)], 28, M['mint']), G(bx, FLOOR, bz)), 'room', .9)
    e = c - d * .10
    pts = [G(bx, FLOOR + .06 + .295 * i, bz) for i in range(7)] + bez(G(bx, 1.42, bz), G(bx, 2.02, bz), e - d * .34, e, 14)
    add(pipe(pts, .024, 12, M['gold'], 3))
    for y in (.55, 1.42):
        add(xf(lathe([(.024, -.05), (.040, -.042), (.042, 0), (.040, .042), (.024, .05)], 14, M['mintD']), G(bx, y, bz)), 'room', .9)
    F = frame(c, d, (0, 0, 1))
    head = [lathe([(0, -.125), (.045, -.12), (.062, -.10), (.075, -.075), (.15, -.05), (.198, -.012), (.212, .022), (.208, .042), (.194, .048), (.182, .040)], 32, M['mint']),
            lathe([(.184, .041), (.176, .032), (0, .030)], 32, M['lens'])]
    for i in range(7):
        a = 2 * pi * i / 6
        k = .108 if i < 6 else 0
        head.append(xf(lathe([(.040, 0), (.038, .010), (.024, .018), (0, .021)], 14, M['bulb']), (cos(a) * k, sin(a) * k, .030)))
    add(xm(join('lamp_head', head), F), 'room', 1.2)
    h = tube([(.20, .02, 0), (.262, .02, .01), (.272, .02, .05), (.272, .02, .11)], .015, 8, M['pinkH'])
    add(xm(xf(h, rot=(0, 0, -62)), F))


def right_wall():
    R.wall_picture()
    xf(PARTS[-1][0], (3.86, 0, .10))
    y, z = 1.02, WALL_Z + .13
    box((.74, .05, .25), .018, 2, M['woodL'], (1.86, y - .025, z))
    for xx, yy, m in ((1.60, .066, 'whiteG'), (1.735, .066, 'cushL'), (1.667, .180, 'whiteG')):       # cuộn băng, mặt đầu có đường xoắn
        spiral = tube([((.028 + .0014 * k) * cos(k * .85), (.028 + .0014 * k) * sin(k * .85), 0) for k in range(23)], .0022, 4, M['mint'], cap=False)
        roll = lathe([(0, -.075), (.060, -.075), (.066, -.065), (.066, .065), (.060, .075), (.024, .075), (.022, .045), (0, .045)], 18, M[m])
        upright(join('roll', [roll, xf(spiral, (0, 0, .076))]), (xx, y + yy, z))
    R.pump(1.93, y, z, .058, .27, M['coral'], M['whiteG'], M['pinkL'], pumpy=True, w=1.0)
    jar(2.09, y, z, .066, .21, M['mintD'], M['yellow'], 8)


def pet_scale():
    """Cân thú: bục thấp có thảm dấu chân, cột vàng, mặt đồng hồ tai mèo."""
    x, z = 1.92, -1.02
    box((.78, .085, .54), .035, 3, M['mint'], (x, FLOOR + .058, z))
    box((.70, .030, .46), .014, 2, M['pipe'], (x, FLOOR + .110, z))
    add(xf(paw(print_mat('c_paw_scale', '#fb90b0', .6), .30, .004, 1, 14), G(x, FLOOR + .1262, z + .02)), 'room', 1.1)
    zb = z - .30
    add(pipe([G(x, FLOOR + .02, zb), G(x, -.35, zb), G(x, .06, zb)], .032, 12, M['gold']))
    parts = [lathe([(0, -.05), (.17, -.05), (.198, -.03), (.205, 0), (.198, .025), (.18, .032), (.172, .024)], 32, M['pinkH']), lathe([(.174, .024), (0, .026)], 32, M['whiteG'])]
    tri = [(-.075, 0), (-.045, .062), (-.012, .118), (.012, .118), (.045, .062), (.075, 0), (0, -.04)]
    for s in (-1, 1):
        parts.append(xf(puff(tri, .030, 2, M['pinkH']), (s * .120, .150, -.01), (0, 0, -s * 34)))
        parts.append(xf(puff([(a * .55, b * .60) for a, b in tri], .010, 1, M['cushL'], back=0), (s * .125, .160, .017), (0, 0, -s * 34)))
    for i in range(11):
        a = 215 - 25 * i
        m = (M['mintD'], M['yellow'], M['pinkH'])[min(2, i // 4)]
        parts.append(xf(rbox((.030, .012, .006), .002, 1, m), (cos(radians(a)) * .142, sin(radians(a)) * .142, .027), (0, 0, a)))
    parts.append(xf(xf(rbox((.125, .014, .008), .004, 1, M['dark']), (.048, 0, .032)), rot=(0, 0, 118)))
    parts.append(xf(lathe([(.022, 0), (.018, .012), (0, .015)], 14, M['gold']), (0, 0, .030)))
    add(xm(join('dial', parts), Matrix.Translation(G(x, .20, zb + .03)) @ Matrix.Rotation(radians(-8), 4, 'Z') @ Matrix.Rotation(radians(82), 4, 'X')), 'room', 1.1)


def bench():
    """Ghế chờ dưới cửa sổ."""
    def ab(size, r, seg, m, at, w=.9):
        return add(xm(xf(rbox(size, r, seg, m), at), ANG), 'room', w)
    u, L, D = .86, 1.30, .44
    sy = FLOOR + .36
    ab((L, .055, D), .02, 2, M['woodL'], (u, sy, .06 + D / 2))
    for s in (-1, 1):
        for zz in (.12, D):
            ab((.07, .34, .07), .02, 2, M['wood'], (u + s * (L / 2 - .08), FLOOR + .17, zz), .8)
    ab((L - .06, .12, D - .04), .052, 4, M['cush'], (u, sy + .085, .06 + D / 2), 1.0)
    b = T.fat2d(T.bone2d(.44, .12, .085), .10, .045, 3, M['pipe'])
    add(xm(b, ANG @ Matrix.Translation((u - .12, sy + .28, .17)) @ Matrix.Rotation(radians(12), 4, 'Z') @ Matrix.Rotation(radians(-14), 4, 'X')))


def pot(c, s, n, a0, m, L):
    add(xf(lathe([(0, 0), (0.135, 0), (0.175, 0.20), (0.195, 0.205), (0.195, 0.265), (0.165, 0.265), (0.155, 0.23), (0, 0.23)], 20, m), c, scale=s), 'room', 0.9)
    parts = []
    for i in range(n):
        a = 2 * pi * i / n * 2.4 + a0
        el = .55 + 1.5 * (i / n)
        parts.append(R.leaf_at(c + Vector((cos(a) * .04, sin(a) * .04, .22)) * s, (cos(a), sin(a), el), (-cos(a) * .8, -sin(a) * .8 - .3, 1), rnd.uniform(.42, .56) * L, .20 * L, M['leafBig'], bend=.42, cup=.18, nl=6))
    add(join('plant', parts), 'room', 0.9)


def plants():
    box((1.05, .16, .26), .03, 2, M['wood'], (-3.55, 2.92, WALL_Z + .15), w=.6)      # máng cây trên cao bên trái
    for x, y1, n in ((-3.98, 1.98, 9), (-3.74, 1.66, 11), (-3.50, 1.95, 9), (-3.28, 2.18, 7), (-3.08, 2.40, 5)):
        R.vine(R.hang(x, 2.88, y1, WALL_Z + .33), n, .165)
    pot(ANG @ Vector((.60, .965, .05)), .55, 13, 0, M['terra'], .62)
    pot(G(-2.20, FLOOR, -.30), 1.0, 12, .4, M['terra'], 1.0)
    pot(G(-3.32, FLOOR, -1.82), 1.25, 15, 1.1, M['pipe'], 1.35)
    pot(G(2.42, FLOOR, -.12), .78, 10, .9, M['terra'], .95)


# ------------------------------------------------------------------ bàn khám
TW, TD, CR = 1.90, 1.30, 0.30    # mặt đệm: rộng, sâu, bán kính góc


def rrect(w, d, r, n=9):
    """Viền chữ nhật bo góc, ngược chiều kim đồng hồ, trong mặt phẳng XY."""
    out = []
    for cx, cy, a0 in ((w / 2 - r, -d / 2 + r, -90), (w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180)):
        out += [(cx + r * cos(radians(a0 + 90 * i / n)), cy + r * sin(radians(a0 + 90 * i / n))) for i in range(n + 1)]
    res = []                      # chia nhỏ cạnh thẳng
    for a, b in zip(out, out[1:] + out[:1]):
        k = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / .22))
        res += [(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i in range(k)]
    return res


def slab(w, d, cr, prof, m, name, top_edge=None):
    """Khối dựng theo viền chữ nhật bo góc. prof: [(lùi vào, z)] từ dưới lên; hai nắp phẳng.
    UV đặt sẵn: top_edge = độ lùi của mép mặt trên -> mặt trên và cạnh trải thành một đảo liền; None -> cạnh là dải, chia nửa trước / sau."""
    ring = rrect(w, d, cr)
    nn = len(ring)
    v, f = [], []
    for ins, z in prof:
        for x, y in ring:
            n = Vector((x - max(-w / 2 + cr, min(w / 2 - cr, x)), y - max(-d / 2 + cr, min(d / 2 - cr, y))))
            n.normalize()
            v.append((x - n.x * ins, y - n.y * ins, z))
    for k in range(len(prof) - 1):
        for i in range(nn):
            j = (i + 1) % nn
            f.append((k * nn + i, k * nn + j, (k + 1) * nn + j, (k + 1) * nn + i))
    f.append(tuple(reversed(range(nn)))); f.append(tuple(range((len(prof) - 1) * nn, len(prof) * nn)))
    o = obj(name, v, f, m)
    S = [0.0]                                    # chiều dài dọc mặt cắt, tính từ mép trên xuống
    for a, b in zip(prof[::-1], prof[::-1][1:]):
        S.append(S[-1] + math.hypot(a[0] - b[0], a[1] - b[1]))
    S = S[::-1]
    A = [0.0]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        A.append(A[-1] + math.hypot(a[0] - b[0], a[1] - b[1]))
    uv = o.data.uv_layers.new(name='strip')
    last = (len(prof) - 1) * nn
    for p in o.data.polygons:
        vs = list(p.vertices)
        cap = len(vs) > 4
        back = p.center.y > 0
        for li, vi in zip(p.loop_indices, vs):
            co, k, i = o.data.vertices[vi].co, vi // nn, vi % nn
            if cap and (vs[0] < last or top_edge is None):
                uv.data[li].uv = (co.x + (30 if vs[0] < last else 36), co.y)
            elif top_edge is not None:
                e = o.data.vertices[last + i].co
                q = Vector((ring[i][0] - e.x, ring[i][1] - e.y)); q.normalize()
                uv.data[li].uv = (e.x + q.x * S[k], e.y + q.y * S[k])
            else:
                a = A[i] if not (i == 0 and max(x % nn for x in vs) == nn - 1) else A[-1]
                uv.data[li].uv = (a, -S[k] + (12 if back else 0))
    o['uvmode'] = 'strip'
    return o


def piping(w, d, cr, z, rad):
    """Viền chỉ nổi quanh đệm."""
    pts = [(x, y, z) for x, y in rrect(w, d, cr)]
    return strip_uv(tube(pts, rad, 8, M['pipe'], closed=True, ref=(0, 0, 1)), pts, 8, rad, 4, True)


def table():
    # đệm: mặt trên đúng y = 0, cạnh bo tròn, viền chỉ nổi
    r = .062
    prof = [(.045, -.155), (.012, -.148), (0, -.125)] + [(r - r * cos(radians(a)), -r + r * sin(radians(a))) for a in (0, 18, 36, 54, 72, 90)]
    add(slab(TW, TD, CR, prof, M['cush'], 'cushion', top_edge=r), 'table', 1.1)
    for z, rr in ((-.150, .013), (-.052, .0085)):
        add(piping(TW + .004, TD + .004, CR + .002, z, rr), 'table', 1.35)
    # dấu chân in trên đệm: góc trước và hai bên để thú không che hết
    for x, z, s, a in ((0, -.02, .50, 0), (-.66, .26, .34, 0), (.66, .26, .34, 0), (-.66, -.30, .24, 0), (.66, -.30, .24, 0)):
        add(xf(paw(M['pawP'], s, .004, 1, 18), G(x, .0012, z), scale=(1, 1.45, 1)), 'table', 1.2)
    # khay gỗ, thân tủ, chân vàng
    add(xf(slab(1.84, 1.24, .27, [(.02, -.032), (0, -.020), (0, .020), (.02, .032)], M['woodL'], 'tray'), (0, 0, -.186)), 'table')
    W, D, y0, y1 = 1.68, 1.08, -.665, -.215
    H = y1 - y0
    add(xf(slab(W, D, .12, [(.02, -H / 2), (0, -H / 2 + .02), (0, H / 2)], M['body'], 'body'), (0, 0, (y0 + y1) / 2)), 'table')
    zf = D / 2
    box((.48, .385, .028), .020, 3, M['mint'], (0, y0 + H / 2, zf + .006), 'table')       # ngăn giữa có trái tim
    upright(badge(.23, .036), (0, y0 + H / 2 + .010, zf + .018), 'table', 1.1)
    for x in (-.50, .50):                                                                  # hai ngăn kéo mỗi bên
        for k in (0, 1):
            y = y0 + .122 + k * .205
            box((.455, .180, .028), .018, 3, M['mint'], (x, y, zf + .006), 'table')
            add(xf(ball(.027, 14, 9, M['gold'], (1, .85, 1)), G(x, y, zf + .038)), 'table')
    for sx in (-1, 1):
        for sz in (-1, 1):
            b = xf(ball(1, 16, 10, M['gold'], (.092, .088, .062)), G(sx * .70, FLOOR + .060, sz * .42))
            b['uvmode'] = 'round'
            add(b, 'table', .9 if sz > 0 else .5)


# ------------------------------------------------------------------ ánh sáng: cùng hướng nắng với phòng spa
def lights():
    world('#fff3ee', 0.60)
    area(G(-1.2, 3.6, 5.2), G(0, 0.4, 0), 3.0, 190, '#fff5ee', 'fill').visible_glossy = False
    w0 = ANG @ Vector((0.79, 1.75, 0.06))
    area(w0, w0 + ANG.to_3x3() @ Vector((0, -.25, 1)), 1.0, 46, '#ffe6bf', 'window').visible_glossy = False
    R.beam(ANG @ Vector((0.79, 1.95, -0.2)), 1.3, 2.6, 13, 2.2)
    R.gloss_card()
    P = R.panes
    P(G(1.45, FLOOR, .30), 2, 2, .28, .24, .05, 7.0, 2.6)
    P(G(-2.35, FLOOR, -.75), 2, 2, .30, .24, .05, 8.0, 1.5)
    P(G(-.50, 0, .30), 2, 2, .20, .17, .04, 3.0, 2.6)      # nắng rơi trên góc đệm
    P(G(.45, FLOOR, 1.50), 2, 1, .26, .20, .05, 4.0, 3.4)
    P(G(-2.05, 1.20, WALL_Z), 2, 2, .24, .30, .05, 10.0, 5.0)
    P(G(-3.5, 1.45, WALL_Z), 2, 2, .30, .34, .05, 9.0, 5.0)


def build():
    PARTS.clear()
    mats()
    shell(); glass_cabinet(); counter(); height_chart(); stethoscope()
    exam_lamp(); right_wall(); pet_scale(); bench(); plants(); R.rug()
    table()
    lights()


CAMS = {k: R.CAMS[k] for k in ('portrait', 'landscape', 'portrait_far', 'landscape_far', 'wide_far')}
CAMS['zoom_table'] = (G(0, .75, 2.6), G(-.1, -.12, 0), 34, (960, 540))
CAMS['zoom_cab'] = (G(-.5, 1.1, 2.4), G(-1.25, 1.05, -2.0), 26, (960, 540))
CAMS['zoom_right'] = (G(.5, 1.1, 2.6), G(1.45, .62, -1.6), 34, (960, 540))


def freeze_glass():
    """Chụp vùng có kính từ camera gốc (màu tuyến tính) rồi in lên mặt kính theo phép chiếu của chính camera đó."""
    from bpy_extras.object_utils import world_to_camera_view
    sc = bpy.context.scene
    base = G(0, 1.05, 4.6)
    objs = [o for o, _, _ in PARTS if M['glass'].name in [m.name for m in o.data.materials if m]]
    for k, (tx, ty, fov) in enumerate(((-1.08, 1.58, 8.4), (-1.46, .42, 3.4), (2.09, 1.12, 2.6))):
        t = G(tx, ty, WALL_Z + .3)
        mine = [o for o in objs if (sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices) - t).length < .55]
        cam = camera(base, t, fov)
        cycles(256, (768, 768))
        sc.render.image_settings.file_format = 'OPEN_EXR'
        path = os.path.join(RENDERS, f'_glass{k}.exr')
        render(path)
        pm = R.picture(f'c_glass_pic{k}', path)
        for o in mine:
            uv = o.data.uv_layers.new(name='pic')
            for l in o.data.loops:
                c = world_to_camera_view(sc, cam, o.data.vertices[l.vertex_index].co)
                uv.data[l.index].uv = (c.x, c.y)
            o['pic'] = pm.name
        print('[glass]', k, [o.name for o in mine])
        bpy.data.objects.remove(cam)
    for o in objs:
        if 'pic' not in o:
            print('!! kính chưa in:', o.name)
            continue
        for i, m in enumerate(o.data.materials):
            if m == M['glass']:
                o.data.materials[i] = bpy.data.materials[o['pic']]
    sc.render.image_settings.file_format = 'PNG'


def bake_clinic():
    import env_bake as E
    freeze_glass()
    test = 'test' in sys.argv
    cams = [G(0, 1.05, 4.6), G(.14, 1.12, 4.6), G(-.14, .98, 4.6), G(0, 1.25, 6.44), G(0, 1.75, 5.6), G(.2, 1.9, 7.0), G(-.2, 1.2, 6.0), G(0, .85, 4.8), G(.5, 1.1, 4.0), G(-.5, 1.1, 4.0), G(0, 1.2, 3.4)]
    base = cams[0]

    def density(o, vis):
        """Mật độ texel theo cỡ trên màn hình (giống env_room.bake_room)."""
        s = a = 0
        for p, v in zip(o.data.polygons, vis):
            if not v:
                continue
            d = base - p.center
            L = d.length
            q = abs(p.center.x) / max(.5, p.center.y - base.y)
            zone = 1.0 if q < .20 else .62 if q < .56 else .36
            up = (p.center.z - 1.05) / max(.5, p.center.y - base.y)
            if up > .24 or up < -.46:
                zone *= .6
            g = min(1.6, 6.9 / L) * max(.5, min(1, p.normal.dot(d / L)) ** .5 if p.normal.dot(d) > 0 else .5) * zone
            s += g * p.area; a += p.area
        return s / a if a else 1
    camera(base, G(0, .55, 0), 33.5)
    cycles(16, (540, 960))
    bvh = E.scene_bvh([o for o, _, _ in PARTS])
    sizes = (1024, 512) if test else (2048, 1024)
    outs = []
    for name, groups, size, kb, mg in (('baked_clinic', ('room', 'sky'), sizes[0], 580, .0022), ('baked_table', ('table',), sizes[1], 130, .0045)):
        big, names = E.atlas([p for p in PARTS if p[1] in groups], name, bvh, cams, density, .95, mg)
        outs.append((big, names, name, size, kb))
    os.makedirs(os.path.join(ROOT, 'art', 'bake'), exist_ok=True)
    final = []
    for big, names, name, size, kb in outs:
        a = E.tone(E.clean(E.bake(big, size, 96 if test else 320, 16), name))
        jpg = os.path.join(ROOT, 'art', 'bake', name + '.jpg')
        for ql in range(88, 70, -2):                       # hạ chất lượng tới khi vừa hạn mức KB
            E.to_jpeg(a, jpg, ql)
            if os.path.getsize(jpg) < kb * 1024:
                break
        final.append((big, names, name, jpg))
    objs = []
    for f in final:
        objs += E.finish(*f)
    for k in range(3):
        os.remove(os.path.join(RENDERS, f'_glass{k}.exr'))
    out = os.path.join(ASSETS, 'clinic.glb')
    export(out, objs, uv=True, normals=False)
    E.compact_glb(out)


if __name__ == '__main__':
    R.make_sky()
    reset()
    build()
    check_strays(PARTS)
    if 'normals' in sys.argv:
        check_normals([o for o, _, _ in PARTS])
    print('tam giác thô', {g: sum(tris(o) for o, gg, _ in PARTS if gg == g) for g in ('room', 'table', 'sky')})
    if 'look' in sys.argv:
        if 'dummy' in sys.argv:         # chỉ để xem bố cục; KHÔNG BAO GIỜ có mặt lúc bake
            R.dummy()
        R.CAMS.update(CAMS)
        R.shoot('clook', [n for n in CAMS if n in sys.argv] or ['portrait', 'landscape'])
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'art', 'env_clinic.blend'))
    if 'bake' in sys.argv:
        bake_clinic()
    if 'check' in sys.argv or 'bake' in sys.argv:
        import env_bake
        env_bake.preview_glb(os.path.join(ASSETS, 'clinic.glb'), 'clinic', CAMS, extra=R.dummy if 'dummy' in sys.argv else None)
