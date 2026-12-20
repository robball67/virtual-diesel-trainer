"""Turn the Tripo Studio scan of the owner's saildrive leg into blender/leg_tripo.glb.

Input: the GLB exported from Tripo Studio (about 120 MB, 5 million triangles, not kept in
the repo). The model came from the owner's side-view photo of the 150S leg.

What this does:
- keeps the leg body only (the shaft housing, anode, rope cutter and propeller are
  dropped; the trainer draws its own folding propeller and rope cutter),
- moves it into the trainer's frame: forward edge on the old leg's forward edge,
  propeller-shaft axis at trainer y = -0.30, top at the mounting plate (y = 0.115),
- remeshes and smooths it so the barnacles and water drops in the photo are gone,
- reduces it to a web-sized mesh.

The water slots, chamber, intake channel and drain nut are added later by
build_engine.py, in the same places as before.

Run:  python blender/prep_tripo_leg.py "path/to/saildrive leg 3d model.glb"
"""
import os, sys
import bpy, bmesh

SRC = sys.argv[-1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "leg_tripo.glb")

# Tripo frame: Blender Z up, +X aft, Y across the leg. Measured on the scan:
FWD, CUT, AXIS, ZBEND, TOP = -0.413, -0.08, 0.425, 0.62, 1.0
X_FWD, Y_AXIS, Y_TOP = 0.402, -0.30, 0.115      # trainer targets (old leg)
S = 0.196 / 0.347                                # old leg chord / scan chord
Y_MID = 0.004                                     # scan's lateral centre

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
o = [x for x in bpy.data.objects if x.type == "MESH"][0]
bpy.context.view_layer.objects.active = o
o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

bm = bmesh.new()
bm.from_mesh(o.data)
z_up = Y_AXIS + (ZBEND - AXIS) * S
k_up = (Y_TOP - z_up) / (TOP - ZBEND)
for v in bm.verts:
    x, y, z = v.co
    zz = Y_AXIS + (z - AXIS) * S if z <= ZBEND else z_up + (z - ZBEND) * k_up
    v.co = (X_FWD + (x - FWD) * S, (y - Y_MID) * S, zz)
bm.to_mesh(o.data)
bm.free()


def apply(md):
    bpy.ops.object.modifier_apply(modifier=md.name)


# a coarse voxel remesh loses the drops and barnacle bumps, the smoothing evens out what is left
m = o.modifiers.new("vox", "REMESH"); m.mode = "VOXEL"; m.voxel_size = 0.0024; apply(m)
m = o.modifiers.new("sm", "CORRECTIVE_SMOOTH"); m.iterations = 25; m.factor = 0.7
m.use_only_smooth = True; m.smooth_type = "LENGTH_WEIGHTED"; apply(m)
m = o.modifiers.new("lap", "LAPLACIANSMOOTH"); m.iterations = 10; m.lambda_factor = 1.0
m.use_volume_preserve = True; apply(m)
m = o.modifiers.new("dec", "DECIMATE"); m.ratio = 0.3; apply(m)
# drop the housing, anode and propeller with one flat cut just aft of the leg
xc = X_FWD + (CUT - FWD) * S
bpy.ops.mesh.primitive_cube_add(size=1, location=(xc + 1, 0, 0))
cube = bpy.context.object
cube.scale = (2, 2, 4)
bpy.context.view_layer.objects.active = o
m = o.modifiers.new("cut", "BOOLEAN"); m.operation, m.solver, m.object = "DIFFERENCE", "EXACT", cube; apply(m)
bpy.data.objects.remove(cube)
bpy.ops.object.select_all(action="DESELECT")
o.select_set(True)
o.data.materials.clear()
o.name = o.data.name = "leg_tripo"
print("faces", len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True,
                          export_materials="NONE", export_normals=False, export_texcoords=False)
print("WROTE", OUT, os.path.getsize(OUT))
