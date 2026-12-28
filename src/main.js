import {createHelm} from "./helm.js";
import {buildDetails,describe,installViews,batchMeshes} from "./details.js";
/* Virtual Diesel Trainer: panels, practice mode, guided jobs and the 3D model. */
import {SYS,PARTS,SERVICES,CAUSES,SYMPTOMS} from "./data/engine.js";
import {CDET,LAMPS,EMERG,REFV} from "./data/faults.js";
import {SCEN} from "./data/scenarios.js";
import {POSE0,PROCS} from "./data/jobs.js";
import {KITS} from "./data/kits.js";
import {audioUpdate} from "./audio.js";
import {buildFront,BOLTS,TAGS} from "./frontface.js";
import {loadCastings} from "./castings.js";
import {buildInternals,INNER} from "./internals.js";
import {CATALOGUE,useCatalogue,refText} from "./data/catalogue.js";
import {place} from "./teardown.js";
import {finish,finishFor} from "./finish.js";
import * as store from "./store.js";
import * as terms from "./terms.js";
import * as welcome from "./welcome.js";
import * as path from "./path.js";
import * as operate from "./operate.js";
import {createBench} from "./bench/player.js";
import {createStage} from "./bench/stage.js";
import {oilChange} from "./bench/oilchange.js";
import {fuelFilter} from "./bench/fuelfilter.js";
import {impellerChange} from "./bench/impeller.js";
import {coolantChange} from "./bench/coolant.js";
import {beltChange} from "./bench/drivebelt.js";
import {saildriveOil} from "./bench/saildriveoil.js";
import {anodeChange} from "./bench/anodes.js";
import {airFilter} from "./bench/airfilter.js";
import {strainerClean} from "./bench/strainer.js";
import {symFor,symSvg} from "./symbols.js";
import "./shell.js";
import {setSnap} from "./phone.js";

/* three.js loads from the CDN (cached by the service worker). If it fails, the text tabs still work. */
var THREE=null;
try{
  var mods=await Promise.all([import("three"),import("three/examples/jsm/controls/OrbitControls.js")]);
  THREE=Object.assign({},mods[0],{OrbitControls:mods[1].OrbitControls});
}catch(e){console.warn("3D unavailable",e)}

