/* The workshop: tools, filters, containers and arrows shared by the workbench jobs. Everything a job shows
   that is not part of the engine model comes from here. Sizes in metres. */
export function createProps(T, kit) {
  const {add, cyl, lathe, rbox, tube} = kit, PI = Math.PI;
  const props = new T.Group();
  const grp = (parent = props) => { const g = new T.Group(); parent.add(g); return g; };
  const GOLD = {c: "#c98a1e", r: .12, m: 0, f: "plain"}, DIRTY = {c: "#4a2d10", r: .15, m: 0, f: "plain"};
  const TOOL = {c: "#e9b824", r: .42, m: .05, f: "plain"}, STEEL = kit.STEEL, BLACK = kit.BLACK, RUBBER = kit.RUBBER;
  const MARK = {c: "#d9531e", r: .5, m: 0, f: "plain"}, HOSE = {c: "#d9b13a", r: .4, m: 0, f: "plain"};
  const OLDCAN = {c: "#c9c3b2", r: .55, m: .05, f: "plain"}, NEWCAN = {c: "#f4f6f7", r: .28, m: .04, f: "plain"};

  /* ---- a spin-on filter: open end at z = 0, facing the engine; closed end at z = -.112 ---- */
  function filter(can, worn, parent, band = kit.BLUE) {
    const g = grp(parent), back = [-PI / 2, 0, 0], flat = [PI / 2, 0, 0];
    add(g, lathe([[.0435, .001], [.0505, .001], [.0515, .003], [.0515, .007], [.0475, .010], [.0465, .013], [.0465, .090], [.0435, .101], [.034, .108], [0, .110]], 56), can, null, back);
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; add(g, rbox(.0042, .0042, .026, .0018), can, [Math.sin(a) * .0462, Math.cos(a) * .0462, -.088], [0, 0, -a]); }
    if (band) add(g, new T.CylinderGeometry(.0469, .0469, .018, 56), band, [0, 0, -.044], flat);
    /* the open end: steel plate, ring of inlet holes, threaded hole, rubber gasket */
    add(g, cyl(.0437, .002), STEEL, [0, 0, -.0008], flat);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; add(g, cyl(.0046, .0008), BLACK, [Math.sin(a) * .0245, Math.cos(a) * .0245, .0006], flat); }
    add(g, cyl(.0112, .0009), BLACK, [0, 0, .0007], flat);
    add(g, new T.TorusGeometry(.0122, .0014, 8, 28), STEEL, [0, 0, .0008]);
    const seal = add(g, new T.TorusGeometry(.0405, .0036, 12, 64), worn ? {c: "#3a332c", r: .7, m: 0, f: "plain"} : RUBBER, [0, 0, .0016]);
    return {g, seal};
  }
  /* a film that grows round the gasket as you spread it, and the drop that spreads it */
  function oilFilm(g, tone) {
    const FILMN = 72, film = add(g, new T.TorusGeometry(.0405, .0040, 12, FILMN), tone, [0, 0, .0018]), filmRows = 12, filmIdx = film.geometry.index;
    { const src = Array.from(filmIdx.array), out = []; for (let i = 0; i < FILMN; i++) for (let j = 0; j < filmRows; j++) { const k = (j * FILMN + i) * 6; for (let q = 0; q < 6; q++) out.push(src[k + q]); } film.geometry.setIndex(out); }
    const drop = add(g, new T.SphereGeometry(.0068, 18, 12), tone);
    return {film, FILMN, filmRows, drop};
  }

  /* what is left on the engine when a filter is off: contact face, threaded stud, and the dirt a rag takes off.
     Faces -z of its parent. */
  function seatFace(at, parent) {
    const seat = grp(parent); seat.position.copy(at);
    add(seat, new T.CylinderGeometry(.056, .056, .006, 56), kit.ALU, [0, 0, .003], [PI / 2, 0, 0]);
    add(seat, new T.TorusGeometry(.0335, .0012, 8, 48), STEEL, [0, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; add(seat, cyl(.005, .001), BLACK, [Math.sin(a) * .024, Math.cos(a) * .024, -.0002], [PI / 2, 0, 0]); }
    add(seat, cyl(.0100, .030), STEEL, [0, 0, -.015], [PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) add(seat, new T.TorusGeometry(.0102, .0009, 6, 28), STEEL, [0, 0, -.006 - i * .0028]);
    /* old oil and grit on the contact face: a picture that the rag rubs out as it goes round */
    const DN = 256, smear = document.createElement("canvas"), pen = smear.getContext("2d"); smear.width = smear.height = DN;
    const smearTex = new T.CanvasTexture(smear); smearTex.encoding = T.sRGBEncoding;
    const dirt = new T.Mesh(new T.PlaneGeometry(.112, .112), new T.MeshStandardMaterial({map: smearTex, transparent: true, roughness: .25, metalness: 0, depthWrite: false}));
    dirt.position.set(0, 0, -.0006); dirt.rotation.y = PI; seat.add(dirt);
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
    return {g: seat, dirt, soil};
  }

  function rag(parent = props) {
    const ragGeo = new T.PlaneGeometry(.085, .085, 18, 18);
    { const p = ragGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -.010 - .010 * Math.sin(x * 95 + 1) * Math.cos(y * 80) - 2.2 * (x * x + y * y) * (.6 + .4 * Math.sin(8 * Math.atan2(y, x)))); } ragGeo.computeVertexNormals(); }
    return add(parent, ragGeo, {c: "#d9e4ea", r: .95, m: 0, f: "plain"}, null, null, {ds: true});
  }

  /* ---- filter pliers: a band round the filter and a long handle ---- */
  function pliers(parent) {
    const pliers = grp(parent);
    add(pliers, lathe([[.0482, -.009], [.0508, -.009], [.0508, .009], [.0482, .009], [.0482, -.009]], 56), TOOL, null, [PI / 2, 0, 0]);
    add(pliers, rbox(.020, .024, .020, .004), TOOL, [0, .058, 0]);
    add(pliers, rbox(.013, .19, .010, .004), TOOL, [0, .155, 0]);
    add(pliers, rbox(.018, .085, .015, .006), BLACK, [0, .215, 0]);
    return pliers;
  }

  /* ---- plastic bag, open towards +z ---- */
  function bag(parent) {
    const bagGeo = lathe([[.066, .010], [.062, -.004], [.0585, -.03], [.060, -.07], [.0595, -.105], [.053, -.128], [.036, -.143], [.012, -.149], [0, -.150]].map(p => [p[0], -p[1]]), 64);
    { const p = bagGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .045 * Math.sin(a * 7 + y * 60) + .03 * Math.sin(a * 13 - y * 110); p.setX(i, x * k); p.setZ(i, z * k); } bagGeo.computeVertexNormals(); }
    const bag = grp(parent), bagSkin = add(bag, bagGeo, {c: "#a9d4ea", r: .16, m: 0, f: "plain"}, null, [-PI / 2, 0, 0], {ds: true});
    Object.assign(bagSkin.material, {opacity: .42, transparent: true, depthWrite: false}); bagSkin.castShadow = false;
    return bag;
  }

  /* ---- see-through bucket; spent is what is in it, one metre tall until you scale it ---- */
  function bucket(tone) {
    const bucket = grp();
    const pail = add(bucket, lathe([[0, 0], [.078, 0], [.082, .004], [.098, .150], [.102, .152], [.102, .157], [.095, .157], [.079, .008], [0, .006]], 48), {c: "#5f7f93", r: .5, m: 0, f: "plain"}, null, null, {ds: true});
    Object.assign(pail.material, {opacity: .45, transparent: true, depthWrite: false});
    add(bucket, new T.TorusGeometry(.0985, .0022, 8, 40, PI), STEEL, [0, .150, 0], [-.95, 0, 0]);
    const spent = add(bucket, new T.CylinderGeometry(.088, .080, 1, 40), {c: tone, r: .15, m: 0, f: "plain"});
    /* u = how full; y = the height of the surface above the bucket's floor */
    const fill = u => { spent.visible = u > .01; spent.scale.y = Math.max(.001, .118 * u); spent.position.y = .007 + spent.scale.y / 2; };
    return {g: bucket, spent, fill};
  }

  /* ---- a five-litre can with a handle; the spout is at (-.045, .119) ---- */
  function can(label) {
    const can = grp(), CANC = {c: "#e8ecef", r: .4, m: 0, f: "plain"};
    add(can, rbox(.135, .185, .085, .016), CANC); add(can, rbox(.137, .085, .087, .006), {c: label, r: .45, m: 0, f: "plain"}, [0, -.022, 0]);
    add(can, cyl(.017, .03), CANC, [-.045, .104, 0]); add(can, tube([[.046, .085, 0], [.050, .128, 0], [.012, .135, 0], [-.012, .125, 0], [-.012, .09, 0]], .0085), CANC);
    return can;
  }
  /* tip the can by ang so that its spout is at p */
  function tipCan(can, p, ang) {
    const mx = -.045, my = .119;
    can.rotation.set(0, 0, ang);
    can.position.set(p.x - (mx * Math.cos(ang) - my * Math.sin(ang)), p.y - (mx * Math.sin(ang) + my * Math.cos(ang)), p.z);
  }
  const stream = tone => add(props, new T.CylinderGeometry(.0055, .0042, 1, 14), tone);

  /* ---- arrows and the green ring that says "no leaks" ---- */
  function turnArrow(parent) {
    const turnArrow = grp(parent);
    add(turnArrow, new T.TorusGeometry(.076, .0036, 10, 48, PI * 1.15), MARK);
    add(turnArrow, new T.CylinderGeometry(0, .0115, .026, 20), MARK, [.076, -.010, 0], [PI, 0, 0]);
    return turnArrow;
  }
  /* straight arrow, pointing along +y, tip at the origin */
  function arrow(len = .06, parent) {
    const g = grp(parent);
    add(g, cyl(.0036, len - .02), MARK, [0, -.02 - (len - .02) / 2, 0]);
    add(g, new T.CylinderGeometry(0, .0105, .024, 20), MARK, [0, -.012, 0]);
    return g;
  }
  function okRing(r, at, rot) {
    const m = add(props, new T.TorusGeometry(r, .0028, 10, 64), {c: "#1f9d63", r: .4, m: 0, f: "plain"}, at, rot);
    m.material.emissive.copy(kit.lin("#1f9d63")); m.material.emissiveIntensity = .7;
    return m;
  }

  /* ---- a ring spanner lying in the y-z plane: ring at the origin, handle along +y, used on bolts that face -x ---- */
  function spanner(size = .0095) {
    const g = grp(), r = size * 1.65;
    add(g, lathe([[size * 1.02, -.004], [r, -.004], [r, .004], [size * 1.02, .004], [size * 1.02, -.004]], 40), TOOL, null, [0, 0, PI / 2]);
    add(g, rbox(.0055, .105, .012, .002), TOOL, [-.001, r + .050, 0]);
    add(g, lathe([[size * .8, -.0035], [r * .85, -.0035], [r * .85, .0035], [size * .8, .0035], [size * .8, -.0035]], 40), TOOL, [-.001, r + .108, 0], [0, 0, PI / 2]);
    return g;
  }

  /* a hose from its points, and a transparent skin for anything you should see into */
  const hose = (pts, r, tone = HOSE) => add(props, tube(pts, r, false, 60), tone);
  const glass = (m, o = .45) => { Object.assign(m.material, {opacity: o, transparent: true, depthWrite: false}); m.castShadow = false; return m; };

  /* words on a small plate, facing -z */
  function plate(text, w, h, o = {}) {
    const c = document.createElement("canvas"); c.width = Math.round(w / h * 64); c.height = 64; const x = c.getContext("2d");
    x.fillStyle = o.bg || "#fff"; x.fillRect(0, 0, c.width, 64); x.fillStyle = o.ink || "#162f3d"; x.font = "700 " + (o.px || 42) + "px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, c.width / 2, 35);
    const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tx, toneMapped: false})); m.rotation.y = PI;
    return m;
  }

  /* heat rising off a hot engine: heat(1) is hot, heat(0) is gone; clock makes it drift */
  function heat() {
    const lines = [[-.16, .72, -.02], [.0, .74, .04], [.14, .72, -.03], [.30, .70, .12]].map(([x, y, z], k) => {
      const m = glass(add(props, tube(Array.from({length: 9}, (_, j) => [x + .016 * Math.sin(j * 1.35 + k), y + j * .017, z]), .0048, false, 40), {c: "#e2661f", r: .6, m: 0, f: "plain"}));
      m.material.emissive.copy(kit.lin("#e2661f")); m.material.emissiveIntensity = .6; return m;
    });
    return (u, clock = 0) => lines.forEach((m, k) => { m.visible = u > .02; m.material.opacity = .85 * u * (.65 + .35 * Math.sin(clock * 2.4 + k * 1.7)); m.position.y = .012 * Math.sin(clock * 1.6 + k); });
  }

  /* what pulses orange while a step waits for you: watch(thing, step), then pulse(step, wait) every frame */
  const glow = [];
  const watch = (o, ...steps) => { (o.traverse ? [o] : o).forEach(r => r.traverse(m => { if (m.isMesh && m.material.emissive) glow.push([m.material, steps]); })); return o; };
  function pulse(i, wait) {
    const k = .10 + .32 * (.5 + .5 * Math.sin(wait * 3.6));
    for (const [m, steps] of glow) {
      if (wait && steps.includes(i)) { m.emissive.copy(kit.lin("#e2661f")); m.emissiveIntensity = k; } else m.emissive.setRGB(0, 0, 0);
    }
  }

  return {props, grp, GOLD, DIRTY, TOOL, STEEL, BLACK, RUBBER, MARK, HOSE, OLDCAN, NEWCAN, filter, oilFilm, seat: seatFace, rag, pliers, bag, bucket, can, tipCan, stream, turnArrow, arrow, okRing, spanner, hose, glass, plate, heat, watch, pulse};
}

