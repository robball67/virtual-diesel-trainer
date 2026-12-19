"""Build the main engine castings and export assets/engine.glb.

Run headless from the repo root:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
      --python blender/build_engine.py

Each top-level node in the GLB is named after a clickable part id in the trainer
(block, head, sump, rocker, flywheel). The trainer swaps these in for its own
simpler shapes; labels and moving pieces stay in the trainer's code.
Materials are named after the trainer's palette (GREEN, GREENL, STEEL, ...), so
the trainer keeps control of colour, highlighting and X-ray.

Positions are written in the trainer's axes: +X aft, +Y up, +Z alternator side.
"""
import math, os, bpy, bmesh
from mathutils import Vector

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "engine.glb")
SAVE_BLEND = os.path.join(ROOT, "blender", "engine.blend")
XS = [-0.21, -0.07, 0.07, 0.21]

bpy.ops.wm.read_factory_settings(use_empty=True)
col = bpy.context.scene.collection

MATS = {}
for name, hexc, rough, metal in [
    ("GREEN", "#217d69", .385, .12), ("GREENL", "#2c8a76", .385, .12),
    ("STEEL", "#aab2b9", .34, .9), ("BLACK", "#1b1f23", .6, .15),
    ("BRASS", "#c49b3f", .3, .92), ("COPPER", "#b87333", .4, .85)]:
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    h = hexc.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    b.inputs["Base Color"].default_value = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    MATS[name] = m


def B(p):
    """trainer (x, y, z) -> Blender (x, -z, y)"""
    return Vector((p[0], -p[2], p[1]))


PIECES = {}
RAW = None   # while fusing, primitives are collected here unbevelled


def finish(obj, part, mat, bevel=0.0, segs=3, angle=None):
    if RAW is not None:
        RAW.append(obj)
        return obj
    obj.data.materials.append(MATS[mat])
    if bevel > 0:
        md = obj.modifiers.new("bevel", "BEVEL")
        md.width = bevel
        md.segments = segs
        md.limit_method = "ANGLE"
        md.angle_limit = math.radians(angle or 40)
        md.harden_normals = False
        dg = bpy.context.evaluated_depsgraph_get()
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
        obj.modifiers.clear()
        old = obj.data
        obj.data = mesh
        bpy.data.meshes.remove(old)
    PIECES.setdefault(part, []).append(obj)
    return obj


def box(part, mat, c, s, bevel=0.003, taper=None, rotx=0.0):
    """rounded box centred at c, size s, both in trainer axes."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    o = bpy.context.object
    o.scale = (s[0], s[2], s[1])
    o.rotation_euler = (rotx, 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    o.location = B(c)
    if taper:  # narrow the bottom face across the engine (trainer z)
        for v in o.data.vertices:
            if v.co.z < 0:
                v.co.y *= taper
    bevel = min(bevel, min(s) / 2 - 0.0004)
    return finish(o, part, mat, bevel, 3)


def cyl(part, mat, c, r, h, axis="y", verts=64, bevel=0.0, r2=None):
    """cylinder (or cone with r2) along a trainer axis."""
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=B(c))
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h, location=B(c))
    o = bpy.context.object
    if axis == "x":
        o.rotation_euler = (0, math.radians(90), 0)
    elif axis == "z":
        o.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(rotation=True)
    return finish(o, part, mat, min(bevel, h / 2 - 0.0003, r / 3), 3, 30)


def hexb(part, mat, c, r, h, axis="y"):
    return cyl(part, mat, c, r, h, axis, verts=6, bevel=min(.0012, h / 4))


def torus(part, mat, c, R, r, normal="y"):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=48, minor_segments=12, location=B(c))
    o = bpy.context.object
    if normal == "x":
        o.rotation_euler = (0, math.radians(90), 0)
    elif normal == "z":
        o.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(rotation=True)
    return finish(o, part, mat)


def wire(part, mat, pts, r):
    cu = bpy.data.curves.new("wire", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 3
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = B(p)
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new("wire", cu)
    col.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target="MESH")
    return finish(bpy.context.object, part, mat)


def fuse(part, mat, bevel, build, segs=3):
    """Union everything build() makes into one casting, then round every edge,
    so pieces meet in a fillet instead of a seam."""
    global RAW
    RAW = []
    build()
    objs, RAW = RAW, None
    base = objs[0]
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = base
    base.select_set(True)
    for o in objs[1:]:
        md = base.modifiers.new("u", "BOOLEAN")
        md.operation, md.solver, md.object = "UNION", "EXACT", o
        bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.data.objects.remove(o)
    bm = bmesh.new()
    bm.from_mesh(base.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1), verts=bm.verts, edges=bm.edges)
    bm.to_mesh(base.data)
    bm.free()
    return finish(base, part, mat, bevel, segs, 30)


def lathe_x(part, mat, cy, prof, steps=96):
    """solid of revolution about the trainer X axis through (y=cy, z=0); prof = [(x, r)] from the axis out and back."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, 0, cy + r)) for x, r in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, cy), axis=(1, 0, 0), angle=2 * math.pi, steps=steps, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("lathe")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("lathe", me)
    col.objects.link(o)
    return finish(o, part, mat)