(function(){
"use strict";
var $=function(id){return document.getElementById(id)};


/* ---------- panels ---------- */
describe(PARTS,SYS);Object.assign(PARTS,BOLTS,INNER);PARTS.timingcover={n:"Timing gear casing",s:"structure",d:"The hollow casting on the front of the engine. It encloses the timing gears and the governor, carries the sea water pump and the injection pump, and holds the oil seal round the front of the crankshaft."};useCatalogue(PARTS);
$("bGuide").onclick=()=>$("guide").showModal();
$("bReplay").onclick=function(){$("guide").close();welcome.open()};
$("bGloss").onclick=function(){terms.openGlossary()};
var selected=null, sysFilter=null, api={select:function(){},refresh:function(){}};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function partBtn(label,id,right){
  return '<li><button data-part="'+(id||"")+'"'+(id?'':' disabled')+'><span>'+esc(label)+'</span>'+(right?'<small>'+esc(right)+'</small>':'')+'</button></li>';
}
/* The parts a new owner meets first, and the sign each one gives when it needs attention. */
var FIRST=[["rawpump","Pushes sea water through to cool the engine. If it wears, the engine runs hot."],
  ["belt","Turns the alternator and a cooling pump. If it slips, the battery stops charging."],
  ["fuelfilter","Keeps water and dirt out of the engine. If it clogs, the engine is hard to start."]];
function renderPart(){
  var el=$("pPart");syncHash();
  if(!selected){
    el.innerHTML='<div class="secHead"><div><h2>Introduction to the engine</h2><p class="muted">Meet the engine one system at a time. Select a part to see what it does, its service tasks and the faults that point to it.</p></div></div>'+
      '<section class="card"><h3>Three parts to know first</h3><ul class="list">'+FIRST.map(function(f){return '<li><button data-part="'+f[0]+'"><span><b>'+esc(PARTS[f[0]].n)+'</b><br>'+esc(f[1])+'</span></button></li>'}).join("")+'</ul>'+
      '<button data-tab="tOp">Next: start and run the engine</button></section>'+
      '<div class="partsHead"><input type="search" id="lookup" aria-label="Find a component" placeholder="Find a part or system…"><span class="tag" id="count"></span></div><div id="inventory"></div>'+
      '<p class="note">Illustrative training model. Select ? for assumptions and sources. Check the manual for your exact installation.</p>';
    function inventory(){
      var term=$("lookup").value.trim().toLowerCase();
      var ids=Object.keys(PARTS).filter(k=>(!sysFilter||PARTS[k].s===sysFilter)&&(PARTS[k].n+" "+refText(k)+" "+SYS[PARTS[k].s].name+" "+k).toLowerCase().includes(term));
      $("inventory").innerHTML=ids.length?Object.keys(SYS).map(function(sk){var mine=ids.filter(k=>PARTS[k].s===sk);if(!mine.length)return "";
        return '<section class="pgroup"><h3><span class="dot" style="background:'+SYS[sk].color+'"></span>'+esc(SYS[sk].name)+' <small>'+mine.length+'</small></h3><ul class="list">'+mine.map(k=>partBtn(PARTS[k].n,k)).join("")+'</ul></section>'}).join(""):"<p>No match. Clear any active system filter.</p>";
      $("count").textContent=ids.length+" parts";
    }
    $("lookup").oninput=inventory;inventory();el.scrollTop=0;
    return;
  }
  var p=PARTS[selected], ref=CATALOGUE[selected], sv=[], fl=[];
  SERVICES.forEach(function(s){s.t.forEach(function(t){if(t[1]===selected)sv.push([t[0],"Service "+s.c])})});
  SYMPTOMS.forEach(function(s){s[1].forEach(function(c){if(CAUSES[c][1]===selected)fl.push([s[0],CAUSES[c][0]])})});
  el.innerHTML='<div><span class="tag"><span class="dot" style="background:'+SYS[p.s].color+'"></span>'+SYS[p.s].name+'</span>'+(p.m?' <span class="tag">Manual item '+p.m+'</span>':'')+'</div>'+
    '<h2>'+esc(p.n)+'</h2>'+(ref&&ref.aka?'<p class="aka">Also called: '+esc(ref.aka)+'</p>':'')+'<div class="row2"><button class="primary" id="bNear">Close-up</button><button id="bClear">All parts</button></div><p>'+esc(p.d)+'</p>'+
    (ref&&ref.pn?'<div><h3>Volvo Penta part numbers</h3><ul class="list pnums">'+ref.pn.map(function(x){return '<li><span>'+esc(x[1].charAt(0).toUpperCase()+x[1].slice(1))+'</span><code>'+x[0]+'</code></li>'}).join("")+'</ul><p class="note">From the 2020 parts catalogue, section \u201c'+esc(ref.sec)+'\u201d. Numbers change: check yours against the engine serial number before ordering.</p></div>':'')+
    '<div><h3>Scheduled service</h3>'+(sv.length?'<ul class="list">'+sv.map(function(x){return '<li><button disabled><span>'+esc(x[0])+'</span><small>'+x[1]+'</small></button></li>'}).join("")+'</ul>':'<p class="muted">No scheduled task. Inspect during general checks.</p>')+'</div>'+
    '<div><h3>Faults that point here</h3>'+(fl.length?'<ul class="list">'+fl.map(function(x){return '<li><button disabled><span>'+esc(x[0])+'</span><small>'+esc(x[1])+'</small></button></li>'}).join("")+'</ul>':'<p class="muted">Not listed as a cause in the fault table.</p>')+'</div>'+
    PROCS.filter(function(j){return j.part===selected}).map(function(j){return '<div><button class="primary" data-job="'+j.id+'">Walk through: '+esc(j.name.charAt(0).toLowerCase()+j.name.slice(1))+'</button></div>'}).join("")+
    '<p class="note">Illustrative model · Use the correct manual for your installation.</p>';
  el.scrollTop=0;
  $("bNear").onclick=function(){if(api.zoomPart)api.zoomPart(selected)};
  $("bClear").onclick=function(){if(api.reset)api.reset();else api.select(null)};
}
var JOBMAP={"Replace engine oil and oil filter":["oilchange","Oil and filter change"],"Replace fuel fine filter":["fuelfilter","Fuel filter and bleeding"],"Clean sea water strainer":["strainer","Sea water strainer"],"Replace sea water pump impeller":["impeller","Impeller change"],"Inspect sea water pump impeller":["impeller","Impeller change"],"Replace drive belts":["beltchange","Drive belt"],"Inspect drive belts":["beltchange","Drive belt"],"Replace drive oil and filter":["sdoil","Saildrive oil change"],"Inspect anodes":["anodes","Anodes"],"Replace air filter":["airfilter","Air filter"],"Replace coolant":["coolant","Coolant change"]};
var svcSel=null;
function renderSvcJobs(){
  var el=$("svcJobs");if(!el)return;
  var busy=typeof sim!=="undefined"&&sim&&sim.on;
  el.innerHTML=PROCS.map(function(p){return '<li><button data-job="'+p.id+'"'+(busy?' disabled':'')+'><span>'+esc(p.name)+'</span><small>'+jobBest(p)+'</small></button></li>'}).join("")+
    (busy?'<li class="muted small">End the scenario first, then start a job.</li>':'');
}
function svcState(s,hs,ms){
  if(s.c==="S")return hs!==null&&hs>=50?"once":"none";
  var ds=(s.h&&hs!==null&&hs>=s.h)||(s.m&&ms!==null&&ms>=s.m);
  if(ds)return "due";
  var soon=(s.h&&hs!==null&&hs>=s.h*0.9)||(s.m&&ms!==null&&ms>=s.m-1);
  return soon?"soon":"ok";
}
function svcBlock(s,hs,ms){
  var st=svcState(s,hs,ms),badge="";
  if(hs!==null||ms!==null){
    if(st==="due")badge='<span class="badge due">Due</span>';
    else if(st==="soon")badge='<span class="badge soon">Coming up</span>';
    else if(st==="once")badge='<span class="badge ok">One-off</span>';
    else if(st==="ok")badge='<span class="badge ok">Not yet</span>';
  }
  var kit=KITS[s.c];
  return '<section class="svc"><header><span><span class="code">'+s.c+'</span> <span class="int">'+s.int+'</span></span>'+badge+'</header>'+
    (kit&&kit.url?'<a class="kit" href="'+esc(kit.url)+'" target="_blank" rel="noopener">Buy the service '+s.c+' kit'+(kit.from?' from '+esc(kit.from):'')+'</a>':'')+'<ul class="list">'+
    s.t.map(function(t){var j=JOBMAP[t[0]];
      return partBtn(t[0],t[1],PARTS[t[1]].n)+(j?'<li><button class="primary" data-job="'+j[0]+'"'+(typeof sim!=="undefined"&&sim&&sim.on?' disabled':'')+'><span>Guided job: '+esc(j[1])+'</span></button></li>':'')}).join("")+'</ul></section>';
}
function renderSvc(){
  if(!$("hrs")){
    $("pSvc").innerHTML='<div class="secHead"><div><h2>Maintenance</h2><p class="muted">Work out which service is due, then follow each job step by step on the model.</p></div></div>'+
      '<section class="card"><h3>Guided service jobs</h3><p class="muted">Each one takes you through the job on the engine, one step at a time.</p><ul class="list" id="svcJobs"></ul></section>'+
      '<h3>What is due?</h3><p>How many hours are on the engine since the last full service? Enter it and the schedule shows which service is due.</p><div class="row">'+
      '<label for="hrs">Engine hours since last full service<input id="hrs" type="number" min="0" inputmode="numeric" placeholder="e.g. 340"></label>'+
      '<label for="mon">Months since last full service (optional)<input id="mon" type="number" min="0" inputmode="numeric" placeholder="e.g. 14"></label></div><div id="svcOut"></div>';
    $("hrs").value=store.get("hrs","");$("mon").value=store.get("mon","");
    $("hrs").oninput=$("mon").oninput=function(){store.set("hrs",$("hrs").value);store.set("mon",$("mon").value);renderSvc()};
  }
  renderSvcJobs();
  var hv=$("hrs").value,mv=$("mon").value;
  var hs=hv===""||isNaN(parseFloat(hv))?null:Math.max(0,parseFloat(hv)),ms=mv===""||isNaN(parseFloat(mv))?null:Math.max(0,parseFloat(mv));
  var html="",known=hs!==null||ms!==null;
  if(!known){
    html+='<p class="muted">Enter your hours to see what to do next. The full schedule is below.</p>';
  }else{
    var due=SERVICES.filter(function(s){return s.c!=="S"&&svcState(s,hs,ms)==="due"}),soon=SERVICES.filter(function(s){return s.c!=="S"&&svcState(s,hs,ms)==="soon"});
    html+='<section class="card"><h3>'+(due.length?'Do now: Service '+due.map(function(s){return s.c}).join(" + "):'Nothing due yet')+'</h3>';
    if(due.length){
      html+='<p>'+(hs!==null?esc(String(hs))+' hours':'')+(hs!==null&&ms!==null?' and ':'')+(ms!==null?esc(String(ms))+' months':'')+' since the last full service. These are due:</p>';
      due.forEach(function(s){html+=svcBlock(s,hs,ms)});
    }else{
      html+='<p>At this point nothing is due. '+(soon.length?'Coming up: Service '+soon.map(function(s){return s.c}).join(", ")+'.':'Check again at the next 200 hours.')+'</p>';
      soon.forEach(function(s){html+=svcBlock(s,hs,ms)});
    }
    html+='</section>';
    if(hs!==null&&hs>=50)html+='<p class="muted">Service S is a one-off at 50 hours (drive oil and filter). Skip it if already done.</p>';
    html+='<h3>Full schedule</h3>';
  }
  SERVICES.forEach(function(s){html+=svcBlock(s,hs,ms)});
  html+='<p class="note">Simplified check: it assumes every service type was last done at the same time. Whichever limit comes first applies. Always confirm against the service protocol for your engine.</p>';
  $("svcOut").innerHTML=html;
}
var ts=null;
function renderWalk(){
  var sy=SYMPTOMS[ts.sym],list=sy[1],n=list.length,h='<div class="secHead"><div><p class="eyebrow">Troubleshooting</p><h2>'+esc(sy[0])+'</h2></div></div>';
  if(ts.found!==null){
    var c=list[ts.found],k=CAUSES[c],d=CDET[c]||{};
    h+='<section class="res"><h3>Cause found: '+esc(k[0])+'</h3><p>'+esc(d.t||"")+'</p>'+
      '<div class="fbtns">'+(d.job?'<button class="primary" data-job="'+d.job[0]+'">Guided job: '+esc(d.job[1])+'</button>':'')+(k[1]?'<button data-part="'+k[1]+'">Show on model: '+esc(PARTS[k[1]].n)+'</button>':'')+'</div>'+
      '<p>Once it is fixed, start the engine and check it runs normally. If the problem comes back, carry on with the remaining checks.</p></section>'+
      '<div class="row2">'+(ts.found<n-1?'<button data-ts="resume">Carry on checking</button>':'')+'<button class="primary" data-ts="close">Back to problems</button></div>';
  }else if(ts.i>=n){
    h+='<section class="res rev"><h3>All '+n+' checks done</h3><p>None of the usual causes explains it. Contact a Volvo Penta workshop and tell them what you have already checked:</p><ul class="bul">'+list.map(function(c){return '<li>'+esc(CAUSES[c][0])+'</li>'}).join("")+'</ul></section>'+
      '<div class="row2"><button data-ts="restart">Go through again</button><button class="primary" data-ts="close">Back to problems</button></div>';
  }else{
    var c2=list[ts.i],k2=CAUSES[c2],d2=CDET[c2]||{};
    h+='<p class="muted">Work through the checks in order. The quick, likely ones come first.</p>'+
      '<div class="prog" role="progressbar" aria-label="Checks" aria-valuemin="0" aria-valuemax="'+n+'" aria-valuenow="'+ts.i+'"><i style="width:'+(ts.i/n*100)+'%"></i></div>'+
      '<section class="card"><h3>Check '+(ts.i+1)+' of '+n+': '+esc(k2[0])+' <span class="tag">Cause '+c2+'</span></h3><p>'+esc(d2.t||"Inspect this item.")+'</p>'+
      '<div class="fbtns">'+(k2[1]?'<button data-part="'+k2[1]+'">Show on model: '+esc(PARTS[k2[1]].n)+'</button>':'')+'</div>'+(d2.s?'<p class="muted fsrc">'+esc(d2.s)+'</p>':'')+
      '<h3>What did you find?</h3><div class="row2"><button class="primary" data-ts="found">This is the problem</button><button data-ts="next">This is fine, next check</button></div></section>';
    if(ts.i>0)h+='<p class="muted small">Already ruled out: '+list.slice(0,ts.i).map(function(c){return esc(CAUSES[c][0])}).join(", ")+'. <button class="linkbtn" data-ts="back">Go back one</button></p>';
    h+='<div class="row2"><button data-ts="close">Choose a different problem</button></div>';
  }
  $("pFault").innerHTML=h;$("pFault").scrollTop=0;
}
function tsAct(a){
  if(a==="close"){ts=null;renderFault();$("pFault").scrollTop=0;return}
  if(a==="found"){ts.found=ts.i;path.mark("trouble")}
  else if(a==="next"){ts.i++;if(ts.i>=SYMPTOMS[ts.sym][1].length)path.mark("trouble")}
  else if(a==="back"){if(ts.i>0)ts.i--}
  else if(a==="resume"){ts.i=ts.found+1;ts.found=null}
  else if(a==="restart"){ts.i=0;ts.found=null}
  renderWalk();
}
function renderFault(){
  if(ts){renderWalk();return}
  var html='<div class="secHead"><div><h2>Troubleshooting</h2><p class="muted">Tell us the problem and we will walk you through the checks, one at a time, easiest first. Based on the Operator\'s Manual fault table, with checks from the Service and Workshop manuals.</p></div></div>';
  html+='<h3>What is the problem?</h3><ul class="list">'+SYMPTOMS.map(function(s,i){return '<li><button data-sym="'+i+'"><span>'+esc(s[0])+'</span><small>'+s[1].length+(s[1].length>1?' checks':' check')+'</small></button></li>'}).join("")+'</ul>';
  /* The manual's fault tracing table, as printed: symptom against numbered causes. */
  html+='<details class="fcard"><summary>Fault tracing table (Operator\'s Manual)</summary><p class="muted small">Symptoms and possible causes, numbered as in the manual. Select a symptom to walk through its checks.</p>'+
    '<table class="ftable"><thead><tr><th>Symptom</th><th>Causes</th></tr></thead><tbody>'+SYMPTOMS.map(function(s,i){return '<tr><td><button class="linkbtn" data-sym="'+i+'">'+esc(s[0])+'</button></td><td>'+s[1].join(", ")+'</td></tr>'}).join("")+'</tbody></table>'+
    '<ol class="causes">'+Object.keys(CAUSES).map(function(k){return '<li value="'+k+'">'+esc(CAUSES[k][0])+'</li>'}).join("")+'</ol></details>';
  /* 1: alarms */
  html+='<h3>Alarm on the panel?</h3><p class="muted">If a fault arises, an alarm sounds and a symbol flashes in the tachometer window. Press the multi-function button to silence the alarm. The symbol stays on until the fault is fixed.</p>';
  LAMPS.forEach(function(l,i){
    html+='<details class="fcard"'+(i===openLamp?' open':'')+' data-lamp="'+i+'"><summary>'+symSvg(symFor(l.n),"sym inl")+esc(l.n)+'</summary><p>'+esc(l.d)+'</p>'+
      (l.imp?'<p class="callout">'+esc(l.imp)+'</p>':'')+
      (l.a.length?'<ul class="list">'+l.a.map(function(x){return partBtn(x[0],x[1],PARTS[x[1]].n)}).join("")+'</ul>':'')+
      (l.end?'<p>'+esc(l.end)+'</p>':'')+
      (l.job?'<p><button class="primary" data-job="'+l.job[0]+'">Guided job: '+esc(l.job[1])+'</button></p>':'')+'</details>';
  });
  /* 3: values */
  html+='<h3>Values to check against</h3><ul class="list">'+REFV.map(function(r){return '<li><button disabled><span>'+esc(r[0])+'</span><small>'+esc(r[1])+'</small></button></li>'}).join("")+'</ul>';
  /* 4: emergency */
  html+='<h3>Emergency: start from an auxiliary battery</h3><p class="callout">Explosion hazard. Batteries give off explosive gas. Never confuse the poles, and do not touch the connections during a start attempt. The black cable must never touch the positive connection on the starter motor.</p><ol class="stepsl">'+EMERG.map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ol>';
  html+='<p class="note">Causes are numbered as in the Operator\'s Manual fault table. Test values come from the Workshop Manual D2-75 and the Operator\'s Manual. Work from the manual for your exact engine.</p>';
  $("pFault").innerHTML=html;
}
var openLamp=-1;

document.querySelector("aside").addEventListener("click",function(e){
  var b=e.target.closest("button"); if(!b)return;
  if(b.dataset.sym!==undefined){ts={sym:+b.dataset.sym,i:0,found:null};renderWalk();return}
  if(b.dataset.ts){tsAct(b.dataset.ts);return}
  if(b.dataset.job&&b.closest("#pJob"))return;
  if(b.dataset.job&&typeof startJob==="function"){startJob(b.dataset.job);return}
  if(b.dataset.tab){showTab(b.dataset.tab);return}
  if(b.dataset.part){api.select(b.dataset.part,true)}
});
var tabs=[["tStart","pStart"],["tPart","pPart"],["tOp","pOp"],["tSvc","pSvc"],["tFault","pFault"],["tPrac","pPrac"]];
/* ---------- app shell: deep links and progress saved on this device ---------- */
var lastTab="tPart",curTab="tStart",hashReady=false,TABHASH={tStart:"home",tJobs:"maintenance",tPart:"part",tOp:"operate",tSvc:"service",tJob:"jobs",tFault:"troubleshoot",tPrac:"scenarios"},HASHALIAS={start:"tStart",faults:"tFault",practice:"tPrac"};
function syncHash(){
  if(!hashReady)return;
  var h=TABHASH[curTab]||"start";
  if(curTab==="tPart"&&selected)h+="/"+selected;else if(curTab==="tJob"&&job.on)h+="/"+job.id;
  if(location.hash==="#"+h)return;
  /* Leaving the landing page adds a history entry, so the browser's Back button returns to it. */
  history[location.hash==="#home"?"pushState":"replaceState"](null,"","#"+h);
}
function applyHash(){
  var p=location.hash.replace(/^#\/?/,"").split("/"),tab=null,k;
  for(k in TABHASH)if(TABHASH[k]===p[0])tab=k;
  if(!tab&&HASHALIAS[p[0]])tab=HASHALIAS[p[0]];
  if(bench.on&&tab!=="tJob")bench.close();
  if(tab==="tPart"&&p[1]&&PARTS[p[1]])api.select(p[1],true);
  if(tab==="tJob"&&p[1]&&!sim.on&&!(job.on&&job.id===p[1]))for(k=0;k<PROCS.length;k++)if(PROCS[k].id===p[1]){startJob(p[1]);break}
  if(tab)showTab(tab);
  hashReady=true;syncHash();
}
window.addEventListener("hashchange",function(){hashReady=false;applyHash()});
function recordPrac(firstTry){
  var p=store.get("prac",{solved:0,first:0,shown:0});
  if(firstTry===null)p.shown++;else{p.solved++;if(firstTry)p.first++}
  store.set("prac",p);path.render();
}
function pracStats(){
  var p=store.get("prac",null);if(!p||!(p.solved+p.shown))return "";
  return '<p class="muted">Your record on this device: '+p.solved+' solved ('+p.first+' first time), '+p.shown+' answers shown.</p>';
}
function recordJob(pr){
  var first=0;job.tries.forEach(function(t){if(t===1)first++});
  var all=store.get("jobs",{}),r=all[pr.id]||{runs:0,best:0};
  r.runs++;r.best=Math.max(r.best,first);r.last=new Date().toISOString().slice(0,10);all[pr.id]=r;store.set("jobs",all);path.render();renderSvcJobs();
}
function jobBest(p){var r=store.get("jobs",{})[p.id];return p.bench?(r?"Done "+r.runs+"×":p.steps.length+" steps"):r?"Best "+r.best+"/"+p.steps.length+" · done "+r.runs+"×":p.steps.length+" steps"}

/* Guided jobs live in the Service section: their pane shows under the Service tab. */
function showTab(id){curTab=id;var btn=id==="tJob"?"tSvc":id;
  /* Home and the Maintenance list are full pages of their own; the sections share the engine view and side panel. */
  var wasHome=document.body.classList.contains("at-home"),home=id==="tStart"||id==="tJobs";
  document.body.classList.toggle("at-home",home);
  if(id==="tStart")$("tStart").setAttribute("aria-current","page");else $("tStart").removeAttribute("aria-current");
  tabs.forEach(function(t){if(t[0]!=="tStart")$(t[0]).setAttribute("aria-selected",t[0]===btn);$(t[1]).hidden=t[0]!==id&&!(home&&t[0]===lastTab)&&t[0]!=="tStart"});
  if(!home)lastTab=btn;$("pJob").hidden=id!=="tJob";syncHash();
  if(home){path.show(id==="tJobs"?"jobs":"home");$("pStart").scrollTop=0;window.scrollTo(0,0)}else if(wasHome)window.dispatchEvent(new Event("resize"));
  operate.visible(id==="tOp");if(id==="tSvc")renderSvcJobs();
  document.body.dataset.tab=id;welcome.tip(id);window.dispatchEvent(new CustomEvent("vdt:tab",{detail:id}))}
tabs.forEach(function(t){$(t[0]).onclick=function(){showTab(t[0]==="tSvc"&&job.on?"tJob":t[0])}});
Object.keys(SYS).forEach(function(k){
  var b=document.createElement("button");b.dataset.sys=k;b.setAttribute("aria-pressed","false");
  b.innerHTML='<span class="dot" style="background:'+SYS[k].color+'"></span>'+SYS[k].name;
  b.onclick=function(){sysFilter=(sysFilter===k)?null:k;[].forEach.call($("sys").children,function(c){c.setAttribute("aria-pressed",c.dataset.sys===sysFilter)});if(selected&&sysFilter&&PARTS[selected].s!==sysFilter&&!job.on)selected=null;renderPart();api.refresh()};
  $("sys").appendChild(b);
});
renderPart();renderSvc();renderFault();

/* ---------- practice mode: hidden fault, live gauges, inspection, diagnosis ---------- */
/* Gauge figures are illustrative training values, not manufacturer limits. */
var FX0={noCrank:false,clickOnly:false,crankV:10.4,noFire:false,hard:0,stallAfter:0,rpmMax:1,tempSS:82,tempRate:0.08,oilK:1,chargeK:1,smoke:"none",vib:0,rough:0,steam:false,beltSag:0,tilt:0,exhWater:true,volts0:12.6};
function fxOf(o){var r={},k;for(k in FX0)r[k]=FX0[k];for(k in (o||{}))r[k]=o[k];return r}
SCEN.forEach(function(s){if(SYMPTOMS[s.sym][1].indexOf(s.c)<0&&window.console)console.warn("scenario outside fault table",s.c)});
var DF={
  battery:function(){return sim.volts.toFixed(1)+" V ("+(sim.state==="off"?"engine off":sim.state==="crank"?"cranking":"engine running")+"). Terminals clean."},
  heatex:"Coolant is at the mark (checked cold).",
  seacock:"The strainer is clean. Water passes freely.",
  exhaust:"Cooling water leaves the exhaust in a steady stream.",
  rawpump:"Impeller vanes are intact.",
  belt:"Tension correct, no glazing.",
  thermostat:"The cover warms up as the engine reaches working temperature.",
  dipstick:"The level is between MIN and MAX.",
  oilcooler:"No oil weeping at the joints, coolant hoses firm and dry.",
  oilfilter:"Clean housing, no leaks, within its interval.",
  fuelfilter:"The bowl is clear. No water and no air at the bleed screw.",
  fuelpump:"Fuel flows from the pump to the filter as the engine turns.",
  airfilter:"The element is clean.",
  injpump:"The stop control is in the run position.",
  prop:"Clean, and the blades fold freely.",
  mounts:"The rubber is intact.",
  starter:"Cables tight and clean.",
  alternator:"Wiring tight, no damage."
};
var drove=false;
var sim={on:false,sc:null,fx:fxOf(),state:"off",rpm:0,rpmShown:0,temp:25,oilP:0,volts:12.6,t:0,tc:0,tr:0,throttle:0,msg:"",wrong:0,seen:{},nSeen:0,log:[],fb:"",done:false,revealed:false,alarms:[],smoke:"none",smokeI:0,vib:0,steam:false,last:-1};
function simStep(dt){
  var s=sim,f=s.fx,lerp=function(a,b,k){return a+(b-a)*Math.min(1,k)};
  s.t+=dt;
  if(s.state==="run"&&helm&&helm.state.gear&&!drove){drove=true;path.mark("drive")}
  if(s.state==="crank"){
    s.tc+=dt;
    if(f.noCrank||f.clickOnly){if(s.tc>2.5)s.state="off";s.rpm=0;s.volts=lerp(s.volts,f.clickOnly?12.3:f.crankV,dt*8)}
    else{
      s.rpm=lerp(s.rpm,280,dt*6);s.volts=lerp(s.volts,10.4,dt*8);
      if(!f.noFire&&s.tc>1.1+f.hard){s.state="run";s.tr=0;s.msg="Engine started."}
      else if(f.noFire&&s.tc>3&&s.msg.indexOf("catch")<0)s.msg="Cranking normally but it does not catch."
      if(s.tc>9){s.state="off";s.msg="Starter stopped after 9 seconds of cranking. Let it cool before trying again."}
    }
  }else if(s.state==="run"){
    s.tr+=dt;
    var maxR=3000*f.rpmMax,target=850+s.throttle*(maxR-850);
    s.rpm=lerp(s.rpm,target,dt*1.5);
    if(f.stallAfter&&s.tr>f.stallAfter){s.state="off";s.msg="Engine stopped."}
  }else{s.rpm=lerp(s.rpm,0,dt*3);if(s.rpm<5)s.rpm=0;s.volts=lerp(s.volts,f.volts0,dt*3)}
  if(s.state==="off"){s.throttle=0;helm.state.preheat=0}
  s.rpmShown=s.rpm+(s.state==="run"&&f.rough?Math.sin(s.t*23)*f.rough*70:0);
  var run=s.state==="run";
  var tss=run?f.tempSS+(s.rpm-850)/2200*6:25;
  s.temp+=(tss-s.temp)*(run?f.tempRate:0.008)*dt;
  s.oilP=lerp(s.oilP,run?f.oilK*(0.45+2.9*s.rpm/3000):(s.state==="crank"&&!f.noCrank&&!f.clickOnly?0.3:0),dt*4);
  if(run)s.volts=lerp(s.volts,f.chargeK>=0.9?13.9:(f.chargeK<=0?12.0:12.9),dt*1.2);
  s.smoke=run?f.smoke:"none";s.smokeI=run?0.35+0.65*s.throttle:0;
  s.vib=run?f.vib*(0.5+0.5*s.rpm/2400):0;
  s.steam=run&&f.steam&&s.temp>100;
  s.alarms=[];
  if(s.temp>100)s.alarms.push(["Coolant temperature high",false]);
  if(run&&s.tr>.9&&s.rpm>500&&s.oilP<1.0)s.alarms.push(["Oil pressure low",false]);
  if(run&&s.tr>1.5&&s.volts<12.8)s.alarms.push(["Not charging",true]);
}
var GAUGES=[
 ["temp","Coolant temp","°C",20,120,function(){return sim.temp},0,function(v){return v>100}],
 ["oil","Oil pressure","bar",0,5,function(){return sim.oilP},1,function(v){return sim.state==="run"&&sim.rpm>500&&v<1.0}],
 ["volt","Battery","V",8,15,function(){return sim.volts},1,function(v){return sim.state==="run"?v<12.8:v<11.8&&sim.state==="off"}],
 ["rpm","Engine speed","rpm",0,4000,function(){return sim.rpmShown},-1,function(){return false}]
];
var SMOKEN={none:"Clear",black:"Black",white:"White",blue:"Blue-white"};
function updateGauges(){
  if(!sim.on||!$("gf_temp"))return;
  GAUGES.forEach(function(g){
    var v=g[5](),pct=Math.max(0,Math.min(100,(v-g[3])/(g[4]-g[3])*100)),bad=g[7](v);
    $("gf_"+g[0]).style.width=pct+"%";
    $("gv_"+g[0]).textContent=(g[6]<0?Math.round(v/10)*10:v.toFixed(g[6]))+" "+g[2];
    $("gr_"+g[0]).classList.toggle("bad",!!bad);
  });
  $("cState").textContent="Engine: "+(sim.state==="run"?"running":sim.state==="crank"?"cranking":"stopped");
  $("cSmoke").textContent="Exhaust: "+(sim.state==="run"?SMOKEN[sim.smoke]:"—");
  $("cVib").textContent="Vibration: "+(sim.state==="run"?(sim.vib>0.45?"heavy":"normal"):"—");
  var al=$("alarm");
  if(sim.alarms.length){
    /* Show the tachometer symbol first. Its meaning appears once the alarm is acknowledged with ALARM/DIM. */
    var acked=helm.state.ack&&sim.alarms.every(function(a){return helm.state.ack.indexOf(a[0])>=0}),key=sim.alarms.map(function(a){return a[0]}).join(",")+(acked?"+":"");
    if(al.dataset.k!==key){al.dataset.k=key;
      al.innerHTML='<span class="syms">'+sim.alarms.map(function(a){return symSvg(symFor(a[0]))}).join("")+'</span><span>'+(acked?esc(sim.alarms.map(function(a){return a[0]}).join(", ")):'Symbol flashing in the tachometer window. What does it mean? Press ALARM/DIM to silence it and read it.')+'</span>'}
    al.hidden=false;al.className="alarm"+(sim.alarms.every(function(a){return a[1]})?" warn":"")}
  else al.hidden=true;
  if($("simMsg").textContent!==sim.msg)$("simMsg").textContent=sim.msg;
  pracSteps();
}
function pracSteps(){
  var ps=$("pstep");if(!ps)return;
  if(sim.state!=="off")sim.ran=true;
  var d=[true,!!sim.ran,sim.nSeen>0,sim.done],cur=d.indexOf(false);
  [].forEach.call(ps.children,function(li,i){li.className=d[i]?"ok":i===cur?"cur":""});
}
function findingFor(id){
  var o=sim.sc.find&&sim.sc.find[id];
  if(o===undefined)o=DF[id];
  if(typeof o==="function")o=o();
  return o||"Nothing wrong here.";
}
function renderSel(){
  var el=$("selRow");if(!el)return;
  el.innerHTML=selected?'<p>Selected: <b>'+esc(PARTS[selected].n)+'</b></p><div><button data-act="inspect">Inspect this part</button></div>':'<p class="muted">Click a part on the model, then inspect it.</p>';
}
function renderLog(){
  var el=$("logList");if(!el)return;
  el.innerHTML=sim.log.map(function(l){return '<li><b>'+esc(PARTS[l.id].n)+'</b><span>'+esc(l.txt)+'</span></li>'}).join("");
}
function serviceFor(part){var r=[];SERVICES.forEach(function(s){s.t.forEach(function(t){if(t[1]===part)r.push("Service "+s.c+": "+t[0])})});return r}
function renderPrac(){
  var el=$("pPrac"),s=sim,h;

  if(!s.on){
    h='<div class="secHead"><div><h2>Test yourself</h2></div></div><p>The engine has a hidden fault. Read the customer report, start the engine, watch the gauges and exhaust, inspect parts on the model, then name the cause.</p>'+
      '<p class="muted">Gauge figures are illustrative training values, not manufacturer limits. Faults come from the operator\'s fault table, so you can check your answer against it.</p>'+
      '<div><button class="primary" data-act="new">Start a scenario</button></div>'+pracStats();
  }else{
    var sc=s.sc,sv=serviceFor(sc.part);
    h='<h2>Test yourself</h2><ol class="pstep" id="pstep">'+["Report","Run","Inspect","Diagnose"].map(function(t,i){return '<li data-i="'+i+'">'+t+'</li>'}).join("")+'</ol><div class="report"><h3>Customer report</h3><p>'+esc(SYMPTOMS[sc.sym][0])+'</p></div>';
    if(s.done){
      h+='<section class="res'+(s.revealed?' rev':'')+'"><h3>'+(s.revealed?'The answer':'Correct')+'</h3><p><b>'+esc(CAUSES[sc.c][0])+'</b></p><p>'+esc(sc.why)+'</p>'+
        '<div><h3>Fix</h3><p>'+esc(sc.fix)+'</p></div>'+
        (sv.length?'<div><h3>Prevented by</h3><p>'+sv.map(esc).join("<br>")+'</p></div>':'')+(sc.part==="rawpump"?'<div><button data-job="impeller">Walk through the repair</button></div>':'')+
        '<p class="muted">'+(s.revealed?'Answer shown.':'Wrong answers: '+s.wrong+'. Parts inspected: '+s.nSeen+'.')+' Start the engine to confirm it now runs normally.</p></section>';
    }
    h+='<section class="card"><h3>Engine</h3><div class="row2"><button data-act="cool" title="Skip the wait and bring the engine to a safe temperature">Fast cool-down</button></div>'+
      '<p class="muted">Use the helm above for start, stop, alarms and throttle.</p>'+
      GAUGES.map(function(g){return '<div class="gauge" id="gr_'+g[0]+'"><span class="gl">'+g[1]+'</span><span class="gt"><i id="gf_'+g[0]+'"></i></span><b id="gv_'+g[0]+'"></b></div>'}).join("")+
      '<div class="chips"><span class="tag" id="cState"></span><span class="tag" id="cSmoke"></span><span class="tag" id="cVib"></span></div>'+
      '<div id="alarm" class="alarm" role="status" hidden></div><p id="simMsg" class="msg" aria-live="polite"></p></section>'+
      '<section class="card"><h3>Inspect</h3><div id="selRow"></div><ul class="list log" id="logList"></ul></section>';
    if(!s.done){
      h+='<section class="card"><h3>What is the cause?</h3><ul class="list">'+SYMPTOMS[sc.sym][1].map(function(c){return '<li><button data-act="cause" data-c="'+c+'"><span>'+esc(CAUSES[c][0])+'</span></button></li>'}).join("")+'</ul><p class="msg" id="fb" aria-live="polite">'+esc(s.fb)+'</p></section>';
    }
    h+='<div class="row2">'+(s.done?'<button class="primary" data-act="new">Next scenario</button>':'<button data-act="reveal">Show answer</button>')+'<button data-act="end">End scenario</button></div>';
  }
  el.innerHTML=h;
  if(s.on){renderSel();renderLog();updateGauges()}
  if(!s.on||s.done||s.nSeen===0)el.scrollTop=0;
}
function newFault(){
  if(job.on)endJob();
  var pool=SCEN.filter(function(x){return x!==sim.last}),sc=pool[Math.floor(Math.random()*pool.length)];
  sim.on=true;sim.sc=sc;sim.last=sc;sim.fx=fxOf(sc.fx);sim.state="off";sim.rpm=0;sim.rpmShown=0;sim.temp=25;sim.oilP=0;sim.volts=sc.fx.volts0||12.6;
  sim.t=0;sim.tc=0;sim.tr=0;sim.msg="Engine is cold and stopped. Press Start.";sim.wrong=0;sim.ran=false;sim.seen={};sim.nSeen=0;sim.log=[];sim.fb="";sim.done=false;sim.revealed=false;sim.alarms=[];
  helm.reset(true);api.reset();renderPrac();showTab("tPrac");
}
function pracAction(a,b){
  var s=sim;
  if(a==="new")newFault();
  else if(a==="end"){s.on=false;s.fx=fxOf();helm.reset();renderPrac();renderPart();api.refresh()}
  else if(a==="start"){
    if(s.state!=="off")return;
    s.state="crank";s.tc=0;s.tr=0;
    s.msg=s.fx.noCrank?"The starter does not turn. You hear rapid clicking.":s.fx.clickOnly?"One click, but the starter does not turn.":"Cranking.";
  }
  else if(a==="stop"){if(s.state!=="off"){s.state="off";s.msg="Engine stopped."}}
  else if(a==="cool"){if(s.state!=="off")s.msg="Stop the engine first.";else{s.temp=Math.min(s.temp,30);s.msg="Thirty minutes later the engine is cold."}}
  else if(a==="inspect"){
    var id=selected;if(!id)return;
    if(id==="heatex"&&s.temp>60){s.msg="The engine is hot. Opening the coolant cap now can scald. Stop the engine and use Fast cool-down first.";return}
    var txt=findingFor(id);
    s.log=s.log.filter(function(l){return l.id!==id});s.log.unshift({id:id,txt:txt});
    if(!s.seen[id]){s.seen[id]=1;s.nSeen++}
    renderLog();
  }
  else if(a==="cause"){
    if(s.done)return;
    var c=+b.dataset.c;
    if(c===s.sc.c){recordPrac(s.wrong===0);s.done=true;s.fx=fxOf();helm.reset(true);s.msg="Fault corrected. Start the engine to confirm.";if(api.flash)api.flash(s.sc.part)}
    else{s.wrong++;s.fb=s.wrong>=2?"Not that one. Hint: look at the "+PARTS[s.sc.part].n.toLowerCase()+".":"Not that one. Compare the gauges and exhaust with what the parts show."}
    renderPrac();
  }
  else if(a==="reveal"){recordPrac(null);s.done=true;s.revealed=true;s.fx=fxOf();helm.reset(true);s.msg="Fault corrected. Start the engine to confirm.";if(api.flash)api.flash(s.sc.part);renderPrac()}
}
$("pPrac").addEventListener("click",function(e){var b=e.target.closest("button");if(b&&b.dataset.act)pracAction(b.dataset.act,b)});
$("pPrac").addEventListener("input",function(e){if(e.target.id==="thr")sim.throttle=e.target.value/100});
renderPrac();

/* ---------- guided jobs: step list, highlight, tool and torque, check per step ---------- */
var job={on:false,id:null,i:0,tries:[],ok:[],fb:""};
/* Jobs marked bench run full screen on the workbench; the rest use the panel below until they are rebuilt. */
var bench=createBench({store:store,still:!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches),
  onOpen:function(j){job.on=true;job.id=j.id;job.bench=true;job.done=job.ov=false},
  onClose:function(){job.on=job.bench=false;if(helm)helm.paint();if(api.pose)api.pose(POSE0);if(api.reset)api.reset();
    if(job.fromPage){showTab("tJobs");path.focusJob(job.id);return}
    showTab("tSvc");var b=document.querySelector('#svcJobs [data-job="'+job.id+'"]');if(b)b.focus()},
  onDone:function(j){var all=store.get("jobs",{}),r=all[j.id]||{runs:0,best:0};r.runs++;r.last=new Date().toISOString().slice(0,10);all[j.id]=r;store.set("jobs",all);path.render();renderSvcJobs()}});
function openBench(pr,at){
  if(sim.on)pracAction("end");
  if(job.on&&!job.bench)endJob();
  helm.reset();if(api.reset)api.reset();if(api.pose)api.pose(POSE0);
  /* A job opened from the landing or Maintenance page closes back to the Maintenance page. */
  job.fromPage=curTab==="tStart"||curTab==="tJobs";
  showTab("tJob");bench.open(pr,at);syncHash();
}
function jobProc(){for(var k=0;k<PROCS.length;k++)if(PROCS[k].id===job.id)return PROCS[k]}
function poseFor(pr,n){
  var p=JSON.parse(JSON.stringify(POSE0));
  for(var k=0;k<=n&&k<pr.steps.length;k++){var d=pr.steps[k].pose||{};
    Object.keys(d).forEach(function(key){if(typeof d[key]==="object"){for(var q in d[key])p[key][q]=d[key][q]}else p[key]=d[key]})}
  return p;
}
function jobApply(){
  var pr=jobProc(),st=pr.steps[job.i];
  if(api.pose)api.pose(poseFor(pr,job.i));
  if(api.select)api.select(st.part,true);
  if(api.view&&st.view)api.view(st.part==="oilfill"?[-.158,.63,-.026]:st.look,st.view);
  else if(api.zoomPart)api.zoomPart(st.part);
}
function startJob(id){
  for(var k=0;k<PROCS.length;k++)if(PROCS[k].id===id&&PROCS[k].bench){openBench(PROCS[k]);return}
  if(bench.on)bench.close(true);job.bench=false;
  if(sim.on){pracAction("end")}
  helm.reset();api.reset();job.on=true;job.have=job.id===id?job.have:{};job.id=id;job.i=0;job.tries=[];job.ok=[];job.ord=[];job.fb="";job.done=false;job.ov=true;
  renderJob();showTab("tJob");jobApply();
  window.dispatchEvent(new CustomEvent("vdt:job",{detail:id}));
}
function endJob(){
  store.del("jobNow");job.on=false;job.done=false;if(helm)helm.paint();if(api.pose)api.pose(POSE0);if(api.select)api.select(null);if(api.reset)api.reset();renderJob();
  if(curTab==="tJob"||curTab==="tPart")showTab("tSvc");
}
/* A job left part way through is saved, so the home page can offer to pick it up again. */
function saveJob(){if(job.on&&!job.done&&(!job.ov||job.ok.some(Boolean)))store.set("jobNow",{id:job.id,i:job.i,ok:job.ok,tries:job.tries})}
function resumeJob(){
  var s=store.get("jobNow",null);if(!s||!PROCS.some(function(p){return p.id===s.id}))return;
  for(var k=0;k<PROCS.length;k++)if(PROCS[k].id===s.id&&PROCS[k].bench){openBench(PROCS[k],s.i||0);return}
  startJob(s.id);job.ov=false;job.i=Math.min(s.i||0,jobProc().steps.length-1);job.ok=s.ok||[];job.tries=s.tries||[];renderJob();jobApply();
}
function renderJob(){
  if(job.bench)return;
  var el=$("pJob"),h,k;syncHash();saveJob();
  if(!job.on){
    h='<h2>Guided jobs</h2><p>Follow a service job step by step on the model. Each step highlights the part, names the tool and torque, and asks you a question before you move on.</p>';
    if(sim.on)h+='<p class="muted">End the scenario first, then start a job.</p>';
    h+='<ul class="list">'+PROCS.map(function(p){return '<li><button data-job="'+p.id+'"'+(sim.on?' disabled':'')+'><span>'+esc(p.name)+'</span><small>'+jobBest(p)+'</small></button></li>'}).join("")+'</ul>'+
      '<p class="note">Figures come from the manuals in this project. Always work from the manual for your exact engine.</p>';
    el.innerHTML=h;return;
  }
  var pr=jobProc(),n=pr.steps.length;
  if(job.done){
    var first=0;job.tries.forEach(function(t){if(t===1)first++});
    h='<h2>'+esc(pr.name)+'</h2><section class="res"><h3>Job complete</h3><p><b>'+first+' of '+n+'</b> checks right first time.</p>'+
      '<ul class="list">'+pr.steps.map(function(s,i){var t=job.tries[i]||1;return '<li><button disabled><span>'+(i+1)+'. '+esc(s.t)+'</span><small>'+(t===1?'Right first time':t+' tries')+'</small></button></li>'}).join("")+'</ul>'+
      '<p>'+esc(pr.closing)+'</p><p class="muted">Sources: '+esc(pr.src)+'</p></section>'+
      '<div class="row2"><button class="primary" data-jact="again">Do it again</button><button data-jact="close">Close job</button></div>';
    el.innerHTML=h;return;
  }
  /* Recipe-style: an overview with what you need and the steps, then one step per screen
     with numbered step dots, the instruction in large type, and Back / Next at the foot. */
  if(job.ov){
    h='<p class="eyebrow">Guided job</p><h2>'+esc(pr.name)+'</h2>'+
      '<p class="jmeta">'+(pr.time?'<span>'+JI.time+esc(pr.time)+'</span>':'')+'<span>'+JI.steps+n+' steps</span><span>'+JI.tool+pr.need.length+' things to get ready</span></p>'+
      '<p>'+esc(pr.intro)+'</p>'+
      '<section class="card"><h3>You will need</h3><ul class="needl">'+pr.need.map(function(x,i){return '<li><label><input type="checkbox" data-need="'+i+'"'+(job.have&&job.have[i]?' checked':'')+'> <span>'+esc(x)+'</span></label></li>'}).join("")+'</ul></section>'+
      '<section><h3>The steps</h3><ol class="jlist">'+pr.steps.map(function(s){return '<li>'+esc(s.t)+'</li>'}).join("")+'</ol></section>'+
      '<div class="jnav"><button data-jact="close">Not now</button><button class="primary" data-jact="begin">Start step 1</button></div>';
    el.innerHTML=h;el.scrollTop=0;return;
  }
  var st=pr.steps[job.i],done=job.ok[job.i],reach=0;
  while(reach<n-1&&job.ok[reach])reach++;
  h='<div class="jtop"><p class="eyebrow">'+esc(pr.name)+'</p><span><button class="linkbtn" data-jact="overview">What you need</button> <button class="linkbtn" data-jact="close">Stop</button></span></div>'+
    '<ol class="jdots" aria-label="Steps">'+pr.steps.map(function(s,i){var cur=i===job.i;
      return '<li><button data-jgo="'+i+'" class="'+(job.ok[i]?'ok':'')+(cur?' cur':'')+'"'+(cur?' aria-current="step"':'')+(i>reach?' disabled':'')+' aria-label="Step '+(i+1)+': '+esc(s.t)+(job.ok[i]?' (done)':'')+'">'+(i+1)+'</button></li>'}).join("")+'</ol>'+
    '<section class="jstep"><p class="jnum">Step '+(job.i+1)+' of '+n+'</p><h2 class="stt">'+esc(st.t)+'</h2><p class="jd">'+esc(st.d)+'</p><div class="chips">'+
    '<button class="tag lnk" data-part="'+st.part+'">'+JI.part+'<span>'+esc(PARTS[st.part].n)+'</span></button>'+
    (st.tool?'<span class="tag">'+JI.tool+'<span>Tool: '+esc(st.tool)+'</span></span>':'')+(st.torque?'<span class="tag tq">'+JI.torque+'<span>Torque: '+esc(st.torque)+'</span></span>':'')+'</div>'+
    (st.warn?'<p class="callout">'+esc(st.warn)+'</p>':'')+(st.tip?'<p class="muted">'+esc(st.tip)+'</p>':'')+'</section>'+
    '<section class="card"><h3>Quick check</h3><p>'+esc(st.q)+'</p><ul class="list">'+jobOrder(st).map(function(i){var o=st.o[i];
      var cls=done?(i===st.a?' good':''):'';
      return '<li><button data-jopt="'+i+'" class="opt'+cls+'"'+(done?' disabled':'')+'><span>'+esc(o)+'</span></button></li>'}).join("")+'</ul>'+
    '<p class="msg" aria-live="polite">'+(done?'<b class="okc">Correct.</b> '+esc(st.why):esc(job.fb))+'</p></section>'+
    '<div class="jnav"><button data-jact="back">Back</button><span class="jcount">'+(job.i+1)+' of '+n+'</span><button class="primary" data-jact="next"'+(done?'':' disabled')+'>'+(job.i===n-1?'Finish':'Next step')+'</button></div>';
  el.innerHTML=h;el.scrollTop=0;
}
var JI=(function(){function i(d){return '<svg class="ji" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'}
  return {time:i("M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2"),steps:i("M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"),
    tool:i("M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"),part:i("M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 8v4"),
    torque:i("M20 12a8 8 0 1 1-3-6.2M20 4v4h-4")}})();
/* Answer order is shuffled once per step, so the right answer is not always first. */
function jobOrder(st){
  if(!job.ord[job.i]){var a=st.o.map(function(_,i){return i});for(var k=a.length-1;k>0;k--){var r=Math.floor(Math.random()*(k+1)),t=a[k];a[k]=a[r];a[r]=t}job.ord[job.i]=a}
  return job.ord[job.i];
}
function jobAnswer(i){
  var pr=jobProc(),st=pr.steps[job.i];if(job.ok[job.i])return;
  job.tries[job.i]=(job.tries[job.i]||0)+1;
  if(i===st.a){job.ok[job.i]=true;job.fb=""}
  else job.fb="Not quite. "+st.hint;
  renderJob();
}
function jobAct(a){
  var pr=jobProc();
  if(a==="next"){
    if(!job.ok[job.i])return;
    job.seen=true;job.fb="";
    if(job.i===pr.steps.length-1){job.done=true;store.del("jobNow");recordJob(pr);if(api.pose)api.pose(POSE0);renderJob();return}
    job.i++;renderJob();jobApply();
  }else if(a==="back"){if(job.i>0){job.i--;job.fb="";renderJob();jobApply()}else{job.ov=true;renderJob()}}
  else if(a==="begin"){job.ov=false;job.i=0;renderJob();jobApply()}
  else if(a==="overview"){job.ov=true;renderJob()}
  else if(a==="close"){job.seen=false;endJob()}
  else if(a==="again"){job.seen=false;startJob(job.id)}
}
$("pJob").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;
  if(b.dataset.job)startJob(b.dataset.job);
  else if(b.dataset.jopt!==undefined)jobAnswer(+b.dataset.jopt);
  else if(b.dataset.jact)jobAct(b.dataset.jact);
  else if(b.dataset.jgo!==undefined){var k=+b.dataset.jgo;if(k!==job.i){job.i=k;job.fb="";renderJob();jobApply()}}});
