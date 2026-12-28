/* Fuel pre-filter: draining the water, and changing the insert. The props, and where everything is at any moment.
   Same rules as oilchange.js: pose(step, t) depends on nothing but the step and t.
   The pre-filter is an extra that sits somewhere in the boat between the tank and the engine, so it is not on
   our engine model: this job brings its own, built like the one in the manual. y = 0 is the underside of its head. */
import {span, mix} from "./stage.js";
import {createProps} from "./props.js";

export function preFilter(T, kit) {
  const P = createProps(T, kit), {props, grp, TOOL, STEEL, BLACK, MARK} = P, {add, cyl, lathe, rbox, OJ} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
  const DIESEL = {c: "#d8a437", r: .12, m: 0, f: "plain"}, WATER = {c: "#6f8fa0", r: .10, m: 0, f: "plain"}, HEAD = {c: "#aeb4b8", r: .45, m: .7, f: "cast"}, CLEAR = {c: "#b9d2dc", r: .08, m: 0, f: "plain"};
  const BLUE = {c: "#2f62a8", r: .55, m: 0, f: "plain"}, OLDB = {c: "#5a5f58", r: .8, m: 0, f: "plain"}, RED = {c: "#c2382a", r: .4, m: .1, f: "plain"}, BRASS = {c: "#c49b3f", r: .35, m: .8, f: "bronze"}, SLUDGE = {c: "#2c241a", r: .9, m: 0, f: "plain"};
  const F = V(-.03, .355, -.560), INS = .078, BOWL = .076;          // the filter; height of the insert and of the bowl
  const PAN = V(F.x, .010, F.z), HANDB = V(F.x + .150, F.y - .185, F.z - .02), HANDI = V(F.x - .150, F.y - .080, F.z - .02);
  const PUMP = V(.02, .535, -.297), PRESS = V(0, .82, -.572).normalize();

  /* ---- head with its bracket and the two hoses; the cock is on the one from the tank ---- */
  const body = grp(); body.position.copy(F);
  add(body, lathe([[0, .034], [.018, .034], [.034, .028], [.0440, .014], [.0470, .010], [.0470, 0], [.0395, 0], [.0395, .008], [0, .010]], 56), HEAD, null, null, {ds: true});
  add(body, rbox(.105, .062, .008, .004), HEAD, [0, .040, .050]); add(body, rbox(.040, .030, .036, .004), HEAD, [0, .022, .036]);
  for (const x of [-.036, .036]) { add(body, new T.CylinderGeometry(.0075, .0075, .006, 6), STEEL, [x, .052, .043], [PI / 2, 0, 0]); add(body, cyl(.0100, .0016), STEEL, [x, .052, .0455], [PI / 2, 0, 0]); }
  for (const s of [1, -1]) { add(body, cyl(.0085, .026), HEAD, [s * .055, .014, 0], [0, 0, PI / 2]); add(body, new T.CylinderGeometry(.0115, .0115, .010, 6), BRASS, [s * .070, .014, 0], [0, 0, PI / 2]); }
  const COCK = V(F.x + .150, F.y + .014, F.z);
  P.hose([[F.x + .074, F.y + .014, F.z], [F.x + .100, F.y + .014, F.z], [F.x + .128, F.y + .014, F.z]], .0085, kit.RUBBER);
  P.hose([[F.x + .172, F.y + .014, F.z], [F.x + .230, F.y + .010, F.z + .01], [F.x + .300, F.y - .050, F.z + .05], [F.x + .340, F.y - .170, F.z + .11]], .0085, kit.RUBBER);
  P.hose([[F.x - .074, F.y + .014, F.z], [F.x - .130, F.y + .018, F.z + .01], [F.x - .165, F.y + .050, F.z + .10], [F.x - .120, F.y + .085, F.z + .21]], .0085, kit.RUBBER);
  const cock = grp(); cock.position.copy(COCK); add(cock, cyl(.0125, .046), BRASS, null, [0, 0, PI / 2]); add(cock, new T.SphereGeometry(.0160, 24, 16), BRASS); add(cock, cyl(.0045, .020), STEEL, [0, .018, 0]);
  const lever = grp(cock); lever.position.y = .029; add(lever, rbox(.062, .005, .011, .002), RED, [.024, 0, 0]);
  { const l = P.plate("FROM TANK", .062, .014, {px: 36}); l.position.set(0, -.032, -.016); cock.add(l); }

  /* ---- the screws you touch: vent B on top, the long bolt down the middle, drain A at the bottom ---- */
  const vent = grp(), VENT = V(F.x + .0270, F.y + .0290, F.z - .0120); add(vent, new T.CylinderGeometry(.0062, .0062, .0060, 6), BRASS, [0, .0065, 0]); add(vent, cyl(.0036, .012), BRASS, [0, -.001, 0]);
  const bolt = grp(); add(bolt, new T.CylinderGeometry(.0085, .0085, .0080, 6), STEEL, [0, .0400, 0]); add(bolt, cyl(.0125, .0020), STEEL, [0, .0350, 0]); add(bolt, cyl(.0040, .1970), STEEL, [0, -.0640, 0]);

  /* ---- insert, bowl with its foot, drain screw. The two liquids fill the bowl: water below, diesel on top ---- */
  function insert(tone, worn) {
    const g = grp(); add(g, lathe([[.0100, 0], [.0400, 0], [.0400, -.004], [.0400, -INS], [.0100, -INS]], 56), tone, null, null, {ds: true});
    for (let k = 0; k < 44; k++) { const a = k / 44 * PI * 2; add(g, rbox(.0016, INS - .014, .0030, .0004), worn && k % 3 === 0 ? SLUDGE : tone, [Math.cos(a) * .0402, -INS / 2, Math.sin(a) * .0402], [0, -a, 0]); }
    for (const y of [-.0035, -INS + .0035]) add(g, lathe([[.0100, -.0035], [.0430, -.0035], [.0430, .0035], [.0100, .0035], [.0100, -.0035]], 56), worn ? OLDB : BLACK, [0, y, 0]);
    return g;
  }
  const oldIns = insert({c: "#6d5f45", r: .95, m: 0, f: "plain"}, true), newIns = insert(BLUE, false);
  const bowl = grp(), FLOOR = -BOWL + .004;                         // in the bowl's own frame y = 0 is its rim
  P.glass(add(bowl, lathe([[.0440, 0], [.0455, 0], [.0440, -BOWL * .9], [.0400, -BOWL], [0, -BOWL], [0, -BOWL + .003], [.0385, -BOWL + .003], [.0415, -BOWL * .88], [.0425, 0]], 56), CLEAR, null, null, {ds: true}), .42);
  add(bowl, lathe([[.0425, -.0010], [.0465, -.0010], [.0465, .0030], [.0425, .0030], [.0425, -.0010]], 56), HEAD);
  add(bowl, lathe([[0, -.0105], [.0300, -.0105], [.0410, -.0040], [.0410, 0], [0, 0]], 48), HEAD, [0, -BOWL, 0]); add(bowl, cyl(.0070, .008), BLACK, [0, -BOWL - .012, 0]);
  const lower = P.glass(add(bowl, new T.CylinderGeometry(.0400, .0385, 1, 48), WATER), .88), upper = P.glass(add(bowl, new T.CylinderGeometry(.0410, .0400, 1, 48), DIESEL), .70);
  lower.renderOrder = upper.renderOrder = 2;                       // drawn after the bowl, or its glass hides them
  const dirt = Array.from({length: 26}, (_, k) => { const a = k * 2.399, r = .034 * Math.sqrt((k + .5) / 26), m = add(bowl, new T.SphereGeometry(1, 9, 6), SLUDGE, [Math.cos(a) * r, FLOOR + .001, Math.sin(a) * r]); m.scale.set(.0052, .0014, .0044); m.userData.u = (k * .618) % 1; return m; });
  const drain = grp(bowl); drain.position.y = -BOWL - .016; add(drain, cyl(.0052, .012), RED, [0, -.004, 0]); add(drain, rbox(.026, .0100, .0050, .0016), RED, [0, -.013, 0]);
  const beads = Array.from({length: 14}, (_, k) => { const m = add(bowl, new T.SphereGeometry(1, 12, 8), WATER); m.userData.k = k; return m; });

  /* what you pour and catch it in */
  const pan = P.bucket(WATER.c), streamW = P.stream(WATER), streamD = P.stream(DIESEL);
  const jar = grp(), JAR = V(F.x, .040, F.z - .100); P.glass(add(jar, lathe([[0, 0], [.036, 0], [.036, .100], [.034, .100], [.034, .003], [0, .003]], 48), CLEAR, null, null, {ds: true}), .40);
  const jarW = P.glass(add(jar, cyl(.0335, 1), WATER), .85), jarD = P.glass(add(jar, cyl(.0335, 1), DIESEL), .85); jar.position.copy(JAR);
  const tags = [["DIESEL", .060, "#8a6413"], ["WATER", .022, "#3d5c6c"]].map(([w, y, ink]) => { const l = P.plate(w, .042, .014, {px: 38, ink}); l.position.set(-.066, y, -.010); jar.add(l); return l; });

  const rag = P.rag(), arrow = P.turnArrow(), push = P.arrow(.06), okRing = P.okRing(.050, [F.x, F.y - .001, F.z], [PI / 2, 0, 0]), heat = P.heat();
  push.quaternion.setFromUnitVectors(V(0, 1, 0), PRESS.clone().negate());
  const ring = grp(); { const s = P.spanner(.0078); s.rotation.z = -PI / 2; ring.add(s); }      // turns about the bolt
  const well = P.glass(add(props, new T.SphereGeometry(1, 24, 14), DIESEL, [VENT.x, VENT.y + .001, VENT.z]), .82);
  const bubbles = Array.from({length: 9}, (_, k) => { const m = add(props, new T.SphereGeometry(1, 12, 8), {c: "#fffaf0", r: .15, m: 0, f: "plain"}); m.userData.k = k; return m; });
  P.watch(lever, 1, 8); P.watch(drain, 2); P.watch(vent, 9); P.watch(bolt, 4, 7); P.watch(oldIns, 5); P.watch(newIns, 6);

  const NEAR = {look: [F.x, F.y - .060, F.z], dir: [-.30, .16, -1], w: .40, h: .36}, WIDE = {look: [F.x + .02, F.y - .130, F.z], dir: [-.28, .16, -1], w: .62, h: .56};
  const SHOTS = [{look: [.0, .34, -.10], dir: [-.42, .22, -1], w: 1.35, h: 1.02}, {look: [F.x + .085, F.y + .010, F.z], dir: [-.10, .42, -1], w: .36, h: .28}, {look: [F.x, F.y - .165, F.z], dir: [-.28, .10, -1], w: .56, h: .50}, {look: [F.x - .012, JAR.y + .046, JAR.z], dir: [0, .10, -1], w: .24, h: .18},
    WIDE, WIDE, WIDE, NEAR, {look: [F.x + .085, F.y + .010, F.z], dir: [-.10, .42, -1], w: .36, h: .28}, {look: [-.005, .430, -.420], dir: [-.62, .50, -1], w: .46, h: .40}, NEAR], N = SHOTS.length;
  const KITSHOT = {look: [.02, .30, -.2], dir: [-.42, .22, -1], w: 1.30, h: 1.0};

  return {
    props,
    enter() {}, leave() { OJ.fpump.x = OJ.fpump.tx = 0; OJ.fpump.g.position.fromArray(OJ.fpump.bp); },
    focus: i => i < 1 || i >= N ? "all" : i === 9 ? ["fuelfilter"] : [],
    shot: (i, t) => i < 0 || i >= N ? KITSHOT : i === 0 && t > .25 ? NEAR : SHOTS[i],
    hot: i => i === 1 || i === 8 ? COCK.clone().add(V(.03, .030, 0)) : i === 2 ? V(F.x, F.y - INS - BOWL - .028, F.z - .008) : i === 3 ? JAR.clone().add(V(.012, .03, -.036)) : i === 4 || i === 7 ? F.clone().add(V(0, .044, 0)) : i === 5 ? V(F.x - .015, F.y - .050, F.z - .040) : i === 6 ? HANDI.clone().add(V(0, -.03, -.04)) : i === 9 ? PUMP.clone() : V(F.x - .015, F.y - INS - .040, F.z - .044),
    read(i, t) {
      if (i === 0) return {label: "In the bowl", text: t < .85 ? "Water sinking" : "Water under the fuel"};
      if (i === 1) return {label: "Fuel cock", text: t < .9 ? "Closing" : "Closed"};
      if (i === 2) return {label: "Out of the drain", text: t < .20 ? "Vent open" : t < .62 ? "Water" : t < .84 ? "Clean fuel" : t < .97 ? "Closing by hand" : "Closed"};
      if (i === 3) return {label: "In the glass", text: t < .55 ? "Settling" : "Water at the bottom"};
      if (i === 4) return {label: "Bowl", text: t < .55 ? "Undoing the bolt" : t < 1 ? "Coming down" : "Off"};
      if (i === 5) return {label: "Bowl", text: t < .34 ? "Old insert out" : t < .94 ? "Wiping" : "Clean"};
      if (i === 6) return {label: "New insert", text: t < .95 ? "Going in" : "In place"};
      if (i === 7) return {label: "Bolt", text: t < .45 ? "Bowl going up" : t < .96 ? "Tightening" : "Tight"};
      if (i === 8) return {label: "Fuel cock", text: t < .9 ? "Opening" : "Open"};
      if (i === 9) return {label: "At the vent screw", text: t < .20 ? "None yet" : t < .62 ? "Fuel and air" : t < .90 ? "Clear fuel: close it" : "Closed"};
      if (i === 10) return {label: "Pre-filter", text: t < .9 ? "Checking" : "Dry"};
      return null;
    },
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0, kitOut = i < 0;
      P.pulse(i, wait); heat(i === 0 ? 1 - span(t, .05, .7) : 0, wait || t * 5);
      const p0 = at(0), p1 = at(1), p2 = at(2), p4 = at(4), p5 = at(5), p6 = at(6), p7 = at(7), p8 = at(8), p9 = at(9);

      lever.rotation.y = PI / 2 * (span(p1, .10, .90) - span(p8, .10, .90));

      /* the bolt and the bowl: undone and lowered, then set aside, and back again */
      const undo = span(p4, .10, .50), low = span(p4, .56, .86), side = span(p4, .86, 1), home = span(p7, 0, .20), rise = span(p7, .20, .42), tight = span(p7, .48, .94);
      const out = i <= 4 ? undo : 1 - tight, dn = i <= 4 ? low : 1 - rise, sd = i <= 4 ? side : 1 - home;
      const drop = .098 * dn, bowlAt = V(F.x, F.y - INS - .003 - drop, F.z).lerp(HANDB, sd);
      bowl.position.copy(bowlAt);
      bolt.position.set(F.x, F.y + .026 * out, F.z); bolt.rotation.y = out * PI * 8;
      bolt.visible = true;
      ring.visible = i === 4 && p4 > .02 && p4 < .54 || i === 7 && p7 > .44 && p7 < 1 || kitOut;
      const near = i === 4 ? span(p4, .02, .10) * (1 - span(p4, .50, .54)) : span(p7, .44, .50) * (1 - span(p7, .95, 1));
      ring.position.set(F.x, F.y + .0400 + .026 * out + .05 * (1 - near), F.z); ring.rotation.set(0, -.9 + Math.sin((i === 4 ? -undo : tight) * PI * 6) * .55 + (i === 4 ? .3 : 0), 0);

      /* the inserts: the old one comes down with the bowl and is lifted out; the new one goes back up with it */
      const lift = span(p5, .02, .20), go = span(p5, .20, .34), come = span(p6, .06, .55), sit = span(p6, .55, .92), SEAT = INS + .001;
      const inBowl = bowlAt.clone().add(V(0, SEAT, 0));
      oldIns.visible = i <= 4 || i === 5 && go < 1; oldIns.position.copy(inBowl).add(V(0, .055 * lift, 0)).lerp(HANDI, go);
      newIns.visible = i >= 6 || kitOut; newIns.position.copy(i > 6 ? inBowl : HANDI.clone().lerp(inBowl.clone().add(V(0, .055, 0)), come)); if (i === 6) newIns.position.y -= .055 * sit;

      /* water and diesel in the bowl; r is how much is left in it */
      const settle = span(p0, .15, .90), run = span(p2, .20, .78), wet = 1 - run, refill = span(p9, .10, .60), H = BOWL - .006;
      const w = i <= 2 ? .34 * settle * Math.max(0, 1 - run * 1.75) : 0, d = i <= 2 ? Math.max(0, 1 - .34 * settle - .30 * Math.max(0, run * 1.75 - 1)) : i < 9 ? 0 : refill;
      const left = i <= 2 ? d - .20 * run : d;
      lower.visible = w > .01; lower.scale.y = Math.max(.001, H * w); lower.position.y = FLOOR + H * w / 2;
      upper.visible = left > .01; upper.scale.y = Math.max(.001, H * left); upper.position.y = FLOOR + H * (w + left / 2);
      beads.forEach(m => { const k = m.userData.k, a = k * 2.4, r = .012 + .022 * ((k * .7549) % 1), u = Math.max(0, Math.min(1, p0 * 1.6 - k * .045)); m.visible = i === 0 && u > 0 && u < 1 || i < 0; m.position.set(Math.cos(a) * r, mix(-.004 - .02 * (k % 3) / 3, FLOOR + H * .30 * settle, u * u), Math.sin(a) * r); m.scale.setScalar(.0026 + .0012 * (k % 3)); });
      const wiped = span(p5, .40, .92); dirt.forEach(m => { m.visible = i < 5 || i === 5 && m.userData.u > wiped; });

      /* draining: vent open, drain open; water first, then fuel; both closed again */
      const vOpen = i === 2 ? span(p2, .02, .16) * (1 - span(p2, .84, .92)) : i === 9 ? span(p9, .02, .14) * (1 - span(p9, .74, .90)) : 0;
      const dOpen = i === 2 ? span(p2, .14, .24) * (1 - span(p2, .80, .97)) : 0;
      vent.position.set(VENT.x, VENT.y + .007 * vOpen, VENT.z); vent.rotation.y = vOpen * PI * 6;
      drain.rotation.y = -dOpen * PI * 4; drain.position.y = -BOWL - .016 - .005 * dOpen;
      pan.g.visible = i === 1 && p1 > .8 || i === 2 || i >= 4 && i <= 7 || kitOut; pan.g.position.copy(PAN); pan.fill(i < 2 ? 0 : .36 * run);
      const surf = PAN.y + .012 + .118 * .36 * run, from = F.y - INS - BOWL - .036, flow = i === 2 ? span(p2, .20, .26) * (1 - span(p2, .80, .86)) : 0, isW = run < .57;
      for (const [s, on] of [[streamW, isW], [streamD, !isW]]) { s.visible = flow > .02 && on; if (s.visible) { const len = (from - surf) * (p2 < .27 ? span(p2, .20, .27) : 1); s.scale.set(.7 * flow, Math.max(.001, len), .7 * flow); s.position.set(F.x, from - len / 2, F.z); } }

      /* what came out, in a glass */
      jar.visible = i === 3 || kitOut; const s3 = i === 3 ? span(t, .05, .60) : 0, JH = .070;
      jarW.visible = i === 3; jarD.visible = i === 3; const hw = JH * .42 * s3; jarW.scale.y = Math.max(.0005, hw); jarW.position.y = .003 + hw / 2; jarD.scale.y = JH - hw; jarD.position.y = .003 + hw + (JH - hw) / 2;
      tags.forEach(l => { l.visible = i === 3 && t > .60; });

      rag.visible = i === 5 && p5 > .36 && p5 < 1 || i === 9 || i === 10 && t < .9 && t > 0 || kitOut; rag.scale.setScalar(i === 5 ? .50 : .62);
      if (i === 5) { const a = wiped * PI * 6; rag.position.set(bowlAt.x + Math.cos(a) * .020, bowlAt.y - .020 + .05 * (1 - span(p5, .36, .42) * (1 - span(p5, .93, 1))), bowlAt.z + Math.sin(a) * .020); rag.rotation.set(-PI / 2 + .3, 0, a * .2); }
      else if (i === 9) { rag.position.set(VENT.x + .034, VENT.y - .010, VENT.z - .030); rag.rotation.set(.6, -.4, .2); }
      else if (i === 10) { const a = -PI / 2 + Math.sin(t * 14) * .9; rag.position.set(F.x + Math.cos(a) * .056, F.y - INS - .004 + .03 * Math.sin(t * 9), F.z + Math.sin(a) * .056); rag.rotation.set(0, PI / 2 - a + PI, 0); }

      /* bleeding with the engine's own hand pump */
      const pumping = i === 9 && p9 > .14 && p9 < .90, stroke = pumping ? .5 - .5 * Math.cos((p9 - .14) / .76 * PI * 20) : 0;
      OJ.fpump.x = OJ.fpump.tx = 0; OJ.fpump.g.position.fromArray(OJ.fpump.bp).addScaledVector(PRESS, -.008 * stroke);
      push.visible = i === 9 && (!!wait || pumping); push.position.copy(PUMP).addScaledVector(PRESS, .028 + .010 * (wait ? .5 + .5 * Math.sin(wait * 4) : 1 - stroke));
      const f9 = i === 9 ? span(p9, .20, .32) * (1 - span(p9, .92, 1)) : 0; well.visible = f9 > .02; well.scale.set(.0125 * f9, .0062 * f9, .0125 * f9);
      const air = 1 - span(p9, .44, .62); bubbles.forEach(m => { const k = m.userData.k, u = (p9 * 14 + k * .37) % 1, a = k * 2.4, r = .003 + .008 * u; m.visible = f9 > .3 && k / 9 < air; m.position.set(VENT.x + Math.cos(a) * r, VENT.y + .0056 - r * .12, VENT.z + Math.sin(a) * r); m.scale.setScalar(.0012 + .0014 * Math.sin(u * PI)); });
      okRing.visible = i === 10 && t > .4;

      arrow.visible = !!wait && (i === 1 || i === 2 || i === 4 || i === 7 || i === 8);
      if (arrow.visible) {
        const s = (wait % 2.4) / 2.4, ccw = i === 4 || i === 2 || i === 8, sw = span(s, .1, .8) * 1.2 - .4, k = .42, b = i === 2;
        arrow.position.copy(i === 1 || i === 8 ? COCK.clone().add(V(0, .044, 0)) : b ? V(F.x, F.y - INS - BOWL - .046, F.z) : F.clone().add(V(0, .056, 0)));
        const flip = b ? !ccw : ccw; arrow.scale.set(flip ? -k : k, k, k); arrow.rotation.set(-PI / 2, 0, 0); arrow.rotateZ(flip ? sw : -sw);
      }
      if (kitOut) {      // everything you need, laid out beside the filter
        pan.g.position.set(.24, .0, -.52); jar.position.set(.10, .0, -.62); newIns.position.set(-.20, .090, -.56); ring.position.set(-.30, .02, -.50); ring.rotation.set(0, -.3, 0); rag.position.set(-.06, .03, -.66); rag.rotation.set(-1.2, 0, .3); rag.scale.setScalar(1);
      } else jar.position.copy(JAR);
      return i === 10 && t > .05 && t < .95 ? 34 : 0;
    }
  };
}
