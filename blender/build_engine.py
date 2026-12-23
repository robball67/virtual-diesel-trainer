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
import os, sys, math, bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403

OUT = os.path.join(ROOT, "assets", "engine.glb")
SAVE_BLEND = os.path.join(ROOT, "blender", "engine.blend")

# The block, gear housing, head and sump follow the exploded views in the Volvo Penta parts
# catalogue 7744450 (groups 21 and 22, D2-60F) and the workshop manual's timing gear pages.
# The 140 mm cylinder spacing is the trainer's own; it is wider than the real engine.
CAM = (.306, -.0815)                                               # y, z of the camshaft, straight above ...
IDLER = (.20, -.0781)                                              # ... the idler gear, which sits beside the crank
BOLTX = (-.28, -.14, 0, .14, .28)
PUMP = (.215, -.16)                                                # sea water pump, on the gear housing

# ===================== block =====================
P = "block"


def block_core():
    prism_x(P, "GREEN", [(.447, -.139), (.447, .139), (.425, .139), (.418, .124), (.335, .124), (.292, .145), (.15, .145),
                         (.15, -.145), (.292, -.145), (.335, -.124), (.418, -.124), (.425, -.139)], 0, .60)
    prism_x(P, "GREEN", [(.447, -.137), (.447, .137), (.32, .152), (.15, .152), (.15, -.152), (.285, -.152), (.31, -.126)], -.293, .014)
    prism_x(P, "GREEN", [(.40, -.13), (.40, .13), (.30, .158), (.15, .158), (.15, -.158), (.30, -.158)], .293, .014)
    for sd in (1, -1):
        for x in BOLTX[1:-1]:                                       # head bolt columns
            cyl(P, "GREEN", (x, .38, sd * .125), .0145, .11, "y", 32)
        cyl(P, "GREEN", (0, .262, sd * .1445), .0115, .575, "x", 32)  # oil gallery along the crankcase
        box(P, "GREEN", (0, .156, sd * .147), (.60, .012, .014))     # sump rail
        for x in (-.235, -.095, .045, .185):                        # pairs of bosses at the bearing supports
            for y in (.226, .180):
                cyl(P, "GREEN", (x, y, sd * .148), .0125, .014, "z", 32)
            box(P, "GREEN", (x, .203, sd * .147), (.010, .046, .010))
        for x in (-.165, -.025, .115, .245):
            cyl(P, "GREEN", (x, .205, sd * .147), .016, .012, "z", 40)
    for x in XS:                                                    # core plug bosses, exhaust side
        cyl(P, "GREEN", (x, .375, .126), .021, .008, "z", 48)
    box(P, "GREEN", (.075, .362, -.126), (.11, .082, .022))         # tappet gallery bulge
    # injection pump seat: a shelf on a gusset, open into the camshaft gallery
    prism_x(P, "GREEN", [(.372, -.12), (.352, -.150), (.302, -.152), (.302, -.230), (.260, -.230), (.212, -.144), (.212, -.12)], -.161, .21)
    prism_x(P, "GREEN", [(.27, -.14), (.27, -.198), (.235, -.198), (.17, -.14)], .286, .022)      # rear wing with its bolts
    cyl(P, "GREEN", (.02, .204, -.143), .049, .022, "z", 64)         # oil filter and cooler seat
    for y in (.302, .336):                                          # alternator bracket bars
        cyl(P, "GREEN", (-.262, y, .143), .0105, .06, "z", 32)


BLOCK = fuse(P, "GREEN", .003, block_core, 2)


def block_pockets():
    for x in XS:
        cyl(P, "CAST", (x, .37, 0), .0424, .20, "y", 64)            # cylinder bores
        box(P, "CAST", (x, .215, 0), (.108, .19, .216))             # crank chamber under each bore
        for dx in (-.022, .022):                                    # pushrod holes
            cyl(P, "CAST", (x + dx, .39, -.0815), .0085, .15, "y", 20)
    cyl(P, "CAST", (0, .20, 0), .0365, .70, "x", 48)                # main bearing line
    box(P, "CAST", (0, .16, 0), (.53, .08, .073))                   # open below between the closed end walls
    cyl(P, "CAST", (-.02, CAM[0], CAM[1]), .0195, .58, "x", 32)     # camshaft tunnel, closed at the back
    box(P, "CAST", (-.161, .293, -.187), (.166, .054, .044))        # pump tappet opening
    for x in BOLTX:
        for z in (-.112, .112):
            cyl(P, "CAST", (x, .44, z), .0058, .05, "y", 20)        # head bolt threads
    for x in XS:                                                    # coolant passages in the deck
        for z in (-.055, .055):
            cyl(P, "CAST", (x + .062, .445, z), .0052, .02, "y", 16)
        cyl(P, "CAST", (x, .445, .094), .0065, .02, "y", 16)
    for sd in (1, -1):
        for x in (-.235, -.095, .045, .185):
            for y in (.226, .180):
                cyl(P, "CAST", (x, y, sd * .155), .0062, .016, "z", 20)
    for y in (.245, .205):
        cyl(P, "CAST", (.286, y, -.185), .006, .05, "x", 20)


