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
function jobsDone(){var all=store.get("jobs",{});return PROCS.filter(function(p){return all[p.id]&&all[p.id].runs>0}).length}
function prog(){return store.get("path",{parts:[]})}
function isDone(s,p){return s.count(p)>=s.need}

var ctx={showTab:function(){},expandHelm:function(){}};
export function init(o){ctx=o;render()}
export function mark(k,v){
  var p=prog();
  if(k==="part"){p.parts=p.parts||[];if(p.parts.indexOf(v)>=0)return;p.parts.push(v);if(p.parts.length>12)p.parts=p.parts.slice(-12)}
  else{if(p[k])return;p[k]=true}
  store.set("path",p);render();
}
export function completed(){var p=prog();return STEPS.every(function(s){return isDone(s,p)})}

/* The home page asks what the person needs today: four plain choices, then the full course below. */
var CHOICES=[
  {step:"operate",tone:"",icon:"M12 3v9M6.3 7.3a8 8 0 1 0 11.4 0",title:"I\u2019m heading out on the boat",
   text:"Checks before you start, starting up, and what the gauges should read."},
  {step:"trouble",tone:" warn",icon:"M12 3 2 20h20L12 3zM12 10v4M12 17h.01",title:"Something is wrong",
   text:"A warning symbol, a strange noise, smoke or overheating. We walk you through the checks."},
  {step:"service",tone:"",icon:"M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7M5 19l-2 2",title:"It\u2019s time for a service",
   text:"What is due and when, then guided jobs like the oil change and impeller."},
  {step:"explore",tone:"",icon:"M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",title:"I want to learn the engine",
   text:"Explore every part on the 3D model and what it does, at your own pace."}
];
export function render(){
  var el=$("pStart");if(!el)return;
  var p=prog(),done=STEPS.filter(function(s){return isDone(s,p)}).length,next=null;
  STEPS.forEach(function(s){if(!next&&!isDone(s,p))next=s});
  var h='<div class="homeTop"><h1>What do you need today?</h1><p>Pick the one that fits. Each takes you straight to plain, step-by-step help.</p></div><div class="choices">';
  CHOICES.forEach(function(c){
    h+='<button class="choice'+c.tone+'" data-step="'+c.step+'"><span class="ci"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+c.icon+'"/></svg></span>'+
      '<span class="ct"><b>'+esc(c.title)+'</b><span>'+esc(c.text)+'</span></span><i aria-hidden="true">\u2192</i></button>';
  });
  h+='</div><div class="course"><div class="courseText">';
  if(!next)h+='<b>You\u2019ve finished the full course</b><span>All five sections done. Review any of them, or keep testing yourself.</span>';
  else if(done)h+='<b>Carry on with the full course</b><span>Next: '+esc(next.title)+' ('+(STEPS.indexOf(next)+1)+' of 5). Your progress is saved on this device.</span>';
  else h+='<b>New to engines? Take the full course</b><span>Five short sections in order, about an hour in total. Your progress is saved.</span>';
  h+='<ol class="dots" aria-label="'+done+' of 5 sections done">';
  STEPS.forEach(function(s){h+='<li class="'+(isDone(s,p)?'on':s===next?'cur':'')+'" title="'+esc(s.title)+'"></li>'});
  h+='</ol></div><div class="courseBtns">'+(next?'<button class="go" data-step="'+next.id+'">'+(done?'Continue':'Start the course')+'</button>':'<button class="go" data-step="explore">Review</button>')+
    '<button class="linkbtn" data-step="practice">Test yourself</button></div></div>';
  h+='<p class="homeFoot">Training aid only: always follow the manual for your engine. <button class="linkbtn" data-step="reset">Reset progress</button></p>';
  el.innerHTML=h;
  badges(p);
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
  if(id==="reset"){store.set("path",{parts:[]});render();return}
  var s=STEPS.filter(function(x){return x.id===id})[0];if(!s)return;
  ctx.showTab(s.tab);if(id==="operate")ctx.expandHelm();
});
