/* First-run welcome for a new boat owner: four short screens, one question each, then a plan.
   Shown once on the first visit to the home page (store key "welcome"); "Replay the welcome"
   on the home page and in the help dialog opens it again. Every screen can be skipped. */
import * as store from "./store.js";
var $=function(id){return document.getElementById(id)};

var LEVELS=[
  ["new","Nothing yet","I\u2019m new to engines and want to start from the beginning."],
  ["some","A little","I\u2019ve checked the oil or watched someone service it."],
  ["sure","Quite a bit","I\u2019ve done some of my own servicing."]
];
var GOALS=[
  ["learn","Learn my engine properly","A short course, one section at a time.","explore"],
  ["out","Get ready to head out","Checks before you start, then starting up.","operate"],
  ["now","Something is wrong right now","Calm, step-by-step checks, easiest first.","trouble"],
  ["svc","A service is due","What to do and how, with the tools listed.","service"]
];
var GO={explore:"Start: Meet the engine",operate:"Open the pre-start checks",trouble:"Find the problem",service:"Open Service",practice:"Try a hidden-fault scenario"};

var d=null,step=0,ans={},ctx={go:function(){}};
function build(){
  d=document.createElement("dialog");d.id="welcome";d.setAttribute("aria-labelledby","wTitle");
  document.body.appendChild(d);
  d.addEventListener("cancel",function(){finish(null)});
  d.addEventListener("click",function(e){
    var b=e.target.closest("button");if(!b)return;
    if(b.dataset.w==="skip")finish(null);
    else if(b.dataset.w==="next"){step++;paint()}
    else if(b.dataset.w==="back"){step=Math.max(0,step-1);paint()}
    else if(b.dataset.level){ans.level=b.dataset.level;step=2;paint()}
    else if(b.dataset.goal){ans.goal=b.dataset.goal;step=3;paint()}
    else if(b.dataset.w==="go")finish(target());
  });
}
/* Someone confident who just wants to learn is pointed at the scenarios; everyone else follows their goal. */
function target(){
  var g=GOALS.filter(function(x){return x[0]===ans.goal})[0];
  if(!g)return "explore";
  if(g[0]==="learn"&&ans.level==="sure")return "practice";
  return g[3];
}
function dots(){var h='<ol class="wDots" aria-label="Step '+(step+1)+' of 4">';for(var i=0;i<4;i++)h+='<li class="'+(i<step?"on":i===step?"cur":"")+'"></li>';return h+'</ol>'}
function head(){return '<div class="wTop">'+(step?'<button type="button" class="linkbtn" data-w="back">Back</button>':'<span></span>')+dots()+'<button type="button" class="linkbtn" data-w="skip">Skip</button></div>'}
function paint(){
  var h=head();
  if(step===0){
    h+='<img class="wImg" src="assets/home/open-00.webp" alt="" width="1200" height="900">'+
      '<h2 id="wTitle">Welcome aboard</h2>'+
      '<p class="wLede">This trainer teaches you the diesel engine in your boat, one small step at a time, on a 3D model you can turn and take apart.</p>'+
      '<ul class="wTicks"><li>No sign-up. Your progress stays on this device.</li><li>Short sections of 10 to 15 minutes.</li><li>Every engine word can be tapped for a plain meaning.</li></ul>'+
      '<button type="button" class="wMain" data-w="next">Let\u2019s go</button>';
  }else if(step===1){
    h+='<h2 id="wTitle">How much do you know about engines?</h2><p class="wLede">There\u2019s no wrong answer. It helps us suggest where to start.</p><div class="wOpts">'+
      LEVELS.map(function(l){return '<button type="button" data-level="'+l[0]+'"'+(ans.level===l[0]?' aria-pressed="true"':'')+'><b>'+l[1]+'</b><span>'+l[2]+'</span></button>'}).join("")+'</div>';
  }else if(step===2){
    h+='<h2 id="wTitle">What would help most today?</h2><p class="wLede">You can do all of these later.</p><div class="wOpts">'+
      GOALS.map(function(g){return '<button type="button" data-goal="'+g[0]+'"'+(ans.goal===g[0]?' aria-pressed="true"':'')+(g[0]==="now"?' class="wNow"':'')+'><b>'+g[1]+'</b><span>'+g[2]+'</span></button>'}).join("")+'</div>';
  }else{
    var t=target(),plan;
    if(t==="trouble")plan='We\u2019ll ask what you\u2019re noticing, then walk through the checks one at a time, easiest first. If it needs an engineer, we\u2019ll say so.';
    else if(t==="operate")plan='Tick through the checks before you start, then use the helm to start and run the engine the right way. About 15 minutes.';
    else if(t==="service")plan='Enter your engine hours to see what\u2019s due, then pick a guided job. Each one lists what you need before step 1.';
    else if(t==="practice")plan='Jump into a scenario: a fault is hidden in the engine and you read the gauges to find it. The course is there whenever you want a refresher.';
    else plan=(ans.level==="new"?'Start with the parts: what each one does, in plain words. Then starting up, servicing, fixing problems and a test.':'Five short sections, about an hour in all. Skip ahead any time from the home page.');
    h+='<h2 id="wTitle">Here\u2019s your plan</h2><p class="wLede">'+plan+'</p>'+
      '<section class="wHow"><h3>Three things to know</h3><ul>'+
      '<li><span class="wI" aria-hidden="true">Aa</span><div><b>Tap a <span class="term demo">dotted word</span></b> to see what it means.</div></li>'+
      '<li><span class="wI" aria-hidden="true">\u21bb</span><div><b>Drag the engine</b> to turn it, and tap a part to learn about it.</div></li>'+
      '<li><span class="wI" aria-hidden="true">\u2713</span><div><b>Your progress is saved</b> on this device. Pick up where you left off from the home page.</div></li>'+
      '</ul></section>'+
      '<button type="button" class="wMain" data-w="go">'+GO[t]+' <span aria-hidden="true">\u2192</span></button>'+
      '<p class="wFine">A training aid: always follow the manual for your own engine.</p>';
  }
  d.innerHTML=h;
  var f=d.querySelector(".wMain,.wOpts button");if(f)f.focus({preventScroll:true});
  d.scrollTop=0;
}
function finish(to){
  var w=store.get("welcome",{});w.done=1;if(ans.level)w.level=ans.level;if(ans.goal)w.goal=ans.goal;store.set("welcome",w);
  if(d.open)d.close();
  window.dispatchEvent(new Event("vdt:progress"));
  if(to)ctx.go(to);
}
export function open(){if(!d)build();step=0;ans={};var w=store.get("welcome",{});ans.level=w.level;ans.goal=w.goal;paint();d.showModal();var f=d.querySelector(".wMain");if(f)f.focus({preventScroll:true})}
export function level(){return store.get("welcome",{}).level||""}
/* First visit: only on the home page, and not for anyone who already has progress from before this existed. */
export function init(o){
  ctx=o;
  var old=store.get("path",null)||store.get("jobs",null)||store.get("prac",null);
  var w=store.get("welcome",null);
  if(!w&&old){store.set("welcome",{done:1});return}
  if(!w&&document.body.classList.contains("at-home"))open();
}

