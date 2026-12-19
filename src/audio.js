/* A Volvo Penta MD22 recorded aboard a sailboat by AugustSandberg (CC0).
   https://freesound.org/people/AugustSandberg/sounds/264864/
   Processed to 41 complete four-stroke cycles at about 915 rpm.
   Ready tones, solenoid, cranking and fault cues are trainer effects. */
import * as store from "./store.js";

const button=document.getElementById('bSnd');
let soundOn=store.get('sound',true), audio=null;
const sampleUrl=new URL('./penta-md22.wav',import.meta.url);
function showSound(){
  button.setAttribute('aria-pressed',String(soundOn));
  button.innerHTML=soundOn?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16 9q2 3 0 6M18.5 6.5q4 5.5 0 11"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6"/></svg>';
  button.title=soundOn?'Sound on':'Sound off';
}
showSound();

function gainTo(ctx,to,level=0){
  const g=ctx.createGain();
  g.gain.value=level;
  g.connect(to);
  return g;
}
function filter(ctx,to,type,hz,q){
  const f=ctx.createBiquadFilter();
  f.type=type; f.frequency.value=hz; f.Q.value=q; f.connect(to);
  return f;
}
function source(ctx,buffer,out,loop=false){
  const s=ctx.createBufferSource();
  s.buffer=buffer; s.loop=loop; s.connect(out);
  return s;
}
function pcm(ctx,seconds,fn){
  const buf=ctx.createBuffer(1,Math.round(ctx.sampleRate*seconds),ctx.sampleRate);
  const data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=fn(i/ctx.sampleRate);
  return buf;
}

const tau=2*Math.PI;
const envelope=(t,length,attack,release)=>Math.max(0,Math.min(1,t/attack,(length-t)/release));
function panelTone(t){
  const a=tau*1750*t;
  return envelope(t,.145,.004,.009)*(.105*Math.sin(a)+.022*Math.sin(a*2)+.009*Math.sin(a*3));
}
// A loaded starter speeds up between compression strokes. Seven pulses per
// loop give 280 rpm on the four-cylinder engine (two compressions per turn).
function starterSound(t){
  const cycle=t*28/3,theta=tau*cycle,stroke=cycle%1;
  const whine=tau*cycle*20-2.6*Math.sin(theta);
  const compression=Math.exp(-stroke*7);
  return .075*(1-.48*Math.cos(theta))*(Math.sin(whine)+.35*Math.sin(whine*2))
    +compression*(.23*Math.sin(theta*8)+.11*(Math.random()*2-1));
}
// If a download fails, keep a quiet four-cylinder pulse train for offline use.
function fallback(t){
  const phase=t*915/30%1;
  return Math.exp(-5*phase)*(.38*Math.sin(tau*phase*2)+.13*Math.sin(tau*phase*8)+.12*(Math.random()*2-1));
}
function installLoop(a,buf,reference){
  const {ctx}=a;
  const motor=source(ctx,buf,a.tone,true);
  // The full-speed track carries the firing cadence. At high revs mix back
  // some slower mechanical texture above the firing harmonics.
  const texture=source(ctx,buf,a.high,true);
  motor.start();texture.start(0,buf.duration*.43);
  Object.assign(a,{motor,texture,reference});
}
async function loadEngine(a){
  try{
    const r=await fetch(sampleUrl);
    if(!r.ok)throw Error('HTTP '+r.status);
    const buf=await a.ctx.decodeAudioData(await r.arrayBuffer());
    installLoop(a,buf,41*120/buf.duration);
  }catch(err){
    console.warn('Using backup diesel sound',err);
    installLoop(a,pcm(a.ctx,60/915*16,fallback),915);
  }
}

