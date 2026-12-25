"""Ảnh so cùng tỉ lệ: thú bộ 3 cạnh puppy, kitten bộ 1, có màu và tô đen.
sh art/blender/run.sh pet3_compare.py turtle[,penguin]     -> art/pets_v3/renders/cmp_*.png
python art/blender/pet3_compare.py turtle[,penguin]        -> ghép thành <ids>_vs_set1.png
Thêm `--with puppy1,golden` (cho cả hai lệnh) để chọn con đứng cạnh; golden, tabby là bộ 2. Ảnh ghép tên <ids>_vs_<các con đó>.png
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
REN = os.path.join(HERE, '..', 'pets_v3', 'renders')
OLD = ('puppy1', 'kitten1')
SET2 = {'golden': 'puppy', 'tabby': 'kitten'}
if '--with' in sys.argv:
    i = sys.argv.index('--with')
    OLD = tuple(sys.argv[i + 1].split(','))
    del sys.argv[i:i + 2]


def shoot(ids):
    from pet3_kit import bpy, L
    L.stage()
    pets, strand = [], L.STRAND
    for pid in ids:
        path = os.path.join(HERE, f'pet3_{pid}.py')
        ns = {'__name__': 'pet3_' + pid, '__file__': path}
        exec(compile(open(path, encoding='utf-8').read(), path, 'exec'), ns)
        L.STRAND = strand
        pet = ns['build']()[0]
        pets.append((pid, L, pet, L.STRAND))                       # mỗi con tự chọn độ mịn của sợi lông xem trước
    import pet_lib as L1
    L.STRAND = strand
    for tag in OLD:
        two = tag in SET2
        path = os.path.join(HERE, f'pet2_{SET2[tag]}.py' if two else f'pet_{tag[:-1]}.py')
        ns = {'__name__': 'pet_' + tag}
        exec(compile(open(path, encoding='utf-8').read(), path, 'exec'), ns)
        pets.append((tag, L if two else L1, ns['build']()[0], strand))
    sc = bpy.context.scene
    ink = bpy.data.materials.new('ink')
    ink.use_nodes = True
    nt = ink.node_tree
    nt.nodes.clear()
    e, o = nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeOutputMaterial')
    e.inputs[0].default_value = (.004, .003, .004, 1)
    nt.links.new(e.outputs[0], o.inputs[0])
    bg = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND')
    for tag, lib, pet, hair in pets:
        L.STRAND = hair
        for q in pets:
            q[2].col.hide_render = q[2] is not pet
        if not getattr(pet, 'hairless', False):
            lib.shells(pet)
        pet.expression('idle')
        cam = ((0, -4.6, 1.05), (0, 0, .60), 18.5, (560, 660))
        L.render(os.path.join(REN, f'cmp_{tag}.png'), *cam)
        st, keep = bpy.data.collections['stage'], bg.inputs[0].default_value[:]
        bpy.data.objects['cyc'].hide_render = True
        bg.inputs[0].default_value = (1, 1, 1, 1)
        bg.inputs[1].default_value = 1
        sc.view_layers[0].material_override = ink
        L.render(os.path.join(REN, f'cmp_{tag}_ink.png'), *cam)
        sc.view_layers[0].material_override = None
        bg.inputs[0].default_value = keep
        bg.inputs[1].default_value = .75
        bpy.data.objects['cyc'].hide_render = False
        lib.clear_shells()


def join(ids):
    from PIL import Image
    tags = [*ids, *OLD]
    ims = [[Image.open(os.path.join(REN, f'cmp_{t}{s}.png')).convert('RGB') for t in tags] for s in ('', '_ink')]
    w, h = ims[0][0].size
    S = Image.new('RGB', (w * len(tags), h * 2), 'white')
    for r, row in enumerate(ims):
        for i, im in enumerate(row):
            S.paste(im, (i * w, r * h))
    S.save(os.path.join(REN, '_'.join(ids) + ('_vs_set1.png' if OLD == ('puppy1', 'kitten1') else '_vs_' + '_'.join(OLD) + '.png')))


if __name__ == '__main__':
    ids = sys.argv[-1].split(',')
    try:
        import bpy                                                 # noqa: F401
    except ImportError:
        join(ids)
    else:
        shoot(ids)
