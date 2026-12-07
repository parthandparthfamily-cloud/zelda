"""Bhangarh-like fort city layout (present-day ruins or past intact city)."""
import bpy, math, random
from mathutils import Vector
from core import *
from sets import *
from chars import mat_cloth

G = city_ground
GATE = Vector((0, 0, 0))
PALACE = Vector((0, 140, 0))
TOMB = Vector((34, 112, 0))
TEMPLE1 = Vector((-30, 48, 0))
TEMPLE2 = Vector((32, 36, 0))
STREET_Y = (14, 84)
BOARD = Vector((7.8, -11.0, 0))


def gz(x, y):
    return G(x, y)


def in_street(x, y):
    return abs(x) < 15 and -12 < y < 92


def near(x, y, p, r):
    return (x - p.x) ** 2 + (y - p.y) ** 2 < r * r


def foundation(name, w, d, x, y, rot=0.0, mat=None, depth=6):
    """Hidden foundation block so buildings on slopes never float."""
    z = gz(x, y)
    b = box(name, (w, d, depth), (x, y, z - depth + 0.2), rot=(0, 0, rot), mat=mat or m_stone(), bevel=0.05)
    return b


class City:
    def __init__(self, era="present", region=None, detail=1.0, seed=1, terrain=True, vegetation=True,
                 houses=True, walls=True, palace=True, temples=True, street=True, gate=True, tomb=True,
                 board=True, far_houses=True, clouds=True):
        """region: optional (x0, x1, y0, y1) to restrict building placement for performance."""
        self.era = era
        self.region = region
        r = random.Random(seed)
        past = era == "past"
        self.roof_slabs = []
        self.lanterns = []

        def inreg(x, y, margin=0):
            if region is None:
                return True
            return region[0] - margin <= x <= region[1] + margin and region[2] - margin <= y <= region[3] + margin

        if terrain:
            self.near, self.far = city_terrain(detail)
        # ---------------- gate & walls
        if gate:
            self.gate = Gate("gate", (0, 0, gz(0, 0)))
            gf = foundation("gate_found", 26, 10, 0, 0)
            gf.location.z -= 0.3
        if walls:
            east = [(13, 0), (45, -3), (80, 6), (112, 30), (130, 80), (138, 140)]
            west = [(-13, 0), (-48, -2), (-82, 8), (-110, 35), (-128, 85), (-136, 140)]
            fort_wall("wallE", east, ground=G)
            fort_wall("wallW", west, ground=G)
            # inner palace enclosure wall
            pw = [(1, 120), (-40, 120), (-42, 168), (42, 168), (40, 120), (13, 120)]  # gap = palace gateway
            fort_wall("wallP", pw, height=4.5, thick=1.6, ground=G, bastions=True)
        if terrain:
            self.road = road("road", road_x, G, y0=-900, y1=-16)
            if past:   # no asphalt in the 1600s: a packed-earth track
                dirt = mat_basic("dirt_track", "#b88c5c", rough=0.95, noise=0.35, noise_scale=4, color2="#9c7448",
                                 bump=0.3, bump_scale=30)
                self.road.data.materials.clear(); self.road.data.materials.append(dirt)
            pv0 = mat_stone("forecourt", base="#cfae84", dark="#a4835e", mortar="#8e6e4e", scale=2.2, bump=0.5)
            fc = road("forecourt", lambda yy: 0.0, G, y0=-24, y1=-3, width=18, step=1.0)
            fc.data.materials.clear(); fc.data.materials.append(pv0)
        if board:
            self.board, self.board_text = asi_board("asi", (BOARD.x, BOARD.y, gz(BOARD.x, BOARD.y)), rot_z=math.radians(-18))
        # ---------------- market street
        if street:
            self.shops = []
            y = STREET_Y[0]
            k = 0
            while y < STREET_Y[1]:
                n = 4
                L = n * 3.2
                for side in (-1, 1):
                    if not inreg(-6 * side, y + L / 2, 20):
                        continue
                    if side < 0:  # west, fronts face +X
                        x0, y0, rot = -5.5, y, math.pi / 2
                    else:  # east, fronts face -X
                        x0, y0, rot = 5.5, y + L, -math.pi / 2
                    zc = gz(side * 7.5, y + L / 2)
                    s = shop_row(f"shop{k}_{side}", n=n, seed=seed + k * 3 + side, roof=past)
                    s.location = (x0, y0, zc - 0.5)
                    s.rotation_euler = (0, 0, rot)
                    foundation(f"shopf{k}{side}", 4.6, L + 0.8, side * 7.5, y + L / 2, mat=m_stone())
                    self.shops.append(s)
                    if past:
                        self._stalls(f"stall{k}{side}", side, y, L, zc, r)
                y += L + 1.2
                k += 1
            # street paving: a strip that hugs the terrain
            pv = mat_stone("paving", base="#cdb08a", dark="#a3845f", mortar="#8e6e4e", scale=2.2, bump=0.5)
            st = road("street", lambda yy: 0.0, G, y0=-14, y1=92, width=9.5, step=1.0)
            st.data.materials.clear(); st.data.materials.append(pv)
            for v in st.data.vertices:
                v.co.z += 0.02
        # ---------------- houses
        if houses:
            variants = []
            for v in range(10):
                hm = house_mesh(f"houseV{v}", w=r.uniform(5, 8), d=r.uniform(4.5, 7), h=r.uniform(3.6, 4.6), seed=seed * 50 + v,
                                roof=past, storeys=2 if v % 4 == 0 else 1)
                hm.location = (0, 0, -2000)
                hm.hide_render = True
                variants.append(hm)
            self.house_variants = variants
            self.houses = []
            for gx in range(-104, 105, 10):
                for gyi in range(0, 14):
                    gy = 8 + gyi * 9.0
                    x = gx + r.uniform(-1.5, 1.5)
                    y = gy + r.uniform(-1.5, 1.5)
                    if r.random() < 0.1:
                        continue
                    if in_street(x, y) or near(x, y, TEMPLE1, 17) or near(x, y, TEMPLE2, 15) or near(x, y, TOMB, 10):
                        continue
                    if abs(x) < 46 and y > 106:
                        continue
                    # inside walls only (rough)
                    lim = 100 + 0.25 * y
                    if abs(x) > lim:
                        continue
                    if not inreg(x, y, 15):
                        continue
                    if not far_houses and (abs(x) > 60 or y > 110):
                        continue
                    v = r.choice(variants)
                    rot = r.choice([0, math.pi / 2, math.pi, -math.pi / 2]) + r.uniform(-0.08, 0.08)
                    h = instance(v, f"house_{gx}_{gyi}", (x, y, gz(x, y) + 0.15), rot)
                    foundation(f"hf_{gx}_{gyi}", 7.0, 7.0, x, y, rot, depth=5)
                    self.houses.append(h)
        # ---------------- temples
        if temples:
            for i, p in enumerate((TEMPLE1, TEMPLE2)):
                if not inreg(p.x, p.y, 25):
                    continue
                t = temple(f"temple{i}", scale=1.0 if i == 0 else 0.8, seed=seed + i)
                t.location = (p.x, p.y, gz(p.x, p.y) + 0.0)
                t.rotation_euler = (0, 0, 0 if i == 0 else math.radians(12))
                foundation(f"tf{i}", 15, 20, p.x, p.y, depth=8)
        # ---------------- palace
        if palace:
            pz = gz(PALACE.x, PALACE.y) + 1.0
            if past:
                self.palace = Palace("palace", (PALACE.x, PALACE.y, pz), floors=[(30, 22, 5.5), (26, 18, 5.0), (22, 15, 4.5), (16, 11, 4.2)],
                                     ruined=False, seed=seed)
            else:
                self.palace = Palace("palace", (PALACE.x, PALACE.y, pz), ruined=True, seed=seed)
            foundation("palf", 40, 32, PALACE.x, PALACE.y, depth=12)
        # ---------------- tomb
        if tomb and not past:
            self.tomb = tomb_obj = globals()['tomb']("tomb", (TOMB.x, TOMB.y, gz(TOMB.x, TOMB.y) + 0.1))
            foundation("tombf", 4.9, 4.9, TOMB.x, TOMB.y, depth=4)
        # ---------------- vegetation
        if vegetation:
            def excl(x, y):
                if in_street(x, y):
                    return True
                if abs(x) < 46 and y > 106 and y < 175:
                    return True
                if near(x, y, TEMPLE1, 14) or near(x, y, TEMPLE2, 12):
                    return True
                if region and not inreg(x, y, 60):
                    return True
                return False
            scatter_vegetation("vin", int(90 * detail), (-120, 120, -10, 140), G, seed=seed + 3, exclude=excl)
            approach = lambda x, y: (abs(x - road_x(y)) < 7 and y < 2) or (-22 < x < 22 and -30 < y < 6)
            scatter_vegetation("vout", int(160 * detail), (-260, 260, -260, 320), G, seed=seed + 5,
                               exclude=lambda x, y: (-125 < x < 125 and -12 < y < 175) or approach(x, y) or excl(x, y),
                               tree_scale=(0.9, 1.6), kinds=("tree", "bush", "bush"))
            ground_scatter("gsc", (-40, 40, -80, 0), G, n=int(500 * detail), seed=seed + 9,
                           exclude=lambda x, y: abs(x - road_x(y)) < 3.5 or (-9 < x < 9 and -14 < y < 2) or (abs(x - 7.8) < 2 and abs(y + 11) < 1.5))
            # big banyan by gate outside
            bn = tree("banyan", seed=99, height=9, canopy=6.5)
            bn.location = (-16, -14, gz(-16, -14) - 0.2)
        if clouds:
            sky_clouds(14, seed=seed + 7)

    # ---------------- market stalls (past era)
    def _stalls(self, name, side, y0, L, z, r):
        cols = ["#d8352a", "#f0b21c", "#e8701d", "#7a3a14", "#c9d23a"]
        cloth = ["#d8264f", "#2f7fb5", "#f0b21c", "#3aa66b", "#e8701d"]
        for i in range(4):
            yy = y0 + 1.6 + i * 3.2
            x = side * 6.3
            # awning
            cc = r.choice(cloth)
            aw = box(f"{name}_aw{i}", (1.6, 3.0, 0.06), (x - side * 0.3, yy, z + 2.9 - 0.5), rot=(0, side * 0.3, 0),
                     mat=mat_cloth(cc, name=f"awn{cc}"), bevel=0.02)
            # spice heaps / silver pots
            for j in range(3):
                c = r.choice(cols)
                heap = lathe(f"{name}_heap{i}{j}", [(0.35, 0), (0.25, 0.2), (0.0, 0.38)], segs=24,
                             mat=mat_basic("spice" + c, c, rough=0.9, noise=0.3, noise_scale=80, bump=0.3, bump_scale=200))
                heap.location = (x - side * 0.5, yy - 0.9 + j * 0.9, z + 0.95)
                tray = cylinder(f"{name}_tray{i}{j}", r=0.42, depth=0.06, loc=(x - side * 0.5, yy - 0.9 + j * 0.9, z + 0.9),
                                mat=mat_basic("brass", "#d6a23d", rough=0.3, metal=1))
            if r.random() < 0.5:
                for j in range(3):
                    pot = lathe(f"{name}_pot{i}{j}", [(0, 0), (0.12, 0.0), (0.2, 0.12), (0.16, 0.28), (0.08, 0.32), (0.1, 0.36), (0, 0.36)],
                                segs=24, mat=mat_basic("silver", "#d9dde3", rough=0.15, metal=1.0))
                    pot.location = (x - side * 1.2, yy - 0.6 + j * 0.6, z + 0.9)
            lt = sphere(f"{name}_lamp{i}", r=0.12, mat=mat_emit("lamp", "#ffb347", 12), loc=(x - side * 0.6, yy, z + 2.5))
            self.lanterns.append(lt)
