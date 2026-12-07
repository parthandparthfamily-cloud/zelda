"""Shot list for 'The Fort That Closes At Sunset' — every shot is cut on the narration's word timings."""
import bpy, math, random, json, os
from mathutils import Vector
from core import *
from core import _MATS, _fcurves
from chars import *
from sets import *
from city import *

HERE = os.path.dirname(os.path.abspath(__file__))
WORDS = json.load(open(os.path.join(HERE, "data", "script.json")))["words"]

# shot boundaries in seconds (cut points); last = end of film (audio 148.43s + tail)
CUTS = [0.0, 4.55, 7.5, 9.55, 16.3, 18.2, 21.65, 24.8, 29.3, 34.8, 36.6, 39.5, 45.15, 46.75, 51.45, 54.85,
        60.0, 64.1, 67.4, 71.3, 77.7, 81.7, 85.6, 91.0, 97.7, 102.25, 106.5, 109.05, 114.2, 117.1, 119.3,
        122.35, 126.35, 128.85, 132.45, 136.25, 140.6, 143.45, 149.5]
TOTAL_FRAMES = round(CUTS[-1] * FPS)


class Ctx:
    def __init__(self, idx, preview=False):
        self.idx = idx
        self.F0 = round(CUTS[idx] * FPS)
        self.F1 = round(CUTS[idx + 1] * FPS)
        self.N = self.F1 - self.F0
        self.preview = preview

    def L(self, t):
        """local frame (1-based) for absolute time t (seconds)."""
        return round(t * FPS) - self.F0 + 1

    def words(self, t0, t1):
        return [(w["start"], w["end"]) for w in WORDS if w["start"] >= t0 - 0.01 and w["end"] <= t1 + 0.01]


# ------------------------------------------------------------------ lighting presets

LIGHT = {
    'afternoon': dict(el=32, az=245, energy=4.6, color="#ffe6c4", sky=0.32,
                      cam_sky=("#f3dcc0", "#c4dbee", "#3d84d6", "#ffe2b0"), glow=0.45,
                      grade=dict(warmth=(1.04, 1.0, 0.94), saturation=1.12, bloom=0.35, vignette=0.3, haze=0.55,
                                 haze_color="#f0dcc0")),
    'late': dict(el=20, az=248, energy=4.4, color="#ffd7a6", sky=0.3,
                 cam_sky=("#f8d2a2", "#d6d9e2", "#4a86cf", "#ffcf8f"), glow=0.7,
                 grade=dict(warmth=(1.07, 1.0, 0.9), saturation=1.12, bloom=0.4, vignette=0.32, haze=0.6,
                            haze_color="#f3d1a8")),
    'golden': dict(el=11, az=250, energy=4.2, color="#ffbf80", sky=0.28,
                   cam_sky=("#ffc589", "#f1cfb4", "#5d86c8", "#ffb460"), glow=1.0,
                   grade=dict(warmth=(1.1, 1.0, 0.86), saturation=1.15, bloom=0.5, vignette=0.35, haze=0.7,
                              haze_color="#f6c48e")),
    'sunset': dict(el=1.5, az=252, energy=3.0, color="#ffa266", sky=0.22,
                   cam_sky=("#ff8f4a", "#f2a27e", "#6a69a8", "#ffa850"), glow=1.6, disc=6.0,
                   grade=dict(warmth=(1.08, 0.99, 0.9), saturation=1.06, bloom=0.7, vignette=0.4, haze=0.8,
                              haze_color="#f7a878")),
    'dusk': dict(el=-4, az=252, energy=0.0, color="#ff8a50", sky=0.18,
                 cam_sky=("#e9805a", "#8e6a9c", "#1f2a5e", "#ff9a60"), glow=1.0,
                 moon=dict(el=35, az=110, energy=1.3, color="#a9bcff"), ambient=("#7a6aa0", 0.8),
                 grade=dict(warmth=(0.98, 0.97, 1.06), saturation=1.1, bloom=0.8, vignette=0.45, haze=0.6,
                            haze_color="#7c6a9a")),
    'night': dict(el=-20, az=252, energy=0.0, color="#000000", sky=0.12, night=True,
                  cam_sky=("#2a3a70", "#1c2654", "#0a1030"),
                  moon=dict(el=38, az=120, energy=1.9, color="#9fb6ff"), ambient=("#4a64a8", 0.7),
                  grade=dict(warmth=(0.92, 0.97, 1.12), saturation=1.05, bloom=0.9, vignette=0.5, haze=0.5,
                             haze_color="#2c3a6a")),
    'story': dict(el=18, az=100, energy=4.3, color="#ffd39a", sky=0.3,
                  cam_sky=("#ffd8a8", "#f4dcc0", "#76a3d8", "#ffe0a0"), glow=0.9,
                  grade=dict(warmth=(1.12, 1.0, 0.84), saturation=1.0, bloom=0.6, vignette=0.55, haze=0.6,
                             haze_color="#f6d6a8", lift=(1.03, 1.0, 0.95))),
    'magic': dict(el=-10, az=252, energy=0.0, color="#000000", sky=0.14,
                  cam_sky=("#6a3a8a", "#3a2466", "#120c2e", "#a060ff"), glow=0.4,
                  moon=dict(el=30, az=200, energy=1.5, color="#a9b4ff"), ambient=("#4a4a9a", 0.6),
                  grade=dict(warmth=(0.95, 0.95, 1.1), saturation=1.05, bloom=0.9, vignette=0.55, haze=0.45,
                             haze_color="#3a3070")),
    'war': dict(el=3, az=252, energy=2.6, color="#ff6a30", sky=0.2,
                cam_sky=("#ff7a3a", "#b8483a", "#3a2236", "#ff8a40"), glow=1.4, disc=3,
                grade=dict(warmth=(1.08, 0.95, 0.88), saturation=1.0, bloom=0.9, vignette=0.55, haze=0.7,
                           haze_color="#8a3a22")),
}


class Rig:
    pass


def lighting(kind, az=None, el=None, preview=False, disc=None):
    P = dict(LIGHT[kind])
    if disc is not None:
        P['disc'] = disc
    rig = Rig()
    rig.kind = kind
    a = P['az'] if az is None else az
    e = P['el'] if el is None else el
    rig.az, rig.el = a, e
    rig.sun = sun("Sun", max(e, -2), a, P['energy'], P['color'], angle=1.5)
    if P['energy'] <= 0:
        rig.sun.data.energy = 0.0
    if 'moon' in P:
        m = P['moon']
        rig.moon = sun("Moon", m['el'], m['az'], m['energy'], m['color'], angle=1.0)
    rig.world = world_sky(max(e, -6), a, strength=P['sky'], cam_sky=P['cam_sky'], glow_amt=P.get('glow', 0.5),
                          disc_strength=P.get('disc', 0.0), sun_size=2.5, ambient=P.get('ambient'))
    if P.get('night'):
        stars()
    sc = bpy.context.scene
    g = dict(P['grade'])
    rig.nt = compositor(sc, haze_color=g.pop('haze_color'), haze=g.pop('haze'), **g)
    return rig


def add_fade(sc, frames_vals, color="#000000", name="Fade"):
    """Append a final mix-to-colour node to the compositor, keyed (frame, amount)."""
    nt = sc.node_tree
    comp = [n for n in nt.nodes if n.type == 'COMPOSITE'][0]
    src = comp.inputs[0].links[0].from_socket
    mx = nt.nodes.new("CompositorNodeMixRGB"); mx.name = name
    mx.inputs[2].default_value = hexcol(color)
    nt.links.new(src, mx.inputs[1])
    nt.links.new(mx.outputs[0], comp.inputs[0])
    for f, v in frames_vals:
        mx.inputs[0].default_value = v
        mx.inputs[0].keyframe_insert("default_value", frame=f)
    return mx


def key_light(rig, frames):
    """frames: list of (frame, el, az, energy, color)."""
    for f, e, a, en, col in frames:
        key_sun(rig.sun, f, max(e, -2), a, en, col)
        key_sky(rig.world, f, elevation=e, azimuth=a)
        # update camera-sky sun dot
        dn = rig.world.node_tree.nodes.get("SunDot")
        if dn:
            sv = sun_vector(e, a)
            dn.inputs[1].default_value = (sv.x, sv.y, sv.z)
            dn.inputs[1].keyframe_insert("default_value", frame=f)


def rim_light(target, from_dir, dist=4.0, energy=300, color="#ffd9b0", size=2.0, height=1.0):
    t = Vector(target)
    d = Vector(from_dir).normalized()
    loc = t + d * dist + Vector((0, 0, height))
    return area_light("Rim", tuple(loc), tuple(t), energy=energy, size=size, color=color)


def fill_light(target, from_dir, dist=5.0, energy=150, color="#bcd4ff", size=4.0, height=1.0):
    t = Vector(target)
    d = Vector(from_dir).normalized()
    loc = t + d * dist + Vector((0, 0, height))
    return area_light("Fill", tuple(loc), tuple(t), energy=energy, size=size, color=color)


def cam_anim(ctx, keys, fstop=2.8, shake=0.0):
    cam = camera(lens=keys[0][3])
    animate_camera(cam, keys, fstop=fstop)
    if shake:
        add_camera_shake(cam, amp=shake)
    return cam


def pos(x, y, dz=0.0):
    return (x, y, gz(x, y) + dz)


def finish_char(ch, ctx, f0=None, f1=None):
    ch.idle(1, ctx.N + 10)
    ch.blinks(1, ctx.N + 10)
    ch.bake(f0 or 1, f1 or ctx.N + 2)


# ================================================================== SHOTS

def s01(ctx):
    """There's a fort in India where the government itself tells you not to come in after dark."""
    City(era="present", region=(-70, 70, -60, 160))
    rig = lighting('dusk')
    g = bpy.data.objects.get("gate")
    # doors closed, ominous
    # warm last light on the board, cool everything else
    bats("bat", 9, (0, 10), 1, ctx.N + 2, radius=22, height=24)
    moon((900, 1800, 700), r=55)
    point_light("gatelamp", (3.2, -6.2, 4.2), energy=60, color="#ffb060", radius=0.2)
    cam_anim(ctx, [(1, (6, -58, 1.6), (0, 0, 7.5), 30), (ctx.N + 1, (4, -40, 2.4), (0, 0, 8.5), 32)], fstop=5.6)
    sc = bpy.context.scene
    for o in bpy.data.objects:
        if o.name.startswith("gate_hinge"):
            o.rotation_euler = (0, 0, 0)
    add_fade(sc, [(1, 1.0), (10, 0.0)])


def s02(ctx):
    """Imagine you're on a road in India and the hills get quieter..."""
    City(era="present", region=(-60, 60, -40, 150), houses=True)
    rig = lighting('afternoon', az=235)
    car_ = car("taxi")
    y0, y1 = -330, -255
    N = ctx.N
    for f in range(1, N + 3):
        u = (f - 1) / (N + 1)
        y = y0 + (y1 - y0) * u
        x = road_x(y) + 1.4
        dx = road_x(y + 1) - road_x(y)
        car_.location = (x, y, gz(x, y) + 0.05 + 0.02 * math.sin(f * 1.3))
        car_.rotation_euler = (0, 0, math.atan2(-dx, 1) + math.pi)
        car_.keyframe_insert('location', frame=f); car_.keyframe_insert('rotation_euler', frame=f)
    # dust trail
    for k in range(4):
        f = 5 + k * 16
        u = (f - 1) / (N + 1)
        y = y0 + (y1 - y0) * u - 2.5
        dust_puff(f"cdust{k}", (road_x(y) + 1.4, y, gz(road_x(y), y) + 0.2), f, size=0.8, n=5, seed=k, life=30)
    ground_scatter("roadsc", (-40, 40, -360, -230), G, n=500, seed=3, exclude=lambda x, y: abs(x - road_x(y)) < 3.6)
    scatter_vegetation("roadveg", 80, (-80, 80, -380, -200), G, seed=8,
                       exclude=lambda x, y: abs(x - road_x(y)) < 6)
    cam_anim(ctx, [(1, (-9, -345, 7.5), (road_x(-322) + 1.4, -322, 1.5), 38),
                   (N + 1, (-6, -286, 9.5), (road_x(-250), -230, 4), 32)], fstop=8, shake=0.003)


