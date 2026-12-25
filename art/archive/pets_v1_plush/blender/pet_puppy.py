"""Puppy: big floppy ears, long soft muzzle, one tan eye patch."""
import importlib
import sys

sys.path.insert(0, r'd:\Projects\PixiJS\cozy-paws-animal-spa\art\blender')
import pet_lib

importlib.reload(pet_lib)
from pet_lib import *

COAT = dict(base='#F6EEE4', second='#E3C7A6', accent='#F2B8B0', iris='#7A4C2A')


def build():
    pet = Pet('puppy', COAT, {'nose': '#33262A', 'lid': '#EFE3D4', 'lid_second': '#DDBE9A', 'brow': '#8A6A52'})

    # ---------------- head
    neck = V3(0, 0.03, 0.555)
    base = Sdf().add(ell((0, 0.04, 0.865), (0.325, 0.305, 0.295)))
    base.add2(ell((0.180, -0.080, 0.715), (0.170, 0.180, 0.145)), 0.18)
    base.add(ell((0, -0.29, 0.692), (0.128, 0.18, 0.092)), 0.12)
    base.add2(ell((0.056, -0.400, 0.688), (0.078, 0.080, 0.066)), 0.07)
    base.add(ell((0, -0.350, 0.628), (0.098, 0.100, 0.050)), 0.09)
    head = pet.eyes(base, 0.160, 0.796, 0.092)
    ez, ex = pet.eye['p'][2], pet.eye['p'][0]
    nose_c = front(head, 0, 0.734)[0][0]

    # ---------------- face (built first: the fur mask keeps clear of it)
    pet.build_eyes(head, gsize=0.27, lid_mat=('lid', 'lid_second'))
    pet.happy_eyes(head)
    pet.brows(head, dx=0.0, dz=0.056, w=0.030, r=0.0155, slope=0.006, arch=0.006)
    f = Sdf().add2(ell(nose_c + V3(0.026, -0.004, 0.010), (0.037, 0.034, 0.030)), 0.05)
    f.add(ell(nose_c + V3(0, -0.004, -0.014), (0.026, 0.030, 0.026)), 0.05)
    f.sub2(ell(nose_c + V3(0.024, -0.040, -0.006), (0.008, 0.010, 0.007)), 0.012)
    pet.nose(f, nose_c - .08, nose_c + .08, 0.0085, 260, nose_c)
    pet.mouth_shapes(head, 0.666, 0.074, r=0.0090, drop=0.026, philtrum=0.055, open_h=0.080, open_w=0.082)

    def head_mask(P, N):
        x, y, z = P.T
        # tan patch over the right eye, wavy edge
        q = np.stack([(x + 0.170) / 0.150, (z - 0.826) / 0.165, (y + 0.24) / 0.22], 1)
        a = np.arctan2(q[:, 1], q[:, 0])
        d = np.linalg.norm(q, axis=1) + 0.05 * np.sin(3 * a + 0.6)
        R = ss(1.10, 0.90, d) * (y < 0.05)
        G = blush(head, P, 0.235, 0.685)
        muz = ss(0.24, 0.10, np.linalg.norm((P - V3(0, -0.43, 0.70)) / V3(1.0, 1.4, 1), axis=1))
        A = 0.85 * pet.eye_mask(P)
        A = A * (1 - 0.72 * muz)
        A = np.minimum(A, 0.35 + 0.65 * ss(0.56, 0.68, z))
        return R, G, A

    def face_w(P):
        R = head_mask(P, None)[0]
        return pet.face_weight(P, 0.42 + 0.35 * (4 * R * (1 - R)))
    pet.add_fur('head', head, (-.48, -.62, .46), (.48, .42, 1.22), 0.017, 3500, neck, None, head_mask,
                weight=face_w, sym=True)

    # ---------------- ears: folded at the top, hanging as wide soft drops
    ear = Sdf().add(ell((0.300, 0.045, 1.020), (0.085, 0.085, 0.055), (0, 25, 0)))
    ear.add(ell((0.360, 0.005, 0.940), (0.055, 0.115, 0.115), (0, -18, 42)), 0.09)
    ear.add(ell((0.402, -0.035, 0.790), (0.052, 0.140, 0.165), (0, -6, 46)), 0.09)
    ear_p = V3(0.285, 0.045, 1.02)

    def ear_mask(P, N):
        inner = ss(0.1, 0.7, -N[:, 0]) * ss(0.98, 0.90, P[:, 2])
        return np.ones(len(P)), 0.55 * inner, 0.80 - 0.45 * inner
    pet.add_fur('ear_L', ear, (.16, -.24, .56), (.56, .22, 1.12), 0.015, 500, ear_p, 'head', ear_mask, mirror='ear_R')

    # ---------------- body
    def body_mask(P, N):
        x, y, z = P.T
        R = 0.9 * ss(0.02, 0.10, y - 0.35 * np.abs(x) + 0.05 * np.sin(9 * z)) * ss(0.02, 0.10, z)
        belly = ss(0.21, 0.10, np.linalg.norm((P - V3(0, -0.27, 0.24)) / V3(1, 1, 1.15), axis=1))
        return R, 0.16 * belly, 0.80 - 0.25 * ss(0.44, 0.54, z)
    std_body(pet, mask=body_mask)
    std_legs(pet)
    std_arms(pet)

    # ---------------- tail
    tl = Sdf().add(tube([(0.02, 0.21, 0.12), (0.17, 0.33, 0.15), (0.33, 0.35, 0.27), (0.43, 0.32, 0.45)], [0.062, 0.066, 0.064, 0.046]))
    pet.add_fur('tail', tl, (-.08, .10, .02), (.54, .46, .56), 0.015, 340, (0.02, 0.21, 0.12), None,
                lambda P, N: (ss(0.40, 0.33, P[:, 2]), 0, 0.95))

    pet.bake()

    hat_and_mouth(pet, head)
    return pet, head
