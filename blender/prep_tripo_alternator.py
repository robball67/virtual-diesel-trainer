"""Turn the Tripo Studio model of the owner's alternator into blender/alternator_tripo.glb.

Input: the GLB exported from Tripo Studio (about 115 MB, 5 million triangles, not kept in
the repo). The model came from the owner's photo of the fitted alternator, looking at its
pulley end and outboard side.

What this does:
- keeps the body only: one cylinder round the shaft keeps the cast front and rear shells,
  the stator, the through-bolts and the cooling slots, and drops the belt, the adjusting
  bracket, the wire and the pulley (the trainer keeps its own pulley, belt and the pivot
  and adjusting lugs, so the belt job and bolts A, B and C still work),
- moves it into the trainer's frame: shaft on the old axis (y = 0.36, z = 0.22), front
  shell face at x = -0.346, the old body diameter (0.128),
- smooths it lightly and reduces it to a web-sized mesh.

Run:  python blender/prep_tripo_alternator.py "path/to/car alternator 3d model.glb"
"""
import os, sys
import bpy, bmesh
from mathutils import Vector

SRC = sys.argv[-1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "alternator_tripo.glb")

# Tripo frame (Blender Z up): shaft along X with the pulley at -X, -Y faces the camera (outboard).
AXIS_Y, AXIS_Z = -0.03, 0.40     # shaft axis
R = 0.33                         # body radius kept (lugs, bracket and belt stand outside it)
X0, X1 = -0.235, 0.40            # behind the pulley / past the rear cover
TX0, TAY, TAZ = -0.346, 0.36, 0.22
S = 0.128 / 0.62                 # old body diameter / scanned body diameter

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
o = [x for x in bpy.data.objects if x.type == "MESH"][0]
bpy.context.view_layer.objects.active = o
o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
o.data.materials.clear()


def apply(md):
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=md.name)


m = o.modifiers.new("pre", "DECIMATE"); m.ratio = 0.04; apply(m)
# keep what lies inside the body cylinder
bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=R, depth=X1 - X0,
                                    location=((X0 + X1) / 2, AXIS_Y, AXIS_Z), rotation=(0, 1.5707963, 0))
cyl = bpy.context.object
m = o.modifiers.new("keep", "BOOLEAN"); m.operation, m.solver, m.object = "INTERSECT", "EXACT", cyl; apply(m)
bpy.data.objects.remove(cyl)

# drop small loose bits
bpy.ops.object.select_all(action="DESELECT")
o.select_set(True)
bpy.context.view_layer.objects.active = o
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.separate(type="LOOSE")
bpy.ops.object.mode_set(mode="OBJECT")
parts = [x for x in bpy.data.objects if x.type == "MESH"]
big = max(len(p.data.polygons) for p in parts)
for p in parts:
    if len(p.data.polygons) < big * 0.01:
        bpy.data.objects.remove(p)
parts = [x for x in bpy.data.objects if x.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for p in parts:
    p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
if len(parts) > 1:
    bpy.ops.object.join()
o = bpy.context.object

m = o.modifiers.new("dec", "DECIMATE"); m.ratio = 0.2; apply(m)
m = o.modifiers.new("sm", "CORRECTIVE_SMOOTH"); m.iterations = 6; m.factor = 0.5
m.use_only_smooth = True; m.smooth_type = "LENGTH_WEIGHTED"; apply(m)

# into the trainer frame, Blender coords (x, -z, y): Tripo x -> trainer x, Tripo z -> up,
# Tripo -y -> outboard (+z). That works out as a plain scale and shift, so the winding stays.
for v in o.data.vertices:
    x, y, z = v.co
    tx = TX0 + (x - X0) * S
    ty = TAY + (z - AXIS_Z) * S
    tz = TAZ - (y - AXIS_Y) * S
    v.co = Vector((tx, -tz, ty))
o.data.update()

bpy.ops.object.select_all(action="DESELECT")
o.select_set(True)
o.name = o.data.name = "alternator_tripo"
print("faces", len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True,
                          export_materials="NONE", export_normals=False, export_texcoords=False)
print("WROTE", OUT, os.path.getsize(OUT))
