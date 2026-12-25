"""Phòng spa nướng sẵn ánh sáng -> src/assets/room.glb (node: room, tub, tub_foam, sky).
sh art/blender/run.sh env_room.py look      dựng + chụp thẳng bằng Cycles (chỉnh dáng, ánh sáng)
sh art/blender/run.sh env_room.py bake      dựng + UV + bake + xuất GLB
Toạ độ viết theo hệ game qua G(x, y, z). Mọi vật có transform đơn vị nên toạ độ vật = toạ độ thế giới.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
from env_props import chaikin
import env_tools as T

rnd = random.Random(11)
FLOOR = -0.32
WALL_Z = -2.3
TS = 0.26                       # cạnh viên gạch tường
XL, XR = -19 * TS, 9 * TS       # -4.94 .. 2.34 (góc chéo có cửa sổ), sau đó tường phải ở 3.63
SKY_PNG = os.path.join(RENDERS, '_sky.png')

# hệ trục của tường chéo có cửa sổ: u dọc tường, v lên, n vào phòng
_c = math.sqrt(.5)
ANG = Matrix(((_c, 0, -_c, XR), (-_c, 0, -_c, -WALL_Z), (0, 1, 0, 0), (0, 0, 0, 1)))
AL = 7 * TS                     # chiều dài tường chéo
XW, ZW = XR + AL * _c, WALL_Z + AL * _c

PARTS = []                      # (obj, nhóm, hệ số texel)


def add(o, grp='room', w=1.0):
    PARTS.append((o, grp, w))
    return o


# ------------------------------------------------------------------ vật liệu
def nodes(name):
    m = mat(name)
    return m, m.node_tree, m.node_tree.nodes['Principled BSDF']


def tile_mat(name, c1, c2, grout, size, plane, mortar=0.007, rough=0.32, bump=0.25):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m, nt, b = nodes(name)
    pos = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    com = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(pos.outputs['Position'], sep.inputs[0])
    if plane == 'ang':
        d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'
        o = nt.nodes.new('ShaderNodeVectorMath'); o.operation = 'SUBTRACT'
        o.inputs[1].default_value = (XR, -WALL_Z, 0)
        nt.links.new(pos.outputs['Position'], o.inputs[0]); nt.links.new(o.outputs[0], d.inputs[0])
        d.inputs[1].default_value = (_c, -_c, 0)
        nt.links.new(d.outputs['Value'], com.inputs[0]); nt.links.new(sep.outputs[2], com.inputs[1])
    else:
        a, c = {'back': (0, 2), 'floor': (0, 1), 'side': (1, 2)}[plane]
        nt.links.new(sep.outputs[a], com.inputs[0]); nt.links.new(sep.outputs[c], com.inputs[1])
    off = nt.nodes.new('ShaderNodeVectorMath'); off.operation = 'ADD'
    off.inputs[1].default_value = (size * 40, size * 40, 0)
    nt.links.new(com.outputs[0], off.inputs[0])
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.offset = 0; br.squash = 1
    br.inputs['Color1'].default_value = (*rgb(c1), 1)
    br.inputs['Color2'].default_value = (*rgb(c2), 1)
    br.inputs['Mortar'].default_value = (*rgb(grout), 1)
    br.inputs['Scale'].default_value = 1
    br.inputs['Mortar Size'].default_value = mortar
    br.inputs['Mortar Smooth'].default_value = 0.55
    br.inputs['Brick Width'].default_value = size
    br.inputs['Row Height'].default_value = size
    nt.links.new(off.outputs[0], br.inputs['Vector'])
    nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.invert = True
    bp.inputs['Strength'].default_value = bump
    bp.inputs['Distance'].default_value = 0.01
    nt.links.new(br.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = rough
    return m


def fluffy(name, color, dark, scale=60, strength=0.7, dist=0.02):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m, nt, b = nodes(name)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 3
    g = nt.nodes.new('ShaderNodeNewGeometry')
    nt.links.new(g.outputs['Position'], n.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = 0.32; r.color_ramp.elements[0].color = (*rgb(dark), 1)
    r.color_ramp.elements[1].position = 0.62; r.color_ramp.elements[1].color = (*rgb(color), 1)
    nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
    nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.95
    b.inputs['Sheen Weight'].default_value = 0.3
    return m


def leaf_mat(name='r_leaf', dark='#76b53c', light='#c9e35f'):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m, nt, b = nodes(name)
    g = nt.nodes.new('ShaderNodeNewGeometry')
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (*rgb(dark), 1); r.color_ramp.elements[1].color = (*rgb(light), 1)
    nt.links.new(g.outputs['Random Per Island'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.38
    t = nt.nodes.new('ShaderNodeBsdfTranslucent')
    nt.links.new(r.outputs[0], t.inputs[0])
    mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.30
    out = nt.nodes['Material Output']
    nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(t.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def picture(name, path, strength=1.0):
    m, nt, b = nodes(name)
    uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'pic'
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(path)
    nt.links.new(uvn.outputs[0], tx.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = strength
    nt.links.new(tx.outputs[0], e.inputs[0])
    nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m


def mats():
    global M
    M = dict(
        wood=mat('r_wood', '#f5b875', 0.42), woodL=mat('r_wood_light', '#fdce94', 0.42), woodD=mat('r_wood_dark', '#de9a5a', 0.5),
        frame=mat('r_frame', '#f9bd66', 0.35), cream=mat('r_cream', '#ffe6d4', 0.5), gold=mat('r_gold', '#ffc957', 0.2, 0.35),
        tub=mat('r_tub', '#fcc8ba', 0.22, coat=0.5), tubIn=mat('r_tub_in', '#ffe4db', 0.25, coat=0.4), white=mat('r_white', '#fff4ec', 0.5),
        foam=mat('r_foam', '#e6e8ff', 0.4, sss=0.25), blue=mat('r_bottle_blue', '#7fb6d9', 0.25), blueD=mat('r_bottle_blue_d', '#5c93bd', 0.3),
        yellow=mat('r_bottle_yellow', '#f6c445', 0.25), lav=mat('r_lavender', '#b7a5dd', 0.35), pink=mat('r_bottle_pink', '#f77fb4', 0.22),
        coral=mat('r_bottle_coral', '#f0806f', 0.25), pinkL=mat('r_label', '#ffc4dc', 0.4), biscuit=mat('r_biscuit', '#f8d9b0', 0.6),
        biscuitD=mat('r_biscuit_d', '#c98755', 0.6), soap=mat('r_soap', '#f7bf4c', 0.65), plate=mat('r_plate', '#ffeef0', 0.25),
        terra=mat('r_terracotta', '#f4b482', 0.6), terraD=mat('r_terracotta_d', '#dd8a50', 0.6), soil=mat('r_soil', '#7a4a34', 0.9),
        towelP=fluffy('r_towel_pink', '#fdb0c6', '#f796b4', 95, 0.4, 0.012), towelPL=fluffy('r_towel_pink_l', '#ffdbe5', '#fcc6d6', 95, 0.5, 0.012),
        towelC=fluffy('r_towel_cream', '#ffd394', '#f6bd74', 95, 0.5, 0.012), towelW=fluffy('r_towel_white', '#fdeee8', '#ecd6d2', 95, 0.5, 0.012),
        towelB=fluffy('r_towel_blue', '#a8c8e4', '#8fb2d3', 95, 0.5, 0.012),
        rug=fluffy('r_rug', '#fff1ec', '#f8ddd5', 30, 0.8, 0.035), rugP=fluffy('r_rug_pink', '#fc97ac', '#f37f9a', 30, 0.8, 0.035),
        leaf=leaf_mat(), leafBig=leaf_mat('r_leaf_big', '#6bb044', '#aede5a'), stem=mat('r_stem', '#6f9a35', 0.6),
        ballW=mat('r_ball_white', '#fff3ea', 0.2, coat=0.6), ballB=mat('r_ball_blue', '#6fa4ec', 0.2, coat=0.6), ballY=mat('r_ball_yellow', '#ffc53a', 0.2, coat=0.6),
        ballR=mat('r_ball_pink', '#fb7fa5', 0.2, coat=0.6), base=mat('r_base', '#f9cdc0', 0.4),
    )


# ------------------------------------------------------------------ khối dựng phòng
def quad_grid(p, a, b, na, nb, m, name='patch'):
    """Lưới phẳng từ góc p theo hai cạnh a, b; pháp tuyến = a x b."""
    p, a, b = Vector(p), Vector(a), Vector(b)
    v = [p + a * (i / na) + b * (j / nb) for j in range(nb + 1) for i in range(na + 1)]
    f = [(j * (na + 1) + i, j * (na + 1) + i + 1, (j + 1) * (na + 1) + i + 1, (j + 1) * (na + 1) + i) for j in range(nb) for i in range(na)]
    return obj(name, v, f, m, smooth=False)


def patch(x0, x1, y0, y1, m, w, step=0.52):
    """Mảng tường sau (toạ độ game), quay về +Z game."""
    add(quad_grid(G(x0, y0, WALL_Z), (x1 - x0, 0, 0), (0, 0, y1 - y0), max(1, round((x1 - x0) / step)), max(1, round((y1 - y0) / step)), m), 'room', w)


def shell():
    wall = tile_mat('r_wall', '#eebbb3', '#eab3aa', '#f8d5cc', TS, 'back')
    top = 4.2
    # tường sau: giữa nét nhất, viền thấp dần; mép mảng trùng đường ron nên không lộ chỗ đổi độ nét
    patch(-5 * TS, 5 * TS, 0, 10 * TS, wall, 1.05)
    patch(-13 * TS, -5 * TS, 0, 10 * TS, wall, 0.95)
    patch(XL, -13 * TS, 0, 10 * TS, wall, 0.7)
    patch(5 * TS, XR, 0, 10 * TS, wall, 1.0)
    patch(XL, XR, 10 * TS, top, wall, 0.45, 0.8)
    patch(XL, XR, FLOOR, 0, wall, 0.5, 0.8)
    # tường chéo có cửa sổ
    wa = tile_mat('r_wall_ang', '#eebbb3', '#eab3aa', '#f8d5cc', TS, 'ang')
    u0, u1, v0, v1 = 0.25, 1.33, 0.95, 2.95

    def q(a, b, c, d, m, w, st=0.5):
        o = quad_grid((a, c, 0), (b - a, 0, 0), (0, d - c, 0), max(1, round((b - a) / st)), max(1, round((d - c) / st)), m)
        return add(xm(o, ANG), 'room', w)
    q(0, u0, FLOOR, 2.6, wa, 0.8)
    q(u1, AL, FLOOR, 2.6, wa, 0.8)
    q(u0, u1, FLOOR, v0, wa, 0.9)
    q(0, u0, 2.6, top, wa, 0.4, 1); q(u1, AL, 2.6, top, wa, 0.4, 1); q(u0, u1, v1, top, wa, 0.4, 1)
    # hốc cửa sổ và viền kem
    D = 0.22
    for p, a, b in (((u0, v0, -D), (0, 0, D), (0, v1 - v0, 0)), ((u1, v0, 0), (0, 0, -D), (0, v1 - v0, 0)),
                    ((u0, v0, 0), (u1 - u0, 0, 0), (0, 0, -D)), ((u0, v1, -D), (u1 - u0, 0, 0), (0, 0, D))):
        add(xm(quad_grid(p, a, b, 1, 1, M['cream']), ANG), 'room', 0.6)
    for cx, cy, sx, sy in ((u0 - 0.045, (v0 + v1) / 2, 0.13, v1 - v0 + 0.1), (u1 + 0.045, (v0 + v1) / 2, 0.13, v1 - v0 + 0.1), ((u0 + u1) / 2, v1 + 0.045, u1 - u0 + 0.22, 0.13)):
        add(xm(xf(rbox((sx, sy, 0.07), 0.025, 2, M['cream']), (cx, cy, 0.03)), ANG), 'room', 0.7)
    add(xm(xf(rbox((u1 - u0 + 0.30, 0.065, 0.36), 0.026, 2, M['cream']), ((u0 + u1) / 2, v0 - 0.02, -0.02)), ANG), 'room', 0.9)
    # khung gỗ và đố
    w_, h_ = u1 - u0, v1 - v0
    cx, cy, wz = (u0 + u1) / 2, (v0 + v1) / 2, -0.13
    for x, y, sx, sy in ((u0 + 0.045, cy, 0.09, h_), (u1 - 0.045, cy, 0.09, h_), (cx, v0 + 0.055, w_, 0.09), (cx, v1 - 0.045, w_, 0.09)):
        add(xm(xf(rbox((sx, sy, 0.09), 0.022, 2, M['frame']), (x, y, wz)), ANG), 'room', 0.9)
    add(xm(xf(rbox((0.055, h_, 0.055), 0.016, 1, M['frame']), (cx, cy, wz)), ANG), 'room', 0.9)
    for k in (1, 2):
        add(xm(xf(rbox((w_, 0.055, 0.055), 0.016, 1, M['frame']), (cx, v0 + 0.06 + (h_ - .06) * k / 3, wz)), ANG), 'room', 0.9)
    # trời sau cửa sổ
    sk = quad_grid((-1.3, 0.2, -1.25), (4.0, 0, 0), (0, 3.6, 0), 10, 9, None, 'sky')
    pic = sk.data.uv_layers.new(name='pic')
    for lp in sk.data.loops:
        c = sk.data.vertices[lp.vertex_index].co
        pic.data[lp.index].uv = ((c.x + 1.3) / 4.0, (c.y - 0.2) / 3.6)
    sk.data.materials.append(picture('r_sky', SKY_PNG))
    sk.visible_diffuse = False
    sk.visible_shadow = False
    add(xm(sk, ANG), 'sky', 0.75)
    # tường phải, tường trái: chỉ lộ ở mép khi camera lùi xa
    ws = tile_mat('r_wall_side', '#eebbb3', '#eab3aa', '#f8d5cc', TS, 'side')
    add(quad_grid(G(XW, FLOOR, ZW), (0, -(5.0 - ZW), 0), (0, 0, top - FLOOR), 6, 4, ws), 'room', 0.28)
    add(quad_grid(G(XL, FLOOR, 5.0), (0, 5.0 - WALL_Z, 0), (0, 0, top - FLOOR), 6, 4, ws), 'room', 0.28)
    # len chân tường
    add(xf(rbox((XR - XL, 0.05, 0.13), 0.02, 1, M['base']), ((XL + XR) / 2, -WALL_Z - 0.02, FLOOR + 0.06)), 'room', 0.35)
    add(xm(xf(rbox((AL, 0.13, 0.05), 0.02, 1, M['base']), (AL / 2, FLOOR + 0.06, 0.02)), ANG), 'room', 0.35)
    # sàn: viên to hơn
    fl = tile_mat('r_floor', '#f3bca6', '#eeb29b', '#fbdccd', 0.52, 'floor', 0.009, 0.24, 0.3)
    F = 0.52

    def floor(x0, x1, z0, z1, w, st=0.52):
        add(quad_grid(G(x0, FLOOR, z1), (x1 - x0, 0, 0), (0, z1 - z0, 0), max(1, round((x1 - x0) / st)), max(1, round((z1 - z0) / st)), fl), 'room', w)
    floor(-3 * F, 3 * F, 0, 5 * F, 1.0)
    floor(-3 * F, 3 * F, -4.5 * F, 0, 0.75)
    floor(-7 * F, -3 * F, -4.5 * F, 5 * F, 0.8)
    floor(3 * F, 7 * F, -4.5 * F, 5 * F, 0.8)
    floor(-9.5 * F, -7 * F, -4.5 * F, 5 * F, 0.45, 1.04)
    floor(-9.5 * F, 7 * F, 5 * F, 5.0, 0.35, 1.04)


def mirror():
    mx, my = -0.80, 1.89
    c = G(mx, my, WALL_Z + 0.03)
    fx, fy = (mx + .66) * 2.26, (my - 1.80) * 2.26      # phông giả đi theo gương
    r = 0.415
    ring = tube([(r * cos(2 * pi * i / 40), r * sin(2 * pi * i / 40), 0) for i in range(40)], (0.040, 0.050), 10, M['frame'], closed=True, ref=(0, 0, 1))
    add(xm(ring, Matrix.Translation(c + Vector((0, -0.012, 0))) @ Matrix.Rotation(radians(90), 4, 'X')), 'room', 1.2)
    gm = mat('r_mirror', '#f1eeee', 0.03, 1.0)
    g = lathe([(r, 0.0), (r * 0.5, 0.0008), (0, 0.001)], 40, gm)
    add(xm(g, Matrix.Translation(c + Vector((0, -0.006, 0))) @ Matrix.Rotation(radians(90), 4, 'X')), 'room', 1.0)
    # phông giả sau lưng camera, chỉ gương nhìn thấy
    def fake(o, em, st=1.0):
        m, nt, b = nodes('fake_' + o.name)
        e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*rgb(em), 1); e.inputs[1].default_value = st
        nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
        o.data.materials.clear(); o.data.materials.append(m)
        o.visible_diffuse = False; o.visible_shadow = False; o.visible_camera = False
        return o
    Z = 6.4
    for i, col in enumerate(('#d9ccca', '#e6d9d4', '#dccfcb', '#eadfd9', '#d8cbc8', '#e4d6d0', '#efe2da', '#e0d0ca')):
        o = quad_grid(G(-3.2 + i * 0.42 + fx, 5, Z), (0.42, 0, 0), (0, 0, -5), 1, 1, None, f'cur{i}')
        fake(o, col)
    fake(xm(quad_grid((0, 0, 0), (0.62, 0, 0), (0, 0, 1.15), 1, 1, None, 'fwin'), Matrix.Translation(G(-1.17 + fx, 2.05 + fy, Z - 0.05))), '#bfe3ea')
    for x, y, w, h in ((-0.86, 2.62, .05, 1.2), (-1.19, 2.62, .07, 1.2), (-0.86, 2.05, .7, .07), (-0.86, 2.62, .7, .05)):
        o = rbox((w, 0.03, h), 0.01, 1, None, f'fbar{x}{y}{w}')
        fake(xm(o, Matrix.Translation(G(x + fx, y + fy, Z - 0.1))), '#f2b16a')
    for i in range(16):
        o = ico(rnd.uniform(.08, .15), 2, None, name=f'fgreen{i}')
        fake(xm(o, Matrix.Translation(G(-1.0 + fx + rnd.uniform(-.30, .32), 2.12 + fy + rnd.uniform(-.14, .24), Z - 0.3))), rnd.choice(('#9cc46a', '#87b558', '#b6d57f')))


def pump(x, y, z, r, h, body, cap, label=None, pumpy=True, w=1.2):
    prof = [(0, 0), (r * 0.86, 0.0), (r, r * 0.16), (r, h * 0.60), (r * 0.93, h * 0.68), (r * 0.62, h * 0.745), (r * 0.40, h * 0.765)]
    parts = [lathe(prof, 16, body)]
    if pumpy:
        parts.append(lathe([(r * 0.44, h * 0.755), (r * 0.44, h * 0.81), (r * 0.16, h * 0.82), (r * 0.16, h * 0.90)], 10, cap))
        parts.append(xf(rbox((r * 1.25, r * 0.55, h * 0.085), h * 0.03, 2, cap), (-r * 0.22, 0, h * 0.94)))
    else:
        parts.append(lathe([(r * 0.58, h * 0.745), (r * 0.62, h * 0.77), (r * 0.60, h * 0.88), (r * 0.5, h * 0.92), (0, h * 0.925)], 14, cap))
    if label:
        lb = lathe([(r * 1.012, h * 0.20), (r * 1.012, h * 0.46)], 16, label)
        bm = bmesh.new(); bm.from_mesh(lb.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > -r * 0.55], context='FACES')
        bm.to_mesh(lb.data); bm.free()
        parts.append(lb)
    add(xm(join('pump', parts), Matrix.Translation(G(x, y, z))), 'room', w)


def leaf_at(p, d, n, L, W, m, bend=0.22, cup=0.14, nl=4):
    d = Vector(d).normalized()
    n = Vector(n)
    n = (n - d * n.dot(d)).normalized()
    x = d.cross(n)
    R = Matrix((x, d, n)).transposed().to_4x4()
    R.translation = Vector(p)
    return xm(leaf_mesh(L, W, m, bend, cup, nl), R)


def vine(pts, n, L, spread=1.0, w=1.15, m=None, start=0.0):
    """Dây leo: lá so le hai bên, ngọn lá rủ xuống, mặt lá quay về người chơi."""
    parts = [tube(pts, 0.0075, 5, M['stem'], round_cap=0)]
    for i in range(n):
        t = start + (1 - start) * (i + 0.5) / n
        k = t * (len(pts) - 1)
        a = min(int(k), len(pts) - 2)
        p = Vector(pts[a]).lerp(Vector(pts[a + 1]), k - a)
        s = 1 if i % 2 else -1
        d = (s * rnd.uniform(.45, .85) * spread, rnd.uniform(-.30, -.05), -rnd.uniform(.55, .9))
        nn = (s * -.15 + rnd.uniform(-.25, .25), -1, rnd.uniform(.25, .75))
        parts.append(leaf_at(p, d, nn, L * rnd.uniform(.8, 1.12), L * rnd.uniform(.66, .76), m or M['leaf']))
    e = Vector(pts[-1])
    parts.append(leaf_at(e, (rnd.uniform(-.2, .2), -.1, -1), (0, -1, .3), L * .9, L * .6, m or M['leaf']))
    add(join('vine', parts), 'room', w)


def hang(x, y0, y1, z, sway=0.05, n=7):
    ph = rnd.uniform(0, 6)
    return [G(x + sway * sin(ph + 2.4 * i / (n - 1)), y0 + (y1 - y0) * i / (n - 1), z + 0.05 * sin(i * .9)) for i in range(n)]


def plants():
    # máng cây trên cao, dây rủ xuống góc trên trái như ref/1.png
    add(xf(rbox((1.30, 0.26, 0.16), 0.03, 2, M['wood']), G(-1.16, 3.02, WALL_Z + 0.15)), 'room', 0.6)
    for x, y1, n in ((-1.70, 2.02, 9), (-1.46, 1.62, 12), (-1.26, 1.95, 10), (-1.06, 2.12, 8), (-0.84, 2.27, 7), (-0.62, 2.50, 5)):
        vine(hang(x, 2.98, y1, WALL_Z + 0.33), n, 0.165)
    # chậu treo bên phải gương
    px, py, pz = 0.13, 2.26, WALL_Z + 0.16
    add(xf(lathe([(0, -0.10), (0.075, -0.10), (0.095, -0.06), (0.118, 0.035), (0.128, 0.04), (0.128, 0.075), (0.105, 0.075), (0.09, 0.05), (0, 0.045)], 18, M['terra']), G(px, py, pz)), 'room', 1.1)
    parts = []
    for i in range(22):
        a = 2 * pi * i / 22 * 2.6
        el = rnd.uniform(.1, 1.0)
        d = (cos(a), -abs(sin(a)) * .7 - .1, el - .15)
        p = G(px + cos(a) * .05, py + .06 + el * .07, pz + .04)
        parts.append(leaf_at(p, d, (rnd.uniform(-.2, .2), -.8, .8), rnd.uniform(.12, .165), rnd.uniform(.085, .11), M['leaf']))
    add(join('bush', parts), 'room', 1.15)
    for x, y1, n in ((0.05, 2.08, 4), (0.20, 1.92, 6), (0.28, 2.12, 4)):
        vine([G(px + (x - px) * t ** .5, py + .06 + (y1 - py - .06) * t, pz + .13) for t in [i / 5 for i in range(6)]], n, 0.13, start=.12)
    # cây nhỏ trên bệ cửa sổ
    c = ANG @ Vector((0.60, 0.965, 0.05))
    add(xf(lathe([(0, 0), (0.075, 0), (0.098, 0.115), (0.106, 0.12), (0.106, 0.15), (0.088, 0.15), (0.08, 0.13), (0, 0.13)], 16, M['terra']), c), 'room', 0.95)
    parts = []
    for i in range(15):
        a = 2 * pi * i / 15 * 1.6
        el = .45 + .9 * (i / 15)
        parts.append(leaf_at(c + Vector((0, 0, .13)), (cos(a), sin(a), el), (-cos(a) * .6 - .1, -sin(a) * .6 - .5, 1), rnd.uniform(.23, .32), .085, M['leafBig'], bend=.35, cup=.2))
    add(join('sill_plant', parts), 'room', 0.95)
    # hai chậu dưới sàn, hai góc khung ngang
    for x, z, s, n in ((-1.95, 0.55, 1.0, 11), (2.18, 0.35, 0.72, 9)):
        c = G(x, FLOOR, z)
        add(xf(lathe([(0, 0), (0.135, 0), (0.175, 0.20), (0.195, 0.205), (0.195, 0.265), (0.165, 0.265), (0.155, 0.23), (0, 0.23)], 20, M['terra']), c, scale=s), 'room', 0.9)
        parts = []
        for i in range(n):
            a = 2 * pi * i / n * 2.4 + .4
            el = .55 + 1.5 * (i / n)
            parts.append(leaf_at(c + Vector((cos(a) * .04, sin(a) * .04, .22)) * s, (cos(a), sin(a), el), (-cos(a) * .8, -sin(a) * .8 - .3, 1), rnd.uniform(.42, .56) * s, .20 * s, M['leafBig'], bend=.42, cup=.18, nl=6))
        add(join('floor_plant', parts), 'room', 0.9)


def shelf():
    y = 1.70
    add(xf(rbox((1.26, 0.27, 0.052), 0.018, 2, M['woodL']), G(1.05, y - 0.026, WALL_Z + 0.135)), 'room', 1.1)
    z = WALL_Z + 0.14
    pump(0.56, y, z, 0.066, 0.33, M['yellow'], M['lav'], pumpy=False)
    pump(0.735, y, z + .01, 0.070, 0.37, M['pink'], M['pink'], M['pinkL'])
    pump(0.905, y, z - .02, 0.066, 0.32, M['coral'], M['coral'])
    # bánh xốp hình chân thú dựng trên kệ
    p = [fat2d_paw(0.27, 0.06, M['biscuit'])]
    p.append(xf(paw(M['biscuitD'], 0.185, 0.05, 2, 10), (0, -0.004, 0.030)))
    add(xm(join('paw_soap', p), Matrix.Translation(G(1.085, y + 0.118, z + .03)) @ Matrix.Rotation(radians(-10), 4, 'Z') @ Matrix.Rotation(radians(84), 4, 'X')), 'room', 1.15)
    # khăn cuộn
    for x, yy, m in ((1.33, 0.062, M['towelW']), (1.46, 0.062, M['towelP']), (1.395, 0.170, M['towelC'])):
        roll = [xm(lathe([(0, -.115), (.045, -.118), (.060, -.105), (.063, -.09), (.063, .09), (.060, .105), (.045, .118), (0, .115)], 14, m), Matrix.Rotation(radians(90), 4, 'X'))]
        add(xf(roll[0], G(x, y + yy, z + .01)), 'room', 0.9)


def fat2d_paw(size, depth, m):
    """Khối xốp viền hình chân thú (đệm to + bốn ngón) liền một mảnh."""
    s = size
    parts = [xf(puff(ellipse2d(.46 * s, .36 * s, 20), depth * .6, 3, m), (0, -.10 * s, 0))]
    for x, y in ((-.36, .12), (-.14, .32), (.14, .32), (.36, .12)):
        parts.append(xf(puff(ellipse2d(.175 * s, .20 * s, 14), depth * .55, 3, m), (x * s, y * s, 0)))
    return join('paw_block', parts)


def cabinet():
    x0, x1, zf, zb = -3.05, -0.84, -1.70, WALL_Z + 0.02
    top = 0.60
    cx, w = (x0 + x1) / 2, x1 - x0
    cz, d = (zf + zb) / 2, zf - zb
    add(xf(rbox((w + 0.06, d + 0.05, 0.055), 0.02, 2, M['woodL']), G(cx, top - 0.027, cz + .01)), 'room', 1.0)
    add(xf(rbox((w, d, 0.30), 0.02, 2, M['wood']), G(cx, top - 0.20, cz)), 'room', 1.0)
    add(xf(rbox((w, d, 0.045), 0.015, 1, M['wood']), G(cx, -0.13, cz)), 'room', 0.9)
    add(xf(rbox((w - .1, 0.03, 0.50), 0.005, 1, M['woodD']), G(cx, 0.10, zb + .02)), 'room', 0.6)
    for x in (x0 + 0.05, cx, x1 - 0.05):
        for z in (zf - 0.05, zb + 0.06):
            add(xf(rbox((0.085, 0.085, 0.76), 0.022, 2, M['wood']), G(x, 0.06, z)), 'room', 0.9)
    n = 3
    dw = (w - .06) / n
    for i in range(n):
        x = x0 + .03 + dw * (i + .5)
        add(xf(rbox((dw - 0.05, 0.03, 0.215), 0.014, 2, M['woodL']), G(x, top - 0.195, zf + .008)), 'room', 1.0)
        add(xf(ball(0.034, 12, 8, M['gold'], (1, .8, 1)), G(x, top - 0.195, zf + .045)), 'room', 1.0)
    # khăn gấp ở ngăn dưới
    for x, cols in ((-1.17, 'WBW'), (-1.62, 'PWP'), (-2.35, 'BWB'), (-2.75, 'CPC')):
        for k, c in enumerate(cols):
            add(xf(rbox((0.36 - .012 * k, 0.36, 0.088), 0.038, 3, M['towel' + c]), G(x + rnd.uniform(-.01, .01), -0.062 + k * 0.088, zf - .20)), 'room', 0.8)
    # đồ trên mặt tủ
    pump(-1.02, top, -1.95, 0.082, 0.40, M['blue'], M['blueD'])
    add(xf(lathe([(0, 0.0), (0.14, 0.0), (0.215, 0.024), (0.215, 0.032), (0.14, 0.018), (0, 0.014)], 24, M['plate']), G(-1.43, top, -1.96)), 'room', 1.0)
    for x, y, z, r, rx in ((-1.52, .075, -1.94, .062, 82), (-1.385, .052, -1.92, .075, 0), (-1.34, .048, -2.02, .07, 0), (-1.39, .125, -1.96, .068, 12)):
        s = superb(r, M['soap'])
        add(xf(s, G(x, top + y, z), (0, rx, rnd.uniform(0, 60))), 'room', 1.0)
    pump(-2.02, top, -2.0, 0.07, 0.34, M['pink'], M['white'], M['pinkL'], w=1.0)
    pump(-2.20, top, -1.94, 0.062, 0.28, M['yellow'], M['white'], pumpy=False, w=1.0)
    for k, c in enumerate('PWC'):
        add(xf(rbox((0.38 - .015 * k, 0.32, 0.085), 0.038, 3, M['towel' + c]), G(-2.68, top + 0.044 + k * 0.084, -1.98)), 'room', 0.9)


def superb(r, m):
    o = T.superball(r * 1.15, r * .9, r * .72, 0.75, 14, 8, m)
    for v in o.data.vertices:
        v.co += noise.noise_vector(v.co * 18) * r * .10
    return o


def wall_picture():
    c = G(-2.02, 1.74, WALL_Z + 0.03)
    parts = []
    s = 0.66
    for x, y, sx, sy in ((0, s / 2, s + .08, .075), (0, -s / 2, s + .08, .075), (-s / 2, 0, .075, s + .08), (s / 2, 0, .075, s + .08)):
        parts.append(xf(rbox((sx, sy, 0.055), 0.022, 2, M['frame']), (x, y, 0)))
    parts.append(quad_grid((-s / 2, -s / 2, .008), (s, 0, 0), (0, s, 0), 1, 1, M['white']))
    parts.append(xf(paw(M['pink'], 0.36, 0.05, 2, 14), (0, -0.01, 0.009)))
    add(xm(join('picture', parts), Matrix.Translation(c) @ Matrix.Rotation(radians(90), 4, 'X')), 'room', 0.95)


def hang_towel(u, w, v_top, v_bot, m, stripe):
    """Khăn vắt trên thanh treo của tường chéo."""
    prof = [(0.052, v_bot), (0.056, v_bot + .02), (0.058, v_bot + .055), (0.058, v_bot + .085), (0.056, (v_top + v_bot) / 2), (0.060, v_top - .03), (0.050, v_top + .012), (0.028, v_top + .026), (0.008, v_top + .012), (0.002, v_top - .05), (0.0, v_bot + .12)]
    nx = 6
    v, f, mi = [], [], []
    for i in range(nx + 1):
        t = i / nx
        for z, y in prof:
            wv = 0.007 * sin(t * 9 + u * 7) * (1 - (y - v_bot) / (v_top - v_bot)) if z > .03 else 0
            v.append((u - w / 2 + w * t, y, z + wv + .02))
    k = len(prof)
    for i in range(nx):
        for j in range(k - 1):
            f.append((i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1)); mi.append(1 if j == 2 else 0)
    o = obj('towel', v, f, m)
    o.data.materials.append(stripe)
    for p, a in zip(o.data.polygons, mi):
        p.material_index = a
    select_only([o])
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = 0.022; md.offset = 0
    bpy.ops.object.modifier_apply(modifier='s')
    fix_normals(o)
    add(xm(o, ANG), 'room', 0.9)


def towels():
    r = tube([(0.12, 0.70, 0.075), (1.42, 0.70, 0.075)], 0.018, 10, M['gold'])
    parts = [r] + [ball(0.032, 10, 7, M['gold'], loc=(x, 0.70, 0.075)) for x in (0.12, 1.42)] + [tube([(x, .70, .07), (x, .70, 0)], 0.016, 8, M['gold'], round_cap=0) for x in (0.2, 1.34)]
    add(xm(join('rail', parts), ANG), 'room', 0.9)
    hang_towel(0.46, 0.40, 0.70, 0.12, M['towelP'], M['towelPL'])
    hang_towel(0.93, 0.40, 0.70, 0.06, M['towelC'], M['towelW'])


def rug():
    n, rings = 56, 9
    rx, rz = 0.80, 0.46
    c = G(0, FLOOR, 1.28)
    v, f = [(0, 0, 0.036)], []
    for k in range(1, rings + 1):
        t = k / rings
        for i in range(n):
            a = 2 * pi * i / n
            r = t * (1 + .012 * sin(a * 17) + .010 * sin(a * 29 + 1)) if k >= rings - 1 else t
            z = 0.036 * (1 - max(0, (t - .82) / .18) ** 2.2)
            z += (noise.noise(Vector((cos(a) * r * 9, sin(a) * r * 6, 3))) * .010) if k < rings else 0
            v.append((rx * r * cos(a), rz * r * sin(a), max(z, 0.002)))
    for i in range(n):
        j = (i + 1) % n
        f.append((0, 1 + i, 1 + j))
        for k in range(rings - 1):
            f.append((1 + k * n + i, 1 + (k + 1) * n + i, 1 + (k + 1) * n + j, 1 + k * n + j))
    o = obj('rug', v, f, M['rug'])
    p = xf(paw(M['rugP'], 0.92, 0.010, 2, 18), (0, -.01, 0), scale=(1, .66, 1))
    conform(p, o)
    xf(p, (0, 0, .003))
    add(xf(join('rug', [o, p]), c), 'room', 1.25)


def beach_ball():
    r = 0.245
    o = ball(r, 24, 16)
    cols = [M['ballW'], M['ballB'], M['ballW'], M['ballY'], M['ballW'], M['ballR']]
    for m in cols[1::2] + [M['ballW']]:
        pass
    ms = [M['ballW'], M['ballB'], M['ballY'], M['ballR']]
    for m in ms:
        o.data.materials.append(m)
    for p in o.data.polygons:
        a = math.atan2(p.center.y, p.center.x) % (2 * pi)
        k = int(a / (2 * pi) * 6)
        p.material_index = [0, 1, 0, 2, 0, 3][k]
    cap = lathe([(0.050, r * .984), (0, r * 1.012)], 14, M['ballW'])
    o = join('beach_ball', [o, cap])
    o['uvmode'] = 'round'
    add(xf(o, G(1.72, FLOOR + r, 0.30), (38, 14, 18)), 'room', 1.0)


# ------------------------------------------------------------------ bồn
A, B = 0.95, 0.675              # bán trục miệng bồn (mép ngoài)
LIP = 0.046
RIM_Y = 0.15


def oval(a, b, t, e=2.35):
    c, s = cos(t), sin(t)
    return a * math.copysign(abs(c) ** (2 / e), c), b * math.copysign(abs(s) ** (2 / e), s)


def tub_profile():
    """[(lùi vào so với mép ngoài, y, 'out'|'in')] từ đáy ngoài, qua miệng, xuống đáy trong."""
    yc = RIM_Y - LIP
    out = [(0.62, -0.292), (0.40, -0.292), (0.27, -0.283), (0.185, -0.250), (0.130, -0.195), (0.095, -0.12), (0.075, -0.03), (0.062, 0.045), (0.056, 0.075)]
    lip = [(LIP - LIP * cos(radians(a)), yc + LIP * sin(radians(a))) for a in (-52, -22, 10, 42, 74, 106, 138, 170)]
    ins = [(0.100, 0.085), (0.108, 0.050), (0.124, 0.020), (0.165, 0.004), (0.24, 0.0), (0.42, 0.0), (0.60, 0.0)]
    return out + lip + ins, len(out) - 1, len(out) + len(lip) - 1


def tub_surf(t, prof):
    x, y = oval(A - prof[0], max(0.02, B - prof[0]), t)
    return Vector((x, y, prof[1]))


def tub():
    prof, i_out, i_in = tub_profile()
    n = 72
    v, f, mi = [], [], []
    for p in prof:
        for i in range(n):
            v.append(tub_surf(2 * pi * i / n, p))
    for k in range(len(prof) - 1):
        for i in range(n):
            j = (i + 1) % n
            f.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
            mi.append(1 if k >= i_in - 1 else 0)
    v += [(0, 0, prof[0][1]), (0, 0, prof[-1][1])]
    L = (len(prof) - 1) * n
    for i in range(n):
        j = (i + 1) % n
        f.append((len(v) - 2, j, i)); mi.append(0)
        f.append((L + i, L + j, len(v) - 1)); mi.append(1)
    o = fix_normals(obj('tub', v, f, M['tub']))
    o.data.materials.append(M['tubIn'])
    for p, m in zip(o.data.polygons, mi):
        p.material_index = m
    ring = [tub_surf(2 * pi * i / n, prof[i_out + 3]) for i in range(n + 1)]
    U = [0.0]
    for a, b in zip(ring, ring[1:]):
        U.append(U[-1] + (b - a).length)
    V = [0.0]
    for a, b in zip(prof, prof[1:]):
        V.append(V[-1] + math.hypot(a[0] - b[0], a[1] - b[1]))
    raw = o.data.uv_layers.new(name='strip')
    flat = len(prof) - 4                    # từ đây là đáy trong phẳng: chiếu thẳng từ trên
    for p in o.data.polygons:
        k = min(vi // n for vi in p.vertices)
        side = 0 if p.center.y < 0 else 1   # nửa trước (y Blender âm) và nửa sau
        for li in p.loop_indices:
            vi = o.data.loops[li].vertex_index
            co = o.data.vertices[vi].co
            if k >= flat or vi >= len(prof) * n:
                raw.data[li].uv = (co.x + 20, co.y + (20 if k >= flat else 40))
            else:
                r_, i = divmod(vi, n)
                if side == 0 and i == 0:
                    i = n
                raw.data[li].uv = (U[i], V[r_] + 5 * side)
    o['uvmode'] = 'strip'
    add(o, 'tub', 1.0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            b = ball(1, 16, 10, M['gold'], (0.112, 0.105, 0.108), (0, 0, 0))
            for q in b.data.vertices:
                if q.co.z < 0:
                    q.co.z *= 0.80
            c = xf(b, G(sx * 0.60, FLOOR + 0.086, sz * 0.475))
            c['uvmode'] = 'round'
            add(c, 'tub', 1.0 if sz > 0 else .5)
    faucet()
    rim_towel(prof)
    drain = lathe([(0.055, 0.001), (0.050, 0.007), (0.030, 0.008), (0, 0.004)], 16, M['gold'])
    add(xf(drain, G(0.50, 0, -.10)), 'tub', .7)


def faucet():
    bx, bz = 0.735, -0.79
    top, reach = 0.80, 0.155
    pts = [G(bx, FLOOR, bz), G(bx, 0.0, bz), G(bx, 0.35, bz), G(bx, top - .14, bz)]
    c = Vector((bx - reach, 0, 0))
    dz = 0.10
    for i in range(1, 10):
        a = pi * i / 10
        pts.append(G(bx - reach + reach * cos(a), top + reach * sin(a) - .07, bz + dz * (1 - cos(a)) / 2 * 1.0))
    pts += [G(bx - 2 * reach, top - .09, bz + dz), G(bx - 2 * reach, top - .15, bz + dz)]
    g = M['gold']
    parts = [tube(pts, 0.036, 14, g, cap=False)]
    parts.append(xf(lathe([(0.034, -.045), (0.050, -.04), (0.053, -.03), (0.053, .012), (0.044, .02), (0.036, .03)], 16, g), pts[-1] + Vector((0, 0, .02))))
    parts.append(xf(lathe([(.040, -.012), (0, -.006)], 14, M['woodD']), pts[-1] + Vector((0, 0, -.012))))
    parts.append(xf(lathe([(0.075, 0), (0.075, .02), (0.05, .035), (0.036, .04)], 18, g), G(bx, FLOOR, bz)))
    hy = 0.36
    parts.append(xf(lathe([(0.036, -.075), (0.052, -.065), (0.056, -.05), (0.056, .05), (0.052, .065), (0.036, .075)], 18, g), G(bx, hy, bz)))
    for s in (-1, 1):
        parts.append(tube([G(bx + s * .04, hy, bz), G(bx + s * .10, hy, bz)], 0.024, 10, g))
        k = G(bx + s * .122, hy, bz)
        parts.append(xf(ball(0.030, 12, 8, g), k))
        parts.append(tube([k + Vector((0, 0, -.052)), k + Vector((0, 0, .052))], 0.0125, 8, g))
        parts.append(tube([k + Vector((0, -.052, 0)), k + Vector((0, .052, 0))], 0.0125, 8, g))
        for q in ((0, 0, -.058), (0, 0, .058), (0, -.058, 0), (0, .058, 0)):
            parts.append(xf(ball(0.0175, 8, 6, g), k + Vector(q)))
    add(join('faucet', parts), 'tub', 0.95)


def rim_towel(prof):
    """Khăn hồng vắt qua miệng bồn phía trước, in dấu chân (ref/1.png)."""
    pin, i_out, i_in = tub_profile()
    seq = pin[4:i_in + 4]           # từ thân ngoài lên miệng, vào trong
    t0, t1 = radians(-69), radians(-46)
    nx = 9
    fine = []
    for a, b in zip(seq, seq[1:]):
        fine += [a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)]
    fine.append(seq[-1])
    # đoạn buông: thẳng xuống thay vì ôm theo bụng bồn
    v, f, mi = [], [], []
    k = len(fine)
    hang_in = 0.066
    for i in range(nx + 1):
        u = i / nx
        t = t0 + (t1 - t0) * u
        base = [tub_surf(t, (min(p[0], hang_in) if p[1] < 0.06 and q < k * .5 else p[0], p[1])) for q, p in enumerate(fine)]
        nrm = Vector((cos(t) / A, sin(t) / B, 0)).normalized()
        for q, p in enumerate(base):
            pr, nx_ = base[max(0, q - 1)], base[min(k - 1, q + 1)]
            tg = (nx_ - pr).normalized()
            out = Vector((-sin(t) * A, cos(t) * B, 0)).normalized().cross(tg).normalized()
            if out.dot(nrm) < 0 and q < k * .55:
                out = -out
            fold = 0.0035 * sin(u * 11) * max(0, 1 - q / (k * .4))
            v.append(p + out * (0.010 + fold))
    for i in range(nx):
        for q in range(k - 1):
            f.append((i * k + q, (i + 1) * k + q, (i + 1) * k + q + 1, i * k + q + 1)); mi.append(1 if q in (3,) else 0)
    o = obj('rim_towel', v, f, M['towelP'])
    o.data.materials.append(M['towelPL'])
    for p, a in zip(o.data.polygons, mi):
        p.material_index = a
    select_only([o])
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = 0.015; md.offset = 0
    bpy.ops.object.modifier_apply(modifier='s')
    fix_normals(o)
    c = (v[(nx // 2) * k + 7] + v[(nx // 2 + 1) * k + 7]) / 2
    n = Vector((cos((t0 + t1) / 2) / A, sin((t0 + t1) / 2) / B, 0)).normalized()
    p = paw(M['towelW'], 0.150, 0.03, 2, 12)
    xm(p, Matrix.Translation(Vector((c.x, c.y, -0.052)) - n * n.dot(Vector((c.x, c.y, 0)))) @ frame((0, 0, 0), n, (0, 0, 1)))
    conform(p, o, n)
    add(join('rim_towel', [o, p]), 'tub', 1.5)


def foam():
    """Bọt ở hai đầu và mép sau bồn; chừa trống |x| < 0.52 phía trước cho thân và bàn chân thú."""
    spots = [(-.78, .13, .12, .115), (-.69, .10, -.13, .125), (-.80, .12, -.08, .10), (-.66, .09, .27, .095), (-.77, .22, .02, .085), (-.60, .10, .02, .085),
             (-.60, .10, -.32, .10), (-.70, .19, -.18, .080), (-.87, .165, .20, .060), (-.90, .10, .27, .065), (-.90, .035, .33, .045), (-.56, .07, .16, .060), (-.60, .06, .38, .055),
             (.79, .12, .10, .11), (.70, .10, -.14, .125), (.82, .13, -.08, .095), (.67, .08, .24, .080), (.78, .22, -.03, .080), (.61, .10, -.02, .085),
             (.60, .10, -.33, .095), (.71, .20, -.20, .075), (.87, .17, .02, .055), (.57, .06, .12, .055),
             ]
    r2 = random.Random(21)
    for k in range(26):                       # hai đống bọt ở góc sau, thưa dần về giữa (sau lưng thú)
        s = -1 if k % 2 else 1
        u = .36 + .64 * ((k // 2) + r2.random()) / 13
        t = radians(-90 + s * u * 56)
        x, z = oval(A - .13, B - .13, t)
        r = r2.uniform(.045, .075) * (.55 + .75 * u)
        spots.append((x * r2.uniform(.86, 1.0), .03 + r * .5 + r2.random() * .15 * u * u, z * r2.uniform(.80, 1.0), r))
    # bọt tràn qua mép trước bên trái
    spots += [(-.77, .17, .36, .088), (-.675, .165, .445, .080), (-.595, .182, .450, .058), (-.745, .085, .475, .066), (-.655, .055, .535, .058), (-.71, -.015, .515, .050), (-.60, .125, .515, .046), (-.665, -.075, .515, .036)]
    parts = [ball(r, 14 if r > .06 else 12, 9 if r > .06 else 8, M['foam'], (1, 1, .95), G(x, y, z)) for x, y, z, r in spots]
    o = join('tub_foam', parts)
    o['uvmode'] = 'round'
    add(o, 'tub_foam', 0.95)


# ------------------------------------------------------------------ ánh sáng
SUN = Vector(G(-0.80, -0.44, -0.30)).normalized()


def beam(target, w, h, E, dist=3.0, color='#ffdda0', spread=1.4, roll=0.0):
    """Chùm nắng song song chiếu vào một chỗ định trước (thay cho cửa sổ ngoài khung hình)."""
    l = bpy.data.lights.new('beam', 'AREA')
    l.shape = 'RECTANGLE'; l.size = w; l.size_y = h
    l.spread = radians(spread)
    l.energy = E * w * h
    l.color = rgb(color)
    o = bpy.data.objects.new('beam', l)
    bpy.context.scene.collection.objects.link(o)
    o.matrix_world = Matrix.Translation(Vector(target) - SUN * dist) @ (SUN.to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(radians(roll), 3, 'Z')).to_4x4()
    o.visible_glossy = False; o.visible_camera = False
    return o


def panes(target, cols, rows, pw, ph, gap, E, dist=3.0, roll=0.0):
    """Vệt nắng có bóng đố cửa sổ: nhiều ô nhỏ cạnh nhau."""
    R = SUN.to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(radians(roll), 3, 'Z')
    for i in range(cols):
        for j in range(rows):
            off = R @ Vector(((i - (cols - 1) / 2) * (pw + gap), (j - (rows - 1) / 2) * (ph + gap), 0))
            beam(Vector(target) + off, pw, ph, E, dist, roll=roll)


def lights():
    world('#fff1f3', 0.60)
    a = area(G(-1.2, 3.6, 5.2), G(0, 0.4, 0), 3.0, 190, '#fff5f0', 'fill')
    a.visible_glossy = False
    w0 = ANG @ Vector((0.79, 1.75, 0.06))
    a = area(w0, w0 + ANG.to_3x3() @ Vector((0, -.25, 1)), 1.0, 46, '#ffe6bf', 'window')
    a.visible_glossy = False
    # nắng qua cửa sổ thật, rơi lên tường sau bên phải
    c = ANG @ Vector((0.79, 1.95, -0.2))
    beam(c, 1.3, 2.6, 13, 2.2)
    gloss_card()
    # nắng từ các ô cửa ngoài khung hình
    panes(G(1.95, FLOOR, 1.05), 2, 2, 0.26, 0.24, 0.05, 7.0, 1.9)
    panes(G(-1.70, FLOOR, 0.95), 2, 2, 0.30, 0.22, 0.05, 7.0, 4.0)
    panes(G(0.55, FLOOR, 1.62), 2, 1, 0.26, 0.20, 0.05, 4.0, 3.4)
    panes(G(-1.62, 1.06, WALL_Z), 2, 2, 0.24, 0.30, 0.05, 10.0, 5.0)
    panes(G(-3.3, 1.75, WALL_Z), 2, 2, 0.30, 0.34, 0.05, 11.0, 5.0)


def gloss_card():
    """Tấm sáng hình cửa sổ sau lưng camera, chỉ hiện trong phản chiếu: tạo đốm bóng trên men, vàng, bóng nhựa."""
    m, nt, b = nodes('r_card')
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*rgb('#fff6e6'), 1); e.inputs[1].default_value = 7
    nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
    c, t = G(3.0, 3.0, 4.2), G(0, 0.3, 0)
    R = frame(c, t - c, (0, 0, 1))
    for i in range(2):
        for j in range(3):
            o = quad_grid((-.36, -.36, 0), (.72, 0, 0), (0, .72, 0), 1, 1, m, 'card')
            xm(o, R @ Matrix.Translation(((i - .5) * .84, (j - 1) * .84, 0)))
            o.visible_diffuse = False; o.visible_shadow = False; o.visible_camera = False


def build():
    mats()
    shell(); mirror(); plants(); shelf(); cabinet(); wall_picture(); towels(); rug(); beach_ball()
    tub(); foam()
    lights()


def dummy():
    m = mat('dummy', '#f4ece4', .9)
    for r, s, p in ((.375, (1, .9, .92), (0, .80, .02)), (.31, (1, .85, 1.1), (0, .33, 0)), (.13, (1, 1.2, 1), (-.23, .13, .40)), (.13, (1, 1.2, 1), (.23, .13, .40)),
                    (.12, (1, .5, 1.3), (-.22, 1.2, 0)), (.12, (1, .5, 1.3), (.22, 1.2, 0)), (.10, (.9, .9, 1.7), (-.32, .38, .08)), (.10, (.9, .9, 1.7), (.32, .38, .08))):
        ball(r, 24, 16, m, s, G(*p))
    k = mat('dummyk', '#3a2a2a', .3)
    for x in (-.15, .15):
        ball(.05, 12, 8, k, loc=G(x, .84, .335))


CAMS = {                         # (vị trí, điểm nhìn, vfov, khung)
    'portrait': (G(0, 1.05, 4.6), G(0, .55, 0), 33.5, (540, 960)),
    'landscape': (G(0, 1.05, 4.6), G(0, .55, 0), 33.5, (960, 540)),
    'portrait_far': (G(0, 1.25, 6.44), G(0, .55, 0), 33.5, (540, 960)),
    'landscape_far': (G(0, 1.25, 6.44), G(0, .55, 0), 33.5, (960, 540)),
    'zoom_tub': (G(0, 0.75, 2.6), G(-.25, .02, 0), 34, (960, 540)),
    'zoom_ball': (G(1.2, 0.35, 2.6), G(1.55, -.05, 0), 30, (960, 540)),
    'wide_far': (G(0, 1.25, 6.44), G(0, .55, 0), 33.5, (1170, 540)),
}


def shoot(prefix, names, samples=48, **kw):
    for n in names:
        p, t, f, res = CAMS[n]
        cam = camera(p, t, f)
        cycles(samples, res, **kw)
        render(os.path.join(RENDERS, f'{prefix}_{n}.png'))
        bpy.data.objects.remove(cam)


# ------------------------------------------------------------------ trời + cây (vẽ bằng 3D rồi làm mờ)
def make_sky():
    if os.path.exists(SKY_PNG) and 'sky' not in sys.argv:
        return
    reset()
    sc = bpy.context.scene
    r = random.Random(3)
    w = world('#bfe6f7', 1.0)
    nt = w.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord'); g = nt.nodes.new('ShaderNodeSeparateXYZ')
    ra = nt.nodes.new('ShaderNodeValToRGB')
    ra.color_ramp.elements[0].color = (*rgb('#fff6d8'), 1); ra.color_ramp.elements[0].position = .30
    ra.color_ramp.elements[1].color = (*rgb('#7fcff5'), 1); ra.color_ramp.elements[1].position = .95
    nt.links.new(tc.outputs['Window'], g.inputs[0]); nt.links.new(g.outputs[1], ra.inputs[0])
    nt.links.new(ra.outputs[0], nt.nodes['Background'].inputs[0])
    ms = [mat(f's{i}', c, .9) for i, c in enumerate(('#a9cf4e', '#c4dc62', '#8dbf45', '#d8e47c'))]
    def tree(x, z, s, y, m):
        for i in range(44):
            d = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized()
            o = ico(s * r.uniform(.17, .32), 3, r.choice(m))
            for v in o.data.vertices:
                v.co += v.co.normalized() * noise.noise(v.co * 7 / s) * .10 * s
            xf(o, Vector((x, y, z)) + Vector((d.x * .62, d.y * .5, d.z * .62)) * s)
    tree(-2.6, .2, 1.7, 1.2, ms[:3]); tree(-.6, -.35, 1.5, .6, ms[1:]); tree(1.3, -.1, 1.45, 1.0, ms[:3]); tree(2.9, .55, 1.6, 1.6, ms[1:]); tree(.6, -1.5, 1.3, -.1, ms); tree(-1.7, -1.6, 1.3, -.2, ms)
    tree(2.4, -1.6, 1.3, 0, ms); tree(-3.2, -1.4, 1.2, 0, ms)
    s = sun((-.5, .6, -.8), 3.2, 4, '#fff0c0')
    cam = camera((0, -9, .4), (0, 0, .4), 22.6)
    cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 5.0; cam.data.dof.aperture_fstop = 0.22
    cam.data.lens *= .5; cam.data.dof.aperture_fstop = 0.2
    cycles(96, (640, 576))
    render(SKY_PNG)


def bake_room():
    import env_bake as E
    test = 'test' in sys.argv
    cams = [G(0, 1.05, 4.6), G(.14, 1.12, 4.6), G(-.14, .98, 4.6), G(0, 1.25, 6.44), G(0, 1.75, 5.6), G(.2, 1.9, 7.0), G(-.2, 1.2, 6.0), G(0, .85, 4.8), G(.5, 1.1, 4.0), G(-.5, 1.1, 4.0), G(0, 1.2, 3.4)]
    base = cams[0]

    def density(o, vis):
        """Mật độ texel theo cỡ trên màn hình: khung dọc giữa nét nhất, rìa khung ngang vừa, ngoài khung thấp."""
        s = a = 0
        for p, v in zip(o.data.polygons, vis):
            if not v:
                continue
            d = base - p.center
            L = d.length
            q = abs(p.center.x) / max(.5, p.center.y - base.y)
            zone = 1.0 if q < .20 else .58 if q < .56 else .36
            up = (p.center.z - 1.05) / max(.5, p.center.y - base.y)
            if up > .24 or up < -.46:
                zone *= .6
            g = min(1.6, 6.9 / L) * max(.5, min(1, p.normal.dot(d / L)) ** .5 if p.normal.dot(d) > 0 else .5) * zone
            s += g * p.area; a += p.area
        return s / a if a else 1
    cam = camera(base, G(0, .55, 0), 33.5)
    cycles(16, (540, 960))
    bvh = E.scene_bvh([o for o, _, _ in PARTS])
    sizes = (1024, 512) if test else (2048, 1024)
    outs, jpgs = [], []
    for name, groups, size, q in (('baked_room', ('room', 'sky'), sizes[0], 87), ('baked_tub', ('tub', 'tub_foam'), sizes[1], 86)):
        big, names = E.atlas([p for p in PARTS if p[1] in groups], name, bvh, cams, density, .95, 0.0022 if name == 'baked_room' else 0.0045)
        outs.append((big, names, name, size, q))
    os.makedirs(os.path.join(ROOT, 'art', 'bake'), exist_ok=True)
    final = []
    for big, names, name, size, q in outs:
        a = E.bake(big, size, 96 if test else 320, 16)
        a = E.clean(a, name)
        jpg = E.to_jpeg(E.tone(a), os.path.join(ROOT, 'art', 'bake', name + '.jpg'), q)
        final.append((big, names, name, jpg))
    objs = []
    for big, names, name, jpg in final:
        objs += E.finish(big, names, name, jpg)
    export(os.path.join(ASSETS, 'room.glb'), objs, uv=True, normals=False)
    E.compact_glb(os.path.join(ASSETS, 'room.glb'))


if __name__ == '__main__':
    make_sky()
    reset()
    build()
    check_strays(PARTS)
    print('tam giác thô', {g: sum(tris(o) for o, gg, _ in PARTS if gg == g) for g in ('room', 'tub', 'tub_foam', 'sky')})
    if 'look' in sys.argv:
        if 'dummy' in sys.argv:         # chỉ để xem bố cục; KHÔNG BAO GIỜ có mặt lúc bake
            dummy()
        names = [n for n in CAMS if n in sys.argv] or ['portrait', 'landscape']
        shoot('look', names)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'art', 'env_room.blend'))
    if 'bake' in sys.argv:
        bake_room()
    if 'check' in sys.argv or 'bake' in sys.argv:
        import env_bake
        env_bake.preview_glb(os.path.join(ASSETS, 'room.glb'), 'room', CAMS, extra=dummy if 'dummy' in sys.argv else None)
