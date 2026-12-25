"""Mười dụng cụ phòng khám -> src/assets/tools_clinic.glb. Cùng luật với env_tools.py:
gốc = điểm chạm vào thú; Blender +Y = vào thú (game -Z), người chơi nhìn từ -Y (game +Z), Z lên (game Y).
Node con để code điều khiển: tool_xray/screen, tool_thermometer/level, tool_magnifier/glass.
Chạy: sh art/blender/run.sh clinic_tools.py [preview]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
import env_tools as T
from env_props import chaikin


def palette():
    P = T.palette()
    P.update(
        fluff=mat('clinic_cotton', '#fff8f4', 0.95), sky=mat('clinic_sky', '#3fa9f5', 0.28), skyD=mat('clinic_sky_dark', '#1f7fd6', 0.35),
        ice=mat('clinic_ice', '#6cc6ff', 0.26), iceL=mat('clinic_ice_light', '#c9ecff', 0.3), iceD=mat('clinic_ice_dark', '#3f9fe8', 0.35),
        aqua=mat('clinic_mint', '#5fe3bd', 0.3), aquaD=mat('clinic_mint_dark', '#27b890', 0.38), cream2=mat('clinic_cream', '#fffdf6', 0.35),
        gauze=mat('clinic_gauze', '#fff0d6', 0.85), gauzeD=mat('clinic_gauze_line', '#dfb988', 0.9), stripe=mat('clinic_gauze_stripe', '#ff86ad', 0.7),
        red=mat('clinic_red', '#ff3f5f', 0.22), track=mat('clinic_track', '#ffd5dc', 0.4), tick=mat('clinic_tick', '#8a5a6a', 0.5),
        syrup=mat('clinic_syrup', '#ff3d92', 0.12), syrupL=mat('clinic_syrup_light', '#ffb5d8', 0.2),
        orange=mat('clinic_orange', '#ff9330', 0.26), orangeD=mat('clinic_orange_dark', '#ec6f16', 0.35),
        shine=mat('clinic_shine', '#ffffff', 0.2), drop=mat('clinic_drop', '#54c2ff', 0.12),
        screen=mat('clinic_screen', '#12326b', 0.35), glass=clear('clinic_glass', '#bfeaff', 0.30),
    )
    return P


def clear(name, color, alpha):
    m = mat(name, color, 0.08)
    m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = alpha
    return m


# ---------------------------------------------------------------- hình riêng của bộ này
def loft(sec, seg=24, m=None, name='loft'):
    """Khối xếp lát theo Z. sec: [(z, a, b, e)...], lát là superellipse bán trục a (X), b (Y), e < 1 thì vuông hơn; a = 0 ở đầu mút là cực."""
    sg = lambda v, e: math.copysign(abs(v) ** e, v)
    verts, rings = [], []
    for z, a, b, e in sec:
        if a < 1e-6:
            rings.append([len(verts)])
            verts.append((0, 0, z))
        else:
            rings.append(list(range(len(verts), len(verts) + seg)))
            verts += [(a * sg(cos(2 * pi * i / seg), e), b * sg(sin(2 * pi * i / seg), e), z) for i in range(seg)]
    faces = []
    for r, s in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(r) == 1:
                faces.append((r[0], s[j], s[i]))
            elif len(s) == 1:
                faces.append((r[i], r[j], s[0]))
            else:
                faces.append((r[i], r[j], s[j], s[i]))
    return obj(name, verts, faces, m)


def catmull(pts, n):
    """Đường cong mượt đi qua các điểm, n + 1 mẫu."""
    P = [Vector(p) for p in pts]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out, m = [], len(P) - 3
    for i in range(n + 1):
        t = i / n * m
        k = min(int(t), m - 1)
        u = t - k
        a, b, c, d = P[k:k + 4]
        out.append((b * 2 + (c - a) * u + (a * 2 - b * 5 + c * 4 - d) * u * u + (b * 3 - a - c * 3 + d) * u ** 3) * .5)
    return out


def fluff(r, m, seg=22, rings=15, lumps=12, amp=0.26, w=0.44, stretch=1.0, seed=0.0):
    """Cục bông: cầu có các múi phồng mềm, chuyển nhau êm, không lộ cầu ghép."""
    ds = []
    for i in range(lumps):
        z = 1 - 2 * (i + .5) / lumps
        a = i * 2.39996 + seed
        q = math.sqrt(1 - z * z)
        ds.append(Vector((q * cos(a), q * sin(a), z)))
    o = ball(1, seg, rings, m)
    ks = [sum(math.exp(-(v.co.normalized().angle(u) / w) ** 2) for u in ds) for v in o.data.vertices]
    lo, hi = min(ks), max(ks)
    for v, k in zip(o.data.vertices, ks):
        v.co = v.co.normalized() * r * (1 - amp * 0.7 + amp * (k - lo) / (hi - lo))
        v.co.z *= stretch
    o.data.update()
    return o


def stick_on(parts, body, o, x, z, lift=0.0, up=(0, 0, 1)):
    """Dán chi tiết (mặt ngoài +Z cục bộ) lên mặt trước của body tại (x, z)."""
    p, n = T.on_surface(body, (x, -1, z), (0, 1, 0))
    parts.append(xm(o, frame(p + n * lift, n, up)))
    return p, n


def face(P, parts, body, z, eye=0.020, gap=0.058, w=0.024, blush=True, smile=0.0036, by=-0.028, bx=1.55, fine=True):
    """Mặt cười cùng kiểu với máy sấy: mắt mực có đốm sáng, má hồng, miệng cong."""
    for s in (-1, 1):
        stick_on(parts, body, dome(eye, 12 if fine else 9, 3 if fine else 2, P['ink'], (0.84, 1.14, 0.42), sink=.5), s * gap, z)
        stick_on(parts, body, dome(eye * .34, 7 if fine else 5, 2 if fine else 1, P['white'], (1, 1, .6)), s * gap - eye * .28, z + eye * .45, eye * .36)
        if blush:
            stick_on(parts, body, dome(eye * 1.0, 10, 1, P['blush'], (1.2, 0.72, 0.14), sink=1.0), s * gap * bx, z + by)
    pts = []
    for i in range(7):
        t = -1 + 2 * i / 6
        p, n = T.on_surface(body, (w * t, -1, z - 0.020 - 0.013 * (1 - t * t)), (0, 1, 0))
        pts.append(p + n * smile * 0.35)
    parts.append(tube(pts, smile, 6, P['ink'], round_cap=1))


def flat_disc(r, m, seg=48, name='disc'):
    """Đĩa phẳng trong XZ, mặt trước -Y (game +Z), có UV 0..1 để shader dùng."""
    verts = [(0, 0, 0)] + [(r * cos(2 * pi * i / seg), 0, r * sin(2 * pi * i / seg)) for i in range(seg)]
    o = obj(name, verts, [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)], m)
    uv = o.data.uv_layers.new(name='UVMap')
    for l in o.data.loops:
        v = o.data.vertices[l.vertex_index].co
        uv.data[l.index].uv = (v.x / r / 2 + .5, v.z / r / 2 + .5)
    return o


def child(o, parent, loc):
    """Node con: lưới giữ gốc riêng, chỉ dời vị trí."""
    o.parent = parent
    o.location = loc
    return o


# ---------------------------------------------------------------- dụng cụ
def cotton(P):
    """Tăm bông hai đầu: đầu bông to chạm da, que xanh, đầu nhỏ ở trên."""
    parts = [xf(fluff(0.074, P['fluff'], 20, 12, 9, 0.10, 0.62, 1.16, .4), (0, 0, 0.0))]
    parts.append(xf(fluff(0.047, P['fluff'], 14, 9, 7, 0.09, 0.70, 1.14, 1.0), (0, 0, 0.308)))
    parts.append(tube([(0, 0, z) for z in (0.055, 0.285)], [(0.0205, 0.0205)] * 2, 12, P['sky'], cap=False))
    for z in (0.122, 0.206):
        parts.append(xf(lathe(arc(0.0195, 0, 0.0085, -90, 90, 4), 14, P['pink']), (0, 0, z)))
    parts.append(xf(puff(heart2d(18, 0.052), 0.012, 3, P['gold'], back=0), (0, -0.0195, 0.165), (90, 0, 0)))
    T.tilt(parts, 30)
    for o in parts:
        xf(o, (0, -0.064, 0.026))
    return join('tool_cotton', parts)


def swirl(m, r=0.03, h=0.04, turns=2.4, seg=8, n=26, tip=0.25, name='swirl'):
    """Xoáy kem: ống thuôn cuộn lên thành chóp, lõi kín."""
    pts, rad = [], []
    for i in range(n + 1):
        t = i / n
        a = 2 * pi * turns * t
        q = r * (1 - t) ** 0.85
        w = r * (0.62 * (1 - t) ** 0.8 + tip * 0.35)
        pts.append((max(0, q - w * .35) * cos(a), max(0, q - w * .35) * sin(a), h * t ** 1.05))
        rad.append(w * 0.86)
    rad[-1] = r * 0.05
    rad[-2] = r * 0.13
    pts[-1] = (0, 0, h * 1.16)
    return tube(pts, rad, seg, m, round_cap=1, name=name)


def ointment(P):
    """Tuýp kem bạc hà: vai tròn, đuôi dẹt có gân, vòi hồng, kem trắng xoáy ló ở đầu vòi."""
    prof = lambda t: (0.064 + 0.020 * t ** 0.9, 0.060 * (1 - t ** 1.9) ** 0.9 + 0.0075, 1 - 0.20 * t)
    z0, z1 = 0.112, 0.318
    sec = [(z0 - 0.024, 0.028, 0.028, 1), (z0 - 0.019, 0.046, 0.046, 1), (z0 - 0.009, 0.0585, 0.0600, 1)]
    at = lambda t: (z0 + (z1 - z0) * t, *prof(t))
    parts = [loft(sec + [at(t) for t in (0.0, .20, .45, .70, .86, 1.0)], 24, P['aqua'])]
    # đuôi ép dẹt, bo góc, có gân dọc
    parts.append(xf(rbox((0.176, 0.021, 0.046), 0.0090, 2, P['aquaD']), (0, 0, z1 + 0.014)))
    for i in range(7):
        parts.append(tube([(-0.066 + 0.022 * i, -0.0095, z1 + 0.014 + k) for k in (-.014, .014)], [(0.0044, 0.0044)] * 2, 5, P['aqua'], round_cap=0))
    # nhãn trắng ôm thân + tim hồng có dấu cộng trắng
    g = lambda t, k=0.0022: (lambda q: (q[0], q[1] + k, q[2] + k, q[3]))(at(t))
    label = loft([g(.17, -.003), g(.19)] + [g(t) for t in (.36, .54)] + [g(.70), g(.72, -.003)], 24, P['white'])
    parts.append(label)
    stick_on(parts, label, puff(heart2d(24, 0.098), 0.013, 3, P['pink'], back=0), 0, 0.200, -0.002)
    a, b = 0.0072, 0.0215
    plus = [(a, a), (a, b), (-a, b), (-a, a), (-b, a), (-b, -a), (-a, -a), (-a, -b), (a, -b), (a, -a), (b, -a), (b, a)]
    stick_on(parts, label, T.fat2d(plus, 0.007, 0.002, 1, P['white']), 0, 0.203, 0.0105)
    # cổ ren + vòi + kem
    parts.append(lathe([(0.028, 0.052), (0.037, 0.055), (0.040, 0.062), (0.040, 0.080), (0.037, 0.089), (0.026, 0.092)], 20, P['pink']))
    parts.append(lathe([(0.0150, 0.018), (0.0180, 0.022), (0.0215, 0.040), (0.028, 0.054)], 16, P['pinkL']))
    parts.append(xf(swirl(P['cream2'], 0.030, 0.034, 1.7, 6, 13), (0, 0, 0.029), (180, 0, 0)))
    T.tilt(parts, 25)
    return join('tool_ointment', parts)


def snowflake(parts, body, m, x, z, r, barbs=True):
    """Bông tuyết sáu cánh dán trên túi."""
    out = []
    for i in range(6):
        a = pi / 2 + pi * i / 3
        u, v = Vector((cos(a), 0, sin(a))), Vector((-sin(a), 0, cos(a)))
        c = Vector((x, 0, z))
        out.append((c, c + u * r))
        if barbs:
            out += [(c + u * r * .52, c + u * r * .84 + v * r * .30 * s) for s in (-1, 1)]
    for a, b in out:
        pts = []
        for q in (a, b):
            p, n = T.on_surface(body, (q.x, -1, q.z), (0, 1, 0))
            pts.append(p + n * 0.0005)
        parts.append(tube(pts, [(r * .125, r * .125)] * 2, 4, m, cap=False))


def icepack(P):
    """Túi đá: túi xanh bè mập, nếp nhún toả từ cổ, nắp vặn to bản, mặt cười."""
    seg = 32
    prof = [(0, -0.112), (0.080, -0.1045), (0.120, -0.085), (0.145, -0.056), (0.1575, -0.018), (0.155, 0.020), (0.139, 0.052), (0.113, 0.076), (0.086, 0.091), (0.070, 0.100)]
    body = lathe(prof, seg, P['ice'])
    for v in body.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        k = max(0, min(1, (v.co.z - 0.010) / 0.080))
        f = 1 + 0.070 * k * k * cos(9 * a) - 0.018 * (1 - k) * cos(5 * a + 1)
        v.co.x *= f
        v.co.y *= f * (0.50 + 0.16 * k)
        v.co.z -= 0.010 * max(0, abs(v.co.x) / 0.15) ** 2 * (1 if v.co.z < 0.05 else 0)
    body.data.update()
    parts = [body]
    cap = lathe([(0.070, 0.090), (0.082, 0.093), (0.086, 0.101), (0.086, 0.124), (0.080, 0.135), (0.064, 0.139), (0, 0.141)], 26, P['pink'])
    knob = lathe([(0.030, 0.138), (0.034, 0.143), (0.034, 0.153), (0.028, 0.160), (0, 0.163)], 14, P['pinkL'])
    for o in (cap, knob):
        parts.append(xf(o, scale=(1, 0.70, 1)))
    for i in range(7):                               # khía nắp, chỉ nửa trước
        a = radians(-90 + (i - 3) * 22)
        c = Vector((0.086 * cos(a), 0.060 * sin(a), 0.1125))
        parts.append(tube([c + Vector((0, 0, -.008)), c + Vector((0, 0, .008))], 0.0050, 5, P['pinkL'], round_cap=0))
    face(P, parts, body, -0.014, eye=0.0225, gap=0.057, w=0.021, by=-0.031, bx=1.66)
    stick_on(parts, body, dome(1, 10, 2, P['shine'], (0.0125, 0.027, 0.004), sink=1), -0.103, 0.034, 0.0, (0.55, 0, 1))
    # nếp vải toả từ cổ túi và bông tuyết giữa trán
    for x0, x1, z1 in ((-0.060, -0.088, 0.040), (-0.031, -0.045, 0.050), (0.031, 0.045, 0.050), (0.060, 0.088, 0.040), (0.082, 0.124, 0.030)):
        pts = []
        for i in range(4):
            t = i / 3
            q, n = T.on_surface(body, (x0 + (x1 - x0) * t ** 1.2, -1, 0.086 + (z1 - 0.086) * t), (0, 1, 0))
            pts.append(q + n * 0.0002)
        parts.append(tube(pts, [0.0050, 0.0046, 0.0036, 0.0014], 4, P['iceD'], cap=False))
    snowflake(parts, body, P['shine'], 0, 0.044, 0.030)
    for x, z, r in ((0.110, -0.056, .0075), (0.092, -0.074, .0048), (-0.108, -0.058, .0065)):
        stick_on(parts, body, dome(r, 8, 1, P['iceL'], (1, 1, .2), sink=1), x, z)
    for o in parts:
        xf(o, (0, -0.078, 0))
    return join('tool_icepack', parts)


def xray(P):
    """Máy soi: khung tròn tím mập, tay xách hồng vòng cung, hai đèn vàng; màn là node con."""
    parts = []
    N, R = 36, 0.200
    ring = [(R * cos(2 * pi * i / N), 0, R * sin(2 * pi * i / N)) for i in range(N)]
    # tiết diện bầu dục: a theo trục Y (dày), b theo hướng kính
    parts.append(tube(ring, [(0.036, 0.0315)] * N, 9, P['purple'], closed=True, ref=(0, 1, 0)))
    parts.append(tube([(0.173 * p[0] / R, -0.018, 0.173 * p[2] / R) for p in ring], [(0.010, 0.0075)] * N, 4, P['silver'], closed=True, ref=(0, 1, 0)))
    back = flat_disc(0.18, P['purpleD'], 20)
    parts.append(xf(back, (0, 0.012, 0), (0, 0, 180)))
    # tay xách
    a0 = radians(52)
    h = [(0.215 * cos(a0) * s, 0, 0.215 * sin(a0)) for s in (1, -1)]
    pts = bez(h[0], (0.150, -0.004, 0.345), (-0.150, -0.004, 0.345), h[1], 10)
    parts.append(tube(pts, [0.0225 + 0.0055 * sin(pi * i / 10) for i in range(11)], 10, P['pink'], cap=False))
    for s, p in zip((1, -1), h):
        d = Vector((s * 0.30, 0, 1)).normalized()
        parts.append(xm(lathe([(0.030, -0.010), (0.036, -0.004), (0.036, 0.016), (0.030, 0.022), (0.020, 0.023)], 16, P['silver']), frame(Vector(p) + d * 0.010, d)))
    mid = pts[5]
    for x in (-0.026, 0, 0.026):
        parts.append(tube([(mid.x + x, mid.y - 0.0225, mid.z - 0.013), (mid.x + x, mid.y - 0.0285, mid.z), (mid.x + x, mid.y - 0.0225, mid.z + 0.013)], 0.0060, 5, P['pinkL'], round_cap=1))
    # đèn vàng, nút, dấu chân ở mép dưới
    for a, m, r in ((205, 'gold', .0185), (335, 'gold', .0185), (228, 'pinkL', .011), (312, 'pinkL', .011)):
        c = (R * cos(radians(a)), -0.0335, R * sin(radians(a)))
        parts.append(xm(dome(r, 10, 2, P[m], (1, 1, .75), sink=.2), frame(c, (0, -1, 0), (0, 0, 1))))
    parts.append(xm(conform_y(paw(P['pinkL'], 0.050, 0.10, 1, 8)), frame((0, -0.0350, -R - 0.003), (0, -1, 0), (0, 0, 1))))
    for o in parts:
        xf(o, (0, -0.040, 0))
    o = join('tool_xray', parts)
    child(flat_disc(0.17, P['screen'], 48, 'screen'), o, (0, -0.062, 0))
    return o


def conform_y(o):
    """Uốn dấu chân nhỏ theo mặt cong của ống khung (bán kính nhỏ theo Y cục bộ)."""
    for v in o.data.vertices:
        v.co.z -= 9.0 * v.co.y ** 2
    o.data.update()
    return o


def wrap(P):
    """Cuộn băng bột: ống mập màu ngà, hai sọc hồng, đầu xoắn ốc, đuôi băng thả, ghim tim."""
    R, W = 0.094, 0.150
    hw = W / 2
    # thân: trục X. tạo theo Z rồi xoay
    cuts = [([(0.0, -hw + .012), (0.021, -hw + .011), (0.030, -hw), (R - 0.016, -hw)], 'gauze'),
            ([(R - 0.016, -hw), (R - 0.005, -hw + 0.004), (R, -hw + 0.014), (R, -hw + 0.026)], 'gauze'),
            ([(R, -hw + 0.026), (R + 0.0008, -hw + 0.030), (R + 0.0008, -hw + 0.044), (R, -hw + 0.048)], 'stripe'),
            ([(R, -hw + 0.048), (R, hw - 0.048)], 'gauze')]
    half = []
    for pr, m in cuts:
        half.append(lathe(pr, 26, P[m]))
        if m != 'gauze' or pr[-1][1] < 0:
            half.append(xf(lathe(pr, 26, P[m]), scale=(1, 1, -1)))
    parts = [xf(o, rot=(0, 90, 0)) for o in half]
    for s in (-1, 1):                               # vòng xoắn ốc ở hai mặt đầu
        pts = []
        n = 36
        for i in range(n + 1):
            t = i / n
            a = 2 * pi * 2.5 * t + .6
            r = 0.030 + (R - 0.020 - 0.030) * t
            pts.append((s * (hw + 0.0002), r * cos(a), r * sin(a)))
        if s < 0:                                    # chỉ mặt đầu người chơi thấy
            parts.append(tube(pts, [(0.0022, 0.0032)] * (n + 1), 3, P['gauzeD'], ref=(1, 0, 0), round_cap=0))
        parts.append(xf(lathe([(0.0225, 0), (0, 0.0005)], 14, P['gauzeD']), (s * (hw - 0.0085), 0, 0), (0, s * 90, 0)))
    # đuôi băng: rời cuộn ở mặt trước, rủ xuống rồi cong ra
    c = [Vector((0, -(R - 0.0025 + 0.0007 * i) * cos(radians(a)), (R - 0.0025 + 0.0007 * i) * sin(radians(a)))) for i, a in enumerate((76, 56, 36, 16))]
    c += bez(c[-1], (0, -R * 1.07, -0.04), (0, -R * 1.02, -0.100), (0, -R * 1.55, -0.150), 6)[1:]
    nc = len(c) - 1
    xs = [(-hw, 'gauze'), (-hw + 0.026, 'stripe'), (-hw + 0.048, 'gauze'), (hw - 0.048, 'stripe'), (hw - 0.026, 'gauze'), (hw, None)]
    out = []                                         # pháp tuyến ra ngoài (về phía người chơi) ở từng lát
    for i in range(nc + 1):
        t = (c[min(i + 1, nc)] - c[max(i - 1, 0)]).normalized()
        out.append(Vector((0, t.z, -t.y)))
    h = 0.0058
    X = lambda x: Vector((x, 0, 0))
    for (x0, m), (x1, _) in zip(xs, xs[1:]):         # mặt ngoài: từng dải màu
        verts = [p + nn * h * (.55 if abs(x) == hw else 1) + X(x) for p, nn in zip(c, out) for x in (x0, x1)]
        parts.append(obj('tail', verts, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(nc)], P[m]))
    verts = [p + nn * h * k + X(x) for p, nn in zip(c, out) for x, k in ((-hw, .55), (-hw, -.55), (hw, -.55), (hw, .55))]      # mép và lưng
    faces = [(i * 4 + a, i * 4 + a + 1, i * 4 + a + 5, i * 4 + a + 4) for i in range(nc) for a in range(3)] + [(nc * 4, nc * 4 + 1, nc * 4 + 2, nc * 4 + 3)]
    parts.append(obj('tail', verts, faces, P['gauze']))
    for o in parts[-6:]:                             # cùng một chiều quay cho cả đuôi
        last = o is parts[-1]
        if o.data.polygons[0 if last else nc - 1].normal.dot(Vector((-1, 0, 0) if last else (0, -1, 0))) < 0:
            o.data.flip_normals()
    parts[-1].data.set_sharp_from_angle(angle=radians(50))
    parts.append(xf(puff(heart2d(22, 0.066), 0.017, 3, P['pink'], back=0), (0, -R * 0.965, 0.030), (76, 0, 0)))
    for o in parts:
        xf(o, rot=(0, 0, 32))
        xf(o, (0, -R - 0.012, 0), (0, -8, 0))
    return join('tool_wrap', parts)


def therm2d(rb, hw, top, n=8, zc=0.0):
    """Viền nhiệt kế: bầu tròn rb ở dưới, thân nửa rộng hw, đỉnh tròn tới top."""
    a = math.asin(hw / rb)
    out = []
    for i in range(2 * n + 1):                       # bầu: từ bên phải cổ vòng xuống sang trái
        t = pi / 2 - a - (2 * pi - 2 * a) * i / (2 * n)
        out.append((rb * cos(t), zc + rb * sin(t)))
    for i in range(n + 1):
        t = pi - pi * i / n
        out.append((hw * cos(t), top - hw + hw * sin(t)))
    return out[::-1]


def thermometer(P):
    """Nhiệt kế mập: vỏ vàng, mặt trắng, bầu đỏ có mặt cười; cột đỏ là node con `level`."""
    parts = []
    up = lambda o, y: xf(o, (0, y, 0), (90, 0, 0))
    top = 0.292
    parts.append(up(T.fat2d(therm2d(0.084, 0.055, top), 0.060, 0.026, 2, P['gold']), -0.030))
    parts.append(up(T.fat2d(therm2d(0.067, 0.039, top - 0.016), 0.016, 0.0065, 1, P['white']), -0.060))
    bulb = xf(ball(0.050, 18, 8, P['red'], (1, 1, .56)), (0, -0.066, 0), (90, 0, 0))
    parts.append(bulb)
    x, z0, L = -0.0095, 0.043, 0.190
    parts.append(tube([(x, -0.0665, z0 - 0.006), (x, -0.0665, z0 + L)], [(0.0135, 0.0040)] * 2, 10, P['track'], ref=(1, 0, 0)))
    for i, w in enumerate((.016, .011, .016, .011, .016)):
        z = 0.080 + i * 0.036
        parts.append(tube([(0.0125, -0.0675, z), (0.0125 + w, -0.0675, z)], [(0.0032, 0.0032)] * 2, 5, P['tick'], round_cap=0))
    face(P, parts, bulb, 0.008, eye=0.0098, gap=0.0195, w=0.0105, blush=True, smile=0.0024, by=-0.0135, bx=1.62, fine=False)
    stick_on(parts, bulb, dome(1, 8, 2, P['shine'], (0.0055, 0.0105, 0.002), sink=1), -0.0275, 0.0265, 0, (.8, 0, 1))
    o = join('tool_thermometer', parts)
    lv = tube([(0, 0, 0.0), (0, 0, L * .5), (0, 0, L - 0.004)], [0.0100, 0.0100, 0.0100], 10, P['red'], round_cap=2, name='level')
    for v in lv.data.vertices:                       # đáy phẳng tại gốc, lún trong bầu đỏ
        v.co.z = max(0.0, v.co.z)
    lv.data.update()
    child(lv, o, (x, -0.0700, z0))
    return o


def syrup(P):
    """Thìa siro hồng: lòng thìa hình trứng đầy siro bóng, giọt chảy ở mũi, cán tím đuôi tim."""
    A, B, D = 0.097, 0.073, 0.054
    egg = lambda x: 1 - 0.16 * max(-1, min(1, x / A)) - 0.10 * (x / A) ** 2      # bè ở mũi, thon về cán

    def shape(o):
        xf(o, scale=(A, B, D))
        for v in o.data.vertices:
            v.co.y *= egg(v.co.x)
        o.data.update()
        return o
    parts = [shape(lathe([(0, -1.0), (0.34, -0.945), (0.64, -0.77), (0.86, -0.50), (0.975, -0.18), (1.03, 0.04), (1.085, 0.12), (1.08, 0.22), (1.0, 0.25), (0.90, 0.17)], 26, P['silver']))]
    liq = shape(lathe([(0.915, 0.10), (0.89, 0.26), (0.74, 0.44), (0.44, 0.57), (0, 0.61)], 26, P['syrup']))
    parts.append(liq)
    # giọt mập vắt qua mép trước
    a = radians(-104)
    p = Vector((A * cos(a), B * sin(a) * egg(A * cos(a)), 0))
    n = Vector((cos(a) / A, sin(a) / B, 0)).normalized()
    parts.append(tube([p * .86 + Vector((0, 0, .010)), p * 1.03 + Vector((0, 0, .015)), p + n * .012 + Vector((0, 0, .001)), p + n * .010 + Vector((0, 0, -.013))],
                      [(0.012, 0.016), (0.012, 0.0165), (0.0125, 0.0155), (0.0165, 0.0175)], 12, P['syrup'], ref=n, round_cap=3))
    for x, y, sx, sy, r in ((-0.046, 0.026, .020, .0075, 34), (-0.014, 0.037, .0065, .0055, 0)):
        q, nn = T.on_surface(liq, (x, y, 1), (0, 0, -1))
        parts.append(xm(dome(1, 10, 2, P['syrupL'], (sx, sy, .002), sink=1), frame(q, nn, (0, 1, 0)) @ Matrix.Rotation(radians(r), 4, 'Z')))
    pts = bez((A * 0.93, 0, 0.000), (A + 0.030, 0, 0.004), (A + 0.050, 0, 0.042), (A + 0.115, 0, 0.046), 7)
    parts.append(tube(pts, [(0.016, 0.027), (0.0135, 0.0185), (0.0115, 0.0135), (0.0110, 0.0125), (0.0110, 0.0125), (0.0115, 0.0130), (0.0120, 0.0140), (0.0125, 0.0150)], 12, P['silver'], ref=(0, 0, 1), cap=False))
    e = Vector(pts[-1])
    g = [e + Vector((t, 0, 0)) for t in (-0.010, 0.002, 0.040, 0.085, 0.120, 0.132)]
    parts.append(tube(g, [(0.0150, 0.0175), (0.0175, 0.0215), (0.0165, 0.0205), (0.0190, 0.0255), (0.0205, 0.0290), (0.0175, 0.0240)], 12, P['purple'], ref=(0, 0, 1)))
    parts.append(xf(puff(heart2d(20, 0.044), 0.012, 3, P['gold'], back=0), e + Vector((0.106, 0, 0.0185)), (0, 0, 90)))
    for o in parts:
        xf(o, (A * 1.08, 0, 0))                      # mũi thìa về gốc
        xf(o, rot=(44, 0, 0))                        # miệng thìa ngả về người chơi để thấy siro
        xf(o, rot=(0, -7, 0))                        # cán ngang tầm má, vểnh nhẹ, để không che mắt bé
        xf(o, rot=(0, 0, -20))                       # và lùi ra khỏi mặt bé
    return join('tool_syrup', parts)


def steth_head(P):
    """Mặt nghe: đĩa bạc viền hồng, dấu chân tím như ref/3; +Y là mặt áp vào bụng."""
    R = 0.098
    parts = []
    M = Matrix.Rotation(radians(90), 4, 'X')         # Z cục bộ -> -Y (người chơi)
    disc = lathe([(0, 0.004), (0.082, 0.003), (R - .002, 0.012)], 24, P['cream2'])
    rim = lathe([(R - .006, 0.008), (R, 0.012), (R + .005, 0.021), (R + .004, 0.032), (R - .006, 0.039), (R - .014, 0.040)], 28, P['pink'])
    top = lathe([(R - .012, 0.037), (R - .020, 0.046), (R - .034, 0.052), (R - .052, 0.0545), (0, 0.0555)], 28, P['silver'])
    pw = conform(paw(P['purple'], 0.112, 0.085, 2, 10), top, (0, 0, 1))
    for o in (disc, rim, top, pw):
        parts.append(xm(o, M))
    # cuống nối lên dây
    parts.append(tube([(0, -0.026, 0.092), (0, -0.026, 0.118), (0, -0.027, 0.138)], [0.0185, 0.0175, 0.0165], 14, P['silver'], cap=False))
    parts.append(xf(lathe(arc(0.019, 0, 0.0095, -90, 90, 4), 16, P['gold']), (0, -0.027, 0.136)))
    return parts


def stethoscope(P):
    """Đầu nghe và một đoạn dây xanh uốn móc câu."""
    parts = steth_head(P)
    pts = catmull([(0, -0.027, 0.132), (0.0, -0.030, 0.185), (0.028, -0.038, 0.238), (0.082, -0.050, 0.262), (0.132, -0.060, 0.232), (0.140, -0.066, 0.172), (0.170, -0.074, 0.128), (0.215, -0.082, 0.128)], 22)
    parts.append(tube(pts, 0.0170, 10, P['blue']))
    return join('tool_stethoscope', parts)


def stethoscope_full(P):
    """Chỉ dùng cho icon: cùng đầu nghe, thêm chữ Y và hai tai nghe để nhận ra ở 56 px."""
    parts = steth_head(P)
    parts.append(tube(catmull([(0, -0.027, 0.132), (0.006, -0.028, 0.185), (0.060, -0.03, 0.235), (0.150, -0.03, 0.215), (0.205, -0.03, 0.150), (0.250, -0.03, 0.105), (0.300, -0.03, 0.125), (0.318, -0.03, 0.190)], 34), 0.0215, 12, P['blue']))
    parts.append(ball(0.033, 14, 9, P['blue'], (1.1, .8, .9), (0.318, -0.03, 0.202)))
    for s in (-1, 1):
        a = catmull([(0.318 + s * 0.010, -0.03, 0.208), (0.318 + s * 0.055, -0.03, 0.250), (0.318 + s * 0.082, -0.03, 0.320), (0.318 + s * 0.070, -0.03, 0.385), (0.318 + s * 0.030, -0.03, 0.415)], 18)
        parts.append(tube(a[:7], 0.0205, 12, P['blue']))
        parts.append(tube(a[5:], 0.0155, 10, P['silver']))
        d = (Vector(a[-1]) - Vector(a[-3])).normalized()
        parts.append(xm(ball(0.0270, 14, 9, P['pink'], (1, 1, 1.15)), frame(a[-1], d)))
    return join('tool_stethoscope', parts)


def eye_label(P, parts, body, z, k=1.0):
    """Nhãn mắt to long lanh kiểu mắt thú trong game, có ba mi cong."""
    layers = (((0.040, 0.0415), 'white', .0004, .0032, 26, 0, 0), ((0.0305, 0.0330), 'skyD', .0036, .0014, 22, 0, -0.002), ((0.0195, 0.0220), 'ink', .0050, .0012, 18, 0, -0.002),
              ((0.0098, 0.0108), 'white', .0062, .0012, 12, -0.0105, 0.0125), ((0.0045, 0.0050), 'white', .0062, .0012, 8, 0.0105, -0.0150))
    for (rx, ry), m, lift, th, n, x, y in layers:
        d = lathe([(1.0, 0), (0.94, th), (0, th * 1.15)], n, P[m])
        stick_flat(parts, body, xf(d, (x * k, y * k, 0), scale=(rx * k, ry * k, 1)), z, lift)
    lash = [(0.0405 * cos(radians(a)), 0.042 * sin(radians(a))) for a in (12, 40, 68, 96, 124, 152)]
    stick_flat(parts, body, tube([(x * k, y * k, 0) for x, y in lash], [0.0052 * k, .0050 * k, .0048 * k, .0044 * k, .0036 * k, .0024 * k], 6, P['ink'], round_cap=1), z, 0.003)
    for a, a2, r in ((14, 24, .062), (38, 44, .062), (62, 64, .060)):
        pts = [(0.040 * cos(radians(a)), 0.042 * sin(radians(a))), (r * cos(radians(a2)), r * sin(radians(a2)))]
        stick_flat(parts, body, tube([(x * k, y * k, 0) for x, y in pts], [0.0050 * k, 0.0026 * k], 5, P['ink'], round_cap=1), z, 0.003)


def stick_flat(parts, body, o, z, lift):
    """Áp chi tiết phẳng (XY, dày +Z) lên mặt trước cong của lọ quanh độ cao z, giữ nguyên bề dày."""
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons([v.co[:] for v in body.data.vertices], [p.vertices[:] for p in body.data.polygons])
    for v in o.data.vertices:
        x, y, h = v.co
        hit = bvh.ray_cast(Vector((x, -1, z + y)), Vector((0, 1, 0)))
        v.co = hit[0] + hit[1] * (h + lift) if hit[0] is not None else Vector((x, 0, z + y))
    o.data.update()
    parts.append(o)


def eyedrops(P, drop=False):
    """Lọ nhỏ mắt dốc ngược: thân cam tròn như giọt nước, vòi trong chúi xuống, nhãn con mắt."""
    parts = []
    body = lathe([(0.030, 0.082), (0.050, 0.089), (0.070, 0.107), (0.083, 0.135), (0.087, 0.168), (0.082, 0.202), (0.069, 0.230), (0.058, 0.243)], 28, P['orange'])
    parts.append(body)
    # đế lọ (nằm trên) có gờ
    parts.append(lathe([(0.055, 0.238), (0.067, 0.242), (0.071, 0.250), (0.071, 0.264), (0.063, 0.276), (0, 0.279)], 24, P['white']))
    parts.append(lathe([(0.026, 0.050), (0.036, 0.053), (0.040, 0.060), (0.040, 0.078), (0.036, 0.087), (0.028, 0.090)], 20, P['white']))
    parts.append(lathe([(0, 0.0), (0.0070, 0.001), (0.0105, 0.006), (0.0135, 0.020), (0.0225, 0.048), (0.028, 0.054)], 14, P['ice']))
    eye_label(P, parts, body, 0.163, 1.08)
    stick_on(parts, body, dome(1, 8, 2, P['shine'], (0.0070, 0.0165, 0.002), sink=1), -0.055, 0.196, 0, (.5, 0, 1))
    if drop:
        d = lathe([(0, -0.030), (0.014, -0.027), (0.0225, -0.015), (0.023, -0.002), (0.017, 0.013), (0.008, 0.028), (0, 0.038)], 18, P['drop'])
        parts.append(xf(d, (0, 0, -0.050), scale=1.15))
        parts.append(xm(dome(1, 8, 2, P['shine'], (0.0050, 0.0095, 0.002), sink=1), frame((-0.011, -0.0235, -0.050), (-.45, -1, 0.1), (0, 0, 1))))
    return join('tool_eyedrops', parts)


def magnifier(P):
    """Kính lúp: vành vàng, cán hồng chéo lên phải; mặt kính trong là node con."""
    parts = []
    N, R = 34, 0.166
    ring = [(R * cos(2 * pi * i / N), 0, R * sin(2 * pi * i / N)) for i in range(N)]
    parts.append(tube(ring, [(0.0245, 0.0205)] * N, 9, P['gold'], closed=True, ref=(0, 1, 0)))
    d = Vector((sin(radians(40)), -0.10, cos(radians(40)))).normalized()
    b = Vector((d.x, 0, d.z)).normalized() * (R + 0.014)
    parts.append(xm(lathe([(0.0175, -0.004), (0.0195, 0.0), (0.0190, 0.016), (0.0225, 0.022), (0.0295, 0.026), (0.0310, 0.034), (0.0295, 0.044), (0.022, 0.048)], 14, P['silver']), frame(b, d)))
    g = [b + d * t for t in (0.040, 0.050, 0.095, 0.145, 0.186)]
    parts.append(tube(g, [0.0255, 0.0320, 0.0310, 0.0355, 0.0370], 14, P['pink'], round_cap=3))
    for t in (0.090, 0.112, 0.134):
        parts.append(xm(lathe(arc(0.0295, 0, 0.0085, -90, 90, 2), 14, P['pinkL']), frame(b + d * t, d)))
    # vệt bóng hoạt hình nằm trên kính, sát vành trái trên
    for a0, a1, r, w in ((118, 160, 0.120, 0.0105), (169, 177, 0.120, 0.0095)):
        n = 8 if a1 - a0 > 20 else 3
        pts = [(r * cos(radians(a0 + (a1 - a0) * i / n)), -0.0055, r * sin(radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
        parts.append(tube(pts, [(0.0018, w * (0.55 + 0.45 * sin(pi * i / n))) for i in range(n + 1)], 4, P['shine'], ref=(0, 1, 0), round_cap=2))
    for o in parts:
        xf(o, (0, -0.028, 0))
    o = join('tool_magnifier', parts)
    child(flat_disc(0.150, P['glass'], 48, 'glass'), o, (0, -0.029, 0))
    return o


ALL = (cotton, ointment, icepack, xray, wrap, thermometer, syrup, stethoscope, eyedrops, magnifier)
CHILD = {'tool_xray': 'screen', 'tool_thermometer': 'level', 'tool_magnifier': 'glass'}


def build():
    P = palette()
    objs = [f(P) for f in ALL]
    for o in objs:
        while o.data.uv_layers:                      # chỉ screen và glass cần UV
            o.data.uv_layers.remove(o.data.uv_layers[0])
        weighted_normals(o)
        n = tris(o) + sum(tris(c) for c in o.children)
        if n > 2500:
            print('!! QUÁ 2500 tam giác:', o.name, n)
    return objs


def sheet(objs, path, yaw=0, pitch=8, step=0.56, cols=5, px=330):
    """Như env_tools.sheet nhưng giữ node con đi cùng."""
    rows = math.ceil(len(objs) / cols)
    show = set(objs) | {c for o in objs for c in o.children}
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = o not in show
    keep = []
    for i, o in enumerate(objs):
        keep.append((o, o.location.copy(), o.rotation_euler.copy()))
        o.rotation_euler = (radians(pitch), 0, radians(yaw))
        R3 = o.rotation_euler.to_matrix()
        pts = [R3 @ v.co for v in o.data.vertices]
        c = [(min(p[k] for p in pts) + max(p[k] for p in pts)) / 2 for k in range(3)]
        o.location = ((i % cols - (cols - 1) / 2) * step - c[0], -c[1], ((rows - 1) / 2 - i // cols) * step - c[2])
    cam = camera((0, -6, 0), (0, 0, 0), ortho=cols * step)
    cycles(48, (px * cols, px * rows))
    render(path)
    for o, l, r in keep:
        o.location, o.rotation_euler = l, r
    bpy.data.objects.remove(cam)


if __name__ == '__main__':
    reset()
    objs = build()
    check_normals(objs)
    export(os.path.join(ASSETS, 'tools_clinic.glb'), objs, uv=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'art', 'clinic_tools.blend'))
    if 'preview' in sys.argv:
        T.studio()
        sheet(objs, os.path.join(RENDERS, 'clinic_tools_front.png'))
        sheet(objs, os.path.join(RENDERS, 'clinic_tools_34.png'), yaw=42, pitch=12)
