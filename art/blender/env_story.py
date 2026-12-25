"""Năm ảnh nơi chốn cho bưu thiếp (docs/LEVELS.md, mục Ảnh bưu thiếp): chụp Cycles 1280x960 -> art/renders/story_ch1.png .. ch5.png (640x480).
sh art/blender/run.sh env_story.py [1 2 3 4 5] [fast]      rồi: python art/blender/story_webp.py -> src/assets/story/ch*.webp
Khoảng giữa dưới (45% bề ngang, 55% chiều cao) để trống cho ảnh bé; vật chính luôn nằm ngoài khoảng đó. Toạ độ viết theo hệ game.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from env_lib import *
import env_tools as T
import env_room as R
import env_garden as D
import env_clinic as C
from env_props import chaikin

FAST = 'fast' in sys.argv
EYE, LOOK, FOV = (0, 1.0, 5.2), (0, 1.12, 0), 36
q = random.Random(5)
gy = lambda x, z: 0.0
M = {}


def begin(seed):
    global M, q
    reset()
    q = random.Random(seed)
    R.rnd = random.Random(seed + 50)
    M = D.mats()
    R.PARTS.clear(); D.PARTS.clear()


def height(f):
    global gy
    gy = f
    D.ground_y = f


def on(x, z, dy=0.0):
    return G(x, gy(x, z) + dy, z)


def fl(n, a, b, scale=16, s=.35, d=.02):
    return R.fluffy(n, a, b, scale, s, d)


# ------------------------------------------------------------------ bầu trời, đèn, chụp
def sky(stops, light, strength):
    """stops: [(sin góc cao, màu)] cho tia nhìn và phản chiếu; light: màu trời dùng để chiếu sáng."""
    w = world('#ffffff', 1.0)
    nt = w.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    ra = nt.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.interpolation = 'EASE'
    e = ra.color_ramp.elements
    e[0].position, e[1].position = max(0, stops[0][0]), stops[-1][0]
    e[0].color, e[1].color = (*rgb(stops[0][1]), 1), (*rgb(stops[-1][1]), 1)
    for p, c in stops[1:-1]:
        e.new(p).color = (*rgb(c), 1)
    lp = nt.nodes.new('ShaderNodeLightPath')
    b2 = nt.nodes.new('ShaderNodeBackground'); b2.inputs[0].default_value = (*rgb(light), 1); b2.inputs[1].default_value = strength
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], ra.inputs[0]); nt.links.new(ra.outputs[0], bg.inputs[0])
    nt.links.new(lp.outputs['Is Diffuse Ray'], mx.inputs[0]); nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], nt.nodes['World Output'].inputs[0])


def glow_mat(name, color, k):
    m, nt, b = R.nodes(name)
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*rgb(color), 1); e.inputs[1].default_value = k
    nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m


def blur(a, s):
    """Gauss tách trục bằng FFT, đủ nhanh cho ảnh nhỏ."""
    h, w = a.shape[:2]
    p = int(s * 3)
    b = np.pad(a, ((p, p), (p, p), (0, 0)), mode='edge')
    H, W = b.shape[:2]
    fy, fx = np.fft.fftfreq(H)[:, None], np.fft.rfftfreq(W)[None]
    k = np.exp(-2 * (np.pi * s) ** 2 * (fy ** 2 + fx ** 2))[..., None]
    return np.fft.irfft2(np.fft.rfft2(b, axes=(0, 1)) * k, s=(H, W), axes=(0, 1))[p:p + h, p:p + w]


def shoot(n, focus=5.0, fstop=1.1, bloom=0.0, thr=1.0, rays=None, gain=1.0, halo=None):
    import env_bake as E
    cam = camera(G(*EYE), G(*LOOK), FOV)
    d = cam.data.dof
    d.use_dof = True; d.focus_distance = focus; d.aperture_fstop = fstop
    cycles(48 if FAST else 220, (640, 480) if FAST else (1280, 960))
    sc = bpy.context.scene
    sc.render.image_settings.file_format = 'OPEN_EXR'
    p = os.path.join(RENDERS, f'_story{n}.exr')
    render(p)
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'
    w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[..., :3]
    if w > 640:
        a = (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
    if bloom:
        hi = np.minimum(np.maximum(a - thr, 0), 6)
        a = a + bloom * (blur(hi, 5) * .6 + blur(hi, 16) * .8 + blur(hi, 40) * .9)
    if halo:                                    # quầng sáng nhuộm màu (thay vì cộng, để nổi trên nền trời sáng)
        k_ = np.clip(a.max(-1, keepdims=True) - thr, 0, 1)
        g_ = np.clip(blur(k_, 5) * .5 + blur(k_, 14) * 1.5 + blur(k_, 36) * 3.2, 0, .82)
        a = a * (1 - g_) + np.array(rgb(halo)) * 1.05 * g_ + k_ * np.array(rgb('#ffe39a')) * .55
    if rays:
        a = a + rays(480, 640)[::-1]
    a = a * gain
    m_ = np.maximum(a.max(-1, keepdims=True), 1e-6)            # chỗ quá sáng: giữ sắc rồi mới nhạt dần về trắng
    t = np.clip((m_ - 1) / 7, 0, 1) ** .8
    a = np.where(m_ > 1, a / m_ * (1 - t) + t * 1.02, a)
    y = E.tone(a)
    o = np.ones((480, 640, 4), np.float32); o[..., :3] = y
    out = bpy.data.images.new('out', 640, 480); out.pixels.foreach_set(o.ravel())
    out.filepath_raw = os.path.join(RENDERS, f'story_ch{n}.png'); out.file_format = 'PNG'; out.save()
    os.remove(p)
    print('[story]', n, 'trung bình', y.mean((0, 1)).round(2))


# ------------------------------------------------------------------ cảnh quan dùng chung
def ground(m, x0=-14, x1=14, z0=-22, z1=4.5, st=.14, name='ground'):
    """Lưới đất: dày ở gần, thưa dần về xa."""
    zs, z = [], z1
    while z > z0:
        zs.append(z); z -= st * (1 if z > -2 else 1 + (-2 - z) * .28)
    xs = [x1 * (abs(t) ** 1.7) * (1 if t > 0 else x0 / x1) for t in [i / 60 for i in range(-60, 61)]]
    v = [G(x, gy(x, z), z) for z in zs for x in xs]
    n = len(xs)
    return obj(name, v, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(zs) - 1) for i in range(n - 1)], m)


def ribbon(m, cx, hw, z0, z1, lift=.012, n=60, k=10, wob=.05):
    """Lối đi áp theo mặt đất."""
    v = []
    for j in range(n + 1):
        z = z1 + (z0 - z1) * j / n
        for i in range(k + 1):
            u = 2 * i / k - 1
            x = cx(z) + u * (hw(z) + wob * noise.noise(Vector((u * 2, z * 1.7, 4))))
            v.append(G(x, gy(x, z) + lift * (1 - abs(u) ** 6 * 2.2), z))
    return obj('path', v, [(j * (k + 1) + i, j * (k + 1) + i + 1, (j + 1) * (k + 1) + i + 1, (j + 1) * (k + 1) + i) for j in range(n) for i in range(k)], m)


def blob(rx, rz, seed, n=36):
    return [((rx * cos(t)) * (1 + .16 * sin(2 * t + seed) + .09 * sin(3 * t + seed * 2)), (rz * sin(t)) * (1 + .16 * sin(2 * t + seed) + .09 * sin(3 * t + seed * 2))) for t in [2 * pi * i / n for i in range(n)]]


def flat(outline, x, z, m, y):
    c = on(x, z, y)
    return obj('flat', [c] + [c + Vector((a, b, 0)) for a, b in outline], [(0, i + 1, (i + 1) % len(outline) + 1) for i in range(len(outline))], m, smooth=False)


def disc(outline, x, z, m, y=.02, h=.002):
    return xf(puff(outline, h, 3, m, back=0), on(x, z, y))


def meadow(n, spots, cols, tuft, s=1.0, flower=.5):
    """Hoa và cụm cỏ (cách làm của khu vườn). spots(): trả (x, z) hoặc None."""
    done = tries = 0
    while done < n and tries < n * 40:
        tries += 1
        p = spots()
        if not p:
            continue
        x, z = p
        done += 1
        c = on(x, z)
        if cols and q.random() < flower:
            flower_at(c, q.choice(cols), q.uniform(.10, .20) * s, q.uniform(.055, .08) * s)
        for k in range(q.randint(3, 6)):
            a = q.uniform(0, 2 * pi)
            R.leaf_at(c + Vector((cos(a) * .03, sin(a) * .03, 0)), (cos(a) * .6, sin(a) * .6 - .1, 1), (0, -1, .4), q.uniform(.12, .24) * s, .05 * s, tuft, bend=.3, cup=.1, nl=3)


def flower_at(c, m, h, r):
    o = puff(chaikin([(r * cos(2 * pi * k / 10) * (1 if k % 2 == 0 else .52), r * sin(2 * pi * k / 10) * (1 if k % 2 == 0 else .52)) for k in range(10)]), .018, 1, m, back=0)
    nrm = Vector((q.uniform(-.3, .3), -1, q.uniform(.4, .8)))
    xm(o, frame(c + Vector((0, 0, h)), nrm))
    xm(dome(r * .36, 8, 2, M['fy'], (1, 1, .8)), frame(c + Vector((0, 0, h)) + nrm.normalized() * .014, nrm))


def bush(x, z, r, ms, n=9, y=.35):
    for i in range(n):
        a = 2.4 * i
        k = r * .62 * (i > 0)
        ball(r * q.uniform(.45, .62), 16, 10, q.choice(ms), (1, 1, .92), on(x + cos(a) * k, z + sin(a) * k * .7, r * y + r * .42 * (i % 3 == 1)))


def clouds(ps, m):
    for x, y, z, s in ps:
        for dx, dy, r in ((0, .10, .46), (-.48, -.02, .32), (.50, 0, .34), (.88, -.08, .21), (-.84, -.08, .20)):
            ball(r * s, 20, 12, m, (1.15, 1, .85), G(x + dx * s, y + dy * s, z))


def grassy(ps, ms):
    """Đồi xa bo tròn."""
    for i, (x, z, w, h) in enumerate(ps):
        ball(1, 40, 20, ms[i % len(ms)], (w, w * .6, h), G(x, -.3, z))


def rock(r, m, at, sc=(1.2, 1, .75), seed=0):
    o = ico(r, 3, m)
    for v in o.data.vertices:
        v.co *= 1 + .16 * noise.noise(v.co * (1.6 / r) + Vector((seed, 0, 0)))
    return xf(o, at, (0, 0, seed * 47 % 360), sc)


def pal(prefix, **kw):
    return {k: mat(f'{prefix}_{k}', *(v if isinstance(v, tuple) else (v, .5))) for k, v in kw.items()}


# ------------------------------------------------------------------ 1. Sunny Farm: sáng sớm sau mưa
def farm():
    begin(11)
    height(lambda x, z: .05 * sin(x * 1.1 + 1) * cos(z * .8) * min(1, max(0, abs(x) - 1.2)) + .02 * max(0, -z - 3))
    P = pal('f', white=('#fffaf0', .4), red=('#dd6450', .5), redD=('#c44f40', .5), roof=('#8a5a4a', .6), hive=('#f7bd5c', .5), hiveD=('#7a4a2c', .7), wood=('#e0a46a', .5),
            st1=('#e9dccb', .7), st2=('#d9c6b4', .7), st3=('#f3e8d6', .7))
    grass = fl('f_grass', '#b9da70', '#9ecb62')
    ground(grass)
    cx = lambda z: .16 * max(0, -z - 1.5) if z > -9 else 1.2
    ribbon(fl('f_dirt', '#e6bd8b', '#d6a674', 9, .3, .02), cx, lambda z: 1.36 - .07 * max(0, -z) if z > -8 else .80, -9, 4.4, .015)
    wet = fl('f_wet', '#d6aa7a', '#c79a6c', 9, .2, .01)
    pud = mat('f_puddle', '#bfe4f6', .05, .55, emit=.10)
    for x, z, rx, rz, s in ((-1.02, 1.50, .46, .36, 1), (1.08, 1.32, .40, .30, 2.4), (-.98, .10, .36, .26, .4), (.95, -.35, .34, .24, 3.1), (-.75, -1.9, .4, .28, 1.7)):
        flat(blob(rx * 1.09, rz * 1.13, s), x, z, wet, .018)
        flat(blob(rx, rz, s), x, z, pud, .024)
    # cổng trắng mở, vòm có trái tim
    zg = -1.55
    for s in (-1, 1):
        x = s * 1.52
        xf(rbox((.20, .20, 2.35), .05, 3, P['white']), G(x, 1.17, zg))
        xf(rbox((.30, .30, .09), .035, 2, P['white']), G(x, .10, zg))
    beam = bez(G(-1.95, 2.28, zg), G(-.8, 2.72, zg), G(.8, 2.72, zg), G(1.95, 2.28, zg), 22)
    tube(beam, (.085, .10), 12, P['white'], ref=(0, 0, 1))
    tube([p - Vector((0, 0, .30)) for p in bez(G(-1.5, 2.30, zg), G(-.7, 2.66, zg), G(.7, 2.66, zg), G(1.5, 2.30, zg), 18)], .045, 10, P['white'])
    xm(puff(heart2d(32, .58), .10, 5, P['red']), Matrix.Translation(G(0, 2.50, zg + .07)) @ C.STAND)
    for s in (-1, 1):                                          # hoa leo hai đầu vòm
        for i in range(16):
            t = i / 15
            p = beam[0 if s < 0 else -1].lerp(beam[6 if s < 0 else -7], t) + Vector((q.uniform(-.06, .06), -.10, q.uniform(-.08, .10)))
            R.leaf_at(p, (q.uniform(-1, 1), -.4, q.uniform(-1, .5)), (0, -1, .3), .17, .12, M['leaf'])
            if i % 2:
                flower_at(p + Vector((0, -.05, 0)), M['fp'] if i % 4 == 1 else M['fw'], .0, .085)

    def leaf(hinge, ang, W):
        o = []
        n = 5
        for i in range(n):
            o.append(xf(puff(chaikin([(-.075, 0), (.075, 0), (.08, .92 + .10 * sin(pi * i / (n - 1))), (0, 1.06 + .10 * sin(pi * i / (n - 1))), (-.08, .92 + .10 * sin(pi * i / (n - 1)))]), .03, 2, P['white']), (.12 + (W - .2) * i / (n - 1), 0, .10), (90, 0, 0)))
        for y in (.32, .82):
            o.append(xf(rbox((W, .05, .11), .02, 2, P['white']), (W / 2, .045, y)))
        o.append(xf(rbox((math.hypot(W, .5), .045, .09), .02, 2, P['white']), (W / 2, .05, .57), (0, -math.degrees(math.atan2(.5, W)), 0)))
        g = join('gate', o)
        xm(g, Matrix.Translation(hinge) @ Matrix.Rotation(radians(ang), 4, 'Z'))
    leaf(G(-1.44, 0, zg + .08), 180 + 62, 1.22)
    leaf(G(1.44, 0, zg + .08), -62, 1.22)
    for s in (-1, 1):                                          # rào hai bên
        for i in range(6):
            xf(rbox((.13, .13, .98), .04, 2, P['white']), on(s * (2.35 + .95 * i), zg - .1, .47))
        for y in (.36, .72):
            xf(rbox((5.6, .06, .12), .025, 2, P['white']), G(s * 4.45, y, zg - .04))
    # chuồng trại đỏ
    bx, bz, k = 2.05, -8.0, 1.25
    out = [(-1.5, 0), (1.5, 0), (1.5, 1.75), (.95, 2.55), (0, 2.98), (-.95, 2.55), (-1.5, 1.75)]
    B = [xf(T.fat2d(out, 2.6, .04, 2, P['red']), rot=(90, 0, 0))]
    top = [(-1.72, 1.52), (-1.5, 1.80), (-.98, 2.62), (0, 3.08), (.98, 2.62), (1.5, 1.80), (1.72, 1.52)]
    for a, b in zip(top, top[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        B.append(xf(rbox((L + .08, 3.0, .13), .05, 2, P['roof']), ((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), (0, -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])), 0)))
        B.append(xf(rbox((L + .06, .10, .15), .04, 2, P['white']), ((a[0] + b[0]) / 2, -1.52, (a[1] + b[1]) / 2 - .02), (0, -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])), 0)))
    f = -1.36
    for x in (-.40, .40):
        B.append(xf(rbox((.74, .08, 1.25), .03, 2, P['redD']), (x, f, .66)))
        for yy in (.09, 1.24):
            B.append(xf(rbox((.76, .08, .10), .02, 1, P['white']), (x, f - .03, yy)))
        for xx in (-.33, .33):
            B.append(xf(rbox((.10, .08, 1.22), .02, 1, P['white']), (x + xx, f - .03, .66)))
        for t in (-1, 1):
            B.append(xf(rbox((1.28, .07, .09), .02, 1, P['white']), (x, f - .035, .66), (0, t * 60, 0)))
    B.append(xf(lathe([(0, 0), (.32, 0), (.34, .04), (.30, .08), (0, .08)], 28, P['white']), (0, f, 2.02), (90, 0, 0)))
    B.append(xf(puff(heart2d(24, .36), .05, 3, P['redD'], back=0), (0, f - .08, 2.0), (90, 0, 0)))
    barn = join('barn', B)
    xf(barn, on(bx, bz), (0, 0, -10), k)
    # rơm: đống tròn và cuộn
    hay, hayD = fl('f_hay', '#ffdc7a', '#f0bd4e', 22, .8, .05), mat('f_hay_d', '#e0a53e', .8)
    for x, z, r in ((4.6, -6.0, .85), (5.3, -6.3, .65), (4.1, -5.6, .5), (-1.15, -7.2, .6), (-1.75, -7.5, .75)):
        ball(r, 20, 12, hay, (1.15, 1, .95), on(x, z, r * .4))
    for x, z, a in ((-2.55, -5.2, 24), (3.55, -4.6, -20)):
        c = [lathe([(0, -.42), (.40, -.42), (.46, -.36), (.46, .36), (.40, .42), (0, .42)], 30, hay)]
        c.append(xf(tube([((.05 + .013 * i) * cos(i * .55), (.05 + .013 * i) * sin(i * .55), 0) for i in range(26)], .013, 5, hayD, cap=False), (0, 0, .425)))
        xf(xf(join('bale', c), rot=(90, 0, 0)), on(x, z, .45), (0, 0, a))
    # tường đá phủ hoa bên trái
    wa, wb = Vector((-1.62, .82)), Vector((-2.30, -.62))
    wd = (wb - wa).normalized(); wl = (wb - wa).length
    yaw = math.degrees(math.atan2(-wd.y, wd.x))
    for r_ in range(3):
        for i in range(6):
            c_ = wa + wd * ((i + .5 * (r_ % 2)) * wl / 5.5)
            o = rbox((.31 * q.uniform(.9, 1.05), .30, .205), .08, 3, P[q.choice(('st1', 'st2', 'st3'))])
            xf(o, on(c_.x + q.uniform(-.015, .015), c_.y, .10 + .19 * r_), (q.uniform(-3, 3), q.uniform(-4, 4), yaw + q.uniform(-5, 5)))
    for i in range(38):
        c_ = wa + wd * (q.random() * wl)
        dn = q.random() ** 2
        p = on(c_.x + .12 + .06 * dn, c_.y + .10 + .08 * dn, .64 - .34 * dn)
        for _ in range(3):
            R.leaf_at(p, (q.uniform(-1, 1), -.5, q.uniform(-.7, .7)), (.3, -1, .4), .15, .10, M['leaf'])
        flower_at(p + Vector((.02, -.06, .02)), M[q.choice(('fp', 'fw', 'fy', 'fv'))], .02, q.uniform(.060, .085))
    # ba tổ ong tròn bên phải
    for x, z, s in ((1.52, .66, .80), (2.24, .10, 1.02), (1.80, -.34, .98)):
        prof = [(0, .16)]
        n = 6
        for i in range(n):
            r = .36 * (1 - (i / n) ** 2.1 * .82)
            prof += [(r - .035, .16 + .115 * i), (r, .16 + .115 * i + .03), (r, .16 + .115 * i + .085), (r - .035, .16 + .115 * (i + 1))]
        prof += [(.06, .16 + .115 * n + .02), (0, .16 + .115 * n + .04)]
        h = [lathe(prof, 32, P['hive']), xf(rbox((.86, .74, .06), .025, 2, P['wood']), (0, 0, .13))]
        for a in (-.32, .32):
            for b in (-.26, .26):
                h.append(xf(rbox((.07, .07, .14), .02, 1, P['wood']), (a, b, .06)))
        h.append(xf(lathe([(0, 0), (.080, 0), (.085, .02), (.065, .03), (.060, .01), (0, .01)], 20, P['hiveD']), (0, -.352, .305), (90, 0, 0)))
        h.append(xf(rbox((.22, .10, .03), .012, 2, P['wood']), (0, -.38, .20)))
        xf(join('hive', h), on(x, z), (0, 0, q.uniform(-14, 6)), s)
    def spot():
        z = q.uniform(-4.5, 2.6)
        x = q.uniform(-4.2, 4.2)
        return (x, z) if abs(x - cx(z)) > 1.5 - .05 * min(0, z) else None
    meadow(330, spot, [M['fw'], M['fy'], M['fp']], M['tuft'], 1.0, .28)
    D.tree(-4.3, -5.5, 1.9, 1.2, [M['leaf1'], M['leaf2']], 1); D.tree(-6.6, -7.5, 2.2, 1.5, [M['leaf2'], M['leaf1']], 2); D.tree(7.2, -8, 2.0, 1.4, [M['leaf1'], M['leaf2']], 3); D.tree(-2.9, -9.5, 1.8, 1.1, [M['leaf2']], 4)
    grassy(((-7, -17, 9, 2.8), (6, -19, 11, 3.2), (0, -21, 9, 2.4)), [fl('f_hill', '#cfe38a', '#bcd878', 3), fl('f_hill2', '#bfdc80', '#acd070', 3)])
    clouds(((-4.6, 4.9, -15, 1.4), (5.8, 5.8, -17, 1.3)), mat('f_cloud', '#fffaf0', .9, emit=.22))
    for i, col in enumerate(('#ff9a9a', '#ffc58a', '#fff0a0', '#b4e8a8', '#a4d8f4', '#cdb6ee')):      # cầu vồng nhạt sau mưa
        m, nt, b = R.nodes(f'f_bow{i}')
        e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*rgb(col), 1)
        mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .42
        nt.links.new(nt.nodes.new('ShaderNodeBsdfTransparent').outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
        r0, r1 = 9.0 - .30 * i, 9.0 - .30 * (i + 1)
        v = [G(-1.0 + rr * cos(a), -1.6 + rr * sin(a), -26) for a in [pi * k / 60 for k in range(61)] for rr in (r0, r1)]
        o = obj('bow', v, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(60)], m)
        o.visible_shadow = o.visible_diffuse = False
    sky([(0, '#fff2c8'), (.07, '#fdf0d0'), (.20, '#b9e4f2'), (.5, '#84cbee')], '#ffeed8', .80)
    sun(G(-.85, -.42, -.42), 4.0, 3, '#ffd394')
    area(G(-3, 4, 7), G(0, .5, 0), 4, 90, '#fff0e0', 'fill')
    shoot(1, 5.3, .55)


# ------------------------------------------------------------------ 2. Bramble Wood: giữa chiều, nắng xiên
def trunk(x, z, r, h, m, seed, lean=(0, 0)):
    n, k = 40, 30
    v = []
    for j in range(k + 1):
        t = (j / k) ** 1.7
        for i in range(n):
            a = 2 * pi * i / n
            rr = r * (1 + .9 * (1 - t) ** 9 * (1 + .5 * sin(5 * a + seed))) * (1 - .22 * t) * (1 + .07 * noise.noise(Vector((cos(a) * 2, sin(a) * 2, t * h * .8 + seed))) + .035 * sin(9 * a + seed))
            v.append(on(x + rr * cos(a) + lean[0] * t, z + rr * sin(a) + lean[1] * t, t * h - .05))
    return fix_normals(obj('trunk', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k) for i in range(n)], m))


def mushroom(x, z, s, m, dy=0):
    c = on(x, z, dy)
    xf(lathe([(.045, 0), (.035, .05), (.032, .12)], 14, M['fw']), c, scale=s)
    xf(lathe([(.030, .105), (.10, .10), (.118, .115), (.110, .150), (.075, .190), (0, .208)], 22, m), c, scale=s)
    for i in range(5):
        a = 2 * pi * i / 5 + .4
        xf(ball(.016, 8, 6, M['fw'], (1, 1, .6)), c + Vector((cos(a) * .078, sin(a) * .078, .170)) * s, scale=1)


def wood():
    begin(23)
    height(lambda x, z: .10 * sin(x * .9 + .5) * cos(z * .7 + 1) * min(1, max(0, (abs(x) - .9) * .8)) + .035 * max(0, -z - 2.5) + .10 * max(0, abs(x) - 2.6))
    P = pal('w', bark=('#a87a52', .8), barkL=('#d9b283', .7), inner=('#7a5135', .8), fence=('#b98f68', .75), berry=('#7d3f9c', .25), berryR=('#e34a72', .25), cap=('#ff8f9f', .35), cap2=('#ffc46b', .35))
    bark = fl('w_bark', '#b0825a', '#8f6443', 9, .7, .05)
    moss = fl('w_moss', '#a2d06c', '#7fb558', 14, .5, .03)
    mossL = fl('w_moss_l', '#b9de7c', '#97c964', 14, .5, .03)
    ground(moss)
    disc(blob(1.55, 1.9, .8, 48), 0, 1.0, mossL, .004)
    ms = [fl('w_fol1', '#8cc455', '#6aa846', 7, .5, .05), fl('w_fol2', '#b7dc70', '#93c758', 7, .5, .05), fl('w_fol3', '#6fa858', '#558f4c', 7, .5, .05)]
    far = [mat('w_far1', '#b9d98a', .9), mat('w_far2', '#d2e8a0', .9), mat('w_far3', '#a3cc80', .9)]
    # cây cổ thụ phía sau, cành gãy nghiêng xuống
    ax, az = .95, -4.4
    trunk(ax, az, .78, 6, bark, 2.0, (.2, 0))
    stub = bez(on(ax + .45, az + .3, 2.35), on(ax + .75, az + .4, 2.62), on(ax + .95, az + .5, 2.76), on(ax + 1.12, az + .55, 2.80), 6)
    tube(stub, [.30, .29, .28, .27, .26, .255, .25], 14, bark, cap=False)
    limb = bez(on(ax + 1.18, az + .75, 2.35), on(ax + 1.55, az + 1.0, 2.0), on(ax + 2.1, az + 1.4, 1.2), on(ax + 2.75, az + 1.9, .10), 14)
    tube(limb, [.23 - .009 * i for i in range(15)], 14, bark, round_cap=1)

    def splinters(c_, d, r0):                                  # mặt gãy: dằm gỗ sáng màu
        F_ = frame(c_, d)
        xm(lathe([(r0, -.04), (r0 * .98, .02), (0, .03)], 14, P['barkL']), F_)
        for i in range(13):
            a, rr = 2.4 * i, r0 * .82 * math.sqrt((i + .5) / 13)
            xm(xf(lathe([(r0 * .22, 0), (r0 * .16, .10), (0, q.uniform(.16, .34))], 5, P['barkL']), (rr * cos(a), rr * sin(a), .0), (q.uniform(-8, 8), q.uniform(-8, 8), 0)), F_)
    splinters(stub[-1], stub[-1] - stub[-2], .25)
    splinters(limb[0], limb[0] - limb[1], .235)
    for a, b_, w in ((5, (.45, -.2, .55), .10), (8, (.55, -.25, .35), .085), (10, (-.45, -.35, .30), .075)):
        e_ = limb[a] + Vector(b_)
        tube([limb[a], limb[a].lerp(e_, .5) + Vector((0, 0, .05)), e_], [w, w * .8, w * .5], 8, bark)
        for _ in range(9):
            R.leaf_at(e_ + Vector((q.uniform(-.1, .1), -.05, q.uniform(-.1, .1))), (q.uniform(-1, 1), -.5, q.uniform(-.6, 1)), (0, -1, .5), .36, .24, M['leafBig'])
    for i in range(16):
        k = int((.55 + .45 * q.random()) * 13)
        R.leaf_at(limb[k] + Vector((0, -.12, .05)), (q.uniform(-1, 1), -.5, q.uniform(-.8, .8)), (0, -1, .5), .32, .21, M['leafBig'])
    tube(bez(on(ax - .5, az + .3, 2.6), on(ax - 1.4, az + .5, 3.2), on(ax - 2.2, az + .5, 3.3), on(ax - 3.2, az + .7, 4.2), 10), [.24 - .014 * i for i in range(11)], 12, bark)
    for x, z, r in ((-2.5, -5.6, .34), (-4.3, -4.4, .46), (4.6, -5.0, .42), (-1.2, -8.5, .36), (3.2, -8.8, .38), (6.4, -8.2, .5), (-6.3, -7.8, .5), (-3.4, -10, .4), (.8, -11, .36)):
        trunk(x, z, r, 7, bark if z > -7 else mat('w_bark_far', '#c0a888', .9), x)
    # tán lá trên cao và bụi xa
    for i in range(46):
        x = q.uniform(-6.5, 6.5); z = q.uniform(-7.5, -2.6)
        y = 3.7 + .28 * abs(x) * .3 + q.uniform(0, 1.2) + max(0, -z - 4) * .22
        ball(q.uniform(.5, .9), 14, 9, q.choice(ms), (1.15, 1, .8), G(x, y, z))
    for i in range(26):
        x = -9 + 18 * i / 25
        ball(q.uniform(.9, 1.7), 14, 9, q.choice(far), (1.1, 1, 1), G(x, q.uniform(.1, .9), -12.5 + q.uniform(-1.5, 1.5)))
    for x, z, r in ((-3.6, -2.6, .55), (-2.7, -3.4, .42), (3.4, -2.9, .5), (4.1, -2.0, .55), (-4.6, -1.6, .6)):
        bush(x, z, r, ms[:2])
    # khúc gỗ rỗng: vật chính
    L = 2.5
    log = lathe([(0, L * .97), (.50, L), (.56, L * .9), (.55, L * .5), (.58, .12), (.57, .02), (.53, -.02), (.45, -.02), (.41, .03), (.40, .25), (.385, L * .85), (0, L * .88)], 40, bark)
    log.data.materials.append(P['barkL']); log.data.materials.append(P['inner'])
    for p in log.data.polygons:
        rr, zz = math.hypot(p.center.x, p.center.y), p.center.z
        p.material_index = 1 if zz < .03 and rr > .42 else 2 if rr < .42 and zz < L * .9 else 0
    for v in log.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        k = 1 + .05 * sin(3 * a + 1) + .03 * sin(7 * a + v.co.z * 2) + .05 * noise.noise(Vector((cos(a) * 1.5, sin(a) * 1.5, v.co.z)))
        v.co.x *= k; v.co.y *= k
    a, b = on(-1.42, .72, .52), on(-3.7, -.75, .62)
    F = frame(a, b - a, (0, 0, 1))
    xm(log, F)
    ring = [tube([((.47 + .035 * j) * cos(t), (.47 + .035 * j) * sin(t), -.022) for t in [2 * pi * i / 40 for i in range(40)]], .006, 5, P['inner'], closed=True) for j in (0, 1, 2)]
    for o in ring:
        xm(o, F)
    for i in range(20):                                        # rêu và lá phủ lưng khúc gỗ
        t = q.uniform(.15, 1.7)
        p = a + (b - a).normalized() * t + Vector((q.uniform(-.16, .16), q.uniform(-.24, .10), .53))
        ball(q.uniform(.12, .22), 12, 8, q.choice((moss, mossL)), (1.2, 1, .42), p)
    for t, s in ((.35, 1.0), (.62, .75), (1.1, .9)):
        p = a + (b - a).normalized() * t
        mushroom(p.x + .02, -p.y + .12, s, P['cap'] if t != .62 else P['cap2'], p.z + .50 - gy(p.x, -p.y))
    # rào gỗ cũ xiêu và bụi mâm xôi
    prev = None
    for i, (x, z, ln) in enumerate(((1.62, -.95, 9), (2.42, -.70, -12), (3.25, -.55, 7), (4.1, -.5, -8))):
        o = xf(rbox((.17, .13, 1.18), .045, 2, P['fence']), (0, 0, .50))
        xf(o, on(x, z), (0, ln, 8))
        if prev:
            for y, d in ((.42, .04), (.82, -.09)):
                p, r_ = on(*prev, y), on(x, z, y + d)
                L_ = (r_ - p).length + .28
                m_ = xf(rbox((L_, .065, .14), .03, 2, P['fence']))
                e = (r_ - p).normalized()
                xm(m_, Matrix.Translation((p + r_) / 2 + Vector((0, -.09, 0))) @ e.to_track_quat('X', 'Z').to_matrix().to_4x4())
        prev = (x, z)
    dark = R.leaf_mat('w_leaf_bramble', '#4f9150', '#93c95e')
    for x, z, r in ((1.95, -.05, .46), (2.55, .05, .52), (2.35, .42, .36)):
        ball(r * .8, 16, 10, ms[2], (1, .9, .85), on(x, z, r * .55))
        for i in range(70):
            d = Vector((q.gauss(0, 1), -abs(q.gauss(0, 1)) * .9 - .1, q.gauss(.25, .8))).normalized()
            p = on(x, z, r * .55) + Vector((d.x * r * .82, d.y * r * .72, d.z * r * .72))
            if p.z < .04:
                continue
            R.leaf_at(p, d + Vector((q.uniform(-.7, .7), 0, q.uniform(-.7, .3))), d + Vector((0, 0, .4)), .20, .14, dark)
            if i % 5 == 0:
                c = p + d * .07
                for j in range(13):
                    e = Vector((cos(j * 2.4) * sin(pi * (j + .5) / 13), sin(j * 2.4) * sin(pi * (j + .5) / 13), cos(pi * (j + .5) / 13)))
                    ico(.024, 2, P['berry'] if i % 10 else P['berryR'], loc=c + e * .040)
    for x, z, s, m in ((-1.12, 1.35, 1.1, 'cap'), (-1.30, 1.52, .75, 'cap'), (1.42, .95, .95, 'cap2'), (1.62, 1.12, .7, 'cap2'), (1.28, -.9, .8, 'cap')):
        mushroom(x, z, s, P[m])
    def spot():
        x, z = q.uniform(-4.5, 4.5), q.uniform(-4, 2.6)
        return (x, z) if abs(x) > 1.05 + .10 * max(0, 1.5 - z) else None
    meadow(300, spot, [M['fw'], M['fy'], M['fv']], M['tuft'], 1.0, .16)
    # tán lá vô hình đục bóng nắng loang lổ
    gob = mat('w_gobo', '#4a7a3a', .9)
    S = G(-.62, -.72, -.30).normalized()
    for i in range(90):
        p = Vector((q.uniform(-4, 4), q.uniform(-2.5, 7), 0)) - S * 7
        if q.random() < .55:
            o = ico(q.uniform(.16, .42), 2, gob, loc=p)
            o.visible_camera = o.visible_glossy = o.visible_diffuse = False
    sky([(0, '#f6f8c8'), (.15, '#e3f2b4'), (.5, '#c5e59a')], '#e6f2cc', .62)
    sun(S, 5.4, 2.5, '#ffe6a4')
    area(G(-3, 4, 7), G(0, .5, 0), 4, 85, '#fff6dc', 'fill')

    def rays(h, w):
        y, x = np.mgrid[0:h, 0:w].astype(np.float32)
        u = x + y * .78                                         # tia đi từ phải trên xuống trái dưới
        k = np.zeros((h, w), np.float32)
        for c, s, g in ((470, 26, .9), (585, 40, 1.0), (700, 22, .7), (790, 46, .9), (905, 30, .55)):
            k += g * np.exp(-((u - c) / s) ** 2)
        k *= np.clip(1.12 - y / h * 1.15, 0, 1) ** 1.1
        return blur(k[..., None], 3) * np.array(rgb('#ffe68c')) * .42
    shoot(2, 5.2, .6, rays=rays)


# ------------------------------------------------------------------ 3. Pebble Beach: giữa trưa
def beach():
    begin(37)
    HX, HZ = 1.34, .92

    def g(x, z):
        r = math.hypot(x - HX, (z - HZ) * 1.15)
        h = .025 * sin(x * 1.7 + z * .6) * min(1, max(0, abs(x) - .8)) + .012 * sin(z * 5 + sin(x * 1.3) * 1.2)
        h += -.30 * math.exp(-(r / .24) ** 4) + (.17 if z < HZ else .17 - .15 * min(1, (z - HZ) / .16)) * math.exp(-((r - .37) / .11) ** 2)
        return h - .16 * max(0, -z - 1.4) ** 1.2
    height(g)
    P = pal('b', plank=('#d3a273', .7), plank2=('#c08d60', .7), post=('#a87750', .75), coral=('#ff8468', .28), yel=('#ffd04a', .28), blue=('#58a8e8', .28), paper=('#f3d79e', .8), ink=('#a8683c', .7), stick=('#eec795', .6),
            shell=('#ffd9d0', .35), shell2=('#fff1df', .35), rope=('#f3dfb8', .8), weed=('#5f9f4e', .5))
    sand = fl('b_sand', '#f6dba2', '#ecca8a', 26, .14, .012)
    height(lambda x, z: g(x, z) - .16 * min(1, max(0, (.40 - math.hypot(x - HX, (z - HZ) * 1.15)) / .08)))      # lưới đất lún dưới miếng hố
    ground(sand, st=.075, x0=-12, x1=12, z0=-9)
    height(g)
    wet = fl('b_wet', '#c9995f', '#b88650', 26, .3, .012)                    # lòng hố: cát ẩm sẫm màu, nằm áp trên lưới đất
    nr, na = 30, 64
    v = [on(HX, HZ, .004)] + [on(HX + .60 * k / nr * cos(t), HZ + .60 * k / nr * sin(t) / 1.15, .010 * (1 - (k / nr) ** 4 * 2)) for k in range(1, nr + 1) for t in [2 * pi * i / na for i in range(na)]]
    o = obj('pit', v, [(0, 1 + (i + 1) % na, 1 + i) for i in range(na)] + [(1 + k * na + i, 1 + k * na + (i + 1) % na, 1 + (k + 1) * na + (i + 1) % na, 1 + (k + 1) * na + i) for k in range(nr - 1) for i in range(na)], sand)
    o.data.materials.append(wet)
    for p in o.data.polygons:
        p.material_index = int(math.hypot(p.center.x - HX, (-p.center.y - HZ) * 1.15) < .30)
    fix_normals(o)
    # biển: ngọc nhạt sát bờ, đậm dần ra xa
    m, nt, b = R.nodes('b_sea')
    ge = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); ra = nt.nodes.new('ShaderNodeValToRGB')
    mr.inputs[1].default_value, mr.inputs[2].default_value = 2.2, 26
    nt.links.new(ge.outputs['Position'], sp.inputs[0]); nt.links.new(sp.outputs[1], mr.inputs[0]); nt.links.new(mr.outputs[0], ra.inputs[0]); nt.links.new(ra.outputs[0], b.inputs['Base Color'])
    e = ra.color_ramp.elements
    e[0].color = (*rgb('#b9f3e6'), 1); e[1].color = (*rgb('#2f9fc6'), 1); e.new(.10).color = (*rgb('#74dcd8'), 1); e.new(.35).color = (*rgb('#48bfd0'), 1)
    no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.5; no.inputs['Detail'].default_value = 2
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 2.2, 1)
    nt.links.new(ge.outputs['Position'], mp.inputs[0]); nt.links.new(mp.outputs[0], no.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .08
    nt.links.new(no.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = .22
    R.quad_grid(G(-60, -.16, -1.2), (120, 0, 0), (0, 80, 0), 2, 2, m, 'sea')
    foam = mat('b_foam', '#ffffff', .8, emit=.10)
    for z0, w, a, lift in ((-2.36, .13, .16, .0), (-3.15, .07, .14, .004), (-4.6, .06, .2, .004)):
        n = 90
        v = []
        for i in range(n + 1):
            x = -9 + 18 * i / n
            z = z0 + a * sin(x * 1.1 + z0) + .05 * sin(x * 3.1 + 1)
            ww = w * (1 + .5 * sin(x * 2.3 + z0 * 3))
            for t, y in ((-1, 0), (-.4, .022), (.4, .022), (1, 0)):
                v.append(G(x, -.155 + lift + y, z + t * ww))
        obj('foam', v, [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for i in range(n) for j in range(3)], foam)
    # cầu tàu cũ bên trái
    for i in range(26):
        z = -.55 - .30 * i
        xf(rbox((1.35 * q.uniform(.95, 1.04), .26, .075), .03, 2, P['plank'] if i % 3 else P['plank2']), G(-2.45 + q.uniform(-.03, .03), .50 + q.uniform(-.008, .008), z), (q.uniform(-1.5, 1.5), q.uniform(-1.5, 1.5), q.uniform(-2, 2)))
    for s in (-1, 1):
        xf(rbox((.10, 7.8, .12), .03, 2, P['post']), G(-2.45 + s * .52, .40, -4.3))
        tops = []
        for i in range(5):
            z = -.62 - 1.75 * i
            xf(lathe([(.095, 0), (.10, .1), (.095, 1.60), (.085, 1.66), (0, 1.68)], 16, P['post']), G(-2.45 + s * .66, -.62, z), (0, q.uniform(-2, 2), 0))
            tops.append(G(-2.45 + s * .66, .92, z))
        for a, b_ in zip(tops, tops[1:]):
            mid = (a + b_) / 2 - Vector((0, 0, .22))
            tube(bez(a, a.lerp(mid, .7), b_.lerp(mid, .7), b_, 10), .024, 8, P['rope'])
        xf(tube([(.115 * cos(t), .115 * sin(t), .018 * k) for k in range(3) for t in [2 * pi * i / 14 for i in range(14)]], .020, 6, P['rope']), tops[0] - Vector((0, 0, .03)))
    # đá cuội nhiều màu
    cols = [mat(f'b_peb{i}', c, .35) for i, c in enumerate(('#f6b9a4', '#a9dbe0', '#fff2e0', '#c9b6e6', '#f9d488', '#b9d8a4', '#e8cdbb'))]
    n = 0
    while n < 120:
        x, z = q.uniform(-3.2, 3.4), q.uniform(-2.3, 2.5)
        if abs(x) < .98 or math.hypot(x - HX, z - HZ) < .56 or (abs(x - 1.40) < .30 and abs(z + .05) < .35):
            continue
        n += 1
        r = q.uniform(.035, .10) if q.random() < .8 else q.uniform(.11, .17)
        rock(r, q.choice(cols), on(x, z, r * .30), (1.25, 1, .68), n)
    # vỏ sò
    for x, z, s, a, mm in ((-1.18, 1.45, .15, 20, 'shell'), (1.02, 1.78, .13, -30, 'shell2'), (-1.55, .55, .12, 60, 'shell2'), (1.02, .45, .11, 10, 'shell')):
        o = [((1 + .06 * cos(t * 14)) * sin(t), (1 + .06 * cos(t * 14)) * cos(t) * .95) for t in [radians(-118 + 236 * i / 40) for i in range(41)]] + [(.20, -.72), (-.20, -.72)]
        f = puff(o, .34, 5, P[mm], back=0)
        for v in f.data.vertices:
            an = math.atan2(v.co.x, v.co.y + .6)
            v.co.z *= 1 + .16 * cos(an * 16)
        xf(f, on(x, z, .015), (24, 0, a), s)
    # cỏ biển bên phải, rong
    sg = R.leaf_mat('b_leaf_grass', '#7fbf62', '#cbe28a')
    for cx, cz, n, h in ((2.42, -.75, 46, 1.0), (2.95, -.95, 34, .9), (1.95, -1.25, 24, .7), (-1.95, .15, 16, .5)):
        for i in range(n):
            a = q.uniform(0, 2 * pi); r = q.uniform(0, .24)
            R.leaf_at(on(cx + cos(a) * r, cz + sin(a) * r), (cos(a) * .55, sin(a) * .35 - .1, 1.25), (-cos(a), -1, .3), h * q.uniform(.6, 1.1), .06, sg, bend=.5, cup=.1, nl=6)
    for x, z, a in ((1.12, 2.0, 15), (-1.35, 1.9, -20), (-1.75, 1.0, 50)):
        for j in range(3):
            pts = [on(x + .10 * i * cos(radians(a + j * 14)) + .03 * sin(i * 1.7 + j), z + .10 * i * sin(radians(a + j * 14)) + .02 * cos(i * 2.1), .012 + .01 * (i % 2)) for i in range(6)]
            tube(pts, [(.012, .030 * (1 - i / 7)) for i in range(6)], 6, P['weed'], ref=(0, 0, 1))
    # xẻng đồ chơi cắm trên bờ hố
    s_ = [xf(puff(chaikin([(-.11, .18), (.11, .18), (.125, -.02), (.07, -.17), (0, -.21), (-.07, -.17), (-.125, -.02)]), .030, 3, P['coral']), (0, 0, 0), (90, 0, 0)),
          tube([(0, 0, .10), (0, 0, .62)], .030, 12, P['yel']), tube([(0, 0, .60), (-.085, 0, .68), (-.085, 0, .80), (.085, 0, .80), (.085, 0, .68), (0, 0, .60)], .024, 10, P['coral'])]
    xf(join('spade', s_), on(HX + .35, HZ - .18, .07), (6, 12, -14), .86)
    # mảnh bản đồ rách trên que kem: vật chính
    r2 = random.Random(9)
    W, H = .74, .54
    edge = []
    for (x0, y0), (x1, y1), k in (((-W / 2, -H / 2), (W / 2, -H / 2), 9), ((W / 2, -H / 2), (W / 2, H / 2), 7), ((W / 2, H / 2), (-W / 2, H / 2), 9), ((-W / 2, H / 2), (-W / 2, -H / 2), 7)):
        for i in range(k):
            t = i / k
            edge.append((x0 + (x1 - x0) * t + r2.uniform(-.024, .024), y0 + (y1 - y0) * t + r2.uniform(-.024, .024)))
    pm = [puff([(x * 1.0, y) for x, y in edge], .006, 4, P['paper'], back=.006)]
    path = bez((-.27, -.15, .012), (-.05, -.22, .012), (-.16, .14, .012), (.15, .10, .012), 60)
    for i in range(0, 58, 9):
        pm.append(tube(path[i:i + 5], .0135, 6, P['ink']))
    for t in (45, -45):
        pm.append(xf(rbox((.17, .042, .014), .006, 2, P['coral']), (.225, .135, .014), (0, 0, t)))
    mp_ = join('map', pm)
    for v in mp_.data.vertices:                                # giấy cong nhẹ, một góc quăn
        v.co.z += .05 * sin(v.co.x * 5) + .20 * max(0, v.co.x + v.co.y - .42) ** 1.2
    st = xf(rbox((.075, .016, .95), .007, 2, P['stick']), (0, .03, -.02))
    xm(mp_, Matrix.Translation((0, 0, .30)) @ C.STAND)
    xf(join('mapstick', [mp_, st]), on(1.47, -.05, .54), (-7, 5, -10), 1.08)
    # đảo đá xa, mây
    gr = fl('b_isle', '#a8d47a', '#8fc468', 3); rk = mat('b_rock', '#f0d9c0', .8)
    for x, z, w, h in ((8.5, -24, 3.4, 2.0), (5.4, -25, 1.7, 1.1), (-10.5, -27, 3.0, 1.6)):
        ball(1, 24, 14, rk, (w, w * .7, h * .7), G(x, -.2, z)); ball(1, 24, 14, gr, (w * .86, w * .62, h * .62), G(x, h * .32, z))
    clouds(((-3.6, 5.2, -20, 1.9), (4.4, 6.6, -22, 2.3), (.4, 4.2, -26, 1.4)), mat('b_cloud', '#ffffff', .9, emit=.25))
    sky([(0, '#d8f6f2'), (.08, '#a8e8ee'), (.32, '#5cc3ec'), (.6, '#3fa9e2')], '#e9f8ff', .72)
    sun(G(-.55, -1.0, -.38), 3.3, 2, '#fff3dc')
    area(G(-3, 4, 7), G(0, .5, 0), 4, 60, '#fff8ee', 'fill')
    shoot(3, 4.9, .6)


# ------------------------------------------------------------------ 4. Lantern Fair: chập tối
def lantern(c, r, m, cap, string=None):
    n = 10
    prof = [(.30 * r, -.86 * r)]
    for i in range(1, n):
        a = -pi / 2 + pi * i / n
        prof += [(r * cos(a) * 1.03, r * sin(a) * .86), (r * cos(a + pi / n * .5) * .985, r * sin(a + pi / n * .5) * .86)]
    prof += [(.30 * r, .86 * r)]
    xf(lathe(prof, 24, m), c)
    for s in (-1, 1):
        xf(lathe([(0, -.05 * r), (.33 * r, -.05 * r), (.35 * r, 0), (.33 * r, .07 * r), (0, .07 * r)], 18, cap), c + Vector((0, 0, s * .88 * r)))
    tube([c + Vector((0, 0, -.9 * r)), c + Vector((0, 0, -1.25 * r))], .05 * r, 6, cap)
    ball(.10 * r, 10, 7, cap, (1, 1, 1.6), c + Vector((0, 0, -1.32 * r)))
    if string is not None:
        tube([c + Vector((0, 0, .9 * r)), string], .008, 5, cap)


def paper_glow(name, core, edge, k):
    """Giấy đèn lồng: giữa sáng, rìa đậm màu."""
    m, nt, b = R.nodes(name)
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .38
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    mx.inputs[6].default_value = (*rgb(core), 1); mx.inputs[7].default_value = (*rgb(edge), 1)
    nt.links.new(lw.outputs['Facing'], mx.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = k
    nt.links.new(mx.outputs[2], e.inputs[0]); nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m


def horse(body, mane, saddle, gold):
    P = [ball(.20, 18, 12, body, (1.45, .82, .95), (0, 0, .42))]
    P.append(tube(bez((.20, 0, .48), (.30, 0, .60), (.32, 0, .70), (.37, 0, .80), 6), [.13, .125, .115, .105, .10, .095, .09], 12, body))
    P.append(xf(ball(.105, 14, 9, body, (1.45, .85, .9)), (.45, 0, .80), (0, 28, 0)))
    for y in (-.05, .05):
        P.append(xf(lathe([(.030, 0), (.022, .05), (0, .085)], 8, body), (.375, y, .885)))
    for x, a in ((.19, -24), (.13, 22), (-.17, -20), (-.22, 24)):
        y = .085 if a > 0 else -.085
        P.append(xf(tube([(0, 0, 0), (0, 0, -.17), (.02, 0, -.31)], [.058, .046, .044], 10, body), (x, y, .36), (0, a, 0)))
    for i in range(6):
        P.append(ball(.062, 10, 7, mane, loc=(.355 - .034 * i, 0, .90 - .062 * i)))
    P.append(tube(bez((-.27, 0, .48), (-.40, 0, .54), (-.42, 0, .38), (-.36, 0, .24), 6), [.03, .055, .065, .06, .05, .035, .02], 10, mane))
    P.append(xf(ball(.15, 14, 9, saddle, (.9, 1.18, .55)), (-.01, 0, .54)))
    P.append(tube([(0, 0, .10), (0, 0, 1.5)], .020, 8, gold))
    return join('horse', P)


def fair():
    begin(41)
    height(lambda x, z: 0.0)
    P = pal('l', cream=('#fff0dc', .45), pink=('#ff8fb8', .4), rose=('#f0628f', .4), purple=('#8a74c8', .5), purpleL=('#b9a4ea', .45), wood=('#d99a62', .5), woodD=('#a8684a', .6), gold=('#ffc95a', .25, .4), choc=('#6b3a26', .12), cup=('#ffd17a', .5),
            curtain=('#e8588c', .6), mint=('#8fe0d0', .4), cherry=('#f0425c', .15), post=('#7d68b4', .5))
    fm = R.tile_mat('l_floor', '#b7a0d6', '#a68dca', '#8570b0', .56, 'floor', .016, .34, .5)
    R.quad_grid(G(-16, 0, 5), (32, 0, 0), (0, 24, 0), 4, 4, fm, 'floor')
    LY, LP, LW = paper_glow('l_yellow', '#ffcb5c', '#ff8a1c', 1.30), paper_glow('l_pink', '#ff9dbc', '#ea4a84', 1.20), paper_glow('l_white', '#ffecc8', '#ffb272', 1.20)
    ls = [LY, LP, LY, LW]
    # chùm đèn lồng lớn: vật chính, treo giữa trên
    hub = G(.05, 3.5, -.25)
    for (x, y, z, r, m) in ((.02, 2.20, -.1, .34, LY), (-.60, 2.43, -.35, .25, LP), (.62, 2.38, -.30, .27, LW), (-.36, 1.80, -.30, .20, LW), (.44, 1.80, -.15, .21, LP), (.05, 1.62, -.5, .15, LY)):
        lantern(G(x, y, z), r, m, P['gold'], hub.lerp(G(x, y + r, z), .5))
    # dây đèn giăng ngang
    k = 0
    for z, yl, yr, sag, n, r in ((-1.6, 3.05, 3.15, .55, 9, .15), (-3.0, 3.75, 3.45, .75, 11, .17), (-4.8, 4.05, 4.25, .80, 13, .18), (-6.8, 5.0, 4.6, 1.0, 15, .19), (.6, 2.95, 2.80, .28, 7, .11)):
        w = 3.4 - z * .62
        P_ = [G(-w + 2 * w * i / 40, yl + (yr - yl) * i / 40 - sag * (1 - (2 * i / 40 - 1) ** 2), z) for i in range(41)]
        tube(P_, .012, 6, P['post'], cap=False)
        for i in range(n):
            t = (i + .5) / n
            p = P_[round(t * 40)]
            if z > -2 and abs(p.x) < .95:
                continue
            k += 1
            lantern(p - Vector((0, 0, r * 1.05)), r * (1 + .12 * sin(k * 2.1)), ls[k % 4], P['gold'], p)
    # vòng đu quay ngựa gỗ bên trái
    c = G(-2.72, 0, -2.0)
    xf(lathe([(0, 0), (1.18, 0), (1.22, .04), (1.22, .14), (1.12, .18), (1.12, .24), (0, .24)], 48, P['pink']), c)
    xf(lathe([(1.235, .055), (1.25, .09), (1.235, .125)], 48, P['gold']), c)
    xf(lathe([(.20, .24), (.20, 1.9)], 24, P['cream']), c)
    n = 16
    for i in range(n):
        a0, a1 = 2 * pi * i / n, 2 * pi * (i + 1) / n
        prof = [(1.32, 1.72), (1.30, 1.86), (.75, 2.22), (.30, 2.46), (0, 2.66)]
        v = [Vector((r * cos(a), r * sin(a), z)) for r, z in prof for a in (a0, (a0 + a1) / 2, a1)]
        v = [p + (Vector((0, 0, -.10)) if j in (1,) else Vector()) for j, p in enumerate(v)]
        o = obj('roof', v, [(j * 3 + i_, j * 3 + i_ + 1, j * 3 + i_ + 4, j * 3 + i_ + 3) for j in range(4) for i_ in range(2)], P['pink'] if i % 2 else P['cream'])
        xf(o, c)
        ball(.035, 10, 7, LY, loc=c + Vector((1.34 * cos(a0), 1.34 * sin(a0), 1.80)))
    ball(.10, 14, 9, P['gold'], loc=c + Vector((0, 0, 2.72)))
    for i, (b_, mn) in enumerate(((P['cream'], P['rose']), (P['purpleL'], P['cream']), (P['cream'], P['gold']), (P['mint'], P['cream']), (P['pink'], P['cream']))):
        a = radians(-128 + 62 * i)
        h = horse(b_, mn, P['rose'] if i % 2 == 0 else P['gold'], P['gold'])
        xf(h, c + Vector((.84 * cos(a), .84 * sin(a), .24 + (.10 if i % 2 else .02))), (0, 0, math.degrees(a) + 90), .92)
    # quầy bánh cupcake bên phải
    sx, sz = 2.55, -1.35
    xf(rbox((1.9, .72, .86), .06, 3, P['cream']), G(sx, .43, sz))
    for i in range(6):
        xf(rbox((.16, .03, .66), .012, 1, P['pink']), G(sx - .80 + .32 * i, .42, sz + .365))
    xf(rbox((2.06, .86, .08), .03, 2, P['wood']), G(sx, .90, sz))
    for s in (-1, 1):
        tube([G(sx + s * .92, .9, sz + .30), G(sx + s * .92, 2.1, sz + .30)], .035, 10, P['cream'])
    n = 9
    for i in range(n):
        x0 = sx - 1.10 + 2.20 * i / n
        w = 2.20 / n
        pr = [(.05, 2.42), (.30, 2.34), (.62, 2.18), (.86, 1.98), (.90, 1.86)]
        v = []
        for zf, y in pr:
            for u in (0, .5, 1):
                v.append(G(x0 + w * u, y - (.075 if u == .5 and y < 1.9 else 0), sz - .35 + zf))
        obj('awning', v, [(j * 3 + i_ + 3, j * 3 + i_ + 4, j * 3 + i_ + 1, j * 3 + i_) for j in range(4) for i_ in range(2)], P['rose'] if i % 2 else P['cream'])
    def cupcake(x, y, z, s, fr):
        c_ = G(x, y, z)
        prof = [(.0, 0), (.070, 0), (.098, .10)]
        o = lathe(prof, 20, P['cup']); xf(o, c_, scale=s)
        pts = [(.082 * (1 - t) * cos(t * 17), .082 * (1 - t) * sin(t * 17), .115 + .115 * t) for t in [i / 40 for i in range(41)]]
        xf(tube(pts, [.040 * (1 - .55 * i / 40) for i in range(41)], 10, fr), c_, scale=s)
        xf(ball(.030, 12, 8, P['cherry']), c_ + Vector((0, 0, .262 * s)), scale=s)
    for i, fr in enumerate((P['pink'], P['cream'], P['purpleL'], P['mint'], P['pink'])):
        cupcake(sx - .02 + .20 * i, .94, sz + .22, 1.0, fr)
    xf(rbox((.98, .24, .05), .02, 2, P['gold']), G(sx + .38, 1.24, sz - .06))
    for i, fr in enumerate((P['purpleL'], P['pink'], P['cream'], P['mint'])):
        cupcake(sx + .06 + .22 * i, 1.265, sz - .06, .95, fr)
    # đài phun sô-cô-la
    fx = lathe([(0, 0), (.24, 0), (.27, .03), (.30, .11), (.27, .115), (.24, .06), (.06, .05), (.05, .24), (.19, .27), (.20, .30), (.045, .325), (.04, .46), (.13, .485), (.135, .51), (.035, .53), (.03, .60), (.055, .63), (0, .66)], 32, P['choc'])
    xf(fx, G(sx - .58, .94, sz + .10), scale=1.05)
    for r, y0, y1 in ((.195, .06, .285), (.132, .31, .495)):
        o = lathe([(r + .03, y0), (r + .025, (y0 + y1) / 2), (r, y1)], 40, P['choc'])
        for v in o.data.vertices:
            a = math.atan2(v.co.y, v.co.x); k_ = 1 + .05 * sin(13 * a); v.co.x *= k_; v.co.y *= k_
        xf(o, G(sx - .58, .94, sz + .10), scale=1.05)
    # sân khấu gỗ có rèm phía sau
    z0 = -7.4
    xf(rbox((5.0, 1.9, .62), .06, 2, P['wood']), G(.2, .31, z0))
    for i in range(12):
        xf(rbox((.36, .05, .50), .02, 1, P['woodD'] if i % 2 else P['wood']), G(-2.0 + .40 * i, .30, z0 + .97))
    for s in (-1, 1):
        xf(rbox((.24, .24, 3.2), .06, 2, P['cream']), G(.2 + s * 2.3, 2.1, z0 + .5))
    tube(bez(G(-2.3, 3.6, z0 + .5), G(-1.0, 4.35, z0 + .5), G(1.4, 4.35, z0 + .5), G(2.7, 3.6, z0 + .5), 20), .16, 12, P['cream'])
    xm(puff(star2d(.42), .10, 3, LY), Matrix.Translation(G(.2, 4.25, z0 + .68)) @ C.STAND)

    def drape(xa, xb, ya, yb, z, pinch, m, folds):
        nx, ny = folds * 8, 12
        v = []
        for j in range(ny + 1):
            t = j / ny
            for i in range(nx + 1):
                u = i / nx
                x = xa + (xb - xa) * u
                if pinch:
                    f_ = 1 - .42 * math.exp(-((t - .62) / .22) ** 2)
                    x = xa + (xb - xa) * u * f_
                v.append(G(x, ya + (yb - ya) * t, z + .09 * sin(u * folds * 2 * pi)))
        obj('drape', v, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], m)
    drape(-2.05, 2.45, 3.75, .62, z0 - .6, False, P['purple'], 12)
    drape(-2.1, -.75, 3.75, .62, z0 + .25, True, P['curtain'], 5); drape(2.5, 1.15, 3.75, .62, z0 + .25, True, P['curtain'], 5)
    drape(-2.1, 2.5, 3.85, 3.25, z0 + .36, False, P['rose'], 14)
    # nhà lều xa, cây, sao
    for x, z, h, m in ((-6.2, -9, 3.2, 'purpleL'), (6.6, -8.5, 3.4, 'pink'), (-9, -12, 3.8, 'rose'), (9.6, -12, 4.0, 'purpleL')):
        xf(lathe([(1.5, 0), (1.5, h * .45), (1.7, h * .46), (.5, h * .85), (0, h)], 24, P[m]), G(x, 0, z)); ball(.12, 10, 7, LY, loc=G(x, h + .1, z))
    tr = [fl('l_fol', '#7a86b8', '#6470a8', 5, .5, .05), fl('l_fol2', '#8f92c8', '#7780b6', 5, .5, .05)]
    for i in range(18):
        ball(q.uniform(1.0, 1.7), 14, 9, q.choice(tr), (1.1, 1, 1), G(-13 + 26 * i / 17, q.uniform(.4, 1.2), -15))
    st = glow_mat('l_star', '#fff4e0', 2.2)
    for i in range(46):
        ico(q.uniform(.025, .055), 1, st, loc=G(q.uniform(-15, 15), q.uniform(5.2, 13), -28))
    clouds(((-6.5, 6.0, -24, 1.6), (7.5, 5.0, -24, 1.8)), mat('l_cloud', '#e9a6c6', .9, emit=.25))
    # bệ hoa hai bên
    for x, z in ((-1.55, .95), (1.62, .85)):
        xf(lathe([(0, 0), (.20, 0), (.25, .24), (.28, .25), (.28, .31), (.23, .31), (0, .27)], 24, P['purple']), G(x, 0, z))
        for i in range(24):
            a = q.uniform(0, 2 * pi); r = .20 * math.sqrt(q.random())
            p = G(x + cos(a) * r, .30, z + sin(a) * r)
            R.leaf_at(p, (cos(a), sin(a) - .2, 1), (-cos(a), -1, .5), .20, .12, M['leaf'])
            if i % 2:
                flower_at(p + Vector((0, -.03, .05)), M[q.choice(('fp', 'fw', 'fy'))], q.uniform(.06, .12), .075)
    sky([(0, '#f9a9b4'), (.07, '#e58fbb'), (.22, '#8f6cba'), (.48, '#4f4696'), (.8, '#37337c')], '#8a76cc', .40)
    sun(G(-.8, -.35, -.5), .55, 6, '#ff9fb0')
    area(G(0, 2.6, 1.6), G(0, 0, .8), 1.4, 40, '#ffb860', 'pool').visible_glossy = False
    area(G(-2.4, 2.4, -.3), G(-2.6, .6, -2), 1.0, 15, '#ffb870', 'a').visible_glossy = False
    area(G(2.2, 1.9, .6), G(2.5, .9, -1.4), 1.0, 15, '#ffc890', 'b').visible_glossy = False
    area(G(.2, 3.4, -4.6), G(.2, 1.8, -7.6), 1.6, 85, '#ffb080', 'c').visible_glossy = False
    area(G(-3, 4, 7), G(0, .5, 0), 4, 34, '#c0a8ff', 'fill')
    shoot(4, 5.3, .7, bloom=.34, thr=.62)


# ------------------------------------------------------------------ 5. Snowy Hill: rạng đông
def snow():
    begin(53)
    HX, HZ = .62, -7.0

    def g(x, z):
        h = 2.95 * math.exp(-((x - HX) / 3.3) ** 2 - ((z - HZ) / 3.0) ** 2)
        h += 1.5 * math.exp(-((x + 6.5) / 2.8) ** 2 - ((z + 6) / 3.2) ** 2) + 1.3 * math.exp(-((x - 7) / 2.6) ** 2 - ((z + 5) / 3) ** 2)
        return h + .05 * sin(x * 1.1 + .4) * cos(z * .9) * min(1, max(0, abs(x) - .8)) + .16 * max(0, abs(x) - 2.7) ** 1.2 * (1 if z > -4 else .3)
    height(g)
    P = pal('n', pine=('#5f9c94', .7), pineD=('#4f8a86', .7), trunk=('#a87a5c', .7), wood=('#c99468', .6), red=('#f0525e', .55), redD=('#d43f50', .55), carrot=('#ff9a4a', .5), coal=('#4a4258', .4), gold=('#e8a848', .25, .5), print=('#a3bfe4', .8), sled=('#e07a5c', .4))
    m, nt, b = R.nodes('n_snow')
    b.inputs['Base Color'].default_value = (*rgb('#f4f8ff'), 1); b.inputs['Roughness'].default_value = .62
    b.inputs['Subsurface Weight'].default_value = .25; b.inputs['Subsurface Radius'].default_value = (.05, .07, .12); b.inputs['Subsurface Scale'].default_value = 1
    ground(m, st=.10)
    snowm = m
    # dấu chân nhỏ từ đỉnh đồi xuống tiền cảnh
    pr = bez((HX - .05, 0, HZ + .55), (1.9, 0, -4.4), (-.4, 0, -2.6), (-1.02, 0, .1), 40) + bez((-1.02, 0, .1), (-1.22, 0, .9), (-1.12, 0, 1.5), (-.98, 0, 2.6), 14)[1:]
    dist, last, k = 0, Vector(pr[0]), 0
    for p in pr:
        p = Vector(p)
        dist += (p - last).length
        d = p - last
        last = p
        if dist < .19 or d.length < 1e-6:
            continue
        dist = 0; k += 1
        d.normalize()
        s = 1 if k % 2 else -1
        x, z = p.x + d.z * s * .085, p.z - d.x * s * .085
        e = .05
        nrm = Vector((-(gy(x + e, z) - gy(x - e, z)) / (2 * e), (gy(x, z + e) - gy(x, z - e)) / (2 * e), 1)).normalized()
        big = 1 + .035 * max(0, -z)
        o = paw(P['print'], .155 * big, .02, 1, 10)
        xm(o, frame(on(x, z) + nrm * .004, nrm, G(d.x, 0, d.z)))
    # đèn lồng nhỏ trên đỉnh: vật chính
    c = on(HX, HZ)
    lm = glow_mat('n_lamp', '#ffb52e', 2.0)
    s = 1.6
    xf(lathe([(0, 0), (.17, 0), (.18, .03), (.15, .06), (.11, .07)], 20, P['gold']), c, scale=s)
    xf(lathe([(.10, .07), (.135, .13), (.135, .30), (.10, .36), (0, .36)], 20, lm), c, scale=s)
    xf(lathe([(.17, .355), (.15, .40), (.07, .47), (.04, .50), (0, .51)], 20, P['gold']), c, scale=s)
    xf(tube([(.09 * cos(t), 0, .50 + .10 * sin(t)) for t in [pi * i / 10 for i in range(11)]], .013, 7, P['gold']), c, scale=s)
    l = bpy.data.lights.new('lamp', 'POINT'); l.energy = 130; l.color = rgb('#ffb450'); l.shadow_soft_size = .12
    o = bpy.data.objects.new('lamp', l); bpy.context.scene.collection.objects.link(o); o.location = c + Vector((0, -.42, .55))

    def pine(x, z, h, seed):
        r2 = random.Random(seed)
        c_ = on(x, z)
        xf(lathe([(.11 * h, -.1), (.07 * h, .3 * h)], 12, P['trunk']), c_)
        n = 4
        for i in range(n):
            y0, r = h * (.17 + .185 * i), h * (.36 - .070 * i)
            hh = h * (.36 - .02 * i)
            for mm, kr, y1, th in ((P['pine'] if i % 2 else P['pineD'], 1.0, 0, 0), (snowm, .93, .050 * h, .02)):
                pf = [(r * .3, y0 + y1), (r * kr * .96, y0 + y1 - .02 * h * (mm != snowm)), (r * kr, y0 + y1 + .03 * h), (r * kr * .70, y0 + y1 + hh * .34), (r * kr * .34, y0 + y1 + hh * .72), (0, y0 + y1 + hh)]
                o_ = lathe(pf, 36, mm)
                for v in o_.data.vertices:
                    a = math.atan2(v.co.y, v.co.x)
                    q_ = 1 + (.085 if mm != snowm else .13) * sin(9 * a + seed + i) * min(1, math.hypot(v.co.x, v.co.y) / r)
                    v.co.x *= q_; v.co.y *= q_
                xf(o_, c_, (r2.uniform(-2, 2), r2.uniform(-2, 2), 0))
    for i, (x, z, h) in enumerate(((-3.3, -2.9, 2.5), (-4.7, -4.4, 3.1), (-2.75, -5.4, 2.3), (4.0, -3.2, 2.7), (5.4, -4.6, 3.2), (3.55, -5.9, 2.2), (-6.6, -6.5, 3.2), (7.4, -6.6, 3.2), (-1.9, -8.6, 1.9), (3.1, -9.0, 2.0))):
        pine(x, z, h, i)
    # rào gỗ thấp phủ tuyết
    for xs in ([-4.6, -3.75, -2.9, -2.05], [2.0, 2.85, 3.7, 4.55]):
        ps = []
        for i, x in enumerate(xs):
            z = -1.75 - .06 * i
            xf(rbox((.13, .13, .78), .04, 2, P['wood']), on(x, z, .30), (0, q.uniform(-4, 4), 0))
            ball(.105, 14, 9, snowm, (1.05, 1.05, .62), on(x, z, .70))
            ps.append(on(x, z, .44))
        tube([p + Vector((0, -.07, 0)) for p in ps], (.032, .055), 10, P['wood'], ref=(0, 1, 0))
        tube([p + Vector((0, -.07, .060)) for p in ps], (.040, .026), 10, snowm, ref=(0, 1, 0))
    # người tuyết quàng khăn đỏ
    x, z = -1.66, -.10
    b0 = on(x, z)
    ball(.50, 32, 20, snowm, (1.05, 1, .92), b0 + Vector((0, 0, .38)))
    ball(.355, 30, 18, snowm, (1.03, 1, .95), b0 + Vector((0, 0, 1.00)))
    hd = b0 + Vector((0, 0, 1.47))
    ball(.265, 28, 18, snowm, loc=hd)
    tube([hd + Vector((.30 * cos(t), .27 * sin(t), -.205 + .02 * sin(2 * t))) for t in [2 * pi * i / 28 for i in range(28)]], .072, 12, P['red'], closed=True)
    tail = tube([hd + Vector(v) for v in ((.17, -.24, -.20), (.21, -.33, -.32), (.22, -.38, -.48), (.24, -.40, -.62))], [(.030, .085), (.030, .09), (.028, .092), (.026, .092)], 12, P['redD'], ref=(0, 1, 0))
    for s in (-1, 1):
        ball(.030, 12, 8, P['coal'], loc=hd + Vector((s * .088 + .03, -.243, .055)))
        tube([b0 + Vector((s * .30, -.02, 1.05)), b0 + Vector((s * .56, -.10, 1.16)), b0 + Vector((s * .74, -.14, 1.33))], [.024, .020, .013], 8, P['trunk'])
        tube([b0 + Vector((s * .60, -.11, 1.19)), b0 + Vector((s * .75, -.18, 1.20))], [.015, .010], 7, P['trunk'])
    for i in range(5):
        a = radians(-50 + 25 * i)
        ball(.014, 8, 6, P['coal'], loc=hd + Vector((.105 * sin(a) + .03, -.255 + .01 * abs(i - 2), -.075 - .035 * cos(a) + .03)))
    xm(lathe([(.045, 0), (.030, .10), (.012, .20), (0, .215)], 14, P['carrot']), frame(hd + Vector((.03, -.24, -.005)), Vector((.18, -1, -.05))))
    for y in (1.10, .96):
        ball(.028, 12, 8, P['coal'], loc=b0 + Vector((.02, -.352, y)))
    # mũ len
    xf(lathe([(.255, .0), (.275, .03), (.275, .09), (.25, .11), (.20, .22), (.10, .30), (0, .32)], 28, P['red']), hd + Vector((0, .02, .105)), (8, -6, 0))
    xf(lathe([(.270, -.005), (.292, .02), (.292, .08), (.268, .10)], 28, M['fw']), hd + Vector((0, .02, .105)), (8, -6, 0))
    ball(.075, 14, 9, M['fw'], loc=hd + Vector((-.035, -.03, .44)))
    # xe trượt gỗ
    S = []
    for y in (-.24, .24):
        S.append(tube(bez((-.72, y, .03), (-.2, y, .02), (.3, y, .02), (.58, y, .04), 10) + bez((.58, y, .04), (.80, y, .07), (.86, y, .26), (.72, y, .36), 8)[1:], .030, 10, P['sled']))
        for xx in (-.45, .05, .42):
            S.append(tube([(xx, y, .04), (xx, y, .25)], .024, 8, P['wood']))
    for i in range(4):
        S.append(xf(rbox((1.22, .125, .045), .018, 2, P['wood']), (-.05, -.21 + .14 * i, .275)))
    for xx in (-.5, .40):
        S.append(xf(rbox((.08, .60, .04), .015, 1, P['sled']), (xx, 0, .245)))
    S.append(tube(bez((.72, -.24, .36), (.95, -.18, .30), (.95, .18, .30), (.72, .24, .36), 8), .014, 7, P['red']))
    S.append(xf(ball(1, 18, 10, snowm, (.34, .20, .05)), (-.22, 0, .295)))
    xf(join('sled', S), on(1.62, .15, .0), (0, 0, 212), .84)
    for x, z, r in ((-1.25, 1.75, .13), (1.35, 1.65, .15), (1.62, 1.42, .09), (2.6, 1.0, .2), (-2.6, .9, .22)):
        ball(r, 18, 11, snowm, (1.25, 1, .7), on(x, z, r * .2))
    fk = glow_mat('n_flake', '#ffffff', 1.0)
    for i in range(70):
        z = q.uniform(-6, 2.6)
        w = (5.2 - z) * .45
        ico(q.uniform(.010, .020) * (1 + .10 * (2.6 - z)), 2, fk, loc=G(q.uniform(-w, w), q.uniform(1.1, 1.0 + (5.2 - z) * .36), z))
    clouds(((-6.0, 6.6, -24, 2.0), (7.0, 7.8, -25, 1.7)), mat('n_cloud', '#fbd3da', .9, emit=.35))
    sky([(0, '#ffdcc8'), (.055, '#fbc6cc'), (.13, '#d3bfe2'), (.24, '#a5bfea'), (.5, '#86aee4')], '#bcd2f6', .78)
    sun(G(-.90, -.36, -.18), 2.3, 5, '#ffbfae')
    area(G(-3, 4, 7), G(0, .5, 0), 4, 70, '#d5e4ff', 'fill')
    shoot(5, 5.4, .8, thr=1.12, halo='#ffbe4c')


if __name__ == '__main__':
    todo = [c for c in '12345' if c in sys.argv] or list('12345')
    for c in todo:
        {'1': farm, '2': wood, '3': beach, '4': fair, '5': snow}[c]()