cut(BLOCK, "CAST", block_pockets)
for poly in BLOCK.data.polygons:                                    # machined faces: deck and pump seat
    c, n = BLOCK.matrix_world @ poly.center, poly.normal
    if (n.z > .99 and c.z > .445) or (n.z > .99 and abs(c.z - .302) < .001 and c.y > .15):
        poly.material_index = BLOCK.data.materials.find("CAST")
for x in XS:                                                        # core plugs
    cyl(P, "STEEL", (x, .375, .1305), .0155, .003, "z", bevel=.001)
for x in (-.165, -.025, .115, .245):
    for sd in (1, -1):
        if not (sd < 0 and x == -.025):                             # hidden under the oil filter seat
            hexb(P, "STEEL", (x, .205, sd * .155), .0095, .007, "z")
cyl(P, "STEEL", (-.302, IDLER[0], IDLER[1]), .006, .03, "x", 32, bevel=.001)   # idler gear stub

cyl(P, "GREEN", (-.321, .432, .088), .0135, .046, "x", 40, bevel=.002)          # boss for the alternator strap bolt

# ===================== timing gear housing =====================
# a hollow casting: the gears stand on the front of the block and turn inside it
P = "timingcover"
RIM = [(.428, -.032), (.428, -.108), (.400, -.152), (.300, -.152), (.262, -.206), (.168, -.206), (.168, -.128),
       (.153, -.105), (.153, .040), (.180, .053), (.222, .053), (.258, .036), (.312, -.012), (.392, -.010)]
SHELL = [(.420, -.040), (.420, -.104), (.394, -.144), (.290, -.144), (.200, -.140), (.163, -.112),
         (.161, .034), (.184, .045), (.218, .045), (.250, .030), (.304, -.020), (.386, -.018)]
HOLLOW = [(.413, -.046), (.413, -.101), (.390, -.137), (.290, -.137), (.200, -.134), (.169, -.108),
          (.167, .029), (.186, .038), (.216, .038), (.246, .025), (.299, -.026), (.382, -.025)]
STUDS = [(.420, -.042), (.420, -.098), (.390, -.143), (.290, -.146), (.160, -.098), (.160, -.030), (.163, .035),
         (.243, .038), (.312, -.018), (.375, -.017)]


def housing():
    prism_x(P, "GREEN", RIM, -.307, .013)                           # flange against the block
    prism_x(P, "GREEN", SHELL, -.324, .044)
    box(P, "GREEN", (-.313, .358, -.158), (.074, .116, .106), .014)  # governor chamber, over the pump's control rod
    cyl(P, "GREEN", (-.340, .20, 0), .043, .026, "x", 64)           # crankshaft seal boss
    cyl(P, "GREEN", (-.340, IDLER[0], IDLER[1]), .033, .022, "x", 64)  # oil pump boss
    cyl(P, "GREEN", (-.341, CAM[0] + .004, CAM[1]), .040, .016, "x", 64)
    cyl(P, "GREEN", (-.311, PUMP[0], PUMP[1]), .044, .016, "x", 64)  # sea water pump seat
    cyl(P, "GREEN", (-.313, .372, -.212), .024, .012, "z", 48)      # filler neck
    for y, z in STUDS:
        cyl(P, "GREEN", (-.323, y, z), .0105, .044, "x", 28)
    for y in (.164, .173, .182):                                    # cooling ribs under the seal
        box(P, "GREEN", (-.346, y, -.052), (.012, .0035, .05))


HOUSING = fuse(P, "GREEN", .0028, housing, 2)


def housing_hollow():
    prism_x(P, "CAST", HOLLOW, -.3165, .037)
    box(P, "CAST", (-.313, .358, -.156), (.060, .100, .090))
    cyl(P, "CAST", (-.34, .20, 0), .0175, .08, "x", 48)
    cyl(P, "CAST", (-.31, PUMP[0], PUMP[1]), .034, .05, "x", 64)


cut(HOUSING, "CAST", housing_hollow)
torus(P, "BLACK", (-.353, .20, 0), .0225, .0035, "x")               # crankshaft seal
for y, z in STUDS:
    hexb(P, "STEEL", (-.3485, y, z), .0062, .007, "x")
cyl(P, "BLACK", (-.313, .372, -.222), .021, .010, "z", 48, bevel=.002)   # filler plug with its grip
box(P, "BLACK", (-.313, .372, -.230), (.036, .009, .012), .003)
hexb(P, "GREENL", (-.351, CAM[0] + .004, CAM[1]), .010, .008, "x")

for y in (.318, .400):                                              # governor cover bolts
    for z in (-.122, -.196):
        hexb(P, "STEEL", (-.3515, y, z), .0058, .006, "x")

# ===================== head =====================
P = "head"
COLS = (-.255, -.115, .025, .165)                                   # outer head bolts, in columns on the injector side