function unlock(){
  if(!soundOn)return;
  if(!audio){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    try{
      const ctx=new Context();
      const master=gainTo(ctx,ctx.destination,.85);
      const engine=gainTo(ctx,master);
      const tone=filter(ctx,engine,'lowpass',5000,.62);
      const textureLevel=gainTo(ctx,master);
      const high=filter(ctx,textureLevel,'highpass',650,.65);
      const crank=gainTo(ctx,master);
      const starter=source(ctx,pcm(ctx,.75,starterSound),crank,true);
      starter.start();
      const alarm=gainTo(ctx,master),buzzer=ctx.createOscillator();
      buzzer.frequency.value=1050; buzzer.type='triangle';
      buzzer.connect(alarm);buzzer.start();
      const click=pcm(ctx,.085,t=>Math.exp(-75*t)*(.39*Math.sin(tau*304*t)+.32*(Math.random()*2-1)));
      audio={ctx,master,engine,tone,textureLevel,high,crank,starter,alarm,click,
        lastState:'off',nextClick:0,ready:null};
      loadEngine(audio);
    }catch(e){console.warn('Audio unavailable',e);return}
  }
  if(audio.ctx.state!=='running')audio.ctx.resume().catch(()=>{});
}
for(const ev of ['pointerdown','keydown','click'])document.addEventListener(ev,unlock,true);
button.onclick=()=>{
  soundOn=!soundOn;
  showSound();store.set('sound',soundOn);
  if(soundOn)unlock();
  else cancelReady();
  if(audio)audio.master.gain.setTargetAtTime(soundOn ? .85:0,audio.ctx.currentTime,.008);
};

// Two short, equal-pitch piezo pulses. The whole cue can be cancelled on
// power-off, reset, mute or a change of exercise without stale callbacks.
export const READY_SECONDS=.42;
export function cancelReady(){
  if(!audio?.ready)return;
  audio.ready.stop();audio.ready=null;
}
export function soundReady(){
  cancelReady();
  if(!soundOn||!audio||audio.ctx.state!=='running')return;
  const a=audio;
  const buf=pcm(a.ctx,READY_SECONDS,t=>panelTone(t<.275?t:t-.275));
  a.ready=source(a.ctx,buf,a.master);
  a.ready.start();
}

export function audioUpdate(sim,gear,warning){
  const a=audio;
  if(!a||a.ctx.state!=='running')return;
  const {ctx}=a,now=ctx.currentTime;
  const aim=(p,v,smooth=.045)=>p.setTargetAtTime(v,now,smooth);
  const {rpm,state,fx}=sim,cranking=state==='crank',running=state==='run';
  const turning=cranking&&!fx.noCrank&&!fx.clickOnly;
  if(cranking&&(a.lastState!=='crank'||(fx.noCrank&&now>=a.nextClick))){
    source(ctx,a.click,a.master).start();a.nextClick=now+.125;
  }
  a.lastState=state;
  aim(a.crank.gain,turning ? .98:0,turning ? .025:.037);
  aim(a.starter.playbackRate,.48+.52*Math.min(1,rpm/280),.027);
  // 'steady' is the long continuous tone for a panel left on after stopping.
  aim(a.alarm.gain,warning==='steady'||(warning&&now%.8<.25) ? .103:0,.006);
  if(!a.motor)return;
  const load=Math.max(0,Math.min(1,(rpm-850)/2150));
  const rough=(fx.rough||0)+(fx.vib||0)*.45;
  const wobble=1+rough*.038*Math.sin(now*9);
  const demand=running?Math.max(475,rpm):Math.max(330,rpm);
  aim(a.motor.playbackRate,demand/a.reference*wobble,.035);
  aim(a.texture.playbackRate,(.94+.47*load)*wobble,.055);
  aim(a.tone.frequency,5200-1900*load,.09);
  // Fade on run-down but never introduce firing sounds after a failed start.
  if(running)a.fired=true;
  if(cranking||rpm<80)a.fired=false;
  const firing=a.fired?(running?1:Math.min(1,rpm/810)):0;
  const level=firing*(.60+.20*load+(gear ? .065:0))*(1+rough*.09*Math.sin(9*now));
  aim(a.engine.gain,level,running ? .055:.07);
  aim(a.textureLevel.gain,level*load*.6,.085);
}
