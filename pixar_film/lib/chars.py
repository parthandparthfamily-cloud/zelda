"""Stylised (Pixar-like) procedural characters with a layered procedural animation system."""
import bpy, bmesh, math, random
from mathutils import Vector
from core import *
from core import _MATS, _fcurves

# ------------------------------------------------------------------ materials

def mat_skin(tone="#c98b5f"):
    return mat_basic("skin_" + tone, tone, rough=0.45, sss=0.25, sss_radius=(1.0, 0.35, 0.2), spec=0.4,
                     noise=0.06, noise_scale=30)


def mat_cloth(col, sheen=0.4, rough=0.8, name=None):
    return mat_basic(name or ("cloth_" + col), col, rough=rough, sheen=sheen, spec=0.25, noise=0.08,
                     noise_scale=60, bump=0.08, bump_scale=200)


def mat_hair(col="#1b1210"):
    return mat_basic("hair_" + col, col, rough=0.45, spec=0.6, coat=0.15, noise=0.25, noise_scale=12,
                     bump=0.25, bump_scale=60)


def mat_gold():
    return mat_basic("gold", "#e8b545", rough=0.25, metal=1.0)


def mat_eye(iris="#5a3418", name=None):
    name = name or ("eye_" + iris)
    if name in _MATS:
        return _MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n["Principled BSDF"]
    p.inputs["Roughness"].default_value = 0.3
    p.inputs["Coat Weight"].default_value = 1.0
    p.inputs["Coat Roughness"].default_value = 0.02
    p.inputs["Subsurface Weight"].default_value = 0.1
    p.inputs["Subsurface Scale"].default_value = 0.01
    tc = n.new("ShaderNodeTexCoord")
    nm = n.new("ShaderNodeVectorMath"); nm.operation = 'NORMALIZE'
    l.new(tc.outputs["Object"], nm.inputs[0])
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(nm.outputs[0], sep.inputs[0])
    neg = n.new("ShaderNodeMath"); neg.operation = 'MULTIPLY'; neg.inputs[1].default_value = -1
    l.new(sep.outputs[1], neg.inputs[0])
    ramp = n.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    ic = hexcol(iris)
    ic = tuple(min(1.0, c * 2.6 + 0.02) for c in ic[:3]) + (1,)
    dark = tuple(c * 0.35 for c in ic[:3]) + (1,)
    light = tuple(min(1, c * 1.8 + 0.05) for c in ic[:3]) + (1,)
    e[0].position = 0.0; e[0].color = hexcol("#fbf8f4")
    e[1].position = 1.0; e[1].color = (0.005, 0.004, 0.004, 1)
    for pos, col in [(0.74, hexcol("#f6f1ea")), (0.755, dark), (0.78, ic), (0.86, light), (0.905, ic), (0.915, (0.005, 0.004, 0.004, 1))]:
        el = e.new(pos); el.color = col
    l.new(neg.outputs[0], ramp.inputs[0])
    l.new(ramp.outputs[0], p.inputs["Base Color"])
    _MATS[name] = m
    return m


# ------------------------------------------------------------------ character

CHANNELS = {
    # name: (object key, attribute, index, default)
    'x': ('root', 'location', 0, 0.0), 'y': ('root', 'location', 1, 0.0), 'z': ('root', 'location', 2, 0.0),
    'rz': ('root', 'rotation_euler', 2, 0.0),
    'bob': ('hips', 'location', 2, None), 'hip_rx': ('hips', 'rotation_euler', 0, 0.0),
    'hip_ry': ('hips', 'rotation_euler', 1, 0.0), 'hip_rz': ('hips', 'rotation_euler', 2, 0.0),
    'sp_rx': ('spine', 'rotation_euler', 0, 0.0), 'sp_ry': ('spine', 'rotation_euler', 1, 0.0),
    'sp_rz': ('spine', 'rotation_euler', 2, 0.0), 'breath': ('chest', 'scale', 0, 1.0),
    'nk_rx': ('neck', 'rotation_euler', 0, 0.0), 'nk_ry': ('neck', 'rotation_euler', 1, 0.0),
    'nk_rz': ('neck', 'rotation_euler', 2, 0.0),
    'shL_rx': ('shL', 'rotation_euler', 0, 0.0), 'shL_ry': ('shL', 'rotation_euler', 1, -0.12),
    'shL_rz': ('shL', 'rotation_euler', 2, 0.0),
    'shR_rx': ('shR', 'rotation_euler', 0, 0.0), 'shR_ry': ('shR', 'rotation_euler', 1, 0.12),
    'shR_rz': ('shR', 'rotation_euler', 2, 0.0),
    'elL': ('elL', 'rotation_euler', 0, -0.3), 'elR': ('elR', 'rotation_euler', 0, -0.3),
    'elL_z': ('elL', 'rotation_euler', 2, 0.0), 'elR_z': ('elR', 'rotation_euler', 2, 0.0),
    'hpL_rx': ('hpL', 'rotation_euler', 0, 0.0), 'hpR_rx': ('hpR', 'rotation_euler', 0, 0.0),
    'hpL_ry': ('hpL', 'rotation_euler', 1, 0.0), 'hpR_ry': ('hpR', 'rotation_euler', 1, 0.0),
    'knL': ('knL', 'rotation_euler', 0, 0.0), 'knR': ('knR', 'rotation_euler', 0, 0.0),
    'ftL': ('ftL', 'rotation_euler', 0, 0.0), 'ftR': ('ftR', 'rotation_euler', 0, 0.0),
    'eye_rx': ('eyes', None, 0, 0.0), 'eye_rz': ('eyes', None, 2, 0.0),
    'lid': ('lids', None, 0, 0.0), 'mouth': ('mouth', None, 0, 0.12), 'smile': ('mouth', None, 1, 0.6),
    'brow': ('brows', None, 0, 0.0),
}


