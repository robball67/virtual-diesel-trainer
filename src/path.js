/* "Start here" learning path. Progress is kept on this device (store keys "path", "jobs", "prac"). */
import * as store from "./store.js";
import {PROCS} from "./data/jobs.js";
import * as engine from "./homeengine.js";
var $=function(id){return document.getElementById(id)};

/* The five sections, in teaching order. The course row on the home page follows them. */
var STEPS=[
  {id:"explore",tab:"tPart",title:"Meet the engine",
   text:"What each part is and what it does, shown on the 3D model.",
   need:3,count:function(p){return (p.parts||[]).length}},
  {id:"operate",tab:"tOp",title:"Start and run it",
   text:"Checks before you start, starting up, and keeping the engine within safe limits.",
   need:1,count:function(p){return p.operate?1:0}},
  {id:"service",tab:"tSvc",title:"Service it",
   text:"What is due and when, then step-by-step jobs with the right tools.",
   need:1,count:function(){return jobsDone()},pct:function(){return jobsDone()/PROCS.length}},
  {id:"trouble",tab:"tFault",title:"Fix a problem",
   text:"Tell us what is wrong and we walk you through the checks, easiest first.",
   need:1,count:function(p){return p.trouble?1:0}},
  {id:"practice",tab:"tPrac",title:"Test yourself",
   text:"A fault is hidden in the engine. Read the gauges and name the cause.",
   need:1,count:function(){return store.get("prac",{solved:0}).solved||0}}
];
function jobsDone(){var all=store.get("jobs",null)||{};return PROCS.filter(function(p){return all[p.id]&&all[p.id].runs>0}).length}
function prog(){return store.get("path",null)||{parts:[]}}
function isDone(s,p){return s.count(p)>=s.need}

var ctx={showTab:function(){},expandHelm:function(){},welcome:function(){},startJob:function(){},resumeJob:function(){}};
export function init(o){ctx=o;render()}
export function mark(k,v){
  var p=prog();
  if(k==="part"){p.parts=p.parts||[];if(p.parts.indexOf(v)>=0)return;p.parts.push(v);if(p.parts.length>12)p.parts=p.parts.slice(-12)}
  else{if(p[k])return;p[k]=true}
  store.set("path",p);render();
}
/* Open a section by its id, as the welcome's last button does. */
export function go(id){var s=STEPS.filter(function(x){return x.id===id})[0];if(!s)return;ctx.showTab(s.tab);if(id==="operate")ctx.expandHelm()}
export function completed(){var p=prog();return STEPS.every(function(s){return isDone(s,p)})}

/* The home page: the engine you can open with a slider, two ways in (the next section, or a problem
   now), a half-finished job if there is one, three parts to know first, then the course as one row. */