def head_core():
    box(P, "GREEN", (0, .4995, 0), (.60, .099, .25))
    box(P, "GREEN", (0, .4575, 0), (.604, .015, .272))              # joint face flange
    for x in COLS:
        cyl(P, "GREEN", (x, .482, -.128), .0165, .062, "y", 32)
    for x in XS:
        cyl(P, "GREEN", (x, .515, -.118), .0225, .076, "y", 40)     # injector pockets
        box(P, "GREEN", (x, .500, .128), (.074, .058, .014))        # exhaust port pads
        for dx in (-.022, .022):
            cyl(P, "GREEN", (x + dx, .552, .012), .0125, .012, "y", 32)   # valve guides and spring seats
    for x in (-.182, -.042, .098):
        cyl(P, "GREEN", (x, .490, -.126), .0205, .010, "z", 40)     # core plug bosses
    for px, pz in ((-.305, -.06), (.305, 0)):                       # lifting eye plates
        box(P, "GREEN", (px, .53, pz), (.01, .07, .05))


HEAD = fuse(P, "GREEN", .0035, head_core, 2)


def head_pockets():
    for x in XS:
        for dx in (-.022, .022):
            cyl(P, "CAST", (x + dx, .52, .012), .0037, .12, "y", 16)      # valve stems
            cyl(P, "CAST", (x + dx, .50, -.0755), .0085, .14, "y", 20)    # pushrods
        box(P, "CAST", (x, .545, .078), (.056, .03, .026))          # inlet ports in the top face
        cyl(P, "CAST", (x, .500, .130), .0165, .03, "z", 40)        # exhaust ports
        cyl(P, "CAST", (x, .55, -.120), .0095, .03, "y", 24)        # injector bores


cut(HEAD, "CAST", head_pockets)
for poly in HEAD.data.polygons:                                     # machined faces
    c, n = HEAD.matrix_world @ poly.center, poly.normal
    if (n.z > .99 and .5485 < c.z < .5495) or (n.y < -.99 and c.y < -.134):
        poly.material_index = HEAD.data.materials.find("CAST")
for x in COLS:
    cyl(P, "STEEL", (x, .514, -.128), .0115, .002, "y", 32)
    hexb(P, "STEEL", (x, .519, -.128), .0092, .009)
for x in (-.182, -.042, .098):
    cyl(P, "STEEL", (x, .490, -.1315), .0150, .003, "z", bevel=.001)
for px, pz in ((-.305, -.06), (.305, 0)):
    torus(P, "GREEN", (px, .58, pz), .017, .005, "x")
    sx = -1 if px < 0 else 1
    for dz in (-.015, .015):
        hexb(P, "STEEL", (px + sx * .007, .51, pz + dz), .0055, .006, "x")
for x in XS:                                                        # glow plugs
    hexb(P, "STEEL", (x, .470, -.143), .0065, .010, "z")
    cyl(P, "STEEL", (x, .470, -.151), .0038, .012, "z", verts=16)
    hexb(P, "BRASS", (x, .470, -.159), .0045, .004, "z")
wire(P, "COPPER", [(-.21, .470, -.161), (-.14, .467, -.161), (-.07, .470, -.161), (0, .467, -.161),
                   (.07, .470, -.161), (.14, .467, -.161), (.21, .470, -.161)], .0018)

# ===================== sump =====================
P = "sump"
box(P, "GREEN", (0, .043, 0), (.545, .196, .208), .020, taper=.93)
TUB = PIECES[P][-1]


def sump_pocket():
    box(P, "CAST", (0, .075, 0), (.520, .230, .176))
    box(P, "GREEN", (.262, -.052, 0), (.11, .034, .30))             # the floor steps up at the flywheel end


cut(TUB, "CAST", sump_pocket)


def sump_rim():
    box(P, "GREEN", (0, .1455, 0), (.60, .007, .292))


RIMO = fuse(P, "GREEN", .002, sump_rim, 2)
cut(RIMO, "GREEN", lambda: box(P, "GREEN", (0, .145, 0), (.526, .03, .184)))
box(P, "CAST", (0, .1498, .1185), (.594, .0016, .052), .0004)       # joint face
box(P, "CAST", (0, .1498, -.1185), (.594, .0016, .052), .0004)
for i in range(11):
    for sd in (1, -1):
        hexb(P, "STEEL", (-.275 + i * .055, .1385, sd * .125), .0062, .007)
for sx in (1, -1):
    for z in (-.075, 0, .075):
        hexb(P, "STEEL", (sx * .286, .1385, z), .0062, .007)
box(P, "OIL", (0, .020, 0), (.517, .004, .172), .001)              # oil level
hexb(P, "STEEL", (-.276, -.020, .055), .012, .012, "x")             # drain plug
cyl(P, "STEEL", (.16, -.012, -.103), .010, .016, "z", 32, bevel=.001)     # banjo of the oil suction pipe
hexb(P, "STEEL", (.16, -.012, -.114), .009, .008, "z")
wire(P, "GREEN", [(.16, -.012, -.108), (.166, .03, -.142), (.172, .11, -.172), (.172, .235, -.174)], .0055)
cyl(P, "BLACK", (.172, .245, -.174), .008, .034, "y", 24, bevel=.003)

# ===================== valve cover =====================
P = "rocker"
box(P, "GREENL", (0, .583, 0), (.572, .012, .196), .004)           # bolting flange


def cover_core():
    # plain core under the Tripo cover, filling down to the bolting flange
    box(P, "GREEN", (0, .597, 0), (.55, .03, .18))