class Character:
    def __init__(self, name, height=1.75, head=0.17, skin="#c98b5f", top="#3d7fb5", bottom="#2f3a56",
                 shoes="#5b3a22", hair="#1b1210", hair_style="short", iris="#4a2a12", build=1.0,
                 robe=None, skirt=None, beard=None, mustache=False, headwear=None, backpack=None,
                 sleeves="short", female=False, extra=None, seed=1, eye_scale=1.0, chest_scale=1.0,
                 belly=1.0, brow_col=None, glow_eyes=False):
        self.name = name
        self.h = height
        self.hr = head
        self.ch = {}
        self.layers = []   # (f0, f1, fn, fade_in, fade_out)
        self.adds = []     # additive (f0, f1, fn)
        self.rand = random.Random(seed)
        self.female = female
        hr = head
        s = height / 1.75
        self.s = s
        self.leg = 0.78 * s
        self.torso_len = 0.52 * s
        skin_m = mat_skin(skin)
        self.skin_m = skin_m
        top_m = mat_cloth(top)
        bot_m = mat_cloth(bottom)
        shoe_m = mat_basic("shoe_" + shoes, shoes, rough=0.55, coat=0.2)
        hair_m = mat_hair(hair)
        brow_m = mat_hair(brow_col or hair)
        R = self.parts = {}
        root = R['root'] = empty(name + "_root")
        hips = R['hips'] = empty(name + "_hips", (0, 0, self.leg), root)
        spine = R['spine'] = empty(name + "_spine", (0, 0, 0), hips)
        chest = R['chest'] = empty(name + "_chest", (0, 0, 0), spine)
        # torso: soft lathe body (pear/barrel), flattened front-back
        tr = 0.15 * build * s
        T = self.torso_len
        bl = belly
        prof = [(0.0, -0.06 * s), (tr * 0.75, -0.05 * s), (tr * 1.0, 0.02 * s), (tr * 1.06 * bl, 0.12 * s),
                (tr * 1.04 * bl, 0.20 * s), (tr * 1.02 * chest_scale, 0.30 * s), (tr * 1.05 * chest_scale, T - 0.12 * s),
                (tr * 0.92 * chest_scale, T - 0.05 * s), (tr * 0.55, T - 0.005 * s), (0.0, T)]
        torso = lathe(name + "_torso", prof, segs=40, mat=top_m)
        torso.scale = (1.0, 0.74, 1.0)
        torso.parent = chest
        add_subsurf(torso, 1)
        if sleeves in ("short", "none") and not robe:
            col = torus(name + "_collar", R=0.06 * s, r=0.016 * s, mat=top_m)
            col.parent = chest; col.location = (0, -0.01, T - 0.015 * s)
        # pelvis / shorts
        pel = sphere(name + "_pelvis", r=tr * 1.0, mat=bot_m, scale=(1.0, 0.78, 0.7))
        pel.location = (0, 0, 0.0); pel.parent = hips
        neck_h = T - 0.02 * s
        neck = R['neck'] = empty(name + "_neck", (0, 0, neck_h), chest)
        nk = capsule(name + "_neckm", r=0.055 * s, length=0.03 * s, mat=skin_m, anchor='bottom')
        nk.location = (0, 0, -0.05 * s); nk.parent = neck
        # head group
        hd = R['head'] = empty(name + "_head", (0, -0.01, hr * 0.92 + 0.03 * s), neck)
        self._build_head(hd, hr, skin_m, hair_m, brow_m, hair_style, iris, beard, mustache, headwear, eye_scale,
                         glow_eyes)
        # arms (chunky, mitten hands)
        arm_len = 0.27 * s
        fore_len = 0.25 * s
        ar = 0.058 * s * build
        sleeve_m = top_m if sleeves != "none" else skin_m
        for side, sx in (('L', 1), ('R', -1)):
            sh = R['sh' + side] = empty(f"{name}_sh{side}", (sx * (tr * 1.02), 0, neck_h - 0.075 * s), chest)
            jt = sphere(f"{name}_shj{side}", r=ar * 1.25, mat=sleeve_m)
            jt.parent = sh
            if sleeves == "short":
                ua = capsule(f"{name}_ua{side}", r=ar * 1.12, length=arm_len * 0.35, mat=top_m, anchor='top', taper=1.05)
                ua.parent = sh
                ua2 = capsule(f"{name}_uaS{side}", r=ar * 0.86, length=arm_len - 0.04, mat=skin_m, anchor='top', taper=1.15)
                ua2.parent = sh
            else:
                ua = capsule(f"{name}_ua{side}", r=ar, length=arm_len - 0.02, mat=sleeve_m, anchor='top', taper=1.15)
                ua.parent = sh
            el = R['el' + side] = empty(f"{name}_el{side}", (0, 0, -arm_len), sh)
            fa_m = top_m if sleeves == "long" else skin_m
            ej = sphere(f"{name}_elj{side}", r=ar * (0.92 if sleeves == "long" else 0.8), mat=fa_m)
            ej.parent = el
            fa = capsule(f"{name}_fa{side}", r=ar * (0.88 if sleeves == "long" else 0.78), length=fore_len - 0.06,
                         mat=fa_m, anchor='top', taper=1.12)
            fa.parent = el
            hand = R['hand' + side] = empty(f"{name}_hand{side}", (0, 0, -fore_len), el)
            hm = sphere(f"{name}_hm{side}", r=0.06 * s, mat=skin_m, scale=(0.8, 0.62, 1.1))
            hm.parent = hand; hm.location = (0, 0, -0.04 * s)
            th = capsule(f"{name}_th{side}", r=0.022 * s, length=0.025 * s, mat=skin_m, anchor='top')
            th.parent = hand; th.location = (-sx * 0.035 * s, -0.028 * s, -0.005); th.rotation_euler = (0.5, sx * 0.6, 0)
            if sleeves == "long":
                cuff = torus(f"{name}_cuff{side}", R=ar * 0.85, r=ar * 0.3, mat=top_m)
                cuff.parent = hand; cuff.location = (0, 0, 0.015)
        # legs
        thigh = 0.36 * s
        shin = 0.33 * s
        lr = 0.078 * s * build
        for side, sx in (('L', 1), ('R', -1)):
            hp = R['hp' + side] = empty(f"{name}_hp{side}", (sx * 0.08 * s * build, 0, -0.02), hips)
            th_m = capsule(f"{name}_thigh{side}", r=lr, length=thigh - 0.08, mat=bot_m, anchor='top', taper=1.18)
            th_m.parent = hp
            kn = R['kn' + side] = empty(f"{name}_kn{side}", (0, 0, -thigh), hp)
            kj = sphere(f"{name}_knj{side}", r=lr * 0.85, mat=bot_m)
            kj.parent = kn
            sh_m = capsule(f"{name}_shin{side}", r=lr * 0.8, length=shin - 0.08, mat=bot_m, anchor='top', taper=1.12)
            sh_m.parent = kn
            ft = R['ft' + side] = empty(f"{name}_ft{side}", (0, 0, -shin), kn)
            fm = sphere(f"{name}_foot{side}", r=0.065 * s, mat=shoe_m, scale=(0.9, 1.7, 0.62))
            fm.parent = ft; fm.location = (0, -0.055 * s, -0.03 * s)
            sole = sphere(f"{name}_sole{side}", r=0.066 * s, mat=mat_basic("sole", "#efe9df", rough=0.7), scale=(0.92, 1.72, 0.25))
            sole.parent = ft; sole.location = (0, -0.055 * s, -0.052 * s)
        self.foot_drop = 0.052 * s + 0.066 * s * 0.25 - 0.004
        hips.location.z = thigh + shin + self.foot_drop
        self.base_hip = hips.location.z
        # robe / skirt
        if robe:
            rm = mat_cloth(robe, sheen=0.6, name="robe_" + robe)
            prof = [(0.0, 0.0), (tr * 1.0, 0.0), (tr * 1.15, -0.25 * s), (tr * 1.6, -0.6 * s), (tr * 2.05, -self.base_hip + 0.05),
                    (tr * 2.0, -self.base_hip + 0.02), (0.0, -self.base_hip + 0.02)]
            rb = lathe(name + "_robe", [(r, z) for r, z in prof], segs=40, mat=rm)
            rb.parent = hips; rb.location = (0, 0, 0.12 * s); rb.scale = (1, 0.85, 1)
            add_subsurf(rb, 1)
            self.robe = rb
        if skirt:
            km = mat_cloth(skirt, sheen=0.7, name="skirt_" + skirt)
            prof = [(0.0, 0.05), (tr * 1.0, 0.05), (tr * 1.3, -0.3 * s), (tr * 2.3, -self.base_hip + 0.05),
                    (tr * 2.25, -self.base_hip + 0.02), (0.0, -self.base_hip + 0.02)]
            sk = lathe(name + "_skirt", prof, segs=48, mat=km, ribs=12, rib_amp=0.05)
            sk.parent = hips; sk.location = (0, 0, 0.05)
            add_subsurf(sk, 1)
            # gold border
            bd = torus(name + "_border", R=tr * 2.27, r=0.018, mat=mat_gold())
            bd.parent = hips; bd.location = (0, 0, -self.base_hip + 0.08)
        if backpack:
            bp_m = mat_cloth(backpack, sheen=0.2, rough=0.6)
            bp = box(name + "_backpack", (0.30 * s, 0.16 * s, 0.38 * s), (0, tr * 0.8 + 0.06, 0.08 * s), mat=bp_m, bevel=0.06)
            add_subsurf(bp, 1)
            bp.parent = chest
            pk = box(name + "_bppocket", (0.22 * s, 0.06 * s, 0.14 * s), (0, tr * 0.8 + 0.15, 0.1 * s), mat=bp_m, bevel=0.03)
            pk.parent = chest
            for sx in (1, -1):
                st = torus(name + "_strap", R=0.1 * s, r=0.012, mat=bp_m, rot=(0, math.pi / 2, 0))
                st.parent = chest; st.location = (sx * 0.08 * s, 0.0, neck_h - 0.17 * s); st.scale = (1.9, 1.3, 1)
        self.root = root

    # .................................................................. head
    def _build_head(self, hd, hr, skin_m, hair_m, brow_m, style, iris, beard, mustache, headwear, eye_scale, glow_eyes):
        n = self.name
        R = self.parts
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=hr)
        for v in bm.verts:
            z = v.co.z / hr
            if z < 0:
                v.co.x *= 1.0 + 0.10 * (-z) - 0.25 * z * z
                v.co.y *= 1.0 - 0.05 * z
            v.co.y *= 0.95
            v.co.z *= 1.06
            # slight forehead/cheek shaping
            if v.co.y < 0 and -0.6 < z < -0.1:
                v.co.y *= 1.04
        head = mesh_from_bm(n + "_headm", bm, skin_m)
        head.parent = hd
        add_subsurf(head, 1)
        # ears
        for sx in (1, -1):
            e = sphere(n + "_ear", r=hr * 0.2, mat=skin_m, scale=(0.45, 0.8, 1.0))
            e.parent = hd; e.location = (sx * hr * 0.98, 0.04 * hr, -0.05 * hr)
        # nose
        nose = sphere(n + "_nose", r=hr * 0.17, mat=skin_m, scale=(1.05, 1.0, 1.2))
        nose.parent = hd; nose.location = (0, -hr * 0.98, -hr * 0.17)
        for sx in (1, -1):
            ck = sphere(n + "_cheek", r=hr * 0.3, mat=skin_m, scale=(1.0, 0.7, 0.8))
            ck.parent = hd; ck.location = (sx * hr * 0.44, -hr * 0.6, -hr * 0.32)
        # eyes
        er = hr * 0.27 * eye_scale
        eyes = []
        lids = []
        eye_m = mat_eye(iris) if not glow_eyes else mat_emit("glow_eye", "#c9a0ff", 12)
        lid_m = skin_m
        for sx in (1, -1):
            piv = empty(n + "_eyepiv", (sx * hr * 0.37, -hr * 0.71, hr * 0.06), hd)
            eo = sphere(n + "_eye", r=er, mat=eye_m, seg=40, rings=20)
            eo.parent = piv
            eyes.append(eo)
            cl = sphere(n + "_catch", r=er * 0.11, mat=mat_emit("catchlight", "#ffffff", 6.0), seg=12, rings=6)
            cl.parent = piv; cl.location = (er * 0.32, -er * 0.94, er * 0.30)
            # upper lid shell
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=er * 1.07)
            kill = [v for v in bm.verts if v.co.z < -1e-4]
            bmesh.ops.delete(bm, geom=kill, context='VERTS')
            lid = mesh_from_bm(n + "_lid", bm, lid_m)
            sol = lid.modifiers.new("sol", 'SOLIDIFY'); sol.thickness = er * 0.06
            lid.parent = piv
            lids.append(lid)
            # lower lid (static)
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=er * 1.05)
            kill = [v for v in bm.verts if v.co.z > -er * 0.55]
            bmesh.ops.delete(bm, geom=kill, context='VERTS')
            ll = mesh_from_bm(n + "_llid", bm, lid_m)
            ll.parent = piv
            ll.modifiers.new("sol", 'SOLIDIFY').thickness = er * 0.05
            # brow
            br = capsule(n + "_brow", r=hr * 0.045, length=hr * 0.3, mat=brow_m, anchor='center')
            br.rotation_euler = (0, math.pi / 2 + sx * 0.12, 0)
            bp = empty(n + "_browpiv", (sx * hr * 0.38, -hr * 0.86, hr * 0.42), hd)
            br.parent = bp
            R.setdefault('brows_list', []).append((bp, sx))
        R['eyes_list'] = eyes
        R['lids_list'] = lids
        # mouth: D shape (flat top) dark interior + teeth
        mpiv = empty(n + "_mouthpiv", (0, -hr * 0.86, -hr * 0.50), hd)
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0)
        for v in bm.verts:
            if v.co.z > 0:
                v.co.z *= 0.12
        mo = mesh_from_bm(n + "_mouth", bm, mat_basic("mouth_in", "#3a0e0e", rough=0.6))
        mo.parent = mpiv
        mo.scale = (hr * 0.28, hr * 0.12, hr * 0.03)
        teeth = box(n + "_teeth", (1.4, 0.4, 0.2), (0, -0.55, -0.12), mat=mat_basic("teeth", "#f6f1e6", rough=0.3), bevel=0.08)
        teeth.parent = mo
        R['mouth_obj'] = mo
        self.mouth_base = (hr * 0.28, hr * 0.12, hr * 0.03)
        # lip line (always there for closed smile) -- thin torus arc
        # hair
        if style in ("short", "long", "bun", "wavy"):
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=hr * 1.08)
            rr = self.rand
            for v in bm.verts:
                x, y, z = v.co.x / hr, v.co.y / hr, v.co.z / hr
                face = (y < -0.15) and (z < 0.45 - 0.15 * abs(x))
                low = z < (-0.25 if style != "long" else -0.9) and y < 0.5
                if face or (z < -0.35 and y < 0.2) or (style == "short" and z < -0.45):
                    v.co *= 0.86
                else:
                    v.co.z += 0.02 * hr
                if style == "short" and z > 0.2 and headwear is None:
                    v.co.z += 0.06 * hr * z
                if headwear in ("cap", "guardcap", "turban", "crown") and z > 0.15:
                    v.co *= 0.9
                v.co.y *= 0.97
            hm = mesh_from_bm(n + "_hair", bm, hair_m)
            hm.parent = hd
            dsp = hm.modifiers.new("d", 'DISPLACE')
            tex = bpy.data.textures.new(n + "_hairtex", 'CLOUDS'); tex.noise_scale = 0.08
            dsp.texture = tex; dsp.strength = 0.02; dsp.texture_coords = 'OBJECT'
            add_subsurf(hm, 1)
            if style == "long":
                lh = capsule(n + "_longhair", r=hr * 0.75, length=hr * 2.6, mat=hair_m, anchor='top', taper=0.75,
                             squash=(1.0, 0.55))
                lh.parent = hd; lh.location = (0, hr * 0.55, 0.25 * hr)
                lh.rotation_euler = (-0.12, 0, 0)
                add_subsurf(lh, 1)
            if style == "bun":
                bn = sphere(n + "_bun", r=hr * 0.38, mat=hair_m)
                bn.parent = hd; bn.location = (0, hr * 0.55, hr * 0.75)
        if style == "topknot":
            bn = sphere(n + "_jata", r=hr * 0.42, mat=hair_m, scale=(1, 1, 1.3))
            bn.parent = hd; bn.location = (0, hr * 0.1, hr * 1.05)
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=hr * 1.06)
            for v in bm.verts:
                x, y, z = v.co.x / hr, v.co.y / hr, v.co.z / hr
                if (y < -0.1 and z < 0.5) or z < -0.4:
                    v.co *= 0.88
            hm = mesh_from_bm(n + "_hairtk", bm, hair_m); hm.parent = hd
        if beard:
            bdm = mat_hair(beard)
            bd = capsule(n + "_beard", r=hr * 0.55, length=hr * (1.4 if beard in ("#eeeae2", "#d9d4cc") else 0.5),
                         mat=bdm, anchor='top', taper=0.45, squash=(1.0, 0.7))
            bd.parent = hd; bd.location = (0, -hr * 0.52, -hr * 0.25)
            bd.rotation_euler = (0.25, 0, 0)
            dsp = bd.modifiers.new("d", 'DISPLACE')
            tex = bpy.data.textures.new(n + "_beardtex", 'CLOUDS'); tex.noise_scale = 0.06
            dsp.texture = tex; dsp.strength = 0.03
            add_subsurf(bd, 1)
            # side whiskers
            for sx in (1, -1):
                sw = sphere(n + "_whisk", r=hr * 0.35, mat=bdm, scale=(0.6, 0.8, 1.1))
                sw.parent = hd; sw.location = (sx * hr * 0.7, -hr * 0.35, -hr * 0.45)
        if mustache:
            mcol = mustache if isinstance(mustache, str) else None
            mm = mat_hair(mcol) if mcol else hair_m
            for sx in (1, -1):
                ms = capsule(n + "_must", r=hr * 0.075, length=hr * 0.32, mat=mm, anchor='bottom', taper=0.5)
                ms.parent = hd
                ms.location = (sx * hr * 0.03, -hr * 1.02, -hr * 0.33)
                ms.rotation_euler = (0, sx * 1.75, 0.15 * sx)
        if headwear == "cap":
            cm = mat_cloth("#d6483a", sheen=0.2, name="capred")
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=hr * 1.12)
            kill = [v for v in bm.verts if v.co.z < hr * 0.25]
            bmesh.ops.delete(bm, geom=kill, context='VERTS')
            cp = mesh_from_bm(n + "_cap", bm, cm); cp.parent = hd
            cp.modifiers.new("sol", 'SOLIDIFY').thickness = 0.01
            cp.location = (0, 0, 0.0)
            brim = sphere(n + "_brim", r=hr * 0.75, mat=cm, scale=(1.0, 1.0, 0.06))
            brim.parent = hd; brim.location = (0, -hr * 0.95, hr * 0.32); brim.rotation_euler = (-0.1, 0, 0)
        elif headwear == "turban":
            tm = mat_cloth(self._turban_col if hasattr(self, '_turban_col') else "#e0862f", sheen=0.5, name="turban")
            for i in range(4):
                t = torus(n + "_turb", R=hr * (0.95 - 0.08 * i), r=hr * 0.2, mat=tm)
                t.parent = hd; t.location = (0, 0.02 * hr, hr * (0.45 + 0.17 * i)); t.rotation_euler = (0.15 - 0.03 * i, 0, 0)
            top = sphere(n + "_turbtop", r=hr * 0.75, mat=tm, scale=(1, 1, 0.55))
            top.parent = hd; top.location = (0, 0.03 * hr, hr * 0.85)
        elif headwear == "crown":
            tm = mat_cloth("#f2efe6", sheen=0.5, name="royal_turban")
            for i in range(4):
                t = torus(n + "_turb", R=hr * (0.95 - 0.07 * i), r=hr * 0.2, mat=tm)
                t.parent = hd; t.location = (0, 0.02 * hr, hr * (0.45 + 0.18 * i))
            top = sphere(n + "_turbtop", r=hr * 0.8, mat=tm, scale=(1, 1, 0.6))
            top.parent = hd; top.location = (0, 0.03 * hr, hr * 0.9)
            jw = sphere(n + "_jewel", r=hr * 0.13, mat=mat_basic("ruby", "#c4102c", rough=0.05, coat=1.0, sss=0.3))
            jw.parent = hd; jw.location = (0, -hr * 0.98, hr * 0.68)
            gm = mat_gold()
            pl = capsule(n + "_plume", r=hr * 0.06, length=hr * 0.5, mat=mat_basic("plume", "#ffffff", rough=0.7, sheen=1.0),
                         anchor='bottom', taper=1.5)
            pl.parent = hd; pl.location = (0, -hr * 0.7, hr * 0.8); pl.rotation_euler = (0.35, 0, 0)
            bd = torus(n + "_band", R=hr * 0.98, r=hr * 0.05, mat=gm)
            bd.parent = hd; bd.location = (0, 0, hr * 0.5)
        elif headwear == "hood":
            hm2 = mat_cloth("#2a1838", sheen=0.5, name="hood")
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=hr * 1.35)
            for v in bm.verts:
                x, y, z = v.co.x / hr, v.co.y / hr, v.co.z / hr
                if y < -0.3 and z < 0.7 and abs(x) < 1.0:
                    v.co.y += 0.75 * hr
                if z > 0.8:
                    v.co.z += (z - 0.8) * 0.6 * hr
                    v.co.y += (z - 0.8) * 0.5 * hr
            hd2 = mesh_from_bm(n + "_hood", bm, hm2); hd2.parent = hd
            hd2.location = (0, 0.05 * hr, 0.05 * hr)
            add_subsurf(hd2, 1)
        elif headwear == "guardcap":
            gm2 = mat_cloth("#4b5a3a", sheen=0.2, name="guardcap")
            cp = cylinder(n + "_gcap", r=hr * 1.0, depth=hr * 0.45, mat=gm2, r2=hr * 1.12)
            cp.parent = hd; cp.location = (0, 0.0, hr * 0.45)
            add_bevel(cp, 0.02)
            brim = sphere(n + "_gbrim", r=hr * 0.6, mat=mat_basic("brim", "#1d1d1d", rough=0.2, coat=0.5), scale=(1, 0.8, 0.07))
            brim.parent = hd; brim.location = (0, -hr * 0.9, hr * 0.48)
            bdg = sphere(n + "_badge", r=hr * 0.12, mat=mat_gold(), scale=(1, 0.3, 1))
            bdg.parent = hd; bdg.location = (0, -hr * 1.08, hr * 0.68)
        elif headwear == "tiara":
            gm = mat_gold()
            bd = torus(n + "_tiara", R=hr * 1.05, r=hr * 0.035, mat=gm)
            bd.parent = hd; bd.location = (0, 0.05 * hr, hr * 0.42); bd.rotation_euler = (-0.35, 0, 0)
            tk = sphere(n + "_tikka", r=hr * 0.09, mat=mat_basic("ruby", "#c4102c", rough=0.05, coat=1.0, sss=0.3))
            tk.parent = hd; tk.location = (0, -hr * 1.0, hr * 0.52)
            for sx in (1, -1):
                fl = sphere(n + "_flower", r=hr * 0.12, mat=mat_basic("jasmine", "#fbf6ea", rough=0.6, sss=0.3))
                fl.parent = hd; fl.location = (sx * hr * 0.75, hr * 0.45, hr * 0.35)
            nk = torus(n + "_necklace", R=hr * 0.55, r=hr * 0.04, mat=gm)
            nk.parent = hd; nk.location = (0, -0.1 * hr, -hr * 1.25); nk.rotation_euler = (0.35, 0, 0)
        elif headwear == "veil":
            vm = mat_basic("veil", "#e8406a", rough=0.6, sheen=1.0, alpha=1.0)
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=hr * 1.16)
            for v in bm.verts:
                x, y, z = v.co.x / hr, v.co.y / hr, v.co.z / hr
                if y < -0.2 and z < 0.75:
                    v.co.y += (0.9 - z) * 0.5 * hr
                if z < -0.2:
                    v.co.z -= 0.0
            vo = mesh_from_bm(n + "_veil", bm, vm); vo.parent = hd
            add_subsurf(vo, 1)
            # maang tikka
            tk = sphere(n + "_tikka", r=hr * 0.08, mat=mat_gold())
            tk.parent = hd; tk.location = (0, -hr * 1.03, hr * 0.5)
        if self.female:
            for sx in (1, -1):
                er_ = sphere(n + "_earring", r=hr * 0.08, mat=mat_gold())
                er_.parent = hd; er_.location = (sx * hr * 0.98, -0.0, -hr * 0.32)
            bindi = sphere(n + "_bindi", r=hr * 0.045, mat=mat_basic("bindi", "#b0102a", rough=0.3), scale=(1, 0.3, 1))
            bindi.parent = hd; bindi.location = (0, -hr * 1.0, hr * 0.33)

    # .................................................................. channels
    def _get(self, key):
        return self.parts[key]

    def place(self, x, y, z=0.0, heading=0.0):
        self.base = {'x': x, 'y': y, 'z': z, 'rz': heading}

    def layer(self, f0, f1, fn, fade=4):
        self.layers.append((f0, f1, fn, fade))

    def add(self, f0, f1, fn):
        self.adds.append((f0, f1, fn))

    def _eval(self, f):
        vals = {k: (v[3] if v[3] is not None else 0.0) for k, v in CHANNELS.items()}
        vals['bob'] = 0.0
        vals.update(getattr(self, 'base', {}))
        for f0, f1, fn, fade in self.layers:
            if f < f0 - fade or f > f1 + fade:
                continue
            w = 1.0
            if fade > 0:
                if f < f0:
                    w = ease((f - (f0 - fade)) / fade)
                elif f > f1:
                    w = ease(((f1 + fade) - f) / fade)
            ov = fn(f)
            for k, v in ov.items():
                vals[k] = lerp(vals.get(k, 0.0), v, w) if k not in ('x', 'y', 'z', 'rz') or fade == 0 else lerp(vals.get(k, 0.0), v, w)
        for f0, f1, fn in self.adds:
            if f0 <= f <= f1:
                for k, v in fn(f).items():
                    vals[k] = vals.get(k, 0.0) + v
        return vals

    def bake(self, f0, f1, step=1):
        P = self.parts
        for f in range(f0, f1 + 1, step):
            v = self._eval(f)
            self._apply(v, f)

    def _apply(self, v, f):
        P = self.parts
        for k, (ok, attr, idx, d) in CHANNELS.items():
            if attr is None:
                continue
            ob = P[ok]
            val = v[k]
            if k == 'bob':
                val = self.base_hip + val
            if k == 'breath':
                ob.scale = (val, 1 + (val - 1) * 0.6, 1)
                ob.keyframe_insert('scale', frame=f)
                continue
            getattr(ob, attr)[idx] = val
            ob.keyframe_insert(attr, index=idx, frame=f)
        # eyes look
        for eo in P['eyes_list']:
            eo.rotation_euler = (v['eye_rx'], 0, v['eye_rz'])
            eo.keyframe_insert('rotation_euler', frame=f)
        # lids: 0 open .. 1 closed
        for lid in P['lids_list']:
            lid.rotation_euler = (lerp(-1.22, 0.12, v['lid']) + v['eye_rx'] * 0.6, 0, 0)
            lid.keyframe_insert('rotation_euler', frame=f)
        mo = P['mouth_obj']
        bx, by, bz = self.mouth_base
        op = max(0.0, v['mouth'])
        sm = v['smile']
        mo.scale = (bx * (1.0 + 0.35 * sm - 0.25 * op), by, bz * (1.0 + 5.5 * op))
        mo.keyframe_insert('scale', frame=f)
        for bp, sx in P['brows_list']:
            bp.location.z = self.hr * (0.42 + 0.12 * v['brow'])
            bp.rotation_euler = (0, sx * -0.25 * v['brow'] * 0, sx * 0.0)
            bp.rotation_euler.y = -sx * 0.18 * v['brow']
            bp.keyframe_insert('location', index=2, frame=f)
            bp.keyframe_insert('rotation_euler', index=1, frame=f)

    # .................................................................. behaviours
    def idle(self, f0, f1, amt=1.0):
        ph = self.rand.random() * 10

        def fn(f):
            t = f / FPS
            return {'breath': 0.012 * amt * math.sin(t * 2.2 + ph), 'sp_ry': 0.015 * amt * math.sin(t * 0.7 + ph),
                    'nk_rz': 0.04 * amt * math.sin(t * 0.5 + ph * 2), 'nk_rx': 0.02 * amt * math.sin(t * 0.9 + ph),
                    'shL_rx': 0.03 * math.sin(t * 1.1 + ph), 'shR_rx': 0.03 * math.sin(t * 1.0 + ph + 1)}
        self.add(f0, f1, fn)

    def blinks(self, f0, f1, every=(50, 110)):
        times = []
        f = f0 + self.rand.randint(5, 40)
        while f < f1:
            times.append(f)
            f += self.rand.randint(*every)
        self.blink_at(times)

    def blink_at(self, frames):
        for bf in frames:
            def fn(f, bf=bf):
                d = abs(f - bf)
                return {'lid': max(0.0, 1.0 - d / 3.0)}
            self.add(bf - 3, bf + 3, fn)

    def talk(self, f0, f1, intensity=1.0, words=None):
        """Mouth flaps; if words (list of (start,end) seconds) given, sync to them."""
        r = random.Random(f0)
        if words:
            def fn(f):
                t = f / FPS
                o = 0.0
                for s, e in words:
                    if s - 0.03 <= t <= e + 0.03:
                        u = (t - s) / max(0.05, e - s)
                        o = max(o, math.sin(math.pi * max(0, min(1, u))) * intensity * (0.6 + 0.4 * r.random()))
                return {'mouth': o}
        else:
            def fn(f):
                t = f / FPS
                o = max(0.0, math.sin(t * 13.0) * 0.5 + math.sin(t * 7.3 + 1) * 0.4) * intensity
                return {'mouth': o}
        self.add(f0, f1, fn)

        def head(f):
            t = f / FPS
            return {'nk_rx': 0.04 * math.sin(t * 5.1), 'nk_ry': 0.03 * math.sin(t * 3.3)}
        self.add(f0, f1, head)

    def laugh(self, f0, f1):
        def fn(f):
            t = (f - f0) / FPS
            k = ease((f - f0) / 6) * ease((f1 - f) / 8)
            return {'mouth': 0.9 * k + 0.25 * k * math.sin(t * 28), 'smile': 0.3 + 0.9 * k, 'lid': 0.55 * k,
                    'nk_rx': -0.25 * k + 0.05 * k * math.sin(t * 28), 'sp_rx': -0.1 * k,
                    'brow': 0.3 * k, 'bob': 0.015 * k * math.sin(t * 28)}
        self.add(f0, f1, fn)

    def look_at(self, f0, f1, target, fade=6, eyes=True):
        """Turn head (and a bit of spine) toward world target."""
        tgt = Vector(target)

        def fn(f):
            b = self._eval_base_pos(f)
            d = tgt - Vector((b[0], b[1], b[2] + self.h * 0.92))
            heading = math.atan2(d.x, -d.y)
            rel = (heading - b[3] + math.pi) % (2 * math.pi) - math.pi
            rel = max(-1.4, min(1.4, rel))
            pitch = math.atan2(d.z, math.hypot(d.x, d.y))
            out = {'nk_rz': rel * 0.65, 'sp_rz': rel * 0.3, 'nk_rx': max(-0.6, min(0.5, pitch * 0.7))}
            if eyes:
                out['eye_rz'] = rel * 0.25
                out['eye_rx'] = max(-0.3, min(0.3, pitch * 0.3))
            return out
        self.layer(f0, f1, fn, fade)

    def _eval_base_pos(self, f):
        b = getattr(self, 'base', {'x': 0, 'y': 0, 'z': 0, 'rz': 0})
        x, y, z, rz = b['x'], b['y'], b['z'], b['rz']
        for f0, f1, fn, fade in self.layers:
            if getattr(fn, 'is_move', False) and f0 - fade <= f:
                o = fn(min(f, f1))
                x, y, z, rz = o.get('x', x), o.get('y', y), o.get('z', z), o.get('rz', rz)
        return (x, y, z, rz)

    def pose(self, f0, f1, values, fade=6):
        self.layer(f0, f1, lambda f, v=dict(values): v, fade)

    def walk(self, path, speed=1.0, ground=None, stride=0.9, arm_swing=0.45, sway=1.0, start_phase=0.0, face=None):
        """path: list of (frame, (x, y)). Root moves piecewise-linear w/ ease at ends, legs cycle by distance."""
        pts = [(f, Vector((p[0], p[1], 0))) for f, p in path]
        f0, f1 = pts[0][0], pts[-1][0]
        # cumulative distance
        dist = [0.0]
        for i in range(1, len(pts)):
            dist.append(dist[-1] + (pts[i][1] - pts[i - 1][1]).length)
        total = dist[-1]
        leg_len = 0.76 * self.s
        cycle_len = stride * 2 * self.s  # metres per full gait cycle

        def pos_at(f):
            f = max(f0, min(f1, f))
            for i in range(len(pts) - 1):
                a, b = pts[i], pts[i + 1]
                if a[0] <= f <= b[0]:
                    u = (f - a[0]) / max(1e-6, b[0] - a[0])
                    # ease only at very start and end
                    d = lerp(dist[i], dist[i + 1], u)
                    break
            else:
                d = total
            # global easing over whole path (accelerate/decelerate over 0.4s)
            T = (f1 - f0)
            acc = min(10.0, T / 3)
            # map with smooth start/end: time remapping
            return d

        def eased_d(f):
            T = f1 - f0
            acc = min(10.0, T / 3)
            # velocity profile: ramp up over acc frames, ramp down last acc frames
            t = f - f0
            vmax = total / max(1e-6, T - acc)
            if t <= 0:
                return 0.0
            if t < acc:
                return vmax * t * t / (2 * acc)
            if t < T - acc:
                return vmax * (acc / 2 + (t - acc))
            if t < T:
                r = T - t
                return total - vmax * r * r / (2 * acc)
            return total

        def point_at_dist(d):
            for i in range(len(pts) - 1):
                if dist[i] <= d <= dist[i + 1] or i == len(pts) - 2:
                    u = (d - dist[i]) / max(1e-6, dist[i + 1] - dist[i])
                    u = max(0, min(1, u))
                    p = pts[i][1].lerp(pts[i + 1][1], u)
                    dvec = pts[i + 1][1] - pts[i][1]
                    return p, dvec
            return pts[-1][1], pts[-1][1] - pts[-2][1]

        def fn(f):
            d = eased_d(f)
            p, dv = point_at_dist(d)
            heading = math.atan2(dv.x, -dv.y) if dv.length > 1e-6 else self.base.get('rz', 0)
            if face is not None:
                heading = face
            ph = 2 * math.pi * d / cycle_len + start_phase
            moving = 1.0 if f0 < f < f1 else 0.0
            # amplitude fades with velocity
            v = (eased_d(f + 1) - eased_d(f - 1)) / 2 * FPS
            k = max(0.0, min(1.0, v / 0.6))
            z = ground(p.x, p.y) if ground else self.base.get('z', 0.0)
            sw = math.sin(ph)
            out = {'x': p.x, 'y': p.y, 'z': z, 'rz': heading,
                   'hpL_rx': -0.42 * sw * k, 'hpR_rx': 0.42 * sw * k,
                   'knL': k * max(0.0, 0.9 * math.sin(ph + 1.9)) + 0.05,
                   'knR': k * max(0.0, 0.9 * math.sin(ph + 1.9 + math.pi)) + 0.05,
                   'ftL': k * 0.25 * math.sin(ph + 0.6), 'ftR': k * 0.25 * math.sin(ph + 0.6 + math.pi),
                   'shL_rx': arm_swing * sw * k, 'shR_rx': -arm_swing * sw * k,
                   'elL': -0.25 - 0.25 * k * max(0, -sw), 'elR': -0.25 - 0.25 * k * max(0, sw),
                   'bob': k * 0.035 * self.s * abs(math.cos(ph)) - 0.01 * k,
                   'hip_rz': 0.08 * sw * k * sway, 'sp_rz': -0.1 * sw * k * sway, 'hip_ry': 0.03 * math.cos(ph) * k * sway,
                   'sp_rx': 0.06 * k}
            return out
        fn.is_move = True
        self.layer(f0, f1 + 2000, lambda f: fn(min(f, f1)) if f <= f1 else dict(fn(f1), **{'hpL_rx': 0, 'hpR_rx': 0, 'knL': 0.05, 'knR': 0.05, 'ftL': 0, 'ftR': 0, 'shL_rx': 0, 'shR_rx': 0, 'bob': 0, 'hip_rz': 0, 'sp_rz': 0, 'hip_ry': 0, 'sp_rx': 0, 'elL': -0.2, 'elR': -0.2}), fade=0)
        self.layers[-1][2].is_move = True
        return fn

    def sit_cross_legged(self, f0, f1):
        v = {'bob': -self.base_hip + 0.12, 'hpL_rx': -1.45, 'hpR_rx': -1.45, 'hpL_ry': -0.9, 'hpR_ry': 0.9,
             'knL': 2.5, 'knR': 2.5, 'shL_rx': -0.6, 'shR_rx': -0.6, 'elL': -0.9, 'elR': -0.9,
             'shL_ry': -0.35, 'shR_ry': 0.35}
        self.pose(f0, f1, v, fade=0)


