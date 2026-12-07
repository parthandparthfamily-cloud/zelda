"""Procedural environment: terrain, fort city, gate, board, houses, bazaar, temples, palace, props, FX."""
import bpy, bmesh, math, random
from mathutils import Vector, noise
from core import *
from core import _MATS

# ------------------------------------------------------------------ palette
STONE = dict(base="#d6ab7f", dark="#a27b57", mortar="#c29a72")
STONE_GREY = dict(base="#c2a588", dark="#8d7560", mortar="#a88d72")


def m_stone():
    return mat_stone("sandstone", **STONE)


def m_stone2():
    return mat_stone("sandstone_grey", **STONE_GREY)


def m_plaster():
    return mat_stone("plaster", base="#efd2a4", dark="#c9a57a", brick=False, bump=0.15)


def m_plaster_white():
    return mat_stone("plaster_white", base="#f3e6cf", dark="#d8c2a0", brick=False, bump=0.12)


def m_rubble():
    return mat_stone("rubble", base="#c39a70", dark="#8c6845", brick=False, bump=0.6, scale=3)


def m_wood():
    return mat_basic("wood", "#7a4a26", rough=0.6, noise=0.4, noise_scale=6, color2="#4d2c14", bump=0.2, bump_scale=30)


def m_iron():
    return mat_basic("iron", "#3b3532", rough=0.45, metal=0.85, noise=0.4, noise_scale=10, color2="#5a3a26")


def m_leaf(c="#6c8f3a", c2="#46682a", name="leaf"):
    return mat_basic(name, c, rough=0.7, sss=0.15, sss_radius=(0.4, 1.0, 0.2), noise=0.5, noise_scale=3, color2=c2,
                     sheen=0.3, bump=0.25, bump_scale=12)


def m_bark():
    return mat_basic("bark", "#6b4a33", rough=0.9, noise=0.5, noise_scale=8, color2="#4a3222", bump=0.5, bump_scale=20)


def m_thatch():
    return mat_basic("thatch", "#c9a55a", rough=0.95, noise=0.5, noise_scale=30, color2="#8f7235", bump=0.6, bump_scale=80)


def m_mud():
    return mat_basic("mud", "#c08a5a", rough=0.95, noise=0.3, noise_scale=6, color2="#9b6a42", bump=0.3, bump_scale=10)


# ------------------------------------------------------------------ terrain

def heightfield(name, fn, size=(400, 400), center=(0, 0), res=(200, 200), mat=None, coll=None):
    bm = bmesh.new()
    nx, ny = res
    sx, sy = size
    verts = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            x = center[0] - sx / 2 + sx * i / nx
            y = center[1] - sy / 2 + sy * j / ny
            row.append(bm.verts.new((x, y, fn(x, y))))
        verts.append(row)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]))
    ob = mesh_from_bm(name, bm, mat or mat_terrain(), smooth=True, coll=coll)
    return ob


def fbm(x, y, scale=0.01, octaves=4, seed=0):
    v = 0.0
    a = 1.0
    f = scale
    for o in range(octaves):
        v += a * noise.noise(Vector((x * f + seed * 13.1, y * f + seed * 7.7, o * 3.3)))
        a *= 0.5
        f *= 2.0
    return v


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# City terrain: south valley (y<0) flat-ish, city slope rising north, mountains behind & to the sides.
def city_ground(x, y):
    base = 0.0
    slope = 30.0 * smoothstep(-10, 140, y)
    # palace hill crown
    crown = 6.0 * math.exp(-((x / 40) ** 2 + ((y - 135) / 30) ** 2))
    # mountains behind and on sides (Aravalli)
    back = 80.0 * smoothstep(150, 330, y) * (0.8 + 0.4 * fbm(x, y, 0.006, 3, 2))
    side = 70.0 * smoothstep(110, 260, abs(x)) * (0.7 + 0.5 * fbm(x, y, 0.008, 3, 4)) * smoothstep(-260, -80, y)
    far_south = 35.0 * smoothstep(-320, -520, y) * (0.6 + 0.6 * fbm(x, y, 0.01, 2, 9))
    bumps = 1.4 * fbm(x, y, 0.03, 3, 1)
    # flatten the road corridor south of gate
    road = math.exp(-((x - road_x(y)) / 10) ** 2) if y < 0 else 0.0
    h = base + slope + crown + back + side + far_south + bumps * (1 - 0.8 * road)
    return h


def road_x(y):
    # winding approach road (y<0)
    return 12 * math.sin(y / 45.0) * smoothstep(-5, -60, y)


def city_terrain(res_scale=1.0):
    near = heightfield("terrain_near", city_ground, size=(360, 420), center=(0, 60), res=(int(180 * res_scale), int(210 * res_scale)))
    far = heightfield("terrain_far", lambda x, y: city_ground(x, y) - 0.6, size=(2400, 2400), center=(0, 100),
                      res=(int(120 * res_scale), int(120 * res_scale)))
    # cut hole: push far terrain down where near exists (avoid z-fight) -> just lower slightly (done above)
    return near, far


# ------------------------------------------------------------------ helpers for buildings

def wall_with_openings(name, length, height, thick, openings=(), mat=None, broken=0.0, seed=0, bevel=0.05):
    """Wall along X centred at origin, base at z=0. openings: list of (x, z_base, w, h, kind)."""
    w = box(name, (length, thick, height), (0, 0, 0), mat=mat, bevel=0)
    cutters = []
    for (ox, oz, ow, oh, kind) in openings:
        if kind == 'arch':
            c = arch_cutter(name + "_c", ow, oh, thick * 3, (ox, 0, oz), pointed=True)
        elif kind == 'round':
            c = arch_cutter(name + "_c", ow, oh, thick * 3, (ox, 0, oz), pointed=False)
        else:
            c = box(name + "_c", (ow, thick * 3, oh), (ox, 0, oz), bevel=0)
        cutters.append(c)
    r = random.Random(seed)
    if broken > 0:
        n = r.randint(1, 3)
        for i in range(n):
            bw = r.uniform(0.6, 2.2)
            bh = r.uniform(0.3, broken)
            bx = r.uniform(-length / 2, length / 2)
            c = box(name + "_brk", (bw, thick * 3, bh * 2), (bx, 0, height - bh), rot=(0, r.uniform(-0.4, 0.4), 0), bevel=0)
            cutters.append(c)
    for c in cutters:
        boolean_cut(w, c)
        delete(c)
    add_bevel(w, bevel, 2)
    return w


def merlons(name, length, thick, z, mat, spacing=1.3, size=0.7, h=0.9, rounded=True):
    """Row of crenellation merlons along X centred, joined into one mesh."""
    n = max(1, int(length / spacing))
    objs = []
    for i in range(n):
        x = -length / 2 + spacing * (i + 0.5)
        b = box(name + "_m", (size, thick * 1.0, h), (x, 0, z), mat=mat, bevel=0.08 if rounded else 0.03)
        objs.append(b)
        if rounded:
            cap = sphere(name + "_mc", r=size * 0.5, loc=(x, 0, z + h), scale=(1, thick / size, 0.6), mat=mat, seg=16, rings=8)
            objs.append(cap)
    return join(objs, name)


def place(ob, loc, rot_z=0.0, scale=1.0):
    ob.location = loc
    ob.rotation_euler = (0, 0, rot_z)
    ob.scale = (scale, scale, scale)
    return ob


def instance(src, name, loc, rot_z=0.0, scale=1.0):
    ob = bpy.data.objects.new(name, src.data)
    link(ob)
    return place(ob, loc, rot_z, scale)


# ------------------------------------------------------------------ house (roofless ruin or intact)