$("pJob").addEventListener("change",function(e){var c=e.target;if(c.dataset&&c.dataset.need!==undefined){job.have=job.have||{};job.have[c.dataset.need]=c.checked}});
renderJob();

var helm=createHelm(sim,pracAction,()=>job.on);
/* Compact helm: a slim strip so the training panes get the height. The choice is remembered. */
function setCompact(on){
  $("helm").classList.toggle("compact",on);
  $("helmToggle").setAttribute("aria-expanded",String(!on));
  $("helmToggle").title=on?"Show the full helm":"Shrink the helm to a strip";
  $("helmToggle").setAttribute("aria-label",$("helmToggle").title);
}
$("helmToggle").onclick=function(){var on=!$("helm").classList.contains("compact");store.set("helmCompact",on);setCompact(on)};
setCompact(store.get("helmCompact",innerWidth<600||(innerWidth>820&&innerHeight<900)));
path.init({showTab:showTab,welcome:welcome.open,startJob:startJob,resumeJob:resumeJob,expandHelm:function(){setCompact(false);$("helm").scrollIntoView({block:"nearest",behavior:"smooth"});$("power").focus({preventScroll:true})}});
operate.init({sim:sim,helm:function(){return helm},mark:path.mark,
  blocked:function(){return job.on?"A guided job is running. Close it to use the helm.":sim.on?"A scenario is running, so this engine has a hidden fault. End it under Test to practise on a healthy engine.":""}});
