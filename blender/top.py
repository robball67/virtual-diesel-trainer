"""Top of the engine: rocker arm casing and valve cover, modelled cleanly (no scans).

Shapes follow the owner's photo from above and drawing 24498 (Cylinder Head) in Volvo's parts
catalogue: a scalloped casing (item 23) stands on the head, and the cover (item 36) closes it."""
import math, bmesh, bpy
from kit import *  # noqa: F401,F403
from kit import fuse, cut, box, cyl, hexb, turned, finish, col, B, MATS

XS = (-.21, -.07, .07, .21)                     # cylinder centres; the injectors stand in the scallops
HEAD, CASE, FLANGE, BODY, DOME = .5490, .5945, .6030, .6195, .6315
BOLTS = (-.14, 0, .14)


def scallops(z_out, z_in, half, x0, x1):
    """injector side from front to back: straight lobes with a scallop at every injector"""
    p = [(x0, z_out)]
    for x in XS:
        p += [(x - half, z_out), (x - half, z_in), (x + half, z_in), (x + half, z_out)]
    return p + [(x1, z_out)]


def outline(notch=0.0):
    p = scallops(-.1120, -.0880, .0300, -.2900, .2820)
    p += [(.2820, 0), (.2520, 0), (.2520, .1080)]
    if notch:
        for x in BOLTS[::-1]:
            p += [(x + .0190, .1080), (x + .0190, .1080 - notch), (x - .0190, .1080 - notch), (x - .0190, .1080)]
    return p + [(-.2900, .1080)]


def dome():
    p = scallops(-.1060, -.0440, .0340, -.2830, .2750)
    p += [(.2750, -.0070), (.2440, -.0070), (.2440, .1000)]
    for x in BOLTS[::-1]:
        p += [(x + .0260, .1000), (x + .0260, .0800), (x - .0260, .0800), (x - .0260, .1000)]
    return p + [(-.2830, .1000)]


def turn(a, b, c):
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])


def inset(p, d):
    """move every side of a right-angled outline inwards by d"""
    out, n = [], len(p)
    for i in range(n):
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]
        u = [((q[0] - o[0]) / math.dist(o, q), (q[1] - o[1]) / math.dist(o, q)) for o, q in ((a, b), (b, c))]
        out.append((b[0] - d * (u[0][1] + u[1][1]), b[1] + d * (u[0][0] + u[1][0])))
    return out


def rounded(p, r_out, r_in, seg=8):
    """round the corners: r_out where the outline bulges, r_in in the scallops"""
    out, n = [], len(p)
    for i in range(n):
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]
        la, lc = math.dist(a, b), math.dist(b, c)
        r = min(r_out if turn(a, b, c) > 0 else r_in, la * .49, lc * .49)
        ua, uc = ((a[0] - b[0]) / la, (a[1] - b[1]) / la), ((c[0] - b[0]) / lc, (c[1] - b[1]) / lc)
        o = (b[0] + r * (ua[0] + uc[0]), b[1] + r * (ua[1] + uc[1]))
        for k in range(seg + 1):
            t = math.pi / 2 * k / seg
            out.append((o[0] - r * (uc[0] * math.cos(t) + ua[0] * math.sin(t)), o[1] - r * (uc[1] * math.cos(t) + ua[1] * math.sin(t))))
    return out