def house_mesh(name, w=6, d=5, h=4.2, seed=0, roof=False, broken=1.2, storeys=1, mat=None):
    r = random.Random(seed)
    mat = mat or (m_stone() if r.random() < 0.6 else m_stone2())
    t = 0.55
    parts = []
    H = h * storeys
    # front wall with arched door + windows
    door_x = r.uniform(-w * 0.2, w * 0.2)
    ops = [(door_x, 0, 1.3, 2.4, 'arch')]
    for st in range(storeys):
        if r.random() < 0.8:
            wx = door_x + (w * 0.3 if door_x < 0 else -w * 0.3)
            ops.append((wx, 1.3 + st * h, 0.8, 1.2, 'arch'))
        if st > 0:
            ops.append((door_x, st * h + 1.0, 1.0, 1.6, 'arch'))
    f = wall_with_openings(name + "_f", w, H, t, ops, mat, broken if not roof else 0, seed)
    f.location = (0, -d / 2 + t / 2, 0)
    parts.append(f)
    b = wall_with_openings(name + "_b", w, H * r.uniform(0.85, 1.0) if not roof else H, t,
                           [(r.uniform(-1, 1), 1.4, 0.7, 1.0, 'arch')], mat, broken if not roof else 0, seed + 1)
    b.location = (0, d / 2 - t / 2, 0)
    parts.append(b)
    for sx in (1, -1):
        s = wall_with_openings(name + "_s", d - 2 * t + 0.02, H * r.uniform(0.75, 1.0) if not roof else H, t,
                               [(0, 1.4, 0.7, 1.0, 'arch')] if r.random() < 0.6 else [], mat, broken if not roof else 0,
                               seed + 2 + sx)
        s.rotation_euler = (0, 0, math.pi / 2)
        s.location = (sx * (w / 2 - t / 2), 0, 0)
        parts.append(s)
    # plinth
    pl = box(name + "_pl", (w + 0.5, d + 0.5, 1.6), (0, 0, -1.4), mat=mat, bevel=0.06)
    parts.append(pl)
    # cornice band
    if r.random() < 0.7:
        for st in range(1, storeys + (1 if roof else 0)):
            cb = box(name + "_band", (w + 0.15, d + 0.15, 0.18), (0, 0, st * h - 0.1), mat=mat, bevel=0.05)
            parts.append(cb)
    if roof:
        rf = box(name + "_roof", (w + 0.3, d + 0.3, 0.3), (0, 0, H), mat=mat, bevel=0.06)
        parts.append(rf)
        parapet = []
        for sx in (1, -1):
            parapet.append(box(name + "_par", (w + 0.3, 0.25, 0.6), (0, sx * (d / 2 + 0.02), H + 0.3), mat=mat, bevel=0.05))
        parts += parapet
    else:
        # rubble inside
        for i in range(r.randint(2, 5)):
            rb = rock(name + "_rub", r.uniform(0.2, 0.45), seed=seed * 10 + i, mat=mat)
            rb.location = (r.uniform(-w / 3, w / 3), r.uniform(-d / 3, d / 3), 0.1)
            parts.append(rb)
    ob = join(parts, name)
    ob["dims"] = (w, d, H)
    return ob


def roof_slab_for(w, d, H, name, mat=None):
    """Separate roof slab (for collapse animation)."""
    mat = mat or m_stone()
    rf = box(name, (w + 0.3, d + 0.3, 0.35), (0, 0, 0), mat=mat, bevel=0.06)
    return rf


def rock(name, size=0.5, seed=0, mat=None, loc=(0, 0, 0)):
    r = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=size)
    off = Vector((r.random() * 10, r.random() * 10, r.random() * 10))
    for v in bm.verts:
        n = noise.noise(v.co * (1.6 / size) + off)
        v.co *= 1 + 0.25 * n
        v.co.z *= 0.7
    ob = mesh_from_bm(name, bm, mat or m_rubble())
    ob.location = loc
    ob.rotation_euler = (0, 0, r.random() * 6.28)
    return ob


# ------------------------------------------------------------------ chhatri / dome

def dome_profile(r, h, onion=0.15):
    pts = []
    n = 16
    for i in range(n + 1):
        t = i / n
        a = t * math.pi / 2
        rad = r * math.cos(a) * (1 + onion * math.sin(t * math.pi) * 1.2)
        z = h * math.sin(a)
        pts.append((rad, z))
    pts[-1] = (0.0, h)
    return pts


def chhatri(name, r=1.2, pillar_h=1.8, mat=None, base=True, finial=True):
    mat = mat or m_stone()
    parts = []
    if base:
        parts.append(box(name + "_base", (r * 2.4, r * 2.4, 0.5), (0, 0, 0), mat=mat, bevel=0.06))
    z0 = 0.5 if base else 0.0
    for sx in (1, -1):
        for sy in (1, -1):
            p = cylinder(name + "_p", r=r * 0.12, depth=pillar_h, loc=(sx * r * 0.85, sy * r * 0.85, z0), mat=mat, verts=12)
            parts.append(p)
    parts.append(box(name + "_ent", (r * 2.25, r * 2.25, 0.25), (0, 0, z0 + pillar_h), mat=mat, bevel=0.06))
    # chajja (sloped eave)
    ch = lathe(name + "_chajja", [(r * 1.55, 0.0), (r * 1.3, 0.22), (r * 1.0, 0.25), (0, 0.25)], segs=4, mat=mat, smooth=False)
    ch.rotation_euler = (0, 0, math.pi / 4)
    ch.location = (0, 0, z0 + pillar_h - 0.05)
    parts.append(ch)
    d = lathe(name + "_dome", dome_profile(r * 1.0, r * 1.1), segs=32, mat=mat)
    d.location = (0, 0, z0 + pillar_h + 0.25)
    parts.append(d)
    if finial:
        fn = lathe(name + "_fin", [(0.0, 0), (r * 0.18, 0.05), (r * 0.08, 0.25), (r * 0.15, 0.35), (0.02, 0.6), (0, 0.62)],
                   segs=16, mat=mat)
        fn.location = (0, 0, z0 + pillar_h + 0.25 + r * 1.1 - 0.05)
        parts.append(fn)
    return join(parts, name)


# ------------------------------------------------------------------ temple

def temple(name, scale=1.0, mat=None, seed=0):
    mat = mat or m_stone2()
    s = scale
    parts = []
    # stepped plinth
    for i, (w, h) in enumerate([(14, 1.0), (12.5, 0.9), (11, 0.8)]):
        parts.append(box(name + "_pl", (w * s, w * 1.4 * s, h * s), (0, 0, sum([1.0, 0.9, 0.8][:i]) * s), mat=mat, bevel=0.08))
    z0 = 2.7 * s
    # steps
    for i in range(6):
        parts.append(box(name + "_st", (3.0 * s, 0.6 * s, (i + 1) * 0.45 * s), (0, -(7.7 * s + 3.3 * s) * 0.5 * 1.4 + 0.6 * s * (i - 2) + 3.6 * s, 0), mat=mat, bevel=0.04))
    # sanctum
    parts.append(box(name + "_garbha", (6 * s, 6 * s, 4.5 * s), (0, 2.5 * s, z0), mat=mat, bevel=0.1))
    # shikhara: ribbed curvilinear spire
    prof = []
    H = 9.0 * s
    for i in range(14):
        t = i / 13
        rad = 3.3 * s * (1 - t) ** 0.75 + 0.6 * s
        prof.append((rad, t * H))
    prof.append((0.0, H))
    sh = lathe(name + "_shikhara", prof, segs=64, mat=mat, ribs=16, rib_amp=0.09)
    sh.location = (0, 2.5 * s, z0 + 4.5 * s)
    sh.scale = (1, 1, 1)
    parts.append(sh)
    # horizontal bands on spire (bhumi)
    for i in range(1, 6):
        t = i / 6.2
        rad = 3.3 * s * (1 - t) ** 0.75 + 0.6 * s
        bd = torus(name + "_bh", R=rad + 0.08 * s, r=0.14 * s, mat=mat)
        bd.location = (0, 2.5 * s, z0 + 4.5 * s + t * H)
        parts.append(bd)
    am = lathe(name + "_amalaka", [(0, 0), (1.2 * s, 0.2 * s), (1.35 * s, 0.45 * s), (1.2 * s, 0.7 * s), (0, 0.85 * s)],
               segs=48, mat=mat, ribs=24, rib_amp=0.08)
    am.location = (0, 2.5 * s, z0 + 4.5 * s + H - 0.1 * s)
    parts.append(am)
    kal = lathe(name + "_kalash", [(0, 0), (0.35 * s, 0.1 * s), (0.45 * s, 0.4 * s), (0.2 * s, 0.7 * s), (0.25 * s, 0.85 * s),
                                    (0.05 * s, 1.3 * s), (0, 1.35 * s)], segs=24, mat=mat_basic("brass", "#d6a23d", rough=0.3, metal=1))
    kal.location = (0, 2.5 * s, z0 + 4.5 * s + H + 0.7 * s)
    parts.append(kal)
    # mandapa (pillared porch) with roof
    for px in (-2.2, 2.2):
        for py in (-4.5, -2.0):
            parts.append(cylinder(name + "_pil", r=0.32 * s, depth=3.4 * s, loc=(px * s, py * s, z0), mat=mat, verts=8))
            parts.append(box(name + "_cap", (0.9 * s, 0.9 * s, 0.3 * s), (px * s, py * s, z0 + 3.4 * s), mat=mat, bevel=0.05))
    parts.append(box(name + "_mroof", (6.2 * s, 4.6 * s, 0.4 * s), (0, -3.25 * s, z0 + 3.7 * s), mat=mat, bevel=0.08))
    pyr = lathe(name + "_mpyr", [(3.1 * s, 0), (2.4 * s, 0.9 * s), (1.6 * s, 1.5 * s), (0.4 * s, 2.0 * s), (0, 2.1 * s)],
                segs=4, mat=mat, smooth=False)
    pyr.rotation_euler = (0, 0, math.pi / 4)
    pyr.location = (0, -3.25 * s, z0 + 4.1 * s)
    pyr.scale = (1.0, 0.75, 1.0)
    parts.append(pyr)
    # doorway (dark)
    parts.append(box(name + "_door", (1.6 * s, 0.2 * s, 2.6 * s), (0, -0.55 * s, z0), mat=mat_basic("dark_in", "#1a120c", rough=1.0), bevel=0.02))
    return join(parts, name)