fuse(P, "GREEN", .006, cover_core, segs=3)


def cover_scan():
    # Cover from the Tripo Studio model of the owner's engine (prep_tripo_rocker.py), already
    # trimmed and placed in the trainer frame. The oil filler cap and breather stay separate parts.
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "blender", "rocker_tripo.glb"))
    o = bpy.context.selected_objects[0]
    for c in list(o.users_collection):
        c.objects.unlink(o)
    col.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.name = "rocker_scan"
    return finish(o, P, "GREEN")


cover_scan()

# ===================== flywheel housing =====================
P = "flywheel"


def bell():
    # one turned profile, hollow so the flywheel sits inside: engine flange, a step, the bell tapering aft, the rear face
    lathe_x(P, "GREEN", .20, [(.376, 0), (.376, .15), (.296, .15), (.296, .207), (.31, .207), (.31, .2), (.336, .2),
                              (.336, .192), (.394, .184), (.394, 0)])
    for i in range(10):
        ra = i / 10 * 2 * math.pi + .15
        box(P, "GREEN", (.35, .20 + .187 * math.cos(ra), .187 * math.sin(ra)), (.075, .022, .012), rotx=ra - math.pi / 2)
    box(P, "GREEN", (.35, .03, 0), (.10, .03, .34))
    cyl(P, "GREEN", (.314, .215, .205), .046, .034, "x", 64)          # starter motor seat
    for sd in (1, -1):                                              # and its two bolt ears
        cyl(P, "GREEN", (.314, .215 + sd * .046, .205 + sd * .030), .0135, .034, "x", 32)


fuse(P, "GREEN", .004, bell)
cyl(P, "GREENL", (.40, .20, 0), .178, .012, "x", 96, bevel=.004)
for i in range(8):
    rb = i / 8 * 2 * math.pi
    hexb(P, "STEEL", (.303, .20 + .2 * math.cos(rb), .2 * math.sin(rb)), .0085, .009, "x")
for i in range(12):
    a = i / 12 * 2 * math.pi
    hexb(P, "STEEL", (.408, .20 + .17 * math.cos(a), .17 * math.sin(a)), .0075, .008, "x")

# ===================== heat exchanger and coolant tank =====================
P = "heatex"


def tank():
    # plain core inside the Tripo tank: closes its cut underside; mounting foot as before
    box(P, "GREEN", (-.053, .515, .19), (.45, .13, .1))
    box(P, "GREEN", (-.02, .488, .16), (.04, .04, .03))                # mounting foot


fuse(P, "GREEN", .012, tank, segs=4)


def tank_scan():
    # Tank from the Tripo Studio model of the owner's heat exchanger (prep_tripo_heatex.py),
    # already trimmed and placed in the trainer frame; it carries the pressure cap and label panel.
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "blender", "heatex_tripo.glb"))
    o = bpy.context.selected_objects[0]
    for c in list(o.users_collection):
        c.objects.unlink(o)
    col.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.name = "heatex_scan"
    return finish(o, P, "GREEN")


tank_scan()
# overflow neck, gold braided hose to the thermostat vent, and the hose spigots at the front
cyl(P, "STEEL", (-.19, .608, .19), .0075, .022, "x", 24)
cyl(P, "STEEL", (-.2, .608, .19), .0095, .004, "x", 24)
wire(P, "GOLD", [(-.2, .608, .19), (-.21, .645, .165), (-.232, .652, .115), (-.247, .637, .08), (-.268, .627, .075)], .0075)
for y in (.56, .525):
    cyl(P, "STEEL", (-.293, y, .19), .0145, .034, "x", 32, bevel=.002)
    cyl(P, "STEEL", (-.282, y, .19), .0205, .005, "x", 32, bevel=.0015)

# ===================== alternator =====================
P = "alternator"
AY, AZ_ = .36, .22


def alt_lugs():
    # pivot lug (bolt A) and adjusting ear (bolt B); the body itself is the Tripo model below
    cyl(P, "ALU", (-.335, .297, .203), .017, .03, "x", 32)           # pivot lug (bolt A)
    cyl(P, "ALU", (-.34, .411, .194), .016, .022, "x", 32)            # adjusting ear (bolt B)
    box(P, "ALU", (-.335, .325, .21), (.024, .05, .026))
    box(P, "ALU", (-.34, .392, .205), (.018, .04, .022))


fuse(P, "ALU", .003, alt_lugs)


def alt_scan():
    # Body from the Tripo Studio model of the owner's alternator (prep_tripo_alternator.py):
    # front and rear shells, stator and cooling slots, already on the old shaft axis.
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "blender", "alternator_tripo.glb"))
    o = bpy.context.selected_objects[0]
    for c in list(o.users_collection):
        c.objects.unlink(o)
    col.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.name = "alternator_scan"
    return finish(o, P, "ALU")