/* Some things that come off during a job are cast in one piece with the engine model. loosen() finds the
   separate lump of the casting that holds the points you ask for and moves it into a group of its own at
   centre, once; after that it can be moved like any other part. Returns null until the castings have loaded. */
export function loosen(T, group, name, colour, centre, inside) {
  const had = group.children.find(o => o.userData.loose === name);
  if (had) return had;
  const src = group.children.find(o => o.isMesh && o.userData.c === colour && o.geometry.attributes._ao && o.geometry.index);
  if (!src) return null;
  const pos = src.geometry.attributes.position, idx = src.geometry.index.array, root = new Map(), id = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = Math.round(pos.getX(i) * 2e5) + "," + Math.round(pos.getY(i) * 2e5) + "," + Math.round(pos.getZ(i) * 2e5);
    if (!root.has(k)) root.set(k, i); id[i] = root.get(k);
  }
  const up = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; };
  for (let i = 0; i < idx.length; i += 3) { const a = up(idx[i]); id[up(idx[i + 1])] = a; id[up(idx[i + 2])] = up(a); }
  src.updateMatrix();
  const v = new T.Vector3(), want = new Set();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(src.matrix); if (inside(v)) want.add(up(i)); }
  if (!want.size) return null;
  const off = [], stay = [];
  for (let i = 0; i < idx.length; i += 3) (want.has(up(idx[i])) ? off : stay).push(idx[i], idx[i + 1], idx[i + 2]);
  const geo = src.geometry.clone(); geo.setIndex(off); src.geometry.setIndex(stay);
  const m = new T.Mesh(geo, src.material);
  m.position.copy(src.position).sub(centre); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale);
  m.userData.c = colour; m.castShadow = m.receiveShadow = true;
  const g = new T.Group(); g.userData.loose = name; g.position.copy(centre); g.add(m); group.add(g);
  return g;
}