def default_anim(ch, f0, f1):
    ch.idle(f0, f1)
    ch.blinks(f0, f1)


# ------------------------------------------------------------------ cast

def tourist(name="tourist"):
    ch = Character(name, height=1.68, head=0.22, skin="#b98262", top="#f2c43a", bottom="#3a5f8c", shoes="#e8e2d6",
                   hair="#2a1a12", hair_style="short", iris="#5b3317", headwear="cap", backpack="#2f8f7a", seed=3,
                   eye_scale=1.05)
    return ch


def guide(name="guide"):
    ch = Character(name, height=1.66, head=0.21, skin="#9c6a4c", top="#86afcf", bottom="#e6dcc6", shoes="#6a3f22",
                   hair="#d8d3cb", hair_style="short", iris="#3d2410", headwear="turban", mustache="#cfc9c0",
                   robe=None, seed=5, sleeves="long", belly=1.25, brow_col="#cfc9c0")
    return ch


def hermit(name="hermit"):
    ch = Character(name, height=1.6, head=0.2, skin="#93664a", top="#e9791f", bottom="#e9791f", shoes="#9c6a46",
                   hair="#eeeae2", hair_style="topknot", iris="#2e1c0c", beard="#eeeae2", robe="#e9791f",
                   seed=7, sleeves="none", build=0.85, brow_col="#eeeae2")
    return ch


