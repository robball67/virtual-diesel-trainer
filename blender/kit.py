"""Shared shapes and materials for the Blender build scripts (build_engine.py and build_internals.py).

Positions are written in the trainer's axes: +X aft, +Y up, +Z alternator side."""
import math, os, bpy, bmesh
from mathutils import Matrix, Vector

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
XS = [-0.21, -0.07, 0.07, 0.21]

bpy.ops.wm.read_factory_settings(use_empty=True)
col = bpy.context.scene.collection

MATS = {}
for name, hexc, rough, metal in [
    ("GREEN", "#217d69", .385, .12), ("GREENL", "#2c8a76", .385, .12),
    ("STEEL", "#aab2b9", .34, .9), ("BLACK", "#1b1f23", .6, .15),
    ("BRASS", "#c49b3f", .3, .92), ("COPPER", "#b87333", .4, .85),
    ("ALU", "#bcc2c8", .42, .78), ("SILVER", "#c5c4bb", .38, .72), ("CAST", "#3f464b", .62, .55),
    ("RUBBER", "#23272b", .86, 0), ("FOAM", "#3b3e41", .98, 0), ("GOLD", "#c9a44c", .45, .45),
    ("STATOR", "#6a5a4e", .55, .45), ("RED", "#c2382a", .385, .12), ("OIL", "#5a3a12", .12, 0), ("COPPERW", "#bd7847", .43, .7)]:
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


def wire(part, mat, pts, r, res=3):
    cu = bpy.data.curves.new("wire", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = res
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
    base.data.materials.clear()          # one casting, one material
    for poly in base.data.polygons:
        poly.material_index = 0
    return finish(base, part, mat, bevel, segs, 30)


def lathe_x(part, mat, cy, prof, steps=96, cz=0.0):
    """solid of revolution about the trainer X axis through (y=cy, z=0); prof = [(x, r)] from the axis out and back."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, -cz, cy + r)) for x, r in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, -cz, cy), axis=(1, 0, 0), angle=2 * math.pi, steps=steps, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.calc_volume(signed=True) < 0:      # make sure the faces point outward
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new("lathe")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("lathe", me)
    col.objects.link(o)
    return finish(o, part, mat)


def turned(part, mat, base, axis, prof, steps=64):
    """solid of revolution about any line: prof = [(distance along axis from base, radius)], from the axis out and back."""
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, h)) for h, r in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=steps, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.transform(Matrix.Translation(B(base)) @ Vector(B(axis)).to_track_quat("Z", "Y").to_matrix().to_4x4())
    me = bpy.data.meshes.new("turned")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("turned", me)
    col.objects.link(o)
    return finish(o, part, mat)


def clip(part, c, r, axis="y"):
    """worm-drive hose clip: a flat band with its screw housing."""
    cyl(part, "STEEL", c, r, .009, axis, 40, bevel=.0008)
    d = {"y": (c[0], c[1], c[2] - r - .002), "x": (c[0], c[1], c[2] - r - .002), "z": (c[0] + r + .002, c[1], c[2])}[axis]
    box(part, "STEEL", d, (.013, .011, .010), .002)


def prism_x(part, mat, pts, x, w, bevel=0.0):
    """flat outline pts = [(y, z)] pushed out along the trainer X axis, w thick, centred at x."""
    bm = bmesh.new()
    a = [bm.verts.new((x - w / 2, -z, y)) for y, z in pts]
    b = [bm.verts.new((x + w / 2, -z, y)) for y, z in pts]
    n = len(pts)
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(n):
        bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("prism")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("prism", me)
    col.objects.link(o)
    return finish(o, part, mat, bevel, 2)


def cut(o, mat, build):
    """Machine pockets out of a finished casting: everything build() makes is subtracted,
    and the freshly cut faces get their own material (bare metal inside a painted part)."""
    global RAW
    RAW = []
    build()
    tools, RAW = RAW, None
    for t in tools:
        t.data.materials.clear()
        t.data.materials.append(MATS[mat])
        md = o.modifiers.new("cut", "BOOLEAN")
        md.operation, md.solver, md.object = "DIFFERENCE", "EXACT", t
        md.material_mode = "TRANSFER"
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.data.objects.remove(t)
    return o


def export(out, blend=None):
    """Join each part's pieces into one mesh named after it and write the GLB."""
    for part, objs in PIECES.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        if len(objs) > 1:
            bpy.ops.object.join()
        o = bpy.context.object
        o.name = o.data.name = part
        # put the origin at the world origin so node transforms stay identity
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
        bpy.ops.object.select_all(action="DESELECT")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_apply=True, export_yup=True,
                              export_materials="EXPORT", export_normals=True, export_texcoords=False)
    if blend:
        bpy.ops.wm.save_as_mainfile(filepath=blend)
    print("WROTE", out, os.path.getsize(out))
