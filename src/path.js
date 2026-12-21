/* "Start here" learning path. Progress is kept on this device (store keys "path", "jobs", "prac"). */
import * as store from "./store.js";
import {PROCS} from "./data/jobs.js";
var $=function(id){return document.getElementById(id)};

/* The five sections, in teaching order. The course band on the home page follows them. */
var ICONS={explore:"M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5",operate:"M7 5a9 9 0 1 0 10 0M12 2v9",service:"M14 6l4-4 4 4-4 4M18 6L7 17l-3 1 1-3",
  trouble:"M12 3l9 16H3zM12 10v4M12 17v.5",practice:"M4 12l5 5L20 6"};
var STEPS=[
  {id:"explore",tab:"tPart",title:"Meet the engine",
   text:"What each part is and what it does, shown on the 3D model.",meta:function(){return "About 10 minutes"},
   need:3,count:function(p){return (p.parts||[]).length}},
  {id:"operate",tab:"tOp",title:"Start and run it",
   text:"Checks before you start, starting up, and keeping the engine within safe limits.",meta:function(){return "12 steps · about 15 minutes"},
   need:1,count:function(p){return p.operate?1:0}},
  {id:"service",tab:"tSvc",title:"Service it",
   text:"What is due and when, then step-by-step jobs with the right tools.",meta:function(){return PROCS.length+" guided jobs"},
   need:1,count:function(){return jobsDone()},pct:function(){return jobsDone()/PROCS.length}},
  {id:"trouble",tab:"tFault",title:"Fix a problem",
   text:"Tell us what is wrong and we walk you through the checks, easiest first.",meta:function(){return "14 problems"},
   need:1,count:function(p){return p.trouble?1:0}},
  {id:"practice",tab:"tPrac",title:"Test yourself",
   text:"A fault is hidden in the engine. Read the gauges and name the cause.",meta:function(){var n=store.get("prac",{solved:0}).solved||0;return n?n+" solved":"20 scenarios"},
   need:1,count:function(){return store.get("prac",{solved:0}).solved||0}}
];
function jobsDone(){var all=store.get("jobs",null)||{};return PROCS.filter(function(p){return all[p.id]&&all[p.id].runs>0}).length}
function prog(){return store.get("path",null)||{parts:[]}}
function isDone(s,p){return s.count(p)>=s.need}

var ctx={showTab:function(){},expandHelm:function(){},welcome:function(){},glossary:function(){},resumeJob:function(){}};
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

/* The home page leads with the engine: one line on why it matters, one way in to learn,
   one way in for a problem now, then the course with each section's progress, and small links. */