def king(name="king"):
    ch = Character(name, height=1.8, head=0.21, skin="#b07f5e", top="#7b1d3a", bottom="#f2e8d0", shoes="#c9962e",
                   hair="#1a0f0a", hair_style="short", iris="#3b2210", headwear="crown", mustache=True,
                   robe="#7b1d3a", seed=11, sleeves="long", belly=1.3, chest_scale=1.05)
    return ch


def princess(name="princess"):
    ch = Character(name, height=1.62, head=0.22, skin="#c99474", top="#d8264f", bottom="#d8264f", shoes="#c9962e",
                   hair="#140c08", hair_style="long", iris="#4a2a10", skirt="#c81f4a", headwear="tiara",
                   female=True, seed=13, sleeves="short", build=0.85, eye_scale=1.12)
    return ch


def maid(name="maid"):
    ch = Character(name, height=1.55, head=0.21, skin="#a8765a", top="#2f7f7a", bottom="#2f7f7a", shoes="#6a3f22",
                   hair="#1a100b", hair_style="bun", iris="#3a210e", skirt="#e7b33a", female=True, seed=17,
                   sleeves="short", build=0.85, eye_scale=1.08)
    return ch


def magician(name="magician"):
    ch = Character(name, height=1.82, head=0.2, skin="#8a7686", top="#2a1838", bottom="#2a1838", shoes="#1a1020",
                   hair="#0d0a10", hair_style="none", iris="#7a2bd6", robe="#2a1838", headwear="hood", beard="#151018",
                   seed=19, sleeves="long", build=0.8, glow_eyes=True)
    return ch