def phone_shot(ctx, bars_keys, time_text, rig_kind, bg_target, cam_loc, phone_loc, focus_rack=None, az=None, el=None,
               hand_skin="#b98262"):
    rig = lighting(rig_kind, az=az, el=el)
    ph, texts = phone("phone", time_text=time_text, bars=4, battery=0.35, screen_text="")
    ph.location = phone_loc
    # rotate phone to face camera
    d = Vector(cam_loc) - Vector(phone_loc)
    ph.rotation_euler = (0, 0, math.atan2(d.x, -d.y))
    ph.rotation_euler.x = -0.15
    # hand holding it: palm behind the phone, fingers curl round the right edge, thumb on the left edge
    sk = mat_skin(hand_skin)
    palm = sphere("palm", r=0.045, mat=sk, scale=(1.0, 0.45, 1.15))
    palm.parent = ph; palm.location = (0.0, 0.018, -0.115)
    for i in range(3):
        fg = capsule(f"finger{i}", r=0.0095, length=0.018, mat=sk, anchor='bottom')
        fg.parent = ph; fg.location = (0.036, 0.004, -0.128 + i * 0.019); fg.rotation_euler = (0, -1.57, 0.35)
        tip = sphere(f"ftip{i}", r=0.0098, mat=sk)
        tip.parent = ph; tip.location = (0.039, -0.006, -0.128 + i * 0.019)
    th = capsule("thumb", r=0.0115, length=0.026, mat=sk, anchor='bottom')
    th.parent = ph; th.location = (-0.036, 0.004, -0.14); th.rotation_euler = (0, 0.6, 0)
    wrist = capsule("wrist", r=0.03, length=0.06, mat=sk, anchor='top')
    wrist.parent = ph; wrist.location = (0.0, 0.03, -0.15); wrist.rotation_euler = (0.6, 0.0, 0.15)
    sleeve = capsule("sleeve", r=0.04, length=0.25, mat=mat_cloth("#f2c43a"), anchor='top')
    sleeve.parent = ph; sleeve.location = (0.0, 0.06, -0.2); sleeve.rotation_euler = (0.6, 0.0, 0.15)
    # big signal icon in the middle of the screen
    for i in range(4):
        hh = 0.008 + 0.006 * i
        bb = box(f"phone_bigbar{i}", (0.0075, 0.0006, hh), (-0.016 + i * 0.0105, -0.0052, -0.098), mat=mat_emit("phone_ui", "#ffffff", 3.0), bevel=0.0)
        bb.parent = ph
    # signal bars animation: bars objects named phone_bar*
    bars = sorted([o for o in bpy.data.objects if o.name.startswith("phone_bar")], key=lambda o: o.location.x)
    bars += sorted([o for o in bpy.data.objects if o.name.startswith("phone_bigbar")], key=lambda o: o.location.x)
    on = mat_emit("phone_ui", "#ffffff", 3.0)
    for f, nb in bars_keys:
        for i, b in enumerate(bars):
            b.scale = (1, 1, 1) if (i % 4) < nb else (1, 1, 0.12)
            b.keyframe_insert('scale', frame=f)
            for fc in _fcurves(b.animation_data.action):
                for k in fc.keyframe_points:
                    k.interpolation = 'CONSTANT'
    # gentle hand motion
    base = ph.location.copy()
    for f in range(1, ctx.N + 3, 3):
        ph.location = base + Vector((0.004 * math.sin(f / 9), 0.003 * math.sin(f / 13), 0.004 * math.sin(f / 7)))
        ph.keyframe_insert('location', frame=f)
    cam = camera(lens=50)
    cam.location = cam_loc
    cam.rotation_euler = look_at_rot(cam_loc, phone_loc)
    cam.data.dof.use_dof = True
    cam.data.dof.aperture_fstop = 2.0
    fd_phone = (Vector(phone_loc) - Vector(cam_loc)).length
    if focus_rack:
        for f, which in focus_rack:
            cam.data.dof.focus_distance = fd_phone if which == 'phone' else 60.0
            cam.data.dof.keyframe_insert('focus_distance', frame=f)
    else:
        cam.data.dof.focus_distance = fd_phone
    # slight camera drift
    for f in (1, ctx.N + 2):
        cam.location = Vector(cam_loc) + Vector((0.0, 0.03 * (f > 1), 0.0))
        cam.keyframe_insert('location', frame=f)
    return rig, ph, texts


def s02b(ctx):
    """...and your phone drops to one bar."""
    City(era="present", region=(-40, 40, -40, 120), houses=True, temples=False)
    ground_scatter("roadsc", (-30, 30, -290, -240), G, n=300, seed=3, exclude=lambda x, y: abs(x - road_x(y)) < 3.6)
    scatter_vegetation("roadveg", 60, (-60, 60, -330, -180), G, seed=8, exclude=lambda x, y: abs(x - road_x(y)) < 6)
    x, y = road_x(-262) + 4.5, -262
    z = gz(x, y)
    cam_loc = (x - 0.1, y - 0.45, z + 1.55)
    phone_loc = (x, y + 0.0, z + 1.5)
    phone_shot(ctx, [(1, 3), (ctx.L(8.1), 2), (ctx.L(8.7), 1)], "4:12", 'afternoon', None, cam_loc, phone_loc, az=235)


def s03(ctx):
    """Then you see it: a whole city of stone climbing up the side of a mountain..."""
    City(era="present")
    rig = lighting('afternoon', az=240)
    t = tourist()
    tx, ty = road_x(-58) + 0.8, -58
    t.place(tx, ty, gz(tx, ty), math.pi)  # facing north (+Y)
    t.look_at(1, ctx.N + 5, (0, 120, 30), fade=0)
    t.pose(ctx.L(10.4), ctx.N + 5, {'brow': 0.6, 'mouth': 0.35})
    finish_char(t, ctx)
    N = ctx.N
    cam_anim(ctx, [(1, (tx + 1.1, ty - 3.4, gz(tx, ty) + 1.75), (tx + 0.1, ty + 12, gz(tx, ty) + 2.4), 30),
                   (ctx.L(12.5), (tx + 3, ty - 9, gz(tx, ty) + 9), (0, 40, 12), 28),
                   (N + 1, (12, -120, 48), (0, 75, 18), 26)], fstop=11)


def s04(ctx):
    """Not a single person lives in any of it."""
    City(era="present", region=(-50, 50, -10, 120))
    rig = lighting('afternoon', az=238)
    # dust devils & a tumbling dry bush along the empty street
    tb = bush("tumble", seed=5, size=0.45, mat_leaf=mat_basic("drybush", "#a8925a", rough=0.9))
    for f in range(1, ctx.N + 3, 2):
        u = f / ctx.N
        x = -3 + 4 * u; y = 30 + 3 * u
        tb.location = (x, y, gz(x, y) + 0.35 + 0.25 * abs(math.sin(f / 3)))
        tb.rotation_euler = (f * 0.25, f * 0.1, 0)
        tb.keyframe_insert('location', frame=f); tb.keyframe_insert('rotation_euler', frame=f)
    for k in range(3):
        dust_puff(f"sd{k}", pos(-2 + k * 2, 31 + k), 3 + k * 12, size=0.9, n=5, seed=k, life=36, color="#d7b88e")
    cam_anim(ctx, [(1, pos(3.5, 22, 0.6), pos(-1, 60, 2.5), 24), (ctx.N + 1, pos(1.0, 24, 0.8), pos(-1, 60, 2.5), 24)],
             fstop=6)


def board_pos():
    return Vector((BOARD.x, BOARD.y, gz(BOARD.x, BOARD.y)))


def board_front(dist):
    a = math.radians(-18)
    f = Vector((math.sin(a), -math.cos(a), 0))
    return board_pos() + f * dist


def s05(ctx):
    """At the entrance there's a board from the Archaeological Survey of India."""
    City(era="present", region=(-50, 50, -60, 100))
    rig = lighting('afternoon', az=240)
    t = tourist()
    stand = board_front(2.0)
    t.place(1.5, -26, gz(1.5, -26), math.pi)
    t.walk([(1, (1.0, -27)), (ctx.L(20.6), (stand.x, stand.y))], ground=gz)
    heading = math.atan2(math.sin(math.radians(-18)) * -1 * -1, 1)
    t.look_at(ctx.L(19.6), ctx.N + 5, tuple(board_pos() + Vector((0, 0, 2.2))), fade=10)
    finish_char(t, ctx)
    bp = board_pos()
    cam_anim(ctx, [(1, tuple(bp + Vector((2.4, -2.6, 1.5))), (1.5, -22, 1.2), 30),
                   (ctx.N + 1, tuple(bp + Vector((2.0, -3.4, 1.6))), (stand.x - 0.6, stand.y + 0.4, gz(stand.x, stand.y) + 1.6), 32)],
             fstop=4)
    rim_light((stand.x, stand.y, stand.z + 1.4), (0.3, 1, 0.2), energy=250)


def s06(ctx):
    """You expect opening hours, nine to five or something."""
    City(era="present", region=(-40, 40, -60, 60), vegetation=True)
    rig = lighting('afternoon', az=240)
    t = tourist()
    stand = board_front(2.0)
    a = math.radians(-18)
    t.place(stand.x, stand.y, gz(stand.x, stand.y), math.pi + a)
    bp = board_pos()
    # reading: eyes scan left-right, little shrug on "or something"
    t.look_at(1, ctx.N + 5, tuple(bp + Vector((0, 0, 2.5))), fade=0)

    def scan(f):
        return {'eye_rz': 0.18 * math.sin(f / 7.0)}
    t.add(1, ctx.L(23.2), scan)
    t.pose(ctx.L(23.2), ctx.L(24.5), {'shL_ry': -0.35, 'shR_ry': 0.35, 'elL': -1.2, 'elR': -1.2, 'brow': 0.5,
                                       'smile': 0.8, 'nk_ry': 0.12}, fade=5)
    finish_char(t, ctx)
    head = Vector((stand.x, stand.y, gz(stand.x, stand.y) + 1.5))
    f = Vector((math.sin(a), -math.cos(a), 0))
    cam_loc0 = head + f * -1.15 * -1 + Vector((0, 0, 0.0))
    cam_loc0 = head + (bp - head).normalized() * 1.7 + Vector((0.3, 0, -0.05))
    cam_loc1 = head + (bp - head).normalized() * 1.4 + Vector((0.25, 0, -0.03))
    cam_anim(ctx, [
             (1, tuple(cam_loc0), tuple(head + Vector((0, 0, -0.12))), 42),
             (ctx.N + 1, tuple(cam_loc1), tuple(head + Vector((0, 0, -0.1))), 45)], fstop=2.2)
    rim_light(tuple(head), (-0.2, -1, 0.3), dist=3, energy=220, color="#ffe2b5")
    fill_light(tuple(head), (1, 0.5, 0), dist=3, energy=80)


def s07(ctx):
    """Instead it says: entry before sunrise and after sunset is strictly prohibited."""
    City(era="present", region=(-40, 40, -60, 60))
    rig = lighting('afternoon', az=240)
    lines = bpy.data.objects.get("asi_warn0"), bpy.data.objects.get("asi_warn1"), bpy.data.objects.get("asi_warn2")
    # highlight each line as spoken (soft warm glow + slight scale pop)
    glow = mat_emit("warnglow", "#fff3c0", 2.5)
    times = [(25.78, 26.9), (27.28, 27.98), (28.24, 29.12)]
    for ln, (t0, t1) in zip(lines, times):
        if ln is None:
            continue
        ln.data.materials.clear(); ln.data.materials.append(mat_basic("asi_white_e", "#f7f4ec", rough=0.5,
                                                                      emission="#fff6d0", emission_strength=0.0))
        mat = ln.data.materials[0]
        s0 = ln.scale.copy()
        for f, sc_, em in [(ctx.L(t0) - 2, 1.0, 0.0), (ctx.L(t0) + 3, 1.08, 1.2), (ctx.L(t1) + 8, 1.0, 0.35)]:
            ln.scale = (sc_, sc_, sc_); ln.keyframe_insert('scale', frame=f)
    # make one shared emissive material keyed per line is complex; use per-line copies
    for i, (ln, (t0, t1)) in enumerate(zip(lines, times)):
        m = mat_basic(f"asi_line{i}", "#f7f4ec", rough=0.5, emission="#fff3c8", emission_strength=0.0)
        ln.data.materials.clear(); ln.data.materials.append(m)
        key_emission(m, [(ctx.L(t0) - 2, 0.0), (ctx.L(t0) + 3, 1.6), (ctx.L(t1) + 8, 0.5)])
    bp = board_pos()
    a = math.radians(-18)
    f = Vector((math.sin(a), -math.cos(a), 0))
    side = Vector((math.cos(a), math.sin(a), 0))
    ctr = bp + Vector((0, 0, 2.05))
    cam_anim(ctx, [
             (1, tuple(ctr + f * 2.4 + side * 0.3 + Vector((0, 0, 0.45))), tuple(ctr + Vector((0, 0, 0.45))), 50),
             (ctx.L(26.0), tuple(ctr + f * 2.0 + side * 0.15 + Vector((0, 0, 0.12))), tuple(ctr + Vector((0, 0, 0.1))), 50),
             (ctx.N + 1, tuple(ctr + f * 1.75 + Vector((0, 0, -0.1))), tuple(ctr + Vector((0, 0, -0.15))), 50)], fstop=4)


def s08(ctx):
    """It doesn't say 6 p.m. or 7. It says sunset — as if the sun itself is the one locking the door."""
    City(era="present", region=(-60, 60, -60, 140))
    rig = lighting('golden', az=318, el=19, disc=5.0)
    N = ctx.N
    key_light(rig, [(1, 19, 318, 4.2, "#ffc58a"), (ctx.L(31.8), 12, 318, 3.8, "#ffab66"),
                    (N + 1, 4.0, 318, 2.6, "#ff8a4a")])
    g = None
    hinges = [o for o in bpy.data.objects if o.name.startswith("gate_hinge")]
    for h in hinges:
        sx = 1 if h.location.x > 0 else -1
        for f, op in [(1, 1.0), (ctx.L(32.4), 1.0), (ctx.L(34.6), 0.0)]:
            h.rotation_euler = (0, 0, sx * op * math.radians(100))
            h.keyframe_insert('rotation_euler', frame=f)
    cam_anim(ctx, [(1, pos(30, -34, 1.4), (-6, 4, 10.5), 32), (N + 1, pos(27, -31, 1.2), (-6, 4, 10.0), 33)], fstop=8)


