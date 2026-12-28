/* Coolant change: the props, and where everything is at any moment.
   Same rules as oilchange.js: pose(step, t) depends on nothing but the step and t.
   The block drain is on the filter side (-Z); the heat exchanger, its tap and the filler are on the other (+Z). */
import {span, mix} from "./stage.js";
import {createProps, loosen} from "./props.js";

export function coolantChange(T, kit) {
  const P = createProps(T, kit), {props, grp, MARK, STEEL, BLACK} = P, {add, cyl, lathe, rbox, groups} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, AZ = [PI / 2, 0, 0];
  const BRASS = {c: "#c49b3f", r: .35, m: .8, f: "bronze"};
  const tone = c => ({c, r: .10, m: 0, f: "plain"}), SPENT = "#a08a2c", FRESH = "#f0cc1c", CONC = "#dc9c06", WATERC = "#8cc4e0";

  /* where things are on the engine */
  const CAP = V(-.108, .566, .188);        // filler, at the floor of the dish it sits in
  const BLOCK = V(-.029, .268, -.153);     // coolant drain on the side of the block
  const TAP = V(0, .377, .200);            // drain tap under the heat exchanger
  const REST = V(.040, .5935, .190);       // where the cap is put down, on top of the tank
  let cap = null;

  /* the drain on the block: a brass boss with a spout and a wing you turn */
  const nip = grp(); nip.position.copy(BLOCK);
  add(nip, new T.CylinderGeometry(.0125, .0125, .012, 6), BRASS, [0, 0, .002], AZ); add(nip, cyl(.0080, .030), BRASS, [0, 0, -.015], AZ);
  add(nip, cyl(.0052, .022), BRASS, [0, 0, -.040], AZ); add(nip, cyl(.0066, .003), BRASS, [0, 0, -.049], AZ);
  const wingB = grp(nip); wingB.position.set(0, .008, -.018); add(wingB, cyl(.0040, .012), BRASS, [0, .003, 0]); add(wingB, rbox(.0085, .0045, .032, .002), MARK, [0, .010, 0]);
  /* the wing on the heat exchanger tap */
  const wingT = grp(); wingT.position.set(TAP.x, TAP.y + .001, TAP.z + .006); add(wingT, cyl(.0040, .012), BRASS, [0, 0, .005], AZ); add(wingT, rbox(.030, .0080, .0042, .002), MARK, [0, 0, .013]);

  const bA = P.bucket(SPENT), bB = P.bucket(SPENT), BA = V(-.125, -.115, -.43), BB = V(.035, -.115, .45);
  bA.g.position.copy(BA); bB.g.position.copy(BB);
  const hoseA = P.hose([[BLOCK.x, BLOCK.y, BLOCK.z - .036], [BLOCK.x, BLOCK.y, BLOCK.z - .075], [-.036, .262, -.275], [-.066, .215, -.345], [-.105, .11, -.42], [BA.x, .0, BA.z], [BA.x, -.06, BA.z]], .0072);
  const hoseB = P.hose([[TAP.x, .368, TAP.z], [TAP.x, .350, .212], [TAP.x + .002, .336, .262], [.012, .26, .330], [.030, .12, .430], [BB.x, .0, BB.z], [BB.x, -.06, BB.z]], .0068);

  /* what is in the tank, seen through its wall, and the MIN mark */
  const LOW = .408, HIGH = .553, MIN = .505;
  const pool = add(props, rbox(.425, 1, .104, .0004), tone(SPENT)); pool.position.set(-.055, 0, .193);
  const level = (u, c) => { pool.visible = u > .01; pool.scale.y = Math.max(.001, u * (HIGH - LOW)); pool.position.y = LOW + pool.scale.y / 2; if (c) pool.material.color.copy(c.isColor ? c : kit.lin(c)); };
  const mark = grp(); { const l = P.plate("MIN", .034, .015); l.rotation.y = 0; l.position.set(.128, MIN + .0125, .268); mark.add(l); add(mark, rbox(.075, .0026, .002, .0008), MARK, [.108, MIN, .2675]); }
  /* looking into the open filler */
  const well = add(props, new T.CylinderGeometry(.0245, .0245, .0012, 40), BLACK, [CAP.x, CAP.y + .0126, CAP.z]);
  const surface = add(props, new T.CylinderGeometry(.0235, .0235, .0012, 40), tone(FRESH), [CAP.x, CAP.y + .0134, CAP.z]);

  const water = P.hose([[CAP.x, CAP.y + .010, CAP.z], [CAP.x, .640, CAP.z], [CAP.x - .012, .720, CAP.z + .02], [CAP.x - .090, .765, CAP.z + .06], [CAP.x - .230, .755, CAP.z + .12], [CAP.x - .420, .70, CAP.z + .16]], .0105, {c: "#3b7f5c", r: .45, m: 0, f: "plain"});
  const can = P.can("#c79a10"), dist = P.can("#3d86b8"), stream = P.stream(tone(FRESH));
  const name = (g, w, px) => { for (const s of [1, -1]) { const l = P.plate(w, .110, .032, {px, bg: s ? "#ffffff" : ""}); l.position.set(0, -.022, s * .0442); l.rotation.y = s > 0 ? 0 : PI; g.add(l); } };
  name(can, "COOLANT", 38); name(dist, "DISTILLED WATER", 26);

  /* mixing jug with a scale on it */
  const jug = grp(), JUG = V(-.10, .02, .52); jug.position.copy(JUG);
  P.glass(add(jug, lathe([[0, 0], [.078, 0], [.081, .003], [.083, .215], [.086, .217], [.086, .221], [.080, .221], [.078, .006], [0, .005]], 56), {c: "#dcebf2", r: .1, m: 0, f: "plain"}, null, null, {ds: true}), .34);
  const mixed = add(jug, new T.CylinderGeometry(.0765, .0755, 1, 48), tone(CONC));
  for (let k = 1; k <= 8; k++) add(jug, rbox(k % 4 ? .012 : .022, .0014, .001, .0003), {c: "#27404d", r: .6, m: 0, f: "plain"}, [0, .006 + k * .022, .0822]);

  const bubbles = Array.from({length: 16}, (_, k) => { const m = add(props, new T.SphereGeometry(1, 12, 8), {c: "#fffdf0", r: .15, m: 0, f: "plain"}); m.material.emissive.copy(kit.lin("#fff6cf")); m.material.emissiveIntensity = .3; m.userData.k = k; return m; });
  const heat = P.heat(), turnArrow = P.turnArrow(); turnArrow.scale.setScalar(.72);
  P.watch(nip, 2); P.watch(wingT, 3, 5); P.watch(jug.children[0], 6);

  const SIDE = [.30, .34, 1], A = {look: [-.05, .12, -.28], dir: [.34, .30, -1], w: .74, h: .66}, B = {look: [.0, .24, .28], dir: [.32, .20, 1], w: 1.0, h: .86};
  const TOP = {look: [-.06, .57, .19], dir: [-.10, 1, .95], w: .46, h: .36}, POUR = {look: [-.06, .60, .19], dir: [-.10, .30, 1], w: .72, h: .56};
  const TA = {look: [0, .37, .21], dir: [.20, .02, 1], w: .30, h: .26}, BLK = {look: [BLOCK.x, BLOCK.y, -.17], dir: [.42, .34, -1], w: .30, h: .26};
  const MIX = {look: [-.06, .19, .52], dir: [.12, .22, 1], w: .62, h: .54}, WIDE = {look: [.05, .34, .05], dir: [.22, .30, 1], w: 1.40, h: 1.05}, FLUSH = {look: [-.03, .32, .28], dir: [.24, .24, 1], w: 1.15, h: 1.08};
  const TH = {look: [-.02, .47, .24], dir: [.28, .22, 1], w: .74, h: .54}, KITSHOT = {look: [.05, .28, .14], dir: [.18, .28, 1], w: 1.6, h: 1.14};
  const SHOTS = [WIDE, TOP, A, B, FLUSH, null, MIX, POUR, TH, POUR, TH], N = SHOTS.length;
  const col = (a, b, u) => kit.lin(a).clone().lerp(kit.lin(b), u);

  /* cap: turned by a, and how far it has gone from the filler (0) to its resting place (1) */
  function moveCap(a, away) {
    if (!cap) return;
    cap.position.copy(CAP).lerp(REST, away); cap.position.y += .075 * Math.sin(away * PI); cap.rotation.set(0, a, 0);
  }
  /* pour from a can into something at p: u runs 0 to 1 over the whole pour */
  function pour(c, p, u, drop, tint) {
    const near = span(u, 0, .16) * (1 - span(u, .88, 1)), tip = span(u, .10, .26) * (1 - span(u, .78, .90)), ang = 1.85 * tip;
    c.visible = u > 0 && u < 1; P.tipCan(c, V(p.x + .012 + .14 * (1 - near), p.y + drop + .06 * (1 - near), p.z), ang);
    const on = u > .22 && u < .82; if (on) { const len = drop * span(u, .22, .27); stream.visible = true; stream.scale.y = Math.max(.001, len); stream.position.set(p.x + .004, p.y + drop - len / 2, p.z); stream.material.color.copy(kit.lin(tint)); }
  }

  return {
    props,
    enter() { cap = loosen(T, groups.heatex, "cap", "#2c8a76", CAP, v => Math.hypot(v.x - CAP.x, v.z - CAP.z) < .012 && v.y > .582); },
    leave() { moveCap(0, 0); },
    focus: i => i === 0 || i < 0 || i >= N ? "all" : i === 2 ? [] : i === 6 ? [] : i === 10 ? ["heatex", "thermostat"] : ["heatex", "thermostat"],
    ghost: (i, t) => i === 3 || i === 4 || i >= 7 && i <= 9 || i === 10 && t > .74 ? {heatex: .72, relaybox: i === 4 || i === 3 ? 0 : .8, thermostat: .6} : {},
    shot: (i, t) => i < 0 || i >= N ? KITSHOT : i === 5 ? (t < .5 ? TA : BLK) : SHOTS[i],
    hot: i => i === 0 ? V(0, .42, .20) : i === 1 || i === 9 ? CAP.clone().add(V(0, .015, .02)) : i === 2 ? BLOCK.clone().add(V(0, .012, -.025)) : i === 3 || i === 5 ? TAP.clone().add(V(0, 0, .02)) : i === 6 ? JUG.clone().add(V(0, .13, .07)) : i === 8 ? V(.0, .50, .26) : i === 10 ? V(.068, .44, .27) : CAP.clone().add(V(0, .02, .01)),
    read(i, t) {
      if (i === 0) return {label: "Engine", text: t < .4 ? "Hot" : t < .9 ? "Cooling" : "Cold", u: 1 - span(t, .05, .95)};
      if (i === 1) return {label: "Pressure", text: t < .5 ? "Letting it out" : "None"};
      if (i === 2) return {label: "Engine block", text: t < 1 ? "Draining" : "Empty", u: 1 - span(t, .25, .97)};
      if (i === 3) return {label: "Heat exchanger", text: t < 1 ? "Draining" : "Empty", u: 1 - span(t, .22, .95)};
      if (i === 4) return {label: "Water running out", text: t < .35 ? "Cloudy" : t < .65 ? "Clearing" : t < .97 ? "Clean" : "Finished"};
      if (i === 5) return {label: t < .5 ? "Heat exchanger tap" : "Block drain", text: t < .5 ? (t < .32 ? "Closing" : "Closed") : t < .88 ? "Closing" : "Closed"};
      if (i === 6) return t < .5 ? {label: "Concentrate", text: Math.round(50 * span(t, .11, .41)) + " %"} : {label: "Distilled water", text: Math.round(50 * span(t, .61, .91)) + " %"};
      if (i === 7) return {label: "Coolant in", text: (9.5 * span(t, .22, .80)).toFixed(1) + " litres", u: span(t, .22, .80)};
      if (i === 8) return {label: "Engine", text: t < .45 ? "Idling" : t < .92 ? "1,600 to 1,700 rpm" : "Stopped"};
      if (i === 9) return t < .26 ? {label: "Engine", text: "Cooling"} : {label: "Level", text: t < .66 ? "A little low" : "Above MIN"};
      if (i === 10) return t < .5 ? {label: "Engine", text: "Warming up"} : t < .72 ? {label: "Thermostat", text: "Open"} : {label: "Level, engine cold", text: t < .95 ? "Checking" : "Above MIN"};
      return null;
    },
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0, kitOut = i < 0, done = i >= N;
      P.pulse(i, wait); stream.visible = false; const clock = wait || t * 6;
      heat(i === 0 ? 1 - span(t, .05, .9) : i === 9 ? .8 * (1 - span(t, .02, .22)) : i === 10 ? .8 * span(t, .15, .5) * (1 - span(t, .68, .84)) : 0, clock);

      /* filler cap */
      const p1 = at(1), p7 = at(7), p9 = at(9), p10 = at(10);
      const off = span(p1, .55, .95) * (1 - span(p7, .86, .98)) + span(p9, .24, .36) * (1 - span(p9, .88, .98)) + span(p10, .78, .84) * (1 - span(p10, .94, .99));
      const loose = span(p1, .05, .40) * (1 - span(p7, .92, 1)) + span(p9, .20, .28) * (1 - span(p9, .92, 1)) + span(p10, .74, .80) * (1 - span(p10, .95, 1));
      moveCap(1.5 * loose, off);
      const open = off > .02 && !kitOut; well.visible = open;

      /* drains */
      const p2 = at(2), p3 = at(3), p4 = at(4), p5 = at(5);
      const openA = span(p2, .16, .26) * (1 - span(p5, .58, .86)), openB = span(p3, .14, .24) * (1 - span(p5, .04, .32));
      nip.visible = !kitOut; wingB.rotation.y = openA * PI / 2; wingT.visible = i >= 1 && i <= 7 && i !== 6; wingT.rotation.z = openB * PI / 2;
      hoseA.visible = i === 2 && t > .04 || i > 2 && i < 5; hoseB.visible = i === 3 && t > .04 || i === 4;
      bA.g.visible = i >= 2 && i < 5 || kitOut; bB.g.visible = i === 3 || i === 4 || kitOut;
      bA.fill(.82 * span(p2, .26, .97)); bB.fill(i === 4 ? mix(.58, .90, span(p4, .12, .95)) : .58 * span(p3, .24, .95));
      bA.spent.material.color.copy(kit.lin(SPENT)); bB.spent.material.color.copy(i === 4 ? col(SPENT, "#a9b78a", span(p4, .1, .8)) : kit.lin(SPENT));

      /* what is in the tank */
      const rinse = i === 4 ? span(p4, .12, .24) * (1 - span(p4, .80, .97)) : 0;
      if (i <= 3) level(mix(.86, .48, span(p2, .28, .97)) * (1 - span(p3, .24, .95)), SPENT);
      else if (i === 4) level(.42 * rinse, col("#a8a565", WATERC, span(p4, .20, .62)));
      else level(i < 7 ? 0 : i === 7 ? .92 * span(p7, .22, .80) : i === 8 ? mix(.92, .72, span(t, .1, .9)) : i === 9 ? mix(.60, .92, span(p9, .52, .74)) : .92, FRESH);
      mark.visible = i === 7 || i === 9 || i === 10 && t > .74; pool.visible = pool.visible && (i === 3 || i === 4 || i >= 7 && i <= 9 || i === 10 && t > .74);
      surface.visible = open && (i <= 2 && p2 < .5 || i === 7 && p7 > .72 || i === 9 && p9 > .66 || i === 10); surface.material.color.copy(kit.lin(i < 5 ? SPENT : FRESH));
      water.visible = i === 4 && t > .03 && t < .82;

      /* mixing: concentrate first, then water */
      jug.visible = i === 6 || kitOut; can.visible = dist.visible = false;
      const m1 = span(at(6), .11, .41), m2 = span(at(6), .61, .91), h = .088 * (m1 + m2);
      mixed.visible = i === 6 && h > .001; mixed.scale.y = Math.max(.001, h); mixed.position.y = .006 + h / 2; mixed.material.color.copy(col(CONC, FRESH, m2));
      if (i === 6 && t > 0) { const p = V(JUG.x, JUG.y + .02 + h, JUG.z); if (t < .5) pour(can, V(p.x, p.y, p.z), t / .5, .26 - h, CONC); else pour(dist, V(p.x, p.y, p.z), (t - .5) / .5, .26 - h, WATERC); }
      if (i === 7) pour(can, V(CAP.x, CAP.y + .014, CAP.z), p7 / .88, .085, FRESH);
      if (i === 9 && p9 > .40) pour(can, V(CAP.x, CAP.y + .014, CAP.z), (p9 - .40) / .46, .085, FRESH);

      /* air coming up through the coolant */
      const air = i === 8 ? 1 - span(t, .55, .95) : 0;
      bubbles.forEach(m => { const k = m.userData.k, u = (t * 9 + k * .37) % 1, top = LOW + pool.scale.y; m.visible = air > k / 16 && t > .02; if (!m.visible) return;
        m.position.set(-.24 + .37 * ((k * .618) % 1) + .004 * Math.sin(u * 9 + k), mix(LOW + .01, top - .002, u), .2455 + .003 * ((k * .377) % 1)); m.scale.setScalar(.0028 + .0024 * (k % 4) / 3); });

      turnArrow.visible = !!wait && i === 1;
      if (turnArrow.visible) { const s = (wait % 2.4) / 2.4; turnArrow.position.set(CAP.x, CAP.y + .030, CAP.z); turnArrow.rotation.set(-PI / 2, 0, 0); turnArrow.scale.set(-.62, .62, .62); turnArrow.rotateZ(span(s, .1, .8) * 1.2 - .4); }

      if (kitOut) {      // everything you need, laid out beside the engine
        bA.g.position.set(.30, -.08, .56); bB.g.position.set(.10, -.08, .56); can.visible = dist.visible = true;
        can.position.set(-.40, .02, .50); can.rotation.set(0, 0, 0); dist.position.set(-.24, .02, .50); dist.rotation.set(0, 0, 0); jug.position.set(-.06, -.08, .56);
      } else { bA.g.position.copy(BA); bB.g.position.copy(BB); jug.position.copy(JUG); }
      return i === 8 && t > .04 && t < .93 || i === 10 && t > .03 && t < .68 ? 34 : 0;
    }
  };
}
