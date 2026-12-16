/* "Start here" learning path. Progress is kept on this device (store keys "path", "jobs", "prac"). */
import * as store from "./store.js";
import {PROCS} from "./data/jobs.js";
var $=function(id){return document.getElementById(id)};

var STEPS=[
  {id:"explore",tab:"tPart",title:"Explore the engine",
   text:"Select parts on the model or in the list. Read what each one does and which system it belongs to.",
   go:"Explore parts",need:3,count:function(p){return (p.parts||[]).length}},
  {id:"run",tab:null,title:"Start the engine and engage drive",
   text:"Use the helm: ON/OFF, wait for two beeps, START, then select F or R at idle and open the throttle.",
   go:"Show the helm",need:1,count:function(p){return p.drive?1:0}},
  {id:"service",tab:"tSvc",title:"Plan the service",
   text:"Enter engine hours and see which service is due and what it includes.",
   go:"Open service",need:1,count:function(p){return p.svc?1:0}},
  {id:"faults",tab:"tFault",title:"Learn the fault finder",
   text:"Work through a symptom and its causes, alarm lamps and emergency procedures.",
   go:"Open faults",need:1,count:function(p){return p.faults?1:0}},
  {id:"job",tab:"tJob",title:"Complete a guided job",
   text:"Follow a real service job step by step, with tools, torques and a check question at each step.",
   go:"Choose a job",need:1,count:function(){return jobsDone()}},
  {id:"practice",tab:"tPrac",title:"Diagnose a hidden fault",
   text:"Run the engine, read the gauges, inspect parts and name the cause.",
   go:"Start practice",need:1,count:function(){return store.get("prac",{solved:0}).solved||0}}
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
  var h='<div class="hero"><p class="eyebrow">Start here</p><h2>'+(done===STEPS.length?'Course complete. Nice work.':done?'Keep going: '+esc(next.title.toLowerCase()):'Learn the D2\u201160F in six steps')+'</h2>'+
    '<p>Each step uses the 3D engine and the helm. Your progress is saved on this device.</p>'+
    '<div class="meter" role="progressbar" aria-label="Course progress" aria-valuemin="0" aria-valuemax="'+STEPS.length+'" aria-valuenow="'+done+'"><i style="width:'+pct+'%"></i></div>'+
    '<p class="meterTxt"><b>'+done+' of '+STEPS.length+'</b> steps done</p></div><ol class="path">';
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
  setBadge("tJob",j?j+"/"+PROCS.length:"");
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
  if(s.tab)ctx.showTab(s.tab);else ctx.expandHelm();
});
