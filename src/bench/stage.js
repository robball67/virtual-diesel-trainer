/* The workbench stage: shows the engine the way a workshop manual does.
   Everything you are not working on fades to plain grey, the part you are working on keeps its own
   colour, and the camera moves to where your hands would be. Each job supplies its own props and
   a pose(step, t) function (see oilchange.js); this file knows nothing about any one job. */
const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
export const span = (t, a, b) => ease((t - a) / (b - a));
export const mix = (a, b, u) => a + (b - a) * u;

export function createStage({T, cam, ctl, stage, rig, groups, kit, move, still}) {
  const CLAY = {r: .74, m: .04};
  let show = null, on = false, step = 0, t = 0, ready = false, mats = null, shot = null, clock = 0, turning = 0;
  const box = document.createElement("div");
  box.id = "benchOver"; box.hidden = true;
  box.innerHTML = '<button type="button" class="bHot"><i></i><span></span></button><div class="bRead" role="status"><span></span><b></b><i><u></u></i></div>';
  stage.append(box);
  const hot = box.querySelector(".bHot"), read = box.querySelector(".bRead");

  const dark = () => { const d = document.documentElement.dataset.theme; return d ? d === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
  /* every engine material once, with what it looked like before */
  function collect() {
    const owner = new Map();
    for (const [id, g] of Object.entries(groups)) g.traverse(o => owner.set(o, id));
    const seen = new Map();
    rig.traverse(o => {
      if (!o.isMesh || o.userData.prop) return;
      const m = o.material;
      if (seen.has(m)) { seen.get(m).meshes.push(o); return; }
      seen.set(m, {m, id: owner.get(o), meshes: [o], c: kit.lin(o.userData.c || "#ffffff").clone(), r: m.roughness, k: m.metalness, cc: m.clearcoat, env: m.envMapIntensity, grey: 0, ghost: 0});
    });
    mats = [...seen.values()];
  }
  function paint(dt, snap) {
    if (!mats) collect();
    const keep = show.focus(step), thin = show.ghost ? show.ghost(step, t) : {}, k = snap || still ? 1 : 1 - Math.exp(-dt * 6);
    const grey = kit.lin(dark() ? "#75828a" : "#b3bdc2"), black = kit.lin("#000000");
    for (const e of mats) {
      const g = keep === "all" || keep.includes(e.id) ? 0 : 1, h = thin[e.id] || 0;
      if (!snap && e.grey === g && e.ghost === h) continue;
      e.grey += (g - e.grey) * k; e.ghost += (h - e.ghost) * k;
      if (Math.abs(g - e.grey) < .004) e.grey = g;
      if (Math.abs(h - e.ghost) < .004) e.ghost = h;
      const m = e.m, u = e.grey;
      m.color.copy(e.c).lerp(grey, u * .94);
      m.roughness = mix(e.r, CLAY.r, u); m.metalness = mix(e.k, CLAY.m, u);
      if (e.cc !== undefined) m.clearcoat = mix(e.cc, 0, u);
      m.emissive.copy(black);
      m.transparent = e.ghost > 0; m.opacity = 1 - e.ghost; m.depthWrite = e.ghost < .02;
      for (const o of e.meshes) o.castShadow = e.ghost < .02;
    }
  }
  function restore() {
    if (!mats) return;
    for (const e of mats) { e.m.roughness = e.r; e.m.metalness = e.k; if (e.cc !== undefined) e.m.clearcoat = e.cc; }
    mats = null;
  }
  function aim(snap) {
    const s = show.shot(step, t), a = cam.aspect, w = s.w * (a < 1 ? .92 : 1);
    const d = Math.max(w / a, s.h) / 2 / Math.tan(cam.fov * Math.PI / 360), look = new T.Vector3(...s.look);
    shot = s;
    move(look.clone().addScaledVector(new T.Vector3(...s.dir).normalize(), d), look, snap);
  }
  function overlay() {
    const w = stage.clientWidth, h = stage.clientHeight, r = !still && t > 0 && t < 1 || t >= 1 ? show.read && show.read(step, t) : null;
    hot.hidden = !ready;
    if (ready) {
      cam.updateMatrixWorld();
      const p = show.hot(step).clone().project(cam);
      const x = Math.max(24, Math.min(w - 24, (1 + p.x) * w / 2)), y = Math.max(24, Math.min(h - 24, (1 - p.y) * h / 2));
      hot.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      hot.classList.toggle("left", x + 34 + hot.lastElementChild.offsetWidth > w);
    }
    read.hidden = !r;
    if (r) {
      read.children[0].textContent = r.label; read.children[1].textContent = r.text;
      read.children[2].hidden = r.u === undefined; read.dataset.lamp = r.lamp || "";
      if (r.u !== undefined) read.children[2].firstChild.style.width = Math.round(r.u * 100) + "%";
    }
  }
  return {
    hot, get on() { return on; }, get turning() { return on ? turning : 0; },
    open(build) {
      show = build(T, kit); rig.add(show.props); on = true; box.hidden = false; step = 0; t = 0;
      show.props.traverse(o => { o.userData.prop = true; });
      collect(); show.enter(); paint(0, true);
    },
    close() {
      if (!on) return;
      on = false; box.hidden = true; show.leave(); restore(); rig.remove(show.props);
      show.props.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      show = null; turning = 0;
    },
    /* i = step (-1 is the kit laid out before the job, one past the last is the finished engine), u = how far through its action */
    set(i, u, isReady, label, snap) {
      const moved = i !== step; step = i; t = u; ready = isReady;
      if (label) hot.querySelector("span").textContent = label;
      if (moved || snap) aim(snap);
    },
    repaint() { if (on) { restore(); collect(); show.enter(); paint(0, true); } },
    resize() { if (on) aim(true); },
    step(dt) {
      if (!on) return;
      clock += dt; paint(dt);
      if (show.shot(step, t) !== shot) aim(false);        // a step may look at two places, one after the other
      turning = show.pose(step, t, ready ? clock : 0) || 0;
      overlay();
    }
  };
}