def s09(ctx):
    """You laugh. It's just a ruin."""
    City(era="present", region=(-50, 50, -60, 100))
    rig = lighting('afternoon', az=240)
    t = tourist()
    x, y = 2.5, -15.5
    t.place(x, y, gz(x, y), math.radians(195))
    t.laugh(ctx.L(34.9), ctx.L(36.5))
    t.pose(ctx.L(35.6), ctx.N + 5, {'shL_rx': -0.4, 'elL': -1.3, 'shL_ry': -0.3}, fade=6)  # hand to belly
    t.add(ctx.L(35.6), ctx.N + 5, lambda f: {'nk_rz': 0.25 * ease((f - ctx.L(35.6)) / 10)})
    finish_char(t, ctx)
    head = Vector((x, y, gz(x, y) + 1.5))
    fwd = Vector((math.sin(math.radians(195)), -math.cos(math.radians(195)), 0))
    cam_anim(ctx, [
             (1, tuple(head + fwd * 2.2 + Vector((0.6, 0, -0.3))), tuple(head + Vector((0, 0, -0.15))), 40),
             (ctx.N + 1, tuple(head + fwd * 1.9 + Vector((0.5, 0, -0.3))), tuple(head + Vector((0, 0, -0.1))), 42)], fstop=2.8)
    rim_light(tuple(head), (-0.5, 1, 0.4), energy=300)
    fill_light(tuple(head), (1, -0.6, 0), energy=90)


def s10(ctx):
    """So you buy your ticket and walk in. It's beautiful."""
    City(era="present", region=(-50, 50, -60, 110))
    rig = lighting('afternoon', az=240)
    t = tourist()
    t.place(1.6, -15, gz(1.6, -15), math.pi)
    t.walk([(1, (1.6, -15)), (ctx.L(37.4), (0.6, -9)), (ctx.L(38.8), (0.0, 0)), (ctx.N + 1, (0.0, 6))], ground=gz)
    # ticket in right hand held up briefly
    tk = box("ticket", (0.07, 0.003, 0.12), (0, -0.02, -0.06), mat=mat_basic("ticketpaper", "#f7e7a8", rough=0.6), bevel=0.003)
    tk.parent = t.parts['handR']
    t.pose(1, ctx.L(37.6), {'shR_rx': -0.8, 'elR': -1.5}, fade=4)
    t.look_at(ctx.L(38.6), ctx.N + 5, (0, 60, 12), fade=8)
    finish_char(t, ctx)
    N = ctx.N
    cam_anim(ctx, [(1, pos(3.8, -20.5, 1.7), pos(1.4, -12, 1.4), 32),
                   (ctx.L(38.3), pos(1.6, -10.5, 1.8), pos(0.3, 2, 2.0), 30),
                   (N + 1, pos(0.6, -2.0, 2.2), pos(0, 40, 4.0), 26)], fstop=5.6, shake=0.002)


def s11(ctx):
    """There are rows of shops with no roofs and a long market street where people once sold spices and silver."""
    c = City(era="present", region=(-40, 40, -10, 120))
    rig = lighting('afternoon', az=238)
    # ghostly memories of the bazaar fade in on "spices and silver"
    ghost_spice = mat_glow_fade("ghost_spice", "#ffb04a", strength=3.0, alpha=0.0)
    ghost_silver = mat_glow_fade("ghost_silver", "#cfe6ff", strength=3.0, alpha=0.0)
    r = random.Random(4)
    for side in (-1, 1):
        for k in range(10):
            y = 16 + k * 3.25 + r.uniform(-0.3, 0.3)
            if y > 70:
                break
            x = side * 6.6
            z = gz(side * 7.5, y) + 0.25
            for j in range(2):
                hp = lathe(f"gh{side}{k}{j}", [(0.35, 0), (0.25, 0.2), (0.0, 0.4)], segs=20,
                           mat=ghost_spice if (k + j) % 2 == 0 else ghost_silver)
                hp.location = (x, y - 0.5 + j, z)
    key_fade(ghost_spice, [(ctx.L(43.6), 0.0), (ctx.L(44.2), 0.55), (ctx.N + 2, 0.45)])
    key_fade(ghost_silver, [(ctx.L(44.4), 0.0), (ctx.L(44.9), 0.55), (ctx.N + 2, 0.45)])
    sparkles("gsp", (0, 30, gz(0, 30) + 1), n=40, spread=6, color="#ffd89a", strength=8, f0=ctx.L(43.6), f1=ctx.N + 2, rise=1.2)
    cam_anim(ctx, [(1, pos(0, 6, 9), pos(0, 45, 1.5), 28), (ctx.N + 1, pos(0.5, 20, 3.0), pos(0, 55, 2.5), 28)], fstop=8)


def s12(ctx):
    """Monkeys watch you from the walls."""
    c = City(era="present", region=(-40, 40, -10, 90))
    rig = lighting('afternoon', az=238)
    wx, wy = -7.0, 34
    # clear the west shop rows around the monkey wall so the camera has room
    for ob in list(bpy.data.objects):
        if ob.name.startswith("shop") and ob.type == 'MESH':
            bb = [ob.matrix_world @ Vector(cc) for cc in ob.bound_box]
            xs = [v.x for v in bb]; ys = [v.y for v in bb]
            if max(xs) < -3 and min(ys) < wy + 10 and max(ys) > wy - 10:
                bpy.data.objects.remove(ob, do_unlink=True)
    z0 = gz(wx, wy)
    w = box("monkeywall", (9, 1.0, 3.4), (wx, wy, z0 - 0.5), rot=(0, 0, math.pi / 2), mat=m_stone(), bevel=0.06)
    t = tourist()
    t.place(-3, 28, gz(-3, 28), math.pi)
    t.walk([(1, (-3.2, 27)), (ctx.N + 1, (-2.8, 31.5))], ground=gz)
    t.look_at(ctx.L(45.7), ctx.N + 5, (wx, wy, z0 + 3.5), fade=8)
    finish_char(t, ctx)
    monkeys = []
    for i, (dy, s, rz) in enumerate([(-1.8, 1.3, 0.55), (0.2, 1.1, 0.95), (2.0, 1.4, 0.7)]):
        m = Monkey(f"monkey{i}", seed=i, scale=s)
        m.root.location = (wx + 0.15, wy + dy, z0 + 2.9)
        m.root.rotation_euler = (0, 0, rz)   # local -y is the face; rz turns it toward the camera
        # heads follow the tourist (turn slightly), staggered
        m.animate(1, ctx.N + 2, look_targets=[(1, 0.0, 0.0), (8 + i * 5, -0.4 + 0.2 * i, 0.25), (ctx.N + 2, -0.6 + 0.2 * i, 0.3)], seed=i)
        monkeys.append(m)
    cam_anim(ctx, [(1, (wx + 3.0, wy - 2.8, z0 + 3.2), (wx, wy + 0.2, z0 + 3.2), 40),
                   (ctx.N + 1, (wx + 2.7, wy - 2.2, z0 + 3.25), (wx, wy + 0.2, z0 + 3.2), 42)], fstop=2.8)
    rim_light((wx, wy, z0 + 3.4), (-1, 0.6, 0.4), energy=500)


def s13(ctx):
    """And everywhere you look are houses that seem perfectly fine — except none of them has a roof."""
    City(era="present", region=(-110, 20, 0, 140))
    rig = lighting('afternoon', az=238)
    cam_anim(ctx, [(1, (-30, 10, 42), (-48, 60, 6), 30), (ctx.L(49.8), (-38, 40, 30), (-48, 72, 4), 28),
                   (ctx.N + 1, (-42, 52, 22), (-48, 76, 3), 26)], fstop=11)


def s14(ctx):
    """A guide catches up with you. 'You want to know why?' he says."""
    City(era="present", region=(-50, 50, 0, 110))
    rig = lighting('afternoon', az=238)
    t = tourist()
    tx, ty = 1.8, 47
    t.place(tx, ty, gz(tx, ty), math.radians(150))
    gd = guide()
    gd.place(-6, 40, gz(-6, 40), 0)
    gd.walk([(1, (-7.5, 39.5)), (ctx.L(52.7), (0.7, 46.0))], ground=gz)
    gd.look_at(ctx.L(52.4), ctx.N + 5, (tx, ty, gz(tx, ty) + 1.5), fade=6)
    gd.talk(ctx.L(52.9), ctx.L(53.8), words=ctx.words(52.9, 53.75))
    gd.pose(ctx.L(53.0), ctx.N + 5, {'shR_rx': -0.9, 'elR': -1.0, 'shR_rz': 0.3}, fade=6)
    t.look_at(ctx.L(52.2), ctx.N + 5, (0.7, 46.0, gz(0.7, 46) + 1.5), fade=8)
    t.pose(ctx.L(53.4), ctx.N + 5, {'brow': 0.5}, fade=4)
    finish_char(t, ctx); finish_char(gd, ctx)
    sc = bpy.context.scene
    mid = Vector((1.2, 46.5, gz(1.2, 46.5) + 1.4))
    cam_anim(ctx, [(1, tuple(mid + Vector((3.9, -4.1, 0.1))), tuple(mid + Vector((-1.4, 0, -0.1))), 30),
                   (ctx.N + 1, tuple(mid + Vector((3.1, -3.3, 0.15))), tuple(mid + Vector((-0.1, 0, 0))), 31)], fstop=3.5)
    rim_light(tuple(mid), (-0.6, 1, 0.5), energy=400)
    add_fade(sc, [(ctx.N - 6, 0.0), (ctx.N + 1, 1.0)], color="#fff4e0")


# ------------------------------------------------------------------ flashback: hermit legend

HUT = Vector((TOMB.x, TOMB.y, 0))


def hill_only(trees=True):
    """The bare hill before the city existed."""
    near, far = city_terrain(1.0)
    if trees:
        scatter_vegetation("fbveg", 160, (-150, 150, -40, 240), G, seed=31,
                           exclude=lambda x, y: (x - HUT.x) ** 2 + (y - HUT.y) ** 2 < 60)
    ground_scatter("fbgs", (HUT.x - 25, HUT.x + 25, HUT.y - 25, HUT.y + 20), G, n=300, seed=4,
                   exclude=lambda x, y: (x - HUT.x) ** 2 + (y - HUT.y) ** 2 < 16)
    sky_clouds(12, seed=21)


def hermit_set(with_hut=True, banyan_pos=(-4.5, 3.0)):
    hz = gz(HUT.x, HUT.y)
    if with_hut:
        hut("hut", (HUT.x + 3.5, HUT.y + 4.5, gz(HUT.x + 3.5, HUT.y + 4.5) - 0.05))
    bn = tree("banyan_h", seed=77, height=8, canopy=6)
    bn.location = (HUT.x + banyan_pos[0], HUT.y + banyan_pos[1], gz(HUT.x + banyan_pos[0], HUT.y + banyan_pos[1]) - 0.2)
    # meditation mat
    mat_ = cylinder("asana", r=0.75, depth=0.04, loc=(HUT.x, HUT.y, hz + 0.02), mat=mat_basic("asana", "#b83a2a", rough=0.8, sheen=0.5))
    # small fire pit (dhuni)
    for k in range(8):
        a = k / 8 * 6.28
        rock(f"dh{k}", 0.12, seed=k, loc=(HUT.x - 1.6 + 0.35 * math.cos(a), HUT.y - 1.2 + 0.35 * math.sin(a), hz + 0.05))
    return hz


def s15(ctx):
    """Long before any of this was built, a holy man named Guru Balu Nath meditated on this hill."""
    hill_only()
    rig = lighting('story', az=95, el=16)
    hz = hermit_set(banyan_pos=(4.0, -6.5))
    h = hermit()
    h.place(HUT.x, HUT.y, hz + 0.02, math.radians(200))
    h.sit_cross_legged(1, ctx.N + 5)
    h.pose(1, ctx.N + 5, {'lid': 0.85, 'smile': 0.7, 'mouth': 0.0, 'shL_rx': -0.55, 'shR_rx': -0.55,
                          'elL': -0.7, 'elR': -0.7, 'shL_ry': -0.45, 'shR_ry': 0.45}, fade=0)
    h.idle(1, ctx.N + 5, amt=0.6)
    h.bake(1, ctx.N + 2)
    # aura
    fwd0 = Vector((math.sin(math.radians(200)), -math.cos(math.radians(200)), 0))
    au = torus("aura", R=0.3, r=0.012, mat=mat_glow_fade("aura_m", "#ffe7a0", 4.0, 0.5),
               loc=tuple(Vector((HUT.x, HUT.y, hz + 1.12)) - fwd0 * 0.22), rot=(math.radians(90), 0, math.radians(200)))
    key_fade(_MATS["aura_m"], [(1, 0.0), (ctx.L(56.5), 0.0), (ctx.L(58.5), 0.5)])
    sparkles("glow", (HUT.x, HUT.y, hz + 0.3), n=70, spread=2.2, color="#ffe9a8", strength=10, f0=1, f1=ctx.N + 2, rise=2.5)
    sc = bpy.context.scene
    head = Vector((HUT.x, HUT.y, hz + 1.0))
    fwd = Vector((math.sin(math.radians(200)), -math.cos(math.radians(200)), 0))
    side = Vector((fwd.y, -fwd.x, 0))
    cam_anim(ctx, [
             (1, tuple(head + fwd * 14 + side * 3 + Vector((0, 0, 5))), tuple(head + Vector((0, 0, 1.0))), 30),
             (ctx.N + 1, tuple(head + fwd * 4.0 + side * 1.0 + Vector((0, 0, 0.4))), tuple(head + Vector((0, 0, 0.1))), 35)],
             fstop=4)
    rim_light(tuple(head), (-fwd.x, -fwd.y, 0.5), energy=450, color="#ffd9a0")
    add_fade(sc, [(1, 1.0), (10, 0.0)], color="#fff4e0")


