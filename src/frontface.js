/* Front face of the block: timing gear casing, alternator mounting and the three
   alternator bolts A, B and C from the Service Manual's belt replacement page.
   +X aft, +Z alternator side, +Y up. Bolt heads face forward (-X).
   Each bolt is its own clickable part and backs out along -X when a job step
   poses it (OJ keys boltA, boltB, boltC). */
export const BOLTS = {
  boltA: {n: "Alternator bolt A (lower pivot)", s: "elec", d: "The long bolt through the alternator's lower lug and its bracket. The alternator swings on it. Undo it first so the alternator is free to pivot, and tighten it last, after the belt is tensioned."},
  boltB: {n: "Alternator bolt B (adjusting slot)", s: "elec", d: "Clamps the alternator's top ear to the slotted adjusting strap. Undo it after A so the alternator can slide along the slot. When re-tensioning, hold the alternator out and tighten B first: it is the bolt that holds the tension."},
  boltC: {n: "Alternator bolt C (strap to engine)", s: "elec", d: "Holds the adjusting strap to the engine beside the circulation pump. Undo it so the strap can follow the alternator, and tighten it with the others once the play is 3-4 mm."},
  altstrap: {n: "Alternator adjusting strap", s: "elec", d: "Slotted bracket between the engine (bolt C) and the top of the alternator (bolt B). The slot lets the alternator swing out to tension the belt."}
};

/* letter tags on bolts A, B and C: shown only during the drive belt job */
export const TAGS = [];
export function buildFront(kit) {
  const {T, groups, part, add, rbox, cyl, hex, bolt, AX, GREEN, GREENL, STEEL, CAST, BLACK, OJ} = kit;
  const PIVOT = [-.352, .297, .203], EAR = [-.352, .411, .194], STRAPE = [-.352, .442, .088];
  const ZBOLT = {c: "#c9cdd1", r: .32, m: .85}, WASH = {c: "#9aa1a7", r: .4, m: .8};
  const tagMat = {};

  /* timing gear casing: one cast plate over the front of the block, with a seal boss and a ring of bolts */
  const blk = groups.block;
  add(blk, rbox(.016, .285, .232, .03), GREEN, [-.338, .292, 0]);
  add(blk, rbox(.008, .25, .2, .022), GREENL, [-.348, .292, 0]);
  add(blk, cyl(.046, .012), GREEN, [-.352, .20, 0], AX);
  [[.168, -.095], [.168, .095], [.23, -.105], [.23, .105], [.30, -.105], [.30, .105], [.37, -.1], [.37, .1], [.418, -.07], [.418, .07]]
    .forEach(([y, z]) => bolt(blk, [-.354, y, z], AX, .0058, .007, STEEL));

  /* alternator mounting: a lower bracket from the block to the pivot lug, and the ear on top */
  const alt = groups.alternator;
  add(alt, rbox(.03, .03, .09, .008), GREEN, [-.33, .287, .16]);
  add(alt, cyl(.017, .03), GREEN, [-.335, PIVOT[1], PIVOT[2]], AX);
  add(alt, cyl(.016, .022), GREEN, [-.34, EAR[1], EAR[2]], AX);

  /* adjusting strap: flat bar, slot at the alternator end */
  const strap = part("altstrap", [-.3, .1, .6]);
  const a = new T.Vector3(...STRAPE), b = new T.Vector3(...EAR), d = b.clone().sub(a), len = d.length();
  const holder = new T.Group();
  holder.position.copy(a.clone().add(b).multiplyScalar(.5));
  holder.rotation.set(Math.atan2(d.z, d.y), 0, 0);   // local +Y runs from bolt C to bolt B
  strap.add(holder);
  add(holder, rbox(.006, len + .03, .026, .003), GREEN, [-.004, 0, 0]);
  add(holder, rbox(.002, .05, .009, .0009), BLACK, [-.0072, len / 2 - .035, 0]);

  /* bolts A, B and C: hex head, washer and a letter tag beside each */
  function tag(letter) {
    if (tagMat[letter]) return tagMat[letter];
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d");
    x.fillStyle = "#c8551b"; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#fff"; x.font = "bold 84px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(letter, 64, 70);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    /* standard material so the trainer's highlight and x-ray code can treat it like any part; alphaTest keeps the round edge */
    return (tagMat[letter] = new T.MeshStandardMaterial({map: t, roughness: .8, metalness: 0, alphaTest: .5, transparent: true}));
  }
  function alternatorBolt(id, pos, tagOff, explode) {
    const g = part(id, explode);
    const s = new T.Group(); s.position.fromArray(pos); g.add(s);
    OJ[id] = {g: s, bp: pos.slice(), dir: [-1, 0, 0], x: 0, s: 1, tx: 0, ts: 1};
    add(s, cyl(.0125, .003), WASH, [-.008, 0, 0], AX);
    add(s, hex(.0095, .009), ZBOLT, [-.0145, 0, 0], AX);
    add(s, cyl(.0048, .05), ZBOLT, [.018, 0, 0], AX);
    const t = new T.Mesh(new T.PlaneGeometry(.022, .022), tag(id.slice(-1)));
    t.position.set(-.02, tagOff[0], tagOff[1]); t.rotation.y = -Math.PI / 2; t.userData.c = "#ffffff"; t.visible = false; TAGS.push(t);
    s.add(t);
    return g;
  }
  alternatorBolt("boltA", PIVOT, [-.026, .022], [-.3, .1, .6]);
  alternatorBolt("boltB", EAR, [.02, .024], [-.3, .1, .6]);
  alternatorBolt("boltC", STRAPE, [-.02, -.014], [-.5, .2, 0]);
}
