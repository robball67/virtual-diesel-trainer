/* Anodes, drive and propeller: the props, and where everything is at any moment.
   Same rules as oilchange.js: pose(step, t) depends on nothing but the step and t.
   The ring sits round the shaft housing just behind the leg, in two halves (+Z and -Z) held by two screws.
   Three small anodes sit on the propeller hub, one between each pair of blades. */
import {span, mix} from "./stage.js";
import {createProps} from "./props.js";

export function anodeChange(T, kit) {
  const P = createProps(T, kit), {props, grp, TOOL, STEEL, BLACK, MARK} = P, {add, cyl, rbox, groups} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
  const FRESH = {c: "#dfe4e6", r: .30, m: .75, f: "plain"}, EATEN = {c: "#7f7b69", r: .95, m: .1, f: "cast"}, HAZE = {c: "#a9aca6", r: .95, m: .05, f: "plain"};
  const GRIME = {c: "#6f7466", r: .95, m: 0, f: "plain"}, LOCK = {c: "#2f62c9", r: .15, m: 0, f: "plain"};

  const C = V(.6015, -.30, 0), HUBX = .7215, HUBR = .0440;       // middle of the ring; where the propeller anodes sit
  const ANG = [PI * 7 / 6, PI / 2, -PI / 6].map(a => a + PI);     // round the shaft, between the blades
  const APART = .095, TRAY = V(.44, -.49, .16);

  /* ---- half a ring, flat ends at z = 0; worn = how much of it the sea has eaten ---- */
  function half(side, tone, worn) {
    const g = grp(), R0 = .0575, R1 = .0690, W = .0190, n = 56, m = 10, xyz = [], idx = [];
    const wob = (a, k) => worn * (.55 + .30 * Math.sin(a * 5 + k * 1.3) + .22 * Math.sin(a * 11 - k * 2.1));
    for (let i = 0; i <= n; i++) {                                 // the section, drawn round from top to bottom
      const a = i / n * PI, c = Math.cos(a), s = Math.sin(a) * side;
      for (let k = 0; k < m; k++) {
        const outer = k > 0 && k < m - 1, u = outer ? (k - 1) / (m - 3) : k ? 1 : 0;
        const r = outer ? R1 - (R1 - R0) * .82 * Math.min(1, wob(a, k)) : R0, x = (u - .5) * (W - (outer ? W * .30 * Math.min(1, wob(a, k + 3)) : 0));
        xyz.push(x, r * c, r * s);
      }
      if (i < n) for (let k = 0; k < m; k++) { const p = i * m + k, q = i * m + (k + 1) % m; idx.push(p, q, p + m, q, q + m, p + m); }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    add(g, geo, tone, null, null, {ds: true});
    const k = 1 - .30 * worn;
    for (const y of [1, -1]) add(g, rbox(W * .8, .0150 * k, .0130, .002), tone, [0, y * .0700, side * .0070]);
    return g;
  }
  const pair = (tone, worn) => [1, -1].map(s => half(s, tone, worn));
  const oldRing = pair(EATEN, .85), newRing = pair(FRESH, 0), ghost = pair({c: "#d9531e", r: .6, m: 0, f: "plain"}, 0);
  for (const g of ghost) g.traverse(o => { if (o.isMesh) P.glass(o, .28); });
  /* the two screws that pull the halves together, heads on the +Z side */
  const screw = () => { const g = grp(); add(g, new T.CylinderGeometry(.0052, .0052, .0056, 6), STEEL, [0, 0, .0030], [PI / 2, 0, 0]); add(g, cyl(.0026, .0300), STEEL, [0, 0, -.0130], [PI / 2, 0, 0]); return g; };
  const ringScrews = [screw(), screw()];

  /* ---- propeller anodes: a small curved block with one screw through it. +y points out from the hub ---- */
  function pad(tone, worn) {
    const g = grp(), geo = rbox(.030, .0110, .026, .003).clone(), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), drop = HUBR - Math.sqrt(HUBR * HUBR - z * z), eat = y > 0 ? worn * .0065 * (.6 + .4 * Math.sin(x * 260 + z * 330)) : 0;
      p.setXYZ(i, x * (1 - .10 * worn), y - drop - eat, z);
    }
    geo.computeVertexNormals(); add(g, geo, tone, [0, .0050, 0]); return g;
  }
  const slot = k => { const g = grp(); g.position.set(HUBX, C.y, 0); g.rotation.x = ANG[k]; const h = grp(g); h.position.y = HUBR; return h; };
  const oldPads = ANG.map((_, k) => { const h = slot(k); h.add(pad(EATEN, .9)); return h; }), newPads = ANG.map((_, k) => { const h = slot(k); h.add(pad(FRESH, 0)); return h; });
  const padGhost = ANG.map((_, k) => { const h = slot(k), g = pad({c: "#d9531e", r: .6, m: 0, f: "plain"}, 0); g.traverse(o => { if (o.isMesh) P.glass(o, .28); }); h.add(g); return h; });
  const padSlots = ANG.map((_, k) => slot(k));
  const padScrews = ANG.map((_, k) => {
    const s = grp(padSlots[k]); add(s, new T.CylinderGeometry(.0050, .0050, .0050, 6), STEEL, [0, .0125, 0]); add(s, cyl(.0025, .0200), STEEL, [0, .0010, 0]);
    s.userData.glue = add(s, cyl(.0029, .0075), LOCK, [0, -.0045, 0]); return s;
  });

  /* dull white film that forms in air; the emery paper takes it off */
  const haze = [pair(HAZE, 0)].flat(); for (const g of haze) { g.scale.set(1.03, 1.006, 1.006); g.traverse(o => { if (o.isMesh) P.glass(o, .85); }); }

  /* what is under the old ring, scraped off from the top round */
  const grime = [];
  for (let i = 0; i < 90; i++) {
    const a = i * 2.399 % (PI * 2), m = add(props, new T.SphereGeometry(1, 10, 7), GRIME, [C.x + .0065 * Math.sin(i * 12.99), C.y + .0573 * Math.cos(a), .0573 * Math.sin(a)], [a, 0, 0]);
    m.scale.set(.0034 + .0016 * (i % 3), .0011, .0040 + .0014 * (i % 4)); m.userData.a = a / (PI * 2); grime.push(m);
  }
  const padGrime = ANG.map((_, k) => { const h = slot(k); for (let i = 0; i < 9; i++) { const m = add(h, new T.SphereGeometry(1, 10, 7), GRIME, [.011 * Math.sin(i * 2.4), -.0004 - .0006 * (i % 2), .007 * Math.cos(i * 1.9)]); m.scale.set(.0050, .0010, .0042); } return h; });

  /* ---- tools ---- */
  const key = grp();                                               // a ring spanner, turning about its own z axis
  { const s = P.spanner(.0052); s.rotation.y = PI / 2; key.add(s); }
  const scraper = grp(); add(scraper, rbox(.022, .062, .0016, .0004), STEEL, [0, .031, 0]); add(scraper, cyl(.0100, .088, .0085), TOOL, [0, .104, 0]); add(scraper, cyl(.0104, .008), BLACK, [0, .064, 0]);
  const bottle = grp(); add(bottle, cyl(.0125, .044), LOCK, [0, .038, 0]); add(bottle, cyl(.0016, .018, .0052), BLACK, [0, .008, 0]);
  const drop = add(props, new T.SphereGeometry(.0024, 14, 10), LOCK);
  const paper = grp(); add(paper, rbox(.040, .010, .026, .003), {c: "#8a5a34", r: 1, m: 0, f: "plain"}); add(paper, rbox(.041, .0018, .027, .0004), {c: "#3b3632", r: 1, m: 0, f: "plain"}, [0, -.0052, 0]);
  const tray = grp(); { const W = {c: "#46525a", r: .6, m: .1, f: "plain"}; add(tray, rbox(.260, .006, .170, .003), W); for (const [w, d, x, z] of [[.260, .006, 0, .083], [.260, .006, 0, -.083], [.006, .170, .128, 0], [.006, .170, -.128, 0]]) add(tray, rbox(w, .016, d, .002), W, [x, .006, z]); }

  /* which metal: two new anodes with a word on each */
  const PICK = V(.60, -.455, .20), picks = [["SALT WATER", "Aluminium", -.062, "#1f5b78"], ["FRESH WATER", "Magnesium", .062, "#1f7a4d"]].map(([where, metal, x, ink]) => {
    const g = grp(); g.position.set(PICK.x + x, PICK.y, PICK.z);
    const a = half(1, FRESH, 0); a.rotation.x = -PI / 2; a.position.set(0, .012, 0); a.scale.setScalar(.62); a.rotation.z = PI / 2; g.add(a);
    const l = P.plate(metal, .100, .022, {px: 40, ink}), m = P.plate(where, .100, .020, {px: 36, bg: ink, ink: "#ffffff"});
    l.position.set(0, -.052, .002); m.position.set(0, -.074, .002); l.rotation.y = m.rotation.y = 0; g.add(l, m); g.userData.x = x; return g;
  });
  const okRing = P.okRing(.078, [C.x, C.y, 0], [0, PI / 2, 0]), arrow = P.turnArrow();
  for (const g of oldRing) P.watch(g, 0, 1); for (const h of oldPads) P.watch(h, 0, 1, 3); for (const s of ringScrews) P.watch(s, 2, 6); for (const s of padScrews) P.watch(s, 3, 7, 8); for (const g of newRing) P.watch(g, 9);

  const SHOTS = [
    {look: [.58, -.16, 0], dir: [.62, .20, 1], w: 1.05, h: .82},
    {look: [.665, -.30, 0], dir: [.55, .22, 1], w: .34, h: .27},
    {look: [.612, -.30, .02], dir: [.34, .10, 1], w: .36, h: .31},
    {look: [.700, -.30, 0], dir: [.42, .26, 1], w: .36, h: .30},
    {look: [.640, -.30, 0], dir: [.45, .30, 1], w: .32, h: .27},
    {look: [PICK.x, PICK.y - .02, PICK.z], dir: [0, .12, 1], w: .32, h: .22},
    {look: [.612, -.30, .02], dir: [.34, .10, 1], w: .36, h: .31},
    {look: [.700, -.215, .10], dir: [.10, .16, 1], w: .24, h: .18},
    {look: [.700, -.30, 0], dir: [.42, .26, 1], w: .36, h: .30},
    {look: [.650, -.30, 0], dir: [.50, .24, 1], w: .32, h: .27}
  ], KITSHOT = {look: [.56, -.28, .06], dir: [.55, .28, 1], w: 1.0, h: .82}, N = SHOTS.length;
  const LINE = V(.700, -.215, .10);                                // where the three screws are held while they get their drop

  return {
    props,
    enter() { groups.anode.visible = false; }, leave() { groups.anode.visible = true; },
    focus: i => i < 0 || i >= N ? "all" : i === 0 ? ["leg", "lower", "prop"] : i === 5 || i === 7 ? [] : ["prop", "ropecutter"],
    shot: i => i < 0 || i >= N ? KITSHOT : SHOTS[i],
    hot: i => i === 3 || i === 8 ? V(HUBX, C.y + .045, .036) : i === 5 ? PICK.clone().add(V(-.062, .02, .01)) : i === 7 ? LINE.clone().add(V(-.045, .012, 0)) : i === 2 || i === 6 ? C.clone().add(V(0, .070, .018)) : C.clone().add(V(0, .030, .062)),
    read(i, t) {
      if (i === 0) return t < .2 ? null : {label: t < .6 ? "On the drive" : "On the propeller", text: t < .6 ? "One ring" : "Three small ones"};
      if (i === 1) return {label: "Left of the old anode", text: t < .5 ? "Comparing" : "Less than half", u: mix(1, .4, span(t, .1, .8))};
      if (i === 2) return {label: "Ring anode", text: t < .62 ? "Undoing the screws" : t < 1 ? "Coming apart" : "Off"};
      if (i === 3) return {label: "Propeller anodes", text: Math.min(3, Math.floor(t * 3.05)) + " of 3 off"};
      if (i === 4) return {label: "Contact faces", text: t < .95 ? "Scraping" : "Bare metal", u: span(t, .06, .94)};
      if (i === 6) return {label: "Ring anode", text: t < .45 ? "Closing up" : t < .96 ? "Tightening" : "Tight"};
      if (i === 7) return {label: "Thread locking fluid", text: Math.min(3, Math.floor(t * 3.05 + .2)) + " of 3 screws"};
      if (i === 8) return {label: "Propeller anodes", text: Math.min(3, Math.floor(t * 3.05)) + " of 3 on"};
      if (i === 9) return {label: "Surface", text: t < .95 ? "Dull film coming off" : "Bright", u: span(t, .06, .94)};
      return null;
    },
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0, kitOut = i < 0;
      P.pulse(i, wait);
      const p1 = at(1), p2 = at(2), p3 = at(3), p4 = at(4), p6 = at(6), p7 = at(7), p8 = at(8), p9 = at(9);

      /* the ring: two screws out, halves away to the sides; the new one the other way round */
      const off = span(p2, .64, .98), shut = span(p6, .04, .40), drop0 = span(p2, .82, 1);
      oldRing.forEach((g, k) => { const s = k ? -1 : 1; g.visible = i <= 2; g.position.set(C.x, C.y - .05 * drop0, s * (.0004 + APART * off)); });
      newRing.forEach((g, k) => { const s = k ? -1 : 1; g.visible = i >= 6 || kitOut; g.position.set(C.x, C.y, s * (.0004 + APART * (1 - shut))); g.rotation.set(0, 0, 0); });
      const showNew = i === 1 ? span(p1, .10, .40) * (1 - span(p1, .90, 1)) : 0;
      ghost.forEach((g, k) => { g.visible = showNew > .02; g.position.set(C.x, C.y, k ? -.0004 : .0004); g.traverse(o => { if (o.isMesh) o.material.opacity = .34 * showNew; }); });
      padGhost.forEach(h => { h.visible = showNew > .02; h.traverse(o => { if (o.isMesh) o.material.opacity = .34 * showNew; }); });

      let busy = null;
      ringScrews.forEach((g, k) => {
        const y = C.y + (k ? -.0700 : .0700), a = span(p2, k * .30 + .04, k * .30 + .26), b = span(p6, .44 + k * .26, .44 + k * .26 + .22);
        const out = i <= 2 ? a : i < 6 ? 1 : 1 - b, away = i === 2 ? span(p2, k * .30 + .24, k * .30 + .34) : i > 2 && i < 6 ? 1 : i === 6 ? 1 - span(p6, .38 + k * .26, .45 + k * .26) : 0;
        g.visible = away < 1 && !kitOut; g.position.set(C.x, y, .0130 + .030 * out + .07 * away); g.rotation.z = out * PI * 7;
        if ((i === 2 && a > 0 && a < 1) || (i === 6 && b > 0 && b < 1)) busy = {p: V(C.x, y, .0165 + .030 * out), a: i === 2 ? 1.0 - 9 * a : -2.0 + 9 * b, up: k ? PI : 0};
      });

      /* the propeller anodes, one after the other */
      const third = (p, k) => Math.max(0, Math.min(1, p * 3 - k));
      ANG.forEach((_, k) => {
        const a = third(p3, k), un = span(a, .06, .50), go = span(a, .56, .96), b = third(p8, k), come = span(b, .04, .42), done = span(b, .48, .94);
        oldPads[k].visible = i <= 3 && go < 1; oldPads[k].position.y = HUBR + .090 * go;
        newPads[k].visible = i === 8 && b > 0 || i > 8 || kitOut; newPads[k].position.y = HUBR + .090 * (1 - (i === 8 ? come : 1));
        const s = padScrews[k], lift = i <= 3 ? .018 * un + .085 * go : i === 8 ? .018 * (1 - done) + .085 * (1 - come) : 0;
        s.visible = i <= 3 && go < 1 || i === 8 && b > 0 || i > 8 || kitOut; s.position.y = lift; s.rotation.y = i <= 3 ? un * PI * 6 : (1 - done) * PI * 6;
        s.userData.glue.visible = i === 8;
        if (i === 3 && un > 0 && un < 1 || i === 8 && done > 0 && done < 1) busy = {hub: k, r: HUBR + .0145 + (i === 3 ? .018 * un : .018 * (1 - done)), a: i === 3 ? 8 * un : -8 * done};
      });
      key.visible = !!busy || kitOut;
      if (busy && busy.p) { key.position.copy(busy.p); key.rotation.set(0, 0, busy.up + Math.sin(busy.a) * .55); }
      else if (busy) { const a = ANG[busy.hub]; key.position.set(HUBX, C.y + Math.cos(a) * busy.r, Math.sin(a) * busy.r); key.quaternion.setFromAxisAngle(V(1, 0, 0), a).multiply(new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, 0, PI / 2 + Math.sin(busy.a) * .5))); }

      /* scraping: once round under the ring, then the three seats on the hub */
      const sc = span(p4, .06, .66), hubs = Math.max(0, (p4 - .70) / .26);
      grime.forEach(m => { m.visible = (i === 4 || i === 3 || i === 2 && off > .25) && m.userData.a >= sc; });
      padGrime.forEach((h, k) => { h.visible = i === 3 && third(p3, k) > .6 || i === 4 && hubs * 3 < k + .7; });
      scraper.visible = i === 4 && t > 0 && t < 1 || kitOut;
      if (i === 4) {
        const ring = p4 < .68, a = ring ? sc * PI * 2 : ANG[Math.min(2, Math.floor(hubs * 3))], r = (ring ? .0580 : HUBR) + .04 * (1 - span(p4, 0, .05)), rub = .006 * Math.sin(p4 * 150);
        scraper.position.set((ring ? C.x : HUBX) + rub, C.y + Math.cos(a) * r, Math.sin(a) * r); scraper.quaternion.setFromAxisAngle(V(1, 0, 0), a).multiply(new T.Quaternion().setFromEuler(new T.Euler(.75, 0, 0)));
      }

      /* which metal */
      const chose = i === 5 ? span(t, .30, .75) : 0;
      picks.forEach((g, k) => { g.visible = i === 5; g.position.y = PICK.y + (k ? 0 : .018 * chose); g.scale.setScalar(k ? 1 - .22 * chose : 1 + .12 * chose); });

      /* a drop of thread locking fluid on each screw, laid out in a row */
      const row = i === 7;
      padScrews.forEach((s, k) => {
        if (row) { s.visible = true; if (s.parent !== props) props.add(s); s.position.set(LINE.x + (k - 1) * .045, LINE.y - .012, LINE.z); s.rotation.set(PI, 0, 0); s.scale.setScalar(1.6); s.userData.glue.visible = third(p7, k) > .62; }
        else if (s.parent === props) { padSlots[k].add(s); s.position.set(0, 0, 0); s.rotation.set(0, 0, 0); s.scale.setScalar(1); }
      });
      const n7 = Math.min(2, Math.floor(p7 * 3)), u7 = p7 * 3 - n7;
      bottle.visible = row && t > 0 && t < 1 || kitOut; drop.visible = row && t > 0 && t < 1 && u7 > .34 && u7 < .62;
      if (row) {
        bottle.position.set(LINE.x + (n7 - 1 + (n7 < 2 ? span(u7, .80, 1) : 0)) * .045, LINE.y + .042 + .03 * (n7 ? 0 : 1 - span(u7, 0, .25)), LINE.z); bottle.rotation.set(0, 0, 0);
        drop.position.set(LINE.x + (n7 - 1) * .045, mix(LINE.y + .040, LINE.y + .004, span(u7, .34, .62)), LINE.z);
      }

      /* emery paper just before launching */
      const rub = span(p9, .06, .94);
      haze.forEach((g, k) => { g.visible = i === 9 && rub < 1; g.position.set(C.x, C.y, k ? -.0004 : .0004); g.traverse(o => { if (o.isMesh) o.material.opacity = .85 * (1 - rub); }); });
      paper.visible = i === 9 && t > 0 && t < 1 || kitOut;
      if (i === 9) { const a = .2 + rub * PI * 1.1, r = .0745 + .04 * (1 - span(p9, 0, .06)); paper.position.set(C.x + .006 * Math.sin(p9 * 130), C.y + Math.cos(a) * r, Math.sin(a) * r); paper.rotation.set(a, 0, 0); }
      okRing.visible = i === 9 && t >= 1;

      arrow.visible = !!wait && (i === 2 || i === 6);
      if (arrow.visible) { const s = (wait % 2.4) / 2.4, ccw = i === 2, sw = span(s, .1, .8) * 1.2 - .4; arrow.position.set(C.x, C.y + .0700, .040); arrow.scale.set(ccw ? -.38 : .38, .38, .38); arrow.rotation.set(0, 0, ccw ? sw : -sw); }

      tray.visible = kitOut;
      if (kitOut) {      // everything you need, laid out under the drive
        tray.position.copy(TRAY); key.position.set(TRAY.x - .09, TRAY.y + .014, TRAY.z + .05); key.rotation.set(-PI / 2, 0, -PI / 2);
        scraper.position.set(TRAY.x - .09, TRAY.y + .014, TRAY.z + .01); scraper.rotation.set(-PI / 2, 0, -PI / 2);
        bottle.position.set(TRAY.x + .09, TRAY.y + .004, TRAY.z - .04); bottle.rotation.set(0, 0, 0); paper.position.set(TRAY.x + .09, TRAY.y + .012, TRAY.z + .03); paper.rotation.set(0, .4, 0);
        newRing.forEach(g => g.position.set(C.x, C.y, 0));
      }
      return 0;
    }
  };
}