var MIN={explore:"10 min",operate:"15 min",service:PROCS.length+" guided jobs",trouble:"5\u201310 min",practice:"20 scenarios"};
var NEXT={explore:"meet the engine",operate:"start the engine",service:"learn to service it",trouble:"learn to fix a problem",practice:"test yourself"};
var FIRST=[
  {pic:"rawpump",name:"Sea water pump",job:"impeller",go:"Learn to change the impeller",
   does:"A small rubber wheel inside, the impeller, pushes sea water through to cool the engine.",
   sign:"the temperature climbs, or little water comes out with the exhaust."},
  {pic:"belt",name:"Drive belt",job:"beltchange",go:"Learn to check the belt",
   does:"One belt turns the alternator, which charges the battery, and a cooling pump.",
   sign:"the battery stops charging and the engine runs hot."},
  {pic:"fuelfilter",name:"Fuel filter",job:"fuelfilter",go:"Learn to change the filter",
   does:"It keeps water and dirt out of the engine. The black button on top pumps air out of the fuel.",
   sign:"the engine is hard to start or loses power."}
];
function status(s,p,next){
  if(s.id==="explore"){var n=(p.parts||[]).length;if(n&&n<s.need)return n+" of "+s.need+" parts looked at"}
  if(s.id==="service"){var j=jobsDone();if(j)return j+" of "+PROCS.length+" jobs done"}
  if(s.id==="practice"){var c=s.count(p);if(c)return c+" solved"}
  return isDone(s,p)?"Done":MIN[s.id]+(s===next?", up next":"");
}
export function render(){
  var el=$("pStart");if(!el)return;
  var p=prog(),done=STEPS.filter(function(s){return isDone(s,p)}).length,next=null;
  STEPS.forEach(function(s){if(!next&&!isDone(s,p))next=s});
  var title,lede,main,time="";
  if(!next){title="You\u2019ve finished the course.";lede="Look back at any section, or keep testing yourself on hidden faults.";main="Try another scenario"}
  else if(done){title="Welcome back. Next, "+NEXT[next.id]+".";lede=next.text;main="Continue: "+next.title;time=MIN[next.id]}
  else{title="Know your engine before it lets you down.";lede="New to boat engines? Start here. Learn what each part does, and spot trouble early, on a Volvo Penta D2 you can take apart.";main="Start with the basics";time=MIN[next.id]}
  var h='<section class="hero"><div class="homeIn"><div class="heroText"><h1>'+esc(title)+'</h1><p class="heroLede">'+esc(lede)+'</p>';
  if(done){
    h+='<div class="heroProg"><div aria-hidden="true">';
    STEPS.forEach(function(s){h+='<i'+(isDone(s,p)?' class="on"':'')+'></i>'});
    h+='</div>'+done+' of 5 sections done</div>';
  }
  h+='<div class="heroBtns"><button class="go" data-step="'+(next?next.id:'practice')+'"><span>'+esc(main)+'</span>'+(time?'<small>'+esc(time)+'</small>':'')+'</button>'+
    '<button class="now" data-step="trouble">Something is wrong right now</button></div></div><div class="heroEng"></div></div></section>';
  /* A guided job left part way through comes first, so it is one tap to pick up again. */
  var jn=store.get("jobNow",null),jp=jn&&PROCS.filter(function(x){return x.id===jn.id})[0];
  if(jp)h+='<div class="homeIn"><section class="resume"><div><p class="eyebrow">Pick up where you left off</p><b>'+esc(jp.name)+'</b><span>Step '+(jn.i+1)+' of '+jp.steps.length+'</span></div>'+
    '<button class="primary" data-step="resume">Continue <span aria-hidden="true">\u2192</span></button></section></div>';
  h+='<section class="homeBand" aria-labelledby="firstT"><div class="homeIn"><h2 id="firstT">Three parts to know first</h2>'+
    '<p class="homeSub">You can check all three yourself, and each one gives you a sign when it needs attention.</p><div class="first">';
  FIRST.forEach(function(f){
    h+='<button data-first="'+f.job+'"><img src="assets/home/'+f.pic+'.webp" alt="" width="900" height="675" loading="lazy"><b>'+esc(f.name)+'</b>'+
      '<span>'+esc(f.does)+' <strong>The sign:</strong> '+esc(f.sign)+'</span><em>'+esc(f.go)+'</em></button>';
  });
  h+='</div></div></section><section class="homeBand course" aria-labelledby="courseT"><div class="homeIn"><h2 id="courseT">The whole course, about an hour</h2>'+
    '<p class="homeSub">Go in order or jump to what you need. No sign-up. Your progress is saved on this device.</p><ol class="clist">';
  STEPS.forEach(function(s){
    h+='<li><button data-step="'+s.id+'" class="'+(isDone(s,p)?'done':s===next?'cur':'')+'"'+(s===next?' aria-current="step"':'')+'>'+
      esc(s.title)+'<small>'+esc(status(s,p,next))+'</small></button></li>';
  });
  h+='</ol><p class="homeFoot">Training aid only: always follow the manual for your engine. '+
    '<button class="linkbtn" data-step="welcome">Replay the welcome</button> \u00b7 '+
    '<button class="linkbtn" data-step="reset">'+(armed?'Tap again to clear all progress':'Reset progress')+'</button></p></div></section>';
  el.innerHTML=h;engine.mount(el.querySelector(".heroEng"));
  badges(p);announce(p);
}
var armed=false;
/* When a section is newly finished, a short note says so and offers the next one. */
function announce(p){
  var told=store.get("pathDone",null),now=STEPS.filter(function(s){return isDone(s,p)}).map(function(s){return s.id});
  if(!told){store.set("pathDone",now);return}
  var fresh=now.filter(function(id){return told.indexOf(id)<0});
  if(!fresh.length)return;
  store.set("pathDone",now);
  var s=STEPS.filter(function(x){return x.id===fresh[fresh.length-1]})[0],next=null;
  STEPS.forEach(function(x){if(!next&&!isDone(x,p))next=x});
  toast(s,next);
}
var tEl=null,tT=0;
function toast(s,next){
  if(tEl)tEl.remove();clearTimeout(tT);
  tEl=document.createElement("div");tEl.className="toast";tEl.setAttribute("role","status");
  tEl.innerHTML='<span class="tk" aria-hidden="true">\u2713</span><div><b>Section done: '+esc(s.title)+'</b><span>'+
    (next?'Next up: '+esc(next.title)+'.':'That\u2019s all five sections. Well done.')+'</span></div>'+
    (next?'<button class="primary" data-next="'+next.id+'">Go</button>':'')+'<button class="tx" aria-label="Close">\u00d7</button>';
  document.body.appendChild(tEl);
  tEl.onclick=function(e){var b=e.target.closest("button");if(!b)return;var id=b.dataset.next;tEl.remove();tEl=null;
    if(id){var x=STEPS.filter(function(q){return q.id===id})[0];if(x){ctx.showTab(x.tab);if(id==="operate")ctx.expandHelm()}}};
  tT=setTimeout(function(){if(tEl){tEl.remove();tEl=null}},10000);
}
function badges(p){
  var j=jobsDone(),pr=store.get("prac",{solved:0}).solved||0,d=STEPS.filter(function(s){return isDone(s,p)}).length;
  setBadge("tSvc",j?j+"/"+PROCS.length:"");
  setBadge("tPrac",pr?String(pr):"");
}
function setBadge(id,t){
  var b=$(id);if(!b)return;var s=b.querySelector(".tb");
  if(!t){if(s)s.remove();return}
  if(!s){s=document.createElement("span");s.className="tb";b.appendChild(s)}
  if(s.textContent!==t)s.textContent=t;
}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-step],[data-first]");if(!b||!$("pStart").contains(b))return;
  if(b.dataset.first){ctx.startJob(b.dataset.first);return}
  var id=b.dataset.step;
  if(id==="reset"){
    if(!armed){armed=true;render();setTimeout(function(){if(armed){armed=false;render()}},5000);return}
    armed=false;["path","jobs","prac","terms","jobNow","tips"].forEach(store.del);store.set("pathDone",[]);render();return}
  if(id==="welcome"){ctx.welcome();return}
  if(id==="resume"){ctx.resumeJob();return}
  var s=STEPS.filter(function(x){return x.id===id})[0];if(!s)return;
  ctx.showTab(s.tab);if(id==="operate")ctx.expandHelm();
});
window.addEventListener("vdt:progress",function(){if(document.body.classList.contains("at-home"))render();else announce(prog())});