alt_scan()
cyl(P, "RED", (-.19, AY + .02, AZ_ + .02), .009, .016, "x", 24, bevel=.002)   # B+ terminal boot
cyl(P, "STEEL", (-.348, AY, AZ_), .027, .02, "x", 48, bevel=.002)     # fan hub
cyl(P, "CAST", (-.379, AY, AZ_), .024, .057, "x", 48, bevel=.002)     # shaft nose through the pulley
torus(P, "STEEL", (-.408, AY, AZ_), .024, .003, "x")
cyl(P, "BLACK", (-.408, AY, AZ_), .021, .002, "x", 48)
box(P, "GREEN", (-.318, .287, .157), (.050, .03, .10), .008)              # bracket from the block to the pivot

# ===================== injection pump =====================
# drops into the seat on the block: a bolted plate, the pump body below it, and a clamp, a delivery valve
# holder and a union nut for each cylinder above it (catalogue figure 23164, and the owner's photos)
P = "injpump"
DX = (-.22, -.18, -.14, -.10)                                       # one delivery per cylinder, matching the pipes
PZ = -.185


def pump_body():
    box(P, "GREEN", (-.156, .3085, -.188), (.184, .013, .076))       # mounting plate
    box(P, "GREEN", (-.160, .318, PZ), (.158, .014, .032))
    for x in DX:                                                    # a two-bolt clamp round each holder
        cyl(P, "GREEN", (x, .324, PZ), .0165, .018, "y", 40)
        for sd in (1, -1):
            cyl(P, "GREEN", (x + sd * .007, .322, PZ + sd * .0235), .0085, .020, "y", 28)
            box(P, "GREEN", (x + sd * .0035, .322, PZ + sd * .012), (.015, .016, .024))
    cyl(P, "GREEN", (-.076, .322, -.165), .0115, .024, "y", 32)      # fuel inlet
    cyl(P, "GREEN", (-.243, .324, -.166), .0095, .028, "y", 32)


fuse(P, "GREEN", .0022, pump_body, 2)


def pump_barrels():
    box(P, "ALU", (-.160, .285, PZ), (.152, .036, .026))
    for x in DX:
        cyl(P, "ALU", (x, .284, PZ), .0175, .036, "y", 40)


fuse(P, "ALU", .0015, pump_barrels, 2)
for x in DX:
    cyl(P, "STEEL", (x, .264, PZ), .010, .010, "y", 32, bevel=.001)  # plunger foot, on the camshaft tappet
    cyl(P, "GREEN", (x, .338, PZ), .0125, .012, "y", 40)
    hexb(P, "GREEN", (x, .3595, PZ), .0160, .034)                    # delivery valve holder
    cyl(P, "GREENL", (x, .379, PZ), .0105, .008, "y", 32)
    hexb(P, "GREEN", (x, .3985, PZ), .0150, .033)                    # union nut of the delivery pipe
    cyl(P, "STEEL", (x, .418, PZ), .0075, .010, "y", 32, bevel=.001)
    for sd in (1, -1):
        cyl(P, "STEEL", (x + sd * .007, .3325, PZ + sd * .0235), .0078, .0015, "y", 28)
        hexb(P, "GREENL", (x + sd * .007, .3365, PZ + sd * .0235), .0062, .007)
for x in (-.239, -.074):                                            # plate bolts on their washers
    cyl(P, "STEEL", (x, .3155, -.2165), .0098, .0018, "y", 32)
    hexb(P, "GREENL", (x, .3205, -.2165), .0075, .009)
cyl(P, "GREENL", (-.196, .3185, -.2175), .0062, .010, "y", 28, bevel=.001)    # socket screw
cyl(P, "BLACK", (-.196, .3237, -.2175), .0032, .0008, "y", 6)
hexb(P, "GREENL", (-.243, .341, -.166), .0080, .008)
cyl(P, "GREENL", (-.076, .339, -.165), .0062, .014, "y", 28)          # hose spigot on the inlet
box(P, "GREEN", (-.261, .357, -.204), (.026, .110, .062), .005)      # stop control housing, over the end of the control rod
for y in (.318, .372):
    hexb(P, "STEEL", (-.261, y, -.2365), .0050, .005, "z")
cyl(P, "BLACK", (-.258, .416, -.218), .0085, .010, "y", 32, bevel=.001)
cyl(P, "STEEL", (-.258, .428, -.222), .0042, .026, "y", 24)
box(P, "RED", (-.258, .440, -.222), (.012, .020, .012), .004)
box(P, "RED", (-.258, .453, -.222), (.050, .014, .016), .006)        # emergency stop handle

# ===================== fuel filter =====================
# filter head on its bracket, with the primer dome leaning outward (catalogue figure 20033). The filter
# itself, the primer button and the vent screw move in the guided jobs, so main.js draws them.
P = "fuelfilter"
FX, FZ = .02, -.262
LEAN = (0, .82, -.572)


def filter_head():
    cyl(P, "GREEN", (FX, .476, FZ), .0375, .024, "y", 64)            # face the filter screws up to
    cyl(P, "GREEN", (FX - .001, .4915, FZ - .008), .0140, .104, "x", 40)     # outer gallery, banjo end aft
    cyl(P, "GREEN", (FX - .002, .4915, FZ + .026), .0140, .100, "x", 40)     # inner gallery
    box(P, "GREEN", (FX, .4895, -.198), (.074, .019, .086))          # mounting pad
    box(P, "GREEN", (FX, .500, -.198), (.006, .008, .084))           # rib
    turned(P, "GREEN", (FX, .484, FZ), LEAN, [(0, 0), (0, .029), (.032, .029), (.032, 0)])


