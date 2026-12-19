/* "Inside a cylinder": a cutaway of one cylinder, modelled and animated in Blender
   (blender/build_cylinder.py -> assets/cylinder.glb). The clip covers one four-stroke cycle,
   720 crank degrees from TDC at the start of intake. While the engine turns, the cutaway follows
   the trainer's crank angle; when it is stopped, it plays slowly or can be scrubbed. */

const CYCLE = 4 * Math.PI;
const STROKES = [
  {n: "Intake", a: 0, d: "The piston moves down with the inlet valve open and draws in air. A diesel takes in air only, never fuel."},
  {n: "Compression", a: 180, d: "Both valves are shut. The piston squeezes the air to 1/23 of its volume, which makes it hot enough to light diesel."},
  {n: "Power", a: 360, d: "Burning fuel in the pre-chamber jets out over the piston and drives it down. This is the only stroke that makes power."},
  {n: "Exhaust", a: 540, d: "The exhaust valve opens and the rising piston pushes the burnt gas out to the exhaust manifold."}
];
const EVENTS = [
  [338, 362, "Injection starts 22° before top dead centre: the injector sprays fuel into the hot pre-combustion chamber."],
  [346, 400, "The fuel lights in the pre-chamber and the flame jets down through the throat onto the piston."],
  [707, 733, "Valve overlap: the exhaust is still closing as the inlet opens, so fresh air helps sweep out the last gas."]
];
/* Figures from the D2-55/D2-75 workshop manual, which shares the 84 x 100 mm, 2.2 L base engine. */
const INFO = {
  Piston: ["Piston", "Aluminium alloy, 84 mm bore. Two compression rings and an oil ring seal it against the liner. Gudgeon pin centre to crown is 47.7 mm."],
  Rod: ["Connecting rod", "Turns the piston's up-and-down motion into rotation. Replaceable big-end shells, and a bush for the 28 mm gudgeon pin."],
  Crank: ["Crankshaft", "100 mm stroke, so the crankpin sits 50 mm off centre. Main journals 68 mm, crankpins 52 mm. The counterweights balance the throw."],
  IntakeValve: ["Inlet valve", "Opens 13° before top dead centre and closes 43° after bottom dead centre. Seat 36.4 mm. Clearance 0.20 mm, cold."],
  ExhaustValve: ["Exhaust valve", "Opens 43° before bottom dead centre and closes 13° after top dead centre. Seat 32.4 mm. Clearance 0.20 mm, cold."],
  IntakeSpring: ["Inlet valve spring", "Holds the valve shut against its seat. Free length 35 mm."],
  ExhaustSpring: ["Exhaust valve spring", "Holds the valve shut against its seat. Free length 35 mm."],
  Injector: ["Injector", "Pintle type. It opens at about 15.7 MPa and sprays fuel into the pre-combustion chamber. Injection starts 22° before top dead centre."],
  GlowPlug: ["Glow plug", "Heats the pre-combustion chamber so the engine starts from cold."],
  Head: ["Cylinder head (cut away)", "Holds the valves, the inlet and exhaust ports and the round pre-combustion chamber above the piston. 70 mm tall."],
  Liner: ["Cylinder bore", "84 mm bore. Compression ratio 23.3:1, over 27 bar at cranking speed."],
  Block: ["Cylinder block (cut away)", "Carries the cylinder bores and the coolant passages round them."],
  Crankcase: ["Crankcase (cut away)", "Houses the crankshaft. Oil splashes from the sump to the cylinder walls."],
  SumpOil: ["Sump oil", "Engine oil, 15W-40 or 20W-50. The pump draws it from here and feeds the bearings."]
};

