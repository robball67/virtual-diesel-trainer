"""Alternator, 14 V 115 A, modelled cleanly (no scan).

Shape follows the owner's photo and drawing 28695 (Alternator) in Volvo's parts catalogue: slotted
front and rear housings with the stator between them, an ear for the adjusting strap, two lower lugs
for the long pivot bolt, and a black cover behind."""
import math, bmesh, bpy
from kit import *  # noqa: F401,F403
from kit import fuse, cut, box, cyl, hexb, torus, turned, finish, col, B

P = "alternator"
AY, AZ = .36, .22                                # shaft
PIV, EAR = (.297, .203), (.411, .194)            # bolt A and bolt B, as in src/frontface.js
R = .0600                                        # housing radius


def at(a, r):
    return AY + r * math.cos(a), AZ + r * math.sin(a)


def comb(slots, seg=6):
    """many separate slot cutters in one mesh. slot = (angle, r0, r1, x0, x1, width): a bar with round
    ends, r0 to r1 from the shaft, pushed along the shaft from x0 to x1"""
    bm = bmesh.new()
    for a, r0, r1, x0, x1, w in slots:
        h = w / 2
        out = [(r1 - h + h * math.sin(math.pi * k / seg), h * math.cos(math.pi * k / seg)) for k in range(seg + 1)]
        out += [(r0 + h - h * math.sin(math.pi * k / seg), -h * math.cos(math.pi * k / seg)) for k in range(seg + 1)]
        c, s = math.cos(a), math.sin(a)
        ring = [[bm.verts.new(B((x, AY + r * c - t * s, AZ + r * s + t * c))) for r, t in out] for x in (x0, x1)]
        n = len(out)
        bm.faces.new(ring[0])
        bm.faces.new(ring[1][::-1])
        for i in range(n):
            bm.faces.new((ring[0][i], ring[0][(i + 1) % n], ring[1][(i + 1) % n], ring[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("comb")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("comb", me)
    col.objects.link(o)
    return finish(o, P, "ALU")


def soften(o, w):
    md = o.modifiers.new("soft", "BEVEL")
    md.width, md.segments, md.limit_method, md.angle_limit = w, 2, "ANGLE", math.radians(50)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier=md.name)


def arm(p, x, w, r, inner, width):
    """tapered arm from the housing out to a lug at p = (y, z)"""
    dy, dz = p[0] - AY, p[1] - AZ
    L = math.hypot(dy, dz)
    u, v = (dy / L, dz / L), (-dz / L, dy / L)
    a, b = (AY + u[0] * inner, AZ + u[1] * inner), p
    prism_x(P, "ALU", [(a[0] + v[0] * width, a[1] + v[1] * width), (b[0] + v[0] * r, b[1] + v[1] * r),
                       (b[0] - v[0] * r, b[1] - v[1] * r), (a[0] - v[0] * width, a[1] - v[1] * width)], x, w)
    cyl(P, "ALU", (x, *p), r, w, "x", 40)


BOLTS = [math.radians(d) for d in (28, 118, 208, 298)]             # four through bolts
FREE = lambda a, gaps: all(abs((a - g + math.pi) % (2 * math.pi) - math.pi) > w for g, w in gaps)
A_EAR, A_PIV = math.atan2(EAR[1] - AZ, EAR[0] - AY), math.atan2(PIV[1] - AZ, PIV[0] - AY)


def front():
    def body():
        turned(P, "ALU", (0, AY, AZ), (1, 0, 0), [
            (-.3460, .0120), (-.3460, .0245), (-.3425, .0265), (-.3405, .0420), (-.3370, .0520), (-.3300, .0580), (-.3220, R),
            (-.3050, R), (-.3050, .0560), (-.3220, .0555), (-.3310, .0515), (-.3350, .0420), (-.3365, .0265), (-.3365, .0120), (-.3460, .0120)], 96)
        arm(EAR, -.3420, .0180, .0140, .034, .0190)
        arm(PIV, -.3420, .0180, .0145, .044, .0200)
        for a in BOLTS:
            cyl(P, "ALU", (-.3160, *at(a, .0605)), .0066, .0220, "x", 28)

    o = fuse(P, "ALU", .0012, body, 2)
    gaps = [(A_EAR, .38), (A_PIV, .36)] + [(a, .16) for a in BOLTS]
    n, m = 34, 21
    cut(o, "ALU", lambda: comb(
        [(2 * math.pi * k / n, .0500, .0700, -.36, -.3110, .0062) for k in range(n) if FREE(2 * math.pi * k / n, gaps)]))
    inner = [(2 * math.pi * k / m, .0300, .0455, -.36, -.33, .0066) for k in range(m) if k % 7]
    cut(o, "ALU", lambda: comb(inner))
    cut(o, "CAST", lambda: [cyl(P, "CAST", (-.342, *p), .0052, .05, "x", 24) for p in (EAR, PIV)])
    soften(o, .0006)
    for k in range(3):                                             # screws of the bearing plate
        a = 2 * math.pi * k / 3
        cyl(P, "STEEL", (-.3420, *at(a, .0360)), .0048, .0040, "x", 24, bevel=.0006)
        hexb(P, "BLACK", (-.3442, *at(a, .0360)), .0024, .0006, "x")


def stator():
    turned(P, "STATOR", (0, AY, AZ), (1, 0, 0), [(-.3060, .046), (-.3060, .0572)] + [
        (-.3060 + .0440 * (k + d) / 11, .0572 + (.0012 if d in (.12, .82) else 0)) for k in range(11) for d in (.02, .12, .82, .92)] + [
        (-.2620, .0572), (-.2620, .046), (-.3060, .046)], 72)
    for x in (-.3160, -.2520):
        torus(P, "COPPERW", (x, AY, AZ), .0465, .0070, "x")        # winding ends, seen through the slots
    cyl(P, "CAST", (-.2850, AY, AZ), .0400, .0860, "x", 64)
    cyl(P, "CAST", (-.3290, AY, AZ), .0280, .0060, "x", 48)
    for a in BOLTS:
        cyl(P, "STEEL", (-.2850, *at(a, .0612)), .0028, .0560, "x", 20)


def rear():
    def body():
        turned(P, "ALU", (0, AY, AZ), (1, 0, 0), [
            (-.2620, .0560), (-.2620, R), (-.2260, R), (-.2170, .0575), (-.2120, .0510), (-.2110, .0400), (-.2110, .0100),
            (-.2160, .0100), (-.2160, .0400), (-.2185, .0500), (-.2270, .0555), (-.2620, .0560)], 96)
        arm(PIV, -.2350, .0180, .0145, .044, .0180)
        for a in BOLTS:
            cyl(P, "ALU", (-.2500, *at(a, .0605)), .0066, .0240, "x", 28)
        cyl(P, "ALU", (-.2300, *at(math.radians(2), .0600)), .0080, .0560, "x", 32)       # round housing of the suppressor

    o = fuse(P, "ALU", .0012, body, 2)
    gaps = [(A_PIV, .36), (math.radians(2), .2)] + [(a, .16) for a in BOLTS]
    n = 26
    cut(o, "ALU", lambda: comb([(2 * math.pi * k / n, .0520, .0700, -.2500, -.2330, .0072) for k in range(n) if FREE(2 * math.pi * k / n, gaps)]))
    cut(o, "ALU", lambda: comb([(2 * math.pi * k / 18, .0230, .0440, -.23, -.20, .0062) for k in range(18)]))
    cut(o, "CAST", lambda: cyl(P, "CAST", (-.235, *PIV), .0052, .05, "x", 24))
    soften(o, .0006)
    for a in BOLTS:
        hexb(P, "STEEL", (-.2360, *at(a, .0612)), .0050, .0050, "x")


def cover():
    """black cover over the connections behind"""
    def shell():
        cyl(P, "BLACK", (-.2020, AY, AZ), .0530, .0200, "x", 72)
        box(P, "BLACK", (-.2020, AY + .030, AZ + .034), (.0200, .044, .036))

    o = fuse(P, "BLACK", .0030, shell, 3)
    cut(o, "BLACK", lambda: box(P, "BLACK", (-.2020, AY - .046, AZ), (.05, .050, .14)))
    for k in range(5):
        box(P, "BLACK", (-.1915, AY + .004 + k * .008, AZ - .010), (.0020, .0030, .040), .0006)
    for p in ((AY + .036, AZ - .026), (AY - .010, AZ + .036)):
        hexb(P, "STEEL", (-.1905, *p), .0050, .0040, "x")
    cyl(P, "BRASS", (-.1860, AY + .036, AZ + .038), .0030, .0140, "x", 20)
    cyl(P, "RED", (-.1840, AY + .036, AZ + .038), .0095, .0140, "x", 32, bevel=.0030)     # boot on the B+ terminal
    cyl(P, "BLACK", (-.1860, AY + .012, AZ + .040), .0055, .0100, "x", 24, bevel=.0015)   # charging lamp wire


def pulley_cup():
    turned(P, "STEEL", (0, AY, AZ), (1, 0, 0), [(-.3905, .0100), (-.3905, .0290), (-.4080, .0290), (-.4110, .0310), (-.4120, .0335),
                                                (-.4110, .0355), (-.4080, .0360), (-.3850, .0350), (-.3850, .0100), (-.3905, .0100)], 80)
    cyl(P, "STEEL", (-.3500, AY, AZ), .0225, .0120, "x", 56, bevel=.0010)
    cyl(P, "STEEL", (-.3480, AY, AZ), .0290, .0030, "x", 64, bevel=.0008)


def pivot():
    cyl(P, "STEEL", (-.2700, *PIV), .0048, .1050, "x", 24)
    cyl(P, "STEEL", (-.2245, *PIV), .0120, .0030, "x", 32, bevel=.0006)
    hexb(P, "STEEL", (-.2190, *PIV), .0090, .0085, "x")

    def bracket():
        cyl(P, "GREEN", (-.2885, *PIV), .0135, .0880, "x", 36)
        box(P, "GREEN", (-.3100, PIV[0] - .006, .1530), (.0360, .0260, .1000))

    fuse(P, "GREEN", .0030, bracket, 3)


def build_alternator():
    stator()
    front()
    rear()
    cover()
    pulley_cup()
    pivot()