# ------------------------------------------------------------------ shops

def shop_row(name, n=8, cell=3.2, depth=3.4, h=3.2, mat=None, seed=0, roof=False, awning_cols=None):
    """Row of open-front shop cells along +X, fronts facing -Y, origin at left front corner on ground."""
    mat = mat or m_stone()
    r = random.Random(seed)
    parts = []
    L = n * cell
    parts.append(box(name + "_plinth", (L + 0.6, depth + 0.6, 0.9), (L / 2, depth / 2, -0.2), mat=mat, bevel=0.06))
    back = wall_with_openings(name + "_back", L, h, 0.5, [], mat, 0 if roof else 0.9, seed)
    back.location = (L / 2, depth, 0.7)
    parts.append(back)
    for i in range(n + 1):
        hh = h * (r.uniform(0.75, 1.0) if not roof else 1.0)
        pw = box(name + "_part", (0.45, depth, hh), (i * cell, depth / 2, 0.7), mat=mat, bevel=0.06)
        parts.append(pw)
        pil = box(name + "_pil", (0.55, 0.55, hh + 0.1), (i * cell, 0.0, 0.7), mat=mat, bevel=0.08)
        parts.append(pil)
    if roof:
        parts.append(box(name + "_roof", (L + 0.6, depth + 0.6, 0.3), (L / 2, depth / 2, 0.7 + h), mat=mat, bevel=0.06))
        ch = box(name + "_chajja", (L + 0.6, 0.9, 0.12), (L / 2, -0.5, 0.7 + h - 0.2), rot=(0.25, 0, 0), mat=mat, bevel=0.03)
        parts.append(ch)
    else:
        for i in range(n):
            if r.random() < 0.5:
                rb = rock(name + "_rb", r.uniform(0.2, 0.4), seed=seed * 100 + i)
                rb.location = (i * cell + cell / 2 + r.uniform(-0.6, 0.6), depth / 2 + r.uniform(-0.6, 0.6), 0.75)
                parts.append(rb)
    return join(parts, name)


# ------------------------------------------------------------------ fort wall

def fort_wall(name, pts, height=7.0, thick=2.4, ground=None, mat=None, bastions=True):
    mat = mat or m_stone()
    objs = []
    seg_len = 5.0
    for i in range(len(pts) - 1):
        a = Vector((pts[i][0], pts[i][1], 0)); b = Vector((pts[i + 1][0], pts[i + 1][1], 0))
        d = b - a
        L = d.length
        n = max(1, int(L / seg_len))
        ang = math.atan2(d.y, d.x)
        for k in range(n):
            u0 = k / n; u1 = (k + 1) / n
            c = a.lerp(b, (u0 + u1) / 2)
            gz = ground(c.x, c.y) if ground else 0.0
            # min ground under the segment
            p0 = a.lerp(b, u0); p1 = a.lerp(b, u1)
            gmin = min(gz, ground(p0.x, p0.y), ground(p1.x, p1.y)) if ground else 0.0
            sl = L / n + 0.3
            wseg = box(name + "_w", (sl, thick, height + (gz - gmin) + 2), (0, 0, 0), mat=mat, bevel=0.0)
            wseg.location = (c.x, c.y, gmin - 2)
            wseg.rotation_euler = (0, 0, ang)
            objs.append(wseg)
            mr = merlons(name + "_mer", sl, thick * 0.45, 0, mat, spacing=1.4, size=0.8, h=0.9)
            mr.location = (c.x - math.sin(ang) * thick * 0.27, c.y + math.cos(ang) * thick * 0.27, gz + height - 0.0)
            mr.rotation_euler = (0, 0, ang)
            objs.append(mr)
            # walkway lip
        if bastions and 0 < i:
            gz = ground(a.x, a.y) if ground else 0.0
            bs = cylinder(name + "_bast", r=thick * 1.9, depth=height + 3.5, loc=(a.x, a.y, gz - 2), mat=mat, verts=28, r2=thick * 1.7)
            objs.append(bs)
            mr = merlons(name + "_bm", 1, 0.8, 0, mat)
            delete(mr)
    out = join(objs, name)
    return out


def bastion_ring(name, r, z, mat, n=14):
    objs = []
    for i in range(n):
        a = 2 * math.pi * i / n
        b = box(name + "_m", (0.75, 0.6, 0.9), (r * math.cos(a), r * math.sin(a), z), rot=(0, 0, a + math.pi / 2), mat=mat, bevel=0.08)
        objs.append(b)
        c = sphere(name + "_mc", r=0.37, loc=(r * math.cos(a), r * math.sin(a), z + 0.9), scale=(1, 0.8, 0.6), mat=mat, seg=12, rings=6)
        objs.append(c)
    return join(objs, name)


# ------------------------------------------------------------------ gate

