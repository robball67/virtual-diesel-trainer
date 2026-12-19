/* "Start here" learning path. Progress is kept on this device (store keys "path", "jobs", "prac"). */
import * as store from "./store.js";
import {PROCS} from "./data/jobs.js";
var $=function(id){return document.getElementById(id)};

/* One step per section of the trainer, in teaching order. */
var STEPS=[
  {id:"explore",tab:"tPart",title:"Engine parts",
   text:"Meet the engine one system at a time: fuel, cooling, lubrication, electrics and the saildrive. Open at least three parts.",
   go:"Explore parts",need:3,count:function(p){return (p.parts||[]).length}},
  {id:"operate",tab:"tOp",title:"Start and operate",
   text:"Do the pre-start checks, start the engine, warm it up, cruise within its limits and shut it down. The steps tick off as you use the helm.",
   go:"Start the engine",need:1,count:function(p){return p.operate?1:0}},
  {id:"service",tab:"tSvc",title:"Servicing",
   text:"See which service is due for your hours, then complete a guided job with tools, torques and a check at each step.",
   go:"Choose a job",need:1,count:function(){return jobsDone()}},
  {id:"trouble",tab:"tFault",title:"Troubleshoot",
   text:"Pick a problem and work through the checks, one at a time, easiest first, until you find the cause.",
   go:"Troubleshoot a problem",need:1,count:function(p){return p.trouble?1:0}},
  {id:"practice",tab:"tPrac",title:"Scenario tester",
   text:"A fault is hidden in the engine. Run it, read the gauges, inspect parts and name the cause.",
   go:"Start a scenario",need:1,count:function(){return store.get("prac",{solved:0}).solved||0}}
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
  var pct=Math.round(done/STEPS.length*100);
  var h='<div class="hero"><p class="eyebrow">Start here</p><h2>'+(done===STEPS.length?'Course complete. Nice work.':done?'Keep going: '+esc(next.title.toLowerCase()):'Learn the D2\u201160F in five sections')+'</h2>'+
    '<p>Work through the sections in order: know the parts, run the engine, service it, fix it, then test yourself. Progress is saved on this device.</p>'+
    '<div class="meter" role="progressbar" aria-label="Course progress" aria-valuemin="0" aria-valuemax="'+STEPS.length+'" aria-valuenow="'+done+'"><i style="width:'+pct+'%"></i></div>'+
    '<p class="meterTxt"><b>'+done+' of '+STEPS.length+'</b> sections done</p></div><ol class="path">';
  STEPS.forEach(function(s,i){
    var ok=isDone(s,p),n=s.count(p),isNext=s===next;
    h+='<li class="'+(ok?'done':isNext?'next':'')+'"><span class="num" aria-hidden="true">'+(ok?'✓':i+1)+'</span><div><h4>'+esc(s.title)+(s.need>1&&!ok?' <small>'+n+'/'+s.need+'</small>':'')+'</h4><p>'+esc(s.text)+'</p>'+
      '<button data-step="'+s.id+'"'+(isNext?' class="primary"':'')+'>'+(ok?'Do it again':esc(s.go))+'</button></div></li>';
  });
  h+='</ol><p class="muted small">Training concept only. Always work from the manufacturer’s manual for your exact engine. <button class="linkbtn" data-step="reset">Reset progress</button></p>';
  el.innerHTML=h;
  badges(p);
}
function badges(p){
  var j=jobsDone(),pr=store.get("prac",{solved:0}).solved||0,d=STEPS.filter(function(s){return isDone(s,p)}).length;
  setBadge("tStart",d+"/"+STEPS.length);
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
