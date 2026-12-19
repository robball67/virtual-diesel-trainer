/* "Start here" learning path. Progress is kept on this device (store keys "path", "jobs", "prac"). */
import * as store from "./store.js";
import {PROCS} from "./data/jobs.js";
var $=function(id){return document.getElementById(id)};

/* The five sections, in teaching order. The home page shows one tile each. */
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

export function render(){
  var el=$("pStart");if(!el)return;
  var p=prog(),done=STEPS.filter(function(s){return isDone(s,p)}).length,next=null;
  STEPS.forEach(function(s){if(!next&&!isDone(s,p))next=s});
  var h='<div class="homeTop"><div><h1>Learn your boat\u2019s engine, one step at a time</h1>'+
    '<p>No experience needed. Work through the five sections in order, or jump to what you need today.</p></div>'+
    (next?'<button class="resume" data-step="'+next.id+'"><span><b>'+(done?'Pick up where you left off':'Start here')+'</b><small>'+(STEPS.indexOf(next)+1)+' of 5 · '+esc(next.title)+'</small></span><i aria-hidden="true">\u2192</i></button>'
      :'<p class="resume doneAll"><b>All five sections done.</b> Nice work.</p>')+'</div><ol class="tiles">';
  STEPS.forEach(function(s,i){
    var ok=isDone(s,p),cur=s===next,pct=Math.round(Math.min(1,s.pct?s.pct(p):s.count(p)/s.need)*100);
    h+='<li class="tile'+(cur?' cur':'')+(ok?' done':'')+'"><div class="tileTop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ICONS[s.id]+'"/></svg><span>'+(ok?'\u2713 Done':(i+1)+' of 5')+'</span></div>'+
      '<h2>'+esc(s.title)+'</h2><p>'+esc(s.text)+'</p><small>'+esc(s.meta())+'</small>'+
      '<span class="bar" role="progressbar" aria-label="'+esc(s.title)+' progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></span>'+
      '<button data-step="'+s.id+'">'+(ok?'Review':cur&&pct>0?'Continue':'Open')+'</button></li>';
  });
  h+='</ol><p class="homeFoot">Your progress is saved on this device. Training aid only: always follow the manual for your engine. <button class="linkbtn" data-step="reset">Reset progress</button></p>';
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
