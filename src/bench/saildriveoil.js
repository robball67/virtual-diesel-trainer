/* Saildrive oil change: the props, and where everything is at any moment.
   Same rules as oilchange.js: pose(step, t) depends on nothing but the step and t.
   The dipstick is on top of the drive on the -Z side; the drain plug faces down, under the aft end of the foot. */
import {span, mix} from "./stage.js";
import {createProps} from "./props.js";

export function saildriveOil(T, kit) {
  const P = createProps(T, kit), {props, grp, GOLD, DIRTY, TOOL, STEEL, BLACK, MARK} = P, {add, cyl, lathe, rbox, groups} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
  const RED = {c: "#c2382a", r: .42, m: 0, f: "plain"}, COPPER = {c: "#5f4128", r: .85, m: .1, f: "plain"}, BRIGHT = {c: "#e39a5c", r: .25, m: .7, f: "bronze"};
  const DARK = {c: "#2b3035", r: .4, m: .4, f: "plain"}, PASTE = {c: "#5a5f63", r: .95, m: .1, f: "plain"};

  /* where things are on the drive */
  const HOLE = V(.548, .372, -.082);       // top of the dipstick tube
  const SEAT = V(.575, -.366, 0);          // where the plug's gasket sits, facing down
  const PAN = V(.575, -.700, 0);           // the container
  const HAND = V(.590, -.500, .230);       // where you hold the plug to work on it
  const ASIDE = V(.655, .500, -.170);      // where the dipstick goes when it is out

  /* ---- dipstick: the drive's own red handle, with the thread and stick you only see when it is out ---- */
  const dip = grp(), grip = grp(dip);
  add(dip, cyl(.0125, .016), RED, [0, -.008, 0]);
  for (let k = 0; k < 4; k++) add(dip, new T.TorusGeometry(.0126, .0011, 8, 32), RED, [0, -.003 - k * .0036, 0], [PI / 2, 0, 0]);
  add(dip, cyl(.0042, .042), STEEL, [0, -.034, 0]);
  const TIP = -.078;                       // middle of the two marks
  add(dip, rbox(.0120, .056, .0032, .001), STEEL, [0, TIP, 0]);
  const wet = add(dip, rbox(.0128, 1, .0040, .001), GOLD), marks = grp(dip);
  for (const [w, y] of [["MIN", -.014], ["MAX", .014]]) {
    add(dip, rbox(.0140, .0022, .0046, .0006), BLACK, [0, TIP + y, 0]);
    const l = P.plate(w, .030, .012, {px: 46}); l.position.set(-.028, TIP + y, -.002); marks.add(l);
  }
  const open = add(props, cyl(.0128, .0014), BLACK, [HOLE.x, HOLE.y + .0004, HOLE.z]);

  /* ---- drain plug: a round head with a slot, as Volvo draws it, with its thread and magnet; its origin is the gasket face ---- */
  const plug = grp(), head = grp(plug), core = grp(plug);
  add(core, cyl(.0082, .014), STEEL, [0, .007, 0]);
  for (let k = 0; k < 5; k++) add(core, new T.TorusGeometry(.0083, .0009, 8, 32), STEEL, [0, .0022 + k * .0026, 0], [PI / 2, 0, 0]);
  add(head, cyl(.0135, .0036), STEEL, [0, -.0042, 0]);
  { const a = Math.asin(.0015 / .0135), half = new T.Shape(); half.absarc(0, 0, .0135, a, PI - a, false); half.closePath();
    for (const r of [0, PI]) { const m = add(head, new T.ExtrudeGeometry(half, {depth: .0042, bevelEnabled: false, curveSegments: 32}), STEEL, [0, -.0060, 0], [PI / 2, 0, r]); m.userData.prop = true; } }
  const magnet = add(core, cyl(.0052, .008), DARK, [0, .018, 0]);
  const paste = grp(plug), fuzz = [];
  for (let k = 0; k < 46; k++) {
    const a = k * 2.399, y = .0150 + .0078 * ((k * .618) % 1), top = k % 5 === 0;
    const m = add(paste, new T.IcosahedronGeometry(.0013 + .0011 * ((k * .377) % 1), 0), PASTE, top ? [Math.cos(a) * .003, .0225, Math.sin(a) * .003] : [Math.cos(a) * .0056, y, Math.sin(a) * .0056], [a, a * 2, 0]);
    m.userData.at = ((a / (PI * 2)) % 1 + 1) % 1; fuzz.push(m);
  }
  const ring = tone => add(plug, lathe([[.0092, -.0024], [.0135, -.0024], [.0135, 0], [.0092, 0], [.0092, -.0024]], 48), tone);
  const oldRing = ring(COPPER), newRing = ring(BRIGHT);
  const bore = add(props, cyl(.0088, .0008), BLACK, [SEAT.x, SEAT.y - .0002, SEAT.z]);
  
  const pan = P.bucket(DIRTY.c), stream = P.stream(DIRTY), pour = P.stream(GOLD), drops = [0, 1].map(() => add(props, new T.SphereGeometry(.0050, 14, 10), DIRTY));

  /* a wide flat screwdriver and a torque wrench with a wide flat bit, both turning about the plug's own axis; the blades line up with the slot */
  const key = grp(), blade = g => add(g, rbox(.0230, .0140, .0024, .0004), STEEL, [0, -.0040, 0]);
  blade(key); add(key, cyl(.0048, .070), STEEL, [0, -.045, 0]); add(key, cyl(.0125, .075, .0105), TOOL, [0, -.115, 0]); add(key, cyl(.0128, .006), MARK, [0, -.082, 0]);
  const wrench = grp(), bit = grp(wrench); blade(bit); bit.position.y = -.0100; bit.rotation.y = .30 - PI / 3;
  add(wrench, cyl(.0135, .030), STEEL, [0, -.029, 0]); add(wrench, cyl(.0175, .020), STEEL, [0, -.054, 0]);
  add(wrench, cyl(.0062, .150), STEEL, [.085, -.054, 0], [0, 0, PI / 2]); add(wrench, cyl(.0105, .085), BLACK, [.200, -.054, 0], [0, 0, PI / 2]);
  add(wrench, cyl(.0112, .010), MARK, [.152, -.054, 0], [0, 0, PI / 2]);

  /* ---- the oil inside, seen through the drive: foot and leg, and the gear housing on top of them ---- */
  const LOW = -.345, NECK = .165, HIGH = .300;
  const legOil = P.glass(add(props, new T.CylinderGeometry(1, 1, 1, 48), DIRTY), .78), topOil = P.glass(add(props, rbox(.136, 1, .134, .0004), DIRTY), .78);
  legOil.scale.set(.062, 1, .038); legOil.position.set(.534, 0, 0); topOil.position.set(.500, 0, 0);
  function level(u, tone) {                // u = share of the full height, 0 to 1
    const y = LOW + u * (HIGH - LOW), a = Math.min(y, NECK) - LOW, b = y - NECK;
    legOil.visible = a > .003; legOil.scale.y = Math.max(.001, a); legOil.position.y = LOW + a / 2;
    topOil.visible = b > .003; topOil.scale.y = Math.max(.001, b); topOil.position.y = NECK + b / 2;
    for (const m of [legOil, topOil]) m.material.color.copy(kit.lin(tone));
  }

  const funnel = grp(); funnel.position.copy(HOLE);
  P.glass(add(funnel, lathe([[.0085, -.030], [.0095, .010], [.044, .062], [.046, .062], [.0115, .008], [.0100, -.030]], 48), TOOL, null, null, {ds: true}), .72);
  const can = P.can("#1f4f7a");
  { const l = P.plate("15W-40", .110, .038, {px: 40}); for (const s of [1, -1]) { const q = s > 0 ? l : P.plate("15W-40", .110, .038, {px: 40}); q.position.set(0, -.022, s * .0442); q.rotation.y = s > 0 ? 0 : PI; can.add(q); } }
  const rag = P.rag(), turnArrow = P.turnArrow(), okRing = P.okRing(.024, [SEAT.x, SEAT.y - .004, SEAT.z], [PI / 2, 0, 0]);
  const upArrow = P.arrow(.07);
  P.watch(grip, 1, 9, 10); P.watch(dip, 8); P.watch(head, 2, 6); P.watch(magnet, 4); P.watch(oldRing, 5);

  const DRIVE = {look: [.55, .02, 0], dir: [.42, .16, -1], w: 1.02, h: 1.02}, TOP = {look: [.555, .430, -.08], dir: [.42, .42, -1], w: .46, h: .36};
  const UNDER = {look: [.590, -.400, 0], dir: [.42, -.40, 1], w: .42, h: .32}, RUNS = {look: [.56, -.24, 0], dir: [.40, .12, 1], w: 1.24, h: 1.34}, DROP = {look: [.590, -.520, 0], dir: [.45, -.05, 1], w: .66, h: .52};
  const PLUG = {look: [HAND.x, HAND.y + .004, HAND.z], dir: [.18, .34, 1], w: .100, h: .082}, POUR = {look: [.55, .12, 0], dir: [.36, .16, -1], w: 1.16, h: 1.18};
  const READ = {look: [.545, .450, -.10], dir: [.12, .14, -1], w: .40, h: .32}, LEVEL = {look: [.538, .436, -.09], dir: [.06, .10, -1], w: .20, h: .165}, KITSHOT = {look: [.52, -.12, .10], dir: [.48, .20, 1], w: 1.42, h: 1.16};
  const SHOTS = [DRIVE, TOP, null, RUNS, PLUG, PLUG, UNDER, POUR, READ, READ, null], N = SHOTS.length;
  const DRV = ["driveupper", "leg", "lower"];

  /* a copy of the model's own dipstick handle, so that it can be moved; the originals of handle and plug are hidden meanwhile */
  function borrow() {
    for (const [from, to, at] of [[groups.sdip, grip, HOLE]]) {
      while (to.children.length) { const m = to.children[0]; to.remove(m); m.geometry.dispose(); }
      for (const o of from.children) {
        if (!o.isMesh || o.userData.c === "#b87333") continue;
        o.updateMatrix();
        const m = add(to, o.geometry.clone().applyMatrix4(o.matrix).translate(-at.x, -at.y, -at.z), o.userData.c === "#c2382a" ? RED : o.userData.c === "#1b1f23" ? BLACK : STEEL);
        m.userData.prop = true;
      }
      from.visible = false;
    }
    groups.sdrain.visible = false;
    P.watch(grip, 1, 9, 10); P.watch(grip, 8); P.watch(head, 2, 6);
  }

  return {
    props,
    enter: borrow,
    leave() { groups.sdip.visible = groups.sdrain.visible = true; },
    focus: i => i < 0 || i >= N ? "all" : i === 0 || i === 3 || i === 7 ? [...DRV, "shafts"] : i === 1 || i === 8 || i === 9 ? ["driveupper"] : i === 2 || i === 6 ? ["leg", "lower"] : i === 10 ? DRV : [],
    ghost: (i, t) => i === 0 && t > .12 || i === 3 || i === 7 ? {driveupper: .78, leg: .78, lower: .6, selector: .7, anode: .5} : {},
    shot: (i, t) => i < 0 || i >= N ? KITSHOT : i === 2 ? (t < .70 ? UNDER : DROP) : i === 9 ? (t < .40 ? READ : LEVEL) : i === 10 ? (t < .5 ? TOP : UNDER) : SHOTS[i],
    hot: i => i === 0 ? V(.50, .24, -.09) : i === 1 || i === 10 ? HOLE.clone().add(V(0, .030, -.02)) : i === 2 || i === 6 ? SEAT.clone().add(V(0, -.008, .012)) : i === 3 ? SEAT.clone() : i === 4 ? HAND.clone().add(V(0, .018, .004)) : i === 5 ? HAND.clone().add(V(-.010, -.001, .008)) : i === 9 ? HOLE.clone().add(V(0, .045, -.02)) : HOLE.clone().add(V(0, .004, -.012)),
    read(i, t) {
      if (i === 2) return t < .42 ? {label: "Drain plug", text: "Loosening"} : {label: "Drain plug", text: t < .74 ? "Unscrewing" : "Out"};
      if (i === 3) return {label: "Oil in the drive", text: t < 1 ? "Running out" : "Empty", u: 1 - span(t, .02, .94)};
      if (i === 4) return {label: "Magnet", text: t < .92 ? "Wiping" : "Clean"};
      if (i === 5) return {label: "Gasket", text: t < .5 ? "Old one off" : t < .94 ? "New one on" : "Fitted"};
      if (i === 6) return t < .46 ? {label: "Drain plug", text: "By hand"} : {label: "Torque", text: Math.round(10 * span(t, .58, .90)) + " Nm", u: span(t, .58, .90)};
      if (i === 7) return {label: "Oil in", text: (3.2 * span(t, .22, .92)).toFixed(1) + " litres", u: .94 * span(t, .22, .92)};
      if (i === 8) return {label: "Dipstick", text: t < .55 ? "Wiping it dry" : t < .97 ? "Going in" : "Resting"};
      if (i === 9) return t < .55 ? null : {label: "Oil level", text: "Good"};
      if (i === 10) return t < .5 ? {label: "Dipstick", text: t < .40 ? "Screwing it in" : "Closed"} : {label: "Drain plug", text: t < .86 ? "Checking" : "Dry"};
      return null;
    },
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0, kitOut = i < 0;
      P.pulse(i, wait); const clock = wait || t * 6;

      /* dipstick: lift is how far it is above the hole, a how far it has been turned */
      const p1 = at(1), p8 = at(8), p9 = at(9), p10 = at(10), REST = .017;
      let lift, a = 0, side = 0;
      if (i <= 1) { const s = span(p1, .04, .46); a = PI * 4 * s; lift = REST * s + .135 * span(p1, .50, .82); side = span(p1, .80, 1); }
      else if (i < 8) { lift = .15; side = 1; }
      else if (i === 8) { side = 1 - span(p8, 0, .10); lift = mix(.160, REST, span(p8, .66, .96)); a = PI * 4; }
      else if (i === 9) { lift = REST + .143 * span(p9, .06, .52); a = PI * 4; }
      else { const back = span(p10, 0, .16), s = span(p10, .20, .42); lift = mix(mix(.160, REST, back), 0, s); a = PI * 4 * (1 - s); }
      dip.visible = i <= 1 || i >= 8; dip.position.set(HOLE.x, HOLE.y + lift, HOLE.z).lerp(ASIDE, side * (i === 1 || i === 8 ? 1 : 0)); dip.rotation.set(0, a, 0);
      marks.visible = i === 9 && t > .30 || i === 10 && t < .02;
      open.visible = i > 1 && i < 8 || i === 1 && p1 > .5 || i === 8 && p8 < .7 || i === 9 && p9 > .3;
      const film = i <= 1 ? 1 : i === 8 ? (p8 < .10 ? 1 : 1 - span(p8, .14, .52)) : i === 9 ? 1 : i > 9 ? 1 : 0, reach = i <= 1 ? .036 : i === 8 ? .022 : .035;
      const h = reach * film; wet.visible = h > .001; wet.scale.y = Math.max(.001, h); wet.position.set(0, TIP - .028 + h / 2, 0); wet.material.color.copy(kit.lin(i <= 1 ? "#6b431a" : GOLD.c));

      /* plug: undone, held out to be cleaned, screwed back */
      const p2 = at(2), p4 = at(4), p5 = at(5), p6 = at(6), TURNS = PI * 7, THREAD = .017;
      let down = 0, turn = 0, away = 0;
      if (i <= 2) { const q = span(p2, .20, .42), s = span(p2, .46, .74); turn = -(PI / 3 * q + TURNS * s); down = THREAD * s; away = span(p2, .76, .96); }
      else if (i < 6) { down = THREAD; away = 1; }
      else { const b = span(p6, 0, .12), s = span(p6, .13, .44), q = span(p6, .58, .92); away = 1 - b; down = THREAD * (1 - s); turn = -(TURNS + PI / 3) + TURNS * s + PI / 3 * q; }
      plug.visible = i !== 3; plug.position.set(SEAT.x, SEAT.y - down, SEAT.z).lerp(HAND, away); plug.rotation.set(.32 * away, turn, 0);
      bore.visible = i === 2 && p2 > .70 || i > 2 && i < 6 || i === 6 && p6 < .44;
      const wiped = span(p4, .16, .88);
      paste.visible = i <= 4 && wiped < 1; for (const m of fuzz) m.visible = m.userData.at >= wiped;
      const offR = span(p5, .06, .42), onR = span(p5, .50, .94);
      oldRing.visible = i < 5 || i === 5 && offR < 1; oldRing.position.set(.075 * span(offR, .45, 1), .034 * span(offR, 0, .5), 0);
      newRing.visible = i > 5 || i === 5 && onR > 0; newRing.position.set(-.075 * (1 - span(onR, 0, .5)), .034 * (1 - span(onR, .5, 1)), 0);
      if (i === 5 && !offR) oldRing.position.set(0, 0, 0);

      /* tools on the plug */
      const grab = span(p2, .06, .18) * (1 - span(p2, .42, .47));
      key.visible = i === 2 && p2 > .03 && p2 < .47 || kitOut; key.position.set(SEAT.x, SEAT.y - .0100 - .07 * (1 - grab), SEAT.z); key.rotation.set(0, -PI / 3 * span(p2, .20, .42), 0);
      const grabW = span(p6, .46, .56) * (1 - span(p6, .94, 1)), click = p6 > .90 && p6 < .94 ? .05 * Math.sin((p6 - .90) / .04 * PI) : 0;
      wrench.visible = i === 6 && p6 > .45 && p6 < 1 || kitOut; wrench.position.set(SEAT.x, SEAT.y - .07 * (1 - grabW), SEAT.z); wrench.rotation.set(0, -.30 + PI / 3 * span(p6, .58, .90) + click, 0);

      /* old oil: down through the drive and into the container */
      const p3 = at(3), run = i === 3 ? span(p3, .02, .94) : i > 3 ? 1 : .06 * span(p2, .82, 1);
      const p7 = at(7), inn = .94 * span(p7, .26, .95);
      if (i === 0) level(t > .12 ? 1 : 0, DIRTY.c); else if (i === 3) level(1 - run, DIRTY.c); else if (i === 7) level(inn, GOLD.c); else level(0, DIRTY.c);
      if (i === 0) for (const m of [legOil, topOil]) m.material.opacity = .78 * span(t, .12, .55); else for (const m of [legOil, topOil]) m.material.opacity = .78;
      pan.g.visible = i === 2 || i === 3 || kitOut; pan.fill(.80 * run);
      pan.g.position.set(PAN.x, PAN.y - .25 * (i === 2 ? 1 - span(p2, 0, .12) : 0), PAN.z);
      const surf = PAN.y + .007 + .118 * .80 * run, from = SEAT.y - .001;
      stream.visible = i === 2 && p2 > .74 || i === 3 && p3 < .90;
      if (stream.visible) { const u = i === 2 ? span(p2, .74, .86) : 1, len = Math.max(.001, (from - surf) * u), k = i === 3 ? 1 - .75 * span(p3, .55, .90) : 1; stream.scale.set(k, len, k); stream.position.set(SEAT.x, from - len / 2, SEAT.z); }
      drops.forEach((m, k) => { const u = (p3 * 12 + k * .5) % 1; m.visible = i === 3 && p3 > .90 && p3 < .985; m.position.set(SEAT.x, mix(from, surf, u * u), SEAT.z); });

      /* rag: round the magnet, down the dipstick, round the plug at the end */
      rag.visible = i === 4 && t > 0 && t < 1 || i === 8 && p8 > .04 && p8 < .62 || i === 10 && p10 > .54 && p10 < .84 || kitOut; rag.scale.setScalar(1);
      if (i === 4) { const w = wiped * PI * 2, n = span(p4, 0, .14) * (1 - span(p4, .90, 1)); rag.scale.setScalar(.36); rag.position.set(HAND.x + Math.cos(w) * (.012 + .05 * (1 - n)), HAND.y + .017, HAND.z + Math.sin(w) * (.012 + .05 * (1 - n))); rag.rotation.set(0, PI / 2 - w, 0); }
      else if (i === 8) { rag.scale.setScalar(.62); rag.position.set(HOLE.x, HOLE.y + .160 + mix(-.050, -.112, span(p8, .14, .54)), HOLE.z - .014 - .05 * (1 - span(p8, .04, .12) * (1 - span(p8, .55, .62)))); rag.rotation.set(0, 0, .2); }
      else if (i === 10) { const w = span(p10, .56, .82) * PI * 2; rag.scale.setScalar(.6); rag.position.set(SEAT.x + Math.cos(w) * .020, SEAT.y - .020, SEAT.z + Math.sin(w) * .020); rag.rotation.set(PI / 2, 0, w * .3); }
      okRing.visible = i === 10 && t > .86;

      /* filling */
      funnel.visible = i === 7 && p7 > .02 || kitOut; funnel.position.set(HOLE.x, HOLE.y + .12 * (1 - span(p7, .02, .14)), HOLE.z);
      can.visible = i === 7 && p7 > .06 && p7 < 1 || kitOut; pour.visible = false;
      if (i === 7) {
        const near = span(p7, .08, .18) * (1 - span(p7, .92, 1)), tip = span(p7, .16, .26) * (1 - span(p7, .84, .92)), DROPH = .115;
        P.tipCan(can, V(HOLE.x + .010 + .14 * (1 - near), HOLE.y + DROPH + .06 * (1 - near), HOLE.z), 1.85 * tip);
        if (p7 > .24 && p7 < .87) { const len = (DROPH - .012) * span(p7, .24, .28); pour.visible = true; pour.scale.y = Math.max(.001, len); pour.position.set(HOLE.x + .003, HOLE.y + DROPH - len / 2, HOLE.z); }
      }

      /* which way to turn, before you do it */
      const turning = i === 1 || i === 2 || i === 10; turnArrow.visible = !!wait && turning; upArrow.visible = !!wait && i === 9;
      if (turnArrow.visible) {
        const s = (wait % 2.4) / 2.4, ccw = i === 1, sw = span(s, .1, .8) * 1.2 - .4, k = i === 2 ? .46 : .56;
        turnArrow.position.copy(i === 2 ? SEAT : HOLE).add(V(0, i === 2 ? -.016 : i === 10 ? lift + .046 : .046, 0)); turnArrow.scale.set(ccw ? -k : k, k, k); turnArrow.rotation.set(-PI / 2, 0, 0); turnArrow.rotateZ(ccw ? sw : -sw);
      }
      if (upArrow.visible) upArrow.position.set(HOLE.x + .050, HOLE.y + .105 + .012 * Math.sin(clock * 3), HOLE.z);

      if (kitOut) {      // everything you need, laid out beside the drive
        pan.g.position.set(.24, -.40, .34); can.position.set(.02, -.29, .40); can.rotation.set(0, 0, 0); funnel.position.set(.14, -.36, .54); newRing.visible = false;
        key.position.set(.46, -.36, .50); key.rotation.set(0, .3, PI / 2); wrench.position.set(.42, -.32, .62); wrench.rotation.set(0, .1, 0); rag.position.set(.28, -.38, .60); rag.rotation.set(-1.2, 0, .3);
      }
      return 0;
    }
  };
}
