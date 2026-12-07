"""Core helpers: scene reset, render settings, materials, mesh primitives, compositor."""
import bpy, bmesh, math, random
from mathutils import Vector, Euler, Matrix

FPS = 24
RES = (1080, 1920)

# ---------------------------------------------------------------- scene

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = FPS
    sc.render.resolution_x, sc.render.resolution_y = RES
    sc.render.resolution_percentage = 100
    return sc


def setup_render(sc, engine="EEVEE", samples=64, preview=False, motion_blur=True):
    r = sc.render
    if engine == "CYCLES":
        r.engine = 'CYCLES'
        sc.cycles.device = 'CPU'
        sc.cycles.samples = samples
        sc.cycles.use_adaptive_sampling = True
        sc.cycles.adaptive_threshold = 0.03
        sc.cycles.use_denoising = True
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
        sc.cycles.max_bounces = 6
        sc.cycles.diffuse_bounces = 3
        sc.cycles.glossy_bounces = 2
        sc.cycles.transmission_bounces = 4
        sc.cycles.volume_bounces = 0
        sc.cycles.caustics_reflective = False
        sc.cycles.caustics_refractive = False
        sc.cycles.blur_glossy = 1.0
        r.use_persistent_data = True
    else:
        r.engine = 'BLENDER_EEVEE_NEXT'
        ee = sc.eevee
        for path, val in [
            ('taa_render_samples', samples),
            ('use_raytracing', True),
            ('ray_tracing_method', 'SCREEN'),
            ('ray_tracing_options.resolution_scale', '2'),
            ('ray_tracing_options.use_denoise', True),
            ('fast_gi_method', 'GLOBAL_ILLUMINATION'),
            ('fast_gi_resolution', '2'),
            ('fast_gi_step_count', 8),
            ('fast_gi_distance', 6.0),
            ('use_shadows', True),
            ('shadow_ray_count', 2),
            ('shadow_step_count', 8),
            ('shadow_resolution_scale', 1.0),
            ('volumetric_tile_size', '8'),
            ('use_volumetric_shadows', True),
            ('horizon_quality', 0.75),
            ('clamp_surface_indirect', 10.0),
        ]:
            try:
                o = ee
                parts = path.split('.')
                for pp in parts[:-1]: o = getattr(o, pp)
                setattr(o, parts[-1], val)
            except Exception as ex:
                print('eevee setting skipped', path, ex)
    r.use_motion_blur = motion_blur
    r.motion_blur_shutter = 0.5
    r.film_transparent = False
    r.filter_size = 1.2
    vs = sc.view_settings
    vs.view_transform = 'AgX'
    try:
        vs.look = 'AgX - Medium High Contrast'
    except Exception:
        pass
    vs.exposure = 0.0
    vs.gamma = 1.0
    sc.view_layers[0].use_pass_mist = True
    sc.view_layers[0].use_pass_z = True
    if preview:
        r.resolution_percentage = 25
        if engine == "CYCLES":
            sc.cycles.samples = 8
        else:
            sc.eevee.taa_render_samples = 4
        r.use_motion_blur = False


# ---------------------------------------------------------------- materials

_MATS = {}

