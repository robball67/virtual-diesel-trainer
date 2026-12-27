/* Sea water pump impeller: the props, and where everything is at any moment.
   Same rules as oilchange.js: pose(step, t) depends on nothing but the step and t.
   The pump opens forward, so "out" is -x. Seen from the front, clockwise is a positive turn about x. */
import {span, mix} from "./stage.js";
import {createProps} from "./props.js";

export function impellerChange(T, kit) {
  const P = createProps(T, kit), {props, grp, MARK, STEEL, BLACK, TOOL} = P, {add, cyl, lathe, rbox, OJ, PUMP, LEV} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, AX = [0, 0, PI / 2];
  const C = V(-.352, .215, -.16), HX = C.x - .0093;          // middle of the housing; where the impeller sits along it
  const COCK = V(.50, .238, .145), BRASS = {c: "#c49b3f", r: .35, m: .8, f: "bronze"};
  const GLYC = {c: "#9fd4ee", r: .05, m: 0, f: "plain"}, WATER = {c: "#7fb9d6", r: .08, m: 0, f: "plain"};
  const at0 = () => { const g = grp(); g.position.copy(C); return g; };

  /* inside of the housing: a flat back, the shaft end, and the cam at the bottom that squeezes the vanes */
  const house = at0();
  add(house, cyl(.0430, .002), kit.ALU, [.0050, 0, 0], AX);
  add(house, cyl(.0078, .020), STEEL, [-.0055, 0, 0], AX);
  add(house, lathe([[.0432, -.0229], [.0498, -.0229]], 56), kit.ALU, null, AX, {ds: true});
  { const s = new T.Shape(), n = 28, wall = a => .0430 - .0085 * Math.pow(Math.cos(a / .62 * PI / 2), 2);
    for (let i = 0; i <= n; i++) { const a = mix(-.62, .62, i / n); s[i ? "lineTo" : "moveTo"](Math.sin(a) * .0436, -Math.cos(a) * .0436); }
    for (let i = n; i >= 0; i--) { const a = mix(-.62, .62, i / n), r = wall(a); s.lineTo(Math.sin(a) * r, -Math.cos(a) * r); }
    add(house, new T.ExtrudeGeometry(s, {depth: .0262, bevelEnabled: false}), BRASS, [-.0222, 0, 0], [0, PI / 2, 0], {ds: true}); }
  const RIM = .0465, holes = [];
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; holes.push(V(-.0232, RIM * Math.cos(a), RIM * Math.sin(a))); add(house, cyl(.0024, .001), BLACK, holes[k].toArray(), AX); }

  /* a rubber impeller: twelve vanes with round tips. The tips trail behind as it turns clockwise. */
  const vaneGeo = (() => {
    const s = new T.Shape(), n = 14, L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, r = mix(.0140, .0392, u), a = -.36 * Math.pow(u, 1.6), w = mix(.0024, .0015, u);
      const x = Math.sin(a) * r, y = Math.cos(a) * r; L.push([x - w * Math.cos(a), y + w * Math.sin(a)]); R.push([x + w * Math.cos(a), y - w * Math.sin(a)]);
    }
    /* the shape is drawn as seen from the front (right = +z), then turned to run along x: that mirrors it, so draw it mirrored */
    const all = [...L, ...R.reverse()].map(p => [-p[0], p[1]]); all.forEach((p, i) => s[i ? "lineTo" : "moveTo"](p[0], p[1]));
    return new T.ExtrudeGeometry(s, {depth: .024, bevelEnabled: false, curveSegments: 1}).translate(0, 0, -.012).rotateY(PI / 2);
  })();
  function impeller(tone, lost = []) {
    const g = at0(), vanes = [], N = 12;
    add(g, cyl(.0168, .0250), tone, null, AX); add(g, cyl(.0100, .0262), BRASS, null, AX); add(g, new T.CylinderGeometry(.0058, .0058, .0268, 6), BLACK, null, AX);
    for (let k = 0; k < N; k++) {
      const v = grp(g); v.userData.k = k; vanes.push(v);
      if (lost.includes(k)) { v.userData.stub = add(v, rbox(.024, .0085, .0042, .0009), {c: "#c23b22", r: .7, m: 0, f: "plain"}, [0, .0195, 0], [.12, 0, 0]); continue; }
      add(v, vaneGeo, tone); add(v, cyl(.0029, .024), tone, [0, .0392 * Math.cos(.36), -.0392 * Math.sin(.36)], AX);
    }
    /* turned by a, and how far it is inside the housing (1 = home): the cam folds the vanes that pass it */
    const turn = (a, home) => vanes.forEach((v, k) => {
      let f = k / N * PI * 2, d = ((f + a - PI - .15) % (PI * 2) + PI * 3) % (PI * 2) - PI, c = Math.abs(d) < .85 ? Math.pow(Math.cos(d / .85 * PI / 2), 2) : 0;
      c *= home; v.rotation.x = f - .30 * c; v.scale.y = 1 - .20 * c;
    });
    turn(0, 0);
    return {g, vanes, turn};
  }
  const old = impeller({c: "#6b5444", r: .85, m: 0, f: "plain"}, [3, 4]), neu = impeller({c: "#2b4a5e", r: .6, m: 0, f: "plain"});

  const plateOf = () => { const g = at0(); add(g, cyl(.0520, .0060), kit.ALU, null, AX); for (let k = 0; k < 6; k++) add(g, cyl(.0030, .0064), BLACK, [0, holes[k].y, holes[k].z], AX); return g; };
  const cover = plateOf();
  const ringOf = tone => { const g = at0(); add(g, lathe([[.0436, -.0007], [.0510, -.0007], [.0510, .0007], [.0436, .0007], [.0436, -.0007]], 56), tone, null, AX, {ds: true}); for (let k = 0; k < 6; k++) add(g, cyl(.0026, .0018), BLACK, [0, holes[k].y, holes[k].z], AX); return g; };
  const gOld = ringOf({c: "#a08d69", r: .95, m: 0, f: "plain"}), gNew = ringOf({c: "#3f9a63", r: .8, m: 0, f: "plain"});
  const bolts = holes.map(() => { const g = grp(); add(g, new T.CylinderGeometry(.0054, .0054, .0060, 6), STEEL, [-.003, 0, 0], AX); add(g, cyl(.0066, .0012), STEEL, [-.0004, 0, 0], AX); add(g, cyl(.0024, .015), STEEL, [.0075, 0, 0], AX); return g; });

  /* a tray under the pump for what comes off */
  const tray = grp(), TRAY = V(-.475, .062, -.165);
  add(tray, rbox(.150, .006, .300, .003), {c: "#46525a", r: .6, m: .1, f: "plain"});
  for (const [w, d, x, z] of [[.150, .006, 0, .149], [.150, .006, 0, -.149], [.006, .300, .073, 0], [.006, .300, -.073, 0]]) add(tray, rbox(w, .016, d, .002), {c: "#46525a", r: .6, m: .1, f: "plain"}, [x, .006, z]);
  tray.position.copy(TRAY);
  const boltRest = k => V(TRAY.x - .042 + .020 * (k % 2), TRAY.y + .0092, TRAY.z - .125 + .018 * k);

  const spanner = P.spanner(.0056);
  const rag = P.rag(), arrow = P.turnArrow(), okRing = P.okRing(.055, [C.x - .030, C.y, C.z], [0, PI / 2, 0]);
  const drip = P.glass(add(props, new T.CylinderGeometry(.0030, .0042, 1, 12), WATER), .75);
  /* pliers on the hub */
  const grip = grp();
  for (const s of [1, -1]) {
    add(grip, rbox(.030, .010, .006, .002), TOOL, [-.004, 0, s * .0215]); add(grip, rbox(.036, .012, .008, .003), TOOL, [-.032, 0, s * .0150], [0, s * .42, 0]);
    add(grip, rbox(.120, .013, .009, .004), TOOL, [-.106, 0, -s * .018], [0, s * .24, 0]); add(grip, rbox(.075, .015, .011, .005), BLACK, [-.135, 0, -s * .025], [0, s * .24, 0]);
  }
  add(grip, cyl(.0075, .016), STEEL, [-.050, 0, 0]);
  /* glycerin: a wet film that follows the brush round the housing */
  const NF = 72, filmGeo = new T.CylinderGeometry(.0424, .0424, .0262, NF, 1, true), film = P.glass(add(house, filmGeo, GLYC, [-.0092, 0, 0], AX, {ds: true}), .62);
  const brush = grp(); add(brush, rbox(.024, .017, .007, .002), {c: "#e8dcc0", r: .9, m: 0, f: "plain"}, [0, 0, 0]); add(brush, rbox(.014, .019, .009, .002), STEEL, [-.018, 0, 0]); add(brush, rbox(.090, .012, .008, .003), {c: "#b77a3d", r: .6, m: 0, f: "plain"}, [-.068, 0, 0]);
  const bottle = grp(); add(bottle, lathe([[0, 0], [.024, 0], [.025, .004], [.025, .062], [.011, .076], [.011, .086], [0, .086]], 40), {c: "#dff1f8", r: .15, m: 0, f: "plain"}); add(bottle, cyl(.013, .016), TOOL, [0, .092, 0]);
  { const l = P.plate("GLYCERIN", .040, .013, {px: 38}); l.position.set(0, .034, -.0256); bottle.add(l); }

  P.watch(old.g, 3, 4, 5); P.watch(neu.g, 7); P.watch(cover, 2); P.watch(bolts, 1, 9); P.watch(house, 6, 8);

  const OUT = V(-1, 0, 0), FRONT = [-1, .22, -.42];
  const HELD = V(-.50, .245, -.21);
  const SHOTS = [
    {look: [.51, .20, .15], dir: [.10, .80, .62], w: .46, h: .36},
    {look: [-.38, .18, -.16], dir: FRONT, w: .42, h: .34},
    {look: [-.40, .17, -.16], dir: FRONT, w: .42, h: .36},
    {look: [C.x, C.y, C.z], dir: [-1, .10, -.22], w: .19, h: .17},
    {look: [-.41, .19, -.17], dir: FRONT, w: .40, h: .34},
    {look: [HELD.x, HELD.y, HELD.z], dir: [-1, .16, -.40], w: .18, h: .16},
    {look: [-.36, .195, -.175], dir: [-1, .14, -.42], w: .24, h: .22},
    {look: [-.39, .21, -.165], dir: [-1, .16, -.50], w: .30, h: .25},
    {look: [-.39, .21, -.165], dir: [-1, .16, -.62], w: .32, h: .27},
    {look: [-.38, .21, -.16], dir: FRONT, w: .30, h: .26},
    {look: [.51, .20, .15], dir: [.10, .80, .62], w: .46, h: .36},
    {look: [-.36, .20, -.15], dir: FRONT, w: .36, h: .30}
  ], KITSHOT = {look: [-.14, .22, -.03], dir: [-1, .34, -.62], w: 1.42, h: 1.14}, N = SHOTS.length;
  const star = [0, 3, 1, 4, 2, 5];         // side to side
  const lay = (g, p, u) => { g.position.lerp(p, u); g.rotation.set(0, 0, PI / 2 * u); };

  return {
    props,
    enter() {}, leave() { LEV.rotation.y = 0; for (const k in PUMP) PUMP[k].g.visible = PUMP[k].s > .02; },
    focus: i => i < 0 || i >= N ? "all" : i === 0 || i === 10 ? ["seacock", "rawhose"] : i === 11 ? ["rawpump", "rawhose"] : ["rawpump"],
    ghost: i => i === 0 || i === 10 ? {exhaust: .9} : {},
    shot: i => i < 0 || i >= N ? KITSHOT : SHOTS[i],
    hot: i => i === 0 || i === 10 ? COCK.clone().add(V(0, .01, i ? .02 : .06)) : i === 1 || i === 9 ? V(C.x - .035, C.y + .0465, C.z) : i === 3 ? V(C.x - .02, C.y + .030, C.z + .010) : i === 5 ? HELD.clone().add(V(-.02, .018, -.01)) : i === 6 ? V(C.x - .02, C.y + .043, C.z) : i === 7 ? HELD.clone().add(V(.02, .0, -.02)) : i === 8 ? V(C.x - .023, C.y + .035, C.z - .03) : V(C.x - .034, C.y + .010, C.z),
    read(i, t) {
      if (i === 0) return {label: "Sea cock", text: t < .8 ? "Closing" : "Closed"};
      if (i === 10) return {label: "Sea cock", text: t < .8 ? "Opening" : "Open"};
      if (i === 1) return {label: "Bolts out", text: Math.min(6, Math.floor(t * 6.4)) + " of 6", u: t};
      if (i === 5 && t > .75) return {label: "Missing vanes", text: "2 of 12"};
      if (i === 9) return t < .30 ? {label: "By hand", text: "All in first"} : {label: "Bolts at 6 Nm", text: Math.min(6, Math.floor((t - .30) / .68 * 6.1)) + " of 6", u: span(t, .30, .98)};
      return null;
    },
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0, kitOut = i < 0, done = i >= N;
      P.pulse(i, wait);
      for (const k in PUMP) PUMP[k].g.visible = false;
      const shut = span(at(0), .15, .82) * (1 - span(at(10), .15, .82));
      LEV.rotation.y = -shut * PI / 2;

      /* cover bolts: out one by one to the tray, back in by hand, then tightened from side to side */
      const p1 = at(1), p2 = at(2), p8 = at(8), p9 = at(9), work = i >= 1 && i <= 9;
      house.visible = i >= 2 && i <= 8; tray.visible = work || kitOut; tray.position.copy(TRAY);
      let busy = -1;
      bolts.forEach((b, k) => {
        const o = star.indexOf(k), u0 = o / 6 * .94, off = i <= 1 ? p1 : 1, un = span(off, u0, u0 + .11), go = span(off, u0 + .10, u0 + .17), back = span(p9, .02 * o, .02 * o + .16);
        const tight = span(p9, .30 + o / 6 * .68, .30 + (o + .85) / 6 * .68);
        if (i === 1 && t > u0 && t < u0 + .13 || i === 9 && p9 > .30 && tight > 0 && tight < 1) busy = k;
        const seatX = C.x - .0302 - .014 * un * (1 - back) - .0012 * back * (1 - tight), rest = boltRest(k);
        b.position.set(seatX, C.y + holes[k].y, C.z + holes[k].z);
        const down = go * (1 - back); if (down > 0) { b.position.lerp(rest, down); b.position.x -= .05 * Math.sin(down * PI); }
        b.rotation.set((-un * (1 - back) * 5 + back * 5 + tight * .9), 0, down * PI / 2);
        b.visible = true;
      });
      spanner.visible = busy >= 0 || kitOut;
      if (busy >= 0) { const o = star.indexOf(busy), u = i === 1 ? span(t, o / 6 * .94, o / 6 * .94 + .11) : span(t, .30 + o / 6 * .68, .30 + (o + .85) / 6 * .68); spanner.position.copy(bolts[busy].position); spanner.position.x -= .003; spanner.rotation.set((i === 1 ? .5 - 1.0 * u : -.5 + .9 * u), 0, 0); }

      /* cover and gaskets */
      const offC = span(p2, .06, .38), layC = span(p2, .40, .66), backC = span(p8, .46, .92), gOff = span(p2, .56, .72), gLay = span(p2, .72, .96);
      const restC = V(TRAY.x + .012, TRAY.y + .008, TRAY.z + .080), restG = V(TRAY.x + .012, TRAY.y + .013, TRAY.z + .080);
      cover.position.set(C.x - .0272 - .070 * offC, C.y, C.z); cover.rotation.set(0, 0, 0); lay(cover, restC, layC);
      if (backC > 0) { cover.position.lerp(V(C.x - .0272 - .05 * (1 - span(p8, .74, .92)), C.y, C.z), backC); cover.rotation.z = PI / 2 * (1 - backC); }
      gOld.visible = i <= 5 && !kitOut; gOld.position.set(C.x - .0236 - .045 * gOff, C.y, C.z); gOld.rotation.set(0, 0, 0); lay(gOld, restG, gLay);
      const gIn = span(p8, .02, .40); gNew.visible = i >= 8 && !done || kitOut; gNew.position.set(C.x - .0236 - .09 * (1 - gIn), C.y, C.z - .05 * (1 - gIn)); gNew.rotation.set(0, 0, 0);

      /* the last of the water runs out */
      const wet = i === 2 ? span(p2, .10, .18) * (1 - span(p2, .62, .90)) : 0;
      drip.visible = wet > .03; drip.scale.set(wet, .105, wet); drip.position.set(C.x - .030, C.y - .045 - .0525, C.z);
      rag.visible = i >= 1 && i <= 5; rag.position.set(-.375, .082, -.165); rag.rotation.set(PI / 2 - .12, 0, .3); rag.scale.setScalar(1.25);

      /* old impeller */
      const p4 = at(4), p5 = at(5), pull = span(p4, .24, .74), away = span(p4, .80, 1), see = i === 3 ? span(t, .1, .9) : 0;
      old.g.visible = i >= 0 && i <= 5; old.g.position.set(HX - .076 * pull, C.y, C.z); old.g.position.lerp(HELD, away);
      const a3 = 1.6 * see, wig = .35 * Math.sin(pull * PI * 5) * (1 - away);
      old.g.rotation.set(a3 + (i > 3 ? 1.6 : 0) + wig, 0, 0); old.turn(old.g.rotation.x, 1 - span(pull, .1, .5));
      if (i === 5) old.g.rotation.set(1.6 + p5 * PI * 1.0, -.50 * Math.sin(p5 * PI), .28 * Math.sin(p5 * PI));
      old.vanes.forEach(v => { if (v.userData.stub) { const m = v.userData.stub.material, hit = i === 5 && t > .7; m.color.copy(kit.lin(hit ? "#e2341f" : "#6b5444")); m.emissive.copy(kit.lin(hit ? "#e2341f" : "#000000")); m.emissiveIntensity = hit ? .7 : 0; } });
      grip.visible = i === 4 && t > 0 && t < .86; const near = span(p4, .02, .20);
      grip.position.set(old.g.position.x - .012 - .10 * (1 - near), old.g.position.y, old.g.position.z); grip.rotation.set(wig, 0, 0);

      /* glycerin */
      const p6 = at(6), round = span(p6, .08, .94);
      film.visible = i >= 6 && i <= 8 && round > .01; filmGeo.setDrawRange(0, Math.floor(NF * round) * 6);
      brush.visible = i === 6 && t > 0 && t < 1 || kitOut;
      { const a = round * PI * 2; brush.position.set(C.x - .010 - .07 * (1 - span(p6, 0, .08)) - .07 * span(p6, .94, 1), C.y + Math.sin(a) * .036, C.z + Math.cos(a) * .036); brush.rotation.set(0, 0, 0); brush.rotation.x = -a; }
      bottle.visible = i === 6 || kitOut; bottle.position.set(-.40, .082, -.245);

      /* new impeller: turns clockwise as it goes in */
      const p7 = at(7), bring = span(p7, 0, .24), into = span(p7, .26, .92), a7 = into * PI * 1.8;
      neu.g.visible = i >= 7 && !done || kitOut;
      neu.g.position.copy(HELD).lerp(V(HX - .040, C.y, C.z), bring); if (into > 0) neu.g.position.set(HX - .040 * (1 - into), C.y, C.z);
      neu.g.rotation.set(a7, 0, 0); neu.turn(a7, span(into, .25, .8));

      arrow.visible = !!wait && i === 7 || i === 3 && t > 0;
      if (arrow.visible) { const s = i === 3 ? see : (wait % 2.4) / 2.4; arrow.scale.setScalar(i === 3 ? .72 : .78); arrow.position.set(i === 3 ? C.x - .034 : HELD.x - .02, i === 3 ? C.y : HELD.y, i === 3 ? C.z : HELD.z); arrow.rotation.set(0, -PI / 2, 0); arrow.rotateZ(i === 3 ? .4 - 1.6 * s : .4 - 1.2 * span(s, .1, .8)); }

      okRing.visible = i === 11 && t > .4; okRing.scale.setScalar(1 + .05 * Math.sin(t * 24) * (t < 1 ? 1 : 0));

      if (kitOut) {      // everything you need, laid out in front of the pump
        tray.position.set(-.62, .02, -.20); neu.g.position.set(-.60, .075, -.26); neu.g.rotation.set(0, 0, .25);
        gNew.position.set(-.62, .029, -.13); gNew.rotation.set(0, 0, PI / 2); brush.position.set(-.55, .05, -.40); brush.rotation.set(0, 1.2, 0); bottle.position.set(-.62, .02, -.44); spanner.position.set(-.64, .03, .02); spanner.rotation.set(0, 0, PI / 2);
      }
      return i === 11 && t > .05 && t < .95 ? 34 : 0;
    }
  };
}
