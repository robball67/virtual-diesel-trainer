/* Sea water strainer: the props, and where everything is at any moment.
   Same rules as oilchange.js: pose(step, t) depends on nothing but the step and t.
   Everything comes off straight up. y = 0 is the rim of the housing. */
import {span, mix} from "./stage.js";
import {createProps} from "./props.js";

export function strainerClean(T, kit) {
  const P = createProps(T, kit), {props, grp, STEEL, BLACK, MARK} = P, {add, cyl, lathe, rbox, groups, LEV} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
  const CLEAR = {c: "#a9cbd8", r: .10, m: 0, f: "plain"}, WATER = {c: "#6fb0d2", r: .08, m: 0, f: "plain"}, CAP = {c: "#2b3136", r: .55, m: .05, f: "plain"}, SEAL = {c: "#5fae5a", r: .6, m: 0, f: "plain"}, MESH = {c: "#dfe5e8", r: .45, m: .1, f: "plain"};
  const WEED = {c: "#4c6b2a", r: .9, m: 0, f: "plain"}, WEED2 = {c: "#6d5a2e", r: .95, m: 0, f: "plain"}, SHELL = {c: "#d8d2c2", r: .7, m: 0, f: "plain"};
  const C = V(.600, .238, .145), COCK = V(.50, .238, .145), DEEP = .083, R = .0340;

  /* ---- see-through housing with ribs, and the water in it ---- */
  const cup = grp(); cup.position.copy(C);
  P.glass(add(cup, lathe([[.0360, 0], [.0390, 0], [.0390, -.0100], [.0365, -.0110], [.0345, -DEEP], [0, -DEEP], [0, -DEEP + .003], [.0320, -DEEP + .003], [.0340, -.0110], [.0360, 0]], 56), CLEAR, null, null, {ds: true}), .40);
  for (let k = 0; k < 5; k++) P.glass(add(cup, new T.TorusGeometry(.0366 - k * .0004, .0011, 8, 56), CLEAR, [0, -.022 - k * .012, 0], [PI / 2, 0, 0]), .75);
  add(cup, cyl(.0355, .010), CAP, [0, -DEEP - .004, 0]);
  const water = P.glass(add(cup, cyl(.0330, 1), WATER), .55);

  /* ---- insert: a basket with holes, a rim and a handle; what it has caught sits inside and round it ---- */
  const basket = grp(), RB = .0275, HB = .066;
  P.glass(add(basket, lathe([[RB, 0], [RB - .003, -HB], [0, -HB]], 48), MESH, null, null, {ds: true}), .34);
  for (let k = 0; k < 20; k++) { const a = k / 20 * PI * 2; add(basket, rbox(.0012, HB, .0012, .0003), MESH, [Math.cos(a) * (RB - .0014), -HB / 2, Math.sin(a) * (RB - .0014)], [Math.sin(a) * .045, 0, -Math.cos(a) * .045]); }
  for (let k = 0; k < 7; k++) add(basket, new T.TorusGeometry(RB - .003 * k / 6, .0009, 6, 40), MESH, [0, -k * HB / 6, 0], [PI / 2, 0, 0]);
  add(basket, lathe([[RB - .001, -.001], [.0325, -.001], [.0325, .002], [RB - .001, .002], [RB - .001, -.001]], 48), MESH);
  add(basket, new T.TorusGeometry(.0205, .0014, 8, 32, PI), STEEL, [0, .001, 0]);
  const weed = [];
  for (let k = 0; k < 26; k++) {
    const a = k * 2.399, r = .021 * Math.sqrt((k + .5) / 26), y = -HB + .004 + .040 * ((k * .7549) % 1), b = a + .9, pts = [[Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * .016, y + .006, Math.sin(b) * .016], [Math.cos(b + .9) * .020, y + .003, Math.sin(b + .9) * .020], [Math.cos(b + 1.7) * .012, y + .010, Math.sin(b + 1.7) * .012]];
    const m = add(basket, kit.tube(pts, .0014 + .0008 * (k % 3), false, 18), k % 4 === 3 ? WEED2 : WEED); m.userData.u = (k * .618) % 1; weed.push(m);
  }
  for (let k = 0; k < 6; k++) { const a = k * 1.9, m = add(basket, new T.SphereGeometry(.0034, 10, 8), SHELL, [Math.cos(a) * .013, -HB + .005, Math.sin(a) * .013]); m.scale.y = .6; m.userData.u = (k * .37 + .2) % 1; weed.push(m); }

  /* ---- sealing plate and cover ---- */
  const plate = grp(); add(plate, cyl(.0330, .0024), SEAL); add(plate, new T.TorusGeometry(.0325, .0016, 8, 48), P.RUBBER, null, [PI / 2, 0, 0]); add(plate, rbox(.014, .006, .003, .001), SEAL, [0, .004, 0]);
  const cover = grp(); add(cover, lathe([[0, .013], [.026, .013], [.0400, .009], [.0425, .004], [.0425, -.011], [.0398, -.011], [.0398, .003], [0, .004]], 56), CAP, null, null, {ds: true});
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; add(cover, rbox(.016, .012, .008, .002), CAP, [Math.cos(a) * .0385, .008, Math.sin(a) * .0385], [0, -a, 0]); }
  add(cover, rbox(.016, .0016, .004, .0006), MARK, [.018, .0135, 0]);

  /* rinsing: a hose nozzle and its spray */
  const nozzle = grp(); add(nozzle, cyl(.0085, .050, .0120), P.TOOL, [0, .034, 0]); add(nozzle, cyl(.0060, .012), BLACK, [0, .004, 0]); add(nozzle, kit.tube([[0, .058, 0], [0, .085, .004], [.020, .115, .020], [.070, .130, .050]], .0085, false, 30), {c: "#2f7fb5", r: .5, m: 0, f: "plain"});
  const spray = Array.from({length: 18}, (_, k) => { const m = P.glass(add(props, new T.SphereGeometry(1, 10, 7), WATER), .8); m.userData.k = k; return m; });
  const pan = P.bucket(WATER.c), rag = P.rag(), turn = P.turnArrow(), shutA = P.turnArrow(), upA = P.arrow(.055), okRing = P.okRing(.0435, [C.x, C.y - .012, C.z], [PI / 2, 0, 0]);
  P.watch(cover, 1, 7); P.watch(plate, 2); P.watch(basket, 3, 4, 6);

  const SINK = V(.760, .330, .330);                                // where you hold the insert to rinse it
  const LAY = {cover: V(.770, .235, .205), plate: V(.735, .235, .290)};
  const TOPV = {look: [C.x - .02, C.y - .020, C.z], dir: [.62, .62, 1], w: .34, h: .28}, LIFTV = {look: [C.x + .05, C.y + .020, C.z + .05], dir: [.62, .52, 1], w: .46, h: .38}, SINKV = {look: [SINK.x, SINK.y - .050, SINK.z], dir: [.45, .30, 1], w: .34, h: .28}, COCKV = {look: [COCK.x + .04, COCK.y - .02, COCK.z], dir: [.45, .80, 1], w: .34, h: .27};
  const SHOTS = [COCKV, TOPV, LIFTV, LIFTV, SINKV, TOPV, LIFTV, TOPV, COCKV, TOPV], N = SHOTS.length, KITSHOT = {look: [.58, .20, .16], dir: [.60, .42, 1], w: 1.05, h: .82};
  let mine = [];

  return {
    props,
    enter() {
      mine = []; const b = new T.Box3();
      for (const o of groups.seacock.children) { if (!o.isMesh) continue; o.updateMatrix(); o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); if (b.min.x > .560) mine.push(o); }
      for (const o of mine) o.visible = false;
    },
    leave() { LEV.rotation.y = 0; for (const o of mine) o.visible = true; },
    focus: i => i < 0 || i >= N ? "all" : i === 4 ? [] : ["seacock"],
    ghost: i => i >= 0 && i < N && i !== 4 ? {exhaust: .86} : {},
    shot: i => i < 0 || i >= N ? KITSHOT : SHOTS[i],
    hot: i => i === 0 || i === 8 ? COCK.clone().add(V(0, .010, .06)) : i === 1 || i === 7 ? C.clone().add(V(.012, .012, .022)) : i === 4 ? SINK.clone().add(V(0, -.035, .026)) : i === 9 ? C.clone().add(V(.018, -.04, .032)) : C.clone().add(V(.008, .004, .012)),
    read(i, t) {
      if (i === 0) return {label: "Sea cock", text: t < .92 ? "Closing" : "Closed"};
      if (i === 1) return {label: "Cover", text: t < .70 ? "Unscrewing" : "Off"};
      if (i === 2) return {label: "Sealing plate", text: t < .9 ? "Lifting" : "Off"};
      if (i === 3) return {label: "Insert", text: t < .9 ? "Coming out" : "Full of weed"};
      if (i === 4) return {label: "Insert", text: t < .92 ? "Rinsing" : "Clean", u: span(t, .10, .92)};
      if (i === 5) return {label: "Housing", text: t < .92 ? "Wiping the rim" : "Clean, no cracks"};
      if (i === 6) return {label: "Going back", text: t < .52 ? "Insert" : t < .97 ? "Sealing plate" : "Both in"};
      if (i === 7) return {label: "Cover", text: t < .30 ? "Going on" : t < .95 ? "By hand" : "Hand tight"};
      if (i === 8) return {label: "Sea cock", text: t < .45 ? "Opening" : t < .95 ? "Water coming in" : "Open"};
      if (i === 9) return {label: "Water flow", text: t < .15 ? "Starting" : "Clear, no leaks"};
      return null;
    },
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0, kitOut = i < 0;
      P.pulse(i, wait);
      const p0 = at(0), p1 = at(1), p2 = at(2), p3 = at(3), p4 = at(4), p5 = at(5), p6 = at(6), p7 = at(7), p8 = at(8);
      LEV.rotation.y = -(span(p0, .12, .90) - span(p8, .05, .45)) * PI / 2;

      /* cover: up off its thread, over to the side; back the same way */
      const un = span(p1, .06, .62), go = span(p1, .66, .98), back = span(p7, 0, .28), on = span(p7, .30, .94);
      const u = i <= 1 ? un : 1 - on, a = i <= 1 ? go : 1 - back;
      cover.position.copy(C).add(V(0, .001 + .020 * u + .050 * Math.sin(a * PI), 0)).lerp(LAY.cover, a); cover.rotation.set(0, u * PI * 4, 0);
      const q2 = span(p2, .04, .94), q6 = span(p6, .54, .97), b = i <= 2 ? q2 : 1 - q6;
      plate.position.copy(C).lerp(LAY.plate, span(b, .35, 1)); plate.position.y += .070 * Math.sin(Math.min(1, b * 1.15) * PI) + .0002; plate.rotation.set(0, 0, .25 * Math.sin(b * PI));
      /* insert: out, rinsed, back */
      const out = span(p3, .04, .60), over = span(p3, .62, .98), home = span(p6, .02, .24), down = span(p6, .24, .50);
      const lift = i <= 3 ? out : 1 - down, side = i <= 3 ? over : 1 - home;
      basket.position.copy(C).add(V(0, -.003 + .110 * lift, 0)).lerp(SINK, side); basket.rotation.set(i === 4 ? .35 * Math.sin(p4 * 9) * (1 - span(p4, .9, 1)) : 0, i === 4 ? p4 * PI * 3 : 0, 0);
      basket.visible = i !== 5;                                    // out of the way while you wipe the housing
      const rinse = span(p4, .12, .90); weed.forEach(m => { m.visible = i < 4 || i === 4 && m.userData.u > rinse; });

      /* water: still in the housing when you open it, wiped out, and back when the sea cock opens */
      const full = i < 1 ? 1 : i < 5 ? .72 : i === 5 ? mix(.72, .10, span(p5, .05, .5)) : i < 8 ? .10 : mix(.10, 1, span(p8, .20, .92)), H = (DEEP - .004) * full;
      water.scale.y = Math.max(.001, H); water.position.y = -DEEP + .003 + H / 2;

      nozzle.visible = i === 4 && t > 0 && t < 1; pan.g.visible = i === 4 || kitOut; pan.g.position.set(SINK.x, SINK.y - .250, SINK.z); pan.fill(i === 4 ? .35 * rinse : 0);
      if (i === 4) { const nr = span(p4, 0, .10) * (1 - span(p4, .92, 1)); nozzle.position.set(SINK.x - .010 + .012 * Math.sin(p4 * 20), SINK.y + .045 + .06 * (1 - nr), SINK.z); }
      spray.forEach(m => { const k = m.userData.k, w = (p4 * 16 + k * .29) % 1, g = k * 2.4; m.visible = i === 4 && p4 > .10 && p4 < .93; m.position.set(SINK.x + Math.cos(g) * (.006 + .030 * w), SINK.y + .042 - .170 * w * (w + .35) / 1.35, SINK.z + Math.sin(g) * (.006 + .030 * w)); m.scale.set(.0014, .0034 + .003 * w, .0014); });

      rag.visible = i === 5 && t > 0 && t < 1 || kitOut; rag.scale.setScalar(.42);
      if (i === 5) { const g = span(p5, .08, .92) * PI * 4; rag.position.set(C.x + Math.cos(g) * .034, C.y + .008 + .05 * (1 - span(p5, 0, .08) * (1 - span(p5, .92, 1))), C.z + Math.sin(g) * .034); rag.rotation.set(-PI / 2, 0, g * .3); }
      okRing.visible = i === 9 && t > .4;

      turn.visible = !!wait && (i === 1 || i === 7); upA.visible = !!wait && (i === 2 || i === 3); shutA.visible = !!wait && (i === 0 || i === 8);
      const s = ((wait || 0) % 2.4) / 2.4, sw = span(s, .1, .8) * 1.2 - .4;
      if (turn.visible) { const ccw = i === 1; turn.position.copy(C).add(V(0, .030, 0)); if (!ccw) turn.position.y += .02; turn.scale.set(ccw ? -.52 : .52, .52, .52); turn.rotation.set(-PI / 2, 0, 0); turn.rotateZ(ccw ? sw : -sw); }
      if (shutA.visible) { const ccw = i === 8; shutA.position.copy(COCK).add(V(0, .022, 0)); shutA.scale.set(ccw ? -.62 : .62, .62, .62); shutA.rotation.set(-PI / 2, 0, 0); shutA.rotateZ(ccw ? sw : -sw); }
      if (upA.visible) upA.position.set(C.x, C.y + .085 + .012 * Math.sin(wait * 3), C.z);

      if (kitOut) { pan.g.position.set(.80, .02, .36); rag.scale.setScalar(1); rag.position.set(.62, .02, .44); rag.rotation.set(-1.2, 0, .3); }
      return i === 9 && t > .05 && t < .95 ? 34 : 0;
    }
  };
}
