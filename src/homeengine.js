/* The engine on the home page: 21 pictures of the 3D model, from closed (open-00) to fully
   in pieces (open-20), drawn on a canvas and moved by a slider. Pictures keep the home page
   light on phones, where a live 3D view would not be. When the model's look changes, render
   them again, with labels off and a transparent background. */
var LAST=20,W=1200,H=900;
var CAPTIONS=[
  [0,"Closed up, as you see it in the boat."],
  [4,"First off: the belt, pumps and filters. Most of the jobs you can do yourself are here."],
  [42,"Next, the engine opens: the top cover, the cylinder head and the oil sump."],
  [78,"Deep inside: pistons, valves and crankshaft. A mechanic\u2019s job, but good to understand."]
];
var still=matchMedia("(prefers-reduced-motion: reduce)").matches;
var root=document.createElement("div");root.className="homeEng";
root.innerHTML='<canvas width="'+W+'" height="'+H+'" role="img" aria-label="The Volvo Penta D2 engine. It comes apart as you move the slider."></canvas>'+
  '<div class="openRow"><label for="openEngine">Slide to open</label><input type="range" id="openEngine" min="0" max="100" value="0" aria-describedby="openCap"><span aria-hidden="true">In pieces</span></div>'+
  '<p id="openCap"></p>';
var canvas=root.querySelector("canvas"),slider=root.querySelector("input"),cap=root.querySelector("#openCap"),g=canvas.getContext("2d");
var pics=[],pos=0,want=0,frame=0,drawn=-1,touched=false,loading=null;

function load(i){return new Promise(function(done){
  var m=new Image();pics[i]=m;
  m.onload=function(){m.ready=true;drawn=-1;draw();done()};m.onerror=done;
  m.src="assets/home/open-"+(i<10?"0":"")+i+".webp";
})}
function loadAll(){
  if(!loading){var all=[];for(var i=1;i<=LAST;i++)all.push(load(i));loading=Promise.all(all)}
  return loading;
}
/* Draw the nearest picture that has arrived. The closed engine is shown a little larger. */
function draw(){
  var k=Math.round(pos);while(k>0&&!(pics[k]&&pics[k].ready))k--;
  if(k===drawn||!pics[k]||!pics[k].ready)return;
  drawn=k;
  var u=Math.max(0,1-k/5),z=1+.2*u*u;
  g.clearRect(0,0,W,H);
  g.drawImage(pics[k],W/2*(1-z)+40+26*u,H/2*(1-z)+60*u,W*z,H*z);
}
function tick(){
  frame=0;var d=want-pos;
  pos=still||Math.abs(d)<.05?want:pos+Math.max(-.7,Math.min(.7,d*.3));
  draw();if(pos!==want)frame=requestAnimationFrame(tick);
}
function set(v){
  v=Math.max(0,Math.min(100,v));slider.value=v;slider.style.setProperty("--v",v+"%");want=v/100*LAST;
  var t="";CAPTIONS.forEach(function(c){if(v>=c[0])t=c[1]});if(cap.textContent!==t)cap.textContent=t;
  if(!frame)frame=requestAnimationFrame(tick);
}
function take(){touched=true;loadAll()}
slider.addEventListener("input",function(){take();set(+slider.value)});
/* Dragging the engine sideways moves the slider; a tap opens or closes it fully. */
var drag=null;
canvas.addEventListener("pointerdown",function(e){take();drag={x:e.clientX,v:+slider.value,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",function(e){
  if(!drag)return;var d=e.clientX-drag.x;if(Math.abs(d)>5)drag.moved=true;
  if(drag.moved)set(drag.v+d/canvas.clientWidth*130);
});
canvas.addEventListener("pointerup",function(){if(drag&&!drag.moved)set(+slider.value>50?0:100);drag=null});
canvas.addEventListener("pointercancel",function(){drag=null});

/* Once per visit the engine opens a little and closes, to show that it can. It waits for the
   welcome to close and is skipped for reduced motion or once the slider has been used. */
function hint(){
  if(still||touched||!document.body.classList.contains("at-home"))return;
  if(document.querySelector("dialog[open]")){document.addEventListener("close",function(){setTimeout(hint,400)},{capture:true,once:true});return}
  set(30);setTimeout(function(){if(!touched)set(0)},1300);
}
var started=false;
/* Put the engine into the home page. The page is redrawn when progress changes; the engine is kept. */
export function mount(slot){
  slot.appendChild(root);
  if(started)return;started=true;
  set(0);load(0).then(function(){
    var c=navigator.connection;if(c&&c.saveData)return;
    loadAll().then(hint);
  });
}
