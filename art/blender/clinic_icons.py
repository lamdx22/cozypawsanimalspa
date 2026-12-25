"""Icon 256x256 cho 10 dụng cụ phòng khám và bàn chải cọ (scrubber, dựng trong env_tools.py), cùng đèn và cỡ với env_icons.py.
sh art/blender/run.sh clinic_icons.py [tên...]   -> art/renders/icon/<tên>.png (512)
python art/blender/clinic_icons.py               -> nén sang src/assets/icons/<tên>.webp, ghép art/renders/clinic_icons.png
"""
import sys, os
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, H)
NAMES = ['cotton', 'ointment', 'icepack', 'xray', 'wrap', 'thermometer', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'scrubber']
# (quay quanh trục đứng, ngửa, xoay trong mặt ảnh) theo độ, như env_icons
POSE = {
    'cotton': (12, -22, 40), 'ointment': (-24, -16, 24), 'icepack': (-14, 10, -8), 'xray': (-16, 8, 8), 'wrap': (4, 14, 0), 'thermometer': (-22, 8, 24),
    'syrup': (10, 14, -36), 'stethoscope': (0, 6, 14), 'eyedrops': (-16, 6, 20), 'magnifier': (12, 6, 0), 'scrubber': (-16, -16, -6),
}


def shoot():
    from env_lib import reset, xf, xm, join, dup, weighted_normals, world, area, cycles, camera, render, rgb, RENDERS, radians, Matrix, Vector, bpy, select_only
    import clinic_tools as C
    import clinic_props as W
    import env_tools as E
    reset()
    P = C.palette()
    only = [a for a in sys.argv if a in POSE] or NAMES
    objs = {}
    for n in only:
        o = C.stethoscope_full(P) if n == 'stethoscope' else C.eyedrops(P, True) if n == 'eyedrops' else E.scrubber(P) if n == 'scrubber' else getattr(C, n)(P)
        kids = list(o.children)
        for c in kids:                               # gộp node con vào một lưới để xoay chung
            c.parent = None
            if c.name.startswith('level'):
                xf(c, scale=(1, 1, .74))
            xf(c, c.location)
            c.location = (0, 0, 0)
        for q in [o] + kids:
            weighted_normals(q)
            if n == 'wrap':                          # đuôi băng ghép dải, làm mịn sẽ hở mép
                continue
            md = q.modifiers.new('sub', 'SUBSURF')
            md.levels = md.render_levels = 1
            select_only([q])
            bpy.ops.object.modifier_apply(modifier=md.name)
        extra = []
        if n == 'xray':                              # xương nứt hiện trong màn
            b = W.bone_icon(W.M())
            extra.append(xf(b, (0, -0.072, 0), (0, 32, 0), (.92, .45, .86)))
        objs[n] = join(n, [o] + kids + extra)
    for m in bpy.data.materials:
        b = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if b and not any(k in m.name for k in ('cotton', 'gauze', 'glass', 'bone')):
            b.inputs['Coat Weight'].default_value = .55
            b.inputs['Coat Roughness'].default_value = .10
    set_color = lambda m, k, v: setattr(bpy.data.materials[m].node_tree.nodes['Principled BSDF'].inputs[k], 'default_value', v)
    if 'xray' in objs:
        set_color('clinic_screen', 'Base Color', (*rgb('#1a4fa8'), 1))
        set_color('bone', 'Emission Color', (*rgb('#dff4ff'), 1))
        set_color('bone', 'Emission Strength', .12)
    if 'magnifier' in objs:
        set_color('clinic_glass', 'Alpha', .62)
        set_color('clinic_glass', 'Base Color', (*rgb('#8adcff'), 1))
    world('#fff0ee', .62)
    area((-1.8, -2.6, 3.0), (0, 0, 0), 1.6, 125, '#fff6ea', 'key', 'SQUARE')
    area((2.6, -1.8, .4), (0, 0, 0), 1.6, 45, '#ffd6ea', 'fill')
    area((.8, 2.4, 2.2), (0, 0, 0), 1.4, 130, '#ffffff', 'rim')
    cycles(160, (512, 512), transparent=True)
    bpy.context.scene.render.image_settings.color_mode = 'RGBA'
    for n in only:
        o = objs[n]
        for q in objs.values():
            q.hide_render = q is not o
        yaw, pitch, roll = POSE[n]
        Rm = Matrix.Rotation(radians(roll), 4, 'Y') @ Matrix.Rotation(radians(pitch), 4, 'X') @ Matrix.Rotation(radians(yaw), 4, 'Z')
        pts = [Rm.to_3x3() @ v.co for v in o.data.vertices]
        lo = Vector([min(p[k] for p in pts) for k in range(3)])
        hi = Vector([max(p[k] for p in pts) for k in range(3)])
        s = 0.92 / max(hi.x - lo.x, hi.z - lo.z)
        o.matrix_world = Matrix.Scale(s, 4) @ Matrix.Translation(-(lo + hi) / 2) @ Rm
        cam = camera((0, -6, 0), (0, 0, 0), ortho=1.0)
        render(os.path.join(RENDERS, 'icon', n + '.png'))
        bpy.data.objects.remove(cam)


def pack():
    from PIL import Image
    src, dst = os.path.join(H, '..', 'renders', 'icon'), os.path.join(H, '..', '..', 'src', 'assets', 'icons')
    sheet = Image.new('RGB', (len(NAMES) * 200, 200 + 180), '#ffe9da')
    old = ['tweezers', 'sponge', 'shower', 'dryer', 'bandage', 'brush', 'treat']
    for i, n in enumerate(NAMES):
        im = Image.open(f'{src}/{n}.png').convert('RGBA')
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
        k = 240 / max(im.size)
        im = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')
        c = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
        c.alpha_composite(im, ((256 - im.width) // 2, (256 - im.height) // 2))
        q = 90
        while True:
            c.save(f'{dst}/{n}.webp', quality=q, method=6, alpha_quality=90)
            kb = os.path.getsize(f'{dst}/{n}.webp') / 1024
            if kb <= 13.5 or q < 40:
                break
            q -= 4
        print(f'{n:12s} {kb:5.1f} KB q{q}')
        w = Image.open(f'{dst}/{n}.webp').convert('RGBA')
        big = w.resize((190, 190), Image.LANCZOS)
        sheet.paste(big, (i * 200 + 5, 5), big)
        s = w.resize((56, 56), Image.LANCZOS)
        disc = Image.new('RGBA', (68, 68), '#fff3e6')
        sheet.paste(disc, (i * 200 + 66, 212))
        sheet.paste(s, (i * 200 + 72, 218), s)
    for i, n in enumerate(old):                      # hàng dưới: bộ cũ cùng cỡ để so
        s = Image.open(f'{dst}/{n}.webp').convert('RGBA').resize((56, 56), Image.LANCZOS)
        sheet.paste(s, (i * 200 + 72, 306), s)
    sheet.save(os.path.join(H, '..', 'renders', 'clinic_icons.png'))


if __name__ == '__main__':
    try:
        import bpy
    except ImportError:
        pack()
    else:
        shoot()