# ===================== block =====================
P = "block"


def block_core():
    box(P, "GREEN", (0, .375, 0), (.60, .15, .272))                # upper block (cylinder jackets)
    box(P, "GREEN", (0, .235, 0), (.60, .15, .284))                # crankcase
    box(P, "GREEN", (0, .162, 0), (.62, .025, .30))                # sump rail
    box(P, "GREEN", (0, .438, 0), (.604, .018, .282))              # deck
    box(P, "GREEN", (-.315, .285, 0), (.03, .27, .25))             # front plate
    for sd in (1, -1):
        for x in XS:                                                # core plug bosses
            cyl(P, "GREEN", (x, .38, sd * .139), .021, .008, "z", 48)
        for x in (-.14, 0, .14):                                    # ribs between cylinders
            box(P, "GREEN", (x, .30, sd * .142), (.014, .24, .02))
        box(P, "GREEN", (0, .19, sd * .144), (.58, .012, .01))      # main bearing rail
    box(P, "GREEN", (-.296, .362, -.141), (.112, .148, .14))       # gear case under the model plate
    for y in (.221, .286, .402):
        box(P, "GREEN", (-.163, y, -.152), (.165, .009, .028))


fuse(P, "GREEN", .005, block_core)
for sd in (1, -1):
    for x in XS:
        cyl(P, "STEEL", (x, .38, sd * .1435), .0155, .003, "z", bevel=.001)
    for x in (-.28, -.14, 0, .14, .28):
        hexb(P, "STEEL", (x, .175, sd * .147), .0075, .008, "z")


def timing_cover():
    box(P, "GREEN", (-.338, .292, 0), (.016, .285, .232))
    cyl(P, "GREEN", (-.352, .20, 0), .046, .012, "x", 64)
    for y, z, r in [(.375, -.082, .036), (.445, -.057, .017), (.232, -.093, .024), (.16, .086, .025), (.343, .035, .017)]:
        cyl(P, "GREEN", (-.332, y, z), r, .022, "x", 48)
    box(P, "GREEN", (-.332, .30, .052), (.015, .232, .016))


fuse(P, "GREEN", .004, timing_cover)
box(P, "GREENL", (-.348, .292, 0), (.008, .25, .2), .022)
for y, z in [(.168, -.095), (.168, .095), (.23, -.105), (.23, .105), (.30, -.105), (.30, .105),
             (.37, -.1), (.37, .1), (.418, -.07), (.418, .07)]:
    hexb(P, "STEEL", (-.354, y, z), .0058, .007, "x")
for y, z, r in [(.375, -.082, .036), (.445, -.057, .017), (.232, -.093, .024), (.16, .086, .025), (.343, .035, .017)]:
    hexb(P, "GREENL", (-.346, y, z), .007, .01, "x")

# ===================== head =====================
P = "head"


def head_core():
    box(P, "GREEN", (0, .50, 0), (.60, .10, .26))
    box(P, "GREEN", (0, .454, 0), (.606, .008, .272))
    box(P, "GREEN", (0, .505, -.15), (.42, .055, .045))             # intake manifold
    box(P, "GREEN", (-.02, .505, -.18), (.05, .04, .05))
    for x in XS:
        cyl(P, "GREEN", (x, .505, -.132), .022, .03, "z", 48)       # runners into the head
    for px, pz in ((-.305, -.06), (.305, 0)):                       # lifting eye plates
        box(P, "GREEN", (px, .53, pz), (.01, .07, .05))


