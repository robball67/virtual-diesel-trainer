/* Inside the engine: crankshaft, pistons, camshaft, timing gears, valves and
   the head gasket. The shapes are built in Blender from the workshop manual's
   dimensions (blender/build_internals.py -> assets/internals.glb), one copy of
   each. This file places the copies, turns them with the engine and spreads
   the small pieces (rings, caps, pins) apart at the end of the teardown.
   +X aft, +Y up, +Z alternator side. */
import {withAO} from "./finish.js";
import {part01} from "./teardown.js";

export const INNER = {
  pistons: {n: "Pistons and connecting rods", s: "structure", d: "Four aluminium pistons, each with two compression rings and one oil ring. The connecting rod joins the piston to the crankshaft and turns its up-and-down movement into rotation. Worn or stuck rings cause low compression, hard starting and blue smoke. Bore 84 mm, stroke 100 mm."},
  crankshaft: {n: "Crankshaft and main bearings", s: "structure", d: "Turns the push of the pistons into rotation. It runs in the block on thin bearing shells fed with oil under pressure, held by the caps underneath. Low oil pressure damages these bearings first, which is why the oil alarm means stop the engine."},
  flydisc: {n: "Flywheel", s: "structure", d: "The heavy disc on the aft end of the crankshaft keeps the engine turning smoothly between firing strokes. The starter motor drives the ring of teeth round its edge."},
  timing: {n: "Timing gears", s: "structure", d: "The crankshaft gear drives the camshaft through the idler gear, at half engine speed, so each valve opens at the right moment. The gears are marked and must be lined up when they are fitted. The oil pump sits inside the idler gear."},
  camshaft: {n: "Camshaft and valve lifters", s: "structure", d: "Turns at half engine speed. Each lobe lifts a valve lifter and pushrod, which open one valve. The same shaft works the fuel injection pump."},
  valves: {n: "Valves, springs and rocker gear", s: "structure", d: "Each cylinder has one inlet and one exhaust valve. The pushrod tips the rocker arm, the rocker opens the valve and the spring closes it. The small gap at the rocker, the valve clearance, is 0.20 mm on a cold engine."},
  gasket: {n: "Cylinder head gasket", s: "structure", d: "Seals the joint between the block and the cylinder head. If it fails, coolant, oil and combustion gas can mix: look for white smoke, falling coolant level or milky oil."},
  strainer: {n: "Oil pickup and strainer", s: "oil", d: "The pump draws oil from the bottom of the sump through this strainer. It is the reason the oil level must never fall below the lower mark, especially when the boat heels."}
};

const XS = [-.21, -.07, .07, .21], THROW = [0, Math.PI, Math.PI, 0], OFF = [0, 540, 180, 360];
const R = .05, ROD = .15, CRY = .20, CAMY = .306, CAMZ = -.0815, SHY = .5925, SHZ = -.030, VZ = .012, TAU = Math.PI * 2;
const GEARS = {crank: [CRY, 0, 28], idler: [CRY, -.0781, 50], cam: [CAMY, CAMZ, 56]};