def guard(name="guard"):
    ch = Character(name, height=1.74, head=0.205, skin="#946446", top="#8a8a5a", bottom="#6e6e46", shoes="#1d1d1d",
                   hair="#140c08", hair_style="short", iris="#2e1a0c", headwear="guardcap", mustache=True,
                   seed=23, sleeves="short", belly=1.35)
    return ch


def villager(name, seed, female=None):
    r = random.Random(seed)
    female = r.random() < 0.5 if female is None else female
    tops = ["#e85d3a", "#3a8ee8", "#f0c419", "#7bbf4a", "#b04ac0", "#f28fb0", "#ffffff", "#46b3a6"]
    skins = ["#b98262", "#9c6a4c", "#c99474", "#86583c", "#a8765a"]
    if female:
        return Character(name, height=r.uniform(1.5, 1.65), head=0.21, skin=r.choice(skins), top=r.choice(tops),
                         bottom=r.choice(tops), shoes="#6a3f22", hair="#1a100b", hair_style=r.choice(["long", "bun"]),
                         skirt=r.choice(tops), female=True, seed=seed, build=0.85)
    return Character(name, height=r.uniform(1.6, 1.8), head=0.21, skin=r.choice(skins), top=r.choice(tops),
                     bottom=r.choice(["#3a5f8c", "#2f3a56", "#6b5a44", "#efe6d2"]), shoes="#3a2a1a", hair="#1a100b",
                     hair_style="short", seed=seed, mustache=r.random() < 0.4, sleeves=r.choice(["short", "long"]))


