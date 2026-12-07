import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import bpy
from core import *
from chars import *
argv = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
eng = argv[0] if argv else "EEVEE"
sc = reset()
setup_render(sc, eng, samples=16)
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
sc.render.resolution_percentage = 50
sc.render.use_motion_blur = False
box("ground", (40, 40, 0.1), (0, 0, -0.1), mat=mat_stone("ground", brick=False), bevel=0)
cast = [tourist(), guide(), hermit(), king(), princess(), maid(), magician(), guard()]
for i, c in enumerate(cast):
    c.place((i - 3.5) * 0.9, 0, 0, 0)
    c.idle(1, 10); c.blinks(1, 10)
    c.bake(1, 2)
m = Monkey("monk", 1); m.root.location = (3.6, -0.8, 0); m.animate(1, 10)
sc.frame_set(1)
s = sun("Sun", 35, 210, 4.0)
world_sky(35, 210, strength=0.3)
cam = camera(lens=40)
import os
X=float(os.environ.get("CX","0")); cam.location = (X, -3.0, 1.45); cam.rotation_euler = look_at_rot(cam.location, (X, 0, 1.3))
compositor(sc, haze=0.0)
sc.render.filepath = "//../../../_scratch_lineup.png"
sc.render.filepath = os.environ.get("OUT", "/tmp/lineup.png")
bpy.ops.render.render(write_still=True)
