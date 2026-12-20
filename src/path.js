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

/* The home page leads with the engine: one line on why it matters, one way in to learn,
   one way in for a problem now, and small links to the rest. */
var QUICK=[["operate","Heading out"],["service","Service"],["practice","Test yourself"]];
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
  h+='<nav class="quick" aria-label="Go straight to"><span>Or go straight to</span>';
  QUICK.forEach(function(q){h+='<button class="linkbtn" data-step="'+q[0]+'">'+esc(q[1])+'</button>'});
  h+='</nav><p class="homeFoot">Training aid only: always follow the manual for your engine. <button class="linkbtn" data-step="reset">Reset progress</button></p>';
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
