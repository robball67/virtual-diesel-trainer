/* The simulation, fault exercises and panel all use the same engine state. */
import {READY_SECONDS,soundReady,cancelReady} from "./audio.js";
import {SYMBOLS,symFor} from "./symbols.js";
// The manual describes the logo and two signals. The interval is illustrative.
const CHECK_SECONDS=1.55;
const $=id=>document.getElementById(id);
export const REDUCTION=2.19;
function dial(){
  const polar=(a,r)=>[120+Math.sin(a*Math.PI/180)*r,120-Math.cos(a*Math.PI/180)*r];
  let marks='';
  for(let i=0;i<=40;i++){
    const a=i*6-120, major=i%5===0;
    const [x,y]=polar(a,67);
    marks+='<path d="M120 25v'+(major?17:10)+'" stroke-width="'+(major?3.4:1.8)+'" stroke="currentColor" transform="rotate('+a+' 120 120)"/>';
    if(i%10===0)marks+='<text x="'+x+'" y="'+(y+7)+'" font-size="21" font-weight="700">'+(i/10)+'</text>';
  }
  $('tach').innerHTML=`<svg viewBox="0 0 240 240" role="img" aria-label="Engine tachometer, 0 to 4000 rpm" text-anchor="middle" font-family="Arial, sans-serif">
  <defs>
    <linearGradient id="rim" x2=".24" y2="1"><stop stop-color="#686969"/><stop offset=".15" stop-color="#343538"/><stop offset=".62" stop-color="#1b1d1f"/><stop offset="1" stop-color="#08090b"/></linearGradient>
    <radialGradient id="face" cx=".47" cy=".22" r=".79"><stop stop-color="#414244"/><stop offset=".8" stop-color="#191a1c"/><stop offset="1" stop-color="#090a0a"/></radialGradient>
    <linearGradient id="glass" x2=".15" y2="1"><stop stop-color="#f7f9ff" stop-opacity=".23"/><stop offset=".5" stop-color="white" stop-opacity="0"/></linearGradient>
  </defs>
  <circle cx="120" cy="120" r="118" fill="url(#rim)" stroke="#0b0c0e" stroke-width="2"/>
  <circle cx="120" cy="120" r="106" stroke="#666568" stroke-width="1.4" fill="#08090a"/>
  <circle cx="120" cy="120" r="103" fill="url(#face)" stroke="#aaa9a4" stroke-width=".6"/>
  <g fill="currentColor">${marks}
    <text x="120" y="83" font-size="10" font-weight="700" letter-spacing=".5">RPM X 1000</text>
    <text x="120" y="206" font-family="Georgia,serif" font-size="10" font-weight="bold" textLength="78" lengthAdjust="spacingAndGlyphs">VOLVO PENTA</text>
  </g>
  <rect x="71" y="152" width="98" height="42" rx="3" stroke="#484745" fill="#080906"/>
  <rect id="lcd" x="73" y="154" width="94" height="38" rx="2" fill="#515640"/>
  <g id="display" fill="#15241d" style="display:none"><text id="digits" x="123" y="178" font-family="Menlo,monospace" font-size="25" font-weight="bold" letter-spacing="2">0</text>
    <text id="indicator" x="120" y="189" font-size="8.3" font-weight="bold" letter-spacing="1">RPM</text>
    <g id="lcdSym" transform="translate(75 155.5) scale(1.3)" fill="none" stroke="#15241d" stroke-width="1.7" stroke-linecap="round" style="color:#15241d"></g></g>
  <g id="logo" fill="#15241d" style="display:none" font-family="Georgia,serif" font-size="15" font-weight="bold">
    <text x="120" y="171">VOLVO</text><text x="120" y="187">PENTA</text>
  </g>
  <g id="needle" transform="rotate(-120 120 120)">
    <path d="M121 32l4 99h-7z" fill="#000" opacity=".65"/>
    <path d="M119 30h2l3 102h-8z" fill="#e94424"/><path d="M119 30h1v101h-4z" fill="#ff7343"/>
  </g>
  <circle cx="120" cy="122" r="17" opacity=".55"/><circle cx="120" cy="120" r="16" fill="url(#rim)" stroke="#464645"/>
  <circle cx="120" cy="120" r="102" fill="url(#glass)"/>
  </svg>`;
}
export function createHelm(s,action,blocked){
  dial();
  const h={power:false,checking:0,gear:0,brightness:5,lit:true,contrast:2,ack:'',test:false,shaft:0,preheat:0,notify:'',until:0,ran:false,offSince:0,offFor:0,leftOn:false,leftAck:false};
  // Operator's Manual p. 39: engine stopped with the panel still on, an alarm sounds after 10 s.
  const LEFT_ON_SECONDS=10;
  const alarms=()=>h.power?[...s.alarms.map(a=>a[0]),...(h.test?['Test alarm']:[])].join(' · '):'';
  const say=(a)=>{h.notify=a;h.until=performance.now()+2600;paint()};
  const speed=()=>Math.max(0,Math.round(s.rpmShown/10)*10);
  const rpm=()=>h.gear&&s.state==='run'?h.gear*s.rpm/REDUCTION:0;
  const text=(k,v)=>{if($(k).textContent!==v)$(k).textContent=v};
  function paint(){
    const warn=alarms(),run=s.state==='run',turn=s.state==='crank',v=speed(),job=blocked();
    if(warn!==h.ack)h.ack='';
    const alert=warn&&!h.ack;
    const status=!h.power?'Off':h.checking?'Checking':turn?'Cranking':run?(s.throttle===0?'Idle':'Running'):'Ready';
    text('state',status);$('state').dataset.mode=run?'run':h.power?'ready':'off';
    text('shaft',['Astern','Shaft','Ahead'][h.gear+1]+' '+Math.round(Math.abs(h.shaft))+' rpm');
    $('needle').setAttribute('transform','rotate('+(-120+Math.min(v,4000)*.06)+' 120 120)');
    $('display').style.display=h.power&&!h.checking?'':'none';
    $('logo').style.display=h.checking?'':'none';
    $('start').disabled=!!h.checking;
    $('start').title=h.checking?'Wait for the two ready beeps':'';
    $('lcd').setAttribute('fill',!h.power?'#525643':!h.lit?'#889078':['#8a967a','#a4b88c','#b6cf99','#c7e4ac','#d6f1b7'][h.brightness-1]);
    $('display').style.opacity=.65+h.contrast*.17;
    $('tach').style.color=h.power&&h.lit?'hsl(45 56% '+(58+h.brightness*7)+'%)':'#c5c5bd';
    text('digits',String(v));if($('rpmMini'))text('rpmMini',(h.power&&!h.checking?v:0)+' rpm');text('indicator',warn?'! ALARM':turn?'CRANK':h.preheat>0?'PREHEAT · RPM':'RPM');
    $('indicator').classList.toggle('blink',!!alert);
    $('indicator').setAttribute('fill',warn?'#8c210d':'#192413');
    /* Operating information symbol in the window. Alarms come first, and several take turns. */
    const syms=h.power?[...new Set([...s.alarms.map(a=>symFor(a[0])),...(h.test?['fault']:[])].filter(Boolean))]:[];
    if(!syms.length&&h.power){if(turn)syms.push('start');else if(h.preheat>0)syms.push('preheat');else if(s.state==='off'&&s.rpm>30)syms.push('stop')}
    const now=performance.now(),sym=syms.length?syms[Math.floor(now/1400)%syms.length]:'',show=sym&&!(alert&&now%800>520);
    const key=show?sym:'';
    if($('lcdSym').dataset.k!==key){$('lcdSym').dataset.k=key;$('lcdSym').innerHTML=key?SYMBOLS[key].g:''}
    $('digits').setAttribute('x',sym?'138':'123');$('digits').setAttribute('font-size',sym?'20':'25');$('indicator').setAttribute('x',sym?'138':'120');$('indicator').setAttribute('font-size',sym?'7':'8.3');
    $('tach').firstElementChild.setAttribute('aria-label','Engine tachometer, 0 to 4000 rpm'+(sym?'. Symbol: '+SYMBOLS[sym].n:''));
    $('power').setAttribute('aria-pressed',String(h.power));
    $('start').classList.toggle('lit',turn);
    const nag=h.leftOn&&!h.leftAck;
    $('dim').classList.toggle('lit',!!warn||nag);
    $('power').classList.toggle('callout-btn',h.ran&&h.power&&s.state==='off'&&s.rpm<30&&!h.checking);
    $('testAlarm').disabled=!h.power||!!h.checking; text('testAlarm',h.test?'Clear test':'Test alarm');
    $('throttle').disabled=!run;
    text('demand',s.throttle?Math.round(s.throttle*100)+'%':'Idle');
    $('throttle').value=Math.round(s.throttle*100);
    if($('thr'))$('thr').value=$('throttle').value;
    document.querySelectorAll('[data-gear]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.gear===h.gear)));
    let hint=job?'Guided job active. End the job to use the helm.':
      !h.power?'Press ON/OFF to power the panel.':
      h.checking?'Panel check · Wait for two beeps or the Ready light.':
      turn?(s.fx.clickOnly||s.fx.noCrank||s.tc>3?s.msg:'Starter engaged. Watch the needle rise.'):
      !run?(s.rpm>30?'Engine slowing down.':h.gear?'Select neutral (N) before starting.':'In neutral. Press START to crank the engine.'):
      !h.gear?(s.throttle?'Return to idle to select a gear.':'Neutral · Select F or R to engage the propeller.'):
      'Drive engaged · Select Prop to watch the blades.';
    if(h.until>performance.now())hint=h.notify;
    // In a scenario the symbol is the clue: name the alarm only once it is acknowledged.
    if(warn)hint=alert&&s.on?'Alarm · Read the symbol in the tachometer window · Press ALARM/DIM to silence.':warn+(alert?' · Press ALARM/DIM to silence.':' · Acknowledged');
    else if(h.ran&&h.power&&s.state==='off'&&s.rpm<30&&!job){
      if(nag)hint='Panel left on · Press ON/OFF to switch off, or ALARM/DIM to keep it on.';
      else if(!h.leftAck)hint='Engine stopped · Press ON/OFF to switch off the panel. Alarm in '+Math.max(1,Math.ceil(LEFT_ON_SECONDS-h.offFor))+' s.';
    }
    if(nag)text('indicator','! PANEL ON');
    $('indicator').classList.toggle('blink',!!alert||nag);
    $('advice').classList.toggle('warning',!!warn||nag);text('advice',hint);
  }
  function reset(power=false){
    cancelReady();
    Object.assign(h,{power,checking:0,gear:0,ack:'',test:false,shaft:0,preheat:0,until:0,ran:false,offSince:0,offFor:0,leftOn:false,leftAck:false});
    Object.assign(s,{state:'off',rpm:0,rpmShown:0,tc:0,tr:0,throttle:0,alarms:[],temp:25,oilP:0,volts:s.fx.volts0,smoke:'none',steam:false,vib:0});
    paint();
  }
  $('power').onclick=()=>{
    if(blocked())return say('End the guided job first.');
    if(s.state!=='off'||s.rpm>30)return say('Stop the engine before switching off.');
    cancelReady();
    h.power=!h.power;
    h.checking=h.power?CHECK_SECONDS+READY_SECONDS:0;
    h.preheat=0;h.ack='';h.test=false;h.until=0;h.ran=false;h.offSince=0;h.offFor=0;h.leftOn=false;h.leftAck=false;paint();
  };
  $('start').onclick=()=>{
    if(blocked())return say('End the guided job first.');
    if(!h.power)return say('Switch ON/OFF on first.');
    if(h.checking)return;
    if(s.state!=='off'||s.rpm>30)return say('The engine is already turning.');
    if(h.gear||s.throttle)return say('Select neutral and idle to start.');
    h.preheat=s.temp<50?20:0;h.until=0;action('start');paint();
  };
  $('stop').onclick=()=>{
    if(!h.power)return;
    action('stop');h.preheat=0;s.throttle=0;h.until=0;paint();
  };
  $('testAlarm').onclick=()=>{h.test=!h.test;h.ack='';h.until=0;paint()};
  let pressed=0;
  $('dim').onpointerdown=()=>{pressed=performance.now()};
  $('dim').onpointercancel=()=>{pressed=0};
  $('dim').onclick=e=>{
    const held=pressed&&e.detail?performance.now()-pressed:0;pressed=0;
    if(!h.power)return say('Power the panel first.');
    if(h.leftOn&&!h.leftAck){h.leftAck=true;paint();return}
    if(alarms()!==h.ack){h.ack=alarms();paint();return}
    if(held>5000){h.contrast=(h.contrast+1)%3;say('LCD contrast '+(h.contrast+1)+' / 3')}
    else if(held>=1000){h.lit=!h.lit;say('Backlight '+(h.lit?'on':'off'))}
    else {h.lit=true;h.brightness=h.brightness===1?5:h.brightness-1;say('Brightness '+h.brightness+' / 5')}
  };
  $('gear').onclick=e=>{
    const btn=e.target.closest('[data-gear]');if(!btn)return;
    const dir=Number(btn.dataset.gear);
    if(!h.power||blocked())return say('Power the panel first.');
    if(s.state==='crank'||s.throttle>0||s.rpm>885)return say('Wait for idle before shifting.');
    if(dir*h.gear===-1)return say('Shift to neutral before reversing.');
    if(dir&&dir!==h.gear&&Math.abs(h.shaft)>8)return say('Wait for the shaft to stop.');
    h.gear=dir;h.until=0;paint();
  };
  $('throttle').oninput=e=>{if(s.state==='run')s.throttle=Number(e.target.value)/100;h.until=0;paint()};
  let clock=0;
  function step(dt){
    if(h.checking>0){
      const before=h.checking;
      h.checking=Math.max(0,before-dt);
      if(before>READY_SECONDS&&h.checking<=READY_SECONDS){
        soundReady();
        h.checking=READY_SECONDS;
      }
      if(!h.checking){h.until=0;paint()}
    }
    h.preheat=Math.max(0,h.preheat-dt);
    if(s.state==='run')h.ran=true;
    // Timed by the wall clock, so a slow frame rate does not stretch the 10 seconds.
    if(h.power&&h.ran&&s.state==='off'&&s.rpm<30&&!blocked()){
      const t=performance.now();if(!h.offSince)h.offSince=t;
      h.offFor=(t-h.offSince)/1000;if(h.offFor>=LEFT_ON_SECONDS)h.leftOn=true}
    else{h.offSince=0;h.offFor=0;h.leftOn=false;h.leftAck=false}
    h.shaft+=(rpm()-h.shaft)*(1-Math.exp(-dt*6));
    if(Math.abs(h.shaft)<.5)h.shaft=0;
    clock+=dt;if(clock>.05){clock=0;paint()}
  }
  paint();
  return {state:h,step,reset,paint,sounding:()=>h.leftOn&&!h.leftAck?'steady':!!alarms()&&h.ack!==alarms()};
}
