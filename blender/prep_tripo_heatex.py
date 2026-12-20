"""Turn the Tripo Studio model of the owner's heat exchanger into blender/heatex_tripo.glb.

Input: the GLB exported from Tripo Studio (about 115 MB, 5 million triangles, not kept in
the repo). The model came from the owner's photo looking down on the coolant tank, so the
face towards the camera is the tank's top (pressure cap, label panel) and the rest of the
model is guesswork.

What this does:
- keeps the tank only: the rocker-cover edge above it, the fuse box under it and the
  exhaust elbow behind it are dropped,
- keeps the photographed face and a slice behind it as deep as the trainer's tank,
- turns it so that face is the top: front of the engine at trainer x = -0.29, aft end
  at x = 0.185, top at y = 0.60, centred on z = 0.19 beside the block,
- smooths it lightly and reduces it to a web-sized mesh.

build_engine.py adds a plain core inside it (which closes the cut underside).

Run:  python blender/prep_tripo_heatex.py "path/to/volvo engine 3d model.glb"
"""
import os, sys
import bpy, bmesh
from mathutils import Vector

SRC = sys.argv[-1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "heatex_tripo.glb")

# Tripo frame (Blender Z up): -Y faces the camera (the tank top), +X aft, +Z towards the block.
X0, X1 = -0.45, 0.33            # front end / aft end of the tank
Z0, Z1 = 0.05, 0.30             # outboard edge (above the fuse box) / inboard edge (below the rocker cover)
Y_FACE = -0.244                 # the photographed face
TX0, TX1, TY_TOP, TZ_MID = -0.29, 0.185, 0.60, 0.19
S = (TX1 - TX0) / (X1 - X0)
DEPTH = 0.155                   # trainer tank height
Y1 = Y_FACE + DEPTH / S         # cut the guessed underside here

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
o = [x for x in bpy.data.objects if x.type == "MESH"][0]
bpy.context.view_layer.objects.active = o
o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
o.data.materials.clear()

bm = bmesh.new()
bm.from_mesh(o.data)
m = 0.02
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not (
    X0 - m < v.co.x < X1 + m and Y_FACE - m < v.co.y < Y1 + m and Z0 - m < v.co.z < Z1 + m)],
    context="VERTS")
for co, no in (((X0, 0, 0), (-1, 0, 0)), ((X1, 0, 0), (1, 0, 0)), ((0, Y1, 0), (0, 1, 0)),
               ((0, 0, Z0), (0, 0, -1)), ((0, 0, Z1), (0, 0, 1))):
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=True)
bm.to_mesh(o.data)
bm.free()

# drop small loose bits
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


def apply(md):
    bpy.ops.object.modifier_apply(modifier=md.name)


m = o.modifiers.new("dec", "DECIMATE"); m.ratio = 0.02; apply(m)
m = o.modifiers.new("sm", "CORRECTIVE_SMOOTH"); m.iterations = 8; m.factor = 0.5
m.use_only_smooth = True; m.smooth_type = "LENGTH_WEIGHTED"; apply(m)

# into the trainer frame, Blender coords (x, -z, y): Tripo x -> trainer x, Tripo -y -> up,
# Tripo +z -> inboard (-z). The mapping keeps the face winding.
mid = (Z0 + Z1) / 2
for v in o.data.vertices:
    x, y, z = v.co
    tx = TX0 + (x - X0) * S
    ty = TY_TOP - (y - Y_FACE) * S
    tz = TZ_MID - (z - mid) * S
    v.co = Vector((tx, -tz, ty))
o.data.update()

bpy.ops.object.select_all(action="DESELECT")
o.select_set(True)
o.name = o.data.name = "heatex_tripo"
print("faces", len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True,
                          export_materials="NONE", export_normals=False, export_texcoords=False)
print("WROTE", OUT, os.path.getsize(OUT))