function noGL(){
  $("stage").style.display="none";
  $("tPrac").hidden=true;$("nogl").hidden=false;
  api.select=function(id){selected=id;if(id)path.mark("part",id);renderPart();showTab("tPart")};applyHash();
  let t=performance.now();
  setInterval(function(){const n=performance.now(),dt=Math.min((n-t)/1000,.25);t=n;simStep(dt);helm.step(dt);audioUpdate(sim,helm.state.gear,helm.sounding())},50);
}
/* ---------- 3D ---------- */
if(!THREE){noGL();return}
var T=THREE, stage=$("stage"), renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){noGL();return}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,window.innerWidth<821?1.5:1.75));
renderer.outputEncoding=T.sRGBEncoding;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);
var scene=new T.Scene(), cam=new T.PerspectiveCamera(36,1,0.05,20);
var HOME=new T.Vector3(-1.3,0.95,1.7), TGT=new T.Vector3(0.12,0.12,0);
cam.position.copy(HOME);
var ctl=new T.OrbitControls(cam,renderer.domElement);
ctl.target.copy(TGT);ctl.enableDamping=true;ctl.minDistance=0.16;ctl.maxDistance=9;

/* colour helper: palette is written as sRGB hex, materials need linear */
var _lc={};function lin(h){return _lc[h]||(_lc[h]=new T.Color(h).convertSRGBToLinear())}

/* image-based lighting: a small photo-studio built in code (no download).
   A big overhead softbox, a key box front-left, two tall strip lights behind
   for rim highlights along the edges, and a warm floor bounce. Metal and
   paint pick their reflections up from this. */
function studioEnv(dark){
  var pm=new T.PMREMGenerator(renderer), es=new T.Scene();
  var c=document.createElement("canvas");c.width=4;c.height=256;var x=c.getContext("2d"),gr=x.createLinearGradient(0,0,0,256);
  if(dark){gr.addColorStop(0,"#1c2126");gr.addColorStop(0.5,"#0b0d0f");gr.addColorStop(1,"#0a0908")}
  else{gr.addColorStop(0,"#b8c3cc");gr.addColorStop(0.42,"#6f7a83");gr.addColorStop(0.5,"#3c4247");gr.addColorStop(0.56,"#272b2e");gr.addColorStop(1,"#3a3531")}
  x.fillStyle=gr;x.fillRect(0,0,4,256);
  var tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
  es.add(new T.Mesh(new T.SphereGeometry(12,32,16),new T.MeshBasicMaterial({map:tex,side:T.BackSide})));
  function panel(w,h,p,col,k){var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(col).multiplyScalar(k),side:T.DoubleSide}));m.position.set(p[0],p[1],p[2]);m.lookAt(0,0,0);es.add(m)}
  panel(8,5,[0,9,0.5],"#ffffff",dark?1.1:5);          /* overhead softbox */
  panel(5,3.5,[-5,5,6],"#fff6ea",9);         /* key, front left, slightly warm */
  panel(1.2,7,[-6,2.5,-5],"#eef5ff",dark?6:10);     /* rim strip, back left */
  panel(1.2,7,[6.5,2.5,-4],"#eef5ff",dark?5:8);     /* rim strip, back right */
  panel(4,3,[7,2,4],"#dfe9f5",2.2);          /* fill card, right */
  panel(12,4,[0,-7,3],"#8a7a68",0.9);        /* warm floor bounce */
  var env=pm.fromScene(es,0.03).texture;pm.dispose();return env;
}
var ENV=studioEnv(false),ENV_DARK=null;scene.environment=ENV;
scene.add(new T.HemisphereLight(0xf2f6fb,0x3d3a36,0.12));
var sun=new T.DirectionalLight(0xfff3e4,2.1);sun.position.set(-1.3,2.4,1.9);
sun.castShadow=true;sun.shadow.mapSize.set(window.innerWidth<821?1024:2048,window.innerWidth<821?1024:2048);
var sc=sun.shadow.camera;sc.left=-1;sc.right=1;sc.top=1;sc.bottom=-1;sc.near=0.5;sc.far=7;
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.01;sun.shadow.radius=3;scene.add(sun);
var fill=new T.DirectionalLight(0xdbe7f5,0.3);fill.position.set(2,1,-2);scene.add(fill);
var rim=new T.DirectionalLight(0xeaf2ff,0.9);rim.position.set(1.2,1.6,-2.4);scene.add(rim);
scene.background=null;
/* palette: c = sRGB hex, r = roughness, m = metalness */
var GREEN={c:"#217d69",r:0.385,m:0.12}, GREENL={c:"#2c8a76",r:0.385,m:0.12};
var STEEL={c:"#a3a9ae",r:0.32,m:0.95}, ALU={c:"#b4b9bd",r:0.42,m:0.85}, CAST={c:"#3f464b",r:0.62,m:0.55,f:"cast"};
var BLACK={c:"#1b1f23",r:0.6,m:0.15}, RUBBER={c:"#23272b",r:0.86,m:0}, WHITE={c:"#eef1f3",r:0.32,m:0.04};
var BRASS={c:"#c49b3f",r:0.3,m:0.92,f:"bronze"}, ZINC={c:"#b4bac0",r:0.5,m:0.65,f:"cast"}, YEL={c:"#ecc21c",r:0.45,m:0};
var RED={c:"#c2382a",r:0.385,m:0.12}, BLUE={c:"#2a5db0",r:0.45,m:0}, GREY={c:"#7d858b",r:0.5,m:0.3};
var HULL={c:"#eaeef1",r:0.22,m:0}, PALE={c:"#b9d3a8",r:0.5,m:0}, CLEAR={c:"#8fb4c4",r:0.25,m:0,f:"plain"};
var rig=new T.Group();scene.add(rig);
var groups={}, shells=["block","head","sump","rockercase","rocker","flywheel","timingcover"], decor=[];
/* painted parts get a thin clear lacquer layer on larger screens; phones keep the lighter shader */
var LACQUER=window.innerWidth>=821;
function mat(p,o){o=o||{};var f=finishFor(p),opt={color:lin(p.c).clone(),roughness:p.r,metalness:p.m,transparent:true},m;
  if(f==="paint"&&LACQUER){m=new T.MeshPhysicalMaterial(opt);m.clearcoat=0.55;m.clearcoatRoughness=0.24;m.roughness=Math.min(0.75,p.r+0.12)}
  else m=new T.MeshStandardMaterial(opt);
  if(f==="paint"||f==="cast")m.envMapIntensity=0.8;
  if(o.ds)m.side=T.DoubleSide;if(o.op!==undefined)m.opacity=o.op;return finish(T,m,f)}
function part(id,explode){var g=new T.Group();g.userData={id:id,dir:new T.Vector3().fromArray(explode||[0,0,0])};groups[id]=g;rig.add(g);return g}
function add(g,geo,p,pos,rot,o){var m=new T.Mesh(geo,mat(p,o));if(pos)m.position.fromArray(pos);if(rot)m.rotation.set(rot[0],rot[1],rot[2]);
  m.userData.c=p.c;m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
/* geometry helpers */
function rbox(w,h,d,r){r=Math.min(r,w/2-0.0004,h/2-0.0004,d/2-0.0004);var s=new T.Shape(),iw=w-2*r,ih=h-2*r;
  s.moveTo(-iw/2,-ih/2);s.lineTo(iw/2,-ih/2);s.lineTo(iw/2,ih/2);s.lineTo(-iw/2,ih/2);s.closePath();
  var g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,curveSegments:1});
  g.translate(0,0,-(d-2*r)/2);return g}
function cyl(r,h,r2){return new T.CylinderGeometry(r2===undefined?r:r2,r,h,24)}
function hex(r,h){return new T.CylinderGeometry(r,r,h,6)}
function lathe(pts,seg){return new T.LatheGeometry(pts.map(function(p){return new T.Vector2(p[0],p[1])}),seg||36)}
function curve(pts,closed){return new T.CatmullRomCurve3(pts.map(function(p){return new T.Vector3(p[0],p[1],p[2])}),!!closed,"centripetal")}
function tube(pts,r,closed,seg){return new T.TubeGeometry(curve(pts,closed),seg||56,r,10,!!closed)}
function hose(g,pts,r,p){return add(g,tube(pts,r),p||RUBBER)}
function clamp(g,pos,rot,r){return add(g,new T.TorusGeometry(r,0.0032,6,22),STEEL,pos,rot)}
function bolt(g,pos,rot,r,h,p){return add(g,hex(r,h),p||STEEL,pos,rot)}
var AX=[0,0,Math.PI/2], AZ=[Math.PI/2,0,0];
var PX=-0.37;   /* x position of the belt pulleys */
var XS=[-0.21,-0.07,0.07,0.21];
var g,i;
var OJ={};
function osub(name,pos,dir){var s2=new T.Group();s2.position.fromArray(pos);OJ[name]={g:s2,bp:pos.slice(),dir:dir,x:0,s:1,tx:0,ts:1};return s2}
function spin(o){return o}
function shiftG(g,d,names){g.children.forEach(function(c){c.position.x+=d[0];c.position.y+=d[1];c.position.z+=d[2]});(names||[]).forEach(function(n){var o=OJ[n];o.bp[0]+=d[0];o.bp[1]+=d[1];o.bp[2]+=d[2]})}

/* ---- structure ---- */
g=part("block",[0,0,0]);
add(g,rbox(0.60,0.30,0.28,0.012),GREEN,[0,0.30,0]);
add(g,rbox(0.62,0.025,0.30,0.008),GREEN,[0,0.162,0]);
add(g,rbox(0.03,0.27,0.25,0.008),GREEN,[-0.315,0.285,0]);
[-0.2,-0.07,0.07,0.2].forEach(function(x){[1,-1].forEach(function(s){
  add(g,cyl(0.018,0.008),STEEL,[x,0.38,s*0.1405],AZ);add(g,rbox(0.1,0.012,0.006,0.002),GREENL,[x,0.255,s*0.141])})});
