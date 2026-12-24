"""Saildrive 150S: leg, gear housing, dipstick and drain plug, modelled cleanly (no scans).

Shapes follow the owner's photos and the exploded views in Volvo Penta's 130S/150S workshop manual."""
import bmesh, math, bpy
from kit import *  # noqa: F401,F403
from kit import fuse, cut, cyl, box, hexb, torus, turned, wire, clip, prism_x, finish, col, B, MATS

for n, src in (("ALLOY", "SILVER"), ("LEGP", "ALU")):
    if n not in MATS:
        MATS[n] = MATS[src].copy()
        MATS[n].name = n

SHAFT = -.30                                     # propeller shaft centre
SLOTS = (-.1740, -.1965, -.2190)                 # three square water inlets, spacing as in the photo
SLOTX, PLUGX = .4545, .575
AFT = .607


def step(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def smin(a, b, k):
    h = max(k - abs(a - b), 0) / k
    return min(a, b) - h * h * k / 4


def leg_field(x, y, z):
    """negative inside the casting: a rounded blade blended into a round shaft housing at the foot"""
    x0 = .402 + .010 * (1 - step(-.33, .06, y))
    x1 = .600
    mid, half = (x0 + x1) / 2, (x1 - x0) / 2
    u = (x - mid) / half
    w = .0475 * (1 - .22 * step(.25, 1.0, u))
    n = 2.5
    f = (abs(u) ** n + abs(z / w) ** n) ** (1 / n)
    blade = (f - 1) * w * 1.15
    bottom = -.352 - .013 * step(.42, .54, x)
    d = bottom - y
    R = .036
    blade = min(max(blade, d), -R) + math.hypot(max(blade + R, 0), max(d + R, 0))               # rounded where the sides meet the underside
    r = -.060 + .1215 * step(.36, .603, x)
    hub = math.hypot(y - SHAFT - .0005, z) - r
    hub = max(hub, x - .640)
    return smin(blade, hub, .046)


def ray(o, d):
    a, b = 0.0, .30
    for _ in range(26):
        m = (a + b) / 2
        if leg_field(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) < 0:
            a = m
        else:
            b = m
    return tuple(o[i] + d[i] * a for i in range(3))


def leg_skin():
    N, TOP, KNEE = 112, .098, -.285
    cx = .505
    ang = [math.atan2(.052 * math.sin(2 * math.pi * k / N), .098 * math.cos(2 * math.pi * k / N)) for k in range(N)]
    rings = []
    ys = [TOP - (TOP + .12) * i / 14 for i in range(15)] + [-.12 - (.165) * i / 30 for i in range(1, 31)]
    for y in ys:
        rings.append([ray((cx, y, 0), (math.cos(a), 0, math.sin(a))) for a in ang])
    M = 34
    for j in range(1, M):
        p = math.pi / 2 * j / M
        rings.append([ray((cx, KNEE, 0), (math.cos(a) * math.cos(p), -math.sin(p), math.sin(a) * math.cos(p))) for a in ang])
    bm = bmesh.new()
    V = [[bm.verts.new(B(q)) for q in r] for r in rings]
    tip = bm.verts.new(B(ray((cx, KNEE, 0), (0, -1, 0))))
    for r0, r1 in zip(V, V[1:]):
        for k in range(N):
            bm.faces.new((r0[k], r0[(k + 1) % N], r1[(k + 1) % N], r1[k]))
    for k in range(N):
        bm.faces.new((V[-1][k], V[-1][(k + 1) % N], tip))
    bm.faces.new(V[0])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("leg")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("leg", me)
    col.objects.link(o)
    return finish(o, "leg", "LEGP")


def build_leg():
    P = "leg"
    leg = leg_skin()
    low = min(leg_y for leg_y in (ray((PLUGX, -.285, 0), (0, -1, 0))[1],))

    def aft_face():
        box(P, "LEGP", (AFT + .06, SHAFT, 0), (.12, .20, .20))

    cut(leg, "LEGP", aft_face)

    def water():
        for y in SLOTS:
            box(P, "CAST", (SLOTX, y, 0), (.0125, .0115, .16))         # right through the leg
        box(P, "CAST", (SLOTX, -.1965, 0), (.018, .072, .040))         # one chamber behind the three slots
        cyl(P, "CAST", (SLOTX, -.30, 0), .0105, .17, "y", 40)          # channel down to the intake underneath

    cut(leg, "CAST", water)

    def recess():
        cyl(P, "LEGP", (PLUGX, low - .0125, 0), .0165, .030, "y", 48)  # flat seat for the drain plug
        turned(P, "LEGP", (SLOTX, ray((SLOTX, -.285, 0), (0, -1, 0))[1] - .001, 0), (0, 1, 0), [(0, 0), (0, .0150), (.0055, .0100), (.0055, 0)], 40)

    cut(leg, "LEGP", recess)
    # round flange that bolts to the gear housing, above the hull
    turned(P, "LEGP", (.504, .092, 0), (0, 1, 0), [(0, 0), (0, .108), (.003, .111), (.017, .111), (.020, .108), (.020, 0)], 96)
    for k in range(8):
        a = math.pi / 8 + k * math.pi / 4
        cyl(P, "STEEL", (.504 + .100 * math.cos(a), .088, .100 * math.sin(a)), .0070, .009, "y", 24, bevel=.0008)
    # drain plug with its washer, under the aft end of the foot
    seat = low + .0025
    Q = "sdrain"
    cyl(Q, "COPPER", (PLUGX, seat - .001, 0), .0135, .0022, "y", 40, bevel=.0004)
    cyl(Q, "STEEL", (PLUGX, seat - .0030, 0), .0118, .0022, "y", 40, bevel=.0005)
    hexb(Q, "STEEL", (PLUGX, seat - .0075, 0), .0095, .0075, "y")
    cyl(Q, "BLACK", (PLUGX, seat - .0115, 0), .0036, .0010, "y", 24)
    # shaft housing: the round carrier that closes the foot and carries the propeller shaft
    P = "lower"
    turned(P, "LEGP", (AFT - .002, SHAFT, 0), (1, 0, 0), [(0, 0), (0, .0575), (.006, .0575), (.008, .0555), (.008, .0430), (.040, .0395), (.043, .0340), (.046, .0320), (.046, 0)], 80)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        cyl(P, "STEEL", (AFT + .008, SHAFT + .0495 * math.cos(a), .0495 * math.sin(a)), .0048, .006, "x", 24, bevel=.0006)
    cyl(P, "STEEL", (.688, SHAFT, 0), .018, .105, "x", 48, bevel=.003)


def build_upper():
    P = "driveupper"
    CX = .500

    def lower_case():
        box(P, "ALLOY", (CX, .212, 0), (.150, .116, .150))
        cyl(P, "ALLOY", (.504, .160, 0), .109, .024, "y", 96)
        cyl(P, "ALLOY", (.504, .149, 0), .119, .011, "y", 96)
        cyl(P, "ALLOY", (CX - .002, .215, 0), .083, .100, "y", 72)

    fuse(P, "ALLOY", .006, lower_case, 3)

    for sd in (1, -1):                                                 # cooling ribs on both sides
        for i in range(9):
            box(P, "ALLOY", (.434 + i * .0165, .216, sd * .0800), (.0042, .100, .0200), .0014)
        for y in (.196, .236):
            box(P, "ALLOY", (CX, y, sd * .0790), (.150, .0042, .0180), .0014)
        for i in range(7):                                             # feet running down onto the round base
            box(P, "ALLOY", (.449 + i * .0170, .177, sd * .0880), (.0042, .022, .030), .0014)

    def joint():
        box(P, "ALLOY", (CX, .272, 0), (.168, .013, .176))
        for x in (.424, CX, .576):
            for sd in (1, -1):
                cyl(P, "ALLOY", (x, .276, sd * .083), .0125, .040, "y", 32)
        for sd in (1, -1):
            cyl(P, "ALLOY", (.579, .276, sd * .034), .0110, .040, "y", 32)

    fuse(P, "ALLOY", .002, joint, 2)
    for x, z in [(x, sd * .083) for x in (.424, CX, .576) for sd in (1, -1)] + [(.579, .034), (.579, -.034)]:
        cyl(P, "STEEL", (x, .3005, z), .0078, .010, "y", 28, bevel=.0008)      # socket head bolts
        hexb(P, "BLACK", (x, .3057, z), .0040, .0008, "y")

    def shell(e):
        """side view across the engine: upright sides, big round shoulders, flat top"""
        r, top, half = .040, .358, .074
        pts = [(.276, -half - e)]
        for i in range(9):
            a = math.pi / 2 * i / 8
            pts.append((top - r + (r + e) * math.sin(a), -half + r - (r + e) * math.cos(a)))
        return pts + [(y, -z) for y, z in pts[::-1]]

    def upper_case():
        prism_x(P, "ALLOY", shell(0), CX, .146)

    fuse(P, "ALLOY", .006, upper_case, 3)
    for i in range(7):                                                 # ribs that wrap over the shoulders
        prism_x(P, "ALLOY", shell(.0055), .443 + i * .0190, .0044, .0012)

    def lid():                                                         # cover that carries the shift shaft
        box(P, "ALLOY", (.468, .3640, .030), (.076, .012, .084))
        cyl(P, "ALLOY", (.461, .376, .061), .0215, .024, "y", 48)
        for x in (.440, .497):
            for z in (-.002, .058):
                cyl(P, "ALLOY", (x, .3655, z), .0095, .013, "y", 28)

    fuse(P, "ALLOY", .002, lid, 2)
    for x in (.440, .497):
        for z in (-.002,):
            hexb(P, "STEEL", (x, .3755, z), .0085, .007, "y")
            cyl(P, "STEEL", (x, .383, z), .0040, .012, "y", 24)
    hexb(P, "STEEL", (.497, .3755, .058), .0085, .007, "y")
    cyl(P, "BLACK", (.497, .3855, .058), .0055, .018, "y", 24, bevel=.002)     # rubber cap on a stud

    def dip_tube():
        turned(P, "ALLOY", (.548, .262, -.0820), (0, 1, 0), [(0, 0), (0, .0175), (.060, .0175), (.085, .0195), (.110, .0195), (.110, 0)], 48)
        box(P, "ALLOY", (.548, .310, -.068), (.024, .080, .028))

    fuse(P, "ALLOY", .002, dip_tube, 2)
    Q = "sdip"
    turned(Q, "RED", (.548, .372, -.0820), (0, 1, 0), [(0, 0), (0, .0205), (.0070, .0205), (.0085, .0190), (.0085, 0)], 48)

    def grip():
        prism_x(Q, "RED", [(.378, -.0940), (.392, -.0920), (.402, -.1010), (.4095, -.1010), (.4095, -.0630), (.402, -.0630), (.392, -.0720), (.378, -.0700)], .548, .0095)

    fuse(Q, "RED", .0020, grip, 2)

    # black adapter plate and bell flange towards the engine
    turned(P, "BLACK", (.402, .245, 0), (1, 0, 0), [(0, 0), (0, .132), (.005, .134), (.010, .130), (.016, .112), (.024, .098), (.024, 0)], 96)
    for k in range(8):
        a = math.pi / 8 + k * math.pi / 4
        cyl(P, "STEEL", (.4135, .245 + .117 * math.cos(a), .117 * math.sin(a)), .0110, .003, "x", 28)
        hexb(P, "STEEL", (.4175, .245 + .117 * math.cos(a), .117 * math.sin(a)), .0085, .008, "x")

    def mating():
        box(P, "ALLOY", (.4300, .262, 0), (.012, .190, .168))
        for sd in (1, -1):
            for y in (.200, .322):
                cyl(P, "ALLOY", (.4320, y, sd * .078), .0140, .016, "x", 32)

    fuse(P, "ALLOY", .003, mating, 2)
    for sd in (1, -1):
        for y in (.200, .322):
            hexb(P, "STEEL", (.4440, y, sd * .080), .0085, .009, "x")

    def bearing_cover():
        box(P, "ALLOY", (.5790, .323, 0), (.010, .070, .070))
        cyl(P, "ALLOY", (.5850, .323, 0), .023, .012, "x", 48)

    fuse(P, "ALLOY", .0025, bearing_cover, 2)
    for sy in (1, -1):
        for sz in (1, -1):
            hexb(P, "STEEL", (.5865, .323 + sy * .026, sz * .026), .0072, .007, "x")

    def arm():                                                         # tail arm to the rear rubber mount
        prism_x(P, "ALLOY", [(.170, -.036), (.170, .036), (.262, .036), (.262, -.036)], .590, .060)
        cyl(P, "ALLOY", (.686, .246, 0), .050, .104, "z", 72)
        for sd in (1, -1):
            box(P, "ALLOY", (.632, .232, sd * .034), (.095, .062, .016))
        box(P, "ALLOY", (.632, .249, 0), (.095, .014, .070))

    fuse(P, "ALLOY", .004, arm, 3)
    torus(P, "ALLOY", (.686, .246, .052), .0440, .0035, "z")
    torus(P, "ALLOY", (.686, .246, -.052), .0440, .0035, "z")
    cyl(P, "RUBBER", (.686, .246, 0), .0400, .1080, "z", 64)

    # oil hose with its capped end, clipped beside the housing
    hexb(P, "STEEL", (.500, .182, -.1000), .0110, .010, "y")
    wire(P, "BLACK", [(.500, .186, -.1000), (.500, .205, -.1040), (.496, .235, -.1100), (.490, .262, -.1100), (.488, .286, -.1080)], .0065, 5)
    box(P, "STEEL", (.4900, .2850, -.1010), (.024, .003, .034), .001)
    clip(P, (.4885, .2940, -.1085), .0080, "y")
    cyl(P, "STEEL", (.4885, .3065, -.1085), .0150, .010, "y", 40, bevel=.0015)
    cyl(P, "STEEL", (.4885, .2990, -.1085), .0085, .010, "y", 28)
