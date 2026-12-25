"""Kitten: big pointed ears, short round face, orange cap with a white blaze, long tail, whiskers."""
import importlib
import sys

sys.path.insert(0, r'd:\Projects\PixiJS\cozy-paws-animal-spa\art\blender')
import pet_lib

importlib.reload(pet_lib)
from pet_lib import *

COAT = dict(base='#FFF6EA', second='#F2A541', accent='#F29C94', iris='#4FA85A')


def build():
    pet = Pet('kitten', COAT, {'nose': '#EE8088', 'lid': '#F6E7D6', 'lid_second': '#E9A04C', 'brow': '#9A5B2A', 'mouth': '#6B3630'})

    # ---------------- head: wide and round, tiny muzzle, cheek fluff
    neck = V3(0, 0.03, 0.555)
    base = Sdf().add(ell((0, 0.04, 0.860), (0.335, 0.300, 0.275)))
    base.add2(ell((0.205, -0.055, 0.715), (0.172, 0.185, 0.145)), 0.18)
    base.add2(ell((0.330, -0.030, 0.690), (0.075, 0.060, 0.042), (0, 24, 0)), 0.07)
    base.add2(ell((0.044, -0.268, 0.684), (0.074, 0.066, 0.052)), 0.10)
    base.add(ell((0, -0.255, 0.640), (0.058, 0.055, 0.036)), 0.05)
    head = pet.eyes(base, 0.162, 0.792, 0.099)
    nose_c = front(head, 0, 0.722)[0][0]

    pet.build_eyes(head, iris=0.86, pupil=0.62, gsize=0.27, lashes=2, lid_mat=('lid_second', 'lid_second'))
    pet.happy_eyes(head, lashes=2)
    pet.brows(head, dz=0.050, w=0.028, r=0.0125, slope=0.006, arch=0.005)
    f = Sdf().add2(ell(nose_c + V3(0.014, -0.002, 0.006), (0.021, 0.018, 0.014)), 0.03)
    f.add(ell(nose_c + V3(0, -0.002, -0.009), (0.013, 0.016, 0.014)), 0.03)
    pet.nose(f, nose_c - .05, nose_c + .05, 0.0050, 200, nose_c)
    pet.mouth_shapes(head, 0.688, 0.056, r=0.0082, drop=0.022, philtrum=0.026, open_h=0.074, open_w=0.060, sad_dz=-0.008, sad_h=0.022,
                     sad_w=0.042)

    def white(P):
        x, y, z = P.T
        w = np.interp(z, [0.60, 0.66, 0.71, 0.76, 0.84, 0.94, 1.03, 1.06], [0.30, 0.22, 0.135, 0.062, 0.050, 0.036, 0.004, -0.03])
        return ss(0.016, -0.016, np.abs(x) - w) * ss(0.02, -0.06, y)

    def head_mask(P, N):
        x, y, z = P.T
        W = np.maximum(white(P), ss(0.62, 0.585, z) * 0.9)
        G = blush(head, P, 0.245, 0.690, 0.080, 0.55)
        muz = ss(0.15, 0.06, np.linalg.norm((P - V3(0, -0.32, 0.68)) / V3(1.1, 1.2, 0.9), axis=1))
        A = 0.88 * pet.eye_mask(P) * (1 - 0.70 * muz)
        return 1 - W, G, np.minimum(A, 0.35 + 0.65 * ss(0.56, 0.68, z))

    def face_w(P):
        R = head_mask(P, None)[0]
        return pet.face_weight(P, 0.42 + 0.35 * (4 * R * (1 - R)))
    wh = Geo()
    for i, (z0, dz) in enumerate(((0.700, 0.046), (0.680, 0.004), (0.660, -0.036))):
        a = front(head, 0.185 + 0.010 * (i == 1), z0)[0][0]
        pts = catmull([a + V3(-0.01, 0.012, 0), a + V3(0.070, -0.045, dz * .45), a + V3(0.170, -0.050, dz - 0.014)], 7)
        wh.put(*sweep(pts, np.linspace(0.0036, 0.0012, 7), 3), 'whisker')
    both = Geo()
    for g in (wh, wh.mirrored()):
        for v, t, n in zip(g.V, g.T, g.N):
            both.put(v, t - t.min(), 'whisker', n)
    pet.add_fur('head', head, (-.50, -.50, .46), (.50, .42, 1.22), 0.017, 3350, neck, None, head_mask, extra=both, weight=face_w, sym=True)

    # ---------------- ears
    ear, inside = cup_ear([(0.190, 0.035, 1.040), (0.245, 0.020, 1.160), (0.300, 0.010, 1.320)], [0.128, 0.086, 0.024], (0.30, -1, 0.05),
                          0.40, 0.70, 0.75, shift=0.035)

    def ear_mask(P, N):
        i = inside(P, N)
        return 1.0, 0.96 * i, 0.55 * (1 - i) + 0.03
    pet.add_fur('ear_L', ear, (.02, -.14, .90), (.46, .18, 1.38), 0.013, 520, (0.190, 0.035, 1.06), 'head', ear_mask, mirror='ear_R')

    # ---------------- body
    def body_mask(P, N):
        x, y, z = P.T
        w = np.interp(z, [0, 0.2, 0.40, 0.60], [0.17, 0.185, 0.135, 0.12])
        W = ss(0.018, -0.018, np.abs(x) - w) * ss(0.04, -0.03, y)
        return 1 - W, 0.10 * W * ss(0.2, 0.1, np.linalg.norm(P - V3(0, -0.27, 0.24), axis=1)), 0.80 - 0.25 * ss(0.44, 0.54, z)
    std_body(pet, belly=(0.285, 0.255, 0.265), chest=(0.198, 0.18, 0.22), mask=body_mask)
    std_legs(pet, R=lambda P: ss(-0.335, -0.295, P[:, 1] + 0.02 * np.sin(30 * P[:, 2])))
    std_arms(pet, r=0.96, R=lambda P: ss(0.355, 0.390, P[:, 2] + 0.10 * (P[:, 1] + 0.17)))

    # ---------------- tail
    tl = Sdf().add(tube([(0.02, 0.21, 0.09), (0.24, 0.34, 0.09), (0.44, 0.31, 0.24), (0.435, 0.27, 0.46), (0.51, 0.25, 0.62)],
                        [0.050, 0.052, 0.052, 0.050, 0.042], 24))
    pet.add_fur('tail', tl, (-.08, .10, .0), (.62, .46, .72), 0.015, 380, (0.02, 0.21, 0.09), None,
                lambda P, N: (1 - ss(0.53, 0.57, P[:, 2]), 0, 0.85))
    pet.bake()
    hat_and_mouth(pet, head)
    return pet, head
