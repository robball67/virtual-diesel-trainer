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


BLOCK = fuse(P, "GREEN", .005, block_core)


def block_pockets():
    for x in XS:
        cyl(P, "CAST", (x, .37, 0), .0424, .20, "y", 64)            # cylinder bores
        box(P, "CAST", (x, .215, 0), (.108, .19, .216))             # crank chamber under each bore
    cyl(P, "CAST", (0, .20, 0), .0365, .70, "x", 48)                # main bearing line
    box(P, "CAST", (0, .16, 0), (.70, .08, .073))                   # open below, where the bearing caps sit
    cyl(P, "CAST", (0, .36, -.085), .0195, .57, "x", 32)            # camshaft tunnel
    for y, z, r in [(.20, 0, .033), (.2751, -.0214, .055), (.36, -.085, .061)]:
        cyl(P, "CAST", (-.309, y, z), r, .044, "x", 64)             # recess for the timing gears


cut(BLOCK, "CAST", block_pockets)
for poly in BLOCK.data.polygons:                                    # machined deck face
    if poly.normal.z > .99 and (BLOCK.matrix_world @ poly.center).z > .445:
        poly.material_index = BLOCK.data.materials.find("CAST")
for sd in (1, -1):
    for x in XS:
        cyl(P, "STEEL", (x, .38, sd * .1435), .0155, .003, "z", bevel=.001)
    for x in (-.28, -.14, 0, .14, .28):
        hexb(P, "STEEL", (x, .175, sd * .147), .0075, .008, "z")


# the gear cover is a part of its own, so it can come away and show the timing gears
P = "timingcover"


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


HEAD = fuse(P, "GREEN", .005, head_core)
for poly in HEAD.data.polygons:                                     # machined top, under the valve cover
    if poly.normal.z > .99 and .549 < (HEAD.matrix_world @ poly.center).z < .551 and poly.area > .01:
        if "CAST" not in HEAD.data.materials:
            HEAD.data.materials.append(MATS["CAST"])
        poly.material_index = HEAD.data.materials.find("CAST")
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


SUMP = fuse(P, "GREEN", .006, sump_core)


def sump_pocket():
    box(P, "GREEN", (0, .105, 0), (.50, .13, .19))


cut(SUMP, "GREEN", sump_pocket)
box(P, "OIL", (0, .072, 0), (.498, .004, .188), .001)              # oil level
hexb(P, "STEEL", (-.2, .012, 0), .014, .016)
for i in range(12):
    for sd in (1, -1):
        hexb(P, "STEEL", (-.26 + i * .0473, .158, sd * .12), .006, .006)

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
box(P, "GREEN", (-.33, .287, .16), (.03, .03, .09), .008)              # bracket from the block to the pivot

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
