/* Section 2: starting the engine correctly and running it within its limits.
   The start-up steps tick themselves off from the live helm, in order. Checks the helm
   cannot see (oil levels, sea cock, fuel tap) are ticked by hand.
   Procedure from Operator's Manual D2 47709770 (08/2022), pages 33 to 41. */
import {SYMBOLS,symSvg} from "./symbols.js";
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

var BEFORE=[
  ["Check the engine oil level","dipstick","Between MIN and MAX on the dipstick."],
  ["Check the saildrive oil level","sdip","Between the marks on the S-drive dipstick."],
  ["Check the coolant level","heatex","Check it cold, at the filler on the heat exchanger."],
  ["Open the sea cock","seacock","Raw water must reach the pump, or the impeller burns out within seconds."],
  ["Open the fuel tap",null,"And check there is enough fuel for the trip."],
  ["Switch the main switch on","battery","Never switch it off while the engine runs. The alternator and electronics can be damaged."],
  ["Run the engine bay fan, where fitted",null,"At least four minutes before starting."]
];
var AFTER=[
  ["Check the engine and engine bay for leaks",null],
  ["Close the fuel tap",null],
  ["Close the sea cock","seacock"],
  ["Main switch off before a long stop, not within 30 seconds of switching off","battery"]
];
/* Each live step: what to do, why, and a test that reads the helm and engine state. */
var STEPS=[
  {ph:"Start",t:"Neutral and idle",d:"Put the lever in neutral (N) with the throttle at idle. The engine will not start in gear.",
    ok:function(e){return e.gear===0&&e.thr===0&&e.state==="off"}},
  {ph:"Start",t:"Power on and wait for two beeps",d:"Press ON/OFF. The panel shows the Volvo Penta logo, then sounds two beeps when it is ready. If an alarm symbol flashes, go to Troubleshoot.",
    ok:function(e){return e.power&&!e.checking}},
  {ph:"Start",t:"Press START",d:"Release the button as soon as the engine fires. Below 50 °C it preheats for 20 seconds automatically. The starter cuts out after 30 seconds: let it cool for 5 minutes before you try again. Never use start spray.",
    ok:function(e){return e.state==="run"}},
  {ph:"Start",t:"Idle for 10 seconds and read the instruments",d:"Leave it at idle. Check the readings below are normal and no warning is flashing.",
    ok:function(e,m){return e.state==="run"&&m.idle>=10&&!e.alarms}},
  {ph:"Run",t:"Warm up at low speed and low load",d:"Run gently until the coolant reaches working temperature (75 °C) before you use full power.",
    ok:function(e){return e.state==="run"&&e.temp>=75}},
  {ph:"Run",t:"Engage gear at idle",d:"At idle, move the lever to F (ahead) with a quick, firm movement. Check nobody is in the water near the propeller.",
    ok:function(e){return e.state==="run"&&e.gear!==0}},
  {ph:"Run",t:"Cruise at 2,000 to 2,500 rpm",d:"Cruise 500 to 1,000 rpm below full throttle. Hold it in that band for 5 seconds. Full throttle only for short spells.",
    ok:function(e,m){return m.cruise>=5}},
  {ph:"Run",t:"Change direction the right way",d:"Throttle back to idle and let the boat lose speed. Shift to N, pause a moment, then shift to R. Never shift at high revs.",
    ok:function(e){return e.state==="run"&&e.gear===-1}},
  {ph:"Run",t:"Respond to an alarm",d:"Press Test alarm on the helm. Then do what you would for a real one: throttle to idle and press ALARM/DIM to silence it. The symbol stays until the fault is fixed.",
    ok:function(e){return e.test&&e.acked&&e.thr===0}},
  {ph:"Stop",t:"Idle in neutral to cool down",d:"Back to idle in neutral and let it run for a few minutes (20 seconds here). This stops after-boiling, especially after hard running.",
    ok:function(e,m){return e.state==="run"&&m.cool>=20}},
  {ph:"Stop",t:"Press STOP",d:"Hold STOP until the engine stops. If it will not stop, use the auxiliary stop on the side of the engine.",
    ok:function(e){return e.state==="off"&&e.rpm<30}},
  {ph:"Stop",t:"Press ON/OFF to cut the power",d:"With the engine stopped and the panel on, an alarm sounds after 10 seconds to stop you flattening the battery.",
    ok:function(e){return !e.power}}
];
var LIMITS=[
  ["Idle speed","850 ± 25 rpm"],["Maximum speed","3,000 rpm"],["Best cruising speed","2,000 to 2,500 rpm"],
  ["Coolant temperature, running","75 to 95 °C"],["Oil pressure at idle","0.5 to 1.5 bar"],["Oil pressure, hot, at speed","1.5 to 5.0 bar"],
  ["Charging voltage, running","about 14 V (12 V with the engine off)"],["Preheat, below 50 °C","20 seconds, automatic"],
  ["Longest starter run","30 seconds, then cool for 5 minutes"],["Gear changes","At idle only, through neutral"]
];
var TIPS=[
  "Sailing with a folding propeller: put the lever in astern so the blades stay folded.",
  "Sailing with a fixed propeller: lever in neutral or astern. Every 4 hours of sailing, run the engine for 5 minutes in neutral.",
  "Left in the water and not used: run it up to working temperature at least once a fortnight. Laid up for two months or more: inhibit it for storage.",
  "Below +5 °C an engine or engine bay heater cuts cold-start smoke. If the bay can freeze, drain the raw water system."
];

