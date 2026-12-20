"""Turn the Tripo Studio model of the owner's turbo into blender/turbo_tripo.glb.

Input: the GLB exported from Tripo Studio (about 115 MB, 5 million triangles, not kept in
the repo). The model came from the owner's photo looking down on the turbo: compressor
housing at the top of the picture, the heat-wrapped turbine under it, the exhaust elbow
at the bottom. Only the photographed side is true; the back is guesswork.

What this does:
- keeps the compressor housing and its inlet only, inside one cylinder round its axis;
  the heat wrap, turbine end and exhaust elbow stay drawn by the trainer (the wrap has
  its woven-cloth texture), and the thin wire and hose over the housing are dropped,
- turns it so the photographed face is the top and the turbo's shaft runs across the
  engine (trainer z), on the old axis (x = 0.366, y = 0.55), the back plate against the
  drawn heat wrap (z = 0.08) and the inlet reaching the intake silencer's spigot,
- smooths it lightly and reduces it to a web-sized mesh.

Run:  python blender/prep_tripo_turbo.py "path/to/mechanical engine part 3d model.glb"
"""
import os, sys
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

SRC = sys.argv[-1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "turbo_tripo.glb")

# Tripo frame (Blender Z up): -Y faces the camera (up in the engine), +Z towards the intake
# silencer (inboard), +X aft. Shaft axis along Z.
AX_X, AX_Y = 0.04, -0.36           # compressor axis
R = 0.165                          # compressor housing radius kept (hoses and wire stand outside)
Z0 = 0.40                          # compressor back plate, where the heat wrap ends
Z_TOP = 0.62                       # end of the inlet
TX, TY, TZ0 = 0.366, 0.55, 0.08    # trainer turbo axis; the drawn cloth wrap starts at z = 0.08
S = 0.091 / 0.15                   # drawn volute radius / scanned volute radius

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


# rough cull first so the boolean has less to do
bm = bmesh.new()
bm.from_mesh(o.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not (
    (v.co.x - AX_X) ** 2 + (v.co.y - AX_Y) ** 2 < (R + 0.03) ** 2 and Z0 - 0.03 < v.co.z < Z_TOP + 0.03)],
    context="VERTS")
bm.to_mesh(o.data)
bm.free()
m = o.modifiers.new("pre", "DECIMATE"); m.ratio = 0.08; apply(m)
# keep the compressor housing only: one cylinder round the shaft, from the end of the
# heat wrap to the top of the inlet
bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=R, depth=Z_TOP - Z0,
                                    location=(AX_X, AX_Y, (Z0 + Z_TOP) / 2))
cyl = bpy.context.object
m = o.modifiers.new("keep", "BOOLEAN"); m.operation, m.solver, m.object = "INTERSECT", "EXACT", cyl; apply(m)
bpy.data.objects.remove(cyl)

# drop the thin wire and hose that run across the housing: a vertex whose ray inwards
# leaves the solid again within THIN is on something thinner than any part of the casting
THIN = 0.012
bm = bmesh.new()
bm.from_mesh(o.data)
bm.normal_update()
tree = BVHTree.FromBMesh(bm)
thin = []
for v in bm.verts:
    hit = tree.ray_cast(v.co - v.normal * 1e-4, -v.normal, THIN)
    if hit[0] is not None:
        thin.append(v)
print("thin verts", len(thin), "of", len(bm.verts))
bmesh.ops.delete(bm, geom=thin, context="VERTS")
# close the small holes this leaves where the wire touched the housing
filled = bmesh.ops.holes_fill(bm, edges=bm.edges[:], sides=80)["faces"]
bmesh.ops.triangulate(bm, faces=filled)
print("holes filled", len(filled))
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


m = o.modifiers.new("dec", "DECIMATE"); m.ratio = 0.4; apply(m)
m = o.modifiers.new("sm", "CORRECTIVE_SMOOTH"); m.iterations = 6; m.factor = 0.5
m.use_only_smooth = True; m.smooth_type = "LENGTH_WEIGHTED"; apply(m)

# into the trainer frame, Blender coords (x, -z, y): Tripo x -> trainer x, Tripo -y -> up,
# Tripo +z -> inboard (-z). The mapping keeps the face winding.
for v in o.data.vertices:
    x, y, z = v.co
    tx = TX + (x - AX_X) * S
    ty = TY - (y - AX_Y) * S
    tz = TZ0 - (z - Z0) * S
    v.co = Vector((tx, -tz, ty))
o.data.update()

bpy.ops.object.select_all(action="DESELECT")
o.select_set(True)
o.name = o.data.name = "turbo_tripo"
print("faces", len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True,
                          export_materials="NONE", export_normals=False, export_texcoords=False)
print("WROTE", OUT, os.path.getsize(OUT))
