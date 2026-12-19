"""Build the "Inside a cylinder" cutaway and export assets/cylinder.glb.

Run headless from the repo root:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
      --python blender/build_cylinder.py

One cylinder of a four-stroke diesel, cut in half on the Y=0 plane (Blender Z-up,
we look from -Y). The animation covers one full cycle, 720 crank degrees over
frames 0..120, and starts at TDC on the intake stroke. The trainer drives it by
setting the clip time from the engine's crank angle.

Animated nodes: Crank, Rod, Piston, IntakeValve, ExhaustValve, IntakeSpring,
ExhaustSpring, Spray, ChamberFlame, Jet, Flame, Charge, Exhaust. Volumes are hidden by scaling to ~0
because glTF cannot animate opacity.
"""
import math, os, bpy, bmesh
from mathutils import Matrix, Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "cylinder.glb")
SAVE_BLEND = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cylinder.blend")

# ---- dimensions (metres, illustrative) ----
# Figures from the D2-55/D2-75 workshop manual, Technical data (Group 20).
R_CRANK = 0.050          # stroke 100 mm
L_ROD = 0.150            # not in the manual: estimate
BORE = 0.042             # bore 84 mm
PIN_TO_CROWN = 0.0477    # gudgeon pin centre to crown 47.66-47.74 mm
PISTON_H = 0.0877        # piston height 87.7 mm
DECK = R_CRANK + L_ROD + PIN_TO_CROWN + 0.0008   # underside of the head, ~0.8 mm clearance at TDC
HEAD_H = 0.070           # head height 70 mm
PC = (0.0, 0.0, DECK + 0.024)   # pre-combustion chamber centre (schematic position)
PC_R = 0.0115
FRAMES = 120             # 720 degrees
TINY = 0.001

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
scn.frame_start, scn.frame_end = 0, FRAMES
scn.render.fps = 24
col = scn.collection


# ---------------- materials ----------------
def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]