[1,-1].forEach(function(s){add(g,rbox(0.5,0.014,0.01,0.004),GREENL,[0,0.43,s*0.143])});

g=part("sump",[0,-0.5,0]);
add(g,rbox(0.58,0.03,0.27,0.008),GREEN,[0,0.14,0]);
add(g,rbox(0.54,0.10,0.23,0.022),GREEN,[0,0.085,0]);
add(g,rbox(0.50,0.03,0.20,0.012),GREEN,[0,0.032,0]);
bolt(g,[-0.2,0.012,0],null,0.014,0.016);
for(i=0;i<12;i++){var bx=-0.26+i*0.0473;[1,-1].forEach(function(s){bolt(g,[bx,0.158,s*0.12],null,0.006,0.006)})}

g=part("head",[0,0.45,0]);
add(g,rbox(0.60,0.10,0.26,0.01),GREEN,[0,0.50,0]);
add(g,rbox(0.42,0.055,0.045,0.012),GREEN,[0.0,0.505,-0.15]);
add(g,rbox(0.05,0.04,0.05,0.01),GREEN,[-0.02,0.505,-0.18]);

g=part("rockercase",[0,0.8,0]);
add(g,rbox(.572,.045,.206,.008),GREEN,[-.004,.5715,-.002]);
g=part("rocker",[0,0.85,0]);
(function(){var sh=new T.Shape(),n=56,pts=[],k,x,zz;
  for(k=0;k<=n;k++){x=-0.28+0.56*k/n;zz=0.099-0.0075*Math.cos((x+0.24)/0.16*Math.PI*2)-(Math.abs(x)>0.25?(Math.abs(x)-0.25)*1.6:0);pts.push([x,zz])}
  sh.moveTo(pts[0][0],-pts[0][1]);for(k=0;k<=n;k++)sh.lineTo(pts[k][0],-pts[k][1]);
  for(k=n;k>=0;k--)sh.lineTo(pts[k][0],pts[k][1]);sh.closePath();
  var gg=new T.ExtrudeGeometry(sh,{depth:0.05,bevelEnabled:true,bevelThickness:0.004,bevelSize:0.004,bevelSegments:2,curveSegments:2});
  gg.rotateX(-Math.PI/2);add(g,gg,GREEN,[0,0.55,0])})();
g=part("oilfill",[0,1.2,0]);
add(g,cyl(0.03,0.006),STEEL,[-.158,.629,-.026]);var oc=osub("cap",[-.158,.629,-.026],[0,1,0]);g.add(oc);
(function(){var sh=new T.Shape(),n=84,k;
  for(k=0;k<=n;k++){var th=k/n*Math.PI*2,rr=0.0295+0.0045*Math.cos(7*th);if(k===0)sh.moveTo(rr,0);else sh.lineTo(rr*Math.cos(th),rr*Math.sin(th))}
  var gg=new T.ExtrudeGeometry(sh,{depth:0.022,bevelEnabled:true,bevelThickness:0.003,bevelSize:0.0025,bevelSegments:2,curveSegments:1});
  gg.rotateX(-Math.PI/2);add(oc,gg,BLACK,[0,0.002,0]);
  add(oc,cyl(0.0205,0.004),{c:"#4a5258",r:0.45,m:0.3},[0,0.0285,0]);
  add(oc,new T.TorusGeometry(0.0135,0.0018,6,24),{c:"#c9ced2",r:0.4,m:0.6},[0,0.0307,0],[Math.PI/2,0,0]);
  add(oc,cyl(0.004,0.003),{c:"#c9ced2",r:0.4,m:0.6},[0,0.031,0]);
  add(oc,cyl(0.02,0.004),BLACK,[0,0.0035,0])})();

g=part("flywheel",[0.25,0,0]);
add(g,cyl(0.19,0.10),GREEN,[0.35,0.20,0],AX);
add(g,cyl(0.207,0.014),GREEN,[0.303,0.20,0],AX);
add(g,cyl(0.2,0.012),GREEN,[0.33,0.20,0],AX);
for(i=0;i<10;i++){var ra=i/10*Math.PI*2+0.15;add(g,rbox(0.075,0.022,0.012,0.003),GREENL,[0.35,0.20+0.192*Math.cos(ra),0.192*Math.sin(ra)],[ra-Math.PI/2,0,0]);}
for(i=0;i<8;i++){var rb=i/8*Math.PI*2;bolt(g,[0.303,0.20+0.2*Math.cos(rb),0.2*Math.sin(rb)],AX,0.0085,0.009)}
add(g,cyl(0.178,0.012),GREENL,[0.40,0.20,0],AX);
for(i=0;i<12;i++){var a=i/12*Math.PI*2;bolt(g,[0.408,0.20+0.17*Math.cos(a),0.17*Math.sin(a)],AX,0.0075,0.008)}
add(g,rbox(0.10,0.03,0.34,0.01),GREEN,[0.35,0.03,0]);

/* ---- front end: pulleys, pump, belt, alternator ---- */
part("crankpulley",[-.5,0,0]);
g=part("circpump",[-.5,.2,0]);
add(g,cyl(.06,.046),GREEN,[-.337,.47,0],AX);
g=part("alternator",[-.3,.1,.6]);
add(g,cyl(.056,.049),BLACK,[-.189,.36,.22],AX);
add(g,cyl(.018,.022),RED,[-.162,.36,.22],AX);
add(g,cyl(.027,.046),STEEL,[-.348,.36,.22],AX);
add(g,rbox(.10,.028,.07,.006),GREEN,[-.26,.435,.185]);
add(g,rbox(.08,.03,.09,.006),GREEN,[-.26,.295,.178]);
var ab=osub("abolt",[0,0,0],[0,1,0]);g.add(ab);
/* the alternator bolts A, B and C are separate parts, built in frontface.js */

// One set of centre lines and pitch radii drives both the belt and the wheels.
// The pitch line runs 5.5 mm above the metal radius, through the belt section.
const pulleys=[['crankpulley',.20,0,.075],['circpump',.47,0,.052],['alternator',.36,.22,.036]];
const pitchRadius=r=>r+.0055;
const crankPitch=pitchRadius(pulleys[0][3]);
var beltPath,beltMark;
g=part("belt",[-0.9,0,0]);
(function(){
  var pts=[];
  for(const [,y,z,r] of pulleys){
    for(let i=0;i<96;i++){
      const t=i/96*Math.PI*2;
      pts.push([z+pitchRadius(r)*Math.sin(t),y+pitchRadius(r)*Math.cos(t)]);
    }
  }
  pts.sort(function(a,b){return a[0]-b[0]||a[1]-b[1]});
  function cr(o,a,b){return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])}
  var lo=[],up=[],k;
  for(k=0;k<pts.length;k++){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],pts[k])<=0)lo.pop();lo.push(pts[k])}
  for(k=pts.length-1;k>=0;k--){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],pts[k])<=0)up.pop();up.push(pts[k])}
  up.pop();lo.pop();var h=lo.concat(up);
  // The hull winds counterclockwise in (z,y). Reverse it so the top run
  // travels toward +z, the tangent of a positive rotation about the crank's X axis.
  var path=h.reverse().map(function(p){return [0,p[1],p[0]]});
  beltPath=new T.CurvePath();
  path.forEach((p,i)=>beltPath.add(new T.LineCurve3(new T.Vector3(...p),new T.Vector3(...path[(i+1)%path.length]))));
  var bgeo=new T.TubeGeometry(beltPath,220,.0045,10,true);
  // A single light witness mark remains visible on the face and edge.
  beltMark=add(g,rbox(.031,.0098,.008,.001),PALE,[PX,0,0]);
  [["beltOld",{c:"#3b352e",r:0.95,m:0}],["beltNew",RUBBER]].forEach(function(q){var bs=osub(q[0],[0,0,0],[-1,0,0]);g.add(bs);var m=add(bs,bgeo,q[1],[PX,0,0]);m.scale.x=3.2});
  OJ.beltNew.x=0.22;OJ.beltNew.tx=0.22;OJ.beltNew.s=0;OJ.beltNew.ts=0;
})();

/* ---- cooling ---- */
g=part("heatex",[0,0.5,0.6]);
add(g,rbox(0.40,0.115,0.118,0.032),GREEN,[-0.08,0.53,0.19]);
add(g,rbox(0.30,0.02,0.10,0.008),GREENL,[-0.05,0.595,0.19]);
/* radiator-style pressure cap in a dished ring, as on the real tank */
add(g,cyl(0.044,0.01),GREEN,[-0.15,0.608,0.19]);
add(g,new T.TorusGeometry(0.041,0.0032,8,36),GREENL,[-0.15,0.613,0.19],[Math.PI/2,0,0]);
add(g,lathe([[0,0],[0.036,0],[0.038,0.004],[0.038,0.008],[0.031,0.0125],[0.013,0.0155],[0.011,0.021],[0,0.021]],36),GREEN,[-0.15,0.613,0.19],null,{ds:true});
for(i=0;i<18;i++){var ka=i/18*Math.PI*2;add(g,rbox(0.004,0.007,0.004,0.001),GREENL,[-0.15+0.0385*Math.cos(ka),0.6195,0.19+0.0385*Math.sin(ka)],[0,-ka,0])}
add(g,rbox(0.024,0.006,0.01,0.002),GREENL,[-0.15,0.6335,0.19]);
/* aft end: end cover with bolts and a small drain stub */
add(g,cyl(0.05,0.008),GREENL,[0.124,0.53,0.19],AX);
for(i=0;i<6;i++){var ea=i/6*Math.PI*2;bolt(g,[0.131,0.53+0.04*Math.cos(ea),0.19+0.04*Math.sin(ea)],AX,0.0045,0.006)}
add(g,cyl(0.009,0.03),STEEL,[0.111,0.49,0.235],AZ);
add(g,rbox(0.04,0.04,0.03,0.006),GREEN,[-0.02,0.488,0.16]);

/* in the side of the heat exchanger, behind a two-bolt cover; the detailed shape comes from assets/engine.glb */
g=part("thermostat",[0.1,0.4,1]);
add(g,cyl(0.0275,0.012),GREENL,[.068,.440,.263],AZ);

/* ---- air and exhaust ---- */
g=part("turbo",[0.2,0.7,0.5]);
g=part("aircooler",[0.1,0.7,0.8]);
g=part("exhaust",[0.6,0.6,0.6]);
/* hose clamp: flat band lying round the hose, axis along the hose, screw housing on the band */
function clampAt(g,pos,axis,r,ang){
  var sg=new T.Group();sg.position.fromArray(pos);sg.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3().fromArray(axis).normalize());sg.rotateY(ang||0);g.add(sg);
  add(sg,new T.CylinderGeometry(r,r,0.011,32,1,true),STEEL,[0,0,0],null,{ds:true});
  add(sg,rbox(0.02,0.013,0.014,0.003),STEEL,[r+0.003,0,0]);
  add(sg,hex(0.0042,0.012),ZINC,[r+0.003,0,0.0095],[Math.PI/2,0,0]);
  add(sg,cyl(0.0022,0.02),STEEL,[r+0.003,0,0.002],[Math.PI/2,0,0]);
}
function nrm(a){var l=Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]);return[a[0]/l,a[1]/l,a[2]/l]}
var EL=[[.366,.55,.225],[.385,.552,.285],[.407,.545,.309],[.452,.43,.315]];
add(g,tube(EL,0.046,false,40),GREEN);
add(g,cyl(0.058,0.014),GREEN,[.36,.55,.225],AX);
/* elbow outlet: bead and spigot along the outlet direction, hose slips over the spigot */
var ET=nrm([EL[3][0]-EL[2][0],EL[3][1]-EL[2][1],EL[3][2]-EL[2][2]]),EQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3().fromArray(ET));
/* water inlet pipe on the forward side of the elbow */
add(g,cyl(0.0125,0.07),GREENL,[.289,.506,.312]);add(g,cyl(0.0125,0.05),GREENL,[.314,.533,.312],AX);
var bead=add(g,cyl(0.05,0.012),GREEN,EL[3]);bead.quaternion.copy(EQ);
var sp=add(g,cyl(0.0385,0.07),GREEN,[EL[3][0]+ET[0]*0.035,EL[3][1]+ET[1]*0.035,EL[3][2]+ET[2]*0.035]);sp.quaternion.copy(EQ);
var HP=[[EL[3][0]+ET[0]*0.012,EL[3][1]+ET[1]*0.012,EL[3][2]+ET[2]*0.012],[EL[3][0]+ET[0]*0.075,EL[3][1]+ET[1]*0.075,EL[3][2]+ET[2]*0.075],[0.49,0.29,0.335],[0.52,0.25,0.345],[0.54,0.19,0.345],[0.54,0.125,0.345]],HR=0.045;
/* the hose sits in its own group, so it stays when the elbow is swapped for the Blender casting */
var HG=new T.Group();g.add(HG);
hose(HG,HP,HR,RUBBER);
var HC=curve(HP);
for(var ri=0;ri<22;ri++){var ru=0.2+ri*0.034,rq=HC.getPoint(ru),rt=HC.getTangent(ru);var rm=add(HG,new T.TorusGeometry(HR+0.0004,0.0028,6,24),RUBBER,[rq.x,rq.y,rq.z]);rm.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),rt)}
[0.045,0.11].forEach(function(u,k){var q=HC.getPoint(u),t=HC.getTangent(u);clampAt(g,[q.x,q.y,q.z],[t.x,t.y,t.z],HR+0.0025,k*Math.PI)});
/* lower connection: steel inlet pipe, hose over it, double clamp */
add(HG,cyl(0.039,0.09),STEEL,[0.54,0.12,0.345]);add(HG,cyl(0.05,0.012),STEEL,[0.54,0.075,0.345]);
[0.88,0.96].forEach(function(u,k){var q=HC.getPoint(u),t=HC.getTangent(u);clampAt(g,[q.x,q.y,q.z],[t.x,t.y,t.z],HR+0.0025,k*Math.PI)});

g=part("airfilter",[0.3,0.5,-0.7]);
/* ---- fuel ---- */
g=part("injpump",[0,0,-0.6]);
add(g,rbox(0.20,0.08,0.02,0.006),ALU,[-0.12,0.35,-0.15]);
add(g,cyl(0.036,0.18),ALU,[-0.12,0.355,-0.185],AX);
add(g,cyl(0.044,0.03),BLACK,[-0.225,0.355,-0.185],AX);add(g,cyl(0.03,0.02),STEEL,[-0.045,0.355,-0.185],AX);
[-0.18,-0.14,-0.10,-0.06].forEach(function(x){add(g,hex(0.0135,0.03),GREEN,[x,0.4,-0.185]);add(g,cyl(0.009,0.012),GREEN,[x,0.42,-0.185])});
add(g,cyl(0.022,0.06),BLACK,[-0.195,0.405,-0.2]);
shiftG(g,[-0.04,0,0]);

g=part("injectors",[0,0.9,-0.4]);
var IPC=[];
XS.forEach(function(x,k){
  add(g,cyl(0.017,0.012),GREEN,[x,0.56,-0.12],[-0.3,0,0]);
  add(g,cyl(0.011,0.07),GREEN,[x,0.585,-0.125],[-0.3,0,0]);
  add(g,hex(0.0145,0.02),GREEN,[x,0.623,-0.136],[-0.3,0,0]);
  add(g,cyl(0.0105,0.01),STEEL,[x,0.636,-0.139],[-0.3,0,0]);
  add(g,cyl(0.004,0.022),BRASS,[x+0.016,0.612,-0.134],[0,0,Math.PI/2]);
  var xd=[-0.22,-0.18,-0.14,-0.10][k],dx=x-xd;
  var pts=[[xd,.423,-.185],[xd,.46,-.19],[xd-.015,.487,-.224],[xd-.017,.526,-.230],[xd+.02,.544+.011*k,-.230],[x-.018,.55+.011*k,-.224],[x,.585+.01*k,-.19],[x,.632,-.163],[x,.632,-.141]];
  add(g,tube(pts,0.0048,false,60),GREEN);IPC.push(curve(pts));
});
[.365,.51].forEach(u=>{
  for(let i=0;i<3;i++){
    const p=IPC[i].getPoint(u),q=IPC[i+1].getPoint(u),d=q.clone().sub(p);
    const plate=add(g,rbox(d.length()+.016,.015,.015,.003),GREENL,p.clone().lerp(q,.5).toArray());
    plate.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),d.normalize());
    bolt(g,[p.x,p.y,p.z-.01],AZ,.005,.006,GREEN);
  }
});
add(g,tube([[-0.2,0.64,-0.14],[0,0.645,-0.145],[0.22,0.64,-0.14]],0.003,false,12),BLACK);