fuse(P, "GREEN", .0022, filter_head, 2)
turned(P, "GREEN", (FX, .484, FZ), LEAN,
       [(.024, 0), (.024, .030), (.027, .038), (.030, .0405), (.0325, .0405), (.034, .0385), (.0365, .0385), (.039, .0365),
        (.041, .033), (.049, .029), (.055, .0225), (.057, .0205), (.057, 0)], 72)


def filter_bracket():
    box(P, "GREEN", (FX, .4755, -.184), (.074, .008, .066))
    box(P, "GREEN", (FX, .504, -.1475), (.074, .064, .008))
    box(P, "GREEN", (FX, .489, -.160), (.007, .030, .022))


fuse(P, "GREEN", .002, filter_bracket, 2)
for sd in (1, -1):
    cyl(P, "STEEL", (FX + sd * .021, .4998, -.184), .0098, .0016, "y", 32)
    hexb(P, "STEEL", (FX + sd * .021, .5045, -.184), .0078, .008)     # head to bracket
    hexb(P, "GREENL", (FX + sd * .025, .522, -.1545), .0070, .007, "z")   # bracket to cylinder head
cyl(P, "GREEN", (.081, .4915, FZ - .008), .0135, .017, "x", 40, bevel=.002)       # banjo from the feed pump
hexb(P, "GREENL", (.0945, .4915, FZ - .008), .0100, .010, "x")
cyl(P, "GREEN", (.081, .474, FZ - .008), .0070, .026, "y", 28)
hexb(P, "GREENL", (-.037, .4915, FZ + .026), .0105, .010, "x")        # connection to the injection pump
hexb(P, "GREENL", (FX - .055, .4915, FZ - .008), .0095, .008, "x")    # plug
wire(P, "RUBBER", [(-.040, .4915, -.236), (-.064, .486, -.238), (-.082, .455, -.236), (-.082, .405, -.222),
                   (-.077, .365, -.182), (-.076, .334, -.165)], .0075)
clip(P, (-.048, .4905, -.2365), .0092, "x")
clip(P, (-.0765, .345, -.168), .0092)

# ===================== feed pump =====================
P = "fuelpump"
UX, UY = .142, .415


def feed_body():
    turned(P, "GREEN", (UX, UY, -.128), (0, 0, -1), [(0, 0), (0, .023), (.026, .023), (.026, .033), (.046, .033), (.046, 0)], 64)
    for i in range(6):
        a = i / 6 * 2 * math.pi + .3
        cyl(P, "GREEN", (UX + .0335 * math.cos(a), UY + .0335 * math.sin(a), -.164), .0068, .016, "z", 28)
    box(P, "GREEN", (UX - .034, UY - .012, -.146), (.036, .034, .008))   # mounting ear
    cyl(P, "GREEN", (UX + .024, UY + .030, -.183), .0068, .034, "y", 28)   # inlet from the tank
    cyl(P, "GREEN", (UX - .010, UY - .032, -.187), .0078, .026, "y", 28)   # outlet to the filter


fuse(P, "GREEN", .0018, feed_body, 2)
turned(P, "GREEN", (UX, UY, -.174), (0, 0, -1), [(0, 0), (0, .0305), (.024, .0305), (.0275, .029), (.030, .025), (.031, .018), (.031, 0)], 64)
cyl(P, "GREENL", (UX, UY, -.2055), .0085, .003, "z", 32, bevel=.001)
hexb(P, "STEEL", (UX, UY, -.2085), .0058, .005, "z")
for i in range(6):
    a = i / 6 * 2 * math.pi + .3
    cyl(P, "STEEL", (UX + .0335 * math.cos(a), UY + .0335 * math.sin(a), -.1735), .0038, .004, "z", 20, bevel=.0008)
hexb(P, "GREENL", (UX - .044, UY - .012, -.153), .0068, .007, "z")
cyl(P, "BLACK", (UX + .024, UY + .051, -.183), .0085, .012, "y", 28, bevel=.002)   # tank line not modelled: capped
wire(P, "RUBBER", [(UX - .010, UY - .034, -.187), (UX - .010, UY - .066, -.190), (UX - .020, UY - .088, -.212), (.100, .336, -.250),
                   (.084, .368, -.269), (.081, .425, -.270), (.081, .474, -.270)], .0085)
clip(P, (UX - .010, UY - .050, -.188), .0102)
clip(P, (.081, .461, -.270), .0102)

# ===================== starter motor =====================
# motor with the solenoid lying along the top, terminals at the front and a two-ear nose (catalogue figure 18959)
P = "starter"
SY, SZ = .215, .205
lathe_x(P, "BLACK", SY, [(.134, 0), (.134, .024), (.1365, .0325), (.140, .0365), (.143, .0375), (.144, .0405), (.1475, .0405),
                         (.1485, .0395), (.247, .0395), (.248, .0405), (.254, .0405), (.254, 0)], 80, cz=SZ)


