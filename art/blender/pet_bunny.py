"""Bunny: tall upright ears, round low cheeks, two front teeth, big feet, puff tail."""
import importlib
import sys

sys.path.insert(0, r'd:\Projects\PixiJS\cozy-paws-animal-spa\art\blender')
import pet_lib

importlib.reload(pet_lib)
from pet_lib import *

COAT = dict(base='#FBF4F1', second='#E9D6CF', accent='#F4A9B0', iris='#3E8FD6')


def build():
    pet = Pet('bunny', COAT, {'nose': '#F08C98', 'lid': '#F3E6E1', 'brow': '#A98A80', 'mouth': '#7A4543'})

    # ---------------- head: egg with full low cheeks and a hair tuft
    neck = V3(0, 0.03, 0.555)
    base = Sdf().add(ell((0, 0.03, 0.855), (0.318, 0.290, 0.276)))
    base.add2(ell((0.185, -0.080, 0.705), (0.180, 0.180, 0.148)), 0.17)
    base.add2(ell((0.046, -0.272, 0.686), (0.078, 0.068, 0.056)), 0.10)
    base.add(ell((0, -0.255, 0.634), (0.060, 0.058, 0.038)), 0.05)
    for a, b, c, r in (((0, -0.06, 1.11), (0.01, -0.13, 1.19), (0.035, -0.19, 1.165), 0.040),
                       ((-0.03, -0.05, 1.11), (-0.045, -0.10, 1.175), (-0.075, -0.15, 1.150), 0.034),
                       ((0.03, -0.03, 1.11), (0.05, -0.07, 1.180), (0.085, -0.11, 1.165), 0.032)):
        base.add(tube([a, b, c], [r, r * 0.85, r * 0.35], 8), 0.035)
    head = pet.eyes(base, 0.150, 0.802, 0.099, sx=0.88)
    nose_c = front(head, 0, 0.728)[0][0]

    pet.build_eyes(head, iris=0.86, pupil=0.62, gsize=0.27, lashes=2)
    pet.happy_eyes(head, lashes=2)
    pet.brows(head, dz=0.048, w=0.028, r=0.0120, slope=0.006, arch=0.006)
    f = Sdf().add2(ell(nose_c + V3(0.013, -0.002, 0.006), (0.021, 0.018, 0.015)), 0.02)
    f.add(ell(nose_c + V3(0, -0.002, -0.008), (0.011, 0.015, 0.014)), 0.03)
    pet.nose(f, nose_c - .05, nose_c + .05, 0.0050, 200, nose_c)
    pet.mouth_shapes(head, 0.692, 0.056, r=0.0080, drop=0.020, philtrum=0.028, open_h=0.076, open_w=0.058, teeth=0.022, sad_dz=-0.008,
                     sad_h=0.020, sad_w=0.040)

    def head_mask(P, N):
        x, y, z = P.T
        R = 0.9 * ss(1.09, 1.14, z)
        G = blush(head, P, 0.225, 0.690, 0.090, 0.80)
        muz = ss(0.15, 0.06, np.linalg.norm((P - V3(0, -0.33, 0.68)) / V3(1.1, 1.2, 0.9), axis=1))
        A = 0.88 * pet.eye_mask(P) * (1 - 0.70 * muz)
        return R, G, np.minimum(A, 0.35 + 0.65 * ss(0.56, 0.68, z)) * (1 - 0.35 * ss(1.11, 1.16, z))
    pet.add_fur('head', head, (-.46, -.50, .46), (.46, .40, 1.26), 0.016, 3300, neck, None, head_mask, weight=pet.face_weight, sym=False)

    # ---------------- ears
    ear, inside = cup_ear([(0.115, 0.045, 1.050), (0.140, 0.040, 1.200), (0.178, 0.040, 1.420), (0.238, 0.030, 1.640)],
                          [0.062, 0.080, 0.090, 0.036], (0.25, -1, 0.0), 0.46, 0.64, 0.70, shift=0.06)

    def ear_mask(P, N):
        i = inside(P, N)
        return 0.85, 0.96 * i, 0.55 * (1 - i) + 0.03
    pet.add_fur('ear_L', ear, (.0, -.10, .94), (.36, .16, 1.72), 0.014, 590, (0.120, 0.045, 1.09), 'head', ear_mask, mirror='ear_R')

    # ---------------- body
    def body_mask(P, N):
        x, y, z = P.T
        chest = ss(0.17, 0.09, np.linalg.norm((P - V3(0, -0.17, 0.47)) / V3(1.1, 1, 0.8), axis=1))
        belly = ss(0.21, 0.10, np.linalg.norm((P - V3(0, -0.27, 0.23)) / V3(1, 1, 1.15), axis=1))
        return 0.8 * ss(0.03, 0.12, y - 0.2 * np.abs(x)), 0.12 * belly, 0.80 + 0.2 * chest - 0.30 * ss(0.50, 0.56, z)
    std_body(pet, belly=(0.285, 0.255, 0.262), chest=(0.190, 0.175, 0.22), bib=((0, -0.125, 0.455), (0.125, 0.085, 0.080)), mask=body_mask)
    std_legs(pet, foot_r=(0.112, 0.080, 0.165), fz=0.166, x=0.262, R=lambda P: 0.8 * ss(-0.36, -0.42, P[:, 1]))
    std_arms(pet, r=0.94, R=lambda P: 0.8 * ss(-0.15, -0.21, P[:, 1]))

    # ---------------- tail
    tl = Sdf().add(ell((0.03, 0.300, 0.150), (0.105, 0.095, 0.105)))
    pet.add_fur('tail', tl, (-.12, .16, .0), (.18, .44, .30), 0.016, 260, (0.02, 0.235, 0.14), None, lambda P, N: (0, 0, 1.0))
    pet.bake()
    hat_and_mouth(pet, head, 1.13, 0.05, lift=(0, -0.06, 0.065))  # clear of the forehead tuft
    return pet, head
