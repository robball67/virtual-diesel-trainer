/* Labels that point at what can actually be seen.
   When the picture settles, the engine is drawn once more, small and off screen, with every part
   in its own flat colour. Reading that back says which parts are showing and where the middle of
   each visible patch is, so a pointer always lands on its own part. The names are then set round
   the engine, clear of each other, of the buttons and, where there is room, of the engine itself.
   While the picture moves, names travel with their parts. */
const NS = "http://www.w3.org/2000/svg", SETTLE = 160;

export function createLabels({T, cam, stage, groups, PARTS, SYS, renderer, scene, state, pick, text, target}) {
  const holder = document.getElementById("leaders"), ray = new T.Raycaster();
  const svg = document.createElementNS(NS, "svg");
  const flat = {}, order = Object.keys(groups);
  let wanted = [], items = [], key = "", movedAt = 0, due = false, rt = null, px = null;

  function flatFor(i) {
    return flat[i] || (flat[i] = new T.MeshBasicMaterial({color: new T.Color((i + 1) / 255, 0, 0), side: T.DoubleSide, toneMapped: false, fog: false}));
  }
  /* one small picture where the red channel is the part number */
  function survey(W, H) {
    if (!rt || rt.width !== W || rt.height !== H) { if (rt) rt.dispose(); rt = new T.WebGLRenderTarget(W, H); px = new Uint8Array(W * H * 4); }
    const undo = [], part = new Map();
    order.forEach((id, i) => groups[id].traverse(o => part.set(o, i)));
    scene.traverseVisible(o => {
      if (!(o.isMesh || o.isSprite || o.isLine || o.isPoints)) return;
      const i = part.get(o), m = o.material;
      undo.push([o, m, o.layers.mask]);
      if (i === undefined || !o.isMesh || Array.isArray(m) || m.opacity < .9) o.layers.mask = 0;
      else o.material = flatFor(i);
    });
    const bg = scene.background, auto = renderer.shadowMap.autoUpdate, col = renderer.getClearColor(new T.Color()).clone(), al = renderer.getClearAlpha();
    scene.background = null; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
    renderer.setRenderTarget(null); renderer.setClearColor(col, al);
    scene.background = bg; renderer.shadowMap.autoUpdate = auto;
    undo.forEach(([o, m, l]) => { o.material = m; o.layers.mask = l; });
    /* the picture comes back upside down; also measure how deep each pixel lies inside its own patch */
    const map = new Int16Array(W * H), deep = new Uint8Array(W * H), seen = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) map[y * W + x] = px[((H - 1 - y) * W + x) * 4] - 1;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const k = y * W + x, v = map[k];
      if (v >= 0) deep[k] = 1 + Math.min(map[k - 1] === v ? deep[k - 1] : 0, map[k - W] === v ? deep[k - W] : 0);
    }
    for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) {
      const k = y * W + x, v = map[k];
      if (v < 0) continue;
      deep[k] = Math.min(deep[k], 1 + (map[k + 1] === v ? deep[k + 1] : 0), 1 + (map[k + W] === v ? deep[k + W] : 0));
      const s = seen[v] || (seen[v] = {n: 0, x: 0, y: 0});
      s.n++; s.x += x; s.y += y;
    }
    for (const s of Object.values(seen)) { s.x /= s.n; s.y /= s.n; s.best = -1e9; }
    for (let k = 0; k < map.length; k++) {
      const s = seen[map[k]]; if (!s) continue;
      const x = k % W, y = (k - x) / W, sc = Math.min(deep[k], 7) * 3 - Math.hypot(x - s.x, y - s.y) * .25;
      if (sc > s.best) { s.best = sc; s.ax = x; s.ay = y; s.deep = deep[k]; }
    }
    return {map, seen, W, H};
  }
  /* the spot on the part under that pixel, kept in the part's own frame so it follows the part */
  function spot(id, x, y, w, h) {
    ray.setFromCamera(new T.Vector2(x / w * 2 - 1, 1 - y / h * 2), cam);
    const hit = ray.intersectObject(groups[id], true).find(q => { for (let o = q.object; o; o = o.parent) if (!o.visible) return false; return true; });
    return groups[id].worldToLocal(hit ? hit.point : target(id));
  }
  /* thin slivers sit on the edge of another part, so make sure the pointer would not touch that one */
  function topmost(id, fx, fy) {
    ray.setFromCamera(new T.Vector2(fx * 2 - 1, 1 - fy * 2), cam);
    const hit = ray.intersectObjects(order.filter(k => groups[k].userData.pick).map(k => groups[k]), true)
      .find(q => { for (let o = q.object; o; o = o.parent) if (!o.visible) return false; return true; });
    let o = hit && hit.object;
    while (o && !o.userData.id) o = o.parent;
    return !!o && o.userData.id === id;
  }
  function screen(it, w, h) {
    const p = groups[it.id].localToWorld(it.at.clone()).project(cam);
    return [(1 + p.x) * w / 2, (1 - p.y) * h / 2, p.z < 1];
  }
  /* buttons and read-outs that sit over the picture */
  function furniture() {
    const o = stage.getBoundingClientRect(), out = [];
    const look = (el, d) => {
      if (el === stage || el.contains(stage) && el !== stage.parentElement) return;
      const r = el.getBoundingClientRect(), s = getComputedStyle(el);
      if (!r.width || !r.height || s.visibility === "hidden" || +s.opacity < .05) return;
      if (d < 3 && (r.width * r.height > o.width * o.height * .3 || r.width > o.width * .8)) { [...el.children].forEach(c => look(c, d + 1)); return; }
      out.push([r.left - o.left - 6, r.top - o.top - 6, r.right - o.left + 6, r.bottom - o.top + 6]);
    };
    [...stage.parentElement.children].forEach(el => look(el, 0));
    return out.filter(b => b[2] > 0 && b[0] < o.width && b[3] > 0 && b[1] < o.height);
  }
  const cross = (a, b, c, d) => {
    const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
  };
  const through = (a, b, x, y, s) => cross(a, b, [x, y], [x + s.w, y + s.h]) || cross(a, b, [x, y + s.h], [x + s.w, y]);
  function tail(it, bx, by) {   /* where the pointer line meets the name */
    return [Math.max(bx, Math.min(bx + it.w, it.x)), it.y < by ? by : it.y > by + it.h ? by + it.h : by + it.h / 2];
  }
  function layout(map, w, h) {
    const block = furniture(), sx = map.W / w, sy = map.H / h, gap = 5;
    const covered = (x, y) => { const v = map.map[Math.floor(y * sy) * map.W + Math.floor(x * sx)]; return v >= 0; };
    const settle = it => {
      let best = null, score = 1e9;
      for (let r = 24; r < Math.max(w, h) * .62; r += r < 120 ? 16 : 26) {
        if (r > score) break;
        for (let a = 0; a < 24; a++) {
          const c = Math.cos(a * Math.PI / 12), s = Math.sin(a * Math.PI / 12);
          const bx = it.x + c * r + (c > .2 ? 0 : c < -.2 ? -it.w : -it.w / 2), by = it.y + s * r * .9 - it.h / 2;
          if (bx < 8 || by < 8 || bx + it.w > w - 8 || by + it.h > h - 8) continue;
          const X = bx + it.w + gap, Y = by + it.h + gap;
          if (block.some(q => bx < q[2] && X > q[0] && by < q[3] && Y > q[1])) continue;
          if (items.some(o => o !== it && o.on && bx < o.bx + o.w + gap && X > o.bx && by < o.by + o.h + gap && Y > o.by)) continue;
          let cost = r, hid = 0;
          for (let i = 0; i <= 4; i++) for (const f of [.15, .85]) if (covered(bx + it.w * i / 4.01, by + it.h * f)) hid++;
          cost += hid * (w < 575 ? 9 : 26);
          const end = tail(it, bx, by), me = [it.x, it.y];
          for (const o of items) if (o !== it && o.on) {
            const line = tail(o, o.bx, o.by);
            if (cross(me, end, [o.x, o.y], line)) cost += 90;
            if (through(me, end, o.bx, o.by, o) || through([o.x, o.y], line, bx, by, it)) cost += 160;   // a line running under a name
            if (o.x > bx - 4 && o.x < bx + it.w + 4 && o.y > by - 4 && o.y < by + it.h + 4) cost += 120;
          }
          if (cost < score) { score = cost; best = [bx, by]; }
        }
      }
      it.on = !!best; if (best) { it.bx = best[0]; it.by = best[1]; }
    };
    items.forEach(settle);
    for (let n = 0; n < 2; n++) items.forEach(it => { it.on = false; settle(it); });
    items.forEach(it => { it.dx = it.bx - it.x; it.dy = it.by - it.y; });
  }
  function build(w, h) {
    const st = state(), one = wanted.length === 1, tight = w < 575;
    const W = Math.min(340, Math.round(w / 2.6)), H = Math.max(40, Math.round(W * h / w)), map = survey(W, H);
    let list = [];
    wanted.forEach((id, rank) => {
      const s = map.seen[order.indexOf(id)];
      if (s && s.n >= 9 && (s.deep > 3 || topmost(id, (s.ax + .5) / W, (s.ay + .5) / H))) list.push({id, x: (s.ax + .5) * w / W, y: (s.ay + .5) * h / H, n: s.n, rank});
      else if (one) list.push({id, at: groups[id].worldToLocal(target(id)), n: 1, rank});
    });
    /* on a phone only the plainest few have room: the ones asked for first, then the largest */
    list.sort((a, b) => (a.rank < 4 ? a.rank - 1e6 : -a.n) - (b.rank < 4 ? b.rank - 1e6 : -b.n));
    if (tight) list = list.slice(0, st.explode ? 10 : 8);
    holder.classList.toggle("many", list.length > 6);
    holder.replaceChildren(svg); svg.replaceChildren();
    items = list.map(it => {
      if (!it.at) it.at = spot(it.id, it.x, it.y, w, h);
      const p = screen(it, w, h); it.x = p[0]; it.y = p[1];
      const btn = document.createElement("button");
      btn.textContent = text(it.id); btn.title = PARTS[it.id].n;
      btn.style.setProperty("--marker", SYS[PARTS[it.id].s].color);
      btn.onclick = () => pick(it.id);
      holder.append(btn);
      it.btn = btn; it.w = btn.offsetWidth; it.h = btn.offsetHeight;
      it.line = document.createElementNS(NS, "path"); it.dot = document.createElementNS(NS, "circle");
      it.dot.setAttribute("r", list.length > 6 ? 3 : 4); it.dot.setAttribute("fill", SYS[PARTS[it.id].s].color);
      svg.append(it.line, it.dot);
      return it;
    });
    layout(map, w, h);
  }
  function draw(w, h) {
    for (const it of items) {
      const [x, y, ahead] = screen(it, w, h), show = it.on && ahead && x > 0 && x < w && y > 0 && y < h;
      it.btn.style.visibility = show ? "" : "hidden"; it.dot.style.display = it.line.style.display = show ? "" : "none";
      if (!show) continue;
      it.x = x; it.y = y;
      const bx = Math.max(4, Math.min(w - it.w - 4, x + it.dx)), by = Math.max(4, Math.min(h - it.h - 4, y + it.dy)), e = tail(it, bx, by);
      it.btn.style.left = bx + "px"; it.btn.style.top = by + "px";
      it.line.setAttribute("d", "M" + e[0].toFixed(1) + "," + e[1].toFixed(1) + " L" + x.toFixed(1) + "," + y.toFixed(1));
      it.dot.setAttribute("cx", x); it.dot.setAttribute("cy", y);
    }
  }
  return {
    show(ids) {
      const same = ids.join() === wanted.join();
      wanted = ids; due = true; movedAt = same ? performance.now() : 0; key = "";
      if (!same || !ids.length) { items = []; holder.replaceChildren(); }
    },
    step() {
      const w = stage.clientWidth, h = stage.clientHeight, now = performance.now(), st = state();
      if (!w || !h || !wanted.length) return;
      if (st.busy) { if (items.length) { items = []; holder.replaceChildren(); } due = true; movedAt = now; return; }
      const k = cam.matrixWorld.elements.map(v => v.toFixed(4)).join() + w + "x" + h;
      if (k !== key) { if (key) movedAt = now; key = k; due = true; draw(w, h); }
      if (due && now - movedAt > SETTLE) { due = false; build(w, h); draw(w, h); }
    },
    list: () => items.map(it => ({id: it.id, on: it.on, x: it.x, y: it.y, box: [it.bx, it.by, it.w, it.h]}))
  };
}
