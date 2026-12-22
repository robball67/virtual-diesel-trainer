"""Build the engine's internal parts and export assets/internals.glb.

Run from the repo root (a Python 3.13 venv with `pip install bpy numpy`), then bake the shading:
  python blender/build_internals.py
  python blender/bake_ao.py assets/internals.glb --each

Sizes come from the D2-55/75 workshop manual, technical data, group 20: bore 84 mm, stroke
100 mm, piston 87.7 mm high with the pin 47.7 mm below the crown, pin 28 mm, main journals
68 mm, big-end journals 52 mm, valve stems 7 mm. The cylinder spacing (140 mm) is the trainer's own
and wider than the real engine; shapes not given in the manual are representative.

Every node is modelled round its own working axis (the crank round the crank line, a piston
round its pin, ...). src/internals.js places copies, moves them with the engine and spreads
them out in the teardown view.
"""
import os, sys, math, bpy, bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403

OUT = os.path.join(ROOT, "assets", "internals.glb")
TAU = 2 * math.pi
R = .05            # crank throw, half the stroke
ROD = .15
THROW = [1, -1, -1, 1]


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


def lathe_y(part, mat, prof, steps=72, arc=TAU):
    """solid of revolution about the trainer Y axis; prof = [(r, y)], closed. arc < a full turn leaves a gap."""
    full = arc > TAU - 1e-6
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, y)) for r, y in prof]
    es = [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    geom = vs + es
    if not full:
        geom = geom + [bm.faces.new(vs)]
    bmesh.ops.spin(bm, geom=geom, cent=(0, 0, 0), axis=(0, 0, 1), angle=arc, steps=steps, use_merge=full)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("lathe")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("lathe", me)
    col.objects.link(o)
    return finish(o, part, mat)


def arc(cy, cz, r, a0, a1, n):
    """points on a circle; angles in degrees from +y towards +z."""
    return [(cy + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cz + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def gear(part, mat, teeth, w, x=0.0, bore=0.0, web=None):
    """spur gear, module 2 mm, a tooth centred on +y."""
    rp = teeth * .001
    ra, rf = rp + .0017, rp - .0023
    p = TAU / teeth
    pts = []
    for k in range(teeth):
        for f, r in ((-.36, rf), (-.25, rp), (-.13, ra), (.13, ra), (.25, rp), (.36, rf)):
            t = (k + f) * p
            pts.append((r * math.cos(t), r * math.sin(t)))
    g = prism_x(part, mat, pts, x, w)
    g.data.materials.clear()
    g.data.materials.append(MATS[mat])

    def holes():
        if bore:
            cyl(part, mat, (x, 0, 0), bore, w * 2, "x", 40)
        if web:                                                     # dished faces between hub and rim
            hub, rim = web
            for sd in (1, -1):
                lathe_x(part, mat, 0, [(x + sd * w * .28, hub), (x + sd * w, hub), (x + sd * w, rim), (x + sd * w * .28, rim), (x + sd * w * .28, hub)], 64)
    if bore or web:
        cut(g, mat, holes)
    return g


# ===================== crankshaft =====================
P = "crank"
for x, s in zip(XS, THROW):
    cyl(P, "SILVER", (x, s * R, 0), .026, .032, "x", 56)                       # big-end journal
    for d in (-1, 1):
        xw = x + d * .0215
        # web: a waist round the pin and the main journal, with a counterweight sector opposite
        a = 0 if s > 0 else 180
        pts = arc(s * R, 0, .034, a - 80, a + 80, 14) + arc(0, 0, .043, a + 78, a + 118, 5) \
            + arc(0, 0, .064, a + 122, a + 238, 22) + arc(0, 0, .043, a + 242, a + 282, 5)
        prism_x(P, "STEEL", pts, xw, .013, .0018)
mains = [(-.302, XS[0] - .028)] + [(XS[i] + .028, XS[i + 1] - .028) for i in range(3)] + [(XS[3] + .028, .302)]
for a, b in mains:
    cyl(P, "SILVER", ((a + b) / 2, 0, 0), .034, b - a, "x", 64, bevel=.001)
lathe_x(P, "STEEL", 0, [(-.40, 0), (-.40, .0135), (-.397, .015), (-.345, .015), (-.345, .019), (-.301, .019), (-.301, 0)], 48)
box(P, "STEEL", (-.372, .015, 0), (.024, .006, .005), .001)                    # key for the pulley
cyl(P, "STEEL", (.3075, 0, 0), .044, .011, "x", 64, bevel=.0012)               # flywheel flange

# ===================== main bearing caps (one, copied to five places) =====================
P = "maincap"
prism_x(P, "CAST", arc(0, 0, .0355, 90, 270, 28) + [(0, -.052), (-.030, -.052), (-.046, -.036), (-.046, .036), (-.030, .052), (0, .052)],
        0, .026, .0015)
prism_x(P, "BRASS", arc(0, 0, .0355, 90, 270, 28) + arc(0, 0, .0342, 270, 90, 28), 0, .022)     # bearing shell
for sd in (1, -1):
    hexb(P, "STEEL", (0, -.034, sd * .044), .0075, .009)
    cyl(P, "STEEL", (0, .012, sd * .044), .0045, .034, "y", 20)

# ===================== flywheel =====================
P = "flydisc"
lathe_x(P, "STEEL", 0, [(.314, 0), (.314, .06), (.319, .064), (.319, .118), (.314, .122), (.314, .137), (.344, .137), (.344, 0)], 112)
RT = 110                                                                       # ring gear teeth
pts = []
for k in range(RT):
    for f, r in ((-.3, .1385), (-.16, .1445), (.16, .1445), (.3, .1385)):
        t = (k + f) * TAU / RT
        pts.append((r * math.cos(t), r * math.sin(t)))
prism_x(P, "SILVER", pts, .323, .012)
for i in range(6):
    t = i / 6 * TAU
    hexb(P, "STEEL", (.347, .028 * math.cos(t), .028 * math.sin(t)), .0068, .007, "x")
for i in range(8):
    t = (i + .5) / 8 * TAU
    hexb(P, "BLACK", (.346, .105 * math.cos(t), .105 * math.sin(t)), .0045, .005, "x")

# ===================== piston, rings, pin =====================
P = "piston"
CR, SK = .0477, -.040                                                          # crown and skirt, from the pin
gr = [(.0385, .0365), (.0325, .0310), (.0268, .0228)]                          # ring grooves: top, bottom
prof = [(0, CR), (.0402, CR), (.0414, CR - .0012)]
for t, b in gr:
    prof += [(.0414, t), (.0376, t), (.0376, b), (.0414, b)]
prof += [(.0418, .019), (.0418, SK + .001), (.0412, SK), (.0365, SK), (.0365, .008), (.033, .020), (0, .030)]
pis = lathe_y(P, "ALU", prof, 80)


for sd in (1, -1):                                                             # pin bosses inside the skirt
    cyl(P, "ALU", (sd * .026, 0, 0), .0205, .021, "x", 40)


def pin_and_bowl():
    cyl(P, "SILVER", (0, 0, 0), .0140, .10, "x", 40)
    for sd in (1, -1):                                                         # skirt relief at the pin ends
        box(P, "ALU", (sd * .0465, -.014, 0), (.014, .062, .040))
    cyl(P, "CAST", (0, CR, -.006), .0165, .015, "y", 48)                        # combustion bowl
    for sd in (1, -1):                                                         # valve pockets
        cyl(P, "CAST", (sd * .021, CR, .012), .0175, .0032, "y", 40)


objs = PIECES.pop(P)
bpy.ops.object.select_all(action="DESELECT")
base = objs[0]
bpy.context.view_layer.objects.active = base
for o in objs[1:]:
    md = base.modifiers.new("u", "BOOLEAN")
    md.operation, md.solver, md.object = "UNION", "EXACT", o
    bpy.ops.object.select_all(action="DESELECT")
    base.select_set(True)
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.data.objects.remove(o)
PIECES[P] = [base]
cut(base, "CAST", pin_and_bowl)

for name, (t, b), mat in zip(("ring1", "ring2", "ring3"), gr, ("STEEL", "SILVER", "CAST")):
    c = (t + b) / 2
    h = (t - b) * .94
    lathe_y(name, mat, [(.0380, c - h / 2), (.0421, c - h / 2), (.0421, c + h / 2), (.0380, c + h / 2)], 72, math.radians(355))
lathe_x("pin", "SILVER", 0, [(-.034, .0085), (-.034, .0128), (-.0332, .0138), (.0332, .0138), (.034, .0128), (.034, .0085), (-.034, .0085)], 40)

# ===================== connecting rod (big end at the origin) =====================
P = "rod"


def rod_core():
    prism_x(P, "STEEL", arc(0, 0, .0355, -90, 90, 24), 0, .025)
    for sd in (1, -1):
        box(P, "STEEL", (0, .010, sd * .0345), (.022, .020, .0165))            # bolt shoulders
    prism_x(P, "STEEL", [(.025, -.021), (ROD - .012, -.0125), (ROD - .012, .0125), (.025, .021)], 0, .017)
    cyl(P, "STEEL", (0, ROD, 0), .0195, .026, "x", 44)


rodo = fuse(P, "STEEL", .0012, rod_core, 2)


def rod_cuts():
    cyl(P, "SILVER", (0, 0, 0), .0275, .06, "x", 56)
    cyl(P, "BRASS", (0, ROD, 0), .0141, .06, "x", 40)
    for sd in (1, -1):                                                         # hollow flanks: I-beam shank
        prism_x(P, "STEEL", [(.047, -.0125), (ROD - .029, -.0075), (ROD - .029, .0075), (.047, .0125)], sd * .0105, .011)


cut(rodo, "SILVER", rod_cuts)
prism_x(P, "BRASS", arc(0, 0, .0274, -90, 90, 24) + arc(0, 0, .0262, 90, -90, 24), 0, .022)
P = "rodcap"
prism_x(P, "STEEL", arc(0, 0, .0275, 90, 270, 24) + [(0, -.043), (-.014, -.043), (-.022, -.031), (-.0355, -.014), (-.0355, .014),
                                                          (-.022, .031), (-.014, .043), (0, .043)], 0, .025, .0012)
prism_x(P, "BRASS", arc(0, 0, .0274, 90, 270, 24) + arc(0, 0, .0262, 270, 90, 24), 0, .022)
for sd in (1, -1):
    hexb(P, "SILVER", (0, -.0185, sd * .0355), .0066, .008)
    cyl(P, "STEEL", (0, .004, sd * .0355), .0036, .040, "y", 18)

# ===================== camshaft and tappets =====================
P = "camshaft"
cyl(P, "STEEL", (.006, 0, 0), .0105, .556, "x", 32)
for x in (-.262, 0, .27):                                                      # three bearings, as in the manual
    cyl(P, "SILVER", (x, 0, 0), .0185, .024, "x", 48, bevel=.001)
OFF = [0, 540, 180, 360]                                                       # firing order 1-3-4-2, crank degrees
for k, x in enumerate(XS):
    for dx, centre in ((-.022, 465), (.022, 255)):                             # inlet, exhaust: mid-lift after firing TDC
        nose = -math.radians((OFF[k] + centre) / 2)                            # lobe points up when the crank gets there
        pts = []
        for i in range(48):
            t = i / 48 * TAU
            d = abs((t + math.pi) % TAU - math.pi)
            lift = .0066 * (math.cos(d / math.radians(62) * math.pi / 2) ** 1.4 if d < math.radians(62) else 0)
            pts.append(((.0118 + lift) * math.cos(t + nose), (.0118 + lift) * math.sin(t + nose)))
        prism_x(P, "SILVER", pts, x + dx, .014)
lathe_y("tappet", "SILVER", [(0, 0), (.0100, 0), (.0104, .0006), (.0104, .0245), (.0098, .025), (.0060, .025), (.0060, .012), (0, .012)], 32)

# ===================== timing gears =====================
gear("gearcrank", "STEEL", 28, .014, bore=.0188)
gear("gearidler", "SILVER", 50, .014, web=(.026, .043))
P = "gearidler"                                                                # oil pump rotor in the idler hub
cyl(P, "BRASS", (-.006, 0, 0), .0195, .008, "x", 48)
for i in range(4):
    t = i / 4 * TAU
    cyl(P, "CAST", (-.0095, .011 * math.cos(t), .011 * math.sin(t)), .0045, .003, "x", 24)
cyl(P, "STEEL", (-.010, 0, 0), .006, .006, "x", 24)
gear("gearcam", "STEEL", 56, .014, web=(.019, .049))
hexb("gearcam", "STEEL", (-.009, 0, 0), .010, .009, "x")

# ===================== valves, springs, rockers =====================
for name, rh in (("valvein", .0181), ("valveex", .0161)):                      # head face at the origin, stem up
    lathe_y(name, "STEEL" if name == "valvein" else "CAST",
            [(0, 0), (rh - .0006, 0), (rh, .0008), (rh, .0018), (rh - .0030, .0050), (.0085, .0088), (.0048, .0145), (.0035, .022), (.0035, .1355), (.0029, .136), (0, .136)], 40)
P = "spring"                                                                   # sits on the head, base at the origin
N = 6 * 20
cu = bpy.data.curves.new("coil", "CURVE")
cu.dimensions = "3D"
cu.bevel_depth, cu.bevel_resolution = .00165, 1
sp = cu.splines.new("POLY")
sp.points.add(N)
for i in range(N + 1):
    t = i / N * 6 * TAU
    sp.points[i].co = (.0108 * math.cos(t), .0108 * math.sin(t), .0017 + .0236 * i / N, 1)
o = bpy.data.objects.new("coil", cu)
col.objects.link(o)
bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.objects.active = o
o.select_set(True)
bpy.ops.object.convert(target="MESH")
finish(bpy.context.object, P, "SILVER")
lathe_y("retainer", "STEEL", [(.0036, 0), (.0095, 0), (.0132, .0018), (.0132, .0040), (.0070, .0040), (.0052, .0052), (.0036, .0052)], 36)
P = "rockerarm"                                                                # shaft at the origin; pushrod end -z, valve end +z


def arm():
    cyl(P, "STEEL", (0, 0, 0), .0118, .016, "x", 36)
    prism_x(P, "STEEL", [(-.0055, 0), (-.001, .034), (-.0015, .045), (.0045, .045), (.0070, .034), (.0095, 0)], 0, .010)
    prism_x(P, "STEEL", [(-.0055, 0), (-.0010, -.032), (-.0010, -.047), (.0060, -.047), (.0075, -.032), (.0095, 0)], 0, .011)
    cyl(P, "STEEL", (0, .0015, .042), .0052, .012, "x", 24)                    # pad on the valve


armo = fuse(P, "STEEL", .0008, arm, 2)
cut(armo, "BRASS", lambda: cyl(P, "BRASS", (0, 0, 0), .0076, .04, "x", 32))
hexb(P, "SILVER", (0, .0085, -.0415), .0055, .005)                             # clearance screw and locknut
cyl(P, "SILVER", (0, .0065, -.0415), .003, .021, "y", 18)
P = "rockershaft"
cyl(P, "SILVER", (0, 0, 0), .0074, .552, "x", 32, bevel=.001)
for x in (-.262, -.14, 0, .14, .262):
    box(P, "CAST", (x, -.017, 0), (.015, .036, .022), .002)
    cyl(P, "CAST", (x, 0, 0), .0125, .015, "x", 32, bevel=.001)
    hexb(P, "STEEL", (x, .0145, 0), .0062, .006)
lathe_y("pushrod", "SILVER", [(0, -.0015), (.0028, 0), (.0032, .002), (.0032, .1598), (.0046, .1615), (.0046, .166), (.003, .166), (0, .1645)], 18)

# ===================== head gasket =====================
P = "gasket"
gk = box(P, "CAST", (0, 0, 0), (.602, .0022, .278), .0004)


def gasket_holes():
    for x in XS:
        cyl(P, "CAST", (x, 0, 0), .0432, .02, "y", 64)
    for x in (-.28, -.14, 0, .14, .28):
        for z in (-.112, .112):
            cyl(P, "CAST", (x, 0, z), .0062, .02, "y", 20)
    for x in XS:
        for z in (-.088, .070, .108):
            cyl(P, "CAST", (x + (.03 if z > 0 else 0), 0, z), .0052, .02, "y", 16)


cut(gk, "CAST", gasket_holes)
for x in XS:                                                                   # steel fire rings
    lathe = lathe_y("fire%.2f" % x, "SILVER", [(.0428, -.0016), (.0462, -.0016), (.0462, .0016), (.0428, .0016)], 64)
    PIECES.pop("fire%.2f" % x)
    lathe.location = B((x, 0, 0))
    PIECES[P].append(lathe)

# ===================== oil pickup =====================
P = "strainer"
lathe = lathe_y(P, "CAST", [(0, .009), (.012, .012), (.030, .006), (.034, .002), (.034, 0), (0, 0)], 40)
torus(P, "STEEL", (0, 0, 0), .0335, .0018)
wire(P, "STEEL", [(0, .010, 0), (0, .034, -.004), (-.07, .052, -.05), (-.17, .058, -.078), (-.215, .078, -.082)], .0068)
box(P, "STEEL", (-.215, .080, -.082), (.036, .006, .026), .001)

export(OUT)