class Gate:
    """Main gate facing -Y (outside is -Y). Origin at ground centre of passage."""

    def __init__(self, name="gate", loc=(0, 0, 0), mat=None, door_open=1.0):
        mat = mat or m_stone()
        self.name = name
        parts = []
        W, D, H = 14.0, 8.0, 13.0
        aw, ah = 4.6, 7.8
        body = box(name + "_body", (W, D, H), (0, 0, -1.0), mat=mat, bevel=0)
        c = arch_cutter(name + "_cut", aw, ah + 1.0, D * 2, (0, 0, -1.5), pointed=True)
        boolean_cut(body, c); delete(c)
        # recessed outer arch frame (iwan)
        c2 = arch_cutter(name + "_cut2", aw + 2.2, ah + 3.0, 1.6, (0, -D / 2, -1.5), pointed=True)
        boolean_cut(body, c2); delete(c2)
        add_bevel(body, 0.08, 2)
        parts.append(body)
        # cornice + merlons
        parts.append(box(name + "_corn", (W + 0.6, D + 0.6, 0.45), (0, 0, H - 1.0), mat=mat, bevel=0.08))
        mr = merlons(name + "_mer", W, 0.8, H - 0.55, mat, spacing=1.4)
        mr.location = (0, -D / 2 + 0.4, 0)
        parts.append(mr)
        mr2 = merlons(name + "_mer2", W, 0.8, H - 0.55, mat, spacing=1.4)
        mr2.location = (0, D / 2 - 0.4, 0)
        parts.append(mr2)
        # bands (cut where they cross the passage)
        for z in (3.0, 9.5):
            bd = box(name + "_band", (W + 0.25, D + 0.25, 0.25), (0, 0, z), mat=mat, bevel=0)
            cc = arch_cutter(name + "_bcut", aw, ah + 1.0, D * 2, (0, 0, -1.5), pointed=True)
            boolean_cut(bd, cc); delete(cc)
            cc2 = arch_cutter(name + "_bcut2", aw + 2.2, ah + 3.0, 1.6, (0, -D / 2, -1.5), pointed=True)
            boolean_cut(bd, cc2); delete(cc2)
            add_bevel(bd, 0.06, 2)
            parts.append(bd)
        # small jharokha window above arch
        jh = box(name + "_jh", (2.6, 1.2, 1.6), (0, -D / 2 - 0.5, 9.8), mat=mat, bevel=0.1)
        parts.append(jh)
        jr = lathe(name + "_jhd", dome_profile(1.2, 1.0), segs=24, mat=mat)
        jr.location = (0, -D / 2 - 0.5, 11.4); jr.scale = (1.1, 0.55, 1)
        parts.append(jr)
        parts.append(box(name + "_jhwin", (1.6, 0.1, 1.0), (0, -D / 2 - 1.12, 10.1), mat=mat_basic("dark_in", "#1a120c", rough=1.0), bevel=0.02))
        # flanking round towers
        for sx in (1, -1):
            t = cylinder(name + "_tower", r=4.0, depth=H + 2.0, loc=(sx * (W / 2 + 2.0), -0.5, -1.0), mat=mat, verts=40, r2=3.6)
            add_bevel(t, 0.05, 2)
            parts.append(t)
            parts.append(bastion_ring(name + "_tr", 3.4, H + 1.0, mat))
            parts[-1].location = (sx * (W / 2 + 2.0), -0.5, 0)
            ch = chhatri(name + "_tch", r=1.1, pillar_h=1.6, mat=mat)
            ch.location = (sx * (W / 2 + 2.0), -0.5, H + 0.9)
            parts.append(ch)
            for z in (3.0, 9.5):
                bd = torus(name + "_tb", R=3.85 - 0.02 * z, r=0.15, mat=mat)
                bd.location = (sx * (W / 2 + 2.0), -0.5, z)
                parts.append(bd)
        # top chhatris on gate
        for sx in (-1, 1):
            ch = chhatri(name + "_gch", r=0.9, pillar_h=1.3, mat=mat)
            ch.location = (sx * 3.5, 0, H - 0.6)
            parts.append(ch)
        self.body = join(parts, name)
        self.body.location = loc
        # iron doors: two leaves hinged at sides of the passage, at the outer face
        self.doors = []
        iron = m_iron()
        wood = m_wood()
        for sx in (1, -1):
            hinge = empty(name + "_hinge", (sx * aw / 2, -D / 2 + 1.6, 0), None)
            hinge.location = Vector(loc) + Vector((sx * aw / 2 - sx * 0.05, -D / 2 + 1.7, 0))
            leaf_parts = []
            lw = aw / 2
            lf = box(name + "_leaf", (lw, 0.22, ah - 0.2), (-sx * lw / 2, 0, 0), mat=wood, bevel=0.03)
            leaf_parts.append(lf)
            # iron straps & studs
            for z in (0.6, 2.4, 4.2, 6.0):
                leaf_parts.append(box(name + "_strap", (lw, 0.28, 0.18), (-sx * lw / 2, 0, z), mat=iron, bevel=0.03))
            for z in (1.5, 3.3, 5.1):
                for k in range(4):
                    st = sphere(name + "_stud", r=0.07, loc=(-sx * (0.3 + k * 0.55), -0.15, z), mat=iron, seg=10, rings=6)
                    leaf_parts.append(st)
                    # spikes (anti-elephant)
                    sp = cylinder(name + "_spike", r=0.06, depth=0.35, loc=(-sx * (0.3 + k * 0.55), -0.1, z + 0.9),
                                  r2=0.0, mat=iron, verts=8, rot=(math.pi / 2, 0, 0))
                    leaf_parts.append(sp)
            leaf = join(leaf_parts, name + "_door" + ("L" if sx > 0 else "R"))
            leaf.parent = hinge
            leaf.location = (0, 0, 0)
            self.doors.append((hinge, sx))
        self.set_doors(door_open)
        self.W, self.D, self.H, self.aw, self.ah = W, D, H, aw, ah
        self.loc = Vector(loc)

    def set_doors(self, openness, frame=None):
        for hinge, sx in self.doors:
            hinge.rotation_euler = (0, 0, sx * openness * math.radians(100))
            if frame is not None:
                hinge.keyframe_insert('rotation_euler', frame=frame)


# ------------------------------------------------------------------ ASI board

def asi_board(name="board", loc=(0, 0, 0), rot_z=0.0, full_text=True):
    blue = mat_basic("asi_blue", "#1e4f9e", rough=0.45, coat=0.3)
    white = mat_basic("asi_white", "#f7f4ec", rough=0.5)
    metal = mat_basic("post_metal", "#d8d4cc", rough=0.4, metal=0.7)
    root = empty(name + "_root", loc)
    root.rotation_euler = (0, 0, rot_z)
    W, H = 2.6, 1.9
    panel = box(name + "_panel", (W, 0.08, H), (0, 0, 1.3), mat=blue, bevel=0.03)
    panel.parent = root
    border = box(name + "_border", (W + 0.12, 0.06, H + 0.12), (0, 0.02, 1.24), mat=white, bevel=0.03)
    border.parent = root
    for sx in (1, -1):
        p = cylinder(name + "_post", r=0.06, depth=3.3, loc=(sx * (W / 2 - 0.2), 0.08, 0), mat=metal, verts=12)
        p.parent = root
    # emblem circle
    em = torus(name + "_emblem", R=0.14, r=0.022, mat=white, loc=(0, -0.05, 1.3 + H - 0.3), rot=(math.pi / 2, 0, 0))
    em.parent = root
    for k in range(8):
        a = k / 8 * math.pi
        sp = box(name + "_spoke", (0.012, 0.01, 0.26), (0, -0.05, 1.3 + H - 0.3 - 0.13), rot=(0, a, 0), mat=white, bevel=0)
        sp.parent = root
    lines = [
        (0.085, "ARCHAEOLOGICAL SURVEY OF INDIA", 1.3 + H - 0.58),
        (0.17, "BHANGARH", 1.3 + H - 0.84),
        (0.008, "", 0),
    ]
    txts = []
    for size, body, z in lines:
        if not body:
            continue
        t = text_obj(name + "_t", body, size=size, loc=(0, -0.05, z), mat=white, extrude=0.004)
        t.parent = root
        txts.append(t)
    warn_lines = []
    for i, ln in enumerate(["ENTRY BEFORE SUNRISE AND", "AFTER SUNSET IS", "STRICTLY PROHIBITED"]):
        t = text_obj(name + f"_warn{i}", ln, size=0.13, loc=(0, -0.05, 1.3 + 0.86 - i * 0.2), mat=white, extrude=0.004)
        t.parent = root
        warn_lines.append(t)
    t = warn_lines
    small = text_obj(name + "_small", "Government of India  -  Protected Monument", size=0.055,
                     loc=(0, -0.05, 1.3 + 0.16), mat=white, extrude=0.003)
    small.parent = root
    return root, t


# ------------------------------------------------------------------ palace

def palace_floor(name, w, d, h, mat, roof=False, arcade=True, seed=0, broken=0.0):
    r = random.Random(seed)
    parts = []
    t = 0.8
    n_arch = max(2, int(w / 3.0))
    ops = []
    if arcade:
        for i in range(n_arch):
            x = -w / 2 + w * (i + 0.5) / n_arch
            ops.append((x, 0.6, 1.5, h * 0.62, 'arch'))
    f = wall_with_openings(name + "_f", w, h, t, ops, mat, broken, seed)
    f.location = (0, -d / 2 + t / 2, 0)
    parts.append(f)
    b = wall_with_openings(name + "_b", w, h, t, ops[::2], mat, broken, seed + 1)
    b.location = (0, d / 2 - t / 2, 0)
    parts.append(b)
    n_side = max(2, int(d / 3.0))
    sops = [(-d / 2 + d * (i + 0.5) / n_side, 0.6, 1.4, h * 0.6, 'arch') for i in range(n_side)] if arcade else []
    for sx in (1, -1):
        s = wall_with_openings(name + "_s", d - 2 * t + 0.02, h, t, sops, mat, broken, seed + 3 + sx)
        s.rotation_euler = (0, 0, math.pi / 2)
        s.location = (sx * (w / 2 - t / 2), 0, 0)
        parts.append(s)
    parts.append(box(name + "_floor", (w, d, 0.4), (0, 0, -0.2), mat=mat, bevel=0.05))
    parts.append(box(name + "_band", (w + 0.5, d + 0.5, 0.35), (0, 0, h - 0.2), mat=mat, bevel=0.08))
    if roof:
        parts.append(box(name + "_roof", (w + 0.2, d + 0.2, 0.4), (0, 0, h), mat=mat, bevel=0.05))
    return join(parts, name)


