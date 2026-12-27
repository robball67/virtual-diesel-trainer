/* Oil and oil filter change: the props, and where everything is at any moment.
   pose(step, t) sets the whole scene from nothing but the step number and t (0 = before the action,
   1 = after it), so Back, Next and "show me again" always land in the right place.
   Axes in metres: +X aft, +Y up, -Z the filter side. Steps match src/data/oilchange.js. */
import {span, mix} from "./stage.js";

export function oilChange(T, kit) {
  const {add, cyl, lathe, rbox, tube, groups, OJ} = kit;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
  const props = new T.Group();
  const grp = (parent = props) => { const g = new T.Group(); parent.add(g); return g; };
  const GOLD = {c: "#c98a1e", r: .12, m: 0, f: "plain"}, DIRTY = {c: "#4a2d10", r: .15, m: 0, f: "plain"};
  const TOOL = {c: "#e9b824", r: .42, m: .05, f: "plain"}, STEEL = kit.STEEL, BLACK = kit.BLACK, RUBBER = kit.RUBBER;
  const MARK = {c: "#d9531e", r: .5, m: 0, f: "plain"};

  /* where things are on the engine */
  const F = V(.02, .20, -.1815);           // middle of the filter's contact face
  const PIPE = V(.172, .262, -.174);       // top of the drain pipe
  const FILL = V(-.158, .632, -.026);      // oil filler
  const DIP = V(-.06, .50, -.2);           // dipstick handle

  /* ---- a spin-on filter: open end at z = 0, facing the engine; closed end at z = -.112 ---- */
  function filter(can, worn) {
    const g = grp(), back = [-PI / 2, 0, 0], flat = [PI / 2, 0, 0];
    add(g, lathe([[.0435, .001], [.0505, .001], [.0515, .003], [.0515, .007], [.0475, .010], [.0465, .013], [.0465, .090], [.0435, .101], [.034, .108], [0, .110]], 56), can, null, back);
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; add(g, rbox(.0042, .0042, .026, .0018), can, [Math.sin(a) * .0462, Math.cos(a) * .0462, -.088], [0, 0, -a]); }
    add(g, new T.CylinderGeometry(.0469, .0469, .018, 56), kit.BLUE, [0, 0, -.044], flat);
    /* the open end: steel plate, ring of oil holes, threaded hole, rubber gasket */
    add(g, cyl(.0437, .002), STEEL, [0, 0, -.0008], flat);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; add(g, cyl(.0046, .0008), BLACK, [Math.sin(a) * .0245, Math.cos(a) * .0245, .0006], flat); }
    add(g, cyl(.0112, .0009), BLACK, [0, 0, .0007], flat);
    add(g, new T.TorusGeometry(.0122, .0014, 8, 28), STEEL, [0, 0, .0008]);
    const seal = add(g, new T.TorusGeometry(.0405, .0036, 12, 64), worn ? {c: "#3a332c", r: .7, m: 0, f: "plain"} : RUBBER, [0, 0, .0016]);
    return {g, seal};
  }
  const old = filter({c: "#c9c3b2", r: .55, m: .05, f: "plain"}, true), neu = filter({c: "#f4f6f7", r: .28, m: .04, f: "plain"}, false);
  /* a paint mark, so half a turn can be seen */
  add(neu.g, rbox(.007, .036, .003, .001), MARK, [0, .024, -.1088]);
  add(neu.g, rbox(.007, .003, .030, .001), MARK, [0, .0466, -.077]);
  /* the oil film grows round the gasket as you spread it */
  const FILMN = 72, film = add(neu.g, new T.TorusGeometry(.0405, .0040, 12, FILMN), GOLD, [0, 0, .0018]), filmRows = 12, filmIdx = film.geometry.index;
  { const src = Array.from(filmIdx.array), out = []; for (let i = 0; i < FILMN; i++) for (let j = 0; j < filmRows; j++) { const k = (j * FILMN + i) * 6; for (let q = 0; q < 6; q++) out.push(src[k + q]); } film.geometry.setIndex(out); }
  const drop = add(neu.g, new T.SphereGeometry(.0068, 18, 12), GOLD);

  /* ---- what is left on the engine: stud and contact face ---- */
  const seat = grp();
  add(seat, new T.CylinderGeometry(.056, .056, .006, 56), kit.ALU, [F.x, F.y, F.z + .003], [PI / 2, 0, 0]);
  add(seat, new T.TorusGeometry(.0335, .0012, 8, 48), STEEL, [F.x, F.y, F.z]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; add(seat, cyl(.005, .001), BLACK, [F.x + Math.sin(a) * .024, F.y + Math.cos(a) * .024, F.z - .0002], [PI / 2, 0, 0]); }
  add(seat, cyl(.0100, .030), STEEL, [F.x, F.y, F.z - .015], [PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) add(seat, new T.TorusGeometry(.0102, .0009, 6, 28), STEEL, [F.x, F.y, F.z - .006 - i * .0028]);
  /* old oil and grit on the contact face: a picture that the rag rubs out as it goes round */
  const DN = 256, smear = document.createElement("canvas"), pen = smear.getContext("2d"); smear.width = smear.height = DN;
  const smearTex = new T.CanvasTexture(smear); smearTex.encoding = T.sRGBEncoding;
  const dirt = new T.Mesh(new T.PlaneGeometry(.112, .112), new T.MeshStandardMaterial({map: smearTex, transparent: true, roughness: .25, metalness: 0, depthWrite: false}));
  dirt.position.set(F.x, F.y, F.z - .0006); dirt.rotation.y = PI; seat.add(dirt);
  let wiped = -1;
  function soil(u) {          // u = how much of the ring is clean, 0 to 1, clockwise from the top
    u = Math.round(u * 120) / 120; if (u === wiped) return; wiped = u;
    pen.globalCompositeOperation = "source-over"; pen.clearRect(0, 0, DN, DN);
    for (let i = 0; i < 260; i++) {
      const a = i * 2.399, r = 84 + 38 * (.5 + .5 * Math.sin(i * 12.9898)), s = 4 + 9 * Math.abs(Math.sin(i * 78.233));
      pen.fillStyle = i % 3 ? "rgba(46,29,11,.42)" : "rgba(20,14,8,.5)";
      pen.beginPath(); pen.ellipse(DN / 2 + Math.cos(a) * r, DN / 2 + Math.sin(a) * r, s * 1.7, s, a + 1.57, 0, 7); pen.fill();
    }
    pen.globalCompositeOperation = "destination-in"; pen.lineWidth = 46; pen.beginPath(); pen.arc(DN / 2, DN / 2, 103, 0, 7); pen.stroke();
    if (u > 0) { pen.globalCompositeOperation = "destination-out"; pen.lineWidth = 60; pen.beginPath(); pen.arc(DN / 2, DN / 2, 103, -PI / 2, -PI / 2 + u * PI * 2 + (u === 1 ? .1 : 0)); pen.stroke(); }
    smearTex.needsUpdate = true;
  }
  /* rag */
  const ragGeo = new T.PlaneGeometry(.085, .085, 18, 18);
  { const p = ragGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -.010 - .010 * Math.sin(x * 95 + 1) * Math.cos(y * 80) - 2.2 * (x * x + y * y) * (.6 + .4 * Math.sin(8 * Math.atan2(y, x)))); } ragGeo.computeVertexNormals(); }
  const rag = add(props, ragGeo, {c: "#d9e4ea", r: .95, m: 0, f: "plain"}, null, null, {ds: true});

  /* ---- filter pliers: a band round the filter and a long handle ---- */
  const pliers = grp();
  add(pliers, lathe([[.0482, -.009], [.0508, -.009], [.0508, .009], [.0482, .009], [.0482, -.009]], 56), TOOL, null, [PI / 2, 0, 0]);
  add(pliers, rbox(.020, .024, .020, .004), TOOL, [0, .058, 0]);
  add(pliers, rbox(.013, .19, .010, .004), TOOL, [0, .155, 0]);
  add(pliers, rbox(.018, .085, .015, .006), BLACK, [0, .215, 0]);

  /* ---- plastic bag, open towards the engine ---- */
  const bagGeo = lathe([[.066, .010], [.062, -.004], [.0585, -.03], [.060, -.07], [.0595, -.105], [.053, -.128], [.036, -.143], [.012, -.149], [0, -.150]].map(p => [p[0], -p[1]]), 64);
  { const p = bagGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .045 * Math.sin(a * 7 + y * 60) + .03 * Math.sin(a * 13 - y * 110); p.setX(i, x * k); p.setZ(i, z * k); } bagGeo.computeVertexNormals(); }
  const bag = grp(), bagSkin = add(bag, bagGeo, {c: "#a9d4ea", r: .16, m: 0, f: "plain"}, null, [-PI / 2, 0, 0], {ds: true});
  Object.assign(bagSkin.material, {opacity: .42, transparent: true, depthWrite: false}); bagSkin.castShadow = false;

  /* ---- hand pump: tip at the origin, barrel up the +y axis ---- */
  const pump = grp(), lean = V(.0, .80, -.60).normalize();
  add(pump, cyl(.0075, .05), BLACK, [0, .012, 0]); add(pump, cyl(.010, .03, .020), TOOL, [0, .050, 0]);
  add(pump, cyl(.021, .15), TOOL, [0, .138, 0]); add(pump, cyl(.0235, .012), BLACK, [0, .216, 0]);
  const rod = grp(pump); add(rod, cyl(.0045, .13), STEEL, [0, .175, 0]); add(rod, cyl(.0085, .085), BLACK, [0, .242, 0], [0, 0, PI / 2]);
  pump.quaternion.setFromUnitVectors(V(0, 1, 0), lean);
  const BUCKET = V(.40, -.10, -.40), hoseTop = V(-.021, .195, 0).applyQuaternion(pump.quaternion).add(PIPE);
  const hoseMat = {c: "#d9b13a", r: .4, m: 0, f: "plain"};
  const hose = grp(); add(hose, tube([[PIPE.x + .012, hoseTop.y, hoseTop.z], [PIPE.x + .06, hoseTop.y + .01, hoseTop.z - .012], [BUCKET.x - .06, .22, BUCKET.z + .02], [BUCKET.x - .02, .10, BUCKET.z], [BUCKET.x - .01, -.05, BUCKET.z]], .0062), hoseMat);
  const bucket = grp(); bucket.position.copy(BUCKET);
  const pail = add(bucket, lathe([[0, 0], [.078, 0], [.082, .004], [.098, .150], [.102, .152], [.102, .157], [.095, .157], [.079, .008], [0, .006]], 48), {c: "#5f7f93", r: .5, m: 0, f: "plain"}, null, null, {ds: true});
  Object.assign(pail.material, {opacity: .45, transparent: true, depthWrite: false});
  add(bucket, new T.TorusGeometry(.0985, .0022, 8, 40, PI), STEEL, [0, .150, 0], [-.95, 0, 0]);
  const spent = add(bucket, new T.CylinderGeometry(.088, .080, 1, 40), DIRTY);

  /* ---- oil inside the sump, seen through it ---- */
  const pool = add(props, rbox(.50, 1, .160, .0004), DIRTY), LOW = -.036, HIGH = .075;
  const drainCap = {m: null, y: 0};
  /* ---- new oil: can, stream ---- */
  const can = grp(), CANC = {c: "#e8ecef", r: .4, m: 0, f: "plain"};
  add(can, rbox(.135, .185, .085, .016), CANC); add(can, rbox(.137, .085, .087, .006), {c: "#1f4f7a", r: .45, m: 0, f: "plain"}, [0, -.022, 0]);
  add(can, cyl(.017, .03), CANC, [-.045, .104, 0]); add(can, tube([[.046, .085, 0], [.050, .128, 0], [.012, .135, 0], [-.012, .125, 0], [-.012, .09, 0]], .0085), CANC);
  const stream = add(props, new T.CylinderGeometry(.0055, .0042, 1, 14), GOLD);

  /* ---- dipstick end: MIN and MAX, made larger than life so it can be read ---- */
  const blade = grp(); add(blade, rbox(.013, .090, .003, .001), STEEL);
  const wet = add(blade, rbox(.0136, 1, .0036, .001), GOLD);
  for (const y of [-.022, .022]) add(blade, rbox(.0175, .0022, .0046, .0006), BLACK, [0, y, 0]);
  for (const [w, y] of [["MIN", -.022], ["MAX", .022]]) {
    const c = document.createElement("canvas"); c.width = 160; c.height = 64; const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, 160, 64); x.fillStyle = "#162f3d"; x.font = "700 46px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(w, 80, 35);
    const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
    const m = new T.Mesh(new T.PlaneGeometry(.030, .012), new T.MeshBasicMaterial({map: tx, toneMapped: false})); m.position.set(-.028, y, -.002); m.rotation.y = PI; blade.add(m);
  }

  /* ---- arrows ---- */
  const turnArrow = grp();
  add(turnArrow, new T.TorusGeometry(.076, .0036, 10, 48, PI * 1.15), MARK);
  add(turnArrow, new T.CylinderGeometry(0, .0115, .026, 20), MARK, [.076, -.010, 0], [PI, 0, 0]);
  const okRing = add(props, new T.TorusGeometry(.060, .0028, 10, 64), {c: "#1f9d63", r: .4, m: 0, f: "plain"}, [F.x, F.y, F.z]);
  okRing.material.emissive.copy(kit.lin("#1f9d63")); okRing.material.emissiveIntensity = .7;

  const glow = [];     // what pulses while a step waits for you
  const glowing = (meshRoot, i) => meshRoot.traverse(o => { if (o.isMesh) glow.push([o.material, i]); });
  [3, 4].forEach(i => glowing(old.g, i)); glow.push([neu.seal.material, 6]); [7, 8].forEach(i => glowing(neu.g, i));

  /* put a filter on the engine axis, out by d metres, turned by a (anticlockwise as you face it is negative) */
  const seatFilter = (g, d, a) => { g.position.set(F.x, F.y, F.z - d); g.rotation.set(0, 0, a); };
  const GRIP = -PI / 2, OFF = GRIP - PI * 5, OUT = .036, ON = PI * 5;
  const SIDE = V(-.13, .10, -.34);        // where the old filter is put down
  const HOLD = V(F.x - .10, F.y + .06, F.z - .20);       // where you hold the new one to oil it
  const RUN = 34;
  const level = f => { pool.scale.y = Math.max(.001, f * (HIGH - LOW)); pool.position.set(0, LOW + pool.scale.y / 2, 0); pool.visible = f > .01; };
  const oilTone = c => pool.material.color.copy(kit.lin(c));

  const SHOTS = [
    {look: [.10, .28, 0], dir: [-.55, .30, -1], w: 1.45, h: 1.05},
    {look: [.13, .22, -.17], dir: [-.62, .10, -1], w: .46, h: .38},
    {look: [.17, .19, -.20], dir: [-.08, .12, -1], w: .98, h: .80},
    {look: [.02, .24, -.23], dir: [-.72, .34, -1], w: .52, h: .46},
    {look: [-.02, .20, -.26], dir: [-.72, .34, -1], w: .60, h: .50},
    {look: [.02, .20, -.20], dir: [-.42, .20, -1], w: .30, h: .27},
    {look: [HOLD.x, HOLD.y - .01, HOLD.z], dir: [-.34, .14, -1], w: .27, h: .24},
    {look: [.01, .20, -.26], dir: [-.80, .28, -1], w: .46, h: .38},
    {look: [.02, .20, -.25], dir: [-.42, .16, -1], w: .36, h: .31},
    {look: [-.02, .40, 0], dir: [-.22, .20, -1], w: 1.10, h: 1.34},
    {look: [.02, .21, -.22], dir: [-.72, .22, -1], w: .40, h: .34},
    {look: [-.05, .60, -.22], dir: [-.10, .10, -1], w: .40, h: .46}
  ];
  const KITSHOT = {look: [.08, .22, -.1], dir: [-.50, .26, -1], w: 1.55, h: 1.12};

  return {
    props,
    enter() {
      groups.oilfilter.visible = false;
      if (drainCap.m) return;
      groups.sump.traverse(o => { if (o.isMesh && !drainCap.m) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.min.y > .2 && b.max.y < .28 && b.min.x > .15) { drainCap.m = o; drainCap.p = o.position.clone(); } } });
    },
    leave() {
      groups.oilfilter.visible = true;
      if (drainCap.m) { drainCap.m.position.copy(drainCap.p); drainCap.m.rotation.y = 0; }
      for (const k of ["cap", "dip"]) { OJ[k].x = OJ[k].tx = 0; OJ[k].g.rotation.y = 0; }
    },
    focus: i => i < 1 || i > 11 ? "all" : [null, ["sump"], ["sump"], [], [], ["oilcooler"], [], ["oilcooler"], [], ["oilfill"], ["oilcooler"], ["dipstick"]][i],
    ghost: (i, t) => i === 2 || i === 9 ? {sump: .80, mounts: i === 2 ? 0 : .55} : {},
    shot: i => i < 0 || i > 11 ? KITSHOT : SHOTS[i],
    hot: i => i === 1 || i === 2 ? PIPE.clone() : i === 5 ? V(F.x - .035, F.y + .030, F.z) : i === 6 ? HOLD.clone().add(V(-.028, .028, 0)) : i === 7 ? V(F.x - .02, F.y + .02, F.z - .19) : i === 9 ? FILL.clone().add(V(0, .03, 0)) : i === 10 ? V(F.x - .04, F.y + .035, F.z) : i === 11 ? DIP.clone().add(V(0, .05, 0)) : i === 0 ? V(0, .42, -.15) : V(F.x - .02, F.y + .02, F.z - .10),
    read(i, t) {
      if (i === 0) return {label: "Engine", text: t < 1 ? (t < .35 ? "Cold" : t < .8 ? "Warming" : "Warm") : "Warm, stopped", u: span(t, 0, .85)};
      if (i === 2) return {label: "Oil in the sump", text: t < 1 ? "Going down" : "Empty", u: 1 - span(t, .15, .95)};
      if (i === 7) return t >= .92 ? {label: "Gasket", text: "Touching"} : null;
      if (i === 8) return {label: "Past touching", text: t < 1 ? "Turning" : "Half a turn: stop", u: span(t, .05, .92)};
      if (i === 9) return {label: "Oil in", text: (9.5 * span(t, .2, .9)).toFixed(1) + " litres", u: span(t, .2, .9)};
      if (i === 10) return {label: "Oil pressure lamp", text: t < .3 ? "On" : "Out", lamp: t < .3 ? "on" : "off"};
      if (i === 11) return t < .4 ? {label: "Waiting", text: Math.round(10 * span(t, 0, .36)) + " of 10 minutes", u: span(t, 0, .36)} : {label: "Oil level", text: "Good"};
      return null;
    },
    /* wait > 0 while the step is waiting to be done: a clock for the pulse and the arrow */
    pose(i, t, wait) {
      const at = k => i > k ? 1 : i === k ? t : 0;      // how far step k has got
      const pulse = wait ? .5 + .5 * Math.sin(wait * 3.6) : 0;
      const kitOut = i < 0;
      glow.forEach(([m]) => { m.emissive.setRGB(0, 0, 0); });
      glow.forEach(([m, k]) => { if (k === i && wait) { m.emissive.copy(kit.lin("#e2661f")); m.emissiveIntensity = .10 + .32 * pulse; } });

      /* drain pipe cap: off in step 1, back on at the end of step 2 */
      if (drainCap.m) {
        const off = span(at(1), .05, 1) * (1 - span(at(2), .93, 1)), p = drainCap.p;
        drainCap.m.position.set(p.x - .045 * off * off, p.y + .050 * Math.sin(Math.min(1, off * 1.15) * PI * .62), p.z - .045 * off);
        const m = drainCap.m.material;
        if (i === 1 && wait) { m.emissive.copy(kit.lin("#e2661f")); m.emissiveIntensity = .3 + .7 * pulse; } else m.emissiveIntensity = 0;
      }
      /* pump, hose and bucket */
      const p2 = at(2), here = i === 2, pull = p2 > .14 && p2 < .92 ? .5 - .5 * Math.cos((p2 - .14) / .78 * PI * 10) : 0;
      pump.visible = here && p2 < .97 || kitOut; hose.visible = here && p2 > .10 && p2 < .97; bucket.visible = here || kitOut;
      if (kitOut) pump.position.set(.42, .0, -.36);
      else pump.position.copy(PIPE).addScaledVector(lean, .10 * (1 - span(p2, 0, .12)) + .12 * span(p2, .93, .97));
      rod.position.y = .068 * pull;
      const out = span(p2, .15, .95);
      spent.visible = out > .01; spent.scale.y = Math.max(.001, .118 * out); spent.position.y = .007 + spent.scale.y / 2;
      bucket.position.copy(BUCKET); if (kitOut) bucket.position.set(.62, -.08, -.38);

      /* oil in the sump */
      if (i <= 2) { oilTone("#4a2d10"); level(i === 2 ? 1 - out : 0); }
      else { oilTone("#c98a1e"); level(i === 9 ? span(t, .26, .95) : 0); }

      /* old filter: a quarter turn with the pliers, then off by hand in the bag */
      const p3 = at(3), p4 = at(4), q = span(p3, .38, .86);
      old.g.visible = i >= 0 && i <= 4 || kitOut;
      const spin = span(p4, .28, .72), away = span(p4, .76, 1);
      seatFilter(old.g, OUT * spin, mix(GRIP * q, OFF, spin));
      old.g.position.lerp(SIDE, away); old.g.rotation.x = -.5 * away;
      pliers.visible = i === 3 && p3 > 0 && p3 < 1 || kitOut;
      const grip = 1 - span(p3, 0, .24) + span(p3, .90, 1);
      pliers.position.set(F.x, F.y, F.z - .042 - .16 * grip); pliers.rotation.set(0, 0, .5 + GRIP * q);
      bag.visible = i === 4 && p4 > 0 || kitOut;
      const wrap = span(p4, 0, .22);
      bag.position.set(old.g.position.x, old.g.position.y, old.g.position.z - .17 * (1 - wrap)); bag.rotation.set(old.g.rotation.x, 0, 0);

      /* contact face */
      const p5 = at(5), turn5 = span(p5, .10, .90) * 1.02, a5 = -turn5 * PI * 2;
      seat.visible = i >= 4;
      dirt.visible = i <= 5 && p5 < 1; if (dirt.visible) soil(Math.min(1, turn5));
      rag.visible = i === 5 && t > 0 && t < 1 || kitOut;
      const near = span(p5, 0, .1) * (1 - span(p5, .92, 1));
      rag.position.set(F.x + Math.sin(a5) * .040, F.y + Math.cos(a5) * .040, F.z - .012 - .09 * (1 - near)); rag.rotation.set(0, 0, Math.sin(a5 * 2) * .3);

      /* new filter: held out to be oiled, brought up to the stud, screwed on, half a turn more */
      const p6 = at(6), p7 = at(7), p8 = at(8);
      neu.g.visible = i >= 6 || kitOut;
      const bring = span(p7, 0, .30), on = span(p7, .34, .94), half = span(p8, .05, .92);
      if (i <= 6 || p7 < .34) {
        const from = i === 7 ? V(F.x - .02, F.y, F.z - .11) : HOLD;
        neu.g.position.copy(from).lerp(V(F.x, F.y, F.z - OUT), i === 7 ? bring : 0);
        neu.g.rotation.set(i === 7 ? 0 : -.10, i === 7 ? 0 : PI + .22, 0);
      } else seatFilter(neu.g, OUT * (1 - on) - .0008 * half, ON * on + PI * half);
      const f6 = span(p6, .12, .92); film.visible = f6 > .005 && i <= 7;
      film.geometry.setDrawRange(0, Math.floor(FILMN * f6) * filmRows * 6);
      drop.visible = i === 6 && p6 > 0 && p6 < .97; drop.position.set(Math.cos(f6 * PI * 2) * .0405, Math.sin(f6 * PI * 2) * .0405, .007 + .04 * (1 - span(p6, 0, .12)));

      /* turning arrow: which way, before you do it */
      turnArrow.visible = !!wait && (i === 3 || i === 4 || i === 7 || i === 8);
      if (turnArrow.visible) {
        const ccw = i < 5, s = (wait % 2.4) / 2.4;
        turnArrow.position.set(F.x, F.y, F.z - (i === 7 ? .15 : .075));
        turnArrow.scale.x = ccw ? 1 : -1; turnArrow.rotation.z = (ccw ? -1 : 1) * (span(s, .1, .8) * 1.2 - .7);
      }

      /* filler: cap off, pour, cap back */
      const p9 = at(9), capUp = span(p9, 0, .14) * (1 - span(p9, .92, 1));
      OJ.cap.x = OJ.cap.tx = .075 * capUp; OJ.cap.g.rotation.y = 5 * capUp;
      OJ.cap.g.position.set(FILL.x - .085 * capUp, OJ.cap.bp[1] + .055 * Math.sin(capUp * PI * .75), FILL.z - .02 * capUp);
      const inn = span(p9, .08, .20) * (1 - span(p9, .88, .95)), tip = span(p9, .16, .26) * (1 - span(p9, .82, .90));
      can.visible = i === 9 && p9 > 0 && p9 < .95 || kitOut;
      if (kitOut) { can.position.set(-.42, .02, -.34); can.rotation.set(0, .5, 0); }
      else {
        const ang = 1.85 * tip, mx = -.045, my = .119;        // the spout stays over the filler as the can tips
        can.rotation.set(0, 0, ang);
        can.position.set(FILL.x + .012 + .10 * (1 - inn) - (mx * Math.cos(ang) - my * Math.sin(ang)), FILL.y + .085 + .06 * (1 - inn) - (mx * Math.sin(ang) + my * Math.cos(ang)), FILL.z);
      }
      const pour = p9 > .24 && p9 < .84 && i === 9; stream.visible = pour;
      if (pour) { const len = .10 * span(p9, .24, .28); stream.scale.y = Math.max(.001, len); stream.position.set(FILL.x + .004, FILL.y + .088 - len / 2, FILL.z); }

      /* run and look for leaks */
      okRing.visible = i === 10 && t > .45;
      okRing.material.opacity = 1; okRing.scale.setScalar(1 + .05 * Math.sin(t * 24) * (t < 1 ? 1 : 0));

      /* dipstick, drawn out towards you */
      const lift = i === 11 ? span(t, .42, .74) : 0;
      OJ.dip.x = OJ.dip.tx = .25 * lift; OJ.dip.g.position.set(DIP.x, DIP.y + .25 * lift, DIP.z - .05 * span(at(11), .6, .8));
      blade.visible = i === 11 && t > .5; blade.position.set(DIP.x, OJ.dip.g.position.y - .165, OJ.dip.g.position.z - .004);
      wet.scale.y = .052; wet.position.y = -.045 + .026 + .004;

      if (kitOut) {      // everything you need, laid out in front of the engine
        neu.g.position.set(-.22, -.02, -.40); neu.g.rotation.set(PI / 2, 0, 0);
        seatFilter(old.g, 0, 0); pliers.position.set(.02, -.10, -.42); pliers.rotation.set(-.2, 0, 0);
        bag.visible = false; rag.position.set(.20, -.03, -.44); rag.rotation.set(-.7, .3, 0);
      }
      return i === 0 && t > .06 && t < .9 || i === 10 && t > .05 && t < .95 ? RUN : 0;
    }
  };
}
