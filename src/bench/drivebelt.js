/* Drive belt change: the props, and where everything is at any moment.
   Same rules as oilchange.js: pose(step, t) depends on nothing but the step and t.
   Seen from the front (-x). The alternator swings on bolt A; bolt B slides in the strap held by bolt C. */
import {span, mix} from "./stage.js";
import {createProps} from "./props.js";

export function beltChange(T, kit) {
  const P = createProps(T, kit), {props, MARK} = P, {add, rbox, groups, OJ, TAGS, pulleys, pitchRadius} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, PX = -.37;
  const A = V(...OJ.boltA.bp), B = V(...OJ.boltB.bp), C = V(...OJ.boltC.bp), IN = -.19;       // IN: how far the alternator swings towards the engine
  const swing = (p, a, about) => { const y = p.y - about.y, z = p.z - about.z, c = Math.cos(a), s = Math.sin(a); return V(p.x, about.y + y * c - z * s, about.z + y * s + z * c); };
  const [CRANK, PUMP, ALT] = pulleys.map(([, y, z, r]) => ({y, z, r: pitchRadius(r)}));

  /* the line of the belt round the pulleys, as [y, z] points: alternator swung by a, the middle of the top run pressed in by d.
     A belt does not change length, so what the pulleys no longer take up hangs in the two runs at the alternator. */
  function line(a, d, length) {
    const c = swing(V(0, ALT.y, ALT.z), a, A), pts = [];
    for (const p of [CRANK, PUMP, {y: c.y, z: c.z, r: ALT.r}]) for (let i = 0; i < 72; i++) { const t = i / 72 * PI * 2; pts.push([p.z + p.r * Math.sin(t), p.y + p.r * Math.cos(t)]); }
    pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const turn = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), half = l => { const h = []; for (const p of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const hull = [...half(pts), ...half(pts.slice().reverse())], n = hull.length, len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const total = hull.reduce((s, p, i) => s + len(p, hull[(i + 1) % n]), 0), spare = length ? Math.max(0, length - total) : 0, out = [];
    hull.forEach((p, i) => {
      const q = hull[(i + 1) % n], l = len(p, q); out.push(p); if (l < .05) return;
      const mz = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, top = mz > .02 && my > .36, low = mz > .02 && !top, sag = (top || low) ? Math.sqrt(3 * l * spare / 2 / 8) : 0;
      const nz = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l;        // across the run, pointing in
      for (let k = 1; k < 24; k++) { const u = k / 24, w = 4 * u * (1 - u), tent = 1 - Math.abs(2 * u - 1); out.push([mix(p[0], q[0], u) + (top ? nz * d * tent : 0), mix(p[1], q[1], u) - sag * w + (top ? ny * d * tent : 0)]); }
    });
    out.total = total; return out;
  }
  const LENGTH = line(0, 0).total;
  function band(tone) {
    const m = add(props, new T.BufferGeometry(), tone); m.scale.x = 3.2; let was = "";
    return {m, set(a, d) {
      const key = a.toFixed(4) + "/" + d.toFixed(4); if (key === was) return; was = key;
      const pts = line(a, d, LENGTH), path = new T.CurvePath(), v = pts.map(p => V(0, p[1], p[0]));
      v.forEach((p, i) => path.add(new T.LineCurve3(p, v[(i + 1) % v.length])));
      m.geometry.dispose(); m.geometry = new T.TubeGeometry(path, 260, .0045, 10, true);
    }};
  }
  const old = band({c: "#4a4036", r: .95, m: 0, f: "plain"}), neu = band({c: "#1c2125", r: .7, m: 0, f: "rubber"});

  /* cracks in the old belt, on the edge that faces you */
  const cracks = [];
  { const l = line(0, 0), run = l.filter(p => p[0] > .03 && p[1] > .40 && p[0] < .23), pick = [.12, .22, .30, .46, .55, .72, .84].map(u => run[Math.floor(u * run.length)]);
    pick.forEach((p, k) => { const m = add(props, rbox(.0030, .0092, .0018 + .0006 * (k % 3), .0004), {c: "#15110d", r: 1, m: 0, f: "plain"}, [PX - .0136, p[1], p[0]], [.52 + .25 * ((k % 3) - 1), 0, 0]); cracks.push(m); }); }

  const spanner = P.spanner(.0098), rag = P.rag(), push = P.arrow(.085), press = P.arrow(.075);
  const ruler = P.plate("3 to 4 mm", .066, .020, {px: 40}); ruler.rotation.y = -PI / 2; props.add(ruler);
  P.watch([old.m], 1, 4); P.watch([neu.m], 9, 10);
  const top = (() => { const l = line(0, 0), e = l.filter(p => p[0] > .04 && p[1] > .38); return e[Math.floor(e.length * .5)]; })(), INWARD = V(0, -.86, -.51).normalize();

  const FRONT = [-1, .10, .20];
  const ALL = {look: [-.36, .335, .075], dir: FRONT, w: .66, h: .56}, NEAR = {look: [-.36, .37, .165], dir: [-1, .10, .10], w: .36, h: .30};
  const SHOTS = [ALL, {look: [-.36, .43, .12], dir: [-1, .12, .10], w: .36, h: .30}, NEAR, {look: [-.36, .37, .165], dir: FRONT, w: .54, h: .44}, {look: [-.40, .325, .075], dir: FRONT, w: .74, h: .62},
    {look: [-.36, .335, .08], dir: FRONT, w: .58, h: .52}, {look: [-.40, .325, .075], dir: FRONT, w: .74, h: .62}, {look: [-.36, .37, .165], dir: FRONT, w: .54, h: .44}, NEAR, {look: [-.36, .42, .14], dir: [-1, .10, .06], w: .38, h: .32}, ALL];
  const KITSHOT = {look: [-.14, .22, .02], dir: [-1, .30, .42], w: 1.42, h: 1.10}, N = SHOTS.length;
  const RIGHT = ["alternator", "altstrap", "boltA", "boltB", "boltC"], WHEELS = ["crankpulley", "circpump", "alternator"];
  let still = [];       // the bracket is cast with the alternator in the model, but it is bolted to the block and must not swing

  function alternator(a) {
    const g = groups.alternator, o = V(0, 0, 0).sub(A); g.rotation.x = a; g.position.copy(swing(V(0, 0, 0), a, A));
    for (const m of still) { m.rotation.x = -a; m.position.copy(swing(V(0, 0, 0), -a, A)); }
    const b = swing(B, a, A), s = groups.altstrap, ang = Math.atan2(b.z - C.z, b.y - C.y) - Math.atan2(B.z - C.z, B.y - C.y);
    s.rotation.x = ang; s.position.copy(swing(V(0, 0, 0), ang, C));
    return b;
  }
  const bolts = ["boltA", "boltB", "boltC"], turnBolts = [0, 1, 2], tightBolts = [1, 2, 0];

  return {
    props,
    enter() {
      groups.belt.visible = false;
      still = groups.alternator.children.filter(o => o.isMesh && o.userData.c === "#217d69" && (o.userData.fixed || o.position.lengthSq() < 1e-9));
      still.forEach(o => { o.userData.fixed = true; });
    },
    leave() {
      alternator(0); groups.belt.visible = true; TAGS.forEach(t => { t.visible = false; });
      for (const k of bolts) { const o = OJ[k]; o.x = o.tx = 0; o.g.position.fromArray(o.bp); }
    },
    focus: i => i < 0 || i >= N ? "all" : i === 2 || i === 8 ? RIGHT : i === 3 || i === 7 ? RIGHT : WHEELS,
    shot: i => i < 0 || i >= N ? KITSHOT : SHOTS[i],
    hot: i => i === 2 || i === 8 ? V(A.x - .02, A.y, A.z) : i === 3 || i === 7 ? V(-.385, .36, .235) : i === 5 || i === 6 ? V(-.385, CRANK.y + .03, CRANK.z + .02) : V(PX - .014, top[1], top[0]),
    read(i, t) {
      if (i === 0) return {label: "Engine", text: t < .5 ? "Running" : "Stopped, key out"};
      if (i === 1 && t > .3) return {label: "Belt", text: "Cracked: replace it"};
      if (i === 2 || i === 8) { const n = Math.min(3, Math.floor(t * 3.15)), names = (i === 2 ? ["A", "B", "C"] : ["B", "C", "A"]).slice(0, n); return {label: i === 2 ? "Loose" : "Tight", text: names.join(", ") || "None yet", u: span(t, 0, .96)}; }
      if (i === 3) return {label: "Belt", text: t < .25 ? "Tight" : "Slack"};
      if (i === 7) return {label: "Play in the belt", text: t < .97 ? Math.round(mix(18, 4, span(t, .1, .92))) + " mm" : "3 to 4 mm", u: mix(1, .2, span(t, .1, .92))};
      if (i === 9) return t > .25 ? {label: "Play in the belt", text: "3 to 4 mm"} : null;
      if (i === 10) return t < .55 ? {label: "Engine", text: "Warming up"} : t < .68 ? {label: "Engine", text: "Stopped, still warm"} : {label: "Play in the belt", text: "3 to 4 mm"};
      return null;
    },
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0, kitOut = i < 0, done = i >= N;
      P.pulse(i, wait);
      const a = IN * span(at(3), .12, .90) * (1 - span(at(7), .10, .92)), b = alternator(a);

      /* bolts A, B and C: backed off a few turns, never taken out */
      TAGS.forEach(g => { g.visible = i === 2 || i === 3 || i === 7 || i === 8; });
      let busy = null;
      bolts.forEach((k, n) => {
        const un = span(at(2), n / 3 * .96 + .02, (n + .85) / 3 * .96), m = tightBolts.indexOf(n), tight = span(at(8), m / 3 * .96 + .02, (m + .85) / 3 * .96), o = OJ[k], out = .0055 * un * (1 - tight);
        o.x = o.tx = out; const p = k === "boltB" ? b : V(...o.bp); o.g.position.set(p.x - out, p.y, p.z);
        if (i === 2 && un > .001 && un < .999) busy = [o.g.position, -1.4 * un, n]; if (i === 8 && tight > .001 && tight < .999) busy = [o.g.position, 1.4 * tight, n];
      });
      spanner.visible = !!busy || kitOut;
      if (busy) { spanner.position.copy(busy[0]); spanner.position.x -= .0165; spanner.rotation.set([2.2, 1.1, -.9][busy[2]] + busy[1] - Math.sign(busy[1]) * .7, 0, 0); }

      /* pushing and pulling the alternator */
      push.visible = i === 3 && (wait || t > 0 && t < .95) || i === 7 && (wait || t > 0 && t < .95);
      if (push.visible) { const c = swing(V(-.41, ALT.y, ALT.z), a, A), dir = i === 3 ? -1 : 1, nod = wait ? .012 * (.5 + .5 * Math.sin(wait * 4)) : 0; push.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, 0, dir)); push.position.set(-.425, c.y, c.z + (i === 3 ? .058 + nod : .125 + nod)); }

      /* old belt off, new belt on */
      const p4 = at(4), p6 = at(6), loose = span(p4, .06, .50), away = span(p4, .50, 1), come = span(p6, 0, .46), seat = span(p6, .46, .92);
      const thumb = i === 9 ? span(t, .15, .45) * (1 - .0 * t) : i === 10 ? span(t, .70, .88) : 0, d = .0085 * thumb;
      old.m.visible = i >= 0 && i <= 4 && away < 1; old.set(i <= 4 ? a : 0, 0);
      old.m.position.set(PX - .075 * loose - .06 * away, -.16 * away, -.42 * away); old.m.rotation.set(0, .5 * away, 0);
      neu.m.visible = i >= 6 || kitOut; neu.set(i >= 6 ? (i === 6 ? IN : a) : 0, i === 9 || i === 10 ? d : 0);
      neu.m.position.set(PX - .13 * (1 - come) - .075 * (1 - seat), -.10 * (1 - come), .34 * (1 - come)); neu.m.rotation.set(0, -.5 * (1 - come), 0);
      cracks.forEach((m, k) => { const hit = i === 1 && t > .12 + k * .1; m.visible = i >= 0 && i <= 2; m.material.color.copy(kit.lin(hit ? "#e2341f" : "#15110d")); m.material.emissive.copy(kit.lin(hit ? "#e2341f" : "#000000")); m.material.emissiveIntensity = hit ? .8 : 0; });

      /* wiping: once round each pulley */
      const p5 = at(5), n5 = Math.min(2, Math.floor(p5 * 3)), u5 = p5 * 3 - n5; rag.visible = i === 5 && t > 0 && t < 1 || kitOut;
      if (i === 5) { const c5 = swing(V(0, ALT.y, ALT.z), a, A), w = [CRANK, PUMP, {y: c5.y, z: c5.z, r: ALT.r}][n5], q = -.6 + span(u5, .04, .94) * 5.2; rag.scale.setScalar(.62); rag.position.set(-.392, w.y + Math.cos(q) * w.r, w.z + Math.sin(q) * w.r); rag.rotation.set(0, PI / 2 + PI, 0); }

      /* pressing the belt */
      press.visible = i === 9 || i === 10 && t > .66; ruler.visible = i === 9 && t > .3 || i === 10 && t > .84;
      if (press.visible) { const nod = i === 9 && wait ? .008 * (.5 + .5 * Math.sin(wait * 4)) : 0; press.quaternion.setFromUnitVectors(V(0, 1, 0), INWARD); press.position.set(PX, top[1], top[0]).addScaledVector(INWARD, d - .006 - nod - .02 * (1 - Math.min(1, thumb * 3))); }
      ruler.position.set(-.41, top[1] + .072, top[0] + .092);

      if (kitOut) {      // everything you need, laid out in front of the engine
        neu.m.position.set(-.50, -.20, -.34); neu.m.rotation.set(0, 0, 0); neu.m.visible = true; groups.belt.visible = true;
        spanner.position.set(-.62, -.02, .12); spanner.rotation.set(-1.2, 0, 0); rag.scale.setScalar(1); rag.position.set(-.60, .0, .32); rag.rotation.set(0, PI / 2 + PI, .3);
      } else groups.belt.visible = false;
      return i === 0 && t < .42 || i === 10 && t > .04 && t < .54 ? 34 : 0;
    }
  };
}
