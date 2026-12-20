"""Turn the Tripo Studio model of the owner's saildrive gearbox into blender/gearbox_tripo.glb.

Input: the GLB exported from Tripo Studio (about 110 MB, 5 million triangles, not kept in
the repo). The model came from the owner's photo of the 150S upper gear housing, taken
from one side, so only that side is true; the back of the model is guesswork.

What this does:
- keeps the gear casing only: the flywheel-housing plate, the bellows, the gear-shift
  linkage, the cable across the front and the oil filler on top are dropped (the trainer
  keeps its own dipstick, selector lever and flange as separate clickable parts),
- keeps the photographed side and mirrors it to make the far side, as the casting is
  close to symmetric,
- moves it into the trainer's frame: engine face at trainer x = 0.41, base on the
  diaphragm seal (y = 0.137), top at y = 0.3725, centred on z = 0,
- smooths it lightly and reduces it to a web-sized mesh.

build_engine.py adds a plain core inside it (which closes the cut ends) and the flanges.

Run:  python blender/prep_tripo_gearbox.py "path/to/mechanical engine 3d model.glb"
"""
import os, sys
import bpy, bmesh
from mathutils import Vector

SRC = sys.argv[-1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gearbox_tripo.glb")

# Tripo frame (Blender Z up): +X towards the engine, -Y is the photographed side.
X_AFT, X_ENG = -0.14, 0.28          # bellows side / flywheel-plate side of the casing
Z_BASE, Z_TOP = 0.03, 0.70          # base flange / top of the casing, below the filler and linkage
Y_FRONT, Y_MID = -0.41, -0.135      # in front of the side ribs (drops the cable) / mirror plane
# trainer targets
TX_ENG, TX_AFT, TY_BASE, TY_TOP = 0.41, 0.578, 0.137, 0.3725
S = (TY_TOP - TY_BASE) / (Z_TOP - Z_BASE)       # height and width scale
SX = (TX_AFT - TX_ENG) / (X_ENG - X_AFT)        # fore-aft scale, a little longer to fill the old casing

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
o = [x for x in bpy.data.objects if x.type == "MESH"][0]
bpy.context.view_layer.objects.active = o
o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
o.data.materials.clear()

bm = bmesh.new()
bm.from_mesh(o.data)
# coarse pre-crop so the exact cuts below run on less geometry
m = 0.02
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not (
    X_AFT - m < v.co.x < X_ENG + m and Y_FRONT - m < v.co.y < Y_MID + m and Z_BASE - m < v.co.z < Z_TOP + m)],
    context="VERTS")
for co, no in (((X_AFT, 0, 0), (-1, 0, 0)), ((X_ENG, 0, 0), (1, 0, 0)), ((0, Y_FRONT, 0), (0, -1, 0)),
               ((0, Y_MID, 0), (0, 1, 0)), ((0, 0, Z_BASE), (0, 0, -1)), ((0, 0, Z_TOP), (0, 0, 1))):
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=True)
bm.to_mesh(o.data)
bm.free()

# drop small loose bits left over from the linkage and cable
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
bpy.ops.object.join()
o = bpy.context.object


def apply(md):
    bpy.ops.object.modifier_apply(modifier=md.name)


m = o.modifiers.new("dec", "DECIMATE"); m.ratio = 0.018; apply(m)
m = o.modifiers.new("sm", "CORRECTIVE_SMOOTH"); m.iterations = 8; m.factor = 0.5
m.use_only_smooth = True; m.smooth_type = "LENGTH_WEIGHTED"; apply(m)

# into the trainer frame (Blender coords of the trainer: (x, -z, y)), then mirror across z = 0
bm = bmesh.new()
bm.from_mesh(o.data)
for v in bm.verts:
    x, y, z = v.co
    tx = TX_ENG + (X_ENG - x) * SX
    ty = TY_BASE + (z - Z_BASE) * S
    tz = (y - Y_MID) * S                     # photographed side ends up at trainer -z
    v.co = Vector((tx, -tz, ty))
# (x -> -x and y -> -y together keep the winding; the mirrored copy below needs reversing)
geom = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:])["geom"]
dv = [g for g in geom if isinstance(g, bmesh.types.BMVert)]
for v in dv:
    v.co.y = -v.co.y
bmesh.ops.reverse_faces(bm, faces=[g for g in geom if isinstance(g, bmesh.types.BMFace)])
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0004)
bm.to_mesh(o.data)
bm.free()
o.data.update()

bpy.ops.object.select_all(action="DESELECT")
o.select_set(True)
o.name = o.data.name = "gearbox_tripo"
print("faces", len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True,
                          export_materials="NONE", export_normals=False, export_texcoords=False)
print("WROTE", OUT, os.path.getsize(OUT))