g=part("fuelfilter",[0.3,0.2,-0.8]);
add(g,rbox(0.07,0.04,0.09,0.008),GREEN,[0.17,0.47,-0.185]);
add(g,rbox(0.10,0.04,0.09,0.008),GREEN,[0.17,0.48,-0.225]);
/* spin-on filter: plain white can with a rolled steel rim, hanging from the head */
["ffOld","ffNew"].forEach(function(nm){var fs=osub(nm,[0.17,0.42,-0.262],[0,-1,0]);g.add(fs);
  add(fs,lathe([[0,-0.058],[0.024,-0.058],[0.034,-0.055],[0.039,-0.049],[0.0405,-0.042],[0.0405,0.034],[0,0.034]],48),nm==="ffOld"?{c:"#dcd9cf",r:0.6,m:0.05}:WHITE);
  add(fs,lathe([[0.0405,0.032],[0.0425,0.033],[0.0425,0.040],[0.041,0.043],[0,0.043]],48),STEEL)});
OJ.ffNew.x=0.15;OJ.ffNew.tx=0.15;OJ.ffNew.s=0;OJ.ffNew.ts=0;
/* vent screw on the head, and the hand primer: the black button on the dome, which leans outward */
var fv=osub("fvent",[0.193,0.5055,-0.236],[0,1,0]);g.add(fv);
add(fv,cyl(0.0075,0.004),STEEL,[0,0,0]);add(fv,cyl(0.0058,0.006),STEEL,[0,0.004,0]);add(fv,rbox(0.0125,0.0012,0.0018,0.0003),BLACK,[0,0.0068,0]);add(fv,cyl(0.003,0.016),STEEL,[0,-0.009,0]);
var PRIME=new T.Vector3(0,0.82,-0.572).normalize(), fpl=osub("fpump",[0.17,0.484+0.057*PRIME.y,-0.262+0.057*PRIME.z],[0,0,0]);
fpl.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),PRIME);g.add(fpl);
add(fpl,lathe([[0,-0.012],[0.0185,-0.012],[0.0185,0.016],[0.017,0.0195],[0.012,0.020],[0.0085,0.0185],[0.007,0.011],[0,0.010]],40),BLACK);
/* manual photo: filter sits level with the oil filter's centreline, between the feed pump and the injection pump */
shiftG(g,[-0.15,0,0],["ffOld","ffNew","fvent","fpump"]);
hose(g,[[0.065,0.482,-0.225],[0.1,0.5,-0.222],[0.135,0.49,-0.208],[0.14,0.468,-0.2]],0.0065,BLACK);
hose(g,[[-0.03,0.5,-0.225],[-0.075,0.545,-0.25],[-0.12,0.5,-0.25],[-0.135,0.43,-0.22],[-0.135,0.392,-0.195]],0.0065,BLACK);

g=part("fuelpump",[0.1,-0.2,-0.7]);
add(g,cyl(0.028,0.05),ALU,[0.08,0.27,-0.17],AZ);add(g,cyl(0.03,0.012),STEEL,[0.08,0.27,-0.2],AZ);
add(g,rbox(0.05,0.02,0.035,0.005),ALU,[0.08,0.30,-0.165]);
shiftG(g,[0.06,0.175,0]);

/* ---- lubrication ---- */
g=part("oilfilter",[-0.2,-0.2,-0.7]);
add(g,cyl(0.04,0.004),RUBBER,[-0.14,0.20,-0.177],AZ);
[["ofOld",{c:"#cfd3d6",r:0.6,m:0.1}],["ofNew",WHITE]].forEach(function(q){
  var sg=osub(q[0],[-0.14,0.20,-0.178],[0,0,-1]);
  add(sg,lathe([[0.052,0],[0.052,0.008],[0.047,0.011],[0.046,0.095],[0.042,0.106],[0.03,0.113],[0,0.115]]),q[1],[0,0,0],[-Math.PI/2,0,0]);
  add(sg,cyl(0.0465,0.02),BLUE,[0,0,-0.06],AZ);g.add(sg)});
shiftG(g,[0.16,0,0],["ofOld","ofNew"]);
OJ.ofNew.x=0.15;OJ.ofNew.tx=0.15;OJ.ofNew.s=0;OJ.ofNew.ts=0;

/* plate cooler between the block and the oil filter; the shape comes from assets/engine.glb */
g=part("oilcooler",[-0.1,-0.1,-0.5]);
add(g,cyl(0.046,0.021),ALU,[.02,.204,-.166],AZ);

g=part("dipstick",[0,0.6,-0.5]);
add(g,cyl(0.011,0.2),BLACK,[-0.06,0.40,-0.2]);add(g,cyl(0.016,0.012),ALU,[-0.06,0.305,-0.2]);
var dq=osub("dip",[-0.06,0.50,-0.2],[0,1,0]);g.add(dq);
add(dq,cyl(0.006,0.2),STEEL,[0,-0.07,0]);
add(dq,new T.TorusGeometry(0.015,0.0045,8,18),YEL,[0,0.05,0],[0,Math.PI/2,0]);add(dq,cyl(0.013,0.012),YEL,[0,0.004,0]);
/* oil drain hose and container (shown while pumping out) */
var dr=osub("drain",[0,0,0],[0,0,0]);g.add(dr);OJ.drain.s=0;OJ.drain.ts=0;
add(dr,cyl(0.012,0.03),BRASS,[-0.27,0.27,-0.168],AZ);
hose(dr,[[-0.27,0.27,-0.18],[-0.27,0.25,-0.24],[-0.27,0.16,-0.3],[-0.27,0.1,-0.3]],0.007,{c:"#c8a64a",r:0.6,m:0});
add(dr,lathe([[0.0,0],[0.06,0],[0.065,0.01],[0.07,0.11],[0.0,0.11]].map(function(a){return [a[0],a[1]]}),28),{c:"#2f6fa8",r:0.6,m:0.05},[-0.27,0.002,-0.3]);

g=part("rawpump",[-0.6,-0.1,-0.5]);
/* Set out from the catalogue drawing: square foot on the timing gear casing, short neck, round
   impeller housing, and both hose spigots pointing down (inlet and outlet side by side). */
var PXC=-0.352,PYC=0.215,PZC=-0.16,PUMP={},SPIG=[-0.143,-0.177];
add(g,rbox(0.009,0.086,0.086,0.004),GREEN,[-0.3215,PYC,PZC]);
[-1,1].forEach(function(sy){[-1,1].forEach(function(sz){bolt(g,[-0.3275,PYC+sy*0.034,PZC+sz*0.034],AX,0.0055,0.006)})});
add(g,lathe([[0.043,-0.0225],[0.05,-0.0225],[0.05,0.0225],[0.043,0.0225]],40),GREEN,[PXC,PYC,PZC],AX,{ds:true});
add(g,cyl(0.05,0.008),GREEN,[PXC+0.0265,PYC,PZC],AX);add(g,cyl(0.012,0.012),STEEL,[PXC+0.0195,PYC,PZC],AX);
add(g,rbox(0.036,0.03,0.074,0.008),GREEN,[PXC+0.004,PYC-0.05,PZC]);
SPIG.forEach(function(z){add(g,cyl(0.0125,0.034),BRASS,[PXC,0.142,z]);add(g,cyl(0.0145,0.004),BRASS,[PXC,0.129,z])});
function sub(name,dx){var s2=new T.Group();s2.position.set(PXC+(dx||0),PYC,PZC);g.add(s2);PUMP[name]={g:s2,bx:s2.position.x,by:PYC,x:0,s:1,tx:0,ts:1};return s2}
var OLDI={c:"#5a4636",r:0.9,m:0}, NEWI={c:"#16324a",r:0.8,m:0};
var pb=sub("bolts"),pcv=sub("cover"),ga=sub("gOld"),gb=sub("gNew"),io=sub("impOld"),inw=sub("impNew");
add(pcv,cyl(0.052,0.009),ALU,[-0.0285,0,0],AX);
for(i=0;i<6;i++){var a6=i/6*Math.PI*2;bolt(pb,[-0.040,0.04*Math.cos(a6),0.04*Math.sin(a6)],AX,0.0055,0.006)}
function ring(){return lathe([[0.03,-0.0008],[0.05,-0.0008],[0.05,0.0008],[0.03,0.0008]],40)}
add(ga,ring(),{c:"#c9bfa5",r:0.9,m:0},[-0.0238,0,0],AX,{ds:true});add(gb,ring(),{c:"#d8d0b8",r:0.9,m:0},[-0.0238,0,0],AX,{ds:true});
function impeller(grp,pal,broken){
  add(grp,cyl(0.014,0.036),pal,[0,0,0],AX);add(grp,cyl(0.0085,0.038),BRASS,[0,0,0],AX);
  for(var k=0;k<8;k++){
    if(broken&&(k===2||k===3)){var st=new T.Group();st.rotation.x=k/8*Math.PI*2;grp.add(st);add(st,rbox(0.036,0.006,0.003,0.0008),pal,[0,0.017,0]);continue}
    var v=new T.Group();v.rotation.x=k/8*Math.PI*2;grp.add(v);
    var vm=add(v,rbox(0.036,0.032,0.0032,0.001),pal,[0,0.03,0.004],[0.45,0,0])}
}
impeller(io,OLDI,true);impeller(inw,NEWI,false);

/* inlet: sea cock, along the alternator side, under the crank pulley to the pump. Outlet: under the front of the engine and up the alternator side to the charge air cooler. */
g=part("rawhose",[-0.5,-0.2,0.2]);
hose(g,[[-.352,.146,-.143],[-.352,.105,-.135],[-.348,.076,-.06],[-.335,.078,.05],[-.27,.088,.135],[-.12,.098,.158],[.12,.10,.16],[.34,.115,.155],[.45,.155,.14],[.50,.195,.115]],.0155,RUBBER);
/* Volvo's drawings show one hose (3584095) from the pump to the charge air cooler, then 3584096 on to the heat
   exchanger, then 3589453 to the exhaust elbow. The first is painted green on the owner's engine. */
hose(g,[[-.352,.146,-.177],[-.353,.10,-.172],[-.352,.052,-.09],[-.345,.045,.04],[-.327,.07,.135],[-.31,.15,.185],[-.26,.225,.197],[-.18,.252,.197],[-.08,.285,.212],[.034,.325,.236],[.208,.385,.240],[.275,.407,.226],[.315,.427,.198],[.3235,.433,.166],[.3235,.433,.144]],.0155,GREEN);
hose(g,[[.3525,.433,.144],[.3525,.433,.168],[.350,.438,.202],[.325,.452,.232],[.27,.475,.238],[.225,.485,.224],[.194,.485,.222]],.0145,RUBBER);
hose(g,[[.194,.535,.222],[.218,.533,.226],[.243,.503,.256],[.258,.462,.288],[.275,.443,.307],[.289,.455,.312],[.289,.486,.312]],.0145,RUBBER);
[[[.3235,.433,.156],[0,0,1],.0168],[[.3525,.433,.156],[0,0,1],.0158],[[.204,.485,.222],[1,0,0],.0158],[[.204,.535,.222],[1,0,0],.0158],[[.289,.478,.312],[0,1,0],.0158]].forEach(function(q){clampAt(g,q[0],q[1],q[2],1.6)});
SPIG.forEach(function(z){clampAt(g,[-.352,.138,z],[0,1,0],.0175,.5)});
/* ---- electrical ---- */
g=part("starter",[0.1,-0.2,0.7]);
add(g,cyl(0.042,0.115),BLACK,[0.215,0.215,0.205],AX);add(g,cyl(0.036,0.03),ALU,[0.287,0.215,0.205],AX);
add(g,cyl(0.024,0.09),STEEL,[0.205,0.272,0.205],AX);add(g,cyl(0.012,0.022),BLACK,[0.262,0.272,0.205],AX);
add(g,cyl(0.0055,0.016),RED,[0.17,0.305,0.205]);add(g,cyl(0.0055,0.016),STEEL,[0.2,0.305,0.205]);
add(g,rbox(0.02,0.1,0.1,0.006),ALU,[0.275,0.215,0.205]);

g=part("relaybox",[-0.1,0.3,0.9]);
/* box and wiring are built in details.js */

g=part("battery",[0,0,0.5]);
add(g,rbox(0.20,0.15,0.13,0.012),BLACK,[-0.44,0.075,0.5]);add(g,rbox(0.20,0.014,0.13,0.004),GREY,[-0.44,0.157,0.5]);
add(g,rbox(0.204,0.04,0.002,0.001),YEL,[-0.44,0.1,0.566]);
add(g,cyl(0.012,0.02),RED,[-0.5,0.174,0.5]);add(g,cyl(0.012,0.02),STEEL,[-0.38,0.174,0.5]);
add(g,tube([[-0.5,0.17,0.5],[-0.48,0.15,0.42],[-0.3,0.1,0.34],[0.0,0.09,0.3],[0.17,0.13,0.23],[0.17,0.3,0.205]],0.0055,false,50),RED);

g=part("mounts",[0,-0.9,0]);
(function(){
  var SF={c:"#8c949a",r:0.5,m:0.6};
  var fp=new T.Shape();fp.moveTo(-0.045,0);fp.lineTo(0.045,0);fp.lineTo(0.045,0.028);fp.lineTo(0.02,0.068);fp.lineTo(-0.02,0.068);fp.lineTo(-0.045,0.028);fp.closePath();
  var fg=new T.ExtrudeGeometry(fp,{depth:0.07,bevelEnabled:false,curveSegments:1});fg.translate(0,0,-0.035);
  [[-0.22,0.205],[-0.22,-0.205]].forEach(function(p){
    var px=p[0],pz=p[1],sd=pz>0?1:-1;
    add(g,rbox(0.13,0.01,0.09,0.004),SF,[px,0.005,pz]);
    bolt(g,[px-0.052,0.014,pz],null,0.007,0.008);bolt(g,[px+0.052,0.014,pz],null,0.007,0.008);
    add(g,fg,SF,[px,0.01,pz],null,{ds:true});
    add(g,cyl(0.032,0.006),STEEL,[px,0.081,pz]);
    add(g,cyl(0.03,0.058,0.024),RUBBER,[px,0.113,pz]);
    add(g,cyl(0.034,0.006),STEEL,[px,0.145,pz]);
    add(g,rbox(0.075,0.026,0.085,0.008),GREEN,[px,0.165,sd*0.178]);
    add(g,rbox(0.06,0.06,0.016,0.004),GREEN,[px,0.17,sd*0.142]);
    add(g,cyl(0.0055,0.14),STEEL,[px,0.15,pz]);
    add(g,cyl(0.017,0.003),STEEL,[px,0.1815,pz]);
    bolt(g,[px,0.153,pz],null,0.011,0.009);bolt(g,[px,0.188,pz],null,0.011,0.009);bolt(g,[px,0.1985,pz],null,0.011,0.007);
  });
})();

part("driveupper",[.5,.3,0]);
part("sdip",[.6,.5,.2]);
g=part("seal",[0.6,-0.1,0]);
add(g,lathe([[0.072,0.002],[0.085,0.018],[0.12,0.024],[0.155,0.014],[0.19,0.026],[0.2,0.004],[0.196,-0.004],[0.155,0.008],[0.12,0.017],[0.085,0.01],[0.074,-0.003]],48),RUBBER,[0.50,0.118,0],null,{ds:true});
add(g,new T.TorusGeometry(0.201,0.004,8,56),STEEL,[0.50,0.122,0],[Math.PI/2,0,0]);
add(g,new T.TorusGeometry(0.073,0.0035,8,40),STEEL,[0.50,0.118,0],[Math.PI/2,0,0]);

