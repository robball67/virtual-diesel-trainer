/* The landing page and the Maintenance page, and the progress behind them. Progress is kept on this device (store keys "path", "jobs", "prac"). */
import * as store from "./store.js";
import {PROCS} from "./data/jobs.js";
var $=function(id){return document.getElementById(id)};

/* The four options on the landing page, in order. pic is the engine as it looks for that option. */
var STEPS=[
  {id:"explore",tab:"tPart",title:"Introduction to the engine",pic:"intro",
   text:"See each part on a 3D model and learn what it does.",
   need:3,count:function(p){return (p.parts||[]).length}},
  {id:"service",tab:"tJobs",title:"Maintenance",pic:"maintenance",
   text:PROCS.length+" jobs, each shown step by step on the engine.",
   need:1,count:function(){return jobsDone()}},
  {id:"trouble",tab:"tFault",title:"Troubleshooting",pic:"trouble",
   text:"Say what is wrong, then work through the checks.",
   need:1,count:function(p){return p.trouble?1:0}},
  {id:"practice",tab:"tPrac",title:"Test yourself",pic:"test",
   text:"Find the fault hidden in the engine.",
   need:1,count:solved}
];
function solved(){return store.get("prac",{solved:0}).solved||0}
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
export function go(id){
  if(id==="operate"){ctx.showTab("tOp");ctx.expandHelm();return}
  var s=STEPS.filter(function(x){return x.id===id})[0];if(s)ctx.showTab(s.tab);
}

/* What this person has done so far, shown beside an option once there is something to show. */
function status(s,p){
  if(s.id==="service"){var j=jobsDone();return j?j+" of "+PROCS.length+" done":""}
  if(s.id==="practice"){var c=solved();return c?c+" solved":""}
  return isDone(s,p)?"Done":"";
}
/* A guided job left part way through, if there is one. */
function unfinished(){
  var n=store.get("jobNow",null),j=n&&PROCS.filter(function(x){return x.id===n.id})[0];
  return j?{job:j,step:(n.i||0)+1}:null;
}
var view="home";
/* Which full page to show: "home" (the four options) or "jobs" (Maintenance). */
export function show(v){view=v;render()}
export function render(){
  var el=$("pStart");if(!el)return;
  var p=prog();
  el.innerHTML=view==="jobs"?jobsPage():landing(p);el.dataset.view=view;
  badges();announce(p);
}
function landing(p){
  var u=unfinished();
  return '<div class="land"><div class="landPic" aria-hidden="true">'+
    STEPS.map(function(s,i){return '<img src="assets/home/'+s.pic+'.webp" alt="" width="976" height="732"'+(i?'':' class="on"')+' data-pic="'+s.id+'">'}).join("")+'</div>'+
    '<div class="landText"><h1>Know your engine</h1><p class="landSub">Volvo Penta D2-60 with saildrive</p><ul class="opts">'+
    STEPS.map(function(s){var t=status(s,p);
      return '<li><button data-step="'+s.id+'"><img src="assets/home/'+s.pic+'.webp" alt="" width="976" height="732"><span><b>'+esc(s.title)+'</b><span>'+esc(s.text)+'</span>'+
        (t?'<small>'+esc(t)+'</small>':'')+'</span>'+CHEV+'</button></li>'}).join("")+'</ul>'+
    (u?'<p class="landMore"><button class="linkbtn" data-step="resume">Carry on with your job: '+esc(lower(u.job.name))+', step '+u.step+'</button></p>':'')+
    '<p class="landMore">Training aid only. Always follow the manual for your engine.</p></div></div>';
}
function jobsPage(){
  var u=unfinished(),all=store.get("jobs",null)||{};
  return '<div class="homeIn jobsPage"><button class="backbtn" data-step="home">'+CHEV+'Home</button><h1>Maintenance</h1>'+
    '<p class="landSub">Pick a job. Each one lists the tools first, then shows you every step.</p><ul class="jobGrid">'+
    PROCS.map(function(j){
      var mine=u&&u.job===j,t=j.time.replace(/^About /,"");
      return '<li><button data-'+(mine?'step="resume"':'open="'+j.id+'"')+' data-id="'+j.id+'"><img src="assets/home/job-'+j.id+'.webp" alt="" width="640" height="480" loading="lazy"><span><b>'+esc(j.name)+'</b><span>'+esc(t.charAt(0).toUpperCase()+t.slice(1))+'</span>'+
        (mine?'<small>Carry on from step '+u.step+'</small>':all[j.id]&&all[j.id].runs?'<small>Done</small>':'')+'</span></button></li>'}).join("")+'</ul>'+
    '<p class="landMore"><button class="linkbtn" data-step="due">Check which service is due</button></p></div>';
}
var CHEV='<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function lower(s){return s.charAt(0).toLowerCase()+s.slice(1)}
/* Put the keyboard back on a job after it closes. */
export function focusJob(id){var b=$("pStart").querySelector('[data-id="'+id+'"]');if(b)b.focus()}
/* The large engine changes to match the option being pointed at or tabbed to. */
function preview(e){
  var b=e.target.closest&&e.target.closest(".opts button");if(!b)return;
  [].forEach.call($("pStart").querySelectorAll(".landPic img"),function(m){m.classList.toggle("on",m.dataset.pic===b.dataset.step)});
}
$("pStart").addEventListener("pointerover",preview);$("pStart").addEventListener("focusin",preview);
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
    (next?'Next up: '+esc(next.title)+'.':'That\u2019s all four sections. Well done.')+'</span></div>'+
    (next?'<button class="primary" data-next="'+next.id+'">Go</button>':'')+'<button class="tx" aria-label="Close">\u00d7</button>';
  document.body.appendChild(tEl);
  tEl.onclick=function(e){var b=e.target.closest("button");if(!b)return;var id=b.dataset.next;tEl.remove();tEl=null;
    if(id)go(id)};
  tT=setTimeout(function(){if(tEl){tEl.remove();tEl=null}},10000);
}
function badges(){
  var j=jobsDone(),pr=solved();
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

$("pStart").addEventListener("click",function(e){
  var b=e.target.closest("[data-step],[data-open]");if(!b)return;
  if(b.dataset.open){ctx.startJob(b.dataset.open);return}
  var id=b.dataset.step;
  if(id==="resume")ctx.resumeJob();
  else if(id==="home")ctx.showTab("tStart");
  else if(id==="due")ctx.showTab("tSvc");
  else go(id);
});
/* Reset lives in the help dialog. The first tap asks, the second clears. */
var reset=$("bResetProg"),armed=0;
reset.onclick=function(){
  if(!armed){reset.textContent="Tap again to clear all progress";armed=setTimeout(function(){armed=0;reset.textContent="Reset my progress"},5000);return}
  clearTimeout(armed);armed=0;["path","jobs","prac","terms","jobNow","tips"].forEach(store.del);store.set("pathDone",[]);render();reset.textContent="Progress cleared";
};
window.addEventListener("vdt:progress",function(){if(document.body.classList.contains("at-home"))render();else announce(prog())});