def end_cover():
    prism_x(P, "GREENL", [(SY + .010, SZ - .012), (SY + .017, SZ), (SY + .010, SZ + .014), (SY - .001, SZ + .031), (SY - .010, SZ + .031),
                          (SY - .017, SZ + .006), (SY - .014, SZ - .010), (SY + .001, SZ - .031), (SY + .009, SZ - .029)], .131, .008)
    cyl(P, "GREENL", (.127, SY, SZ), .0125, .012, "x", 40)


fuse(P, "ALU", .002, end_cover, 2)
hexb(P, "STEEL", (.1195, SY, SZ), .0075, .006, "x")
for sd in (1, -1):
    hexb(P, "STEEL", (.1255, SY - sd * .0045, SZ + sd * .0245), .0058, .006, "x")   # through bolts


def nose():
    lathe_x(P, "ALU", SY, [(.252, 0), (.252, .0395), (.262, .0395), (.272, .034), (.297, .034), (.297, 0)], 64, cz=SZ)
    cyl(P, "ALU", (.257, .2725, SZ), .0215, .032, "x", 40)            # end of the solenoid
    box(P, "ALU", (.262, .250, SZ), (.026, .034, .026))
    prism_x(P, "ALU", [(SY + .058, SZ + .022), (SY + .058, SZ + .038), (SY + .046, SZ + .0435), (SY - .020, SZ + .036), (SY - .036, SZ + .010),
                       (SY - .058, SZ - .022), (SY - .058, SZ - .038), (SY - .046, SZ - .0435), (SY + .020, SZ - .036), (SY + .036, SZ - .010)], .290, .013)
    for sd in (1, -1):
        cyl(P, "ALU", (.286, SY + sd * .046, SZ + sd * .030), .0125, .021, "x", 32)


fuse(P, "ALU", .002, nose, 2)
for sd in (1, -1):
    cyl(P, "STEEL", (.2745, SY + sd * .046, SZ + sd * .030), .0105, .002, "x", 32)
    hexb(P, "STEEL", (.2685, SY + sd * .046, SZ + sd * .030), .0088, .010, "x")
lathe_x(P, "STEEL", .2725, [(.164, 0), (.164, .0225), (.166, .0245), (.169, .0235), (.236, .0235), (.238, .025), (.243, .025), (.243, 0)], 64, cz=SZ)
cyl(P, "BLACK", (.158, .2725, SZ), .0205, .014, "x", 48, bevel=.003)  # terminal cap
box(P, "BLACK", (.160, .250, SZ), (.012, .024, .022), .003)
for y in (.281, .262):
    cyl(P, "BRASS", (.144, y, SZ), .0038, .020, "x", 24)
    hexb(P, "BRASS", (.1465, y, SZ), .0068, .005, "x")
box(P, "COPPER", (.1425, .2525, SZ), (.0025, .024, .010), .0005)      # strap from the solenoid to the motor
box(P, "COPPER", (.1425, .242, SZ), (.012, .003, .010), .0005)
cyl(P, "STEEL", (.1395, .281, SZ), .0085, .003, "x", 28)              # battery cable lug
hexb(P, "STEEL", (.1355, .281, SZ), .0068, .005, "x")
box(P, "STEEL", (.1475, .291, SZ + .010), (.010, .006, .0015), .0004)  # start signal tab
wire(P, "RED", [(.1385, .279, SZ + .006), (.130, .272, SZ + .026), (.118, .245, SZ + .046), (.100, .185, SZ + .042), (.02, .151, .227),
                (-.06, .19, .201)], .0070)

# ===================== turbo =====================
P = "turbo"
TX_, TY_ = .366, .55
box(P, "GREEN", (.277, .511, .148), (.19, .089, .081), .022)          # bearing housing foot onto the manifold
cyl(P, "CAST", (TX_, TY_, .12), .058, .23, "z", 48)                   # core inside the drawn heat wrap
for z, R_ in ((.098, .087), (.158, .09), (.187, .087)):               # steel bands over the wrap
    torus(P, "STEEL", (TX_, TY_, z), R_, .0016, "z")
cyl(P, "GREEN", (TX_, TY_, .236), .066, .056, "z", 64, bevel=.004)    # turbine end
for k in range(6):
    a = k * math.pi / 3
    hexb(P, "GREEN", (TX_ + .054 * math.cos(a), TY_ + .054 * math.sin(a), .268), .006, .009, "z")


def turbo_scan():
    # Compressor housing and inlet from the Tripo Studio model of the owner's turbo
    # (prep_tripo_turbo.py), already on the turbo axis between the heat wrap and the silencer.
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "blender", "turbo_tripo.glb"))
    o = bpy.context.selected_objects[0]
    for c in list(o.users_collection):
        c.objects.unlink(o)
    col.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.name = "turbo_scan"
    return finish(o, P, "GREEN")


turbo_scan()
cyl(P, "GREEN", (TX_, TY_, .074), .07, .012, "z", 64, bevel=.002)     # back plate: closes the scan's cut face

# ===================== air intake silencer and foam filter =====================
P = "airfilter"