fuse(P, "GREEN", .005, head_core)
box(P, "GREENL", (0, .48, -.168), (.44, .008, .014), .003)
for x in (-.14, 0, .14):
    hexb(P, "STEEL", (x, .52, -.176), .0055, .006, "z")
for px, pz in ((-.305, -.06), (.305, 0)):
    torus(P, "GREEN", (px, .58, pz), .017, .005, "x")
    sx = -1 if px < 0 else 1
    for dz in (-.015, .015):
        hexb(P, "STEEL", (px + sx * .007, .51, pz + dz), .0055, .006, "x")
for x in XS:                                                        # glow plugs
    hexb(P, "STEEL", (x, .463, -.134), .0065, .008, "z")
    cyl(P, "STEEL", (x, .463, -.143), .0038, .012, "z", verts=16)
    hexb(P, "BRASS", (x, .463, -.151), .0045, .004, "z")
wire(P, "COPPER", [(-.21, .463, -.153), (-.07, .463, -.153), (-.035, .462, -.154), (-.02, .445, -.154),
                   (.055, .445, -.154), (.068, .462, -.154), (.07, .463, -.153), (.21, .463, -.153)], .0018)

# ===================== sump =====================
P = "sump"


def sump_core():
    box(P, "GREEN", (0, .14, 0), (.58, .03, .27))
    box(P, "GREEN", (0, .085, 0), (.54, .10, .23), taper=.9)
    box(P, "GREEN", (0, .032, 0), (.50, .03, .20))
    for x in (-.18, -.06, .06, .18):
        for sd in (1, -1):
            box(P, "GREEN", (x, .085, sd * .112), (.012, .085, .014))


fuse(P, "GREEN", .006, sump_core)
hexb(P, "STEEL", (-.2, .012, 0), .014, .016)
for i in range(12):
    for sd in (1, -1):
        hexb(P, "STEEL", (-.26 + i * .0473, .158, sd * .12), .006, .006)

# ===================== valve cover =====================
P = "rocker"
box(P, "GREENL", (0, .583, 0), (.572, .012, .196), .004)           # bolting flange


def cover_core():
    box(P, "GREEN", (0, .602, 0), (.557, .047, .183))
    for x in (-.207, -.069, .069, .207):
        box(P, "GREEN", (x, .609, -.081), (.090, .048, .064))


fuse(P, "GREEN", .012, cover_core, segs=4)
for x in (-.207, -.069, .069, .207):
    cyl(P, "GREENL", (x, .632, -.063), .013, .009, bevel=.002)
    hexb(P, "GREEN", (x, .639, -.063), .007, .008)
for x in (-.226, -.148):
    cyl(P, "GREENL", (x, .627, .047), .037, .006, bevel=.002)
    torus(P, "GREEN", (x, .631, .047), .036, .002)

# ===================== flywheel housing =====================
P = "flywheel"


def bell():
    # one turned profile: engine flange, a step, the bell tapering aft, the rear face
    lathe_x(P, "GREEN", .20, [(.296, 0), (.296, .207), (.31, .207), (.31, .2), (.336, .2), (.336, .192),
                              (.394, .184), (.394, 0)])
    for i in range(10):
        ra = i / 10 * 2 * math.pi + .15
        box(P, "GREEN", (.35, .20 + .187 * math.cos(ra), .187 * math.sin(ra)), (.075, .022, .012), rotx=ra - math.pi / 2)
    box(P, "GREEN", (.35, .03, 0), (.10, .03, .34))


fuse(P, "GREEN", .004, bell)
cyl(P, "GREENL", (.40, .20, 0), .178, .012, "x", 96, bevel=.004)
for i in range(8):
    rb = i / 8 * 2 * math.pi
    hexb(P, "STEEL", (.303, .20 + .2 * math.cos(rb), .2 * math.sin(rb)), .0085, .009, "x")
for i in range(12):
    a = i / 12 * 2 * math.pi
    hexb(P, "STEEL", (.408, .20 + .17 * math.cos(a), .17 * math.sin(a)), .0075, .008, "x")

# ===================== join per part and export =====================
for part, objs in PIECES.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = o.data.name = part
    # put the origin at the world origin so node transforms stay identity
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
    bpy.ops.object.select_all(action="DESELECT")

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_apply=True, export_yup=True,
                          export_materials="EXPORT", export_normals=True, export_texcoords=False)
bpy.ops.wm.save_as_mainfile(filepath=SAVE_BLEND)
print("WROTE", OUT, os.path.getsize(OUT))