var QUICK=[["operate","Heading out"],["service","Service"],["practice","Test yourself"]];
var MIN={explore:"10 min",operate:"15 min",service:"10\u201330 min a job",trouble:"5\u201310 min",practice:"5 min a scenario"};
function status(s,p){
  if(s.id==="explore"){var n=(p.parts||[]).length;return n>=s.need?"Done":n?n+" of "+s.need+" parts looked at":""}
  if(s.id==="service"){var j=jobsDone();return j?j+" of "+PROCS.length+" jobs done":""}
  if(s.id==="practice"){var c=s.count(p);return c?c+" solved":""}
  return isDone(s,p)?"Done":"";
}
export function render(){
  var el=$("pStart");if(!el)return;
  var p=prog(),done=STEPS.filter(function(s){return isDone(s,p)}).length,next=null;
  STEPS.forEach(function(s){if(!next&&!isDone(s,p))next=s});
  var go=next?(done?'Continue: '+next.title:'Start learning'):'Review the engine',meta;
  if(!next)meta='You\u2019ve finished all five sections. Review any of them, or keep testing yourself.';
  else if(done)meta='Section '+(STEPS.indexOf(next)+1)+' of 5. Your progress is saved on this device.';
  else meta='Five short sections, about an hour in all. No sign-up, and your progress is saved on this device.';
  var h='<section class="hero"><div class="heroText">'+
    '<h1>Know your engine before it lets you down.</h1>'+
    '<p class="heroLede">Small problems give warning signs before they leave you stuck. Learn to read them on a Volvo Penta D2, in 3D.</p>'+
    '<div class="heroBtns"><button class="go" data-step="'+(next?next.id:'explore')+'">'+esc(go)+' <span aria-hidden="true">\u2192</span></button>'+
    '<button class="now" data-step="trouble"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 20h20L12 3zM12 10v4M12 17h.01"/></svg>I have a problem right now</button></div>'+
    '<div class="heroMeta"><ol class="dots" aria-label="'+done+' of 5 sections done">';
  STEPS.forEach(function(s){h+='<li class="'+(isDone(s,p)?'on':s===next?'cur':'')+'" title="'+esc(s.title)+'"></li>'});
  h+='</ol><span>'+esc(meta)+'</span></div></div>'+
    '<button class="heroImg" data-step="explore" aria-label="Explore the engine in 3D"><img src="assets/home-engine.webp" alt="" width="1185" height="906"></button></section>';
  /* A guided job left part way through comes first, so it is one tap to pick up again. */
  var jn=store.get("jobNow",null),jp=jn&&PROCS.filter(function(x){return x.id===jn.id})[0];
  if(jp)h+='<section class="resume"><div><p class="eyebrow">Pick up where you left off</p><b>'+esc(jp.name)+'</b><span>Step '+(jn.i+1)+' of '+jp.steps.length+'</span></div>'+
    '<button class="primary" data-step="resume">Continue <span aria-hidden="true">\u2192</span></button></section>';
  /* The course, Headspace style: numbered sessions with their time up front and a tick when done. */
  h+='<section class="course" aria-labelledby="courseT"><div class="courseHead"><h2 id="courseT">Your course</h2><span>'+done+' of 5 done</span></div>'+
    '<div class="cbar" aria-hidden="true"><i style="width:'+Math.round(done/5*100)+'%"></i></div><ol class="clist">';
  STEPS.forEach(function(s,i){
    var d=isDone(s,p),cur=s===next,st=status(s,p);
    h+='<li><button data-step="'+s.id+'" class="'+(d?'done':cur?'cur':'')+'"'+(cur?' aria-current="step"':'')+'>'+
      '<span class="cn" aria-hidden="true">'+(d?'\u2713':i+1)+'</span><span class="ct"><b>'+esc(s.title)+'</b><span>'+esc(s.text)+'</span>'+
      '<small>'+esc(MIN[s.id])+(st?' \u00b7 <em>'+esc(st)+'</em>':'')+(cur?' \u00b7 <em>Up next</em>':'')+'</small></span>'+
      '<span class="ca" aria-hidden="true">\u203a</span></button></li>';
  });
  h+='</ol>';
  var tw=terms?terms():0,pr=store.get("prac",{solved:0}).solved||0;
  h+='<p class="cstats"><span><b>'+jobsDone()+'</b> of '+PROCS.length+' service jobs</span><span><b>'+pr+'</b> scenarios solved</span>'+
    '<span><button class="linkbtn" data-step="gloss"><b>'+tw+'</b> of '+GLOSSARY_N+' engine words looked up</button></span></p></section>';
  h+='<nav class="quick" aria-label="Go straight to"><span>Or go straight to</span>';
  QUICK.forEach(function(q){h+='<button class="linkbtn" data-step="'+q[0]+'">'+esc(q[1])+'</button>'});
  h+='</nav><p class="homeFoot">Training aid only: always follow the manual for your engine. '+
    '<button class="linkbtn" data-step="welcome">Replay the welcome</button> \u00b7 '+
    '<button class="linkbtn" data-step="reset">'+(armed?'Tap again to clear all progress':'Reset progress')+'</button></p>';
  el.innerHTML=h;
  badges(p);announce(p);
}
var armed=false,terms=null,GLOSSARY_N=0;
export function setTerms(fn,n){terms=fn;GLOSSARY_N=n}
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
  var b=e.target.closest&&e.target.closest("[data-step]");if(!b||!$("pStart").contains(b))return;
  var id=b.dataset.step;
  if(id==="reset"){
    if(!armed){armed=true;render();setTimeout(function(){if(armed){armed=false;render()}},5000);return}
    armed=false;["path","jobs","prac","terms","jobNow","tips"].forEach(store.del);store.set("pathDone",[]);render();return}
  if(id==="welcome"){ctx.welcome();return}
  if(id==="gloss"){ctx.glossary();return}
  if(id==="resume"){ctx.resumeJob();return}
  var s=STEPS.filter(function(x){return x.id===id})[0];if(!s)return;
  ctx.showTab(s.tab);if(id==="operate")ctx.expandHelm();
});
window.addEventListener("vdt:progress",function(){if(document.body.classList.contains("at-home"))render();else announce(prog())});
