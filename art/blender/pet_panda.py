"""Panda: round ears, tear shaped eye patches, dark limbs and shoulder band, big belly."""
import importlib
import sys

sys.path.insert(0, r'd:\Projects\PixiJS\cozy-paws-animal-spa\art\blender')
import pet_lib

importlib.reload(pet_lib)
from pet_lib import *

COAT = dict(base='#FBF7F0', second='#3A3336', accent='#F0B4B0', iris='#6B4226')


def build():
    pet = Pet('panda', COAT, {'nose': '#2E2529', 'lid': '#F1E8DC', 'lid_second': '#4A3F42', 'lash_light': '#DCC7BB', 'brow': '#6A5A58', 'pad': '#F0A3A6',
                              'lash': '#241B1E'})

    # ---------------- head: the widest of the four
    neck = V3(0, 0.03, 0.555)
    base = Sdf().add(ell((0, 0.04, 0.860), (0.350, 0.310, 0.288)))
    base.add2(ell((0.215, -0.050, 0.710), (0.178, 0.190, 0.152)), 0.18)
    base.add(ell((0, -0.275, 0.705), (0.104, 0.105, 0.074)), 0.10)
    base.add2(ell((0.040, -0.335, 0.695), (0.058, 0.056, 0.048)), 0.05)
    base.add(ell((0, -0.300, 0.638), (0.074, 0.070, 0.044)), 0.06)
    head = pet.eyes(base, 0.158, 0.790, 0.087)
    nose_c = front(head, 0, 0.732)[0][0]

    pet.build_eyes(head, iris=0.86, pupil=0.58, gsize=0.28, lid_mat=('lid_second', 'lid_second'), lash_mat='lash_light', lid_drop=14)
    pet.happy_eyes(head, mat='lash_light')
    pet.brows(head, dx=-0.012, dz=0.085, w=0.028, r=0.0140, slope=0.006, arch=0.005)
    f = Sdf().add2(ell(nose_c + V3(0.022, -0.003, 0.006), (0.031, 0.027, 0.021)), 0.04)
    f.add(ell(nose_c + V3(0, -0.003, -0.010), (0.022, 0.024, 0.020)), 0.04)
    pet.nose(f, nose_c - .07, nose_c + .07, 0.0070, 240, nose_c)
    pet.mouth_shapes(head, 0.682, 0.064, r=0.0085, drop=0.022, philtrum=0.034, open_h=0.066, open_w=0.068, sad_dz=-0.008, sad_h=0.022,
                     sad_w=0.044)

    def head_mask(P, N):
        x, y, z = P.T
        a = math.radians(33)                                   # patches lean out and down
        dx, dz = np.abs(x) - 0.176, z - 0.776
        u, v = dx * math.cos(a) + dz * math.sin(a), -dx * math.sin(a) + dz * math.cos(a)
        d = np.sqrt((u / 0.112) ** 2 + (v / 0.150) ** 2)
        R = ss(1.17, 0.86, d) * ss(0.0, -0.08, y) * ss(0.115, 0.150, np.linalg.norm((P - V3(0, -0.34, 0.69)) / V3(1, 1.2, 0.9), axis=1))
        G = blush(head, P, 0.270, 0.655, 0.075, 0.65) * (1 - R)
        muz = ss(0.17, 0.07, np.linalg.norm((P - V3(0, -0.36, 0.69)) / V3(1.05, 1.2, 0.9), axis=1))
        A = 0.88 * pet.eye_mask(P) * (1 - 0.70 * muz)
        return R, G, np.minimum(A, 0.35 + 0.65 * ss(0.56, 0.68, z))

    def face_w(P):
        R = head_mask(P, None)[0]
        return pet.face_weight(P, 0.30 + 0.70 * np.sqrt(4 * R * (1 - R)))
    pet.add_fur('head', head, (-.50, -.54, .46), (.50, .42, 1.22), 0.016, 3950, neck, None, head_mask, weight=face_w, sym=True)

    # ---------------- ears
    ear, inside = cup_ear([(0.225, 0.050, 1.030), (0.262, 0.045, 1.085), (0.290, 0.042, 1.125)], [0.090, 0.122, 0.112], (0.35, -1, 0.15),
                          0.44, 0.62, 0.80)

    def ear_mask(P, N):
        i = inside(P, N)
        return 1.0, 0.10 * i, 0.75 - 0.35 * i
    pet.add_fur('ear_L', ear, (.08, -.12, .90), (.46, .20, 1.30), 0.014, 480, (0.230, 0.050, 1.03), 'head', ear_mask, mirror='ear_R')

    # ---------------- body
    def body_mask(P, N):
        x, y, z = P.T
        belly = ss(0.21, 0.10, np.linalg.norm((P - V3(0, -0.29, 0.23)) / V3(1, 1, 1.15), axis=1))
        return ss(0.395, 0.445, z + 0.10 * np.abs(x)), 0.14 * belly, 0.80 - 0.25 * ss(0.46, 0.54, z)
    std_body(pet, tris=1720, belly=(0.318, 0.280, 0.275), chest=(0.215, 0.19, 0.225), mask=body_mask)
    std_legs(pet, foot_r=(0.118, 0.082, 0.140), x=0.276, R=lambda P: 1.0)
    std_arms(pet, r=1.06, R=lambda P: 1.0)

    # ---------------- tail
    tl = Sdf().add(ell((0.03, 0.300, 0.130), (0.085, 0.080, 0.080)))
    pet.add_fur('tail', tl, (-.12, .16, .0), (.18, .44, .28), 0.016, 220, (0.02, 0.240, 0.12), None, lambda P, N: (0, 0, 0.95))
    pet.bake()
    hat_and_mouth(pet, head)
    return pet, head
