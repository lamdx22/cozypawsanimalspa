"""Khu vườn nổi, ánh sáng nướng sẵn -> src/assets/garden.glb (node garden + slot_01..slot_12).
sh art/blender/run.sh env_garden.py look | bake [test]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
import env_room as R
from env_props import chaikin

rnd = random.Random(4)
RX, RZ, CZ = 3.75, 3.35, 0.05           # bán trục bãi cỏ, tâm z
PARTS = []


def add(o, w=1.0):
    PARTS.append((o, 'garden', w))
    return o


def edge(t):
    """Mép bãi cỏ gợn nhẹ."""
    k = 1 + .018 * sin(3 * t + .6) + .014 * sin(5 * t + 2) + .008 * sin(9 * t)
    return RX * k * cos(t), RZ * k * sin(t)


def ground_y(x, z):
    d = math.hypot(x / RX, (z - CZ) / RZ)
    h = .05 * math.sin(x * 1.1 + .5) * math.cos(z * .9)
    return h * max(0, 1 - d) - .02 * d * d


def mats():
    R.mats()
    M = R.M
    M.update(
        grass=R.fluffy('g_grass', '#b3dc66', '#9ccd57', 16, 0.35, 0.02), grassE=R.fluffy('g_grass_edge', '#a6d458', '#8cc24a', 16, .35, .02),
        soil=mat('g_soil', '#d99a6c', .8), soil2=mat('g_soil2', '#c47f58', .8), stone=mat('g_stone', '#fbe3d0', .6), stone2=mat('g_stone2', '#f1cdb8', .6),
        wall=mat('g_wall', '#fff0dd', .5), roof=mat('g_roof', '#ff8fb0', .4), roofD=mat('g_roof_d', '#f56f98', .4), door=mat('g_door', '#ffb35c', .4),
        trim=mat('g_trim', '#ffffff', .45), glass=mat('g_glass', '#9fdcf5', .12), red=mat('g_heart', '#ff4f86', .3), fence=mat('g_fence', '#fffaf4', .45),
        trunk=mat('g_trunk', '#c98a5a', .7), leaf1=R.fluffy('g_foliage', '#95cf4c', '#74b840', 7, .5, .05), leaf2=R.fluffy('g_foliage2', '#badf5e', '#98ca4e', 7, .5, .05),
        blossom=R.fluffy('g_blossom', '#ffc3d6', '#ff9dbb', 7, .5, .05), water=mat('g_water', '#7fd6ee', .05, coat=.5), cloud=mat('g_cloud', '#fff4f2', .9),
        fp=mat('g_fl_pink', '#ff86b0', .5), fw=mat('g_fl_white', '#fffaf0', .5), fy=mat('g_fl_yellow', '#ffd23f', .5), fv=mat('g_fl_violet', '#c59cff', .5),
        tuft=R.leaf_mat('g_leaf_tuft', '#8cc944', '#bfe562'),
    )
    return M


def house(M, detail=True):
    """Nhà gỗ mái hồng, tròn mập; gốc ở giữa chân nhà, mặt tiền -Y Blender. Cao khoảng 2."""
    P = []
    P.append(xf(rbox((1.50, 1.20, 1.0), .10, 3, M['wall']), (0, 0, .50)))
    # đầu hồi
    g = T_prism([(-.72, .95), (.72, .95), (0, 1.62)], 1.10, M['wall'])
    P.append(g)
    # mái dày bo tròn, hai tấm
    s = math.atan2(.67, .72)
    for k in (-1, 1):
        L = 1.12
        o = rbox((L, 1.50, .15), .07, 3, M['roof'])
        xf(o, (-L / 2 + .06, 0, 0))
        xf(o, (0, 0, 0), (0, -math.degrees(s), 0))
        xf(o, (0, 0, 1.72))
        if k > 0:
            xm(o, Matrix.Diagonal((-1, 1, 1, 1)))
        P.append(o)
        for j in range(3):                     # gờ ngói
            r = tube([(0, -.70, 0), (0, .70, 0)], .035, 8, M['roofD'])
            xf(r, (-.30 - .27 * j, 0, .085))
            xf(r, (0, 0, 0), (0, -math.degrees(s), 0)); xf(r, (0, 0, 1.72))
            if k > 0:
                xm(r, Matrix.Diagonal((-1, 1, 1, 1)))
            P.append(r)
    P.append(tube([(0, -.76, 1.76), (0, .76, 1.76)], .075, 10, M['roofD']))
    # ống khói
    P.append(xf(rbox((.24, .24, .50), .045, 2, M['door']), (.42, .18, 1.66)))
    P.append(xf(rbox((.32, .32, .10), .04, 2, M['trim']), (.42, .18, 1.92)))
    # cửa vòm
    f = -.605
    door = [(-.24, 0), (.24, 0)] + [(.24 * cos(a), .48 + .24 * sin(a)) for a in [pi * i / 10 for i in range(11)]]
    big = [(x * 1.28, y * 1.07 if y > .1 else y) for x, y in door]
    P.append(xf(slab(big, .07, M['trim']), (0, f - .02, .02)))
    P.append(xf(slab(door, .07, M['door']), (0, f - .045, .02)))
    P.append(ball(.032, 10, 7, M['gold'], loc=(.15, f - .10, .38)))
    P.append(xf(puff(heart2d(22, .19), .03, 3, M['red'], back=0), (0, f - .082, .56), (90, 0, 0)))
    # cửa sổ tròn hai bên
    for x in (-.50, .50):
        P.append(xf(rbox((.32, .07, .36), .05, 2, M['trim']), (x, f - .01, .58)))
        P.append(xf(rbox((.23, .05, .27), .035, 2, M['glass']), (x, f - .035, .58)))
        P.append(xf(rbox((.03, .03, .27), .008, 1, M['trim']), (x, f - .062, .58)))
        P.append(xf(rbox((.23, .03, .03), .008, 1, M['trim']), (x, f - .062, .58)))
        P.append(xf(rbox((.36, .13, .10), .035, 2, M['door']), (x, f - .07, .34)))
        for i in range(4):
            P.append(ball(.055, 9, 6, (M['fp'], M['fw'], M['fy'], M['fp'])[i], loc=(x - .12 + .08 * i, f - .085, .415 + .012 * (i % 2))))
    # biển chân thú ở đầu hồi
    P.append(xf(puff(ellipse2d(.20, .20, 22), .035, 3, M['door'], back=0), (0, f + .04, 1.24), (90, 0, 0)))
    P.append(xf(paw(M['wall'], .25, .06, 2, 10), (0, f + .012, 1.235), (90, 0, 0)))
    P.append(xf(rbox((.72, .30, .07), .03, 2, M['stone']), (0, f - .16, .02)))
    return P


def T_prism(tri, d, m):
    v = [(x, -d / 2, z) for x, z in tri] + [(x, d / 2, z) for x, z in tri]
    return obj('gable', v, [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], m, smooth=False)


def slab(outline, d, m):
    """Tấm dày theo hình 2D (x, z), mặt trước -Y."""
    from env_tools import fat2d
    o = fat2d(outline, d, .02, 1, m)
    return xf(o, rot=(90, 0, 0))


def tree(x, z, h, r, ms, seed):
    M = R.M
    q = random.Random(seed)
    y = ground_y(x, z)
    add(xf(lathe([(r * .30, -.02), (r * .20, .10), (r * .15, h * .45), (r * .17, h * .75)], 10, M['trunk']), G(x, y, z)), .8)
    c = G(x, y + h, z)
    parts = [ball(r * .74, 14, 10, ms[0], loc=c)]
    for i in range(9):
        a = 2 * pi * i / 9 * 2.2
        el = -0.35 + 1.25 * i / 9
        d = Vector((cos(a) * cos(el), sin(a) * cos(el), sin(el)))
        parts.append(ball(r * q.uniform(.40, .52), 12, 8, q.choice(ms), loc=c + d * r * .60))
    for p in parts:
        p['uvmode'] = 'round'
        add(p, .9)


def fence():
    M = R.M
    pts = []
    for i in range(41):
        t = radians(188 + (352 - 188) * i / 40)
        x, z = edge(t)
        pts.append((x * .925, CZ + z * .925))
    P = []
    for x, z in pts:
        y = ground_y(x, z)
        o = puff(chaikin([(-.062, 0), (.062, 0), (.066, .46), (0, .58), (-.066, .46)]), .028, 1, M['fence'])
        a = math.atan2(x, 1.6 - z)
        P.append(xf(o, G(x, y, z), (90, 0, 0)))
    for yy in (.17, .33):
        P.append(tube([G(x, ground_y(x, z) + yy, z - .03) for x, z in pts], .022, 6, M['fence'], round_cap=1))
    add(join('fence', P), .8)


def island():
    M = R.M
    n, rings = 72, 12
    v, f, mi = [G(0, ground_y(0, CZ), CZ)], [], []
    for k in range(1, rings + 1):
        for i in range(n):
            t = 2 * pi * i / n
            ex, ez = edge(t)
            s = k / rings
            v.append(G(ex * s, ground_y(ex * s, CZ + ez * s), CZ + ez * s))
    # mép cuộn xuống rồi tới đất
    prof = [(1.018, -.05), (1.024, -.13), (1.008, -.21), (.985, -.24), (.965, -.30), (.955, -.48), (.90, -.72), (.78, -1.0), (.60, -1.28), (.36, -1.52), (.12, -1.66)]
    for s, y in prof:
        for i in range(n):
            t = 2 * pi * i / n
            ex, ez = edge(t)
            wob = 1 + (.03 * sin(7 * t + y * 9) if y < -.28 else 0)
            dy = .035 * sin(13 * t) if -.26 < y < -.10 else 0
            v.append(G(ex * s * wob, y + dy - .02, CZ + ez * s * wob))
    tot = rings + len(prof)
    for i in range(n):
        f.append((0, 1 + (i + 1) % n, 1 + i)); mi.append(0)
    for k in range(tot - 1):
        for i in range(n):
            j = (i + 1) % n
            f.append((1 + k * n + i, 1 + k * n + j, 1 + (k + 1) * n + j, 1 + (k + 1) * n + i))
            q = k - rings + 1
            mi.append(0 if q < 0 else 1 if q < 4 else 2 if q < 7 else 3)
    f.append(tuple(1 + (tot - 1) * n + i for i in range(n))); mi.append(3)
    o = obj('island', v, f, M['grass'])
    for m in ('grassE', 'soil', 'soil2'):
        o.data.materials.append(M[m])
    for p, a in zip(o.data.polygons, mi):
        p.material_index = a
    fix_normals(o)
    # tách mặt cỏ và phần mép để chia texel hợp lý
    e = dup(o)
    for q, keep in ((o, lambda a: a == 0), (e, lambda a: a > 0)):
        bm = bmesh.new(); bm.from_mesh(q.data)
        bmesh.ops.delete(bm, geom=[x for x in bm.faces if not keep(x.material_index)], context='FACES')
        bm.to_mesh(q.data); bm.free()
    add(o, 1.0); add(e, .7)


def details():
    M = R.M
    # đường đá uốn từ cửa nhà ra trước
    path = bez((0.05, 0, -1.95), (.55, 0, -.9), (-.75, 0, .9), (.15, 0, 3.0), 10)
    for i, p in enumerate(path):
        for s in ((-1, 1) if i % 2 else (0,)):
            x, z = p.x + s * .19 + rnd.uniform(-.03, .03), p.z + rnd.uniform(-.03, .03)
            r = rnd.uniform(.17, .20) if s else .24
            o = lathe([(0, 0), (r * .8, 0), (r, -.02), (r, -.05)][::-1], 14, rnd.choice((M['stone'], M['stone2'])))
            add(xf(o, G(x, ground_y(x, z) + .035, z), (0, 0, rnd.uniform(0, 90)), (1, .82, 1)), .9)
    # ao nhỏ bên trái phía trước
    px, pz = -2.12, 1.55
    y = ground_y(px, pz)
    w = lathe([(.74, .0), (0, .006)], 32, M['water'])
    add(xf(w, G(px, y + .03, pz), scale=(1, .72, 1)), 1.0)
    for i in range(17):
        a = 2 * pi * i / 17
        o = ball(rnd.uniform(.095, .13), 10, 7, rnd.choice((M['stone'], M['stone2'], M['stone'])), (1.15, 1, .62), loc=(0, 0, 0))
        o['uvmode'] = 'round'
        add(xf(o, G(px + .80 * cos(a), y + .03, pz + .585 * sin(a)), (0, 0, rnd.uniform(0, 180))), .8)
    for x, z, r in ((-2.36, 1.42, .15), (-1.90, 1.72, .12), (-2.10, 1.30, .09)):
        add(xf(puff([(r * cos(a), r * sin(a)) for a in [radians(20 + 320 * i / 14) for i in range(15)]] + [(0, 0)], .012, 1, M['leaf1'], back=0), G(x, y + .04, z)), .9)
    o = xf(puff(chaikin([(.07 * cos(a) * (1 if k % 2 else .55), .07 * sin(a) * (1 if k % 2 else .55)) for k, a in enumerate([2 * pi * i / 12 for i in range(12)])]), .035, 2, M['fp'], back=0), G(-1.90, y + .05, 1.72))
    add(o, 1.0)
    # nhà
    h = [xf(o, G(0, ground_y(0, -2.35), -2.42), scale=1.2) for o in house(M)]
    for o in h:
        add(o, 1.05)
    # cây
    tree(-2.35, -1.75, 1.25, .72, [M['leaf1'], M['leaf2']], 1)
    tree(2.45, -1.65, 1.35, .74, [M['blossom']], 2)
    tree(-3.05, -.55, .85, .46, [M['leaf2'], M['leaf1']], 3)
    tree(1.72, -2.62, 1.05, .50, [M['leaf1'], M['leaf2']], 5)
    # bụi tròn
    for x, z, r, m in ((-1.30, -2.35, .27, 'leaf2'), (-1.58, -2.10, .20, 'leaf1'), (1.26, -2.12, .24, 'leaf2'), (3.22, .55, .26, 'leaf1'), (3.05, .90, .19, 'leaf2'), (-3.22, .60, .22, 'leaf1')):
        o = ball(r, 14, 9, M[m], (1.1, 1, .82), G(x, ground_y(x, z) + r * .45, z))
        o['uvmode'] = 'round'
        add(o, .9)
        for k in range(4):
            a = 2.4 * k + r * 9
            q = Vector((cos(a) * .62, -abs(sin(a)) * .60 - .25, .45 + .12 * (k % 2))) * r * 1.02
            add(ball(.038, 7, 5, M['fp'] if m == 'leaf2' else M['fw'], loc=G(x, ground_y(x, z) + r * .45, z) + q), .8)


def slots():
    s = [(0, .15), (-1.32, .15), (1.32, .15), (-.68, 1.32), (.68, 1.32), (-.66, -1.0), (.66, -1.0), (1.95, 1.32), (-1.98, -1.0), (1.98, -1.0), (-2.62, .15), (2.62, .15)]
    return s


def flowers():
    """Hoa và cụm cỏ rải ở chỗ trống, tránh chỗ thú ngồi, đường và ao."""
    M = R.M
    busy = [(x, z, .46) for x, z in slots()] + [(-2.12, 1.55, .98), (0, -2.35, 1.05)]
    path = bez((0.05, 0, -1.95), (.55, 0, -.9), (-.75, 0, .9), (.15, 0, 3.0), 14)
    busy += [(p.x, p.z, .36) for p in path]
    placed, tries = [], 0
    fl, tf = [], []
    while len(placed) < 86 and tries < 6000:
        tries += 1
        a, r = rnd.uniform(0, 2 * pi), math.sqrt(rnd.random()) * .93
        ex, ez = edge(a)
        x, z = ex * r, CZ + ez * r
        if any(math.hypot(x - bx, z - bz) < br for bx, bz, br in busy) or any(math.hypot(x - q[0], z - q[1]) < .19 for q in placed) or z < -2.6:
            continue
        placed.append((x, z))
        c = G(x, ground_y(x, z), z)
        if len(placed) % 5 < 3:
            m = M[('fp', 'fw', 'fv', 'fw', 'fp')[len(placed) % 5 if rnd.random() < .7 else 2]]
            h, r_ = rnd.uniform(.09, .15), rnd.uniform(.062, .082)
            o = puff(chaikin([(r_ * cos(2 * pi * k / 10) * (1 if k % 2 == 0 else .52), r_ * sin(2 * pi * k / 10) * (1 if k % 2 == 0 else .52)) for k in range(10)]), .018, 1, m, back=0)
            nrm = Vector((rnd.uniform(-.25, .25), -.75, .75))
            xm(o, frame(c + Vector((0, 0, h)), nrm)); fl.append(o)
            fl.append(xm(dome(r_ * .36, 7, 1, M['fy'], (1, 1, .8)), frame(c + Vector((0, 0, h)) + nrm.normalized() * .013, nrm)))
        for k in range(rnd.randint(3, 5)):
            a = rnd.uniform(0, 2 * pi)
            tf.append(R.leaf_at(c + Vector((cos(a) * .02, sin(a) * .02, 0)), (cos(a) * .6, sin(a) * .6 - .2, 1), (0, -1, .4), rnd.uniform(.11, .19), .045, M['tuft'], bend=.3, cup=.1, nl=2))
    add(join('flowers', fl), .85)
    add(join('tufts', tf), .75)


def clouds():
    M = R.M
    for x, y, z, s in ((-3.6, -1.15, 1.4, .95), (3.7, -1.05, .9, 1.1), (.3, -1.75, 2.4, .8), (-3.9, .9, -3.6, .8), (4.0, 1.5, -3.4, .9)):
        P = [ball(r * s, 14, 9, M['cloud'], (1.15, 1, .82), G(x + dx * s, y + dy * s, z)) for dx, dy, r in ((0, .08, .42), (-.45, -.02, .30), (.46, 0, .32), (.80, -.08, .20), (-.78, -.08, .19))]
        for o in P:
            o['uvmode'] = 'round'
            add(o, .55)


def lights():
    world('#eaeeff', .58)
    sun(G(-.80, -1.0, -.42), 3.8, 4, '#ffe2b0')
    a = area(G(-4, 5, 8), G(0, 0, 0), 5, 170, '#ffe9ec', 'fill')


def build():
    mats()
    island(); fence(); details(); flowers(); clouds(); lights()


def slot_empties(root=None):
    out = []
    for i, (x, z) in enumerate(slots()):
        e = empty(f'slot_{i + 1:02d}', G(x, ground_y(x, z) + .01, z))
        e.rotation_euler = (0, 0, math.atan2(-x, 9 - z))       # +Z game (mặt thú) quay về camera
        out.append(e)
    return out


CAMS = {'portrait': (G(0, 4.5, 9), G(0, .6, 0), 48, (540, 960)), 'landscape': (G(0, 4.5, 9), G(0, .6, 0), 33.5, (960, 540))}


def shoot(prefix):
    for n, (p, t, f, res) in CAMS.items():
        c = camera(p, t, f)
        cycles(48, res)
        render(os.path.join(RENDERS, f'{prefix}_{n}.png'))
        bpy.data.objects.remove(c)


def standins():
    m = mat('standin', '#fff0e2', .9)
    for x, z in slots():
        y = ground_y(x, z)
        ball(.30, 16, 10, m, (1, .9, 1.05), G(x, y + .30, z)); ball(.36, 16, 10, m, (1, .92, .9), G(x, y + .82, z))


def bake():
    import env_bake as E
    test = 'test' in sys.argv
    base = G(0, 4.5, 9)
    cams = [base, G(1.6, 4.5, 8.9), G(-1.6, 4.5, 8.9), G(0, 5.6, 11), G(0, 3.4, 8.5), G(0, 6.5, 13)]

    def density(o, vis):
        s = a = 0
        for p, v in zip(o.data.polygons, vis):
            if v:
                d = base - p.center
                s += p.area * 9.8 / d.length * max(.45, max(0, p.normal.dot(d.normalized())) ** .5); a += p.area
        return s / a if a else 1
    cam = camera(base, G(0, .6, 0), 40)
    cycles(16, (540, 960))
    bvh = E.scene_bvh([o for o, _, _ in PARTS])
    big, names = E.atlas(PARTS, 'baked_garden', bvh, cams, density, 0, .0035)
    size = 512 if test else 1024
    a = E.clean(E.bake(big, size, 96 if test else 512, 8), 'garden')
    jpg = E.to_jpeg(E.tone(a), os.path.join(ROOT, 'art', 'bake', 'baked_garden.jpg'), 85)
    objs = E.finish(big, names, 'baked_garden', jpg)
    export(os.path.join(ASSETS, 'garden.glb'), objs + slot_empties(), uv=True, normals=False)
    E.compact_glb(os.path.join(ASSETS, 'garden.glb'))


if __name__ == '__main__':
    reset()
    build()
    check_strays(PARTS)
    print('tam giác thô', sum(tris(o) for o, _, _ in PARTS))
    if 'look' in sys.argv:
        if 'pets' in sys.argv:
            standins()
        shoot('garden_look')
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'art', 'env_garden.blend'))
    if 'bake' in sys.argv:
        bake()
        import env_bake
        env_bake.preview_glb(os.path.join(ASSETS, 'garden.glb'), 'garden', CAMS)