class Palace:
    """Multi-storey palace. floors: list of (w, d, h). Supports animating extra floors rising."""

    def __init__(self, name="palace", loc=(0, 0, 0), floors=None, mat=None, ruined=True, roofs=True, chhatris=True,
                 seed=0):
        mat = mat or m_plaster()
        self.name = name
        self.root = empty(name + "_root", loc)
        floors = floors or [(30, 22, 5.5), (26, 18, 5.0), (22, 15, 4.5), (16, 11, 4.2)]
        self.floor_objs = []
        z = 0.0
        # massive base terrace
        base = box(name + "_terrace", (floors[0][0] + 10, floors[0][1] + 10, 6), (0, 0, -6), mat=m_stone(), bevel=0.1)
        base.parent = self.root
        mr = merlons(name + "_tmer", floors[0][0] + 10, 0.6, 0.0, m_stone())
        mr.parent = self.root; mr.location = (0, -(floors[0][1] + 10) / 2 + 0.3, 0)
        # front stairs
        for i in range(12):
            st = box(name + "_stair", (6, 0.8, 0.5 * (i + 1)), (0, -(floors[0][1] + 10) / 2 - 9.6 + 0.8 * i, -6), mat=m_stone(), bevel=0.04)
            st.parent = self.root
        r = random.Random(seed)
        for i, (w, d, h) in enumerate(floors):
            top = i == len(floors) - 1
            fl = palace_floor(f"{name}_fl{i}", w, d, h, mat, roof=(not ruined) or (i < len(floors) - 2),
                              seed=seed + i * 7, broken=(0.9 if (ruined and i >= len(floors) - 2) else 0.0))
            fl.parent = self.root
            fl.location = (0, 0, z)
            self.floor_objs.append((fl, z))
            if chhatris and i < len(floors) - 1:
                nw, nd = floors[i + 1][0], floors[i + 1][1]
                for sx in (1, -1):
                    for sy in (1, -1):
                        cx, cy = sx * (w / 2 - 1.4), sy * (d / 2 - 1.4)
                        if abs(cx) > nw / 2 + 0.5 or abs(cy) > nd / 2 + 0.5:
                            ch = chhatri(f"{name}_ch{i}", r=1.0, pillar_h=1.5, mat=mat)
                            ch.parent = self.root
                            ch.location = (cx, cy, z + h + 0.2)
            z += h
        if roofs and not ruined:
            d = lathe(name + "_bigdome", dome_profile(floors[-1][0] * 0.22, floors[-1][0] * 0.28), segs=40, mat=m_plaster_white())
            d.parent = self.root; d.location = (0, 0, z + 0.4)
            self.top_dome = d
            for sx in (1, -1):
                for sy in (1, -1):
                    ch = chhatri(name + "_topch", r=1.1, pillar_h=1.6, mat=mat)
                    ch.parent = self.root
                    ch.location = (sx * (floors[-1][0] / 2 - 1.5), sy * (floors[-1][1] / 2 - 1.5), z + 0.3)
        self.height = z


# ------------------------------------------------------------------ hermit hut & tomb

def hut(name="hut", loc=(0, 0, 0)):
    parts = []
    wall = cylinder(name + "_wall", r=2.0, depth=2.2, mat=m_mud(), verts=32, r2=1.9)
    c = arch_cutter(name + "_door", 0.9, 1.6, 2.0, (0, -1.9, 0), pointed=False)
    boolean_cut(wall, c); delete(c)
    add_bevel(wall, 0.05, 2)
    parts.append(wall)
    prof = [(2.8, 2.0), (2.6, 2.15), (1.6, 3.2), (0.6, 4.0), (0.1, 4.4), (0.0, 4.45)]
    rf = lathe(name + "_roof", prof, segs=40, mat=m_thatch())
    dsp = rf.modifiers.new("d", 'DISPLACE')
    tex = bpy.data.textures.new(name + "_tt", 'CLOUDS'); tex.noise_scale = 0.3
    dsp.texture = tex; dsp.strength = 0.15
    add_subsurf(rf, 1)
    parts.append(rf)
    parts.append(cylinder(name + "_plinth", r=2.3, depth=0.3, mat=m_mud(), verts=32))
    ob = join(parts, name)
    ob.location = loc
    return ob


def tomb(name="tomb", loc=(0, 0, 0)):
    """Hermit's samadhi: small chhatri on a raised platform, simple and humble."""
    mat = m_stone2()
    parts = []
    parts.append(box(name + "_plat", (5.0, 5.0, 0.8), (0, 0, 0), mat=mat, bevel=0.08))
    parts.append(box(name + "_plat2", (4.2, 4.2, 0.4), (0, 0, 0.8), mat=mat, bevel=0.06))
    ch = chhatri(name + "_ch", r=1.4, pillar_h=2.0, mat=mat, base=False)
    ch.location = (0, 0, 1.2)
    parts.append(ch)
    parts.append(box(name + "_samadhi", (1.0, 1.4, 0.5), (0, 0, 1.2), mat=m_plaster_white(), bevel=0.1))
    ob = join(parts, name)
    ob.location = loc
    # marigold garland + diya
    mg = torus(name + "_garland", R=0.45, r=0.07, mat=mat_basic("marigold", "#f28c1a", rough=0.7, sss=0.2), loc=Vector(loc) + Vector((0, 0, 1.72)))
    mg.scale = (1.2, 1.5, 1)
    return ob


# ------------------------------------------------------------------ vegetation

def tree(name, seed=0, height=6.0, canopy=3.5, kind="neem", mat_leaf=None):
    r = random.Random(seed)
    parts = []
    bark = m_bark()
    # trunk: tapered bent capsule chain
    prof = [(0.45 * height / 6, 0), (0.32 * height / 6, height * 0.2), (0.25 * height / 6, height * 0.55),
            (0.18 * height / 6, height * 0.75), (0.0, height * 0.8)]
    tr = lathe(name + "_trunk", prof, segs=12, mat=bark)
    tr.rotation_euler = (r.uniform(-0.08, 0.08), r.uniform(-0.08, 0.08), 0)
    parts.append(tr)
    for k in range(3):
        a = r.uniform(0, 6.28)
        br = capsule(name + "_br", r=0.12 * height / 6, length=canopy * 0.5, mat=bark, anchor='bottom', taper=0.5)
        br.location = (0, 0, height * r.uniform(0.45, 0.65))
        br.rotation_euler = (r.uniform(0.6, 1.0), 0, a)
        parts.append(br)
    leaf = mat_leaf or m_leaf()
    n = r.randint(6, 10)
    for i in range(n):
        a = r.uniform(0, 6.28)
        rad = r.uniform(0, canopy * 0.6)
        bm = bmesh.new()
        rr = canopy * r.uniform(0.45, 0.7)
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=rr)
        off = Vector((r.random() * 9, r.random() * 9, r.random() * 9))
        for v in bm.verts:
            v.co *= 1 + 0.18 * noise.noise(v.co * (2.2 / rr) + off)
            v.co.z *= 0.72
        cl = mesh_from_bm(name + "_cl", bm, leaf)
        cl.location = (math.cos(a) * rad, math.sin(a) * rad, height * 0.78 + r.uniform(-0.3, 0.9) * canopy * 0.4)
        parts.append(cl)
    return join(parts, name)


def bush(name, seed=0, size=1.0, mat_leaf=None):
    r = random.Random(seed)
    parts = []
    leaf = mat_leaf or m_leaf("#7d9142", "#55702e", "bushleaf")
    for i in range(r.randint(3, 5)):
        bm = bmesh.new()
        rr = size * r.uniform(0.5, 0.8)
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=rr)
        off = Vector((r.random() * 9, r.random() * 9, r.random() * 9))
        for v in bm.verts:
            v.co *= 1 + 0.2 * noise.noise(v.co * (2.0 / rr) + off)
            v.co.z *= 0.75
        cl = mesh_from_bm(name + "_b", bm, leaf)
        cl.location = (r.uniform(-size, size) * 0.6, r.uniform(-size, size) * 0.6, rr * 0.5)
        parts.append(cl)
    return join(parts, name)


def scatter_vegetation(prefix, n, area, ground, avoid=None, seed=0, kinds=("tree", "bush"), tree_scale=(0.7, 1.3),
                       exclude=None):
    """Instanced trees/bushes over area (x0, x1, y0, y1)."""
    r = random.Random(seed)
    srcs = []
    for k in range(4):
        srcs.append(('tree', tree(f"{prefix}_srcT{k}", seed=seed + k, height=r.uniform(5, 8), canopy=r.uniform(3, 4.5))))
        srcs.append(('bush', bush(f"{prefix}_srcB{k}", seed=seed + 10 + k, size=r.uniform(0.8, 1.4))))
    for _, s in srcs:
        s.location = (0, 0, -1000)
        s.hide_render = True
    out = []
    placed = 0
    tries = 0
    while placed < n and tries < n * 20:
        tries += 1
        x = r.uniform(area[0], area[1]); y = r.uniform(area[2], area[3])
        if exclude and exclude(x, y):
            continue
        kind = r.choice(kinds)
        cands = [s for k, s in srcs if k == kind]
        src = r.choice(cands)
        sc = r.uniform(*tree_scale) if kind == "tree" else r.uniform(0.7, 1.4)
        ob = instance(src, f"{prefix}_{kind}{placed}", (x, y, ground(x, y) - 0.15), r.uniform(0, 6.28), sc)
        out.append(ob)
        placed += 1
    return out