def slab(P, mat, pts, y0, y1, bevel=0.0, segs=3, rows=1):
    """flat outline pts = [(x, z)] standing from y0 to y1; the bevel rounds the top and bottom
    edges, rows adds points up the side so baked shading stays in the corners"""
    bm = bmesh.new()
    R = [[bm.verts.new(B((x, y0 + (y1 - y0) * k / rows, z))) for x, z in pts] for k in range(rows + 1)]
    n = len(pts)
    bm.faces.new(R[0])
    bm.faces.new(R[-1][::-1])
    for lo, hi in zip(R, R[1:]):
        for i in range(n):
            bm.faces.new((lo[i], hi[i], hi[(i + 1) % n], lo[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("slab")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("slab", me)
    col.objects.link(o)
    return finish(o, P, mat, bevel, segs)


def ring_wall(P, mat, p, wall, y0, y1, r=(.0120, .0110), bevel=0.0, rows=1):
    o = slab(P, mat, rounded(p, *r), y0, y1, bevel, 3, rows)
    cut(o, mat, lambda: slab(P, mat, rounded(inset(p, wall), max(r[0] - wall, .002), r[1] + wall), y0 - .01, y1 + .01))
    return o


def build_casing():
    P, p = "rockercase", outline()
    ring_wall(P, "BLACK", inset(p, -.0006), .0100, HEAD, HEAD + .0016)                     # lower gasket
    ring_wall(P, "GREEN", inset(p, .0025), .0050, HEAD + .0010, CASE - .0010, rows=6)              # wall round the rocker gear
    ring_wall(P, "GREEN", p, .0090, HEAD + .0016, HEAD + .0076, bevel=.0014)               # foot
    ring_wall(P, "GREEN", p, .0090, CASE - .0076, CASE - .0016, bevel=.0014)               # top flange
    ring_wall(P, "BLACK", inset(p, -.0006), .0100, CASE - .0016, CASE)                     # cover gasket
    for x in BOLTS + (-.265,):                                                             # bolt columns in the wall
        cyl(P, "GREEN", (x, (HEAD + CASE) / 2, .1035), .0070, CASE - HEAD - .006, "y", 28)
    for x in (-.14, 0, .14):                                                               # stiffening ribs on the lobes
        box(P, "GREEN", (x, (HEAD + CASE) / 2, -.1100), (.0060, CASE - HEAD - .008, .0040), .0012)


def build_cover():
    P = "rocker"
    p, q, d = outline(), outline(.0180), dome()
    o = slab(P, "GREEN", rounded(p, .0120, .0110), CASE, FLANGE, .0016)                    # bolting flange
    cut(o, "GREEN", lambda: slab(P, "GREEN", rounded(inset(p, .0100), .004, .020), CASE - .01, FLANGE + .01))
    o = slab(P, "GREEN", rounded(inset(q, .0030), .0110, .0090), FLANGE - .0020, BODY, .0050, 5)
    cut(o, "CAST", lambda: slab(P, "CAST", rounded(inset(q, .0075), .0060, .0120), FLANGE - .01, BODY - .0025))
    o = slab(P, "GREEN", rounded(d, .0140, .0160, 10), BODY - .0040, DOME, .0045, 5)
    cut(o, "CAST", lambda: slab(P, "CAST", rounded(inset(d, .0050), .0090, .0200), BODY - .01, DOME - .0030))

    def eights():                                                                          # two round core covers, joined
        for x in (-.2280, -.1300):
            cyl(P, "GREEN", (x, DOME, .0600), .0345, .0060, "y", 72)
        box(P, "GREEN", (-.1790, DOME, .0600), (.0600, .0060, .0260))

    e = fuse(P, "GREEN", .0016, eights, 3)

    def pockets():
        for x in (-.2280, -.1300):
            cyl(P, "GREEN", (x, DOME + .0030, .0600), .0275, .0036, "y", 64)

    cut(e, "GREEN", pockets)

    def bosses():
        box(P, "GREEN", (-.0450, DOME, .0230), (.0800, .0060, .0800))                      # seat of the crankcase breather
        box(P, "GREEN", (-.0450, DOME, -.0250), (.0420, .0044, .0260))
        box(P, "GREEN", (-.1580, DOME, -.0260), (.0220, .0050, .0920))                     # seat of the oil filler
        cyl(P, "GREEN", (-.1580, DOME, -.0260), .0360, .0044, "y", 64)
        box(P, "GREEN", (-.2690, DOME, .0040), (.0190, .0050, .0560))                      # small plate at the front

    fuse(P, "GREEN", .0018, bosses, 3)
    for z in (-.0140, .0220):
        cyl(P, "STEEL", (-.2690, DOME + .0030, z), .0045, .0020, "y", 24, bevel=.0006)
    for x in (-.0330, .0270):                                                              # two bolts for the oil trap inside
        box(P, "GREEN", (x, DOME, -.0780), (.0070, .0044, .0400), .0016)
        cyl(P, "GREENL", (x, DOME + .0040, -.0800), .0085, .0050, "y", 32, bevel=.0010)
    for x in XS:                                                                           # sealed nuts on the four studs
        z = -.0640
        cyl(P, "GREENL", (x, BODY + .0008, z), .0135, .0020, "y", 36, bevel=.0005)
        hexb(P, "GREENL", (x, BODY + .0058, z), .0098, .0085, "y")
        turned(P, "GREENL", (x, BODY + .0095, z), (0, 1, 0), [(0, 0), (0, .0078), (.0040, .0072), (.0072, .0045), (.0084, 0)], 32)
    for x in BOLTS:                                                                        # flange bolts beside the heat exchanger
        cyl(P, "STEEL", (x, FLANGE + .0008, .1000), .0098, .0018, "y", 32)
        hexb(P, "STEEL", (x, FLANGE + .0048, .1000), .0078, .0070, "y")