def kid(name, seed):
    r = random.Random(seed)
    tops = ["#e85d3a", "#3a8ee8", "#f0c419", "#7bbf4a", "#f28fb0"]
    return Character(name, height=r.uniform(1.0, 1.2), head=0.2, skin=r.choice(["#c48660", "#d39a72"]),
                     top=r.choice(tops), bottom=r.choice(tops), shoes="#e8e2d6", hair="#1a100b",
                     hair_style="short", seed=seed, eye_scale=1.15)


# ------------------------------------------------------------------ monkey (langur)

class Monkey:
    def __init__(self, name, seed=1, scale=1.0):
        self.name = name
        self.r = random.Random(seed)
        fur = mat_basic("langur_fur", "#b9b2a6", rough=0.9, sheen=0.8, noise=0.3, noise_scale=40, color2="#8e877c",
                        bump=0.3, bump_scale=120)
        face = mat_basic("langur_face", "#1c1614", rough=0.5, sss=0.1)
        self.root = empty(name + "_root")
        self.root.scale = (scale, scale, scale)
        body = sphere(name + "_body", r=0.16, mat=fur, scale=(1.0, 0.85, 1.35))
        body.parent = self.root; body.location = (0, 0, 0.2)
        # haunches
        for sx in (1, -1):
            hc = sphere(name + "_haunch", r=0.11, mat=fur, scale=(0.9, 1.3, 0.8))
            hc.parent = self.root; hc.location = (sx * 0.1, -0.08, 0.08)
            ft = sphere(name + "_foot", r=0.05, mat=face, scale=(0.8, 1.6, 0.5))
            ft.parent = self.root; ft.location = (sx * 0.09, -0.22, 0.02)
            arm = capsule(name + "_arm", r=0.04, length=0.2, mat=fur, anchor='top')
            arm.parent = self.root; arm.location = (sx * 0.13, -0.08, 0.34); arm.rotation_euler = (0.35, 0, 0)
            hd_ = sphere(name + "_hand", r=0.04, mat=face, scale=(1, 1.2, 0.7))
            hd_.parent = self.root; hd_.location = (sx * 0.12, -0.18, 0.08)
        self.neck = empty(name + "_neck", (0, -0.02, 0.42), self.root)
        hd = sphere(name + "_head", r=0.12, mat=fur, scale=(1.0, 0.95, 1.0))
        hd.parent = self.neck; hd.location = (0, 0, 0.08)
        # crest of fur
        cr = sphere(name + "_crest", r=0.13, mat=fur, scale=(1.05, 1.0, 0.8))
        cr.parent = self.neck; cr.location = (0, 0.02, 0.12)
        fc = sphere(name + "_face", r=0.085, mat=face, scale=(1.0, 0.7, 1.05))
        fc.parent = self.neck; fc.location = (0, -0.07, 0.06)
        mz = sphere(name + "_muzzle", r=0.05, mat=face, scale=(1.1, 0.8, 0.8))
        mz.parent = self.neck; mz.location = (0, -0.12, 0.02)
        self.eyes = []
        self.lids = []
        em = mat_eye("#a8741a", name="monkey_eye")
        for sx in (1, -1):
            piv = empty(name + "_ep", (sx * 0.035, -0.125, 0.085), self.neck)
            e = sphere(name + "_eye", r=0.026, mat=em)
            e.parent = piv
            self.eyes.append(e)
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.028)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 0], context='VERTS')
            lid = mesh_from_bm(name + "_lid", bm, face); lid.parent = piv
            self.lids.append(lid)
            br = capsule(name + "_brow", r=0.012, length=0.04, mat=face, anchor='center')
            br.parent = self.neck; br.location = (sx * 0.035, -0.12, 0.12); br.rotation_euler = (0, math.pi / 2, 0)
            ear = sphere(name + "_ear", r=0.03, mat=face, scale=(0.4, 0.8, 1))
            ear.parent = self.neck; ear.location = (sx * 0.12, -0.0, 0.07)
        # tail: bezier curve hanging down
        cu = bpy.data.curves.new(name + "_tailc", 'CURVE'); cu.dimensions = '3D'
        sp = cu.splines.new('BEZIER'); sp.bezier_points.add(3)
        pts = [(0, 0.15, 0.08), (0, 0.3, 0.0), (0.03, 0.32, -0.35), (-0.02, 0.28, -0.75)]
        for bp_, p in zip(sp.bezier_points, pts):
            bp_.co = p; bp_.handle_left_type = bp_.handle_right_type = 'AUTO'
        cu.bevel_depth = 0.025; cu.bevel_resolution = 4; cu.use_fill_caps = True
        tl = bpy.data.objects.new(name + "_tail", cu); link(tl); tl.parent = self.root
        tl.data.materials.append(fur)
        self.tail = tl
        self.tail_pts = sp.bezier_points

    def animate(self, f0, f1, look_targets=None, seed=0):
        r = random.Random(seed)
        # head turns: list of (frame, rz, rx)
        keys = look_targets or [(f0, 0, 0)]
        for fr, rz, rx in keys:
            self.neck.rotation_euler = (rx, 0, rz)
            self.neck.keyframe_insert('rotation_euler', frame=fr)
        # blinks
        f = f0 + r.randint(5, 30)
        while f < f1:
            for d, a in ((-2, -1.2), (0, 0.15), (2, -1.2)):
                for lid in self.lids:
                    lid.rotation_euler = (a, 0, 0)
                    lid.keyframe_insert('rotation_euler', frame=f + d)
            f += r.randint(40, 90)
        for lid in self.lids:
            if not lid.animation_data:
                lid.rotation_euler = (-1.2, 0, 0)
        # tail sway
        p = self.tail_pts[-1]
        base = p.co.copy()
        for fr in range(f0, f1 + 1, 6):
            p.co = base + Vector((0.08 * math.sin(fr / 14 + seed), 0.03 * math.cos(fr / 11), 0))
            p.keyframe_insert('co', frame=fr)
        # breathing
        for fr in range(f0, f1 + 1, 12):
            s = 1 + 0.02 * math.sin(fr / 9 + seed)
            self.root.scale = tuple(self.root.scale[0] * 0 + v for v in (self.root.scale[0], self.root.scale[0], self.root.scale[0]))