def s16(ctx):
    """When the king's family asked to build a city here, he said yes — on one condition."""
    hill_only()
    rig = lighting('story', az=95, el=22)
    hz = hermit_set()
    h = hermit()
    hd = math.radians(200)
    h.place(HUT.x, HUT.y, hz + 0.02, hd)
    h.sit_cross_legged(1, ctx.N + 5)
    h.pose(1, ctx.N + 5, {'shL_rx': -0.55, 'shR_rx': -0.55, 'elL': -0.7, 'elR': -0.7, 'shL_ry': -0.45, 'shR_ry': 0.45}, fade=0)
    # nods yes, then raises one finger
    h.add(ctx.L(62.6), ctx.L(63.2), lambda f: {'nk_rx': 0.18 * math.sin((f - ctx.L(62.6)) / 3.0)})
    h.pose(ctx.L(63.3), ctx.N + 5, {'shR_rx': -1.6, 'elR': -1.4, 'shR_ry': 0.25, 'brow': -0.4, 'smile': 0.2}, fade=5)
    fwd = Vector((math.sin(hd), -math.cos(hd), 0))
    kp = Vector((HUT.x, HUT.y, 0)) + fwd * 2.6
    k = king()
    k.place(kp.x, kp.y, gz(kp.x, kp.y), hd + math.pi)
    k.pose(1, ctx.L(61.9), {'sp_rx': 0.35, 'nk_rx': 0.3, 'shL_rx': -0.6, 'shR_rx': -0.6, 'elL': -1.4, 'elR': -1.4,
                            'shL_ry': 0.25, 'shR_ry': -0.25}, fade=8)  # namaste bow
    k.pose(ctx.L(61.9), ctx.N + 5, {'brow': 0.4, 'smile': 0.9}, fade=8)
    h.look_at(1, ctx.N + 5, (kp.x, kp.y, gz(kp.x, kp.y) + 1.6), fade=0, eyes=True)
    finish_char(h, ctx); finish_char(k, ctx)
    side = Vector((fwd.y, -fwd.x, 0))
    mid = (Vector((HUT.x, HUT.y, hz)) + Vector((kp.x, kp.y, gz(kp.x, kp.y)))) / 2 + Vector((0, 0, 1.1))
    cam_anim(ctx, [
             (1, tuple(mid - side * 5.6 + Vector((0, 0, 0.3))), tuple(mid), 28),
             (ctx.N + 1, tuple(mid - side * 4.8 - fwd * 0.3 + Vector((0, 0, 0.15))), tuple(mid - fwd * 0.1), 29)], fstop=4)
    rim_light(tuple(mid), (side.x, side.y, 0.6), energy=400, color="#ffd9a0")


def s17(ctx):
    """...the shadow of the palace must never touch his home. Never."""
    c = City(era="past", region=(-60, 60, 90, 180), houses=True, street=False, gate=False, board=False, tomb=False)
    rig = lighting('story', az=95, el=30)
    hz = hermit_set(banyan_pos=(4.0, -6.5))
    h = hermit()
    toward = (Vector((PALACE.x, PALACE.y, 0)) - Vector((HUT.x, HUT.y, 0))).normalized()
    hd = math.atan2(toward.x, -toward.y)
    h.place(HUT.x, HUT.y, hz + 0.02, hd)
    h.sit_cross_legged(1, ctx.N + 5)
    head = Vector((HUT.x, HUT.y, hz + 0.88))
    fwd = Vector((math.sin(hd), -math.cos(hd), 0))
    side = -Vector((fwd.y, -fwd.x, 0))   # away from the hut
    cam_end = head + fwd * 2.1 + side * 0.25 + Vector((0, 0, 0.0))
    h.pose(1, ctx.N + 5, {'shL_rx': -0.55, 'elL': -0.7, 'shL_ry': -0.45}, fade=0)
    # point at palace, then wag finger on "Never"
    h.pose(1, ctx.L(66.8), {'shR_rx': -2.2, 'elR': -0.2, 'shR_ry': -0.1, 'brow': -0.5, 'smile': 0.0}, fade=0)
    h.pose(ctx.L(66.8), ctx.N + 5, {'shR_rx': -1.7, 'elR': -1.5, 'shR_ry': 0.2, 'brow': -0.9, 'smile': -0.2,
                                    'mouth': 0.3}, fade=4)
    h.add(ctx.L(66.9), ctx.N + 5, lambda f: {'elR_z': 0.35 * math.sin((f - ctx.L(66.9)) / 1.6)})
    h.look_at(1, ctx.L(66.6), (PALACE.x, PALACE.y, gz(PALACE.x, PALACE.y) + 15), fade=0)
    h.look_at(ctx.L(66.6), ctx.N + 5, tuple(cam_end), fade=5)
    h.talk(ctx.L(66.9), ctx.L(67.2), words=ctx.words(66.9, 67.2))
    finish_char(h, ctx)
    pal = Vector((PALACE.x, PALACE.y, gz(PALACE.x, PALACE.y) + 7))
    cam_anim(ctx, [
             (1, tuple(head - fwd * 2.4 + side * 0.35 + Vector((0, 0, 0.55))), tuple(pal), 28),
             (ctx.L(66.0), tuple(head - fwd * 2.1 + side * 0.45 + Vector((0, 0, 0.5))), tuple(pal), 30),
             (ctx.L(66.7), tuple(head + side * 2.2 + Vector((0, 0, 0.1))), tuple(head + fwd * 0.6), 36),
             (ctx.N + 1, tuple(cam_end), tuple(head + Vector((0, 0, 0.05))), 40)], fstop=2.8)
    rim_light(tuple(head), (-fwd.x, -fwd.y, 0.6), energy=350, color="#ffd9a0")


def s18(ctx):
    """For a while, everyone was careful. But kings like taller palaces."""
    c = City(era="past", region=(-80, 80, 0, 180), board=False, tomb=False)
    rig = lighting('story', az=95, el=35)
    hz = hermit_set(banyan_pos=(-4.5, 3.0))
    pz = gz(PALACE.x, PALACE.y) + 1.0
    # villagers on street
    for i in range(6):
        v = villager(f"vil{i}", seed=40 + i)
        y0 = 25 + i * 8
        x0 = -2 + (i % 2) * 3
        v.place(x0, y0, gz(x0, y0), 0)
        v.walk([(1, (x0, y0)), (ctx.N + 1, (x0 + 0.3, y0 + (5 if i % 2 else -5)))], ground=gz)
        finish_char(v, ctx)
    # king on top terrace looking up at palace
    k = king()
    kx, ky = 4.0, PALACE.y - 13.5
    k.place(kx, ky, pz + 0.0, 0)
    k.look_at(1, ctx.N + 5, (0, PALACE.y, pz + 30), fade=0)
    k.pose(ctx.L(69.3), ctx.N + 5, {'smile': 1.2, 'brow': 0.7, 'shR_rx': -1.2, 'elR': -0.6, 'shR_ry': 0.4}, fade=6)
    finish_char(k, ctx)
    N = ctx.N
    cam_anim(ctx, [(1, (25, 30, 32), (0, 100, 20), 30),
                   (ctx.L(69.2), (16, 95, 34), (2, 128, pz + 8), 30),
                   (N + 1, (kx + 3.5, ky - 7.5, pz + 1.0), (kx - 0.5, ky + 2, pz + 5.0), 28)], fstop=5.6)


def s19(ctx):
    """One day a ruler added more floors... the shadow slid across the ground and touched the hermit's home."""
    c = City(era="past", region=(-60, 70, 60, 180), palace=False, board=False, tomb=False, street=False, gate=False)
    pz = gz(PALACE.x, PALACE.y) + 1.0
    floors = [(30, 22, 5.5), (26, 18, 5.0), (22, 15, 4.5), (18, 12, 4.4), (15, 10, 4.2), (12, 8, 4.0)]
    p = Palace("palace", (PALACE.x, PALACE.y, pz), floors=floors, ruined=False, chhatris=False, roofs=False, seed=3)
    # grow floors 3..5 one after another
    N = ctx.N
    starts = [ctx.L(72.5), ctx.L(73.1), ctx.L(73.7)]
    for (fl, z), st in zip(p.floor_objs[3:], starts):
        fl.hide_render = True; fl.keyframe_insert('hide_render', frame=1); fl.keyframe_insert('hide_render', frame=st)
        fl.hide_render = False; fl.keyframe_insert('hide_render', frame=st + 1)
        fl.scale = (1, 1, 0.001); fl.keyframe_insert('scale', frame=1); fl.keyframe_insert('scale', frame=st)
        fl.scale = (1.0, 1.0, 1.08); fl.keyframe_insert('scale', frame=st + 9)
        fl.scale = (1, 1, 1); fl.keyframe_insert('scale', frame=st + 13)
        dust_puff(f"pd{st}", (PALACE.x, PALACE.y - 4, pz + z), st, size=2.5, n=6, seed=st, life=30, color="#f1d7b0")
    dome = lathe("bigdome", dome_profile(3.5, 4.4), segs=40, mat=m_plaster_white())
    dome.location = (PALACE.x, PALACE.y, pz + sum(f[2] for f in floors) + 0.2)
    dome.hide_render = True; dome.keyframe_insert('hide_render', frame=1); dome.keyframe_insert('hide_render', frame=ctx.L(74.3))
    dome.hide_render = False; dome.keyframe_insert('hide_render', frame=ctx.L(74.3) + 1)
    dome.scale = (0.001, 0.001, 0.001); dome.keyframe_insert('scale', frame=1); dome.keyframe_insert('scale', frame=ctx.L(74.3))
    dome.scale = (1, 1, 1); dome.keyframe_insert('scale', frame=ctx.L(74.3) + 10)
    hz = gz(HUT.x, HUT.y)
    hut("hut", (HUT.x + 0.0, HUT.y + 0.0, hz - 0.05))
    # sun goes down along the palace->hut axis
    d = Vector((HUT.x - PALACE.x, HUT.y - PALACE.y, 0)).normalized()
    sun_az = math.degrees(math.atan2(-d.x, -d.y)) % 360
    rig = lighting('story', az=sun_az, el=34)
    key_light(rig, [(1, 34, sun_az, 4.3, "#ffe0b0"), (ctx.L(74.2), 30, sun_az, 4.2, "#ffd39a"),
                    (ctx.L(76.6), 14.5, sun_az, 3.8, "#ffb070"), (N + 1, 13.5, sun_az, 3.6, "#ffa860")])
    # glow on hut when touched
    hl = point_light("hutglow", (HUT.x, HUT.y - 2.5, hz + 2), energy=0, color="#ff7a3a", radius=1)
    hl.data.keyframe_insert('energy', frame=ctx.L(76.4))
    hl.data.energy = 600; hl.data.keyframe_insert('energy', frame=ctx.L(77.2))
    mid = Vector(((PALACE.x + HUT.x) / 2, (PALACE.y + HUT.y) / 2, (pz + hz) / 2))
    cam_anim(ctx, [
             (1, tuple(mid + Vector((60, -42, 32))), tuple(mid + Vector((-2, 2, 9))), 28),
             (N + 1, tuple(mid + Vector((50, -36, 24))), tuple(mid + Vector((4, -4, 3))), 30)], fstop=11)


def s20(ctx):
    """That night, the guide says, the city was cursed and every roof fell."""
    c = City(era="present", region=(-100, 10, 20, 130), tomb=False, board=False)
    rig = lighting('night')
    moon((-700, 1500, 900), r=70)
    N = ctx.N
    r = random.Random(5)
    cam_target = Vector((-52, 80, gz(-52, 80)))
    slabs = 0
    for h in c.houses:
        x, y = h.location.x, h.location.y
        if (Vector((x, y, 0)) - Vector((cam_target.x, cam_target.y, 0))).length > 45:
            continue
        src = None
        for v in c.house_variants:
            if v.data == h.data:
                src = v
        dims = src["dims"] if src and "dims" in src else (6, 5, 4.2)
        w, d, H = dims
        sl = box(f"slab{slabs}", (w + 0.2, d + 0.2, 0.35), (0, 0, 0), mat=m_stone(), bevel=0.06)
        top = Vector((x, y, h.location.z + H))
        sl.location = top
        sl.rotation_euler = (0, 0, h.rotation_euler.z)
        t0 = ctx.L(80.0) + r.randint(-10, 22)
        sl.keyframe_insert('location', frame=1); sl.keyframe_insert('rotation_euler', frame=1)
        sl.keyframe_insert('location', frame=t0); sl.keyframe_insert('rotation_euler', frame=t0)
        sl.location = top + Vector((0, 0, -H + 0.6)); sl.rotation_euler = (r.uniform(-0.4, 0.4), r.uniform(-0.4, 0.4), h.rotation_euler.z + r.uniform(-0.3, 0.3))
        sl.keyframe_insert('location', frame=t0 + 8); sl.keyframe_insert('rotation_euler', frame=t0 + 8)
        if slabs < 26:
            dust_puff(f"rd{slabs}", (x, y, h.location.z + 1.0), t0 + 7, size=2.2, n=5, seed=slabs, life=36, color="#9a8aa8")
        # warm window light inside before the curse
        if r.random() < 0.35:
            pl = point_light(f"win{slabs}", (x, y, h.location.z + 1.5), energy=180, color="#ffae5a", radius=0.5)
            pl.data.use_shadow = False
            pl.data.keyframe_insert('energy', frame=t0)
            pl.data.energy = 0; pl.data.keyframe_insert('energy', frame=t0 + 6)
        slabs += 1
    cam_anim(ctx, [
             (1, tuple(cam_target + Vector((20, -42, 30))), tuple(cam_target + Vector((0, 0, 2))), 28),
             (N + 1, tuple(cam_target + Vector((14, -34, 24))), tuple(cam_target + Vector((0, 4, 1))), 30)], fstop=11, shake=0.004)


