"""Turn the Tripo Studio model of the owner's rocker (valve) cover into blender/rocker_tripo.glb.

Input: the GLB exported from Tripo Studio (about 115 MB, 5 million triangles, not kept in
the repo). The model came from the owner's photo looking down on the engine, so the face
towards the camera is the top of the cover and the rest of the model is guesswork.

What this does:
- keeps the cover only: the timing-case end, the fuel-pipe bracket and the parts behind
  the cover are dropped,
- presses down what stands above the cover's top (the breather housing and its hose); the
  trainer keeps its own oil filler cap and breather as separate clickable parts, placed
  where the scan has them,
- turns it so the photographed face is the top, on the cover's bolting flange
  (x from -0.28 to 0.28, top at y = 0.626, across z = +-0.098),
- smooths it lightly and reduces it to a web-sized mesh.

build_engine.py adds a plain core under it and keeps the bolting flange.

Run:  python blender/prep_tripo_rocker.py "path/to/diesel engine 3d model.glb"
"""
import os, sys
import bpy, bmesh
from mathutils import Vector

SRC = sys.argv[-1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rocker_tripo.glb")

# Tripo frame (Blender Z up): -Y faces the camera (the cover top), +X aft, +Z towards the injectors.
X0, X1 = -0.43, 0.39            # front end / aft end of the cover
Z0, Z1 = 0.036, 0.375           # exhaust-side flange / injector-side bolt bosses
Y_FACE = -0.30                  # the cover's top face
Y_SHAVE = -0.305                # the breather and its hose are pressed down to this
BREATHER = (-0.03, 0.17, 0.08)  # centre x, z and radius of the breather housing
TX0, TX1, TY_TOP, TZ_HALF = -0.28, 0.28, 0.626, 0.098
S = (TX1 - TX0) / (X1 - X0)
SZ = 2 * TZ_HALF / (Z1 - Z0)    # a little narrower across, to sit between the pipes and the tank
DEPTH = 0.05                    # from the top down to the bolting flange
Y1 = Y_FACE + DEPTH / S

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
    X0 - m < v.co.x < X1 + m and v.co.y < Y1 + m and Z0 - m < v.co.z < Z1 + m)],
    context="VERTS")
for co, no in (((X0, 0, 0), (-1, 0, 0)), ((X1, 0, 0), (1, 0, 0)), ((0, Y1, 0), (0, 1, 0)),
               ((0, 0, Z0), (0, 0, -1)), ((0, 0, Z1), (0, 0, 1))):
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=True)


def shaved(x, z):
    """over the breather housing, or along its hose running aft"""
    bx, bz, br = BREATHER
    if (x - bx) ** 2 + (z - bz) ** 2 < br * br:
        return True
    return 0.03 < x < X1 and abs(z - (0.18 + (x - 0.05) * 0.2)) < 0.045


for v in bm.verts:              # press them down onto the cover, so the surface stays closed
    if v.co.y < Y_SHAVE and shaved(v.co.x, v.co.z):
        v.co.y = Y_SHAVE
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


m = o.modifiers.new("dec", "DECIMATE"); m.ratio = 0.05; apply(m)
m = o.modifiers.new("sm", "CORRECTIVE_SMOOTH"); m.iterations = 8; m.factor = 0.5
m.use_only_smooth = True; m.smooth_type = "LENGTH_WEIGHTED"; apply(m)

# into the trainer frame, Blender coords (x, -z, y): Tripo x -> trainer x, Tripo -y -> up,
# Tripo +z -> injector side (-z). The mapping keeps the face winding.
mid = (Z0 + Z1) / 2
for v in o.data.vertices:
    x, y, z = v.co
    tx = TX0 + (x - X0) * S
    ty = TY_TOP - (y - Y_FACE) * S
    tz = -(z - mid) * SZ
    v.co = Vector((tx, -tz, ty))
o.data.update()

bpy.ops.object.select_all(action="DESELECT")
o.select_set(True)
o.name = o.data.name = "rocker_tripo"
print("faces", len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True,
                          export_materials="NONE", export_normals=False, export_texcoords=False)
print("WROTE", OUT, os.path.getsize(OUT))