export function buildInternals({T, part, mat, palette, done}) {
  const groups = {};
  for (const id of Object.keys(INNER)) groups[id] = part(id, [0, 0, 0]);
  const at = (g, x, y, z) => { const s = new T.Group(); s.position.set(x, y, z); g.add(s); return s; };

  const crank = at(groups.crankshaft, 0, CRY, 0), disc = at(groups.flydisc, 0, CRY, 0), cam = at(groups.camshaft, 0, CAMY, CAMZ);
  const caps = [-.279, -.14, 0, .14, .279].map(x => at(groups.crankshaft, x, CRY, 0));
  const spin = Object.fromEntries(Object.entries(GEARS).map(([k, [y, z]]) => [k, at(groups.timing, -.309, y, z)]));
  const cyls = XS.map(x => {
    const pis = at(groups.pistons, x, 0, 0), rod = at(groups.pistons, x, 0, 0);
    return {pis, rod, cap: at(rod, 0, 0, 0), pin: at(pis, 0, 0, 0), rings: [0, 1, 2].map(() => at(pis, 0, 0, 0))};
  });
  const shaft = at(groups.valves, 0, SHY, SHZ);
  const valves = [];
  XS.forEach((x, k) => [[-.022, 465, "valvein"], [.022, 255, "valveex"]].forEach(([dx, centre, node]) => {
    const xx = x + dx;
    valves.push({node, nose: -(OFF[k] + centre) / 2 * Math.PI / 180, valve: at(groups.valves, xx, .452, VZ), spring: at(groups.valves, xx, .5505, VZ),
      ret: at(groups.valves, xx, .5757, VZ), arm: at(groups.valves, xx, SHY, SHZ), rod: at(groups.valves, xx, 0, 0), tappet: at(groups.camshaft, xx, 0, CAMZ)});
  }));
  const gasket = at(groups.gasket, 0, .4495, 0), strainer = at(groups.strainer, -.05, -.028, 0);

  /* gear phases: a tooth of one gear meets a gap of the next along the line between centres */
  const phase = {crank: 0};
  for (const [a, b] of [["crank", "idler"], ["idler", "cam"]]) {
    const [ya, za, na] = GEARS[a], [yb, zb, nb] = GEARS[b], line = Math.atan2(zb - za, yb - ya);
    const u = (line - phase[a]) / TAU * na;
    phase[b] = line + Math.PI - (.5 - u) * TAU / nb;
  }

  /* cam lift for a lobe whose nose sits at angle `nose`, same curve as the Blender lobe */
  const HALF = 62 * Math.PI / 180;
  function lift(rot, nose) {
    let d = (-rot - nose) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    d = Math.abs(d);
    return d < HALF ? .0066 * Math.pow(Math.cos(d / HALF * Math.PI / 2), 1.4) : 0;
  }

  let angle = 0, apart = 0;
  function pose() {
    crank.rotation.x = disc.rotation.x = angle;
    spin.crank.rotation.x = angle + phase.crank;
    spin.idler.rotation.x = -angle * 28 / 50 + phase.idler;
    spin.cam.rotation.x = angle / 2 + phase.cam;
    cam.rotation.x = angle / 2;
    cyls.forEach((c, k) => {
      const th = angle + THROW[k], cy = CRY + R * Math.cos(th), cz = R * Math.sin(th), py = cy + Math.sqrt(ROD * ROD - cz * cz);
      c.pis.position.y = py;
      c.rod.position.set(XS[k], cy, cz);
      c.rod.rotation.x = Math.atan2(-cz, py - cy);
      c.cap.position.y = -.05 * apart;
      c.rings.forEach((r, i) => { r.position.y = [.075, .055, .035][i] * apart; });
    });
    caps.forEach(c => { c.position.y = CRY - .085 * apart; });
    for (const v of valves) {
      const l = lift(angle / 2, v.nose), base = CAMY + .0118 + l;
      v.tappet.position.y = base + .03 * apart;
      v.valve.position.y = .452 - l - .055 * apart;
      v.ret.position.y = .5757 - l;
      v.spring.scale.y = (.0252 - l) / .0252;
      v.arm.rotation.x = l / .042;
      /* pushrod: from the lifter's cup up to the clearance screw */
      const y0 = base + .0135, y1 = SHY - .004 + l, z1 = SHZ - .0415;
      v.rod.position.set(v.rod.position.x, y0 - .10 * apart, CAMZ);
      v.rod.rotation.x = Math.atan2(z1 - CAMZ, y1 - y0);
      v.rod.scale.y = Math.hypot(y1 - y0, z1 - CAMZ) / .166;
    }
  }
  pose();

  import("three/examples/jsm/loaders/GLTFLoader.js")
    .then(({GLTFLoader}) => new GLTFLoader().loadAsync("assets/internals.glb"))
    .then(async gltf => {
      const geos = new Set();
      gltf.scene.traverse(o => { if (o.isMesh && o.geometry.userData.ao !== undefined) geos.add(o.geometry); });
      await Promise.all([...geos].map(g => gltf.parser.getDependency("accessor", g.userData.ao).then(a => g.setAttribute("_ao", a))));
      const nodes = {}, mats = {};
      for (const n of gltf.scene.children) { nodes[n.name] = []; n.traverse(o => { if (o.isMesh) nodes[n.name].push(o); }); }
      /* one material per part and colour, so highlighting one part leaves the others alone */
      function put(id, node, holder) {
        for (const o of nodes[node] || []) {
          const key = id + o.material.name, p = palette[o.material.name] || palette.STEEL;
          if (!mats[key]) { mats[key] = mat(p); if (o.geometry.attributes._ao) withAO(mats[key]); }
          const m = new T.Mesh(o.geometry, mats[key]);
          m.userData.c = p.c; m.castShadow = m.receiveShadow = true;
          holder.add(m);
        }
      }
      put("crankshaft", "crank", crank); caps.forEach(c => put("crankshaft", "maincap", c));
      put("flydisc", "flydisc", disc);
      put("camshaft", "camshaft", cam);
      for (const k of Object.keys(spin)) put("timing", "gear" + k, spin[k]);
      for (const c of cyls) {
        put("pistons", "piston", c.pis); put("pistons", "pin", c.pin);
        c.rings.forEach((r, i) => put("pistons", "ring" + (i + 1), r));
        put("pistons", "rod", c.rod); put("pistons", "rodcap", c.cap);
      }
      put("valves", "rockershaft", shaft);
      for (const v of valves) {
        put("valves", v.node, v.valve); put("valves", "spring", v.spring); put("valves", "retainer", v.ret);
        put("valves", "rockerarm", v.arm); put("valves", "pushrod", v.rod); put("camshaft", "tappet", v.tappet);
      }
      put("gasket", "gasket", gasket); put("strainer", "strainer", strainer);
      done();
    })
    .catch(e => console.warn("Engine internals not loaded", e));

  return {
    turn(a) { angle = a; pose(); },
    spread(t) { const v = part01(t, .72, 1); if (v !== apart) { apart = v; pose(); } }
  };
}
