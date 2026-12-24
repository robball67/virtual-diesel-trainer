"""Exhaust elbow (3584413): a square-shouldered water-cooled casting bolted to the turbine outlet, with the
sea water connection on its forward side and a spigot for the exhaust hose pointing down and aft.
Shapes from Volvo's drawing 20066. The hose and its clips stay in the trainer's code (src/main.js)."""
import math
import bmesh, bpy
from kit import *  # noqa: F403
from kit import col

P = "exhaust"
OUTLINE = [(.3170, .5980), (.3960, .6050), (.4380, .5720), (.4560, .5080), (.4300, .4720), (.3450, .4680), (.3170, .4940)]
Z0, Z1 = .2700, .3480                               # against the turbine outlet, and the outer face
SPIGOT, DOWN = (.4070, .5450, .3090), (.363, -.928, .048)   # start and direction of the hose spigot; ends match EL in main.js


def prism_z(pts, z0, z1):
    bm = bmesh.new()
    a, b = ([bm.verts.new(B((x, y, z))) for x, y in pts] for z in (z0, z1))
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("prism")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("prism", me)
    col.objects.link(o)
    return finish(o, P, "GREEN")


def strap(a, b, w, t):
    """flat steel brace between two bolts, an eye at each end"""
    d = Vector(b) - Vector(a)
    n = d.cross(Vector((0, d.z, -d.y))).normalized()          # across the flat, close to the engine's length
    s = d.cross(n).normalized() * w / 2
    bm = bmesh.new()
    v = [bm.verts.new(B(p + k * s + m * n * t / 2)) for p in (Vector(a), Vector(b)) for k, m in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for f in ((0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        bm.faces.new([v[i] for i in f])
    long = [e for e in bm.edges if e.calc_length() > w * 2]
    bmesh.ops.subdivide_edges(bm, edges=long, cuts=9, use_grid_fill=True)     # shading is baked per vertex, so keep some along the length
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("strap")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("strap", me)
    col.objects.link(o)
    finish(o, P, "GREEN", .0006, 2)
    for p in (a, b):
        turned(P, "GREEN", p, tuple(n), [(-t / 2, 0), (-t / 2, w * .68), (t / 2, w * .68), (t / 2, 0)], 32)


def build_exhaust():
    lugs = [math.radians(a) for a in (100, 172, 236, 300, 28)]

    def body():
        prism_z(OUTLINE, Z0, Z1)
        turned(P, "GREEN", SPIGOT, DOWN, [(0, 0), (0, .0455), (.1190, .0455), (.1190, .0385), (.1900, .0385), (.1900, 0)], 72)
        turned(P, "GREEN", (.4130, .5850, .3090), (.63, .78, 0), [(0, 0), (0, .0230), (.0085, .0230), (.0085, 0)], 48)    # boss on the sloping shoulder
        box(P, "GREEN", (.3120, .5330, .3120), (.0160, .0500, .0420), 0)                                                 # pad for the water connection
        cyl(P, "GREEN", (.3240, .4870, .2860), .0110, .0200, "x", 28)                                                    # lug for the brace

    fuse(P, "GREEN", .0050, body, 4)

    def flange():                                                                      # five-bolt joint to the turbine
        cyl(P, "GREEN", (.3660, .5500, .2680), .0640, .0080, "z", 72)
        for a in lugs:
            cyl(P, "GREEN", (.3660 + .0660 * math.cos(a), .5500 + .0660 * math.sin(a), .2680), .0100, .0080, "z", 28)

    fuse(P, "GREEN", .0012, flange, 2)
    turned(P, "GREENL", (.4130, .5850, .3090), (.63, .78, 0), [(.0060, 0), (.0060, .0165), (.0100, .0160), (.0100, 0)], 40)   # core plug
    for x, y in ((.3370, .5830), (.3860, .5880), (.3370, .5020), (.3860, .4900)):      # long bolts right through the casting
        cyl(P, "STEEL", (x, y, Z1 + .0005), .0100, .0018, "z", 28, bevel=.0005)
        hexb(P, "STEEL", (x, y, Z1 + .0045), .0068, .0070, "z")

    def water():                                                                       # bolted pipe that brings the sea water in
        turned(P, "GREENL", (.3055, .5330, .3120), (-1, 0, 0), [(0, 0), (0, .0170), (.0080, .0170), (.0080, 0)], 40)
        for s in (1, -1):
            cyl(P, "GREENL", (.3015, .5330 + s * .0165, .3120 + s * .0125), .0085, .0080, "x", 28)
        cyl(P, "GREENL", (.2930, .5330, .3120), .0150, .0240, "x", 40)
        cyl(P, "GREENL", (.2890, .5060, .3120), .0140, .0700, "y", 40)
        cyl(P, "GREENL", (.2890, .4720, .3120), .0152, .0040, "y", 40)

    fuse(P, "GREENL", .0018, water, 3)
    for s in (1, -1):
        hexb(P, "STEEL", (.2955, .5330 + s * .0165, .3120 + s * .0125), .0056, .0060, "x")
    strap((.3125, .4870, .2860), (.2925, .2900, .1840), .0130, .0035)                  # brace down to the flywheel housing
    hexb(P, "STEEL", (.3080, .4870, .2860), .0060, .0060, "x")
    hexb(P, "STEEL", (.2880, .2900, .1840), .0060, .0060, "x")