def s21(ctx):
    """Even today, they say, if anyone builds a roof here, it comes down."""
    c = City(era="present", region=(-60, 40, 0, 120), tomb=False)
    rig = lighting('late', az=245)
    # a lone house with a fresh wooden-plank + thatch roof that collapses on "comes down"
    hx, hy = -24, 58
    hz = gz(hx, hy)
    for hh in list(c.houses):
        if (hh.location.x - hx) ** 2 + (hh.location.y - hy) ** 2 < 64:
            delete(hh)
    house = house_mesh("roofhouse", w=6, d=5, h=4.0, seed=91, roof=False, broken=0.0)
    house.location = (hx, hy, hz + 0.15)
    foundation("rhf", 7, 6, hx, hy)
    planks = []
    for i in range(7):
        pk = box(f"plank{i}", (6.6, 0.68, 0.12), (0, 0, 0), mat=m_wood(), bevel=0.02)
        p0 = Vector((hx, hy - 2.5 + 0.12 + i * 0.75, hz + 0.15 + 4.0))
        pk.location = p0
        planks.append((pk, p0))
    th = box("thatchroof", (6.8, 5.6, 0.3), (hx, hy, hz + 4.3), mat=m_thatch(), bevel=0.12)
    tf = ctx.L(84.65)
    r = random.Random(2)
    for pk, p0 in planks + [(th, th.location.copy())]:
        pk.keyframe_insert('location', frame=1); pk.keyframe_insert('rotation_euler', frame=1)
        # creak wobble
        pk.rotation_euler = (0, r.uniform(-0.03, 0.03), 0); pk.keyframe_insert('rotation_euler', frame=tf - 12)
        pk.rotation_euler = (0, 0, 0); pk.keyframe_insert('rotation_euler', frame=tf - 6)
        pk.keyframe_insert('location', frame=tf + r.randint(-2, 3))
        pk.location = p0 + Vector((r.uniform(-0.4, 0.4), r.uniform(-0.3, 0.3), -3.6 + r.uniform(0, 0.4)))
        pk.rotation_euler = (r.uniform(-0.6, 0.6), r.uniform(-0.6, 0.6), r.uniform(-0.3, 0.3))
        pk.keyframe_insert('location', frame=tf + 10); pk.keyframe_insert('rotation_euler', frame=tf + 10)
    dust_puff("roofdust", (hx, hy, hz + 1.2), tf + 8, size=2.6, n=8, seed=3, life=40)
    dust_puff("roofdust2", (hx, hy - 3, hz + 0.5), tf + 10, size=1.6, n=6, seed=4, life=36)
    cam_anim(ctx, [(1, (hx + 6, hy - 15, hz + 3.0), (hx, hy, hz + 3.5), 32),
                   (ctx.N + 1, (hx + 4.5, hy - 12.5, hz + 2.6), (hx, hy, hz + 2.8), 34)], fstop=5.6, shake=0.002)


def s22(ctx):
    """You look at the hermit's small tomb, still sitting among the ruins. 'That's the first one,' the guide says."""
    c = City(era="present", region=(-10, 80, 60, 160), board=False)
    rig = lighting('late', az=245, el=18)
    tz = gz(TOMB.x, TOMB.y)
    t = tourist(); gd = guide()
    tp = (TOMB.x - 2.0, TOMB.y - 6.0)
    gp = (TOMB.x + 0.2, TOMB.y - 6.6)
    t.place(tp[0], tp[1], gz(*tp), math.pi + 0.2)
    gd.place(gp[0], gp[1], gz(*gp), math.pi - 0.1)
    t.look_at(1, ctx.N + 5, (TOMB.x, TOMB.y, tz + 2), fade=0)
    gd.look_at(1, ctx.L(88.9), (TOMB.x, TOMB.y, tz + 2), fade=0)
    gd.look_at(ctx.L(88.9), ctx.N + 5, (tp[0], tp[1], gz(*tp) + 1.5), fade=6)
    gd.talk(ctx.L(89.0), ctx.L(90.1), words=ctx.words(89.0, 90.05))
    gd.pose(ctx.L(89.0), ctx.N + 5, {'shR_rx': -1.0, 'elR': -0.9, 'shR_ry': 0.2}, fade=6)
    t.look_at(ctx.L(89.4), ctx.N + 5, (gp[0], gp[1], gz(*gp) + 1.5), fade=8)
    finish_char(t, ctx); finish_char(gd, ctx)
    # marigolds & a diya on the samadhi
    point_light("diya", (TOMB.x, TOMB.y - 0.5, tz + 1.9), energy=25, color="#ffa040", radius=0.05)
    N = ctx.N
    def G1(x, y, h):
        return (x, y, gz(x, y) + h)
    cam_anim(ctx, [(1, G1(TOMB.x - 1.4, TOMB.y - 11.5, 1.75), (TOMB.x - 0.5, TOMB.y, tz + 1.5), 30),
                   (ctx.L(88.9), G1(TOMB.x - 2.6, TOMB.y - 10.4, 1.7), (TOMB.x - 0.6, TOMB.y - 3, tz + 1.4), 32),
                   (N + 1, G1(TOMB.x - 3.2, TOMB.y - 11.6, 1.65), (TOMB.x - 0.85, TOMB.y - 6.3, gz(*gp) + 1.35), 32)],
             fstop=3.5)
    rim_light((TOMB.x - 1, TOMB.y - 6.3, tz + 1.5), (0.3, 1, 0.4), energy=350)


# ------------------------------------------------------------------ the princess

def palace_ledge():
    pz = gz(PALACE.x, PALACE.y) + 1.0
    return pz, Vector((0.0, PALACE.y - 18 / 2 - 0.7, pz + 5.5 + 0.2))


def s23(ctx):
    """The second story is about a princess named Ratnavati, so beautiful that kings from faraway kingdoms sent proposals."""
    c = City(era="past", region=(-60, 60, 60, 180), board=False, tomb=False)
    rig = lighting('golden', az=250, el=16)
    pz, ledge = palace_ledge()
    pr = princess()
    pr.place(ledge.x, ledge.y, ledge.z, 0)
    pr.pose(1, ctx.N + 5, {'smile': 0.9, 'shL_rx': -0.3, 'elL': -1.6, 'shL_ry': -0.2}, fade=0)
    pr.look_at(ctx.L(95.0), ctx.N + 5, (0, PALACE.y - 40, ledge.z + 4), fade=10)
    pr.add(ctx.L(96.5), ctx.N + 5, lambda f: {'brow': 0.5 * ease((f - ctx.L(96.5)) / 8)})
    finish_char(pr, ctx)
    # scrolls with ribbons fly in from far kingdoms
    r = random.Random(3)
    for i in range(7):
        sc_ = scroll(f"prop{i}", (0, 0, 0), col=r.choice(["#f1e3c2", "#f4e8cf", "#ecd8b0"]))
        st = ctx.L(95.6) + i * 5
        p0 = Vector((r.uniform(-40, 40), PALACE.y - 140, ledge.z + r.uniform(10, 30)))
        p1 = Vector((ledge.x + r.uniform(-1.5, 1.5), ledge.y - r.uniform(1.0, 2.2), ledge.z + r.uniform(1.0, 2.4)))
        sc_.location = p0; sc_.rotation_euler = (0, r.uniform(0, 3), 0)
        sc_.keyframe_insert('location', frame=1); sc_.keyframe_insert('location', frame=st - 20)
        sc_.location = p1; sc_.rotation_euler = (r.uniform(-0.3, 0.3), r.uniform(4, 8), r.uniform(-0.3, 0.3))
        sc_.keyframe_insert('location', frame=st + 10); sc_.keyframe_insert('rotation_euler', frame=st + 10)
        sparkles(f"psp{i}", tuple(p1), n=8, spread=0.4, color="#ffe9a8", strength=10, f0=st + 8, f1=st + 20, rise=0.6)
    head = ledge + Vector((0, 0, 1.45))
    cam_anim(ctx, [
             (1, tuple(head + Vector((6, -30, 6))), tuple(head + Vector((0, 0, 1.5))), 28),
             (ctx.L(94.0), tuple(head + Vector((2.2, -6.5, 0.3))), tuple(head + Vector((0, 0, -0.1))), 34),
             (ctx.N + 1, tuple(head + Vector((1.3, -3.4, 0.0))), tuple(head + Vector((0, 0, -0.05))), 40)], fstop=2.8)
    rim_light(tuple(head), (0.5, 1, 0.5), energy=450, color="#ffd9a8")
    fill_light(tuple(head), (-1, -0.5, 0.2), energy=90)


def magician_hill():
    """Rocky outcrop west of the city where Singhia lives."""
    mx, my = -70, 118
    mzz = gz(mx, my)
    # clear city houses off the outcrop
    for ob in list(bpy.data.objects):
        if ob.name.startswith(("house_", "hf_", "vin_", "vout_", "gsc")) and "_src" not in ob.name and \
                (ob.location.x - mx) ** 2 + (ob.location.y - my) ** 2 < 16 ** 2:
            bpy.data.objects.remove(ob, do_unlink=True)
    for i in range(9):
        r = random.Random(i)
        ox, oy = r.uniform(-6, 6), r.uniform(-4, 6)
        if ox * ox + oy * oy < 3.5 ** 2:
            ox, oy = ox * 2.2 + 3, oy * 2.2 + 3
        rock(f"mrock{i}", r.uniform(0.8, 2.2), seed=50 + i, loc=(mx + ox, my + oy, mzz + 0.3))
    dt = tree("deadtree", seed=13, height=6, canopy=0.01, mat_leaf=m_bark())
    dt.location = (mx + 3, my + 3, mzz)
    return Vector((mx, my, mzz))


def s24(ctx):
    """There was also a black magician called Singhia, who knew she'd never marry him."""
    c = City(era="past", region=(-90, 40, 60, 180), board=False, tomb=False)
    rig = lighting('magic')
    for l_ in c.lanterns:
        pass
    mp = magician_hill()
    mg = magician()
    mg.place(mp.x, mp.y, mp.z + 0.1, math.radians(-110))
    mg.look_at(1, ctx.N + 5, (PALACE.x, PALACE.y, gz(PALACE.x, PALACE.y) + 12), fade=0, eyes=False)
    mg.pose(1, ctx.N + 5, {'shR_rx': -0.9, 'elR': -1.6, 'shR_ry': 0.3, 'brow': -0.8, 'smile': -0.3}, fade=0)
    mg.pose(ctx.L(100.2), ctx.N + 5, {'brow': -1.0, 'smile': -0.6, 'nk_rx': 0.1}, fade=8)
    finish_char(mg, ctx)
    for k in range(3):
        sw = magic_swirl(f"msw{k}", (mp.x, mp.y, mp.z + 0.2), radius=1.2 + 0.2 * k, height=2.6, turns=2.5, seed=k * 2,
                         strength=5, thick=0.02)
        sw.data.bevel_factor_end = 0.0; sw.data.keyframe_insert('bevel_factor_end', frame=1 + k * 10)
        sw.data.bevel_factor_end = 1.0; sw.data.keyframe_insert('bevel_factor_end', frame=40 + k * 10)
        sw.rotation_euler = (0, 0, 0); sw.keyframe_insert('rotation_euler', frame=1)
        sw.rotation_euler = (0, 0, 3.0); sw.keyframe_insert('rotation_euler', frame=ctx.N + 2)
    sparkles("msp", (mp.x, mp.y, mp.z), n=50, spread=2.0, color="#b98cff", strength=12, f0=1, f1=ctx.N + 2, rise=2.0)
    point_light("mglow", (mp.x + 0.5, mp.y - 1.2, mp.z + 1.5), energy=300, color="#a060ff", radius=0.5)
    head = Vector((mp.x, mp.y, mp.z + 1.65))
    toward = (Vector((PALACE.x, PALACE.y, 0)) - Vector((mp.x, mp.y, 0))).normalized()
    side = Vector((toward.y, -toward.x, 0))
    cam_anim(ctx, [
             (1, tuple(head - toward * 6.5 - side * 2.0 + Vector((0, 0, 0.6))), tuple(head + toward * 40 + Vector((0, 0, 4))), 28),
             (ctx.L(99.6), tuple(head - toward * 3.8 - side * 1.6 + Vector((0, 0, 0.3))), tuple(head + toward * 10), 32),
             (ctx.L(100.6), tuple(head - toward * 0.6 - side * 2.8 + Vector((0, 0, 0.1))), tuple(head), 38),
             (ctx.N + 1, tuple(head + toward * 2.0 - side * 1.5 + Vector((0, 0, -0.1))), tuple(head), 42)], fstop=2.8)
    rim_light(tuple(head), (toward.x, toward.y, 0.4), energy=500, color="#b48cff")