var ctx,cur=0,timers={idle:0,cruise:0,cool:0},ticks={},last=0,shown=false,marked=false;
function engine(){
  var s=ctx.sim,h=ctx.helm().state,al=s.alarms.length||h.test;
  return {state:s.state,rpm:s.rpm,thr:s.throttle,temp:s.temp,oil:s.oilP,volts:s.volts,gear:h.gear,power:h.power,checking:h.checking>0,
    alarms:!!al,test:h.test,acked:!!h.ack&&h.ack.indexOf("Test alarm")>=0};
}
/* Readings: value, normal band for the moment, and a plain verdict. */
function readings(e){
  var run=e.state==="run",idle=run&&e.thr===0,r=[];
  r.push(["Engine speed",run||e.state==="crank"?Math.round(e.rpm/10)*10+" rpm":"0 rpm",
    !run?["—",""]:idle&&e.rpm>700?(Math.abs(e.rpm-850)<=25?["Idle, normal","ok"]:["Settling",""]):e.rpm>2950?["Full throttle: keep it short","warn"]:e.rpm>=2000&&e.rpm<=2500?["Cruising band","ok"]:["Normal","ok"]]);
  r.push(["Coolant temp",Math.round(e.temp)+" °C",!run?["—",""]:e.temp>95?["Too hot","bad"]:e.temp<75?["Warming up","warn"]:["Normal, 75 to 95 °C","ok"]]);
  var lo=e.rpm>1200?1.5:0.5,hi=e.rpm>1200?5:1.5;
  r.push(["Oil pressure",e.oil.toFixed(1)+" bar",!run||e.rpm<500?["—",""]:e.oil<1.0?["Too low: stop the engine","bad"]:e.oil<lo?["Low","warn"]:e.oil>hi+0.3?["High","warn"]:["Normal, "+lo+" to "+hi+" bar","ok"]]);
  r.push(["Charging",e.volts.toFixed(1)+" V",!e.power?["—",""]:run?(e.volts>=13.5?["Charging, about 14 V","ok"]:["Not charging","bad"]):e.state==="crank"?["Under starter load","warn"]:e.volts>=12.2?["Battery, about 12 V","ok"]:["Battery low","bad"]]);
  return r;
}
function tick(){
  var n=performance.now(),dt=last?Math.min((n-last)/1000,.5):0;last=n;
  var e=engine(),run=e.state==="run";
  timers.idle=run&&e.thr===0?timers.idle+dt:0;
  timers.cruise=run&&e.gear!==0&&e.rpm>=2000&&e.rpm<=2500?timers.cruise+dt:0;
  timers.cool=run&&e.gear===0&&e.thr===0&&cur>=9?timers.cool+dt:0;
  if(e.state==="off"&&!e.power&&cur>0&&cur<10){cur=0}            /* switched off part way: start again */
  if(cur<STEPS.length&&STEPS[cur].ok(e,timers)){cur++;timers.cool=0;if(shown)paintSteps()}
  if(cur>=STEPS.length&&!marked){marked=true;ctx.mark("operate");if(shown)paintSteps()}
  if(shown)paintLive(e);
}
function paintLive(e){
  var el=$("opLive");if(!el)return;
  var h='';
  readings(e).forEach(function(r){h+='<div class="rd '+r[2][1]+'"><span class="gl">'+r[0]+'</span><b>'+esc(r[1])+'</b><small>'+esc(r[2][0])+'</small></div>'});
  if(el.innerHTML!==h)el.innerHTML=h;
  var w=$("opWarn"),msg=ctx.blocked();
  if(w&&w.textContent!==msg){w.textContent=msg;w.hidden=!msg}
}
function paintSteps(){
  var el=$("opSteps");if(!el)return;
  var h='',ph="";
  STEPS.forEach(function(s,i){
    if(s.ph!==ph){if(ph)h+='</ol>';ph=s.ph;h+='<h4 class="oph">'+{Start:"Start the engine",Run:"Warm up and run",Stop:"Shut down"}[ph]+'</h4><ol class="osteps">'}
    var st=i<cur?"done":i===cur?"next":"";
    h+='<li class="'+st+'"><span class="num" aria-hidden="true">'+(i<cur?"✓":i+1)+'</span><div><b>'+esc(s.t)+'</b>'+(i===cur?'<p>'+esc(s.d)+'</p>':'')+'</div></li>';
  });
  h+='</ol>';
  if(cur>=STEPS.length)h+='<p class="res"><b>Run complete.</b> You started, ran and shut down the engine the right way.</p>';
  el.innerHTML=h;
  var m=$("opMeter");if(m)m.style.width=Math.round(cur/STEPS.length*100)+"%";
  var t=$("opCount");if(t)t.textContent=cur+" of "+STEPS.length;
}
function checks(list,key){
  return '<ul class="ticks">'+list.map(function(c,i){var id=key+i;
    return '<li><label><input type="checkbox" data-tick="'+id+'"'+(ticks[id]?' checked':'')+'><span><b>'+esc(c[0])+'</b>'+(c[2]?'<small>'+esc(c[2])+'</small>':'')+'</span></label>'+
      (c[1]?'<button class="linkbtn" data-part="'+c[1]+'">Show</button>':'')+'</li>'}).join("")+'</ul>';
}
export function render(){
  var el=$("pOp");if(!el)return;
  el.innerHTML='<div class="secHead"><span class="secNum">2</span><div><h2>Start and operate</h2><p class="muted">Start the engine correctly, then keep it within its limits. Use the helm above. Each step ticks itself off when you do it.</p></div></div>'+
    '<p class="callout" id="opWarn" hidden></p>'+
    '<section class="card"><h3>Live readings</h3><div class="rds" id="opLive"></div><p class="muted small">The real D2 panel shows only revs and alarm symbols. Temperature, oil and voltage gauges are optional extras, shown here so you can learn the normal ranges.</p></section>'+
    '<details class="fcard" open><summary>Before you start</summary>'+checks(BEFORE,"b")+'<p class="callout">Never start the engine with the air filter or valve cover off, or if you suspect a fuel leak.</p></details>'+
    '<section class="card"><div class="opTop"><h3>Start, run and shut down</h3><span class="tag" id="opCount"></span></div><div class="prog"><i id="opMeter"></i></div><div id="opSteps"></div>'+
    '<div class="row2"><button data-op="restart">Start the run again</button></div></section>'+
    '<details class="fcard"><summary>After shutdown</summary>'+checks(AFTER,"a")+'</details>'+
    '<details class="fcard"><summary>Tachometer window symbols</summary><p class="muted small">These appear in the small window on the tachometer. Alarm symbols flash with a tone until you press ALARM/DIM, then stay lit until the fault is fixed.</p><ul class="symlist">'+Object.keys(SYMBOLS).map(function(k){return '<li>'+symSvg(k)+'<span><b>'+esc(SYMBOLS[k].n)+'</b><small>'+esc(SYMBOLS[k].d)+'</small></span></li>'}).join("")+'</ul></details>'+
    '<details class="fcard"><summary>Operating limits</summary><ul class="list">'+LIMITS.map(function(r){return '<li><button disabled><span>'+esc(r[0])+'</span><small>'+esc(r[1])+'</small></button></li>'}).join("")+'</ul></details>'+
    '<details class="fcard"><summary>Sailing, lay-up and cold weather</summary><ul class="bul">'+TIPS.map(function(t){return '<li>'+esc(t)+'</li>'}).join("")+'</ul></details>'+
    '<p class="note">From the D2 Operator\'s Manual (47709770, 08/2022). Training simulation: timings are shortened. Follow the manual for your engine.</p>';
  paintSteps();paintLive(engine());
}
export function init(o){
  ctx=o;render();setInterval(tick,250);
  $("pOp").addEventListener("change",function(e){var t=e.target;if(t.dataset&&t.dataset.tick){ticks[t.dataset.tick]=t.checked}});
  $("pOp").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;
    if(b.dataset.op==="restart"){cur=0;timers={idle:0,cruise:0,cool:0};marked=false;paintSteps()}});
}
export function visible(on){shown=on;if(on){paintSteps();paintLive(engine())}}
