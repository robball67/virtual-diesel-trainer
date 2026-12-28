/* Fuel filter change and bleeding: the props, and where everything is at any moment.
   Same rules as oilchange.js: pose(step, t) depends on nothing but the step and t.
   The filter hangs from its bracket, so its props live in a frame that is turned a quarter:
   in there +z points up at the bracket and +y points out of the engine, towards you. */
import {span, mix} from "./stage.js";
import {createProps} from "./props.js";

export function fuelFilter(T, kit) {
  const P = createProps(T, kit), {props, grp, MARK} = P, {add, cyl, rbox, groups, OJ} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
  const DIESEL = {c: "#d8a437", r: .12, m: 0, f: "plain"};

  /* where things are on the engine */
  const F = V(.02, .4625, -.262);          // middle of the filter's contact face, under the bracket
  const VENT = V(.043, .5055, -.236), PUMP = V(.02, .535, -.297), PRESS = V(0, .82, -.572).normalize();
  const S = V(.86, .86, .92);
  const hang = () => { const g = grp(); g.position.copy(F); g.rotation.x = -PI / 2; g.scale.copy(S); return g; };
  const frame = hang(), local = p => V((p.x - F.x) / S.x, -(p.z - F.z) / S.y, (p.y - F.y) / S.z);

  const old = P.filter(P.OLDCAN, true, frame, null), neu = P.filter(P.NEWCAN, false, frame, null);
  for (const f of [old, neu]) { const l = P.plate("FUEL", .046, .023, {ink: "#1f5b48", px: 40}); l.position.set(0, .0474, -.054); l.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0))); f.g.add(l); }
  add(neu.g, rbox(.007, .003, .060, .001), MARK, [0, -.0468, -.054]);          // a paint mark, half a turn away from the label
  const {film, FILMN, filmRows, drop} = P.oilFilm(neu.g, DIESEL);
  const seatParts = P.seat(V(0, 0, 0), frame), {soil, dirt} = seatParts, seat = seatParts.g;
  const pliers = P.pliers(frame), bag = P.bag(frame), rag = P.rag(), turnArrow = P.turnArrow(frame);
  const okRing = P.okRing(.052, [F.x, F.y - .004, F.z], [PI / 2, 0, 0]), heat = P.heat();

  /* grime round the joint, wiped off from left to right */
  const grime = [];
  for (let i = 0; i < 22; i++) {
    const a = mix(-1.35, 1.35, i / 21), y = [.008, -.012, .001, -.022][i % 4], r = y > 0 ? .0405 : y > -.009 ? .0445 : .0403;
    const m = add(props, new T.SphereGeometry(1, 12, 8), {c: i % 3 ? "#3a3126" : "#241d15", r: .8, m: 0, f: "plain"}, [F.x + Math.sin(a) * r, F.y + y, F.z - Math.cos(a) * r], [0, -a, 0]);
    m.scale.set(.0042 + .003 * ((i * 7) % 5) / 5, .0034 + .002 * ((i * 3) % 4) / 4, .0012); m.userData.a = a; grime.push(m);
  }

  /* bleeding: fuel welling up round the vent screw, first with air in it */
  const well = P.glass(add(props, new T.SphereGeometry(1, 28, 16), DIESEL, [VENT.x, VENT.y + .001, VENT.z]), .82);
  const run = P.glass(P.hose([[VENT.x + .006, VENT.y + .001, VENT.z - .004], [VENT.x + .012, VENT.y - .003, VENT.z - .014], [VENT.x + .012, VENT.y - .016, VENT.z - .021], [VENT.x + .012, VENT.y - .030, VENT.z - .022]], .0032, DIESEL), .82);
  const bubbles = Array.from({length: 12}, (_, k) => { const m = add(props, new T.SphereGeometry(1, 14, 10), {c: "#fffaf0", r: .15, m: 0, f: "plain"}); m.material.emissive.copy(kit.lin("#fff3d0")); m.material.emissiveIntensity = .35; m.userData.k = k; return m; });
  const driver = grp();         // screwdriver, tip down
  add(driver, cyl(.0032, .075), P.STEEL, [0, .0375, 0]); add(driver, cyl(.0105, .062, .009), P.TOOL, [0, .104, 0]); add(driver, cyl(.0108, .006), P.BLACK, [0, .072, 0]);
  const push = P.arrow(.06); push.quaternion.setFromUnitVectors(V(0, 1, 0), PRESS.clone().negate());

  P.watch(old.g, 1, 2, 3); P.watch(neu.seal, 5); P.watch(neu.g, 6, 7);

  const place = (g, d, a) => { g.position.set(0, 0, -d); g.rotation.set(0, 0, a); };
  const GRIP = -PI / 2, OFF = GRIP - PI * 5, OUT = .036, ON = PI * 5;
  const SIDE = local(V(-.16, .30, -.40)), HOLD = local(V(-.09, .47, -.44));
  const SHOTS = [
    {look: [.02, .34, 0], dir: [-.55, .30, -1], w: 1.40, h: 1.05},
    {look: [.02, .45, -.25], dir: [-.38, .10, -1], w: .38, h: .33},
    {look: [-.03, .42, -.28], dir: [-.45, .24, -1], w: .56, h: .42},
    {look: [-.02, .40, -.30], dir: [-.45, .16, -1], w: .60, h: .50},
    {look: [F.x, F.y - .01, F.z], dir: [-.30, -1.0, -.85], w: .28, h: .26},
    {look: [-.09, .465, -.44], dir: [-.34, .22, -1], w: .26, h: .23},
    {look: [.0, .43, -.27], dir: [-.40, -.12, -1], w: .46, h: .40},
    {look: [.02, .43, -.26], dir: [-.36, .06, -1], w: .34, h: .30},
    {look: [.030, .520, -.245], dir: [.60, 1, -.90], w: .30, h: .27},
    {look: [.030, .512, -.255], dir: [.60, 1, -.90], w: .25, h: .23},
    {look: [.02, .46, -.25], dir: [-.38, .16, -1], w: .36, h: .32}
  ], KITSHOT = {look: [.06, .28, -.1], dir: [-.50, .26, -1], w: 1.45, h: 1.08};
  const N = SHOTS.length;

  return {
    props,
    enter() {}, leave() { for (const k of ["fvent", "fpump"]) { OJ[k].x = OJ[k].tx = 0; OJ[k].g.rotation.y = 0; } OJ.ffOld.g.visible = true; },
    focus: i => i < 1 || i >= N ? "all" : ["fuelfilter"],
    shot: i => i < 0 || i >= N ? KITSHOT : SHOTS[i],
    hot: i => i === 0 ? V(0, .42, -.15) : i === 1 ? V(F.x, F.y, F.z - .045) : i === 4 ? V(F.x - .034, F.y, F.z - .015) : i === 5 ? V(-.115, .49, -.47) : i === 6 ? V(-.01, .37, -.33) : i === 8 ? VENT.clone() : i === 9 ? PUMP.clone() : i === 10 ? V(F.x - .02, F.y, F.z - .045) : V(F.x - .01, F.y - .06, F.z - .04),
    read(i, t) {
      if (i === 0) return {label: "Engine", text: t < .4 ? "Hot" : t < .9 ? "Cooling" : "Cold", u: 1 - span(t, .05, .95)};
      if (i === 6) return t >= .92 ? {label: "Gasket", text: "Touching"} : null;
      if (i === 7) return {label: "Past touching", text: t < 1 ? "Turning" : "Half a turn: stop", u: span(t, .05, .92)};
      if (i === 8) return {label: "Vent screw", text: Math.min(3, Math.round(3 * span(t, .2, .9) * 2) / 2).toString().replace(".5", "½").replace(/^0½/, "½") + " of 3 turns", u: span(t, .2, .9)};
      if (i === 9) return {label: "At the vent screw", text: t < .16 ? "None yet" : t < .62 ? "Fuel and air" : t < .92 ? "Clear fuel: close it" : "Closed"};
      return null;
    },
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0, kitOut = i < 0;
      P.pulse(i, wait);
      OJ.ffOld.g.visible = OJ.ffNew.g.visible = false;
      heat(i === 0 ? 1 - span(t, .05, .9) : 0, wait || t * 5);

      /* wipe round the joint */
      const p1 = at(1), sweep = mix(-1.5, 1.5, span(p1, .08, .94));
      grime.forEach(m => { m.visible = !kitOut && i <= 1 && m.userData.a > sweep - .1; });
      const wipe4 = at(4), a4 = -span(wipe4, .1, .9) * 1.02 * PI * 2;
      rag.visible = i === 1 && t > 0 && t < 1 || i === 4 && t > 0 && t < 1 || i === 8 && t > 0 || i === 9 || kitOut;
      if (i === 1) { rag.position.set(F.x + Math.sin(sweep) * .058, F.y - .006 + .010 * Math.sin(t * 40), F.z - Math.cos(sweep) * .058); rag.rotation.set(0, -sweep, 0); rag.scale.setScalar(.8); }
      else if (i === 4) { const near = span(wipe4, 0, .1) * (1 - span(wipe4, .92, 1)); rag.position.set(F.x + Math.sin(a4) * .034, F.y - .012 - .09 * (1 - near), F.z - Math.cos(a4) * .034); rag.rotation.set(-PI / 2, 0, Math.sin(a4 * 2) * .3); rag.scale.setScalar(.8); }
      else { rag.position.set(VENT.x + .050, VENT.y - .062 + .05 * (1 - span(at(8), 0, .15)), VENT.z - .036); rag.rotation.set(.75, -.5, .2); rag.scale.setScalar(.8); }

      /* old filter */
      const p2 = at(2), p3 = at(3), q = span(p2, .38, .86), spin = span(p3, .28, .72), away = span(p3, .76, 1);
      old.g.visible = i <= 3;
      place(old.g, OUT * spin, mix(GRIP * q, OFF, spin)); old.g.position.lerp(SIDE, away);
      pliers.visible = i === 2 && t > 0 && t < 1 || kitOut;
      const grip = 1 - span(p2, 0, .24) + span(p2, .90, 1);
      pliers.position.set(0, .10 * grip, -.055 - .16 * grip); pliers.rotation.set(0, 0, 2.05 + GRIP * q);
      bag.visible = i === 3 && t > 0;
      bag.position.set(old.g.position.x, old.g.position.y, old.g.position.z - .17 * (1 - span(p3, 0, .22))); bag.rotation.set(0, 0, 0);

      /* contact face */
      seat.visible = i >= 3; dirt.visible = i <= 4 && wipe4 < 1; if (dirt.visible) soil(Math.min(1, -a4 / PI / 2));

      /* new filter: held out to be wetted, brought under the bracket, screwed up, half a turn more */
      const p5 = at(5), p6 = at(6), p7 = at(7), bring = span(p6, 0, .32), on = span(p6, .36, .94), half = span(p7, .05, .92);
      neu.g.visible = i >= 5 || kitOut;
      if (i <= 5 || p6 < .36) {
        neu.g.position.copy(HOLD).lerp(V(0, 0, -OUT), i === 6 ? span(p6, 0, .32) : 0);
        neu.g.rotation.set(mix(-PI / 2 + .12, 0, bring), 0, mix(.25, 0, bring));
      } else place(neu.g, OUT * (1 - on) - .0008 * half, ON * on + PI * half);
      const f5 = span(p5, .12, .92); film.visible = f5 > .005 && i <= 6 && !kitOut; film.geometry.setDrawRange(0, Math.floor(FILMN * f5) * filmRows * 6);
      drop.visible = i === 5 && p5 > 0 && p5 < .97; drop.position.set(Math.cos(f5 * PI * 2) * .0405, Math.sin(f5 * PI * 2) * .0405, .007 + .04 * (1 - span(p5, 0, .12)));

      turnArrow.visible = !!wait && (i === 2 || i === 3 || i === 6 || i === 7);
      if (turnArrow.visible) {
        const ccw = i < 4, s = (wait % 2.4) / 2.4;
        turnArrow.position.set(0, 0, i === 6 ? -.10 : -.055); turnArrow.scale.x = ccw ? 1 : -1; turnArrow.rotation.z = (ccw ? -1 : 1) * (span(s, .1, .8) * 1.2 - .7) + .6;
      }

      /* vent screw and hand pump */
      const p8 = at(8), p9 = at(9), open = span(p8, .2, .9) * (1 - span(p9, .72, .90)), shut = span(p9, .72, .90);
      OJ.fvent.x = OJ.fvent.tx = .010 * open; OJ.fvent.g.position.set(VENT.x, VENT.y + .010 * open, VENT.z); OJ.fvent.g.rotation.y = open * PI * 6;
      driver.visible = i === 8 && t > 0 && t < 1 || i === 9 && p9 > .66 && p9 < .95 || kitOut;
      driver.position.set(VENT.x, VENT.y + .008 + .010 * open + .07 * (i === 8 ? 1 - span(p8, .02, .18) + span(p8, .92, 1) : 1 - span(p9, .66, .72) + span(p9, .90, .95)), VENT.z); driver.rotation.set(0, open * PI * 6, 0);
      const pumping = i === 9 && p9 > .04 && p9 < .92, stroke = pumping ? .5 - .5 * Math.cos((p9 - .04) / .88 * PI * 22) : 0;
      OJ.fpump.x = OJ.fpump.tx = 0; OJ.fpump.g.position.fromArray(OJ.fpump.bp).addScaledVector(PRESS, -.008 * stroke);
      push.visible = i === 9 && (!!wait || pumping); push.position.copy(V(...OJ.fpump.bp)).addScaledVector(PRESS, .028 + .010 * (wait ? .5 + .5 * Math.sin(wait * 4) : 1 - stroke));
      const flow = i === 9 ? span(p9, .10, .22) * (1 - .55 * shut) * (1 - span(p9, .94, 1)) : 0;
      well.visible = run.visible = flow > .02; well.scale.set(.0165 * flow, .0085 * flow, .0165 * flow); run.material.opacity = .82 * span(flow, .4, 1);
      const air = 1 - span(p9, .40, .62);
      bubbles.forEach(m => {
        const k = m.userData.k, u = (p9 * 14 + k * .37) % 1, a = k * 2.4;
        m.visible = flow > .3 && k / 12 < air; if (!m.visible) return;
        const r = .003 + .011 * u; m.position.set(VENT.x + Math.cos(a) * r, VENT.y + .0078 - .30 * r * r / .014 + .001 * Math.sin(u * PI), VENT.z + Math.sin(a) * r);
        m.scale.setScalar((.0013 + .0012 * (k % 3) / 2) * Math.sin(Math.min(1, u * 1.15) * PI) + .0002);
      });

      okRing.visible = i === 10 && t > .4; okRing.scale.setScalar(1 + .05 * Math.sin(t * 24) * (t < 1 ? 1 : 0));

      if (kitOut) {      // everything you need, laid out in front of the engine
        place(old.g, 0, 0);
        neu.g.position.copy(local(V(-.20, .10, -.42))); neu.g.rotation.set(0, 0, 0);
        pliers.position.copy(local(V(.06, .10, -.46))); pliers.rotation.set(PI / 2, 0, 0);
        rag.position.set(.24, .06, -.44); rag.rotation.set(-.7, .3, 0); rag.scale.setScalar(1);
        driver.position.set(-.06, .03, -.44); driver.rotation.set(0, 0, .15);
      }
      return i === 10 && t > .05 && t < .95 ? 34 : 0;
    }
  };
}