g=part("seacock",[0.6,0.1,0.6]);
add(g,new T.SphereGeometry(0.026,16,12),BRASS,[0.50,0.195,0.145]);
add(g,cyl(0.017,0.05),BRASS,[0.50,0.195,0.115],AZ);add(g,cyl(0.015,0.045),BRASS,[0.55,0.195,0.145],AX);
add(g,cyl(0.007,0.03),STEEL,[0.50,0.222,0.145]);
var LEV=new T.Group();LEV.position.set(0.50,0.238,0.145);g.add(LEV);
add(LEV,rbox(0.011,0.008,0.09,0.002),RED,[0,0,0.04]);add(LEV,new T.SphereGeometry(0.0095,10,8),RED,[0,0,0.088]);
add(g,cyl(0.034,0.085),CLEAR,[0.60,0.195,0.145]);add(g,cyl(0.037,0.014),BLACK,[0.60,0.245,0.145]);add(g,cyl(0.037,0.014),BLACK,[0.60,0.148,0.145]);
hose(g,[[0.55,0.195,0.145],[0.57,0.2,0.145]],0.016,RUBBER);

g=part("leg",[0.6,-0.4,0]);
var LEGP=null,LEGSEC=null,LP={c:"#aab1b6",r:0.45,m:0.2};
(function(){
  /* leg: blunt rounded-rectangle section, near-parallel sides, three real through-slots in the forward third */
  var poly=[],k,n=40,A=0.098,B=0.051,E=2.3;
  for(k=0;k<n;k++){var th=k/n*Math.PI*2,cs=Math.cos(th),sn=Math.sin(th);
    poly.push([A*(cs<0?-1:1)*Math.pow(Math.abs(cs),2/E),B*(sn<0?-1:1)*Math.pow(Math.abs(sn),2/E)])}
  LEGSEC=poly;
  function clip(pl,keep){var out=[];for(var i2=0;i2<pl.length;i2++){var a=pl[i2],b=pl[(i2+1)%pl.length],ia=keep(a),ib=keep(b);
      if(ia)out.push(a);
      if(ia!==ib){var lim=keep.lim,tt=(lim-a[0])/(b[0]-a[0]);out.push([lim,a[1]+tt*(b[1]-a[1])])}}return out}
  var KA=function(p){return p[0]<=-0.057};KA.lim=-0.057;
  var KB=function(p){return p[0]>=-0.035};KB.lim=-0.035;
  var YT=0.185,YB=-0.26;
  function seg(pl,y0,y1){
    var sh=new T.Shape(pl.map(function(p){return new T.Vector2(p[0],p[1])}));
    var geo=new T.ExtrudeGeometry(sh,{depth:y0-y1,bevelEnabled:false,curveSegments:1});
    geo.rotateX(-Math.PI/2);geo.translate(0,y1,0);
    var ps=geo.attributes.position;
    for(var q=0;q<ps.count;q++){var yy=ps.getY(q),r=(YT-yy)/(YT-YB);ps.setX(q,ps.getX(q)*(1-0.1*r));ps.setZ(q,ps.getZ(q)*(1-0.08*r))}
    ps.needsUpdate=true;geo.computeVertexNormals();
    add(g,geo,LP,[0.50,-0.07,0])}
  var bands=[[.185,-.093,0],[-.093,-.106,1],[-.106,-.12,0],[-.12,-.133,1],[-.133,-.147,0],[-.147,-.160,1],[-.160,-.26,0]];
  bands.forEach(function(bd){
    if(!bd[2])seg(poly,bd[0],bd[1]);
    else{seg(clip(poly,KA),bd[0],bd[1]);seg(clip(poly,KB),bd[0],bd[1])}});
  /* rounded foot: lofted rings that close the leg section into a blunt bottom */
  var rings=8,pos=[],idx=[],sc=0.9,sz=0.92,hFoot=0.055,y0=-0.07+YB;
  for(var r2=0;r2<=rings;r2++){var ph=r2/rings*Math.PI/2,f=Math.cos(ph),yy2=y0-hFoot*Math.sin(ph);
    for(k=0;k<n;k++)pos.push(poly[k][0]*sc*f,yy2,poly[k][1]*sz*f)}
  for(var r3=0;r3<rings;r3++)for(k=0;k<n;k++){var k2=(k+1)%n,i0=r3*n+k,i1=r3*n+k2,i2=(r3+1)*n+k,i3=(r3+1)*n+k2;idx.push(i0,i2,i1,i1,i2,i3)}
  var fg=new T.BufferGeometry();fg.setAttribute("position",new T.Float32BufferAttribute(pos,3));fg.setIndex(idx);fg.computeVertexNormals();
  add(g,fg,LP,[0.50,0,0],null,{ds:true});
})();
add(g,rbox(0.25,0.03,0.12,0.012),LP,[0.50,0.1,0]);

g=part("lower",[0.6,-0.7,0]);
/* straight shaft housing running aft from the leg, as on the 150S (no torpedo bulb) */
add(g,cyl(0.039,0.115),LP,[0.596,-0.30,0],AX);
add(g,lathe([[0.041,-0.004],[0.047,-0.002],[0.047,0.002],[0.041,0.004]],32),LP,[0.585,-0.30,0],[0,0,-Math.PI/2],{ds:true});
add(g,cyl(.018,.105),STEEL,[.688,-.30,0],AX);
g=part("sdrain",[0.5,-0.9,0.3]);
/* saildrive oil drain nut, under the aft part of the foot (owner's photo) (blender/drive.py has the finished one). The round hole further forward,
   straight below the three slots, is the cooling water intake (part of the Blender leg). */
(function(){var hx=0.56,hy=-0.3725,th=0,tl=[0,0,th],nx=Math.sin(th),ny=-Math.cos(th);
  var at=function(d){return [hx+nx*d,hy+ny*d,0]};
  add(g,lathe([[0,-0.0012],[0.0145,-0.0012],[0.0145,0.0012],[0,0.0012]],32),STEEL,at(0.0006),tl);
  add(g,hex(0.0095,0.007),STEEL,at(0.0048),tl);
  add(g,cyl(0.0035,0.0012),{c:"#2a3036",r:0.6,m:0.4},at(0.0085),tl);
})();

g=part("anode",[1.0,-0.7,0]);
/* split anode collar with saw-tooth rim, clamped round the housing where it leaves the leg */
(function(){var cx=0.612,cy=-0.30,R=0.054;
  add(g,lathe([[0.04,-0.016],[R,-0.016],[R,0.016],[0.04,0.016]],36),ZINC,[cx,cy,0],[0,0,-Math.PI/2],{ds:true});
  add(g,rbox(.032,.003,.108,.001),CAST,[cx,cy,0]);
  add(g,rbox(0.03,0.016,0.03,0.004),ZINC,[cx,cy-0.057,0.0]);
  bolt(g,[cx,cy-0.058,0.0],null,0.008,0.03,STEEL);
})();

g=part("prop",[1.4,-0.7,0]);
/* three-blade folding propeller: blades open under power, fold aft when stopped */
var PROPB=[],foldV=1;
add(g,lathe([[0,0],[0.028,0.004],[0.034,0.02],[0.034,0.05],[0.028,0.074],[0.012,0.088],[0,0.092]]),ALU,[0.672,-0.30,0],[0,0,-Math.PI/2]);
add(g,cyl(0.034,0.012),STEEL,[0.676,-0.30,0],AX);
(function(){
  /* Earlier explorer's six blade stations, lofted with a rounded, twisted section. */
  var stations=[[.19,.065,0],[.306,.14,.035],[.504,.245,.095],[.684,.285,.155],[.837,.205,.205],[.9,.07,.225],[.91,.001,.226]];
  var shapePath=new T.CatmullRomCurve3(stations.map(a=>new T.Vector3(...a))),xyz=[],idx=[];
  for(let i=0;i<=38;i++){
    const q=shapePath.getPoint(i/38);
    for(let j=0;j<18;j++){
      const t=j*Math.PI/9, chord=q.y*.19*Math.cos(t), pitch=.69-i*.01;
      xyz.push(q.z*.092+Math.sin(pitch)*chord+.006*Math.sin(t)*(1-i/39), (q.x-.19)*.242,Math.cos(pitch)*chord-.026*(i/38)**2);
      if(i){let a=i*18+j,b=i*18+(j+1)%18;idx.push(a-18,b-18,a,b,a,b-18)}
    }
  }
  var bg=new T.BufferGeometry();bg.setAttribute("position",new T.Float32BufferAttribute(xyz,3));bg.setIndex(idx);bg.computeVertexNormals();
  [0,1,2].forEach(function(k){
    var sg=new T.Group();sg.position.set(0.715,-0.30,0);sg.rotation.x=k*Math.PI*2/3;
    var hb=new T.Group();hb.position.set(0,0.05,0);sg.add(hb);PROPB.push(hb);
    add(hb,bg,BRASS,[0,0,0],null,{ds:true});
    add(hb,cyl(0.0105,0.034),BRASS,[0,0,0],AZ);
    add(sg,rbox(0.036,0.03,0.007,0.002),ALU,[0,0.034,0.0205]);add(sg,rbox(0.036,0.03,0.007,0.002),ALU,[0,0.034,-0.0205]);
    add(sg,cyl(0.0042,0.056),STEEL,[0,0.05,0],AZ);
    add(sg,cyl(0.0068,0.004),STEEL,[0,0.05,0.027],AZ);add(sg,cyl(0.0068,0.004),STEEL,[0,0.05,-0.027],AZ);
    g.add(sg);
  });
})();

var PSPIN=new T.Group(),spinA=0;PSPIN.position.set(0.738,-0.30,0);
g.children.slice().forEach(function(c){c.position.x-=0.7;c.position.y+=0.30;PSPIN.add(c)});g.add(PSPIN);

/* ---- casting detail on block, head and sump ---- */
(function(){
  var b=groups.block,h=groups.head,s=groups.sump;
  [1,-1].forEach(function(sd){
    /* vertical stiffening ribs between the cylinders */
    [-0.14,0,0.14].forEach(function(x){add(b,rbox(0.014,0.24,0.012,0.004),GREENL,[x,0.30,sd*0.146])});
    /* main bearing line: raised skirt rail with cap bolt heads */
    add(b,rbox(0.58,0.012,0.008,0.003),GREENL,[0,0.19,sd*0.144]);
    [-0.28,-0.14,0,0.14,0.28].forEach(function(x){bolt(b,[x,0.175,sd*0.145],AZ,0.0075,0.008)});
    /* sump side ribs */
    [-0.18,-0.06,0.06,0.18].forEach(function(x){add(s,rbox(0.012,0.085,0.008,0.003),GREENL,[x,0.085,sd*0.118])});
  });
  /* timing cover: bolts round the front plate and a crankshaft seal boss */
  [0.17,0.25,0.33,0.40].forEach(function(y){[1,-1].forEach(function(sd){bolt(b,[-0.333,y,sd*0.112],AX,0.0055,0.006)})});
  [-0.06,0.06].forEach(function(z){bolt(b,[-0.333,0.165,z],AX,0.0055,0.006);bolt(b,[-0.333,0.405,z],AX,0.0055,0.006)});
  add(b,cyl(0.04,0.01),GREENL,[-0.335,0.20,0],AX);
  /* head gasket line between block and head */
  add(h,rbox(0.604,0.0035,0.284,0.001),BLACK,[0,0.4505,0]);
  /* lifting eyes, front and rear */
  [[-0.305,-0.06],[0.305,0]].forEach(function(p){
    add(h,rbox(0.01,0.07,0.05,0.003),GREEN,[p[0],0.53,p[1]]);
    add(h,new T.TorusGeometry(0.017,0.005,8,24),GREEN,[p[0],0.58,p[1]],[0,Math.PI/2,0]);
    var sx=p[0]<0?-1:1;[-0.015,0.015].forEach(function(dz){bolt(h,[p[0]+sx*0.007,0.51,p[1]+dz],AX,0.0055,0.006)})});
  /* intake manifold: lower flange and bolts between the runners */
  add(h,rbox(0.44,0.008,0.014,0.003),GREENL,[0,0.48,-0.168]);
  [-0.14,0,0.14].forEach(function(x){bolt(h,[x,0.52,-0.176],AZ,0.0055,0.006)});
  /* glow plugs below the manifold, joined by a bus wire that dips under the fuel filter head */
  XS.forEach(function(x){
    add(h,hex(0.0065,0.008),STEEL,[x,0.463,-0.134],AZ);
    add(h,cyl(0.0038,0.012),STEEL,[x,0.463,-0.143],AZ);
    add(h,hex(0.0045,0.004),BRASS,[x,0.463,-0.151],AZ)});
  hose(h,[[-0.21,0.463,-0.153],[-0.07,0.463,-0.153],[-0.035,0.462,-0.154],[-0.02,0.445,-0.154],[0.055,0.445,-0.154],[0.068,0.462,-0.154],[0.07,0.463,-0.153],[0.21,0.463,-0.153]],0.0018,{c:"#b87333",r:0.4,m:0.85});
})();

/* ---- fuel system detail ---- */
(function(){
  var ip=groups.injpump,inj=groups.injectors,fp=groups.fuelpump,ff=groups.fuelfilter;
  var FUELH={c:"#262a2e",r:0.8,m:0}, WIRE={c:"#d8b02a",r:0.5,m:0};
  /* injection pump: drive flange bolts, pump body under the barrel, inlet banjo */
  [0,Math.PI/2,Math.PI].forEach(function(a){bolt(ip,[-0.283,0.355+0.034*Math.cos(a),-0.185+0.034*Math.sin(a)],AX,0.0045,0.006)});
  add(ip,rbox(0.15,0.035,0.05,0.008),ALU,[-0.165,0.31,-0.185]);
  [-0.22,-0.18,-0.14,-0.10].forEach(function(x){add(ip,cyl(0.0035,0.003),STEEL,[x,0.292,-0.185])});
  add(ip,new T.TorusGeometry(0.009,0.0035,8,18),STEEL,[-0.11,0.355,-0.2245]);bolt(ip,[-0.11,0.355,-0.2275],AZ,0.006,0.008);
  /* stop solenoid: connector and lead */
  add(ip,rbox(0.018,0.012,0.022,0.003),BLACK,[-0.235,0.441,-0.2]);
  function grommet(gr,x,z){add(gr,cyl(.013,.006),RUBBER,[x,0,z])}
  /* injectors: hold-down clamps and nuts, leak-off banjos, return hose to the tank */
  XS.forEach(function(x){
    add(inj,rbox(0.012,0.008,0.034,0.002),GREENL,[x-0.02,0.606,-0.118],[-0.3,0,0]);
    add(inj,cyl(0.0035,0.02),STEEL,[x-0.02,0.612,-0.104],[-0.3,0,0]);
    add(inj,hex(0.0055,0.006),STEEL,[x-0.02,0.616,-0.1],[-0.3,0,0]);
    add(inj,cyl(0.0055,0.008),BRASS,[x,0.643,-0.142]);
  });
  /* the leak-off return hose and the tank supply hose are left off for now: they hung below the engine as loose lines */

  /* feed pump: inlet banjo and supply hose from the tank */
  add(fp,new T.TorusGeometry(0.008,0.003,8,18),STEEL,[0.14,0.418,-0.172],[Math.PI/2,0,0]);bolt(fp,[0.14,0.413,-0.172],null,0.0055,0.008);


  /* filter head: mounting bolts and in/out banjos */
  [-0.02,0.06].forEach(function(x){bolt(ff,[x,0.485,-0.1395],AZ,0.005,0.006)});
  [-0.025,0.063].forEach(function(x){add(ff,cyl(0.0075,0.012),BRASS,[x,0.488,-0.225],AX)});
})();

/* ---- internals: seen in X-ray and in the teardown ---- */
part("timingcover",[-.5,0,0]);   /* filled from engine.glb */
var inside=buildInternals({T,part,mat,palette:{STEEL,ALU,CAST,BLACK,BRASS,SILVER:{c:"#c5c4bb",r:.3,m:.86}},done:function(){refresh()}});

