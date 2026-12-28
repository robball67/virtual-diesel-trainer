/* Air filter change: the props, and where everything is at any moment.
   Same rules as oilchange.js: pose(step, t) depends on nothing but the step and t.
   The filter is a foam sleeve on the lower end of the intake tube, on the -Z side; it comes off straight down. */
import {span, mix} from "./stage.js";
import {createProps, loosen} from "./props.js";

export function airFilter(T, kit) {
  const P = createProps(T, kit), {props, grp, TOOL, STEEL, BLACK, MARK} = P, {add, cyl, lathe, rbox, groups} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
  const FOAM = {c: "#4a4f53", r: .98, m: 0, f: "plain"}, DIRTYF = {c: "#4b4136", r: 1, m: 0, f: "plain"}, DUST = {c: "#8c7a62", r: 1, m: 0, f: "plain"}, WIRE = {c: "#c3c8cc", r: .25, m: .9, f: "plain"};
  const A = V(.231, .288, -.215), TOP = .0675, CLAMP = .054;      // middle of the filter; its top and its clamp, measured from there
  const PIPE = A.y + .032;                                         // the open end of the intake tube

  /* ---- the foam sleeve: open at the top, closed at the bottom ---- */
  function sleeve(tone, dirty) {
    const g = grp(); g.position.copy(A);
    add(g, lathe([[.0500, .0675], [.0600, .0675], [.0612, .0640], [.0612, -.0610], [.0570, -.0675], [0, -.0675], [0, -.0600], [.0490, -.0600], [.0500, .0675]], 56), tone, null, null, {ds: true});
    for (let i = 0; i < (dirty ? 110 : 60); i++) {                 // the open cells of the foam, and the dirt in them
      const a = i * 2.399, y = mix(-.058, .036, (i * .7549) % 1), m = add(g, new T.SphereGeometry(1, 8, 6), dirty && i % 3 ? DUST : BLACK, [Math.cos(a) * .0610, y, Math.sin(a) * .0610], [0, -a, 0]);
      m.scale.set(.0008, .0015 + .0020 * ((i * 7) % 5) / 5, .0017 + .0024 * ((i * 3) % 4) / 4);
    }
    return g;
  }
  const old = sleeve(DIRTYF, true), neu = sleeve(FOAM, false);
  const helix = Array.from({length: 121}, (_, k) => { const a = k / 120 * PI * 2 * 6; return [Math.cos(a) * .0435, mix(-.055, .028, k / 120), Math.sin(a) * .0435]; });
  const spring = grp(); add(spring, kit.tube(helix, .0015, false, 480), WIRE);

  /* ---- the hose clamp: a band, its screw housing, and the screw that turns ---- */
  const clamp = grp(), band = grp(clamp), SA = -2.35;              // SA: which way round the screw sits, towards you
  add(band, lathe([[.0615, -.0052], [.0630, -.0052], [.0630, .0052], [.0615, .0052], [.0615, -.0052]], 64), STEEL);
  const hub = grp(clamp); hub.position.set(Math.cos(SA) * .0665, 0, Math.sin(SA) * .0665); hub.rotation.y = -SA;
  add(hub, rbox(.0085, .0130, .0180, .002), STEEL);
  const worm = grp(hub); worm.position.set(.0012, 0, 0);            // turns about its own z axis
  add(worm, new T.CylinderGeometry(.0050, .0050, .0060, 6), STEEL, [0, 0, .0135], [PI / 2, 0, 0]); add(worm, cyl(.0036, .024), STEEL, null, [PI / 2, 0, 0]); add(worm, rbox(.0088, .0012, .0008, .0002), BLACK, [0, 0, .0167]);
  const axis = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), -SA), screwAt = up => V(A.x, A.y + CLAMP + up, A.z).add(hub.position.clone()).addScaledVector(axis, .0172);

  /* ---- the end of the intake tube, seen when the filter is off, with a smear of dust that the rag takes away ---- */
  const pipe = grp(); pipe.position.set(A.x, PIPE, A.z);
  add(pipe, lathe([[.0405, .052], [.0480, .052], [.0480, 0], [.0405, 0], [.0405, .052]], 56), kit.RUBBER, null, null, {ds: true}); add(pipe, cyl(.0404, .001), BLACK, [0, .040, 0]);
  const dust = [];
  for (let k = 0; k < 80; k++) { const a = k / 80 * PI * 2, m = add(pipe, new T.SphereGeometry(1, 9, 6), DUST, [Math.cos(a) * .0482, .004 + .020 * ((k * .7549) % 1), Math.sin(a) * .0482], [0, -a, 0]); m.scale.set(.0010, .0014 + .0009 * (k % 3), .0028); m.userData.u = (a / (PI * 2) + .1) % 1; dust.push(m); }

  /* air going in: arrows that drift towards the foam and up the tube */
  const flows = Array.from({length: 6}, (_, k) => { const g = P.arrow(.050); g.scale.setScalar(1.35); g.traverse(o => { if (o.isMesh) { o.material.color.copy(kit.lin("#2f8fd0")); o.material.transparent = true; } }); g.userData.a = [-.75, -.35, .05, PI + .75, PI + .35, PI - .05][k]; return g; });
  const driver = grp(); add(driver, cyl(.0032, .075), STEEL, [0, .0375, 0]); add(driver, cyl(.0105, .062, .009), TOOL, [0, .104, 0]); add(driver, cyl(.0108, .006), BLACK, [0, .072, 0]);
  driver.quaternion.setFromUnitVectors(V(0, 1, 0), axis); const DQ = driver.quaternion.clone();
  const rag = P.rag(), turn = P.turnArrow(), heat = P.heat(), okRing = P.okRing(.064, [A.x, A.y + CLAMP, A.z], [PI / 2, 0, 0]);
  P.watch(old, 1, 3); P.watch(clamp, 2, 7); P.watch(spring, 4); P.watch(neu, 6);

  const ASIDE = V(.415, .200, -.390), HOLD = V(.270, .190, -.420);
  const NEAR = {look: [.231, .285, -.215], dir: [-.42, .12, -1], w: .40, h: .34}, OFFS = {look: [.215, .245, -.27], dir: [-.42, .16, -1], w: .56, h: .44};
  const UP = {look: [.231, .325, -.215], dir: [-.42, -.42, -1], w: .30, h: .25}, SCREW = {look: [.215, .335, -.24], dir: [-.55, .34, -1], w: .27, h: .22};
  const SHOTS = [{look: [.10, .34, -.05], dir: [-.45, .28, -1], w: 1.35, h: 1.02}, {look: [.28, .42, -.19], dir: [-.42, .14, -1], w: .72, h: .56}, SCREW, OFFS, {look: [HOLD.x - .035, HOLD.y - .01, HOLD.z], dir: [-.42, .38, -1], w: .40, h: .30}, UP, OFFS, SCREW, {look: [.20, .40, -.12], dir: [-.45, .20, -1], w: .95, h: .74}], N = SHOTS.length;
  const KITSHOT = {look: [.10, .30, -.1], dir: [-.45, .26, -1], w: 1.35, h: 1.02};
  let mine = [];                                                   // the model's own foam sleeve and its clamp, hidden while ours are shown

  return {
    props,
    enter() {
      mine = []; const b = new T.Box3();
      for (const o of groups.airfilter.children) { if (!o.isMesh) continue; o.updateMatrix(); o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); if (b.max.y < .358) mine.push(o); }
      const end = loosen(T, groups.airfilter, "foamend", "#1b1f23", V(A.x, .2245, A.z), v => v.y < .232); if (end) mine.push(end);      // the closed end of its foam
      for (const o of mine) o.visible = false;
    },
    leave() { for (const o of mine) o.visible = true; },
    focus: i => i < 1 || i >= N ? "all" : i === 1 || i === 8 ? ["airfilter", "turbo"] : i === 4 ? [] : ["airfilter"],
    shot: i => i < 0 || i >= N ? KITSHOT : SHOTS[i],
    hot: i => i === 0 ? V(.05, .42, -.17) : i === 2 || i === 7 ? screwAt(0) : i === 4 ? V(HOLD.x, HOLD.y + .055, HOLD.z - .02) : i === 5 ? V(A.x - .02, PIPE + .004, A.z - .045) : i === 6 ? V(HOLD.x - .02, HOLD.y, HOLD.z - .058) : V(A.x - .025, A.y - .01, A.z - .058),
    read(i, t) {
      if (i === 0) return {label: "Engine", text: t < .4 ? "Hot" : t < .9 ? "Cooling" : "Cold", u: 1 - span(t, .05, .95)};
      if (i === 1) return {label: "Air", text: t < .5 ? "In through the foam" : "Up to the turbo"};
      if (i === 2) return {label: "Hose clamp", text: t < 1 ? "Loosening" : "Loose"};
      if (i === 3) return {label: "Old filter", text: t < .55 ? "Sliding down" : "Off"};
      if (i === 4) return {label: "Spring", text: t < .9 ? "Coming out" : "Kept"};
      if (i === 5) return {label: "End of the tube", text: t < .92 ? "Wiping" : "Clean"};
      if (i === 6) return {label: "New filter", text: t < .28 ? "Spring in" : t < .96 ? "Going on" : "Right up"};
      if (i === 7) return {label: "Hose clamp", text: t < .95 ? "Tightening" : "Snug"};
      if (i === 8) return {label: "Engine", text: t < .15 ? "Starting" : "Running clean"};
      return null;
    },
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0, kitOut = i < 0;
      P.pulse(i, wait); heat(i === 0 ? 1 - span(t, .05, .9) : 0, wait || t * 5);
      const p2 = at(2), p3 = at(3), p4 = at(4), p5 = at(5), p6 = at(6), p7 = at(7);

      /* old filter: down off the tube, over to where you hold it, the spring lifted out, then put aside */
      const down = span(p3, .04, .52), over = span(p3, .56, .98), lay = span(p4, .74, .98);
      old.visible = i <= 4; old.position.set(A.x, A.y - .150 * down, A.z).lerp(HOLD, over).lerp(ASIDE, lay); old.rotation.set(-.30 * over, .6 * lay, 0);
      /* new filter: held beside the old one's place, spring dropped in, pushed up over the tube */
      const inn = span(p6, .02, .26), mid = span(p6, .32, .60), up = span(p6, .62, .95);
      neu.visible = i >= 6 || kitOut; neu.position.copy(HOLD).lerp(V(A.x, A.y - .150, A.z), mid); neu.position.y += .150 * up; neu.rotation.set(-.30 * (1 - mid), 0, 0);
      /* the spring goes with whichever filter it is in */
      const lift = i === 4 ? span(p4, .10, .55) : i === 5 ? 1 : i === 6 ? 1 - inn : 0, host = i >= 6 ? neu : old;
      spring.visible = i === 4 || i === 6 && p6 < .62; spring.quaternion.copy(host.quaternion);
      const rest = V(HOLD.x - .115, HOLD.y - .01, HOLD.z);
      spring.position.copy(host.position).add(V(0, .125 * Math.min(1, lift * 1.6), -.03 * lift)); if (lift > .62) spring.position.lerp(rest.clone().add(V(0, .06, 0)), span(lift, .62, 1));
      if (i === 4 && p4 > .55) spring.position.copy(rest).add(V(0, .06 * (1 - span(p4, .55, .70)), 0));

      /* clamp: opened a little, hung on the tube while the filter is off, closed again */
      const loose = span(p2, .16, .84), tight = span(p7, .16, .86), openK = i <= 2 ? loose : 1 - tight;
      const snug = i === 3 ? span(p3, .30, .55) : i > 3 && i < 6 ? 1 : i === 6 ? 1 - span(p6, .55, .66) : 0; clamp.scale.set(1 - .19 * snug, 1, 1 - .19 * snug);
      clamp.position.set(A.x, A.y + CLAMP + (i === 3 ? .024 * span(p3, 0, .06) : i > 3 && i < 6 ? .024 : i === 6 ? .024 * (1 - span(p6, .95, 1)) : 0), A.z); band.scale.set(1 + .035 * openK, 1, 1 + .035 * openK);
      worm.rotation.z = (i <= 2 ? loose : 1 - tight) * PI * 10;
      driver.visible = i === 2 && t > 0 && t < 1 || i === 7 && t > 0 && t < 1 || kitOut;
      const p = i === 2 ? p2 : p7, away = 1 - span(p, .02, .14) + span(p, .90, 1);
      if (!kitOut) { driver.position.copy(screwAt(0)).addScaledVector(axis, .07 * away); driver.quaternion.copy(DQ).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), worm.rotation.z)); }
      turn.visible = !!wait && (i === 2 || i === 7);
      if (turn.visible) { const s = (wait % 2.4) / 2.4, ccw = i === 2, sw = span(s, .1, .8) * 1.2 - .4; turn.position.copy(screwAt(0)).addScaledVector(axis, .012); turn.scale.set(ccw ? -.30 : .30, .30, .30); turn.quaternion.setFromAxisAngle(V(0, 1, 0), -SA).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), ccw ? sw : -sw)); }

      /* the end of the tube, wiped */
      pipe.visible = i >= 3 && i <= 6; const w = span(p5, .10, .90);
      dust.forEach(m => { m.visible = i < 5 || i === 5 && m.userData.u > w; });
      rag.visible = i === 5 && t > 0 && t < 1 || kitOut; rag.scale.setScalar(kitOut ? 1 : .62);
      if (i === 5) { const a = (w - .1) * PI * 2, r = .056 + .06 * (1 - span(p5, 0, .1) * (1 - span(p5, .92, 1))); rag.position.set(A.x + Math.cos(a) * r, PIPE + .012, A.z + Math.sin(a) * r); rag.rotation.set(0, PI / 2 - a, 0); }

      flows.forEach((g, k) => {
        const on = i === 1 && t > 0 || i === 8 && t > .12, u = (t * (i === 1 ? 5 : 7) + k * .29) % 1;
        g.visible = on && (t < 1 || i === 1 && t >= 1); if (!g.visible) return;
        const v = t >= 1 ? .7 : u, a = g.userData.a, r = mix(.190, .078, v), fade = Math.min(1, 6 * v, 6 * (1.05 - v));
        g.position.set(A.x + Math.cos(a) * r, A.y - .030 + .055 * ((k % 3) - 1) * .6, A.z + Math.sin(a) * r); g.quaternion.setFromUnitVectors(V(0, 1, 0), V(-Math.cos(a), 0, -Math.sin(a)));
        g.traverse(o => { if (o.isMesh) o.material.opacity = fade; });
      });
      okRing.visible = i === 7 && t >= .95 || i === 8 && t < .2;

      if (kitOut) {      // everything you need, laid out in front of the engine
        neu.position.set(-.06, .12, -.46); neu.rotation.set(0, 0, 0); driver.position.set(-.26, .06, -.44); driver.rotation.set(0, 0, .15);
        rag.position.set(.12, .08, -.46); rag.rotation.set(-.7, .3, 0); old.position.copy(A); old.visible = true;
      }
      return i === 8 && t > .05 && t < .95 ? 34 : 0;
    }
  };
}