export function createCylinder(T, {host, button, state}) {
  let panel = null, renderer, scene, cam, ctl, mixer = null, dur = 5, nodes = {}, gltfRoot = null;
  let on = false, playing = true, demo = 0, picked = null, loading = false, failed = false;
  const $ = (s) => panel.querySelector(s);

  function build() {
    panel = document.createElement("div");
    panel.id = "cyl";
    panel.hidden = true;
    panel.innerHTML =
      '<div class="cylCap"><b id="cylStroke">Intake</b><span id="cylDeg"></span><p id="cylText"></p></div>' +
      '<div class="cylPart" id="cylPart" hidden><b></b><p></p></div>' +
      '<div class="cylBar"><button id="cylPlay" aria-label="Pause">Pause</button>' +
      '<div class="cylTrack" id="cylTrack" role="slider" aria-label="Crank angle" aria-valuemin="0" aria-valuemax="720" tabindex="0">' +
      STROKES.map((s) => '<span>' + s.n + '</span>').join("") + '<i id="cylMark"></i></div></div>' +
      '<p class="cylNote" id="cylNote"></p>';
    host.appendChild(panel);
    try {
      renderer = new T.WebGLRenderer({antialias: true, alpha: true});
    } catch (e) { failed = true; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    panel.prepend(renderer.domElement);
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(30, 1, 0.02, 10);
    cam.position.set(0.34, 0.32, 0.82);
    ctl = new T.OrbitControls(cam, renderer.domElement);
    ctl.target.set(0, 0.17, 0);
    ctl.enableDamping = true; ctl.minDistance = 0.25; ctl.maxDistance = 2.2;
    scene.add(new T.HemisphereLight(0xffffff, 0x50606a, 0.9));
    const key = new T.DirectionalLight(0xffffff, 1.4); key.position.set(0.6, 1.2, 1.4); scene.add(key);
    const rim = new T.DirectionalLight(0xdfe9f5, 0.5); rim.position.set(-1, 0.6, -0.8); scene.add(rim);

    $("#cylPlay").onclick = () => { playing = !playing; $("#cylPlay").textContent = playing ? "Pause" : "Play"; $("#cylPlay").setAttribute("aria-label", playing ? "Pause" : "Play"); };
    const track = $("#cylTrack");
    const scrub = (e) => { const r = track.getBoundingClientRect(); demo = Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width)) * CYCLE; playing = false; $("#cylPlay").textContent = "Play"; };
    track.addEventListener("pointerdown", (e) => { track.setPointerCapture(e.pointerId); scrub(e); track.onpointermove = scrub; });
    track.addEventListener("pointerup", () => { track.onpointermove = null; });
    track.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (step) { demo = (demo + step * Math.PI / 18 + CYCLE) % CYCLE; playing = false; $("#cylPlay").textContent = "Play"; e.preventDefault(); }
    });

    /* picking: a click (not a drag) selects a part and tints it */
    const ray = new T.Raycaster(); let down = null;
    renderer.domElement.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener("pointerup", (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || !gltfRoot) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam);
      const hit = ray.intersectObjects(Object.keys(INFO).map((k) => nodes[k]).filter(Boolean), true)[0];
      select(hit ? partOf(hit.object) : null);
    });
    renderer.domElement.addEventListener("pointermove", (e) => {
      if (!gltfRoot || e.buttons) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam);
      renderer.domElement.style.cursor = ray.intersectObjects(Object.keys(INFO).map((k) => nodes[k]).filter(Boolean), true).length ? "pointer" : "grab";
    });
    new (window.ResizeObserver || function () { return {observe() {}}; })(size).observe(panel);
  }

  function partOf(o) { while (o && !INFO[o.name]) o = o.parent; return o ? o.name : null; }

  function tint(name, k) {
    const n = nodes[name]; if (!n) return;
    n.traverse((m) => { if (m.isMesh) m.material.emissive.setRGB(k * 0.05, k * 0.42, k * 0.37); });
  }
  function select(name) {
    if (picked) tint(picked, 0);
    picked = name === picked ? null : name;
    const box = $("#cylPart");
    if (!picked) { box.hidden = true; return; }
    tint(picked, 1);
    box.querySelector("b").textContent = INFO[picked][0];
    box.querySelector("p").textContent = INFO[picked][1];
    box.hidden = false;
  }

  async function load() {
    if (loading || gltfRoot || failed) return;
    loading = true;
    $("#cylNote").textContent = "Loading the cutaway…";
    try {
      const {GLTFLoader} = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const gltf = await new GLTFLoader().loadAsync("assets/cylinder.glb");
      gltfRoot = gltf.scene;
      gltfRoot.traverse((o) => {
        if (o.name) nodes[o.name] = nodes[o.name] || o;
        if (o.isMesh) {
          o.material = o.material.clone();   // own material per part so a highlight tints one part only
          if (o.material.transparent) { o.material.depthWrite = false; o.renderOrder = 2; }
        }
      });
      scene.add(gltfRoot);
      fit();
      mixer = new T.AnimationMixer(gltfRoot);
      dur = Math.max(...gltf.animations.map((c) => c.duration));
      gltf.animations.forEach((c) => mixer.clipAction(c).play());
      $("#cylNote").textContent = "Drag to turn · Select a part · Stylised cutaway, figures from the D2-55/75 workshop manual";
    } catch (e) {
      console.warn("cutaway unavailable", e);
      failed = true;
      $("#cylNote").textContent = "The cutaway could not load. Check your connection and try again.";
    }
    loading = false;
  }

  /* frame the whole cutaway, leaving room for the caption above and the stroke bar below */
  const VIEW = new T.Vector3(0.36, 0.22, 0.9).normalize();
  function fit() {
    if (!gltfRoot) return;
    const sph = new T.Box3().setFromObject(gltfRoot).getBoundingSphere(new T.Sphere());
    sph.radius *= 0.86;   // the pipe and spring tops stretch the sphere; crop them slightly
    const vfov = cam.fov * Math.PI / 180, hfov = 2 * Math.atan(Math.tan(vfov / 2) * cam.aspect);
    const d = sph.radius / Math.sin(Math.min(vfov, hfov) / 2) * 1.12;
    ctl.target.copy(sph.center).add(new T.Vector3(0, -sph.radius * 0.06, 0));
    cam.position.copy(ctl.target).addScaledVector(VIEW, d);
    ctl.update();
  }

  function size() {
    if (!panel || panel.hidden || !renderer) return;
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w / h < 0.9 ? 40 : 30;
    cam.updateProjectionMatrix();
    fit();
  }

  function caption(deg, s) {
    const st = STROKES[Math.min(3, Math.floor(deg / 180))];
    const ev = EVENTS.find((e) => (deg >= e[0] && deg < e[1]) || (deg + 720 >= e[0] && deg + 720 < e[1]));
    $("#cylStroke").textContent = st.n + " stroke";
    $("#cylDeg").textContent = Math.round(deg) + "° of 720°";
    $("#cylText").textContent = ev ? ev[2] : st.d;
    $("#cylMark").style.left = (deg / 7.2) + "%";
    $("#cylTrack").setAttribute("aria-valuenow", String(Math.round(deg)));
    const follow = s.rpm > 0;
    $("#cylPlay").hidden = follow;
  }

  function toggle(v) {
    on = v === undefined ? !on : v;
    if (!panel) build();
    panel.hidden = !on;
    button.setAttribute("aria-pressed", String(on));
    if (on) { size(); load(); }
  }

  function step(dt) {
    if (!on || !renderer) return;
    const s = state();
    let a;
    if (s.rpm > 0) { a = ((s.angle % CYCLE) + CYCLE) % CYCLE; demo = a; }   // follow the engine
    else { if (playing) demo = (demo + dt * CYCLE / 10) % CYCLE; a = demo; }   // ten seconds a cycle
    const deg = a / CYCLE * 720;
    if (mixer) {
      mixer.setTime(a / CYCLE * dur * 0.9999);
      /* cranking without firing: no flame */
      if (s.rpm > 0 && !s.firing) ["ChamberFlame", "Jet", "Flame"].forEach((k) => nodes[k] && nodes[k].scale.setScalar(0.0001));
    }
    caption(deg, s);
    ctl.update();
    renderer.render(scene, cam);
  }

  button.onclick = () => toggle();
  return {toggle, step, get on() { return on; }};
}