# ------------------------------------------------------------------ clouds (stylised cotton clouds)

def cloud(name, loc, size=40, seed=0, col="#fff6ea", shade="#c9c3dc"):
    r = random.Random(seed)
    m = mat_basic("cloud_" + col, col, rough=1.0, spec=0.0, emission=shade, emission_strength=0.35)
    parts = []
    n = r.randint(9, 15)
    for i in range(n):
        rr = size * r.uniform(0.22, 0.45)
        x = r.uniform(-1, 1) * size
        z = (1 - abs(x) / size) * size * r.uniform(0.1, 0.45)
        s = sphere(name + "_p", r=rr, loc=(x, r.uniform(-size, size) * 0.35, z), mat=m, seg=24, rings=12, scale=(1, 1, 0.8))
        parts.append(s)
    ob = join(parts, name)
    # flatten bottoms
    for v in ob.data.vertices:
        if v.co.z < 0:
            v.co.z *= 0.15
    ob.location = loc
    return ob


def sky_clouds(n=8, radius=1600, height=(260, 520), seed=0, center=(0, 0), az_range=(0, 360)):
    r = random.Random(seed)
    out = []
    for i in range(n):
        a = math.radians(r.uniform(*az_range))
        d = radius * r.uniform(0.8, 1.2)
        out.append(cloud(f"cloud{i}", (center[0] + math.sin(a) * d, center[1] + math.cos(a) * d, r.uniform(*height)),
                         size=r.uniform(110, 220), seed=seed + i))
    return out


# ------------------------------------------------------------------ props

def phone(name="phone", screen_text="", bars=1, battery=0.5, time_text="", scale=1.0):
    root = empty(name + "_root")
    body_m = mat_basic("phone_body", "#22252b", rough=0.25, metal=0.6, coat=0.5)
    W, H, D = 0.072, 0.152, 0.008
    b = box(name + "_body", (W, D, H), (0, 0, -H / 2), mat=body_m, bevel=0.008, seg=4)
    b.parent = root
    # screen: emissive gradient
    sm = mat_basic("phone_screen", "#0e1a2e", rough=0.1, emission="#3a68b0", emission_strength=1.0, coat=1.0, noise=0.6,
                   noise_scale=3, color2="#6a3a8a")
    sc = box(name + "_screen", (W - 0.006, 0.001, H - 0.008), (0, -D / 2 - 0.0002, -H / 2 + 0.004), mat=sm, bevel=0.004)
    sc.parent = root
    white = mat_emit("phone_ui", "#ffffff", 3.0)
    dim = mat_emit("phone_ui_dim", "#6a7488", 1.5)
    red = mat_emit("phone_ui_red", "#ff5a4a", 3.0)
    ui = []
    # status bar: signal bars at top-left
    for i in range(4):
        hh = 0.0025 + 0.0015 * i
        bar = box(name + "_bar", (0.0022, 0.0006, hh), (-W / 2 + 0.008 + i * 0.0032, -D / 2 - 0.0012, H / 2 - 0.012), mat=white if i < bars else dim, bevel=0)
        bar.parent = root
        bar.location.z = -0.012 + 0.0 - 0.0
        bar.location = (-W / 2 + 0.008 + i * 0.0032, -D / 2 - 0.0012, -0.012)
        ui.append(bar)
    # battery
    bt = box(name + "_bat", (0.008, 0.0006, 0.004), (W / 2 - 0.01, -D / 2 - 0.0012, -0.0125), mat=dim, bevel=0)
    bt.parent = root
    bf = box(name + "_batf", (0.008 * battery, 0.0008, 0.0032), (W / 2 - 0.01 - 0.004 + 0.004 * battery, -D / 2 - 0.0014, -0.0121),
             mat=red if battery < 0.25 else white, bevel=0)
    bf.parent = root
    texts = {}
    if time_text:
        t = text_obj(name + "_time", time_text, size=0.03, loc=(0, -D / 2 - 0.0013, -0.048), mat=white, extrude=0.0002)
        t.parent = root
        texts['time'] = t
    if screen_text:
        t = text_obj(name + "_txt", screen_text, size=0.0065, loc=(0, -D / 2 - 0.0013, -0.07), mat=white, extrude=0.0001)
        t.parent = root
        texts['txt'] = t
    root.scale = (scale, scale, scale)
    return root, texts


def oil_bottle(name="bottle", loc=(0, 0, 0)):
    glass = mat_basic("bottle_glass", "#7bd0c0", rough=0.05, spec=0.8, coat=1.0, sss=0.3, sss_radius=(0.3, 1, 0.8))
    b = lathe(name, [(0, 0), (0.045, 0.0), (0.06, 0.04), (0.06, 0.09), (0.03, 0.13), (0.014, 0.16), (0.016, 0.19), (0, 0.19)],
              segs=32, mat=glass)
    b.location = loc
    stopper = sphere(name + "_st", r=0.02, loc=(0, 0, 0.2), mat=mat_basic("cork", "#a57a4a", rough=0.8))
    stopper.parent = b
    stopper.location = (0, 0, 0.2)
    return b


def scroll(name="scroll", loc=(0, 0, 0), col="#f1e3c2"):
    paper = mat_basic("paper", col, rough=0.7, sss=0.2)
    gold = mat_basic("gold", "#e8b545", rough=0.25, metal=1.0)
    s = cylinder(name, r=0.06, depth=0.45, mat=paper, verts=20, rot=(0, math.pi / 2, 0))
    s.location = loc
    s.location.x -= 0.225
    seal = sphere(name + "_seal", r=0.035, mat=mat_basic("seal", "#b0182c", rough=0.4), scale=(1, 0.4, 1))
    seal.parent = s; seal.location = (-0.0, -0.065, 0.225)
    rib = torus(name + "_rib", R=0.062, r=0.008, mat=gold, rot=(0, 0, 0))
    rib.parent = s; rib.location = (0, 0, 0.225)
    return s


def car(name="car", col="#f5c518"):
    """Cute rounded taxi."""
    root = empty(name + "_root")
    paint = mat_basic("carpaint_" + col, col, rough=0.25, coat=1.0, spec=0.6)
    black = mat_basic("car_black", "#1d1d1f", rough=0.5)
    glass = mat_basic("car_glass", "#1a2a3a", rough=0.05, coat=1.0, spec=1.0)
    chrome = mat_basic("chrome", "#dddddd", rough=0.1, metal=1.0)
    body = box(name + "_body", (1.75, 4.0, 0.7), (0, 0, 0.35), mat=paint, bevel=0.3, seg=5)
    body.parent = root
    add_subsurf(body, 1)
    cab = box(name + "_cab", (1.5, 2.1, 0.65), (0, 0.25, 1.0), mat=paint, bevel=0.28, seg=5)
    cab.parent = root
    add_subsurf(cab, 1)
    for (sx, sy, w, d) in [(0, -0.83, 1.3, 0.05), (0, 1.33, 1.3, 0.05)]:
        g = box(name + "_win", (w, d + 0.02, 0.45), (sx, sy, 1.08), mat=glass, bevel=0.1)
        g.parent = root
        g.rotation_euler = (0.3 if sy < 0 else -0.3, 0, 0)
    for sx in (1, -1):
        g = box(name + "_swin", (0.05, 1.8, 0.42), (sx * 0.755, 0.25, 1.1), mat=glass, bevel=0.1)
        g.parent = root
    stripe = box(name + "_stripe", (1.78, 4.02, 0.1), (0, 0, 0.55), mat=black, bevel=0.05)
    stripe.parent = root
    for sx in (1, -1):
        for sy in (1.25, -1.3):
            w = cylinder(name + "_wheel", r=0.36, depth=0.26, mat=black, verts=32, rot=(0, math.pi / 2, 0), bevel=0.06)
            w.parent = root; w.location = (sx * 0.78 - 0.13 * (1 if sx > 0 else -1) * 0 + (0.13 if sx < 0 else -0.13) * 0, sy, 0.36)
            w.location.x = sx * 0.8 - (0.13 if sx > 0 else -0.13)
            hub = cylinder(name + "_hub", r=0.16, depth=0.28, mat=chrome, verts=24, rot=(0, math.pi / 2, 0))
            hub.parent = root; hub.location = w.location
    for sx in (1, -1):
        hl = sphere(name + "_hl", r=0.16, mat=mat_basic("headlight", "#fff7da", rough=0.1, emission="#fff2c0", emission_strength=2.0, coat=1),
                    scale=(1, 0.5, 1))
        hl.parent = root; hl.location = (sx * 0.6, -2.0, 0.5)
    sign = box(name + "_sign", (0.55, 0.18, 0.2), (0, 0.2, 1.4), mat=mat_basic("taxisign", "#fff3c4", rough=0.3, emission="#ffd860", emission_strength=0.5), bevel=0.05)
    sign.parent = root
    return root


