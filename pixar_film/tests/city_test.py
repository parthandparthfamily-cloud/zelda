import sys, os, math, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import bpy
from core import *
from sets import *
from city import *
t0=time.time()
sc = reset()
setup_render(sc, "EEVEE", samples=8)
sc.render.resolution_percentage = 40
sc.render.use_motion_blur = False
era = os.environ.get("ERA","present")
c = City(era=era)
print("BUILD", time.time()-t0, len(bpy.data.objects), sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH' and not o.hide_render))
s = sun("Sun", 28, 250, 4.5, color="#ffe2b8")
world_sky(28, 250, strength=0.35)
cam = camera(lens=float(os.environ.get("LENS","28")))
L = eval(os.environ.get("CAM","(0,-120,40)")); T = eval(os.environ.get("TGT","(0,60,20)"))
cam.location = L; cam.rotation_euler = look_at_rot(L, T)
compositor(sc, haze=float(os.environ.get("HAZE","0.6")))
sc.render.filepath = os.environ["OUT"]
t1=time.time()
bpy.ops.render.render(write_still=True)
print("RENDER", time.time()-t1)
bpy.ops.wm.save_as_mainfile(filepath="/tmp/claude-0/s/329830331971/scratchpad/city.blend")
