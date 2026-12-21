/* Tap-to-explain: the first time a glossary word appears in a panel it becomes a dotted-underline
   button. Tapping it shows the plain meaning in a small card, with a link to the full glossary.
   Words already opened are remembered on this device (store key "terms") and counted as progress. */
import * as store from "./store.js";
import {GLOSSARY} from "./data/glossary.js";
var $=function(id){return document.getElementById(id)};
var PANES=["pPart","pOp","pSvc","pJob","pFault","pPrac"];
/* Never inside controls, headings or tags: a button cannot sit inside another button,
   and headings read better plain. Labels are fine (a button inside a label does not tick it). */
var SKIP="button,a,input,textarea,select,option,summary,svg,h1,h2,h3,.tag,.term,.eyebrow,.jnum,.rds,.tip,code";

var lookup={},words=[];
GLOSSARY.forEach(function(g,i){
  var base=g[0].replace(/\s*\(.*\)$/,"");
  [base].concat(g[2]||[]).forEach(function(w){var k=w.toLowerCase();if(!lookup[k]){lookup[k]=i;words.push(w)}});
  /* "Raw water (seawater)" also answers to the word in brackets. */
  var br=/\(([^)]+)\)/.exec(g[0]);if(br&&!lookup[br[1].toLowerCase()]&&!/^the /.test(br[1])){lookup[br[1].toLowerCase()]=i;words.push(br[1])}
});
words.sort(function(a,b){return b.length-a.length});
var RX=new RegExp("\\b("+words.map(function(w){return w.replace(/[.*+?^${}()|[\]\\-]/g,"\\$&")}).join("|")+")\\b","gi");

export function seen(){return store.get("terms",[])}
function markSeen(i){var s=seen(),n=GLOSSARY[i][0];if(s.indexOf(n)<0){s.push(n);store.set("terms",s);window.dispatchEvent(new Event("vdt:progress"))}}

/* Link the first mention of each word inside root, skipping words the pane already links. */
function link(root,pane){
  var have={};[].forEach.call(pane.querySelectorAll(".term"),function(t){have[t.dataset.t]=1});
  var walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
    if(!n.nodeValue||n.nodeValue.length<3)return NodeFilter.FILTER_REJECT;
    var p=n.parentElement;if(!p||p.closest(SKIP))return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT}});
  var list=[],n;while((n=walk.nextNode()))list.push(n);
  list.forEach(function(node){
    var txt=node.nodeValue,m,last=0,frag=null;RX.lastIndex=0;
    while((m=RX.exec(txt))){
      var i=lookup[m[1].toLowerCase()];if(i===undefined||have[i])continue;
      have[i]=1;frag=frag||document.createDocumentFragment();
      if(m.index>last)frag.appendChild(document.createTextNode(txt.slice(last,m.index)));
      var b=document.createElement("button");b.type="button";b.className="term";b.dataset.t=i;b.textContent=m[1];
      b.setAttribute("aria-haspopup","dialog");b.title="What does this mean?";
      frag.appendChild(b);last=m.index+m[1].length;
    }
    if(frag){if(last<txt.length)frag.appendChild(document.createTextNode(txt.slice(last)));node.parentNode.replaceChild(frag,node)}
  });
}

/* The meaning card. On a phone it docks above the tab bar; elsewhere it sits under the word. */
var pop=document.createElement("div");pop.id="termPop";pop.setAttribute("role","dialog");pop.setAttribute("aria-labelledby","termPopT");pop.hidden=true;
pop.innerHTML='<div class="tpHead"><b id="termPopT"></b><button type="button" class="tpX" aria-label="Close">\u00d7</button></div><p id="termPopD"></p>'+
  '<button type="button" class="linkbtn" id="termPopAll">See all words</button>';