def material(name, hexc, rough=0.5, metal=0.0, alpha=1.0, emit=None, emit_k=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(hexc)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        if hasattr(m, "surface_render_method"):
            m.surface_render_method = "BLENDED"
        else:
            m.blend_method = "BLEND"
    if emit:
        b.inputs["Emission Color"].default_value = srgb(emit)
        b.inputs["Emission Strength"].default_value = emit_k
    return m


M = dict(
    paint=material("EnginePaint", "#217d69", 0.4, 0.12),
    cut=material("SectionFace", "#c8551b", 0.62, 0.05),
    liner=material("Liner", "#9aa3aa", 0.35, 0.85),
    port=material("PortWall", "#3f464b", 0.7, 0.4),
    alu=material("PistonAlloy", "#c3c8cd", 0.4, 0.8),
    steel=material("Steel", "#aab2b9", 0.32, 0.9),
    dark=material("CrownCarbon", "#4a4f53", 0.7, 0.4),
    bearing=material("Bearing", "#b88a4a", 0.35, 0.85),
    brass=material("Injector", "#c49b3f", 0.3, 0.9),
    spray=material("FuelSpray", "#f6dc8a", 0.3, 0.0, 0.8, "#f6dc8a", 0.6),
    flame=material("Combustion", "#ff8a26", 0.5, 0.0, 0.72, "#ff6a12", 4.0),
    air=material("IntakeAir", "#5aa6ee", 0.5, 0.0, 0.3, "#2c6fb3", 0.4),
    gas=material("ExhaustGas", "#8a8580", 0.8, 0.0, 0.45),
    oil=material("Oil", "#b07a1e", 0.2, 0.0, 0.55),
)


# ---------------- helpers ----------------
def link(obj):
    col.objects.link(obj)
    return obj


def mesh_obj(name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    me.materials.append(mat)
    return link(bpy.data.objects.new(name, me))


def cyl(name, r, depth, mat, loc=(0, 0, 0), axis="Z", segs=48, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    if axis == "Y":
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
    elif axis == "X":
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(loc))
    return mesh_obj(name, bm, mat)


def box(name, size, loc, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(loc))
    return mesh_obj(name, bm, mat, smooth=False)


def torus(name, R, r, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    bm = bmesh.new()
    segs, rings = 48, 10
    verts = []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        row = []
        for j in range(rings):
            b = 2 * math.pi * j / rings
            row.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
        verts.append(row)
    for i in range(segs):
        for j in range(rings):
            bm.faces.new((verts[i][j], verts[(i + 1) % segs][j], verts[(i + 1) % segs][(j + 1) % rings], verts[i][(j + 1) % rings]))
    o = mesh_obj(name, bm, mat)
    o.location, o.rotation_euler = loc, rot
    return o


def boolean(target, cutter, op="DIFFERENCE"):
    mod = target.modifiers.new(cutter.name, "BOOLEAN")
    mod.operation, mod.object, mod.solver = op, cutter, "EXACT"
    mod.material_mode = "TRANSFER"
    cutter.hide_render = cutter.hide_viewport = True
    return mod


def bake(obj):
    """Apply modifiers to the mesh, keeping the object."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    obj.modifiers.clear()
    obj.data = me


def join(name, parts, origin=(0, 0, 0)):
    for p in parts:
        if p.modifiers:
            bake(p)
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = parts[0]
    o.name = o.data.name = name
    scn.cursor.location = origin
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return o


cutters = []


def cutter(name, obj):
    cutters.append(obj)
    obj.name = name
    return obj


half = cutter("CutawayBox", box("CutawayBox", (1, 1, 1), (0, -0.5, 0.15), M["cut"]))


# ---------------- static: block, liner, head ----------------
block = box("Block", (0.17, 0.16, DECK - 0.06), (0, 0, (DECK + 0.06) / 2), M["paint"])
bore_cut = cutter("BoreCut", cyl("BoreCut", 0.053, 0.4, M["liner"], (0, 0, 0.2)))
boolean(block, bore_cut)
boolean(block, half)
bake(block)

liner = cyl("Liner", 0.053, DECK - 0.07, M["liner"], (0, 0, (DECK + 0.07) / 2))
liner_bore = cyl("LinerBore", BORE + 0.0005, 0.4, M["liner"], (0, 0, 0.2))
boolean(liner, liner_bore)
boolean(liner, half)
bake(liner)
bpy.data.objects.remove(liner_bore)

# crankcase: open box round the crank
case = box("Crankcase", (0.26, 0.17, 0.19), (0, 0, -0.025), M["paint"])
case_in = box("CaseIn", (0.24, 0.15, 0.2), (0, 0, -0.01), M["port"])
boolean(case, case_in)
boolean(case, half)
bake(case)
bpy.data.objects.remove(case_in)
oil = box("SumpOil", (0.238, 0.075, 0.03), (0, 0.0375, -0.093), M["oil"])

# head with ports, valve seats, guides, pre-combustion chamber, injector and glow plug bores
head = box("Head", (0.19, 0.16, HEAD_H), (0, 0, DECK + HEAD_H / 2), M["paint"])
VALVES = (("Intake", -0.0215, 0.0182), ("Exhaust", 0.0215, 0.0162))   # seat dia 36.4 / 32.4 mm
for name, x, rv in VALVES:
    side = -1 if x < 0 else 1
    boolean(head, cutter(name + "Seat", cyl(name + "Seat", rv, 0.03, M["port"], (x, 0, DECK + 0.006), r2=rv - 0.004)))
    boolean(head, cutter(name + "Rise", cyl(name + "Rise", rv - 0.004, 0.03, M["port"], (x, 0, DECK + 0.02))))
    boolean(head, cutter(name + "Port", cyl(name + "Port", 0.0135, 0.08, M["port"], (x + side * 0.05, 0, DECK + 0.03), "X")))
    boolean(head, cutter(name + "Guide", cyl(name + "Guide", 0.0045, 0.2, M["port"], (x, 0, DECK + 0.1))))
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=PC_R)
bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(PC))
boolean(head, cutter("Chamber", mesh_obj("Chamber", bm, M["port"])))
boolean(head, cutter("Throat", cyl("Throat", 0.0042, 0.03, M["port"], (0, 0, DECK + 0.008))))
boolean(head, cutter("InjBore", cyl("InjBore", 0.0075, 0.1, M["port"], (0, 0, PC[2] + 0.055))))
boolean(head, half)
bake(head)

# injector: brass body, steel nozzle, high-pressure pipe
TIP = PC[2] + PC_R - 0.001
inj = [cyl("InjBody", 0.0095, 0.05, M["brass"], (0, 0, DECK + HEAD_H + 0.03)),
       cyl("InjNut", 0.0072, (DECK + HEAD_H + 0.006) - (TIP + 0.012), M["steel"], (0, 0, ((DECK + HEAD_H + 0.006) + (TIP + 0.012)) / 2)),
       cyl("InjTip", 0.0025, 0.012, M["steel"], (0, 0, TIP + 0.006), r2=0.0055),
       cyl("InjCap", 0.006, 0.02, M["steel"], (0, 0, DECK + HEAD_H + 0.065))]
pipe_curve = bpy.data.curves.new("HPPipe", "CURVE")
pipe_curve.dimensions = "3D"
sp = pipe_curve.splines.new("BEZIER")
sp.bezier_points.add(2)
pts = [(0, 0, DECK + HEAD_H + 0.075), (0.0, 0.0, DECK + HEAD_H + 0.1), (0.06, 0.04, DECK + HEAD_H + 0.11)]
for bp_, p in zip(sp.bezier_points, pts):
    bp_.co = p
    bp_.handle_left_type = bp_.handle_right_type = "AUTO"
pipe_curve.bevel_depth = 0.003
pipe = link(bpy.data.objects.new("HPPipe", pipe_curve))
pipe.data.materials.append(M["steel"])
bpy.context.view_layer.objects.active = pipe
pipe.select_set(True)
bpy.ops.object.convert(target="MESH")
injector = join("Injector", inj + [pipe])

# glow plug: enters the chamber from behind the section, tip visible inside it
glow = join("GlowPlug", [cyl("GlowTip", 0.0022, 0.02, material("GlowElement", "#7d6a5a", 0.6, 0.5), (0.0, 0.006 + 0.01, PC[2] - 0.002), "Y"),
                          cyl("GlowBody", 0.006, 0.06, M["steel"], (0.0, 0.026 + 0.03, PC[2] - 0.002), "Y")])


# ---------------- moving: crank, rod, piston ----------------
crank_parts = [cyl("Journal", 0.034, 0.17, M["steel"], (0, 0, 0), "Y"),
               cyl("CrankPin", 0.026, 0.026, M["steel"], (0, 0, R_CRANK), "Y")]
for y in (-0.019, 0.019):
    web = box("Web", (0.06, 0.012, R_CRANK + 0.03), (0, y, R_CRANK / 2), M["steel"])
    cw = cyl("Counterweight", 0.075, 0.012, M["steel"], (0, y, 0), "Y")
    cw_cut = box("CWCut", (0.2, 0.05, 0.2), (0, y, 0.1), M["steel"])
    boolean(cw, cw_cut)
    bake(cw)
    bpy.data.objects.remove(cw_cut)
    crank_parts += [web, cw]
for y in (-0.055, 0.055):
    crank_parts.append(cyl("MainShell", 0.0355, 0.022, M["bearing"], (0, y, 0), "Y"))
crank = join("Crank", crank_parts)

rod_parts = [cyl("BigEnd", 0.034, 0.02, M["steel"], (0, 0, 0), "Y"),
             cyl("BigShell", 0.0275, 0.0212, M["bearing"], (0, 0, 0), "Y"),
             box("Beam", (0.016, 0.014, L_ROD - 0.035), (0, 0, L_ROD / 2), M["steel"]),
             box("FlangeA", (0.022, 0.004, L_ROD - 0.05), (0, 0.007, L_ROD / 2), M["steel"]),
             box("FlangeB", (0.022, 0.004, L_ROD - 0.05), (0, -0.007, L_ROD / 2), M["steel"]),
             cyl("SmallEnd", 0.021, 0.02, M["steel"], (0, 0, L_ROD), "Y"),
             cyl("SmallBush", 0.0153, 0.0212, M["bearing"], (0, 0, L_ROD), "Y"),
             box("Cap", (0.084, 0.02, 0.016), (0, 0, -0.034), M["steel"])]
for x in (-0.031, 0.031):
    rod_parts.append(cyl("CapBolt", 0.0042, 0.06, M["steel"], (x, 0, -0.012)))
    rod_parts.append(cyl("CapNut", 0.0072, 0.007, M["dark"], (x, 0, -0.045), segs=6))
rod = join("Rod", rod_parts)

piston_body = cyl("PistonBody", BORE - 0.0005, PISTON_H, M["alu"], (0, 0, PIN_TO_CROWN - PISTON_H / 2))
bowl = cutter("Bowl", cyl("Bowl", 0.016, 0.006, M["dark"], (0, 0, PIN_TO_CROWN), r2=0.011, segs=40))
skirt = cutter("Skirt", cyl("Skirt", BORE - 0.005, 0.07, M["alu"], (0, 0, -0.02)))
boolean(piston_body, bowl)
boolean(piston_body, skirt)
bake(piston_body)
piston_parts = [piston_body, cyl("PistonPin", 0.014, 0.074, M["steel"], (0, 0, 0), "Y")]
for dz, h in ((PIN_TO_CROWN - 0.008, 0.002), (PIN_TO_CROWN - 0.014, 0.0015), (PIN_TO_CROWN - 0.021, 0.004)):
    piston_parts.append(cyl("Ring", BORE - 0.0002, h, M["dark"], (0, 0, dz)))
for y in (-0.024, 0.024):
    piston_parts.append(cyl("PinBoss", 0.02, 0.012, M["alu"], (0, y, 0), "Y"))
piston = join("Piston", piston_parts)


# ---------------- valves, springs ----------------
def valve(name, x, rv):
    top = DECK + HEAD_H + SPRING_FREE
    parts = [cyl(name + "Head", rv - 0.0005, 0.005, M["steel"], (x, 0, DECK + 0.0035), r2=0.0042),
             cyl(name + "Stem", 0.0035, top + 0.008 - DECK, M["steel"], (x, 0, (top + 0.008 + DECK) / 2)),
             cyl(name + "Retainer", 0.011, 0.004, M["steel"], (x, 0, top + 0.002))]
    return join(name, parts, (x, 0, DECK))


def spring(name, x):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions = "3D"
    s = c.splines.new("POLY")
    n = 7 * 24
    s.points.add(n)
    for i in range(n + 1):
        a = 2 * math.pi * i / 24
        s.points[i].co = (x + 0.009 * math.cos(a), 0.009 * math.sin(a), i / n, 1)  # unit height
    c.bevel_depth = 0.0016
    c.bevel_resolution = 2
    o = link(bpy.data.objects.new(name, c))
    o.data.materials.append(M["steel"])
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    scn.cursor.location = (x, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    o.location = (x, 0, DECK + HEAD_H)   # spring seat on the head top
    return o


SPRING_FREE = 0.031  # installed height; free length 35 mm, 30.4 mm at 79 N
ivalve, evalve = valve("IntakeValve", VALVES[0][1], VALVES[0][2]), valve("ExhaustValve", VALVES[1][1], VALVES[1][2])
ispring, espring = spring("IntakeSpring", VALVES[0][1]), spring("ExhaustSpring", VALVES[1][1])


# ---------------- gas volumes ----------------
def volume(name, mat, r=BORE - 0.0012):
    o = cyl(name, r, 1.0, mat, (0, 0, -0.5))   # unit height hanging down from origin
    scn.cursor.location = (0, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    o.location = (0, 0, DECK)
    return o


charge, flame, exhaust = volume("Charge", M["air"]), volume("Flame", M["flame"], BORE - 0.002), volume("Exhaust", M["gas"])

# fuel spray: pintle nozzle, a narrow hollow cone down into the chamber
spray = cyl("Spray", 0.0007, 0.016, M["spray"], (0, 0, -0.008), r2=0.0045, segs=24)
spray.data.transform(Matrix.Rotation(math.pi, 4, "X"))
spray.location = (0, 0, TIP)

# combustion starts in the chamber, then jets through the throat
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=PC_R - 0.0006)
chamber_flame = mesh_obj("ChamberFlame", bm, M["flame"])
chamber_flame.location = PC
jet = cyl("Jet", 0.0038, 1.0, M["flame"], (0, 0, -0.5), r2=0.0038)
jet.location = (0, 0, PC[2] - PC_R + 0.001)

for c in cutters:
    bpy.data.objects.remove(c)
for o in list(scn.objects):
    if o.type == "MESH" and o.data.materials and o.data.materials[0] == M["cut"] and o.name.startswith("Cutaway"):
        bpy.data.objects.remove(o)


# ---------------- animation ----------------
def lift(deg, open_at, dur, peak):
    t = (deg - open_at) % 720
    return peak * math.sin(math.pi * t / dur) ** 1.5 if t < dur else 0.0


def ramp(deg, a, b):
    return min(1.0, max(0.0, (deg - a) / (b - a)))


for obj in (crank, rod):
    obj.rotation_mode = "XYZ"

for f in range(FRAMES + 1):
    deg = 720.0 * f / FRAMES
    th = math.radians(deg)
    cp = Vector((R_CRANK * math.sin(th), 0, R_CRANK * math.cos(th)))
    zp = R_CRANK * math.cos(th) + math.sqrt(L_ROD ** 2 - (R_CRANK * math.sin(th)) ** 2)
    crown = zp + PIN_TO_CROWN
    gap = max(DECK - crown, 0.0015)

    crank.rotation_euler = (0, th, 0)
    crank.keyframe_insert("rotation_euler", frame=f)
    rod.location = cp
    rod.rotation_euler = (0, math.atan2(-cp.x, zp - cp.z), 0)
    rod.keyframe_insert("location", frame=f)
    rod.keyframe_insert("rotation_euler", frame=f)
    piston.location = (0, 0, zp)
    piston.keyframe_insert("location", frame=f)

    li = lift(deg, 707, 236, 0.0085)   # inlet opens 13 BTDC, closes 43 ABDC (manual)
    le = lift(deg, 497, 236, 0.0085)   # exhaust opens 43 BBDC, closes 13 ATDC (manual)
    for v, s, l in ((ivalve, ispring, li), (evalve, espring, le)):
        v.location = (v.location.x, 0, DECK - l)
        v.keyframe_insert("location", frame=f)
        s.scale = (1, 1, SPRING_FREE - l)
        s.keyframe_insert("scale", frame=f)

    # injection starts 22 BTDC (manual); firing TDC is at 360
    k = max(0.0, math.sin(math.pi * (deg - 338) / 24)) if 338 <= deg <= 362 else 0.0
    spray.scale = (max(k, TINY),) * 3
    spray.keyframe_insert("scale", frame=f)

    pc = ramp(deg, 346, 356) * (1 - ramp(deg, 384, 420))
    chamber_flame.scale = (max(pc, TINY),) * 3
    chamber_flame.keyframe_insert("scale", frame=f)
    jt = ramp(deg, 352, 362) * (1 - ramp(deg, 380, 400))
    jet.scale = (max(jt, TINY), max(jt, TINY), max(PC[2] - PC_R + 0.001 - crown, 0.002))
    jet.keyframe_insert("scale", frame=f)

    fl = ramp(deg, 358, 376) * (1 - ramp(deg, 392, 470))
    flame.scale = (max(fl, TINY), max(fl, TINY), gap)
    flame.keyframe_insert("scale", frame=f)

    ch = ramp(deg, 0, 40) * (1 - ramp(deg, 356, 366))
    charge.scale = (max(ch, TINY), max(ch, TINY), gap)
    charge.keyframe_insert("scale", frame=f)

    ex = ramp(deg, 400, 470) * (1 - ramp(deg, 700, 719))
    exhaust.scale = (max(ex, TINY), max(ex, TINY), gap)
    exhaust.keyframe_insert("scale", frame=f)

for o in scn.objects:
    if o.animation_data and o.animation_data.action:
        act = o.animation_data.action
        fcs = []
        if hasattr(act, "fcurves"):
            fcs = act.fcurves
        else:  # layered actions (Blender 4.4+)
            for layer in act.layers:
                for strip in layer.strips:
                    for bag in strip.channelbags:
                        fcs += list(bag.fcurves)
        for fc in fcs:
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"

scn.frame_set(0)

# ---------------- export ----------------
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=SAVE_BLEND)
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format="GLB", export_apply=True, export_animations=True,
    export_animation_mode="SCENE", export_force_sampling=True, export_frame_step=1,
    export_yup=True, export_cameras=False, export_lights=False, export_draco_mesh_compression_enable=False,
)
print("WROTE", OUT, os.path.getsize(OUT))