def hexcol(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (c[0], c[1], c[2], a)


def _new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links


def mat_basic(name, color, rough=0.5, metal=0.0, sss=0.0, sss_radius=(1.0, 0.4, 0.25), sheen=0.0,
              coat=0.0, emission=None, emission_strength=0.0, spec=0.5, alpha=1.0, noise=0.0,
              noise_scale=4.0, color2=None, bump=0.0, bump_scale=8.0):
    key = name
    if key in _MATS:
        return _MATS[key]
    m, n, l = _new_mat(name)
    p = n["Principled BSDF"]
    col = hexcol(color) if isinstance(color, str) else color
    p.inputs["Base Color"].default_value = col
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Specular IOR Level"].default_value = spec
    if sss > 0:
        p.inputs["Subsurface Weight"].default_value = sss
        p.inputs["Subsurface Radius"].default_value = sss_radius
        p.inputs["Subsurface Scale"].default_value = 0.05
    if sheen > 0:
        p.inputs["Sheen Weight"].default_value = sheen
        p.inputs["Sheen Roughness"].default_value = 0.4
    if coat > 0:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = 0.08
    if emission is not None:
        p.inputs["Emission Color"].default_value = hexcol(emission) if isinstance(emission, str) else emission
        p.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        p.inputs["Alpha"].default_value = alpha
        m.surface_render_method = 'BLENDED' if hasattr(m, 'surface_render_method') else None
    if noise > 0 or color2 is not None:
        tc = n.new("ShaderNodeTexCoord")
        nz = n.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = noise_scale
        nz.inputs["Detail"].default_value = 6
        nz.inputs["Roughness"].default_value = 0.6
        l.new(tc.outputs["Object"], nz.inputs["Vector"])
        ramp = n.new("ShaderNodeValToRGB")
        c2 = hexcol(color2) if isinstance(color2, str) else (color2 or tuple(x * (1 - noise) for x in col[:3]) + (1,))
        ramp.color_ramp.elements[0].color = c2
        ramp.color_ramp.elements[1].color = col
        ramp.color_ramp.elements[0].position = 0.35
        ramp.color_ramp.elements[1].position = 0.65
        l.new(nz.outputs["Fac"], ramp.inputs["Fac"])
        l.new(ramp.outputs["Color"], p.inputs["Base Color"])
        if bump > 0:
            b = n.new("ShaderNodeBump")
            b.inputs["Strength"].default_value = bump
            nz2 = n.new("ShaderNodeTexNoise")
            nz2.inputs["Scale"].default_value = bump_scale
            nz2.inputs["Detail"].default_value = 4
            l.new(tc.outputs["Object"], nz2.inputs["Vector"])
            l.new(nz2.outputs["Fac"], b.inputs["Height"])
            l.new(b.outputs["Normal"], p.inputs["Normal"])
    _MATS[key] = m
    return m


def mat_stone(name="sandstone", base="#d9a46c", dark="#a8703f", brick=True, scale=1.0, mortar="#c08a58",
              rough=0.85, bump=0.35):
    """Warm stylized sandstone with optional masonry pattern (object coords, so stable while animating)."""
    if name in _MATS:
        return _MATS[name]
    m, n, l = _new_mat(name)
    p = n["Principled BSDF"]
    p.inputs["Roughness"].default_value = rough
    p.inputs["Specular IOR Level"].default_value = 0.35
    tc = n.new("ShaderNodeTexCoord")
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    l.new(tc.outputs["Object"], mp.inputs["Vector"])
    # large scale colour variation
    nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.6; nz.inputs["Detail"].default_value = 3
    l.new(mp.outputs["Vector"], nz.inputs["Vector"])
    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = hexcol(dark)
    ramp.color_ramp.elements[1].color = hexcol(base)
    ramp.color_ramp.elements[0].position = 0.3
    ramp.color_ramp.elements[1].position = 0.7
    l.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    # fine grain
    nz2 = n.new("ShaderNodeTexNoise"); nz2.inputs["Scale"].default_value = 14; nz2.inputs["Detail"].default_value = 8
    l.new(mp.outputs["Vector"], nz2.inputs["Vector"])
    mix = n.new("ShaderNodeMix"); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mix.inputs["Factor"].default_value = 0.25
    l.new(ramp.outputs["Color"], mix.inputs[6])
    l.new(nz2.outputs["Color"], mix.inputs[7])
    col_out = mix.outputs[2]
    bmp = n.new("ShaderNodeBump"); bmp.inputs["Strength"].default_value = bump; bmp.inputs["Distance"].default_value = 0.05
    if brick:
        br = n.new("ShaderNodeTexBrick")
        br.inputs["Scale"].default_value = 0.85
        br.inputs["Mortar Size"].default_value = 0.03
        br.inputs["Mortar Smooth"].default_value = 0.6
        br.inputs["Bias"].default_value = 0.0
        br.inputs["Brick Width"].default_value = 0.9
        br.inputs["Row Height"].default_value = 0.42
        br.offset = 0.5
        br.inputs["Color1"].default_value = (1, 1, 1, 1)
        br.inputs["Color2"].default_value = (0.9, 0.88, 0.86, 1)
        br.inputs["Mortar"].default_value = hexcol(mortar)
        # use a mix of xz and yz projections: blend via geometry normal
        sep = n.new("ShaderNodeSeparateXYZ"); l.new(mp.outputs["Vector"], sep.inputs[0])
        geo = n.new("ShaderNodeNewGeometry")
        nsep = n.new("ShaderNodeSeparateXYZ"); l.new(geo.outputs["Normal"], nsep.inputs[0])
        absx = n.new("ShaderNodeMath"); absx.operation = 'ABSOLUTE'; l.new(nsep.outputs[0], absx.inputs[0])
        gt = n.new("ShaderNodeMath"); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.7; l.new(absx.outputs[0], gt.inputs[0])
        # horizontal coordinate = x (faces facing y) or y (faces facing x)
        hmix = n.new("ShaderNodeMix"); hmix.data_type = 'FLOAT'
        l.new(gt.outputs[0], hmix.inputs["Factor"])
        l.new(sep.outputs[0], hmix.inputs[2]); l.new(sep.outputs[1], hmix.inputs[3])
        # floors / tops (normal mostly Z): use (x, y) instead of (h, z)
        absz = n.new("ShaderNodeMath"); absz.operation = 'ABSOLUTE'; l.new(nsep.outputs[2], absz.inputs[0])
        gtz = n.new("ShaderNodeMath"); gtz.operation = 'GREATER_THAN'; gtz.inputs[1].default_value = 0.7; l.new(absz.outputs[0], gtz.inputs[0])
        hmix2 = n.new("ShaderNodeMix"); hmix2.data_type = 'FLOAT'
        l.new(gtz.outputs[0], hmix2.inputs["Factor"]); l.new(hmix.outputs[0], hmix2.inputs[2]); l.new(sep.outputs[0], hmix2.inputs[3])
        vmix = n.new("ShaderNodeMix"); vmix.data_type = 'FLOAT'
        l.new(gtz.outputs[0], vmix.inputs["Factor"]); l.new(sep.outputs[2], vmix.inputs[2]); l.new(sep.outputs[1], vmix.inputs[3])
        comb = n.new("ShaderNodeCombineXYZ")
        l.new(hmix2.outputs[0], comb.inputs[0]); l.new(vmix.outputs[0], comb.inputs[1])
        l.new(comb.outputs[0], br.inputs["Vector"])
        mix2 = n.new("ShaderNodeMix"); mix2.data_type = 'RGBA'; mix2.blend_type = 'MULTIPLY'
        mix2.inputs["Factor"].default_value = 1.0
        l.new(col_out, mix2.inputs[6]); l.new(br.outputs["Color"], mix2.inputs[7])
        col_out = mix2.outputs[2]
        # bump: mortar lines recessed + grain
        add = n.new("ShaderNodeMath"); add.operation = 'MULTIPLY_ADD'
        l.new(br.outputs["Fac"], add.inputs[0]); add.inputs[1].default_value = -1.0
        l.new(nz2.outputs["Fac"], add.inputs[2])
        l.new(add.outputs[0], bmp.inputs["Height"])
    else:
        l.new(nz2.outputs["Fac"], bmp.inputs["Height"])
    l.new(col_out, p.inputs["Base Color"])
    l.new(bmp.outputs["Normal"], p.inputs["Normal"])
    _MATS[name] = m
    return m


def mat_terrain(name="terrain", grass="#8f9a4e", dirt="#c29466", rock="#a88a6c", dry="#b9a466"):
    if name in _MATS:
        return _MATS[name]
    m, n, l = _new_mat(name)
    p = n["Principled BSDF"]
    p.inputs["Roughness"].default_value = 0.95
    p.inputs["Specular IOR Level"].default_value = 0.2
    tc = n.new("ShaderNodeTexCoord")
    nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.035; nz.inputs["Detail"].default_value = 6
    l.new(tc.outputs["Object"], nz.inputs["Vector"])
    ramp = n.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els[0].position = 0.36; els[0].color = hexcol(dirt)
    els[1].position = 0.62; els[1].color = hexcol(grass)
    e = els.new(0.5); e.color = hexcol(dry)
    l.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    # slope -> rock
    geo = n.new("ShaderNodeNewGeometry")
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(geo.outputs["Normal"], sep.inputs[0])
    sm = n.new("ShaderNodeMapRange"); sm.inputs[1].default_value = 0.75; sm.inputs[2].default_value = 0.88
    l.new(sep.outputs[2], sm.inputs[0])
    mix = n.new("ShaderNodeMix"); mix.data_type = 'RGBA'
    mix.inputs[6].default_value = hexcol(rock)
    l.new(sm.outputs[0], mix.inputs["Factor"])
    l.new(ramp.outputs["Color"], mix.inputs[7])
    nz2 = n.new("ShaderNodeTexNoise"); nz2.inputs["Scale"].default_value = 2.0; nz2.inputs["Detail"].default_value = 8
    l.new(tc.outputs["Object"], nz2.inputs["Vector"])
    mix2 = n.new("ShaderNodeMix"); mix2.data_type = 'RGBA'; mix2.blend_type = 'OVERLAY'
    mix2.inputs["Factor"].default_value = 0.35
    l.new(mix.outputs[2], mix2.inputs[6]); l.new(nz2.outputs["Color"], mix2.inputs[7])
    l.new(mix2.outputs[2], p.inputs["Base Color"])
    b = n.new("ShaderNodeBump"); b.inputs["Strength"].default_value = 0.3
    l.new(nz2.outputs["Fac"], b.inputs["Height"]); l.new(b.outputs["Normal"], p.inputs["Normal"])
    _MATS[name] = m
    return m


def mat_emit(name, color, strength=5.0):
    if name in _MATS:
        return _MATS[name]
    m, n, l = _new_mat(name)
    n.remove(n["Principled BSDF"])
    e = n.new("ShaderNodeEmission")
    e.inputs[0].default_value = hexcol(color) if isinstance(color, str) else color
    e.inputs[1].default_value = strength
    l.new(e.outputs[0], n["Material Output"].inputs[0])
    _MATS[name] = m
    return m


def mat_glow_fade(name, color, strength=6.0, alpha=1.0):
    """Emission mixed with transparency; alpha controllable via the 'Mix' node factor (animatable)."""
    if name in _MATS:
        return _MATS[name]
    m, n, l = _new_mat(name)
    n.remove(n["Principled BSDF"])
    e = n.new("ShaderNodeEmission")
    e.inputs[0].default_value = hexcol(color) if isinstance(color, str) else color
    e.inputs[1].default_value = strength
    t = n.new("ShaderNodeBsdfTransparent")
    mx = n.new("ShaderNodeMixShader"); mx.name = "Fade"
    mx.inputs[0].default_value = alpha
    l.new(t.outputs[0], mx.inputs[1]); l.new(e.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n["Material Output"].inputs[0])
    if hasattr(m, 'surface_render_method'):
        m.surface_render_method = 'BLENDED'
    _MATS[name] = m
    return m


def mat_fade_diffuse(name, color, alpha=1.0, rough=0.9):
    """Soft cartoon dust/smoke puff: principled mixed with transparency, fade animatable."""
    if name in _MATS:
        return _MATS[name]
    m, n, l = _new_mat(name)
    n.remove(n["Principled BSDF"])
    col = hexcol(color) if isinstance(color, str) else color
    p = n.new("ShaderNodeBsdfDiffuse")
    p.inputs["Color"].default_value = col
    # a little self-light so puffs read as soft, airy cartoon dust rather than solid balls
    em = n.new("ShaderNodeEmission"); em.inputs[0].default_value = col; em.inputs[1].default_value = 0.25
    add = n.new("ShaderNodeAddShader"); l.new(p.outputs[0], add.inputs[0]); l.new(em.outputs[0], add.inputs[1])
    # soft edges: opacity falls off toward the silhouette
    lw = n.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.5
    inv = n.new("ShaderNodeMath"); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    l.new(lw.outputs["Facing"], inv.inputs[1])
    pw = n.new("ShaderNodeMath"); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.5
    l.new(inv.outputs[0], pw.inputs[0])
    fd = n.new("ShaderNodeMath"); fd.operation = 'MULTIPLY'; fd.name = "Fade"
    fd.inputs[0].default_value = alpha
    l.new(pw.outputs[0], fd.inputs[1])
    t = n.new("ShaderNodeBsdfTransparent")
    mx = n.new("ShaderNodeMixShader")
    l.new(fd.outputs[0], mx.inputs[0])
    l.new(t.outputs[0], mx.inputs[1]); l.new(add.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n["Material Output"].inputs[0])
    if hasattr(m, 'surface_render_method'):
        m.surface_render_method = 'BLENDED'
    _MATS[name] = m
    return m


def key_fade(mat, frames_vals):
    node = mat.node_tree.nodes["Fade"]
    for f, v in frames_vals:
        node.inputs[0].default_value = v
        node.inputs[0].keyframe_insert("default_value", frame=f)


def key_emission(mat, frames_vals, node_name=None):
    n = mat.node_tree.nodes
    node = n.get("Emission") or n.get("Principled BSDF")
    sock = node.inputs["Strength"] if node.type == 'EMISSION' else node.inputs["Emission Strength"]
    for f, v in frames_vals:
        sock.default_value = v
        sock.keyframe_insert("default_value", frame=f)


# ---------------------------------------------------------------- mesh helpers

def link(obj, coll=None):
    (coll or bpy.context.scene.collection).objects.link(obj)
    return obj


def mesh_from_bm(name, bm, mat=None, smooth=True, coll=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    link(ob, coll)
    if mat is not None:
        ob.data.materials.append(mat)
    return ob


def set_mat(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    return ob


def add_subsurf(ob, levels=2, render=None):
    m = ob.modifiers.new("Subsurf", 'SUBSURF')
    m.levels = levels
    m.render_levels = render if render is not None else levels
    return m


def add_bevel(ob, width=0.04, segments=3, limit='ANGLE'):
    m = ob.modifiers.new("Bevel", 'BEVEL')
    m.width = width
    m.segments = segments
    m.limit_method = limit
    m.harden_normals = False
    ob.data.shade_smooth() if hasattr(ob.data, 'shade_smooth') else None
    try:
        ob.data.set_sharp_from_angle(angle=math.radians(40))
    except Exception:
        pass
    return m


def box(name, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.03, seg=3, coll=None, origin_bottom=True):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
        if origin_bottom:
            v.co.z += size[2] / 2
    ob = mesh_from_bm(name, bm, mat, smooth=False, coll=coll)
    ob.location = loc
    ob.rotation_euler = rot
    if bevel > 0:
        add_bevel(ob, min(bevel, min(size) * 0.45), seg)
    return ob


def sphere(name, r=1.0, loc=(0, 0, 0), scale=(1, 1, 1), mat=None, seg=32, rings=16, coll=None, subsurf=0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    ob = mesh_from_bm(name, bm, mat, smooth=True, coll=coll)
    ob.location = loc
    ob.scale = scale
    if subsurf:
        add_subsurf(ob, subsurf)
    return ob


def capsule(name, r=0.1, length=0.5, loc=(0, 0, 0), mat=None, taper=1.0, seg=24, rings=12, coll=None,
            anchor='bottom', squash=(1, 1)):
    """Capsule along +Z. anchor='bottom' puts the origin at the bottom cap tip; 'center' in the middle; 'top' at top."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    half = length / 2
    for v in bm.verts:
        z = v.co.z
        v.co.z = z + half if z > 0 else z - half
        t = (v.co.z + half + r) / (length + 2 * r)
        s = 1.0 + (taper - 1.0) * t
        v.co.x *= s * squash[0]
        v.co.y *= s * squash[1]
        if anchor == 'bottom':
            v.co.z += half + r
        elif anchor == 'top':
            v.co.z -= half + r
    ob = mesh_from_bm(name, bm, mat, smooth=True, coll=coll)
    ob.location = loc
    return ob


def cylinder(name, r=1.0, depth=1.0, loc=(0, 0, 0), mat=None, verts=32, coll=None, bevel=0.0, r2=None, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=r,
                          radius2=r if r2 is None else r2, depth=depth)
    for v in bm.verts:
        v.co.z += depth / 2
    ob = mesh_from_bm(name, bm, mat, smooth=True, coll=coll)
    ob.location = loc
    ob.rotation_euler = rot
    if bevel > 0:
        add_bevel(ob, bevel, 3)
    return ob


def torus(name, R=1.0, r=0.1, loc=(0, 0, 0), mat=None, coll=None, rot=(0, 0, 0), maj=48, mino=12):
    bm = bmesh.new()
    for i in range(maj):
        a = 2 * math.pi * i / maj
        for j in range(mino):
            b = 2 * math.pi * j / mino
            x = (R + r * math.cos(b)) * math.cos(a)
            y = (R + r * math.cos(b)) * math.sin(a)
            z = r * math.sin(b)
            bm.verts.new((x, y, z))
    bm.verts.ensure_lookup_table()
    for i in range(maj):
        for j in range(mino):
            a = i * mino + j
            b = ((i + 1) % maj) * mino + j
            c = ((i + 1) % maj) * mino + (j + 1) % mino
            d = i * mino + (j + 1) % mino
            bm.faces.new((bm.verts[a], bm.verts[b], bm.verts[c], bm.verts[d]))
    ob = mesh_from_bm(name, bm, mat, coll=coll)
    ob.location = loc; ob.rotation_euler = rot
    return ob


def lathe(name, profile, segs=48, mat=None, loc=(0, 0, 0), coll=None, ribs=0, rib_amp=0.0, smooth=True):
    """Revolve a list of (radius, z) points around Z. Optional vertical ribs (shikhara style)."""
    bm = bmesh.new()
    rings = []
    for (rad, z) in profile:
        ring = []
        for i in range(segs):
            a = 2 * math.pi * i / segs
            rr = rad * (1 + rib_amp * (abs(math.cos(a * ribs / 2)) ** 0.5 - 0.5) * 2) if ribs else rad
            ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(segs):
            bm.faces.new((rings[k][i], rings[k][(i + 1) % segs], rings[k + 1][(i + 1) % segs], rings[k + 1][i]))
    if profile[0][0] > 1e-4:
        bm.faces.new(list(reversed(rings[0])))
    if profile[-1][0] > 1e-4:
        bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mesh_from_bm(name, bm, mat, smooth=smooth, coll=coll)
    ob.location = loc
    return ob


def boolean_cut(ob, cutter, apply=True):
    m = ob.modifiers.new("Bool", 'BOOLEAN')
    m.operation = 'DIFFERENCE'
    m.object = cutter
    m.solver = 'EXACT'
    if apply:
        # boolean before bevel: move to top
        while ob.modifiers[0].name != m.name:
            bpy.context.view_layer.objects.active = ob
            bpy.ops.object.modifier_move_up(modifier=m.name)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier=m.name)
    return m


def arch_cutter(name, w, h, depth, loc, rot_z=0.0, pointed=True):
    """Cutter shaped like an (optionally pointed) arch opening: base at loc z, total height h."""
    bm = bmesh.new()
    spring = h - w * (0.75 if pointed else 0.5)
    pts = [(-w / 2, 0), (w / 2, 0), (w / 2, spring)]
    n = 14
    if pointed:
        R = w * 0.8
        # right arc: centre at (w/2-R, spring)
        cx = w / 2 - R
        apex = math.sqrt(max(R * R - cx * cx, 0))
        a_end = math.atan2(apex, -cx)
        for i in range(1, n + 1):
            a = a_end * i / n
            pts.append((cx + R * math.cos(a), spring + R * math.sin(a)))
        for i in range(n - 1, -1, -1):
            a = a_end * i / n
            pts.append((-(cx + R * math.cos(a)), spring + R * math.sin(a)))
    else:
        for i in range(1, n):
            a = math.pi * i / n
            pts.append((w / 2 * math.cos(a), spring + w / 2 * math.sin(a)))
        pts.append((-w / 2, spring))
    front = [bm.verts.new((x, -depth / 2, z)) for x, z in pts]
    back = [bm.verts.new((x, depth / 2, z)) for x, z in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    N = len(pts)
    for i in range(N):
        bm.faces.new((front[i], back[i], back[(i + 1) % N], front[(i + 1) % N]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mesh_from_bm(name, bm, None, smooth=False)
    ob.location = loc
    ob.rotation_euler = (0, 0, rot_z)
    return ob


def delete(ob):
    bpy.data.objects.remove(ob, do_unlink=True)


def join(objs, name=None):
    """Apply modifiers and join meshes into one object (for performance)."""
    objs = [o for o in objs if o is not None]
    if not objs:
        return None
    deps = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    mats = []
    for o in objs:
        ev = o.evaluated_get(deps)
        me = bpy.data.meshes.new_from_object(ev)
        me.transform(o.matrix_world)
        # remap material indices
        local = []
        for ms in o.data.materials:
            if ms not in mats:
                mats.append(ms)
            local.append(mats.index(ms))
        for p in me.polygons:
            p.material_index = local[p.material_index] if local else 0
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    for o in objs:
        delete(o)
    me = bpy.data.meshes.new(name or "joined")
    bm.to_mesh(me); bm.free()
    for ms in mats:
        me.materials.append(ms)
    ob = bpy.data.objects.new(name or "joined", me)
    link(ob)
    return ob


def empty(name, loc=(0, 0, 0), parent=None, rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    link(e)
    e.empty_display_size = 0.2
    e.location = loc
    e.rotation_euler = rot
    if parent:
        e.parent = parent
    return e


def parent_keep(child, parent):
    mw = child.matrix_world.copy()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    return child


def text_obj(name, body, size=0.3, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), mat=None, align='CENTER', extrude=0.005,
             font=None, spacing=1.0, coll=None, bevel=0.0):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = align
    cu.align_y = 'CENTER'
    cu.extrude = extrude
    cu.bevel_depth = bevel
    cu.space_line = spacing
    if font:
        try:
            cu.font = bpy.data.fonts.load(font, check_existing=True)
        except Exception:
            pass
    ob = bpy.data.objects.new(name, cu)
    link(ob, coll)
    ob.location = loc
    ob.rotation_euler = rot
    if mat:
        ob.data.materials.append(mat)
    return ob


# ---------------------------------------------------------------- keyframe helpers

def kf(ob, path, frame, value, interp=None, index=-1):
    setattr_path(ob, path, value)
    ob.keyframe_insert(path, frame=frame, index=index)
    if interp:
        set_last_interp(ob, path, interp)


def setattr_path(ob, path, value):
    if path in ("location", "rotation_euler", "scale"):
        setattr(ob, path, value)
    else:
        setattr(ob, path, value)


def set_last_interp(ob, path, interp):
    ad = ob.animation_data
    if not ad or not ad.action:
        return
    for fc in _fcurves(ad.action):
        if fc.data_path == path:
            for k in fc.keyframe_points:
                k.interpolation = interp


def _fcurves(action):
    # Blender 4.4+ slotted actions keep fcurves in layers; 4.5 still exposes action.fcurves for legacy
    try:
        return list(action.fcurves)
    except Exception:
        out = []
        for layer in action.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    out.extend(cb.fcurves)
        return out


def all_linear(ob):
    if ob.animation_data and ob.animation_data.action:
        for fc in _fcurves(ob.animation_data.action):
            for k in fc.keyframe_points:
                k.interpolation = 'LINEAR'


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def smoother(t):
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (t * 6 - 15) + 10)


def lerp(a, b, t):
    return a + (b - a) * t


def vlerp(a, b, t):
    return tuple(lerp(x, y, t) for x, y in zip(a, b))


# ---------------------------------------------------------------- camera & light

def camera(name="Cam", lens=35, sensor=36):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_width = sensor
    cd.sensor_height = sensor * 16 / 9 * 0.5625 * 1.0  # vertical sensor 36mm
    cd.sensor_height = 36
    cd.clip_start = 0.05
    cd.clip_end = 3000
    ob = bpy.data.objects.new(name, cd)
    link(ob)
    bpy.context.scene.camera = ob
    return ob


def look_at_rot(cam_loc, target, roll=0.0):
    d = Vector(target) - Vector(cam_loc)
    q = d.to_track_quat('-Z', 'Y')
    e = q.to_euler()
    if roll:
        e.rotate_axis('Z', roll) if False else None
        m = q.to_matrix() @ Matrix.Rotation(roll, 3, 'Z')
        e = m.to_euler()
    return e


def animate_camera(cam, keys, focus=None, fstop=None, frame_offset=0):
    """keys: list of (frame, cam_loc, target, lens[, roll]). Smooth (bezier auto-clamped) interpolation.
    Camera aimed via rotation computed per key; for long moves, intermediate keys are generated per 4 frames
    using smootherstep between keys so the look-at stays stable."""
    sc = bpy.context.scene
    dense = []
    for i in range(len(keys) - 1):
        f0, l0, t0, lens0 = keys[i][:4]
        r0 = keys[i][4] if len(keys[i]) > 4 else 0.0
        f1, l1, t1, lens1 = keys[i + 1][:4]
        r1 = keys[i + 1][4] if len(keys[i + 1]) > 4 else 0.0
        steps = max(1, int(f1 - f0))
        for s in range(steps):
            t = s / steps
            u = smoother(t) if keys[i][-1] != 'linear' else t
            dense.append((f0 + s, vlerp(l0, l1, u), vlerp(t0, t1, u), lerp(lens0, lens1, u), lerp(r0, r1, u)))
    last = keys[-1]
    dense.append((last[0], last[1], last[2], last[3], last[4] if len(last) > 4 and not isinstance(last[4], str) else 0.0))
    prev = None
    for f, loc, tgt, lens, roll in dense:
        cam.location = loc
        e = look_at_rot(loc, tgt, roll)
        if prev is not None:
            e.make_compatible(prev)
        prev = e.copy()
        cam.rotation_euler = e
        cam.keyframe_insert("location", frame=f + frame_offset)
        cam.keyframe_insert("rotation_euler", frame=f + frame_offset)
        cam.data.lens = lens
        cam.data.keyframe_insert("lens", frame=f + frame_offset)
        if focus is None:
            cam.data.dof.focus_distance = (Vector(tgt) - Vector(loc)).length
            cam.data.dof.keyframe_insert("focus_distance", frame=f + frame_offset)
    cam.data.dof.use_dof = fstop is not None
    if fstop:
        cam.data.dof.aperture_fstop = fstop
        cam.data.dof.aperture_blades = 7
    if focus is not None:
        cam.data.dof.focus_object = focus
    for o in (cam, cam.data):
        if o.animation_data and o.animation_data.action:
            for fc in _fcurves(o.animation_data.action):
                for k in fc.keyframe_points:
                    k.interpolation = 'LINEAR'


def add_camera_shake(cam, amp=0.004, freq=0.6, seed=1):
    """Gentle handheld breathing via noise modifiers on rotation."""
    ad = cam.animation_data
    if not ad or not ad.action:
        return
    for fc in _fcurves(ad.action):
        if fc.data_path == "rotation_euler":
            m = fc.modifiers.new('NOISE')
            m.scale = 40 / freq
            m.strength = amp * 4
            m.phase = seed * 7 + fc.array_index * 13


def sun(name="Sun", elevation=25, azimuth=200, energy=4.0, color="#fff1dc", angle=2.0):
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy = energy
    ld.color = hexcol(color)[:3]
    ld.angle = math.radians(angle)
    try:
        ld.use_shadow_jitter = False
    except Exception:
        pass
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    set_sun_dir(ob, elevation, azimuth)
    return ob


def set_sun_dir(ob, elevation, azimuth):
    """azimuth: compass degrees the sun is *in* (0 = +Y north, 90 = +X east)."""
    el = math.radians(elevation)
    az = math.radians(azimuth)
    d = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))  # direction towards sun
    ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()


def sun_vector(elevation, azimuth):
    el = math.radians(elevation)
    az = math.radians(azimuth)
    return Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))


def area_light(name, loc, target, energy=500, size=3.0, color="#ffffff", shape='DISK'):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.size = size
    ld.shape = shape
    ld.color = hexcol(color)[:3]
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    ob.rotation_euler = look_at_rot(loc, target)
    return ob


def point_light(name, loc, energy=100, color="#ffb060", radius=0.1):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = energy
    ld.color = hexcol(color)[:3]
    ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    return ob


# ---------------------------------------------------------------- world

def world_sky(elevation=25, azimuth=200, strength=1.0, tint=None, air=1.0, dust=1.5, ozone=1.0, sun_disc=True,
              sun_size=2.0, sun_intensity=0.6, night=False, night_color="#1a2340",
              cam_sky=("#f6d7ae", "#bcd6ea", "#4f8fd6", "#ffd49a"), cam_strength=1.0, glow_amt=0.6, disc_strength=0.0,
              ambient=None):
    sc = bpy.context.scene
    w = bpy.data.worlds.new("World")
    sc.world = w
    w.use_nodes = True
    n = w.node_tree.nodes; l = w.node_tree.links
    bg = n["Background"]
    if night:
        bg.inputs[0].default_value = hexcol(night_color)
        bg.inputs[1].default_value = strength
        # gradient sky: darker zenith
        tc = n.new("ShaderNodeTexCoord")
        sep = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Generated"], sep.inputs[0])
        gr = n.new("ShaderNodeTexGradient")
        geo = n.new("ShaderNodeNewGeometry")
        ramp = n.new("ShaderNodeValToRGB")
        sep2 = n.new("ShaderNodeSeparateXYZ"); l.new(geo.outputs["Incoming"], sep2.inputs[0])
        neg = n.new("ShaderNodeMath"); neg.operation = 'MULTIPLY'; neg.inputs[1].default_value = -1
        l.new(sep2.outputs[2], neg.inputs[0])
        ramp.color_ramp.elements[0].color = hexcol(tint or "#3a4a7a")
        ramp.color_ramp.elements[1].color = hexcol(night_color)
        ramp.color_ramp.elements[1].position = 0.45
        l.new(neg.outputs[0], ramp.inputs[0])
        l.new(ramp.outputs[0], bg.inputs[0])
        return w
    sky = n.new("ShaderNodeTexSky")
    sky.sky_type = 'NISHITA'
    sky.sun_disc = sun_disc
    sky.sun_size = math.radians(sun_size)
    sky.sun_intensity = sun_intensity
    sky.sun_elevation = math.radians(elevation)
    sky.sun_rotation = math.radians(azimuth)
    sky.altitude = 300
    sky.air_density = air
    sky.dust_density = dust
    sky.ozone_density = ozone
    sky.name = "Sky"
    if tint:
        mix = n.new("ShaderNodeMix"); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs["Factor"].default_value = 1.0
        mix.inputs[7].default_value = hexcol(tint)
        l.new(sky.outputs[0], mix.inputs[6]); l.new(mix.outputs[2], bg.inputs[0])
    else:
        l.new(sky.outputs[0], bg.inputs[0])
    if ambient:
        # constant ambient fill (night / dusk), independent of the physical sky
        src = bg.inputs[0].links[0].from_socket
        am = n.new("ShaderNodeMix"); am.data_type = 'RGBA'; am.blend_type = 'ADD'
        am.inputs["Factor"].default_value = ambient[1] / max(strength, 1e-4)
        l.new(src, am.inputs[6]); am.inputs[7].default_value = hexcol(ambient[0])
        l.new(am.outputs[2], bg.inputs[0])
    bg.inputs[1].default_value = strength
    bg.name = "BG"
    if cam_sky:
        # stylised gradient sky for camera rays
        tc = n.new("ShaderNodeTexCoord")
        nm = n.new("ShaderNodeVectorMath"); nm.operation = 'NORMALIZE'
        l.new(tc.outputs["Generated"], nm.inputs[0])
        sep = n.new("ShaderNodeSeparateXYZ"); l.new(nm.outputs[0], sep.inputs[0])
        ramp = n.new("ShaderNodeValToRGB"); ramp.name = "SkyRamp"
        e = ramp.color_ramp.elements
        e[0].position = 0.0; e[0].color = hexcol(cam_sky[0])
        e[1].position = 0.55; e[1].color = hexcol(cam_sky[2])
        em = e.new(0.12); em.color = hexcol(cam_sky[1])
        l.new(sep.outputs[2], ramp.inputs[0])
        # sun glow
        dot = n.new("ShaderNodeVectorMath"); dot.operation = 'DOT_PRODUCT'
        sv = sun_vector(elevation, azimuth)
        dot.inputs[1].default_value = (sv.x, sv.y, sv.z)
        dot.name = "SunDot"
        l.new(nm.outputs[0], dot.inputs[0])
        pw = n.new("ShaderNodeMath"); pw.operation = 'POWER'; pw.inputs[1].default_value = 12.0
        cl = n.new("ShaderNodeMath"); cl.operation = 'MAXIMUM'; cl.inputs[1].default_value = 0.0
        l.new(dot.outputs["Value"], cl.inputs[0]); l.new(cl.outputs[0], pw.inputs[0])
        glow = n.new("ShaderNodeMix"); glow.data_type = 'RGBA'; glow.blend_type = 'ADD'
        glw = n.new("ShaderNodeMath"); glw.operation = 'MULTIPLY'; glw.inputs[1].default_value = glow_amt
        l.new(pw.outputs[0], glw.inputs[0])
        l.new(glw.outputs[0], glow.inputs["Factor"])
        l.new(ramp.outputs[0], glow.inputs[6]); glow.inputs[7].default_value = hexcol(cam_sky[3] if len(cam_sky) > 3 else "#ffd49a")
        # sun disc
        disc = n.new("ShaderNodeMath"); disc.operation = 'GREATER_THAN'; disc.inputs[1].default_value = math.cos(math.radians(sun_size * 1.6))
        l.new(dot.outputs["Value"], disc.inputs[0])
        dmul = n.new("ShaderNodeMath"); dmul.operation = 'MULTIPLY'; dmul.inputs[1].default_value = disc_strength
        l.new(disc.outputs[0], dmul.inputs[0])
        dmix = n.new("ShaderNodeMix"); dmix.data_type = 'RGBA'; dmix.blend_type = 'ADD'
        l.new(dmul.outputs[0], dmix.inputs["Factor"])
        l.new(glow.outputs[2], dmix.inputs[6]); dmix.inputs[7].default_value = hexcol("#fff3d6")
        bg2 = n.new("ShaderNodeBackground"); bg2.name = "CamBG"
        bg2.inputs[1].default_value = cam_strength
        l.new(dmix.outputs[2], bg2.inputs[0])
        lp = n.new("ShaderNodeLightPath")
        ms = n.new("ShaderNodeMixShader")
        l.new(lp.outputs["Is Camera Ray"], ms.inputs[0])
        l.new(bg.outputs[0], ms.inputs[1]); l.new(bg2.outputs[0], ms.inputs[2])
        l.new(ms.outputs[0], n["World Output"].inputs[0])
    return w


def key_sky(w, frame, elevation=None, azimuth=None, strength=None):
    n = w.node_tree.nodes
    sky = n.get("Sky")
    if sky and elevation is not None:
        sky.sun_elevation = math.radians(elevation)
        sky.keyframe_insert("sun_elevation", frame=frame)
    if sky and azimuth is not None:
        sky.sun_rotation = math.radians(azimuth)
        sky.keyframe_insert("sun_rotation", frame=frame)
    if strength is not None:
        bg = n.get("BG") or n["Background"]
        bg.inputs[1].default_value = strength
        bg.inputs[1].keyframe_insert("default_value", frame=frame)


def key_sun(sun_ob, frame, elevation, azimuth, energy=None, color=None):
    set_sun_dir(sun_ob, elevation, azimuth)
    sun_ob.keyframe_insert("rotation_euler", frame=frame)
    if energy is not None:
        sun_ob.data.energy = energy
        sun_ob.data.keyframe_insert("energy", frame=frame)
    if color is not None:
        sun_ob.data.color = hexcol(color)[:3]
        sun_ob.data.keyframe_insert("color", frame=frame)


# ---------------------------------------------------------------- compositor

def compositor(sc, haze_color="#f3d2aa", haze=0.6, mist_start=20, mist_depth=2400, bloom=0.6, saturation=1.12,
               warmth=(1.04, 1.0, 0.94), vignette=0.35, lift=None, contrast=0.0, exposure=0.0):
    sc.use_nodes = True
    sc.world.mist_settings.start = mist_start
    sc.world.mist_settings.depth = mist_depth
    sc.world.mist_settings.falloff = 'LINEAR'
    nt = sc.node_tree
    for nd in list(nt.nodes):
        nt.nodes.remove(nd)
    n, l = nt.nodes, nt.links
    rl = n.new("CompositorNodeRLayers")
    out = n.new("CompositorNodeComposite")
    cur = rl.outputs["Image"]
    # aerial perspective haze from mist pass
    if haze > 0:
        lt = n.new("CompositorNodeMath"); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = 0.9995
        l.new(rl.outputs["Mist"], lt.inputs[0])
        mm0 = n.new("CompositorNodeMath"); mm0.operation = 'MULTIPLY'
        l.new(rl.outputs["Mist"], mm0.inputs[0]); l.new(lt.outputs[0], mm0.inputs[1])
        mul = n.new("CompositorNodeMath"); mul.operation = 'MULTIPLY'; mul.name = "HazeAmt"
        mul.inputs[1].default_value = haze
        l.new(mm0.outputs[0], mul.inputs[0])
        mx = n.new("CompositorNodeMixRGB"); mx.name = "Haze"
        mx.inputs[2].default_value = hexcol(haze_color)
        l.new(mul.outputs[0], mx.inputs[0]); l.new(cur, mx.inputs[1])
        cur = mx.outputs[0]
    if exposure:
        ex = n.new("CompositorNodeExposure"); ex.inputs[1].default_value = exposure
        l.new(cur, ex.inputs[0]); cur = ex.outputs[0]
    if bloom > 0:
        g = n.new("CompositorNodeGlare")
        g.glare_type = 'BLOOM'
        try:
            g.quality = 'HIGH'
            g.inputs["Threshold"].default_value = 1.0
            g.inputs["Strength"].default_value = bloom
            g.inputs["Size"].default_value = 0.7
        except Exception:
            try:
                g.threshold = 1.0; g.mix = bloom - 1.0; g.size = 8
            except Exception:
                pass
        l.new(cur, g.inputs[0]); cur = g.outputs[0]
    cb = n.new("CompositorNodeColorBalance")
    cb.correction_method = 'LIFT_GAMMA_GAIN'
    cb.gain = warmth
    if lift:
        cb.lift = lift
    l.new(cur, cb.inputs[1]); cur = cb.outputs[0]
    hs = n.new("CompositorNodeHueSat")
    try:
        hs.inputs["Saturation"].default_value = saturation
    except Exception:
        hs.inputs[2].default_value = saturation
    l.new(cur, hs.inputs["Image"]); cur = hs.outputs[0]
    if contrast:
        bc = n.new("CompositorNodeBrightContrast"); bc.inputs["Contrast"].default_value = contrast
        l.new(cur, bc.inputs["Image"]); cur = bc.outputs[0]
    if vignette > 0:
        em = n.new("CompositorNodeEllipseMask")
        em.width = 1.15; em.height = 1.05
        bl = n.new("CompositorNodeBlur"); bl.filter_type = 'FAST_GAUSS'
        bl.use_relative = True; bl.factor_x = 30; bl.factor_y = 30
        try:
            bl.size_x = 300; bl.size_y = 300
        except Exception:
            pass
        l.new(em.outputs[0], bl.inputs[0])
        mr = n.new("CompositorNodeMapRange")
        mr.inputs[3].default_value = 1 - vignette; mr.inputs[4].default_value = 1.0
        l.new(bl.outputs[0], mr.inputs[0])
        mm = n.new("CompositorNodeMixRGB"); mm.blend_type = 'MULTIPLY'; mm.inputs[0].default_value = 1.0
        l.new(cur, mm.inputs[1]); l.new(mr.outputs[0], mm.inputs[2])
        cur = mm.outputs[0]
    l.new(cur, out.inputs[0])
    return nt


def rng(seed):
    return random.Random(seed)