def moulding(size_unit, mat, bevel):
    """the silencer's soft, slightly skewed box, built in unit space and sheared like the trainer's."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = (size_unit[0], size_unit[2], size_unit[1])
    bpy.ops.object.transform_apply(scale=True)
    md = o.modifiers.new("b", "BEVEL")
    md.width, md.segments = bevel, 8
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me
    for v in me.vertices:
        x, y, z = v.co.x, v.co.z, -v.co.y            # Blender -> trainer unit coords
        X, Y, Z = x * .114 + z * .012, y * .096 + x * .018 - z * .011, z * .103
        v.co = B((X, Y, Z))
    o.location = B((.36, .537, -.187))
    return finish(o, P, mat)


moulding((2, 2, 2), "BLACK", .55)
moulding((2.05, .06, 2.05), "CAST", .03)                              # moulded seam lip
cyl(P, "BLACK", (.366, .55, -.102), .045, .087, "z", 48, bevel=.004)   # outlet spigot to the turbo
wire(P, "RUBBER", [(.323, .511, -.19), (.282, .482, -.211), (.24, .385, -.22), (.231, .348, -.215)], .047)
cyl(P, "FOAM", (.231, .288, -.215), .061, .135, "y", 48, bevel=.012)    # foam filter sleeve
cyl(P, "BLACK", (.231, .2245, -.215), .044, .002, "y", 48)

# ===================== saildrive: upper gear housing =====================
P = "driveupper"
MATS["ALLOY"] = MATS["SILVER"].copy()
MATS["ALLOY"].name = "ALLOY"


def upper():
    # plain core inside the Tripo casing: closes its cut ends; the base and bell flanges as before
    box(P, "ALLOY", (.494, .252, 0), (.156, .22, .09))
    cyl(P, "ALLOY", (.504, .16, 0), .109, .038, "y", 96)
    cyl(P, "ALLOY", (.504, .149, 0), .119, .011, "y", 96)
    cyl(P, "ALLOY", (.411, .245, 0), .115, .035, "x", 96)          # bell flange onto the flywheel housing


fuse(P, "ALLOY", .004, upper)


def upper_scan():
    # Ribbed casing from the Tripo Studio model of the owner's gearbox (prep_tripo_gearbox.py),
    # already trimmed, mirrored and placed in the trainer frame.
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "blender", "gearbox_tripo.glb"))
    o = bpy.context.selected_objects[0]
    for c in list(o.users_collection):
        c.objects.unlink(o)
    col.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.name = "driveupper_scan"
    return finish(o, P, "ALLOY")


upper_scan()

# ===================== saildrive: leg with water inlet slots =====================
P = "leg"
MATS["LEGP"] = MATS["ALU"].copy()
MATS["LEGP"].name = "LEGP"


def leg_solid():
    # Leg body from the Tripo Studio model of the owner's leg (prep_tripo_leg.py), already
    # smoothed and placed in the trainer frame. The slots, chamber and intake are cut below.
    X0 = .50
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "blender", "leg_tripo.glb"))
    o = bpy.context.selected_objects[0]
    o.name = "leg"
    for c in list(o.users_collection):
        c.objects.unlink(o)
    col.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for y0, y1 in ((-.163, -.176), (-.19, -.203), (-.217, -.23)):    # three inlet slots through the leg
        bpy.ops.mesh.primitive_cube_add(size=1, location=B((X0 - .046, (y0 + y1) / 2, 0)))
        cut = bpy.context.object
        cut.scale = (.022, .2, y0 - y1)
        bpy.context.view_layer.objects.active = o
        md = o.modifiers.new("slot", "BOOLEAN")
        md.operation, md.solver, md.object = "DIFFERENCE", "EXACT", cut
        bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.data.objects.remove(cut)
    # Inside, the three slots open into one water chamber (no floors between them), and a round
    # channel runs from the bottom of the chamber down to the intake in the underside of the foot.
    bpy.ops.mesh.primitive_cube_add(size=1, location=B((X0 - .046, -.1965, 0)))
    cut = bpy.context.object
    cut.scale = (.026, .04, .084)      # narrower across than before: the scanned leg is thinner
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.0105, depth=.17, location=B((X0 - .05, -.31, 0)))
    chan = bpy.context.object
    for c in (cut, chan):
        bpy.context.view_layer.objects.active = o
        md = o.modifiers.new("water", "BOOLEAN")
        md.operation, md.solver, md.object = "DIFFERENCE", "EXACT", c
        bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.data.objects.remove(c)
    o.data.materials.clear()
    for poly in o.data.polygons:
        poly.material_index = 0
    return finish(o, P, "LEGP")


leg_solid()
box(P, "LEGP", (.50, .10, 0), (.25, .03, .12), .012)                   # mounting plate under the seal

# ===================== saildrive: propeller shaft housing =====================
P = "lower"
lathe_x(P, "LEGP", -.30, [(.538, 0), (.538, .047), (.546, .047), (.548, .039), (.635, .037), (.648, .03), (.654, 0)])
cyl(P, "STEEL", (.688, -.30, 0), .018, .105, "x", 32, bevel=.003)

# ===================== join per part and export =====================
export(OUT, SAVE_BLEND)