def market_past(region=(-30, 30, 20, 70)):
    return City(era="past", region=region, board=False, tomb=False, palace=True)


def s25(ctx):
    """One day he saw her maid in the market buying scented oil, and he cast a spell on it."""
    c = market_past()
    rig = lighting('late', az=245, el=24)
    y = 40.0
    md = maid()
    mx_, my_ = -3.4, y
    md.place(mx_, my_, gz(mx_, my_), math.radians(90))  # facing west stall
    md.pose(1, ctx.N + 5, {'shR_rx': -1.1, 'elR': -1.3, 'shR_ry': 0.1}, fade=0)
    bt = oil_bottle("oil")
    bt.parent = md.parts['handR']; bt.location = (0, -0.04, -0.12); bt.rotation_euler = (math.pi, 0, 0)
    md.look_at(1, ctx.N + 5, (-6.0, y, gz(-6, y) + 1.2), fade=0)
    # shopkeeper
    sk = villager("shopkeeper", seed=71, female=False)
    sk.place(-6.4, y + 0.3, gz(-6.4, y) + 0.9, math.radians(-90))
    sk.talk(1, ctx.L(104.0))
    finish_char(md, ctx); finish_char(sk, ctx)
    mg = magician()
    gx_, gy_ = 4.2, y + 5.5
    mg.place(gx_, gy_, gz(gx_, gy_), math.radians(130))
    mg.look_at(1, ctx.N + 5, (mx_, my_, gz(mx_, my_) + 1.0), fade=0, eyes=False)
    mg.pose(ctx.L(105.3), ctx.N + 5, {'shR_rx': -1.5, 'elR': -0.2, 'shR_ry': -0.2, 'brow': -0.9}, fade=6)
    finish_char(mg, ctx)
    # spell stream from magician's hand to the bottle
    bpy.context.scene.frame_set(ctx.L(105.8))
    hand = mg.parts['handR'].matrix_world.translation.copy()
    btl = bt.matrix_world.translation.copy()
    cu = bpy.data.curves.new("spell", 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
    mid = (hand + btl) / 2 + Vector((0, 0, 1.2))
    for bp_, p in zip(sp.bezier_points, [hand, mid, btl]):
        bp_.co = p; bp_.handle_left_type = bp_.handle_right_type = 'AUTO'
    cu.bevel_depth = 0.035; cu.bevel_resolution = 3
    so = bpy.data.objects.new("spell", cu); link(so); so.data.materials.append(mat_emit("spellm", "#b56cff", 18))
    cu.bevel_factor_end = 0.0; cu.keyframe_insert('bevel_factor_end', frame=ctx.L(105.4))
    cu.bevel_factor_end = 1.0; cu.keyframe_insert('bevel_factor_end', frame=ctx.L(106.0))
    sparkles("spsp", tuple(btl), n=25, spread=0.3, color="#c89aff", strength=15, f0=ctx.L(105.9), f1=ctx.N + 2, rise=0.5)
    N = ctx.N
    # bustling market: villagers strolling in the background
    for i in range(8):
        v = villager(f"mkv{i}", seed=140 + i)
        up = i % 2 == 0
        x0 = -1.2 + (i % 4) * 0.9
        y0 = (y + 9 + i * 2.6) if up else (y + 30 - i * 1.5)
        y1 = y0 + (6.0 if up else -6.0)
        v.place(x0, y0, gz(x0, y0), 0)
        v.walk([(1, (x0, y0)), (N + 1, (x0 + 0.2, y1))], ground=gz)
        finish_char(v, ctx)
    gh = Vector((gx_, gy_, gz(gx_, gy_) + 1.5))
    mh = Vector((mx_, my_, gz(mx_, my_) + 1.25))
    cam_anim(ctx, [(1, (mx_ + 3.2, my_ - 4.6, gz(mx_, my_) + 1.55), tuple(mh + Vector((-0.6, 0.4, -0.1))), 32),
                   (ctx.L(104.0), (mx_ + 2.9, my_ - 4.0, gz(mx_, my_) + 1.55), tuple(mh + Vector((-0.6, 0.4, -0.1))), 34),
                   (ctx.L(104.9), (mx_ + 4.0, my_ + 1.2, gz(mx_, my_) + 1.6), tuple(gh), 34),
                   (N + 1, (mx_ + 4.7, my_ + 2.0, gz(mx_, my_) + 1.6), tuple(gh + Vector((0, 0, -0.15))), 36)], fstop=3.5)


def s26(ctx):
    """One touch and the princess would fall in love with him."""
    c = market_past(region=(-20, 20, 30, 50))
    rig = lighting('late', az=245, el=24)
    y = 40.0
    bz = gz(-3.4, y) + 1.15
    bt = oil_bottle("oil", (-3.4, y, bz))
    # bottle stands on a brass tray on the stall counter
    cylinder("btray", r=0.2, depth=0.02, loc=(-3.4, y, bz - 0.012), mat=mat_basic("brass", "#d6a23d", rough=0.3, metal=1))
    box("bcounter", (1.6, 1.0, 0.9), (-3.4, y + 0.3, bz - 0.92), mat=m_wood(), bevel=0.03)
    glow = mat_basic("oilglow", "#2f9c86", rough=0.08, coat=1.0, emission="#b06cff", emission_strength=0.0)
    bt.data.materials.clear(); bt.data.materials.append(glow)
    key_emission(glow, [(1, 0.05), (ctx.L(107.0), 0.15), (ctx.L(108.5), 0.3), (ctx.N + 2, 0.25)])
    sparkles("hsp", (-3.4, y, bz + 0.1), n=35, spread=0.25, color="#ff8ad8", strength=5, f0=1, f1=ctx.N + 2, rise=0.7, size=0.01)
    swl = magic_swirl("bsw", (-3.4, y, bz), radius=0.15, height=0.35, turns=3, color="#c08aff", strength=1.5, thick=0.003)
    swl.rotation_euler = (0, 0, 0); swl.keyframe_insert('rotation_euler', frame=1)
    swl.rotation_euler = (0, 0, 6.0); swl.keyframe_insert('rotation_euler', frame=ctx.N + 2)
    pl = point_light("bglow", (-3.4 - 0.4, y - 0.6, bz + 0.5), energy=1.2, color="#b06cff", radius=0.15)
    pl.data.keyframe_insert('energy', frame=1); pl.data.energy = 2.5; pl.data.keyframe_insert('energy', frame=ctx.L(108.5))
    cam_anim(ctx, [(1, (-3.4 + 0.25, y - 0.9, bz + 0.18), (-3.4, y, bz + 0.1), 60),
                   (ctx.N + 1, (-3.4 + 0.15, y - 0.65, bz + 0.12), (-3.4, y, bz + 0.1), 65)], fstop=2.0)


def palace_boulder():
    pz = gz(PALACE.x, PALACE.y) + 1.0
    # terrace front edge y = PALACE.y - (22+10)/2 = PALACE.y - 16
    edge_y = PALACE.y - 16
    bx, by = 6.0, edge_y - 2.6
    return pz, edge_y, Vector((bx, by, gz(bx, by)))


def s27(ctx):
    """But Ratnavati saw what he did. She poured the oil onto a rock and the rock began to move."""
    c = City(era="past", region=(-50, 50, 90, 180), board=False, tomb=False)
    rig = lighting('golden', az=250, el=12)
    pz, edge_y, bp = palace_boulder()
    pr = princess()
    px, py = bp.x - 1.2, edge_y + 0.9
    pr.place(px, py, pz, math.atan2(bp.x - px, -(bp.y - py)))
    pr.pose(1, ctx.L(110.8), {'brow': -0.6, 'smile': 0.0, 'lid': 0.3}, fade=0)  # narrowed eyes
    pr.pose(ctx.L(110.8), ctx.L(113.0), {'shR_rx': -1.5, 'elR': -0.3, 'shR_ry': -0.15, 'sp_rx': 0.2, 'brow': -0.3}, fade=6)
    pr.look_at(1, ctx.N + 5, tuple(bp + Vector((0, 0, 0.8))), fade=0)
    pr.pose(ctx.L(113.2), ctx.N + 5, {'brow': 0.8, 'mouth': 0.4}, fade=5)
    bt = oil_bottle("oil")
    bt.parent = pr.parts['handR']; bt.location = (0, -0.04, -0.1)
    bt.rotation_euler = (math.pi, 0, 0)
    bt.keyframe_insert('rotation_euler', frame=ctx.L(111.2))
    bt.rotation_euler = (math.pi * 0.3, 0, 0); bt.keyframe_insert('rotation_euler', frame=ctx.L(111.7))
    finish_char(pr, ctx)
    # glowing oil stream
    stream = cylinder("oilstream", r=0.02, depth=1.0, mat=mat_glow_fade("streamm", "#c08aff", 10, 0.0))
    bpy.context.scene.frame_set(ctx.L(111.9))
    top = bt.matrix_world.translation.copy()
    stream.location = tuple(bp + Vector((0, 0, 1.4)))
    stream.scale = (1, 1, max(0.2, (top - stream.location).length))
    key_fade(stream.data.materials[0], [(ctx.L(111.6), 0.0), (ctx.L(111.9), 1.0), (ctx.L(112.7), 1.0), (ctx.L(113.0), 0.0)])
    boulder = rock("boulder", 1.5, seed=7, mat=m_rubble(), loc=tuple(bp + Vector((0, 0, 1.1))))
    bm_ = mat_basic("boulderglow", "#b08a66", rough=0.9, emission="#a060ff", emission_strength=0.0, noise=0.4, noise_scale=3,
                    color2="#7a5c44", bump=0.5, bump_scale=6)
    boulder.data.materials.clear(); boulder.data.materials.append(bm_)
    key_emission(bm_, [(ctx.L(112.3), 0.0), (ctx.L(113.0), 0.3), (ctx.N + 2, 0.5)])
    bgl = point_light("boulderlight", tuple(bp + Vector((0.8, -1.8, 1.6))), energy=0, color="#a060ff", radius=0.4)
    bgl.data.keyframe_insert('energy', frame=ctx.L(112.3))
    bgl.data.energy = 250; bgl.data.keyframe_insert('energy', frame=ctx.L(113.2))
    b0 = boulder.location.copy()
    for f in range(ctx.L(113.3), ctx.N + 3):
        k = (f - ctx.L(113.3))
        boulder.rotation_euler = (0.06 * math.sin(k * 1.3) + 0.004 * k, 0.05 * math.sin(k * 1.7), 0)
        boulder.location = b0 + Vector((0, -0.01 * k, 0.03 * abs(math.sin(k * 1.1))))
        boulder.keyframe_insert('rotation_euler', frame=f); boulder.keyframe_insert('location', frame=f)
    sparkles("bsp", tuple(bp + Vector((0, 0, 1.0))), n=40, spread=1.2, color="#c08aff", strength=14, f0=ctx.L(112.2), f1=ctx.N + 2, rise=1.5)
    N = ctx.N
    head = Vector((px, py, pz + 1.45))
    cam_anim(ctx, [(1, tuple(head + Vector((1.5, -3.6, 0.35))), tuple(head + Vector((0, 0, -0.1))), 42),
                   (ctx.L(110.9), tuple(head + Vector((1.7, -3.9, 0.25))), tuple(head + Vector((0, 0, -0.2))), 40),
                   (ctx.L(111.8), tuple(head + Vector((3.6, -6.0, -0.6))), tuple((head + bp) / 2 + Vector((0, 0, 0.5))), 30),
                   (N + 1, tuple(bp + Vector((3.0, -5.6, 1.5))), tuple(bp + Vector((0, 0, 1.1))), 30)], fstop=4)
    rim_light(tuple(head), (-0.3, 1, 0.5), energy=400, color="#ffc890")


def s28(ctx):
    """It rolled straight down the hill toward the magician and crushed him."""
    c = City(era="past", region=(-30, 50, 60, 170), board=False, tomb=False, houses=True, street=False)
    rig = lighting('golden', az=250, el=9)
    pz, edge_y, bp = palace_boulder()
    # path down the slope toward magician standing on open ground
    path = [Vector((bp.x, bp.y)), Vector((bp.x + 4, bp.y - 14)), Vector((bp.x + 10, bp.y - 30))]
    mgp = path[-1] + Vector((1.2, -3.5))
    dvec = (path[1] - mgp).normalized()
    perp = Vector((dvec.y, -dvec.x))
    cam_end = mgp + perp * 7.0 + dvec * 3.0
    mv = (mgp - path[0]).normalized()
    sv = Vector((-mv.y, mv.x)) if -mv.y > 0 else Vector((mv.y, -mv.x))
    keep_clear = path + [mgp, (path[1] + mgp) / 2] + [path[0].lerp(mgp, k / 6) + sv * 3.5 - mv * 7 for k in range(7)]
    for ob in list(bpy.data.objects):
        if ob.name.startswith(("house_", "hf_", "vin_", "vout_")) and "_src" not in ob.name and \
                any((Vector((ob.location.x, ob.location.y)) - p).length < 9 for p in keep_clear):
            delete(ob)
    mg = magician()
    mg.place(mgp.x, mgp.y, gz(mgp.x, mgp.y), math.atan2(dvec.x, -dvec.y))
    mg.look_at(1, ctx.N + 5, (bp.x, bp.y, gz(bp.x, bp.y) + 1), fade=0, eyes=False)
    mg.pose(ctx.L(115.9), ctx.N + 5, {'shL_rx': -1.8, 'shR_rx': -1.8, 'elL': -0.5, 'elR': -0.5, 'brow': 1.0,
                                       'mouth': 1.0, 'sp_rx': -0.25}, fade=4)
    finish_char(mg, ctx)
    boulder = rock("boulder", 1.5, seed=7, mat=mat_basic("boulderglow2", "#b08a66", rough=0.9, emission="#a060ff",
                                                         emission_strength=0.22, noise=0.4, noise_scale=3, color2="#7a5c44"))
    bl = point_light("boulderlight2", (0, 0, 0), energy=300, color="#a060ff", radius=0.5)
    bl.parent = boulder; bl.location = (0, 0, 0)
    bl.data.use_shadow = False
    N = ctx.N
    hit = ctx.L(116.7)
    dist = 0.0
    prev = None
    for f in range(1, N + 3):
        u = min(1.0, (f - 1) / (hit - 1))
        u = u ** 1.6
        seg = min(1, int(u * 2))
        uu = u * 2 - seg
        a, b = path[seg], path[min(seg + 1, 2)]
        p = a.lerp(b, min(1.0, uu)) if u < 1 else path[-1] + (mgp - path[-1]) * min(1.0, (f - hit) / 3)
        z = gz(p.x, p.y) + 1.3 + 0.25 * abs(math.sin(f * 0.6))
        cur = Vector((p.x, p.y, z))
        if prev is not None:
            dist += (cur - prev).length
        prev = cur
        boulder.location = cur
        boulder.rotation_euler = (-dist / 1.5, 0, 0.3)
        boulder.keyframe_insert('location', frame=f); boulder.keyframe_insert('rotation_euler', frame=f)
        if f % 9 == 0 and u < 1:
            dust_puff(f"bdust{f}", (p.x, p.y, gz(p.x, p.y) + 0.3), f, size=1.2, n=4, seed=f, life=26)
    dust_puff("impact", (mgp.x, mgp.y, gz(mgp.x, mgp.y) + 0.8), hit, size=3.5, n=12, seed=99, life=40, spread=1.6)
    sparkles("isp", (mgp.x, mgp.y, gz(mgp.x, mgp.y) + 1.0), n=40, spread=1.5, color="#b98cff", strength=14, f0=hit, f1=N + 2, rise=2)
    mid = (path[1].to_3d() + mgp.to_3d()) / 2
    mid.z = gz(mid.x, mid.y) + 1.5
    # tracking camera: rides alongside the boulder, framing the magician as it closes in
    sc = bpy.context.scene
    mhead = Vector((mgp.x, mgp.y, gz(mgp.x, mgp.y) + 1.3))
    motion = (mgp - path[0]).normalized().to_3d()
    sidev = Vector((-motion.y, motion.x, 0))
    if sidev.x < 0:
        sidev = -sidev
    keys = []
    for f in [1, 10, 20, 30, 40, 50, hit, N + 1]:
        sc.frame_set(f)
        bpos = boulder.matrix_world.translation.copy()
        w = min(1.0, max(0.0, (f - 20) / (hit - 20))) * 0.5
        tgt = bpos.lerp(mhead, w)
        cp = bpos - motion * 7.0 + sidev * 3.5
        cp.z = max(gz(cp.x, cp.y) + 2.0, bpos.z + 2.2 + 1.5 * (1 - w * 2))
        keys.append((f, tuple(cp), tuple(tgt), 30))
    cam_anim(ctx, keys, fstop=5.6, shake=0.004)


def s29a(ctx):
    """With his last breath he cursed the village..."""
    c = City(era="past", region=(-40, 60, 60, 160), board=False, tomb=False, street=False)
    rig = lighting('magic')
    pz, edge_y, bp = palace_boulder()
    mgp = Vector((bp.x + 11.2, bp.y - 33.5))
    for ob in list(bpy.data.objects):
        if ob.name.startswith(("house_", "hf_", "vin_", "vout_")) and "_src" not in ob.name and \
                (Vector((ob.location.x, ob.location.y)) - mgp).length < 12:
            delete(ob)
    mz = gz(mgp.x, mgp.y)
    boulder = rock("boulder", 1.5, seed=7, mat=mat_basic("boulderdim", "#8a7060", rough=0.9, emission="#6a40c0",
                                                         emission_strength=0.12), loc=(mgp.x + 0.5, mgp.y + 0.55, mz + 0.8))
    mg = magician()
    mg.place(mgp.x, mgp.y - 1.45, mz - 1.0, 0.0)   # pinned: only head, chest & arm emerge, facing camera
    mg.pose(1, ctx.N + 5, {'sp_rx': -0.25, 'nk_rx': -0.15, 'shR_rx': -0.4, 'elR': -0.3, 'brow': -1.0, 'mouth': 0.2}, fade=0)
    mg.pose(ctx.L(118.2), ctx.N + 5, {'sp_rx': -0.25, 'nk_rx': -0.3, 'shR_rx': -2.6, 'elR': -0.1, 'brow': -1.0, 'mouth': 0.6}, fade=8)
    mg.talk(ctx.L(118.3), ctx.N + 2, intensity=0.7, words=ctx.words(118.3, 119.3))
    finish_char(mg, ctx)
    for k in range(2):
        sw = magic_swirl(f"csw{k}", (mgp.x, mgp.y - 1.3, mz), radius=0.9 + 0.2 * k, height=2.4, turns=3, seed=k * 3, strength=3,
                         thick=0.008)
        sw.data.bevel_factor_end = 0.0; sw.data.keyframe_insert('bevel_factor_end', frame=ctx.L(118.3))
        sw.data.bevel_factor_end = 1.0; sw.data.keyframe_insert('bevel_factor_end', frame=ctx.N + 2)
    sparkles("csp", (mgp.x, mgp.y - 1.3, mz + 0.5), n=50, spread=1.0, color="#b98cff", strength=16, f0=ctx.L(118.0), f1=ctx.N + 2, rise=2.5)
    head = Vector((mgp.x, mgp.y - 1.45, mz + 0.6))
    cam_anim(ctx, [(1, tuple(head + Vector((0.7, -3.4, -0.1))), tuple(head + Vector((0, 0, 0.15))), 35),
                   (ctx.N + 1, tuple(head + Vector((0.45, -2.4, -0.15))), tuple(head + Vector((0, 0, 0.1))), 40)], fstop=2.8)
    point_light("cglow", tuple(head + Vector((0.3, -0.8, 0.5))), energy=120, color="#a060ff", radius=0.3)


def s29b(ctx):
    """...everyone inside would die, and their souls would never leave."""
    c = City(era="past", region=(-90, 90, -10, 170), board=False, tomb=False)
    rig = lighting('magic')
    pz, edge_y, bp = palace_boulder()
    mgp = Vector((bp.x + 11.2, bp.y - 33.5, 0))
    mgp.z = gz(mgp.x, mgp.y) + 0.5
    cam0 = mgp + Vector((8, -10, 5))
    for ob in list(bpy.data.objects):
        if ob.name.startswith(("house_", "hf_", "vin_", "vout_", "shop", "stall")) and "_src" not in ob.name and \
                any((Vector((ob.location.x, ob.location.y)) - Vector((p.x, p.y))).length < 10 for p in (mgp, cam0, (mgp + cam0) / 2)):
            delete(ob)
    rock("boulder", 1.5, seed=7, mat=mat_basic("boulderdim", "#8a7060", rough=0.9, emission="#6a40c0", emission_strength=0.12),
         loc=(mgp.x, mgp.y + 0.6, mgp.z + 0.5))
    point_light("curseglow", tuple(mgp + Vector((0, -2, 2))), energy=400, color="#a060ff", radius=0.5)
    ring_wave("curse", tuple(mgp), ctx.L(119.4), ctx.L(121.6), r0=1, r1=160)
    ring_wave("curse2", tuple(mgp + Vector((0, 0, 3))), ctx.L(119.9), ctx.L(122.2), r0=1, r1=140, color="#c79aff")
    r = random.Random(8)
    for i in range(16):
        x, y = r.uniform(-60, 60), r.uniform(10, 110)
        ghost_wisp(f"ghost{i}", (x, y, gz(x, y) + 1.5), seed=i, f0=ctx.L(120.4) + r.randint(0, 20), f1=ctx.N + 30, height=4.0)
    for l_ in c.lanterns:
        pass
    N = ctx.N
    cam_anim(ctx, [
             (1, tuple(mgp + Vector((8, -10, 5))), tuple(mgp + Vector((0, 0, 1))), 28),
             (N + 1, (40, -60, 70), (0, 60, 10), 26)], fstop=11)


def s30(ctx):
    """Not long after, the story goes, war came."""
    c = City(era="past", region=(-70, 70, -10, 120), board=False, tomb=False)
    rig = lighting('war', az=250, el=3)
    r = random.Random(4)
    N = ctx.N
    dark = mat_basic("silhouette", "#3a2018", rough=0.8)
    metal = mat_basic("helm", "#6a5a50", rough=0.35, metal=0.8)
    flagm = mat_cloth("#b0201c", name="flagred")
    torchm = mat_emit("torchfire", "#ffa040", 25)
    # one soldier mesh, instanced across the ranks
    parts = [capsule("solT_b", r=0.33, length=0.9, mat=dark, anchor='bottom', loc=(0, 0, 0)),
             sphere("solT_h", r=0.27, mat=dark, loc=(0, 0, 1.78)),
             sphere("solT_helm", r=0.29, mat=metal, loc=(0, 0, 1.86), scale=(1, 1, 0.75)),
             cylinder("solT_sp", r=0.035, depth=3.0, mat=dark, loc=(0.38, 0, 0.3)),
             box("solT_shield", (0.08, 0.7, 0.9), (-0.36, 0, 0.7), mat=metal, bevel=0.03)]
    sol = join(parts, "soldierT")
    sol.location = (0, 0, -3000); sol.hide_render = True
    for blk, x0 in enumerate((-22, 6)):
        for row in range(8):
            for col in range(12):
                x = x0 + col * 1.4 + r.uniform(-0.2, 0.2)
                y = -78 + row * 1.8 + r.uniform(-0.2, 0.2)
                ob = instance(sol, f"sol{blk}_{row}_{col}", (x, y, gz(x, y)), r.uniform(-0.1, 0.1))
                ob.keyframe_insert('location', frame=1)
                step = 7.0
                ob.location = (x, y + step, gz(x, y + step))
                ob.keyframe_insert('location', frame=N + 2)
                if (row * 12 + col) % 9 == 0:
                    t = sphere(f"torch{blk}{row}{col}", r=0.16, mat=torchm, loc=(0.45, 0, 2.6), seg=8, rings=6)
                    t.parent = ob
                if row == 7 and col % 4 == 1:
                    pole = cylinder(f"pole{blk}{col}", r=0.05, depth=4.8, mat=dark, loc=(-0.5, 0, 0))
                    pole.parent = ob
                    fl = box(f"flag{blk}{col}", (1.5, 0.05, 0.9), (0.25, 0, 4.0), mat=flagm, bevel=0.02)
                    fl.parent = pole
                    for f in range(1, N + 3, 4):
                        fl.rotation_euler = (0, 0, 0.3 * math.sin(f / 3.0 + col))
                        fl.keyframe_insert('rotation_euler', frame=f)
    # war drums of smoke from burning fields beyond the army
    smoke = mat_fade_diffuse("smoke", "#3a2a2a", alpha=0.8)
    for k, (x, y) in enumerate([(-40, -110), (25, -120), (60, -95)]):
        for j in range(4):
            s_ = sphere(f"smk{k}{j}", r=5 + j * 2.0, mat=smoke, loc=(x + j * 2, y + j, gz(x, y) + 4 + j * 7), seg=16, rings=8)
            s_.keyframe_insert('location', frame=1)
            s_.location.z += 5; s_.location.x += 4
            s_.keyframe_insert('location', frame=N + 2)
        fl_ = point_light(f"fire{k}", (x, y, gz(x, y) + 3), energy=6000, color="#ff6a20", radius=2)
        fl_.data.use_shadow = False
    embers("emb", (-30, 30, -70, -20, 2), n=80, f0=1, f1=N + 2, seed=3)
    for ob in list(bpy.data.objects):   # keep the view from the gate open
        if ob.name.startswith(("vout_", "gsc", "banyan")) and "_src" not in ob.name and abs(ob.location.x) < 30 and -90 < ob.location.y < 0:
            delete(ob)
    gz0 = gz(0, 0)
    cam_anim(ctx, [(1, (3.0, 2.0, gz0 + 17.0), (0, -62, gz(0, -62) + 1.0), 30),
                   (N + 1, (2.2, 0.5, gz0 + 16.2), (0, -64, gz(0, -64) + 1.5), 35)], fstop=11, shake=0.003)


def s30b(ctx):
    """The princess died, the city emptied, and nobody ever moved back."""
    c = City(era="past", region=(-90, 90, -10, 170), board=False, tomb=False)
    rig = lighting('dusk')
    r = random.Random(6)
    lamps = list(c.lanterns)
    # extra house lights that switch off one by one
    pls = []
    for i, h in enumerate(c.houses[::3]):
        pl = point_light(f"hl{i}", (h.location.x, h.location.y - 3.2, h.location.z + 1.6), energy=250, color="#ffab55", radius=0.4)
        pl.data.use_shadow = False
        pls.append(pl)
    t0, t1 = ctx.L(126.6), ctx.L(128.4)
    for pl in pls:
        off = r.randint(t0, t1)
        pl.data.keyframe_insert('energy', frame=off - 2)
        pl.data.energy = 0; pl.data.keyframe_insert('energy', frame=off + 2)
    for lt in lamps:
        m = lt.data.materials[0]
    # the princess's tiara left on the palace ledge (foreground)
    pz, ledge = palace_ledge()
    N = ctx.N
    cam_anim(ctx, [(1, (30, -30, 45), (0, 70, 8), 28), (N + 1, (26, -40, 52), (0, 70, 6), 26)], fstop=11)
    add_fade(bpy.context.scene, [(N - 6, 0.0), (N + 1, 0.6)])


# ------------------------------------------------------------------ back to the present: sunset

def s31(ctx):
    """You check your phone. It's 5:40, and the sun is touching the hills."""
    City(era="present", region=(-60, 60, -20, 160))
    x, y = 3.0, 70.0
    z = gz(x, y)
    # look west-south-west toward the setting sun over the hills
    sun_az = 252
    d = Vector((math.sin(math.radians(sun_az)), math.cos(math.radians(sun_az)), 0))
    cam_loc = (x, y, z + 1.55)
    phone_loc = tuple(Vector(cam_loc) + d * 0.42 + Vector((0.03, 0, -0.07)))
    rig, ph, texts = phone_shot(ctx, [(1, 1)], "5:40", 'sunset', None, cam_loc, phone_loc,
                                focus_rack=[(1, 'phone'), (ctx.L(131.0), 'phone'), (ctx.L(131.8), 'far')], az=sun_az, el=1.2)
    key_light(rig, [(1, 4.6, sun_az, 3.0, "#ffa266"), (ctx.N + 1, 3.8, sun_az, 2.6, "#ff9a5a")])
    cam = bpy.context.scene.camera
    cam.rotation_euler = look_at_rot(cam_loc, phone_loc)
    tgt2 = Vector(cam_loc) + d * 50 + Vector((0, 0, 3.2))
    e1 = look_at_rot(cam_loc, tuple(tgt2))
    cam.keyframe_insert('rotation_euler', frame=ctx.L(130.9))
    cam.rotation_euler = e1; cam.keyframe_insert('rotation_euler', frame=ctx.L(131.9))
    cam.data.lens = 50; cam.data.keyframe_insert('lens', frame=ctx.L(130.9))
    cam.data.lens = 40; cam.data.keyframe_insert('lens', frame=ctx.L(131.9))
    # phone lowers out of frame during the tilt
    ph.keyframe_insert('location', frame=ctx.L(130.9))
    ph.location = Vector(phone_loc) + Vector((0, 0, -0.35)); ph.keyframe_insert('location', frame=ctx.L(131.8))
    # warm bounce fill so the hand isn't a silhouette against the sunset
    fill = point_light("handfill", tuple(Vector(cam_loc) + d * 0.15 + Vector((0.25, 0, -0.25))), energy=6, color="#ffc890", radius=0.15)


def s32(ctx):
    """The guard is already walking around, blowing a whistle and waving people out."""
    City(era="present", region=(-40, 40, -10, 100))
    rig = lighting('sunset', az=252, el=1.0)
    gd = guard()
    gd.place(1.0, 48, gz(1, 48), 0)
    gd.walk([(1, (1.2, 50)), (ctx.N + 1, (0.4, 43.5))], ground=gz, stride=0.8)
    whistle = capsule("whistle", r=0.022, length=0.06, mat=mat_basic("whistlem", "#c9c9c9", metal=1.0, rough=0.2), anchor='center')
    whistle.parent = gd.parts['head']; whistle.location = (0.0, -gd.hr * 1.05, -gd.hr * 0.48); whistle.rotation_euler = (math.pi / 2, 0, 0)

    def wave(f):
        return {'shR_rx': -2.7, 'shR_ry': 0.3, 'elR': -0.5, 'shR_rz': 0.0, 'elR_z': 0.5 * math.sin(f / 2.2)}
    gd.layer(ctx.L(133.6), ctx.N + 5, wave, fade=6)
    gd.pose(1, ctx.N + 5, {'smile': -0.2, 'mouth': 0.0, 'brow': -0.3}, fade=0)
    finish_char(gd, ctx)
    # tourists in the background heading out
    for i, x0 in enumerate((-2.7, -1.5, 3.9, 4.7)):
        v = villager(f"bgv{i}", seed=60 + i)
        y0 = 53.5 + i * 1.7
        v.place(x0, y0, gz(x0, y0), 0)
        v.walk([(1, (x0, y0)), (ctx.N + 1, (x0 + 0.2, y0 - 6.5))], ground=gz)
        finish_char(v, ctx)
    h0 = Vector((1.2, 50.0, gz(1.2, 50.0) + 1.55))
    h1 = Vector((0.4, 43.5, gz(0.4, 43.5) + 1.55))
    cam_anim(ctx, [(1, (2.3, 44.6, gz(2.3, 44.6) + 1.45), tuple(h0), 35),
                   (ctx.N + 1, (2.0, 40.0, gz(2.0, 40.0) + 1.45), tuple(h1), 32)], fstop=2.8)
    head = h1
    rim_light(tuple(head), (-1, 0.4, 0.3), energy=500, color="#ffa060")


def s33(ctx):
    """Nobody argues. Families who were laughing an hour ago are walking a little faster."""
    City(era="present", region=(-40, 40, -10, 100))
    rig = lighting('sunset', az=252, el=0.6)
    group = [villager("dad", 81, female=False), villager("mom", 82, female=True), kid("kid", 83),
             villager("aunt", 84, female=True), villager("uncle", 85, female=False), kid("kid2", 86)]
    offs = [(-1.2, 0), (0.0, 0.4), (-0.6, -0.6), (2.0, 3.5), (3.0, 3.8), (2.5, 2.6)]
    for ch, (ox, oy) in zip(group, offs):
        x0, y0 = ox - 0.6, 44 + oy
        ch.place(x0, y0, gz(x0, y0), 0)
        ch.walk([(1, (x0, y0)), (ctx.N + 1, (x0 + 0.3, y0 - 9.0))], ground=gz, stride=0.95)
        ch.pose(1, ctx.N + 5, {'smile': 0.2, 'brow': 0.3}, fade=0)
        finish_char(ch, ctx)
    # the dad glances back over his shoulder at the darkening fort
    group[0].look_at(ctx.L(138.6), ctx.L(139.8), (0, 90, 20), fade=6)
    N = ctx.N
    cam_anim(ctx, [(1, pos(1.0, 31.5, 1.2), pos(0.4, 45.0, 1.1), 35), (N + 1, pos(1.0, 28.0, 1.2), pos(0.4, 36.5, 1.0), 35)], fstop=4)
    fill_light(pos(0.5, 40, 1.0), (0.2, -1, 0.3), dist=9, energy=900, color="#ffc49a", size=6)


def s33b(ctx):
    """A guy filming a vlog stops talking to his camera."""
    City(era="present", region=(-40, 40, -10, 100))
    rig = lighting('sunset', az=252, el=0.3)
    v = Character("vlogger", height=1.75, head=0.21, skin="#a8765a", top="#2b2b33", bottom="#5a6b80", shoes="#e8e2d6",
                  hair="#120c08", hair_style="short", iris="#3a210e", seed=88, sleeves="short", eye_scale=1.05)
    x, y = 1.5, 30
    v.place(x, y, gz(x, y), math.radians(160))
    stick = cylinder("selfiestick", r=0.012, depth=0.75, mat=mat_basic("stick", "#222222", rough=0.3, metal=0.6))
    stick.parent = v.parts['handR']; stick.location = (0, 0, -0.05); stick.rotation_euler = (0, 0, 0)
    ph, _ = phone("vphone", time_text="", bars=1)
    ph.parent = stick; ph.location = (0, 0, 0.8); ph.rotation_euler = (math.pi, 0, 0)
    stop = ctx.L(142.6)
    v.pose(1, stop, {'shR_rx': -1.9, 'elR': -0.6, 'shR_ry': 0.25, 'smile': 1.0, 'brow': 0.5}, fade=0)
    v.talk(1, stop - 2, intensity=1.0)
    v.add(1, stop, lambda f: {'nk_ry': 0.08 * math.sin(f / 5.0), 'shL_rx': -0.5 + 0.3 * math.sin(f / 4.0), 'elL': -1.0})
    v.pose(stop, ctx.N + 5, {'shR_rx': -0.4, 'elR': -0.6, 'shR_ry': 0.15, 'smile': 0.0, 'brow': 0.9, 'mouth': 0.05}, fade=8)
    v.look_at(stop + 2, ctx.N + 5, (-8, 60, 8), fade=8)
    finish_char(v, ctx)
    head = Vector((x, y, gz(x, y) + 1.6))
    fwd = Vector((math.sin(math.radians(160)), -math.cos(math.radians(160)), 0))
    cam_anim(ctx, [(1, tuple(head + fwd * 2.2 + Vector((0.7, 0, -0.15))), tuple(head + Vector((0, 0, -0.05))), 38),
                   (ctx.N + 1, tuple(head + fwd * 1.8 + Vector((0.6, 0, -0.1))), tuple(head + Vector((0, 0, -0.05))), 42)], fstop=2.5)
    rim_light(tuple(head), (-1, 0.6, 0.3), energy=500, color="#ff9a5a")
    fill_light(tuple(head), (fwd.x + 0.5, fwd.y, 0.35), dist=3.0, energy=220, color="#ffc8a0", size=2.0)
    fill_light(tuple(head), (1, -0.5, 0.2), energy=80, color="#a8b8ff")


def s34(ctx):
    """You step out through the gate. The guard pulls the iron doors shut behind you — and the fort goes dark."""
    City(era="present", region=(-60, 60, -60, 120))
    rig = lighting('dusk')
    N = ctx.N
    t = tourist()
    t.place(0, 3, gz(0, 3), 0)
    t.walk([(1, (0.0, 3.0)), (ctx.L(145.6), (0.8, -10.5))], ground=gz)
    t.look_at(ctx.L(145.4), ctx.L(147.0), (0, 0, 4), fade=10)
    finish_char(t, ctx)
    gdd = guard()
    gdd.place(-1.2, -1.0, gz(-1.2, -1.0), 0)
    gdd.pose(1, ctx.N + 5, {'shR_rx': -1.2, 'elR': -0.6, 'shL_rx': -1.2, 'elL': -0.6}, fade=0)
    finish_char(gdd, ctx)
    hinges = [o for o in bpy.data.objects if o.name.startswith("gate_hinge")]
    for h in hinges:
        sx = 1 if h.location.x > 0 else -1
        for f, op in [(1, 1.0), (ctx.L(145.2), 1.0), (ctx.L(146.35), 0.0)]:
            h.rotation_euler = (0, 0, sx * op * math.radians(100))
            h.keyframe_insert('rotation_euler', frame=f)
    # guard disappears behind the closing doors (stays inside)
    # warm gate lamp then darkness
    lamp = point_light("gatelamp", (3.2, -6.2, 4.2), energy=120, color="#ffb060", radius=0.2)
    lamp.data.keyframe_insert('energy', frame=ctx.L(147.7))
    lamp.data.energy = 0; lamp.data.keyframe_insert('energy', frame=ctx.L(148.05))
    moon_ = rig.moon
    moon_.data.keyframe_insert('energy', frame=ctx.L(147.7))
    moon_.data.energy = 0.08; moon_.data.keyframe_insert('energy', frame=ctx.L(148.1))
    bg = rig.world.node_tree.nodes.get("BG")
    cb = rig.world.node_tree.nodes.get("CamBG")
    for node, v0 in ((bg, None), (cb, None)):
        if node:
            node.inputs[1].keyframe_insert("default_value", frame=ctx.L(147.7))
            node.inputs[1].default_value = node.inputs[1].default_value * 0.25
            node.inputs[1].keyframe_insert("default_value", frame=ctx.L(148.1))
    cam_anim(ctx, [(1, pos(1.5, -21, 1.5), (0, 0, 3.0), 32), (ctx.L(146.4), pos(1.6, -18.5, 1.5), (0.3, -6, 2.6), 32),
                   (N + 1, pos(1.8, -19.5, 1.6), (0, 0, 5), 30)], fstop=4)
    add_fade(bpy.context.scene, [(ctx.L(148.1), 0.0), (ctx.L(148.6), 0.85), (N, 1.0)])


SHOT_FUNCS = [s01, s02, s02b, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20,
              s21, s22, s23, s24, s25, s26, s27, s28, s29a, s29b, s30, s30b, s31, s32, s33, s33b, s34]
assert len(SHOT_FUNCS) == len(CUTS) - 1, (len(SHOT_FUNCS), len(CUTS))