/* One-time tips: the first time each section opens, a short note says how to use it. */
var TIPS={
  tPart:"Tap any part on the engine, or pick one from the list. Drag to turn the engine round; pinch or use + and \u2212 to zoom.",
  tOp:"Tick the checks before you start, then use the helm: press ON/OFF, wait for the two beeps, then START. Each step ticks itself off.",
  tSvc:"Pick a guided job. Each one lists what you need first, then goes one step at a time with a quick check after each.",
  tFault:"Choose what you\u2019re noticing. We start with the easiest, most likely checks, one at a time.",
  tPrac:"A fault is hidden in the engine. Start it, watch the gauges and look around, then name the cause. There\u2019s no score to lose."
};
var tipEl=null;
export function tip(tab){
  var seen=store.get("tips",{});if(tipEl){tipEl.remove();tipEl=null}
  if(!TIPS[tab]||seen[tab])return;
  var aside=document.querySelector("aside"),pane=$({tPart:"pPart",tOp:"pOp",tSvc:"pSvc",tFault:"pFault",tPrac:"pPrac"}[tab]);if(!aside||!pane)return;
  tipEl=document.createElement("div");tipEl.className="tip";tipEl.setAttribute("role","note");
  tipEl.innerHTML='<span class="tipI" aria-hidden="true">i</span><p></p><button type="button">Got it</button>';
  tipEl.querySelector("p").textContent=TIPS[tab];
  tipEl.querySelector("button").onclick=function(){var s=store.get("tips",{});s[tab]=1;store.set("tips",s);tipEl.remove();tipEl=null};
  aside.insertBefore(tipEl,pane);
}
