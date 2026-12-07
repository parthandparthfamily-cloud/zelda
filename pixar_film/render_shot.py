"""Usage: blender -b -P render_shot.py -- <shot_index> [--preview] [--step N] [--frames a-b] [--out DIR]
                                         [--engine EEVEE|CYCLES] [--samples N] [--pct P] [--save-blend]"""
import sys, os, time, argparse
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "lib"))
sys.path.insert(0, HERE)
import bpy
import core
core._MATS.clear()
from core import *
import shots

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("shot", type=int)
ap.add_argument("--preview", action="store_true")
ap.add_argument("--step", type=int, default=1)
ap.add_argument("--frames", default=None)
ap.add_argument("--out", default=os.path.join(HERE, "out"))
ap.add_argument("--engine", default="EEVEE")
ap.add_argument("--samples", type=int, default=24)
ap.add_argument("--pct", type=int, default=None)
ap.add_argument("--save-blend", action="store_true")
ap.add_argument("--fmt", default="PNG")
a = ap.parse_args(argv)

t0 = time.time()
sc = reset()
ctx = shots.Ctx(a.shot, preview=a.preview)
fn = shots.SHOT_FUNCS[a.shot]
setup_render(sc, a.engine, samples=a.samples, preview=a.preview)
fn(ctx)
sc = bpy.context.scene
if a.pct:
    sc.render.resolution_percentage = a.pct
sc.frame_start = 1
sc.frame_end = ctx.N
if a.frames:
    f0, f1 = [int(x) for x in a.frames.split("-")]
    sc.frame_start, sc.frame_end = f0, min(f1, ctx.N)
sc.frame_step = a.step
name = f"shot{a.shot:02d}_{fn.__name__}"
outdir = os.path.join(a.out, name)
os.makedirs(outdir, exist_ok=True)
sc.render.filepath = os.path.join(outdir, "f_####")
if a.fmt == "PNG":
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_depth = '8'
    sc.render.image_settings.compression = 30
else:
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 92
sc.render.use_overwrite = False
sc.render.use_placeholder = True
print(f"BUILD_DONE {name} N={ctx.N} build={time.time() - t0:.1f}s objects={len(bpy.data.objects)}", flush=True)
if a.save_blend:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(outdir, name + ".blend"))
t1 = time.time()
bpy.ops.render.render(animation=True)
nf = len(range(sc.frame_start, sc.frame_end + 1, sc.frame_step))
print(f"RENDER_DONE {name} frames={nf} total={time.time() - t1:.1f}s per_frame={(time.time() - t1) / max(1, nf):.1f}s", flush=True)
