/* Phone layout (under 600 px wide). The 3D engine fills the top of the screen, the sections
   sit in a bottom sheet that slides between three heights, and the five tabs become a bottom
   tab bar. Tablet and desktop keep their side panel: nothing here runs above 600 px. */
var mq=matchMedia("(max-width:599px)");
var $=function(id){return document.getElementById(id)};
var root=document.documentElement,aside=document.querySelector("aside"),tabs=aside.querySelector(".tabs"),
    header=document.querySelector(".app>header"),stagewrap=document.querySelector(".stagewrap");
var SNAPS=["peek","half","full"],LABEL={peek:"Show more of the panel",half:"Show the whole panel",full:"Show more of the engine"};
var snap="peek",on=false,drag=null,dragged=false;

var grip=document.createElement("button");
grip.type="button";grip.className="sheetGrip";grip.innerHTML='<span aria-hidden="true"></span>';

/* Sheet heights, measured from the space between the header and the tab bar. */
function sizes(){
  var top=header.getBoundingClientRect().bottom,bar=tabs.offsetHeight,avail=Math.max(240,innerHeight-top-bar);
  return {top:top,bar:bar,avail:avail,peek:Math.round(avail*0.4),half:Math.round(avail*0.6),full:avail-6};
}
function apply(px){
  var s=sizes(),h=px==null?s[snap]:px;
  root.style.setProperty("--hdr",s.top+"px");
  root.style.setProperty("--bar",s.bar+"px");
  root.style.setProperty("--sheet",h+"px");
  /* The engine view shrinks with the sheet up to half height; past that the sheet covers it. */
  if(px==null)root.style.setProperty("--stageB",Math.min(h,s.half)+"px");
  aside.dataset.snap=snap;
  grip.setAttribute("aria-label",LABEL[snap]);
  grip.setAttribute("aria-expanded",String(snap!=="peek"));
}
export function setSnap(s){if(SNAPS.indexOf(s)<0)return;snap=s;if(on)apply()}
function atLeast(s){if(SNAPS.indexOf(snap)<SNAPS.indexOf(s))setSnap(s)}

function enter(){
  on=true;document.body.classList.add("phone");
  document.body.appendChild(tabs);tabs.classList.add("bottomBar");tabs.setAttribute("aria-label","Sections");
  aside.insertBefore(grip,aside.firstChild);
  apply();
}
function leave(){
  on=false;document.body.classList.remove("phone","view-more");
  tabs.classList.remove("bottomBar");tabs.removeAttribute("aria-label");
  aside.insertBefore(tabs,$("pPart"));
  if(grip.parentNode)grip.remove();
  ["--hdr","--bar","--sheet","--stageB"].forEach(function(k){root.style.removeProperty(k)});
  delete aside.dataset.snap;
}
function check(){if(mq.matches&&!on)enter();else if(!mq.matches&&on)leave();else if(on)apply()}

/* Drag the grip to resize the sheet; a tap steps it up, and from full back down to peek. */
grip.addEventListener("pointerdown",function(e){
  drag={y:e.clientY,h:aside.getBoundingClientRect().height,moved:false,t:performance.now()};
  grip.setPointerCapture(e.pointerId);aside.classList.add("dragging");
});
grip.addEventListener("pointermove",function(e){
  if(!drag)return;var dy=drag.y-e.clientY;if(Math.abs(dy)>5)drag.moved=true;
  if(drag.moved){var s=sizes();apply(Math.max(s.peek*0.6,Math.min(s.full,drag.h+dy)))}
});
function release(e){
  if(!drag)return;var d=drag;drag=null;aside.classList.remove("dragging");
  if(!d.moved)return;
  dragged=true;
  var s=sizes(),h=aside.getBoundingClientRect().height,v=(d.y-e.clientY)/Math.max(1,performance.now()-d.t);
  var best=SNAPS.reduce(function(a,k){return Math.abs(s[k]-h)<Math.abs(s[a]-h)?k:a},"peek");
  /* A quick flick moves one step in its direction. */
  if(Math.abs(v)>0.5){var i=SNAPS.indexOf(snap)+(v>0?1:-1);best=SNAPS[Math.max(0,Math.min(2,i))]}
  setSnap(best);
}
grip.addEventListener("pointerup",release);
grip.addEventListener("click",function(){if(dragged){dragged=false;return}setSnap(SNAPS[(SNAPS.indexOf(snap)+1)%SNAPS.length])});
grip.addEventListener("pointercancel",release);
grip.addEventListener("keydown",function(e){
  if(e.key==="ArrowUp"){e.preventDefault();atLeast(SNAPS[Math.min(2,SNAPS.indexOf(snap)+1)])}
  else if(e.key==="ArrowDown"){e.preventDefault();setSnap(SNAPS[Math.max(0,SNAPS.indexOf(snap)-1)])}
});

/* Bring the sheet up when there is something new to read in it. */
window.addEventListener("vdt:tab",function(e){if(on&&e.detail!=="tStart"){atLeast("half");apply()}});
window.addEventListener("vdt:select",function(e){if(on&&e.detail.id&&!e.detail.fromPanel)atLeast("half")});
window.addEventListener("vdt:job",function(){if(on)atLeast("half")});

/* Views: on a phone the camera angles and explode slider fold away behind one button. */
$("bMore").addEventListener("click",function(){
  var v=!document.body.classList.contains("view-more");
  document.body.classList.toggle("view-more",v);this.setAttribute("aria-pressed",String(v));
});

mq.addEventListener?mq.addEventListener("change",check):mq.addListener(check);
window.addEventListener("resize",function(){if(on)apply()});
check();