# ------------------------------------------------------------------ fx

def magic_swirl(name, center, radius=0.6, height=1.6, turns=3, color="#b56cff", strength=12, thick=0.03, seed=0):
    """Spiral ribbon curve with emissive material; animate via bevel_factor_end."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY')
    n = 120
    sp.points.add(n - 1)
    r = random.Random(seed)
    for i in range(n):
        t = i / (n - 1)
        a = t * turns * 2 * math.pi + seed
        rad = radius * (1 - 0.6 * t)
        sp.points[i].co = (math.cos(a) * rad, math.sin(a) * rad, t * height, 1)
    cu.bevel_depth = thick
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    ob = bpy.data.objects.new(name, cu)
    link(ob)
    ob.location = center
    ob.data.materials.append(mat_emit("magic_" + color, color, strength))
    return ob


def sparkles(name, center, n=40, spread=1.0, color="#d9a8ff", strength=20, size=0.025, seed=0, f0=1, f1=100, rise=1.5):
    r = random.Random(seed)
    m = mat_emit("spark_" + color, color, strength)
    objs = []
    for i in range(n):
        s = sphere(f"{name}{i}", r=size * r.uniform(0.5, 1.4), mat=m, seg=8, rings=4)
        p0 = Vector(center) + Vector((r.uniform(-spread, spread), r.uniform(-spread, spread), r.uniform(0, spread)))
        start = r.randint(f0, max(f0, f1 - 20))
        life = r.randint(20, 50)
        s.location = p0; s.scale = (0, 0, 0)
        s.keyframe_insert('scale', frame=start - 1)
        s.keyframe_insert('location', frame=start)
        s.scale = (1, 1, 1); s.keyframe_insert('scale', frame=start + 5)
        s.location = p0 + Vector((r.uniform(-0.3, 0.3), r.uniform(-0.3, 0.3), rise * r.uniform(0.5, 1.0)))
        s.keyframe_insert('location', frame=start + life)
        s.scale = (0, 0, 0); s.keyframe_insert('scale', frame=start + life)
        objs.append(s)
    return objs


def dust_puff(name, loc, f0, size=1.5, n=7, color="#d8b48a", seed=0, life=40, spread=1.0):
    """Cartoon dust cloud: soft spheres expanding & fading."""
    r = random.Random(seed)
    objs = []
    for i in range(n):
        m = mat_fade_diffuse(f"{name}_dm{i}", color, alpha=0.0)
        s = sphere(f"{name}_{i}", r=size * r.uniform(0.4, 0.8), mat=m, seg=20, rings=10)
        p0 = Vector(loc) + Vector((r.uniform(-1, 1) * spread, r.uniform(-1, 1) * spread, r.uniform(0, 0.5) * size))
        d = Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(0.3, 1.0))).normalized() * size * 1.2
        s.location = p0; s.scale = (0.2, 0.2, 0.2)
        s.keyframe_insert('location', frame=f0); s.keyframe_insert('scale', frame=f0)
        s.location = p0 + d; s.scale = (1.3, 1.3, 1.1)
        s.keyframe_insert('location', frame=f0 + life); s.keyframe_insert('scale', frame=f0 + life)
        key_fade(m, [(f0 - 1, 0.0), (f0 + 2, 0.85), (f0 + int(life * 0.5), 0.6), (f0 + life, 0.0)])
        objs.append(s)
    return objs


def embers(name, area, n=60, f0=1, f1=150, seed=0, color="#ff8a2a"):
    r = random.Random(seed)
    m = mat_emit("ember", color, 30)
    out = []
    for i in range(n):
        s = sphere(f"{name}{i}", r=r.uniform(0.04, 0.1), mat=m, seg=6, rings=4)
        x0 = r.uniform(area[0], area[1]); y0 = r.uniform(area[2], area[3]); z0 = area[4]
        st = r.randint(f0 - 60, f1)
        for f in (st, st + 90):
            u = (f - st) / 90
            s.location = (x0 + 2 * math.sin(u * 6 + i), y0 + 1.5 * math.cos(u * 5 + i), z0 + u * 18)
            s.keyframe_insert('location', frame=f)
        all_linear(s)
        out.append(s)
    return out


def ghost_wisp(name, center, seed=0, f0=1, f1=120, color="#a8c8ff", height=3.0):
    """Soft glowing ghostly figure (capsule body + head) that drifts and fades."""
    r = random.Random(seed)
    m = mat_glow_fade(name + "_m", color, strength=2.5, alpha=0.0)
    body = capsule(name + "_b", r=0.35, length=0.9, mat=m, anchor='bottom', taper=0.6)
    head = sphere(name + "_h", r=0.3, mat=m)
    head.parent = body; head.location = (0, 0, 1.55)
    tail = capsule(name + "_t", r=0.3, length=0.5, mat=m, anchor='top', taper=0.2)
    tail.parent = body
    body.location = center
    p0 = Vector(center)
    body.keyframe_insert('location', frame=f0)
    body.location = p0 + Vector((r.uniform(-2, 2), r.uniform(-2, 2), height))
    body.keyframe_insert('location', frame=f1)
    key_fade(m, [(f0, 0.0), (f0 + 20, 0.55), (f1 - 25, 0.5), (f1, 0.0)])
    return body


def ring_wave(name, center, f0, f1, r0=1, r1=120, color="#9b5cff", strength=15):
    m = mat_glow_fade(name + "_m", color, strength=strength, alpha=0.0)
    t = torus(name, R=1.0, r=0.04, mat=m, maj=96, mino=8)
    t.location = center
    t.scale = (r0, r0, r0 * 4)
    t.keyframe_insert('scale', frame=f0)
    t.scale = (r1, r1, r1 * 0.04 * 25)
    t.keyframe_insert('scale', frame=f1)
    key_fade(m, [(f0, 0.0), (f0 + 4, 1.0), (f1 - 10, 0.7), (f1, 0.0)])
    return t


def grass_tuft(name, seed=0, size=0.5, col="#a9a557", col2="#7d7c3a"):
    r = random.Random(seed)
    m = mat_basic("grass_" + col, col, rough=0.8, sss=0.2, sss_radius=(0.5, 1, 0.2), noise=0.5, noise_scale=4, color2=col2)
    bm = bmesh.new()
    for i in range(r.randint(14, 22)):
        a = r.uniform(0, 6.28)
        lean = r.uniform(0.2, 0.7)
        h = size * r.uniform(0.6, 1.2)
        w = size * 0.06
        bx, by = math.cos(a) * r.uniform(0, size * 0.25), math.sin(a) * r.uniform(0, size * 0.25)
        tip = (bx + math.cos(a) * lean * h, by + math.sin(a) * lean * h, h)
        px, py = -math.sin(a) * w, math.cos(a) * w
        v1 = bm.verts.new((bx + px, by + py, 0)); v2 = bm.verts.new((bx - px, by - py, 0))
        mid = ((bx + tip[0]) / 2, (by + tip[1]) / 2, h * 0.55)
        v3 = bm.verts.new((mid[0] - px * 0.6, mid[1] - py * 0.6, mid[2])); v4 = bm.verts.new((mid[0] + px * 0.6, mid[1] + py * 0.6, mid[2]))
        v5 = bm.verts.new(tip)
        bm.faces.new((v1, v2, v3, v4)); bm.faces.new((v4, v3, v5))
    ob = mesh_from_bm(name, bm, m)
    return ob


def ground_scatter(prefix, area, ground, n=200, seed=0, exclude=None, rocks=True):
    """Dense small detail (grass tufts, pebbles, small bushes) for foreground areas."""
    r = random.Random(seed)
    srcs = [grass_tuft(f"{prefix}_gs{k}", seed=seed + k, size=r.uniform(0.35, 0.6),
                       col=r.choice(["#a9a557", "#b9a860", "#8f9a4e"])) for k in range(4)]
    srcs += [rock(f"{prefix}_rs{k}", r.uniform(0.12, 0.35), seed=seed + 20 + k) for k in range(3)] if rocks else []
    srcs += [bush(f"{prefix}_bs{k}", seed=seed + 40 + k, size=r.uniform(0.4, 0.7)) for k in range(2)]
    for s_ in srcs:
        s_.location = (0, 0, -1000); s_.hide_render = True
    out = []
    i = 0
    tries = 0
    while i < n and tries < n * 10:
        tries += 1
        x = r.uniform(area[0], area[1]); y = r.uniform(area[2], area[3])
        if exclude and exclude(x, y):
            continue
        src = r.choice(srcs)
        out.append(instance(src, f"{prefix}_{i}", (x, y, ground(x, y) - 0.03), r.uniform(0, 6.28), r.uniform(0.7, 1.4)))
        i += 1
    return out


def bats(name, n, path_center, f0, f1, seed=0, radius=20, height=25):
    r = random.Random(seed)
    m = mat_basic("bat", "#16121a", rough=0.8)
    out = []
    for i in range(n):
        root = empty(f"{name}{i}")
        body = sphere(f"{name}{i}_b", r=0.12, mat=m, scale=(0.6, 1.0, 0.6)); body.parent = root
        wings = []
        for sx in (1, -1):
            piv = empty(f"{name}{i}_wp", (0, 0, 0), root)
            bm = bmesh.new()
            vs = [bm.verts.new(p) for p in [(0, -0.08, 0), (sx * 0.45, -0.02, 0.02), (sx * 0.38, 0.12, 0), (sx * 0.18, 0.08, 0), (0, 0.1, 0)]]
            bm.faces.new(vs if sx > 0 else list(reversed(vs)))
            w = mesh_from_bm(f"{name}{i}_w", bm, m, smooth=False); w.parent = piv
            w.modifiers.new("s", 'SOLIDIFY').thickness = 0.01
            wings.append((piv, sx))
        ph = r.uniform(0, 6.28)
        rad = radius * r.uniform(0.6, 1.2)
        hh = height * r.uniform(0.8, 1.2)
        spd = r.uniform(0.6, 1.0) * (1 if r.random() < 0.6 else -1)
        for f in range(f0, f1 + 1, 2):
            t = (f - f0) / 24.0
            a = ph + spd * t * 0.9
            root.location = (path_center[0] + math.cos(a) * rad, path_center[1] + math.sin(a) * rad * 0.6, hh + math.sin(t * 2 + ph) * 1.5)
            root.rotation_euler = (0, 0, a + (math.pi if spd > 0 else 0))
            root.keyframe_insert('location', frame=f); root.keyframe_insert('rotation_euler', frame=f)
            for piv, sx in wings:
                piv.rotation_euler = (0, sx * 0.9 * math.sin(t * 22 + ph), 0)
                piv.keyframe_insert('rotation_euler', frame=f)
        out.append(root)
    return out


def stars(n=400, radius=2600, seed=0):
    r = random.Random(seed)
    m = mat_emit("star", "#eaf0ff", 6)
    objs = []
    for i in range(n):
        a = r.uniform(0, 6.28); el = math.asin(r.uniform(0.08, 1.0))
        p = (math.cos(a) * math.cos(el) * radius, math.sin(a) * math.cos(el) * radius, math.sin(el) * radius)
        objs.append(sphere("star", r=r.uniform(1.2, 3.2), loc=p, mat=m, seg=6, rings=3))
    return join(objs, "stars")


def moon(loc, r=60):
    m = mat_emit("moon", "#f3f0e6", 3.0)
    return sphere("moon", r=r, loc=loc, mat=m, seg=32, rings=16)


def mat_road():
    if "road" in _MATS:
        return _MATS["road"]
    m = bpy.data.materials.new("road"); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n["Principled BSDF"]
    p.inputs["Roughness"].default_value = 0.8
    uv = n.new("ShaderNodeUVMap")
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(uv.outputs[0], sep.inputs[0])
    # centre dashes
    c = n.new("ShaderNodeMath"); c.operation = 'SUBTRACT'; c.inputs[1].default_value = 0.5; l.new(sep.outputs[0], c.inputs[0])
    ca = n.new("ShaderNodeMath"); ca.operation = 'ABSOLUTE'; l.new(c.outputs[0], ca.inputs[0])
    cl = n.new("ShaderNodeMath"); cl.operation = 'LESS_THAN'; cl.inputs[1].default_value = 0.012; l.new(ca.outputs[0], cl.inputs[0])
    dv = n.new("ShaderNodeMath"); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = 6.0; l.new(sep.outputs[1], dv.inputs[0])
    fr = n.new("ShaderNodeMath"); fr.operation = 'FRACT'; l.new(dv.outputs[0], fr.inputs[0])
    dl = n.new("ShaderNodeMath"); dl.operation = 'LESS_THAN'; dl.inputs[1].default_value = 0.5; l.new(fr.outputs[0], dl.inputs[0])
    dash = n.new("ShaderNodeMath"); dash.operation = 'MULTIPLY'; l.new(cl.outputs[0], dash.inputs[0]); l.new(dl.outputs[0], dash.inputs[1])
    # edge lines
    el = n.new("ShaderNodeMath"); el.operation = 'GREATER_THAN'; el.inputs[1].default_value = 0.44; l.new(ca.outputs[0], el.inputs[0])
    eh = n.new("ShaderNodeMath"); eh.operation = 'LESS_THAN'; eh.inputs[1].default_value = 0.465; l.new(ca.outputs[0], eh.inputs[0])
    edge = n.new("ShaderNodeMath"); edge.operation = 'MULTIPLY'; l.new(el.outputs[0], edge.inputs[0]); l.new(eh.outputs[0], edge.inputs[1])
    paint = n.new("ShaderNodeMath"); paint.operation = 'MAXIMUM'; l.new(dash.outputs[0], paint.inputs[0]); l.new(edge.outputs[0], paint.inputs[1])
    tc = n.new("ShaderNodeTexCoord")
    nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 3; nz.inputs["Detail"].default_value = 8
    l.new(tc.outputs["Object"], nz.inputs["Vector"])
    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = hexcol("#4a4642"); ramp.color_ramp.elements[1].color = hexcol("#6b655e")
    l.new(nz.outputs["Fac"], ramp.inputs[0])
    mix = n.new("ShaderNodeMix"); mix.data_type = 'RGBA'
    mix.inputs[7].default_value = hexcol("#f1ead8")
    l.new(paint.outputs[0], mix.inputs["Factor"]); l.new(ramp.outputs[0], mix.inputs[6])
    l.new(mix.outputs[2], p.inputs["Base Color"])
    # dusty edges: fade toward ground colour near the sides
    b = n.new("ShaderNodeBump"); b.inputs["Strength"].default_value = 0.2
    l.new(nz.outputs["Fac"], b.inputs["Height"]); l.new(b.outputs["Normal"], p.inputs["Normal"])
    _MATS["road"] = m
    return m


def road(name, xfn, ground, y0=-700, y1=-12, width=6.0, step=2.0):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rows = []
    y = y0
    vs = []
    while y <= y1 + 1e-6:
        x = xfn(y)
        dx = (xfn(y + 0.5) - xfn(y - 0.5))
        tang = Vector((dx, 1.0, 0)).normalized()
        nrm = Vector((tang.y, -tang.x, 0))
        row = []
        for k in range(9):
            u = k / 8
            p = Vector((x, y, 0)) + nrm * (u - 0.5) * width
            row.append((bm.verts.new((p.x, p.y, ground(p.x, p.y) + 0.06)), u, y - y0))
        rows.append(row)
        y += step
    for j in range(len(rows) - 1):
        for k in range(8):
            a, b, c, d = rows[j][k], rows[j][k + 1], rows[j + 1][k + 1], rows[j + 1][k]
            f = bm.faces.new((a[0], b[0], c[0], d[0]))
            for loop, src in zip(f.loops, (a, b, c, d)):
                loop[uvl].uv = (src[1], src[2])
    ob = mesh_from_bm(name, bm, mat_road())
    return ob
