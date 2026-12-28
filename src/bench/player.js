import {sizeText} from "../data/sizes.js";
/* The workbench: one job, full screen, one thing to do at a time.
   The engine takes the screen and a single card says what to do. Pressing the card's button (or the
   marker on the engine) does the step on the model; then the same button moves on. What the manual
   says, with its page number, is one tap away and never in the way. */
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));

export function createBench({store, still, onOpen, onClose, onDone}) {
  const el = document.createElement("section");
  el.id = "bench"; el.hidden = true; el.setAttribute("aria-label", "Service job");
  document.querySelector(".app").append(el);
  let job = null, scene = null, view = "intro", i = 0, t = 0, state = "ready", quiz = null, manual = false, builder = null;

  const now = () => job.steps[i];
  const save = () => { if (view === "step") store.set("jobNow", {id: job.id, i}); else if (view === "end") store.del("jobNow"); };
  function sync(snap) {
    if (!scene) return;
    scene.set(view === "intro" ? -1 : view === "end" ? job.steps.length : i, view === "step" ? t : 0, view === "step" && state === "ready", view === "step" ? now().act : "", snap);
  }
  const bar = () => '<div class="bBar"><p>' + esc(job.name) + '</p><button type="button" data-b="exit">Exit job</button></div>';
  function stages() {
    return '<ol class="bStages" aria-label="Stages">' + job.stages.map((s, k) => {
      const all = job.steps.filter(x => x.stage === k).length, first = job.steps.findIndex(x => x.stage === k);
      const done = view === "end" ? all : Math.max(0, Math.min(all, i - first + (state === "done" ? 1 : 0))), cur = view === "step" && now().stage === k;
      return '<li class="' + (cur ? "cur" : "") + '"' + (cur ? ' aria-current="step"' : "") + '><i><u style="width:' + Math.round(done / all * 100) + '%"></u></i><span>' + esc(s) + "</span></li>";
    }).join("") + "</ol>";
  }
  function render(focus) {
    let h = bar();
    if (view === "intro") {
      h += '<div class="bBody"><h2 tabindex="-1">' + esc(job.name) + "</h2><p class=\"bDo\">" + esc(job.intro) + '</p><h3>Have these ready</h3><ul class="bNeed">' + job.need.map(n => "<li>" + esc(n) + "</li>").join("") + "</ul></div>" +
        '<div class="bNav"><button type="button" class="primary" data-b="begin">Start the job</button></div><p class="bFoot">' + esc(job.time) + ", " + job.steps.length + " steps</p>";
    } else if (view === "step") {
      const s = now(), done = state === "done";
      h += stages() + '<div class="bBody"><p class="bNum">Step ' + (i + 1) + " of " + job.steps.length + '</p><h2 tabindex="-1">' + esc(s.t) + "</h2>" +
        '<p class="bDo" aria-live="polite">' + (done ? '<span class="bTick" aria-hidden="true"></span>' + esc(s.done) : esc(s.do)) + "</p>" +
        (!done && s.tool ? '<p class="bTool"><b>Use</b> ' + esc(s.tool) + "</p>" : "") + (!done && s.size ? '<p class="bTool bSize"><b>Size</b> ' + esc(sizeText(s.size)) + "</p>" : "") + (!done && s.warn ? '<p class="bWarn">' + esc(s.warn) + "</p>" : "") + "</div>" +
        '<div class="bNav"><button type="button" data-b="back">Back</button><button type="button" class="primary" data-b="' + (done ? "next" : "act") + '"' + (state === "playing" ? " disabled" : "") + ">" + esc(done ? (i === job.steps.length - 1 ? "Finish" : "Next") : s.act) + "</button></div>" +
        '<div class="bFoot"><button type="button" class="linkbtn" data-b="manual" aria-expanded="' + manual + '">What the manual says</button>' + (done ? '<button type="button" class="linkbtn" data-b="again">Show me again</button>' : "") + "</div>";
      if (manual) h += '<div class="bManual" role="dialog" aria-label="What the manual says"><div class="bBar"><p>What the manual says</p><button type="button" data-b="manual">Close</button></div>' +
        s.man.map(m => "<blockquote><p>" + esc(m[0]) + "</p><cite>" + esc(m[1]) + "</cite></blockquote>").join("") +
        (s.size ? '<p class="bTip"><b>Where the size comes from.</b> ' + esc(s.size.why) + "</p>" : "") +
        (s.tip ? '<p class="bTip"><b>Practical tip, not from the manual.</b> ' + esc(s.tip) + "</p>" : "") + '<p class="bTip">In our words. Always work from the manual for your exact engine.</p></div>';
    } else if (quiz) {
      const q = job.quiz[quiz.n], got = quiz.pick === q.a;
      h += '<div class="bBody"><p class="bNum">Question ' + (quiz.n + 1) + " of " + job.quiz.length + '</p><h2 tabindex="-1">' + esc(q.q) + '</h2><div class="bOpts">' +
        q.o.map((o, k) => '<button type="button" data-pick="' + k + '" class="' + (quiz.pick === k ? (got ? "good" : "bad") : "") + '"' + (got ? " disabled" : "") + ">" + esc(o) + "</button>").join("") + "</div>" +
        '<p class="bDo" aria-live="polite">' + (quiz.pick === null ? "" : got ? esc(q.why) : "Not that one. Try again.") + "</p></div>" +
        '<div class="bNav"><button type="button" data-b="quizend">Stop</button><button type="button" class="primary" data-b="quiznext"' + (got ? "" : " disabled") + ">" + (quiz.n === job.quiz.length - 1 ? "Done" : "Next") + "</button></div>";
    } else {
      h += stages() + '<div class="bBody"><h2 tabindex="-1">Job done</h2><p class="bDo">' + esc(job.closing) + "</p></div>" +
        '<div class="bNav"><button type="button" data-b="quiz">Test yourself</button><button type="button" class="primary" data-b="exit">Finish</button></div>' +
        '<div class="bFoot"><button type="button" class="linkbtn" data-b="restart">Do it again</button></div>';
    }
    el.innerHTML = h; el.dataset.view = view;
    if (focus) { const f = el.querySelector(manual ? ".bManual button" : focus); if (f) f.focus({preventScroll: true}); }
  }
  function go(n, snap) {
    i = n; t = 0; state = "ready"; manual = false; view = "step"; save(); render("h2"); sync(snap);
  }
  function act() {
    if (view !== "step" || state !== "ready") return;
    manual = false; state = "playing"; t = 0; render("h2"); sync();
    if (still || !scene) finish();
  }
  function finish() { t = 1; state = "done"; render('[data-b="next"]'); sync(); }
  function press(b) {
    if (b === "exit") return api.close();
    if (b === "begin" || b === "restart") return go(0);
    if (b === "act") return act();
    if (b === "again") { state = "ready"; t = 0; return act(); }
    if (b === "manual") { manual = !manual; return render(manual ? ".bManual button" : '[data-b="manual"]'); }
    if (b === "back") {
      if (state !== "ready") return go(i);
      if (i > 0) return go(i - 1);
      view = "intro"; store.del("jobNow"); render("h2"); return sync();
    }
    if (b === "next") {
      if (state !== "done") return;
      if (i < job.steps.length - 1) return go(i + 1);
      view = "end"; quiz = null; manual = false; save(); render("h2"); sync(); return onDone(job);
    }
    if (b === "quiz") { quiz = {n: 0, pick: null}; return render("h2"); }
    if (b === "quiznext") { quiz = quiz.n < job.quiz.length - 1 ? {n: quiz.n + 1, pick: null} : null; return render("h2"); }
    if (b === "quizend") { quiz = null; return render("h2"); }
  }
  el.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pick !== undefined) { quiz.pick = +b.dataset.pick; return render('[data-b="quiznext"]:not(:disabled)'); }
    if (b.dataset.b) press(b.dataset.b);
  });
  window.addEventListener("keydown", e => {
    if (!job || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") { if (manual) press("manual"); }
    else if (view === "step" && !manual && e.key === "ArrowRight") press(state === "done" ? "next" : "act");
    else if (view === "step" && !manual && e.key === "ArrowLeft") press("back");
    else return;
    e.preventDefault();
  });
  const api = {
    get on() { return !!job; }, get turning() { return scene ? scene.turning : 0; }, act,
    /* the 3D stage arrives after the page does; build = this job's props */
    attach(s, builders) { scene = s; builder = builders; s.hot.addEventListener("click", act); if (job) { scene.open(builder[job.id]); sync(true); } },
    open(j, at) {
      if (job) api.close(true);
      job = j; quiz = null; manual = false; i = 0; t = 0; state = "ready"; view = at === undefined ? "intro" : "step";
      document.body.classList.add("bench"); el.hidden = false; onOpen(j);
      if (scene) scene.open(builder[j.id]);
      if (at === undefined) { render("h2"); sync(true); } else go(Math.min(at, j.steps.length - 1), true);
    },
    close(quiet) {
      if (!job) return;
      const j = job; job = null; el.hidden = true; el.innerHTML = ""; document.body.classList.remove("bench");
      if (scene) scene.close();
      if (!quiet) onClose(j);
    },
    step(dt) {
      if (!job || !scene) return;
      if (state === "playing") { t = Math.min(1, t + dt / now().secs); if (t >= 1) finish(); else sync(); }
      scene.step(dt);
    },
    repaint() { if (job && scene) scene.repaint(); },
    resize() { if (job && scene) scene.resize(); }
  };
  return api;
}