buildFront({T,groups,part,add,rbox,cyl,hex,bolt,AX,GREEN,GREENL,STEEL,CAST,BLACK,OJ});
var detailMotion=buildDetails({T,pulleys,pitchRadius,crankPitch,groups,part,add,rbox,cyl,hex,lathe,tube,hose,clampAt,bolt,AX,AZ,GREEN,GREENL,STEEL,ALU,BLACK,CAST,RUBBER,RED,BRASS,WHITE,YEL,ZINC,OJ,PSPIN});
var core=rig.children.filter(o=>!o.userData.id);
shells.push("driveupper","leg","lower","anode","seal");
beltMark.userData.moves=true;
Object.values(groups).forEach(g=>batchMeshes(T,g));
core.filter(o=>o.isGroup).forEach(o=>batchMeshes(T,o));
/* swap in the Blender castings once they load (add ?drawn to the address to compare with the drawn ones) */
if(!/[?&]drawn/.test(location.search))loadCastings(T,{groups,mat,palette:{GREEN,GREENL,STEEL,BLACK,BRASS,ALU,CAST,RUBBER,RED,COPPER:{c:"#b87333",r:0.4,m:0.85,f:"bronze"},SILVER:{c:"#b5b4ad",r:0.44,m:0.8,f:"alloy"},FOAM:{c:"#3b3e41",r:0.98,m:0},GOLD:{c:"#c9a44c",r:0.45,m:0.45,f:"bronze"},COPPERW:{c:"#bd7040",r:0.36,m:0.8,f:"winding"},STATOR:{c:"#6f6259",r:0.52,m:0.6,f:"plates"},ALLOY:{c:"#aeaca4",r:0.5,m:0.72,f:"alloy"},LEGP:{c:"#a4abb0",r:0.42,m:0.12},OIL:{c:"#5a3a12",r:0.12,m:0}},done:function(){refresh()}});
/* state */
var camGoal=null, levT=0, levV=0, xray=false, explode=0, angle=0, focus=null, flashId=null;
function refresh(){
  idleFrames=0;
  core.forEach(o=>o.visible=!sysFilter||sysFilter==="structure");
  $("bTear").disabled=job.on;
  groups.battery.visible=selected==="battery"||sysFilter==="elec"||sim.on;
  groups.shafts.visible=xray||selected==="shafts";
  /* hidden behind the castings until something opens them up */
  Object.keys(INNER).forEach(function(id){groups[id].visible=xray||explode>0||selected===id});
  Object.keys(groups).forEach(function(id){
    var gr=groups[id], dim=sysFilter&&PARTS[id].s!==sysFilter, shell=xray&&shells.indexOf(id)>=0;
    gr.userData.pick=gr.visible&&!dim&&!shell;
    gr.traverse(function(m){if(!m.isMesh)return;
      m.material.color.copy(lin(m.userData.c));
      if(sysFilter&&!dim)m.material.color.lerp(lin(SYS[sysFilter].color),0.5);
      m.material.transparent=!!(dim||shell);
      m.material.opacity=dim?0.055:(shell?0.135:1);
      m.material.depthWrite=!(dim||shell);
      m.castShadow=!(dim||shell);
      m.material.emissive.copy(lin(id===flashId?"#2f9e5f":(id===selected?"#c8551b":"#000000")));
      m.material.emissiveIntensity=id===flashId?0.8:(id===selected?(job.on||tearing()?0.2:0.55):0);
    });
    place(gr,explode);
  });
  inside.spread(explode);
  if(views)views.labels();
  bench.repaint();
  decor.forEach(function(m){m.material.opacity=sysFilter?0.1:(xray?0.5:1);m.material.depthWrite=!(sysFilter||xray);m.castShadow=!(sysFilter||xray)});
}
function tearing(){return document.querySelector(".stagewrap").classList.contains("studio")}
function centre(id){var b=new T.Box3().setFromObject(groups[id]);return b.getCenter(new T.Vector3())}
api.refresh=refresh;
api.pose=function(p){levT=p.lever;var showTags=job.on&&job.id==="beltchange";TAGS.forEach(function(t){t.visible=showTags});Object.keys(OJ).forEach(function(k){var o=OJ[k],q=(p[k]||{});o.tx=q.x||0;o.ts=q.s===undefined?1:q.s});["bolts","cover","impOld","impNew","gOld","gNew"].forEach(function(k){var o=PUMP[k],q=p[k]||{};o.tx=q.x||0;o.ts=q.s===undefined?1:q.s})};
api.view=function(look,off){var c=new T.Vector3().fromArray(look);camGoal=c.clone().add(new T.Vector3().fromArray(off));focus=c};
api.camSnap=function(){if(camGoal){cam.position.copy(camGoal);camGoal=null}if(focus){ctl.target.copy(focus);focus=null}ctl.update()};
renderer.domElement.addEventListener("pointerdown",function(){camGoal=null});
function stepPose(dt){
  var k=1-Math.exp(-dt*5);
  Object.keys(PUMP).forEach(function(n){var o=PUMP[n];
    o.x+=(o.tx-o.x)*k;o.s+=(o.ts-o.s)*k;
    var lift=n==="bolts"?0:-o.x*0.25;
    o.g.position.set(o.bx+o.x,o.by+lift,PZC);
    o.g.scale.setScalar(Math.max(o.s,0.001));o.g.visible=o.s>0.02;
    if(n==="impOld"||n==="impNew")o.g.rotation.x=o.x*28});
  Object.keys(OJ).forEach(function(n){var o=OJ[n];o.x+=(o.tx-o.x)*k;o.s+=(o.ts-o.s)*k;
    o.g.position.set(o.bp[0]+o.dir[0]*o.x,o.bp[1]+o.dir[1]*o.x,o.bp[2]+o.dir[2]*o.x);
    if(n==="ofOld"||n==="ofNew"||n==="ffOld"||n==="ffNew")o.g.scale.setScalar(Math.max(o.s,0.001));
    if(n==="fpump")o.g.position.addScaledVector(PRIME,-o.x*0.0055*(1+Math.sin(performance.now()/170)));
    o.g.visible=o.s>0.02;
    if(n==="ofNew"||n==="ofOld")o.g.rotation.z=o.x*18});
  var open=Math.abs(helm.state.shaft)>25,fk=1-Math.exp(-dt*(open?2.5:1.2));
  foldV+=((open?0:1)-foldV)*fk;PROPB.forEach(function(h){h.rotation.z=-foldV*1.50});
  levV+=(levT-levV)*k;LEV.rotation.y=-levV*Math.PI/2;
}
api.flash=function(id){flashId=id;refresh();setTimeout(function(){flashId=null;refresh()},1800)};
api.select=function(id,fromPanel){
  selected=id||null;
  if(selected)path.mark("part",selected);
  if(bench.on)return;
  if(selected&&sysFilter&&PARTS[selected].s!==sysFilter){sysFilter=null;[].forEach.call($("sys").children,function(c){c.setAttribute("aria-pressed","false")})}
  refresh();renderPart();
  if(selected){if(!job.on&&views)views.focus(selected,fromPanel);if(sim.on)showTab("tPrac");else if(job.on){}else if(!(fromPanel&&(curTab==="tOp"||curTab==="tFault")))showTab("tPart")}
  if(sim.on)renderSel();
  window.dispatchEvent(new CustomEvent("vdt:select",{detail:{id:selected,fromPanel:!!fromPanel}}));
};
$("bXray").onclick=function(){xray=!xray;this.setAttribute("aria-pressed",xray);refresh()};
var tear=null;
var views=installViews({T,cam,renderer,scene,ctl,stage,groups,PARTS,SYS,api,refresh,
  state:()=>({selected,sysFilter,xray,explode,job:job.on,sim:sim.on,busy:!!tear,to:tear?tear.to:explode}),
  move:(pos,target,instant)=>{camGoal=pos;focus=target;if(instant)api.camSnap()},
  clear:()=>{tearStop();studio(false);selected=null;sysFilter=null;explode=0;xray=false;$("explode").value=0;$("bXray").setAttribute("aria-pressed",false);
    document.querySelectorAll("[data-sys]").forEach(b=>b.setAttribute("aria-pressed",false));refresh();renderPart();tearLabel();if(sim.on)renderSel()},
  seeThrough:()=>{if(!xray)$("bXray").click()}
});
$("explode").oninput=function(){tearStop();explode=this.value/100;if(!explode)studio(false);refresh();views.fit();tearLabel()};
/* Take apart: runs the teardown as a film on a dark studio set, with the camera drifting round.
   Dragging the model takes the camera over; the same button puts the engine back together. */
var SUN0=sun.intensity, RIM0=rim.intensity;
function studio(on){
  document.querySelector(".stagewrap").classList.toggle("studio",on);
  if(on&&!ENV_DARK)ENV_DARK=studioEnv(true);
  scene.environment=on?ENV_DARK:ENV;sun.intensity=on?1.7:SUN0;rim.intensity=on?0.3:RIM0;idleFrames=0;
}
function tearLabel(){$("bTear").textContent=(tear?tear.to:explode)>0?"Put together":"Take apart"}
function tearStop(){tear=null;ctl.autoRotate=false}
$("bTear").onclick=function(){
  if(job.on)return;
  var to=(tear?tear.to:explode)>0?0:1;
  if(to){api.reset();studio(true);setSnap("peek");explode=0.001;refresh()}else if(selected)api.select(null);
  tear={to:to,from:explode,t:0,len:still?0.01:(to?9:4.5)};
  ctl.autoRotate=to>0&&!still;ctl.autoRotateSpeed=0.9;
  views.spread(to);tearLabel();
};
function stepTear(dt){
  if(!tear)return;
  idleFrames=0;tear.t=Math.min(1,tear.t+dt/tear.len);
  explode=tear.from+(tear.to-tear.from)*tear.t;$("explode").value=Math.round(explode*100);
  Object.keys(groups).forEach(function(id){place(groups[id],explode)});inside.spread(explode);
  if(tear.t>=1){var end=tear.to;tear=null;explode=end;ctl.autoRotate=false;refresh();if(!end)studio(false);tearLabel()}
}
ctl.addEventListener("start",function(){ctl.autoRotate=false});
$("bReset").onclick=api.reset;
api.pose(POSE0);
/* picking */
var ray=new T.Raycaster(), down=null;
renderer.domElement.addEventListener("pointerdown",function(e){down=[e.clientX,e.clientY]});
renderer.domElement.addEventListener("pointerup",function(e){
  if(bench.on||!down||Math.abs(e.clientX-down[0])+Math.abs(e.clientY-down[1])>6)return;
  var r=renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),cam);
  var list=[];Object.keys(groups).forEach(function(id){if(groups[id].userData.pick)list.push(groups[id])});
  var hit=ray.intersectObjects(list,true);
  var pick=hit.find(h=>{for(let m=h.object;m;m=m.parent)if(!m.visible)return false;return true});if(pick){var o=pick.object;while(o&&!o.userData.id)o=o.parent;api.select(o.userData.id)}
});

function size(){idleFrames=0;var w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(bench.on)bench.resize();else views.resize()}
window.addEventListener("resize",size);if(window.ResizeObserver)new ResizeObserver(size).observe(stage);size();refresh();

bench.attach(createStage({T,cam,ctl,stage,rig,groups,still:matchMedia("(prefers-reduced-motion: reduce)").matches,
  kit:{add,cyl,lathe,rbox,tube,groups,OJ,PUMP,LEV,TAGS,pulleys,pitchRadius,lin,STEEL,BLACK,RUBBER,ALU,BLUE},
  move:function(pos,target,instant){camGoal=pos;focus=target;if(instant)api.camSnap()}}),{oilchange:oilChange,fuelfilter:fuelFilter,impeller:impellerChange,coolant:coolantChange,beltchange:beltChange,sdoil:saildriveOil,anodes:anodeChange,airfilter:airFilter,strainer:strainerClean});
var idleFrames=0, idlePause=0;
ctl.addEventListener("change",()=>{idleFrames=0});
var still=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches, last=performance.now();
/* smoke and steam */
var PN=90, plist=[], pidx=0, pgeo=new T.SphereGeometry(0.022,8,6), emitAcc=0, steamAcc=0, tGauge=0;
(function(){for(var k=0;k<PN;k++){var p=new T.Mesh(pgeo,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));p.visible=false;p.userData={on:false,age:0,life:1,o:0,sc:1,v:new T.Vector3()};scene.add(p);plist.push(p)}})();
function emit(x,y,z,col,op,vx,vy,vz,life,sc){
  var p=plist[pidx=(pidx+1)%PN],u=p.userData;u.on=true;u.age=0;u.life=life;u.o=op;u.sc=sc;
  u.v.set(vx+(Math.random()-0.5)*0.03,vy+(Math.random()-0.5)*0.02,vz+(Math.random()-0.5)*0.03);
  p.position.set(x,y,z);p.material.color.copy(lin(col));p.visible=true}
function stepParticles(dt){
  for(var k=0;k<PN;k++){var p=plist[k],u=p.userData;if(!u.on)continue;
    u.age+=dt;if(u.age>=u.life){u.on=false;p.visible=false;continue}
    var q=u.age/u.life;p.position.addScaledVector(u.v,dt);u.v.y+=0.02*dt;
    p.scale.setScalar(u.sc*(1+q*3.2));p.material.opacity=u.o*(1-q)*(q<0.1?q/0.1:1)}}
var SMK={black:["#161616",0.6,22],white:["#f4f4f4",0.55,16],blue:["#8ea3c9",0.38,12]};

(function loop(now){
  requestAnimationFrame(loop);
  var dt=Math.min((now-last)/1000,0.15);last=now;
  simStep(dt);helm.step(dt);
  // Keep the fastest five-hole pulley below half a hole pitch per frame,
  // even on slow displays. All rotating components share this teaching time scale.
  const phase=Math.min(dt*15/3000,.30/Math.max(1,sim.rpm))*(still ? .2 : 1);
  if(sim.on||sim.rpm>0||helm.state.power){
    if(sim.rpm>0){angle+=sim.rpm*phase;inside.turn(angle)}
    var a=(sim.state==="run"?0.0005+sim.vib*0.0035:(sim.state==="crank"&&sim.rpm>0?0.0006:0))*(still?0.3:1),t=now*0.001;
    rig.position.set(Math.sin(t*47)*a,Math.sin(t*61+1)*a,Math.sin(t*53+2)*a);
    rig.rotation.set(sim.fx.tilt+Math.sin(t*39)*a*2,0,Math.sin(t*43)*a*2);
    if(SMK[sim.smoke]&&sim.smokeI>0){var sm=SMK[sim.smoke];emitAcc+=sm[2]*sim.smokeI*dt;
      while(emitAcc>=1){emitAcc--;emit(0.54,0.10,0.37,sm[0],sm[1],0.03,0.05,0.14,2.2,0.7)}}
    if(sim.steam){steamAcc+=18*dt;while(steamAcc>=1){steamAcc--;emit(-0.15,0.65,0.19,"#f4f4f4",0.4,0.0,0.12,0.02,1.8,0.8)}}
    var bp=groups.belt;place(bp,explode);bp.position.y-=sim.fx.beltSag*0.012;
    tGauge+=dt;if(tGauge>0.12){tGauge=0;updateGauges()}
  }else{
    rig.position.set(0,0,0);rig.rotation.set(0,0,0);
  }
  stepParticles(dt);stepPose(dt);stepTear(dt);bench.step(dt);
  if(bench.turning)angle+=850*Math.min(dt*15/3000,.30/850);
  spinA+=helm.state.shaft*phase;
  PSPIN.rotation.x=spinA;
  detailMotion(angle,spinA,sim.throttle,helm.state.gear);
  const u=(angle*crankPitch/beltPath.getLength())%1;
  const mark=beltPath.getPoint(u), tangent=beltPath.getTangent(u);
  beltMark.position.set(PX,mark.y,mark.z);
  beltMark.rotation.x=Math.atan2(-tangent.y,tangent.z);
  beltMark.visible=!job.on;
  audioUpdate(sim,helm.state.gear,helm.sounding());
  if(camGoal){cam.position.lerp(camGoal,still?1:1-Math.exp(-dt*9));if(cam.position.distanceTo(camGoal)<0.003){cam.position.copy(camGoal);camGoal=null}}
  if(focus){ctl.target.lerp(focus,still?1:1-Math.exp(-dt*9));if(ctl.target.distanceTo(focus)<0.002){ctl.target.copy(focus);focus=null}}
  ctl.update();
  // Keep interaction smooth and avoid redrawing the entire static engine at 60 Hz.
  if(sim.rpm||sim.state!=="off"||job.on||ctl.autoRotate||focus||camGoal||foldV<.999||plist.some(p=>p.visible))idleFrames=0;
  if(++idleFrames<=5||now-idlePause>400){renderer.render(scene,cam);views.step();idlePause=now}

})(last);
applyHash();
terms.init();
welcome.init({go:path.go});
})();