document.body.appendChild(pop);
var opener=null;
function show(btn){
  var i=+btn.dataset.t,g=GLOSSARY[i];opener=btn;
  $("termPopT").textContent=g[0];$("termPopD").textContent=g[1];pop.hidden=false;
  if(matchMedia("(max-width:599px)").matches){pop.classList.add("dock");pop.style.left=pop.style.top=""}
  else{
    pop.classList.remove("dock");
    var r=btn.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
    var x=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2)),y=r.bottom+8;
    if(y+h>innerHeight-8)y=Math.max(8,r.top-h-8);
    pop.style.left=x+"px";pop.style.top=y+"px";
  }
  pop.querySelector(".tpX").focus({preventScroll:true});
  markSeen(i);
}
export function hide(back){if(pop.hidden)return;pop.hidden=true;if(back&&opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null}
document.addEventListener("click",function(e){
  var t=e.target.closest&&e.target.closest(".term");
  if(t){e.preventDefault();e.stopPropagation();if(opener===t&&!pop.hidden)hide(true);else show(t);return}
  if(!pop.contains(e.target))hide(false);
},true);
pop.querySelector(".tpX").onclick=function(){hide(true)};
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!pop.hidden){hide(true);e.preventDefault()}});
window.addEventListener("resize",function(){hide(false)});
document.addEventListener("scroll",function(e){if(!pop.hidden&&!pop.classList.contains("dock")&&!pop.contains(e.target))hide(false)},true);

/* The full glossary, with a search box and a tick beside words already opened. */
var openAt=null;
$("termPopAll").onclick=function(){var t=opener?GLOSSARY[+opener.dataset.t][0]:null;hide(false);openGlossary(t)};
export function openGlossary(focusTerm){
  var d=$("gloss");
  if(!$("glossQ")){
    var q=document.createElement("input");q.type="search";q.id="glossQ";q.placeholder="Find a word\u2026";q.setAttribute("aria-label","Find a word");
    d.insertBefore(q,$("glossList"));
    var p=document.createElement("p");p.className="muted small";p.id="glossNote";d.insertBefore(p,q);
    q.oninput=fill;
  }
  $("glossQ").value="";fill();
  d.showModal();
  if(focusTerm){var dt=d.querySelector('dt[data-n="'+CSS.escape(focusTerm)+'"]');if(dt){dt.classList.add("hit");dt.scrollIntoView({block:"center"})}}
  else $("glossQ").focus();
}
function fill(){
  var q=($("glossQ").value||"").trim().toLowerCase(),s=seen();
  var rows=GLOSSARY.slice().sort(function(a,b){return a[0].localeCompare(b[0],"en",{sensitivity:"base"})})
    .filter(function(g){return !q||(g[0]+" "+g[1]+" "+(g[2]||[]).join(" ")).toLowerCase().indexOf(q)>=0});
  $("glossList").innerHTML=rows.length?rows.map(function(g){var k=s.indexOf(g[0])>=0;
    return '<dt data-n="'+esc(g[0])+'">'+esc(g[0])+(k?' <span class="gk" title="You have looked this up">\u2713</span>':'')+'</dt><dd>'+esc(g[1])+'</dd>'}).join(""):'<dd>No match. Try a shorter word.</dd>';
  $("glossNote").textContent='Tap a dotted word anywhere in the trainer to see its meaning. '+s.length+' of '+GLOSSARY.length+' words looked up so far.';
}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

/* Watch the panels and link new text as it is drawn. */
export function init(){
  var pend=new Set(),raf=0;
  function flush(){raf=0;obs.disconnect();pend.forEach(function(x){if(x[0].isConnected)link(x[0],x[1])});pend.clear();observe()}
  var obs=new MutationObserver(function(muts){
    muts.forEach(function(m){var pane=m.target.closest?m.target.closest(".pane"):null;if(!pane)return;
      m.addedNodes.forEach(function(a){if(a.nodeType===1)pend.add([a,pane]);else if(a.nodeType===3&&a.parentElement)pend.add([a.parentElement,pane])})});
    if(pend.size&&!raf)raf=requestAnimationFrame(flush);
  });
  function observe(){PANES.forEach(function(id){var el=$(id);if(el)obs.observe(el,{childList:true,subtree:true})})}
  PANES.forEach(function(id){var el=$(id);if(el)link(el,el)});
  observe();
}
