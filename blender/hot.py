"""Coolant tank of the heat exchanger, and the turbocharger, modelled cleanly (no scans).

Shapes follow the owner's photos and drawings 20387 / 30245 (Heat Exchanger) and 20066 (Turbo,
Induction and Exhaust Manifold) in Volvo's parts catalogue."""
import math, bmesh, bpy
from mathutils import Vector
from kit import *  # noqa: F401,F403
from kit import fuse, cut, box, cyl, hexb, torus, turned, wire, clip, finish, col, B, MATS
from top import slab, rounded

CAPX, CAPZ, DISH = -.1080, .1880, .5660          # filler cap and the floor of the dish it sits in


def rect(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def build_tank():
    P = "heatex"

    def body():
        slab(P, "GREEN", rounded(rect(-.2850, .1760, .1220, .2640), .0170, .017), .4560, .5940, .0110, 5)
        slab(P, "GREEN", rounded(rect(-.0520, .1700, .1310, .2520), .0140, .014), .5800, .6025, .0060, 4)      # raised deck

    o = fuse(P, "GREEN", .0025, body, 3)

    def dish():
        cyl(P, "GREEN", (CAPX, DISH + .03, CAPZ), .0530, .06, "y", 72)
        box(P, "GREEN", (CAPX, DISH + .03, CAPZ - .05), (.1060, .06, .10), 0)
        slab(P, "GREEN", rounded(rect(.1300, .2000, .0800, .1500), .012, .012), .5680, .64)                    # step at the aft corner

    cut(o, "GREEN", dish)
    slab(P, "GREEN", rounded(rect(-.2862, .1772, .1208, .2652), .0180, .018), .5520, .5545, .0010, 2)          # joint line
    # filler neck and pressure cap, with its two ears and the spigot of the overflow hose
    turned(P, "GREENL", (CAPX, DISH, CAPZ), (0, 1, 0), [(-.002, 0), (-.002, .0300), (.0020, .0290), (.0030, .0255), (.0120, .0250), (.0120, 0)], 64)

    def cap():
        turned(P, "GREENL", (CAPX, DISH + .0100, CAPZ), (0, 1, 0), [
            (0, 0), (0, .0345), (.0090, .0345), (.0115, .0325), (.0120, .0270), (.0105, .0240), (.0105, .0170), (.0150, .0140), (.0150, .0085), (.0135, .0075), (.0135, 0)], 72)
        for a in (2.60, 2.60 + math.pi):
            box(P, "GREENL", (CAPX + .0350 * math.cos(a), DISH + .0150, CAPZ + .0350 * math.sin(a)), (.0150, .0090, .0150), .002)

    fuse(P, "GREENL", .0009, cap, 2)
    turned(P, "GREENL", (CAPX - .0220, DISH + .0070, CAPZ - .0200), (-.74, .10, -.67), [(0, 0), (0, .0058), (.0330, .0058), (.0350, .0048), (.0350, 0)], 28)
    wire(P, "GOLD", [(-.1400, .5765, .1590), (-.1610, .5860, .1370), (-.2050, .6040, .1262), (-.2600, .6060, .1270), (-.3080, .5930, .1430), (-.3300, .5560, .1800), (-.3310, .5050, .2280),
                     (-.314, .468, .264), (-.268, .450, .2760), (-.214, .436, .272), (-.178, .408, .247), (-.145, .365, .243), (-.135, .300, .247), (-.134, .220, .262),
                     (-.134, .120, .276), (-.128, .040, .282)], .0075, 6)
    clip(P, (-.1470, .5790, .1510), .0088, "x")


TX, TY = .366, .550                              # turbo shaft, across the engine


def volute(P, mat, R, z, r0, r1, start, tail):
    """snail of the compressor: a tube that grows as it goes round, and leaves straight down at the aft side"""
    n, m = 96, 24
    rings = []
    for i in range(n + 1):
        a = start * (1 - i / n)
        r = r0 + (r1 - r0) * i / n
        rings.append([(TX + (R + r * math.cos(t)) * math.cos(a), TY + (R + r * math.cos(t)) * math.sin(a), z + r * math.sin(t))
                      for t in (2 * math.pi * k / m for k in range(m))])
    rings.append([(x, y - tail, zz) for x, y, zz in rings[-1]])
    bm = bmesh.new()
    V = [[bm.verts.new(B(p)) for p in q] for q in rings]
    for a, b in zip(V, V[1:]):
        for k in range(m):
            bm.faces.new((a[k], a[(k + 1) % m], b[(k + 1) % m], b[k]))
    bm.faces.new(V[0])
    bm.faces.new(V[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("volute")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("volute", me)
    col.objects.link(o)
    return finish(o, P, mat)


def build_turbo():
    P = "turbo"
    LUGS = [math.radians(20 + 60 * k) for k in range(6)]

    # compressor: inlet, dished front wall and the snail round it
    turned(P, "GREEN", (TX, TY, 0), (0, 0, 1), [
        (-.0680, .0360), (-.0680, .0400), (-.0650, .0418), (-.0600, .0418), (-.0570, .0395), (-.0220, .0395), (-.0140, .0410), (-.0050, .0450), (.0040, .0510),
        (.0140, .0580), (.0200, .0640), (.0560, .0660), (.0560, .0360), (-.0680, .0360)], 80)
    volute(P, "GREEN", .0590, .0350, .0080, .0225, math.radians(325), .0440)

    def flange():
        cyl(P, "GREEN", (TX, TY, .0610), .0850, .0110, "z", 96)
        for a in LUGS:
            cyl(P, "GREEN", (TX + .0810 * math.cos(a), TY + .0810 * math.sin(a), .0560), .0095, .0200, "z", 28)

    fuse(P, "GREEN", .0015, flange, 2)
    for a in LUGS:
        hexb(P, "STEEL", (TX + .0810 * math.cos(a), TY + .0810 * math.sin(a), .0435), .0060, .0060, "z")
    cyl(P, "GREEN", (TX + .0590, .4990, .0370), .0245, .0080, "y", 48, bevel=.0010)        # outlet collar
    cyl(P, "GREEN", (TX + .0620, .4880, .0400), .0160, .0220, "y", 40)
    clip(P, (TX + .0620, .4830, .0420), .0176, "y")
    cyl(P, "CAST", (TX, TY, .1500), .0580, .1700, "z", 64)                                 # turbine housing inside the heat wrap
    cyl(P, "CAST", (TX, TY, .0730), .0500, .0160, "z", 64)
    for z, r in ((.098, .087), (.158, .090), (.187, .087)):                                # steel bands over the wrap
        torus(P, "STEEL", (TX, TY, z), r, .0016, "z")
    cyl(P, "GREEN", (TX, TY, .2360), .0660, .0560, "z", 72, bevel=.004)                    # outlet end, towards the exhaust elbow
    for k in range(6):
        a = k * math.pi / 3
        hexb(P, "GREEN", (TX + .054 * math.cos(a), TY + .054 * math.sin(a), .268), .006, .009, "z")

    def adapter():                                                                         # carries exhaust gas from the heat exchanger to the turbine
        box(P, "GREEN", (.2650, .5120, .1420), (.1500, .0780, .0620))
        box(P, "GREEN", (.2450, .5480, .1420), (.0560, .0180, .0480))
        box(P, "GREEN", (.1980, .5120, .1420), (.0110, .1000, .0660))
        box(P, "GREEN", (.3150, .5120, .1420), (.0120, .1000, .0820))
        cyl(P, "GREEN", (.2820, .5530, .1420), .0170, .0120, "y", 40)

    fuse(P, "GREEN", .0035, adapter, 3)
    cyl(P, "GREENL", (.2820, .5595, .1420), .0120, .0020, "y", 40, bevel=.0005)            # core plug
    for y in (.4720, .5520):
        for z in (.1180, .1660):
            hexb(P, "STEEL", (.2065, y, z), .0060, .0070, "x")
        for z in (.1100, .1740):
            hexb(P, "STEEL", (.3060, y, z), .0060, .0070, "x")
    # oil feed: banjo on top of the bearing housing, sleeved pipe down to the head
    cyl(P, "GREEN", (TX, .6370, .0740), .0110, .0160, "y", 32, bevel=.0010)
    cyl(P, "STEEL", (TX, .6470, .0740), .0090, .0070, "y", 32, bevel=.0008)
    hexb(P, "STEEL", (TX, .6540, .0740), .0070, .0080, "y")
    wire(P, "GREEN", [(TX, .6470, .0740), (.3420, .6480, .0730), (.3130, .6330, .0720), (.2860, .6000, .0700), (.2740, .5740, .0660), (.2730, .5560, .0640)], .0045, 5)
    cyl(P, "GREENL", (.2740, .5740, .0660), .0065, .0180, "y", 24, bevel=.0010)
    hexb(P, "STEEL", (.2730, .5530, .0640), .0075, .0080, "y")
