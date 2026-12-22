import {INNER} from './internals.js';
/* Photo study. +X aft, +Z alternator side, +Y up. Dimensions are illustrative. */
export function describe(parts,sys){
  Object.assign(parts,{
    ropecutter:{n:'Rope cutter',s:'drive',d:'A fixed plain blade at the top is bolted to the leg. Behind it, three serrated blades on a bronze collar turn with the propeller. A rope that wraps the shaft is pulled between the turning blades and the fixed one and cut, like scissors. Check the blade edges and the fixed blade\u2019s bolts when the boat is lifted.'},
    selector:{n:'Gear selector and cable',s:'drive',d:'The cable moves the lever on top of the gearbox. Select ahead, neutral and astern at idle to compare positions. Linkage travel is illustrative.'},
    governor:{n:'Throttle linkage',s:'fuel',d:'The control cable moves the lever at the injection pump. Change the throttle to see the lever and spring move together.'},
    breather:{n:'Crankcase breather',s:'air',d:'The round metal housing on the valve cover connects to the intake through the narrow black hose. It routes crankcase vapour back into the intake.'},
    shafts:{n:'Drive shafts and bevel gears',s:'drive',d:'This simplified cutaway traces the power path down the leg and aft to the propeller. Neutral disconnects the output. The indicated shaft speed uses 2.19:1 reduction. Gear teeth and internal layout are schematic.'}
  });
  parts.belt.d='The crankshaft drives the coolant pump and alternator. Choose Belt and follow the pale marks. The smaller pulleys turn faster while the belt speed at each pulley stays the same.';
  parts.prop.d='The three hinged blades spread under drive and fold aft to reduce drag under sail. Start the engine, select F at idle and compare with neutral. This model assumes still water. Blade pitch, diameter, hand and folding time are estimates.';
  parts.driveupper.d='The ribbed aluminium housing contains the reversing gear. Look for the red oil dipstick and the cable-operated selector above the black diaphragm.';
  parts.leg.d='The leg carries a vertical driveshaft. Cooling water enters through the three slots on the side, which open into one chamber inside, and through the open intake hole underneath, straight below the slots. A channel joins the two and feeds the raw water pump. The drain nut under the aft part of the leg is for the drive oil. Choose X-ray to see the drive path. The leg\u2019s shape is a 3D model made from the owner\u2019s photo; port sizes are approximate.';
  parts.sdip.n='Saildrive oil dipstick';
  parts.aircooler.d='The charge air cooler removes heat from compressed intake air. Item 4 in the combined D2-60/75 illustration. Its position and pipe routing here are estimates.';
  parts.anode.d='The split collar is sacrificial metal. Its corrosion helps protect the drive. Compare its position with the separate rope cutter behind it. Profile and material are illustrative.';
  parts.injpump.d='The injection pump meters fuel through four rigid pipes. The red T-handle above the yellow STOP plate is the emergency stop: pull it to cut the fuel and stop the engine if the panel STOP does not work.';
  parts.injectors.n='Injectors and high-pressure pipes';
  parts.leg.n='Saildrive leg and water inlet';
  parts.airfilter.d='The black moulded silencer feeds the turbo. Air enters through the black foam sleeve on the end of the intake tube: the foam is the air filter. It is held by a hose clamp. A blocked filter starves the engine and makes black smoke, so never run the engine with it removed.';
  parts.lower.n='Lower gear housing';
  parts.heatex.n='Heat exchanger and coolant tank';
  parts.seacock.n='Seacock and strainer';
  parts.rocker.n='Valve cover';
  sys.structure.name='Structure';sys.air.name='Air & exhaust';sys.oil.name='Oil';
}
export function buildDetails(kit){
  const {T,groups,part,add,rbox,cyl,hex,lathe,tube,hose,clampAt,bolt,AX,AZ,GREEN,GREENL,STEEL,ALU,BLACK,CAST,RUBBER,RED,BRASS,WHITE,YEL,ZINC,OJ,PSPIN}=kit;
  const tau=2*Math.PI, X=[0,Math.PI/2,0],Y=[-Math.PI/2,0,0], front=[0,-Math.PI/2,0];
  const paint=(c,r=.47,m=.2)=>({c,r,m}),iron=paint('#343033',.52,.55),bronze=paint('#bd7847',.43,.7),silver=paint('#c5c4bb',.38,.72);
  const circle=(n,fn)=>{for(let i=0;i<n;i++)fn(tau*i/n,i)};
  const ring=(g,c,r,w,p,rot)=>add(g,new T.TorusGeometry(r,w,8,42),p,c,rot);
  const box=(g,p,c,d,r=.003,rot)=>add(g,rbox(...d,r),p,c,rot);
  const disc=(g,p,c,r,h,rot)=>add(g,cyl(r,h),p,c,rot);
  function join(g,a,b,r,p){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),D=B.clone().sub(A);
    const m=disc(g,p,A.add(B).multiplyScalar(.5).toArray(),r,D.length());
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());return m;
  }
  function label(g,c,w,h,words,rot,bg='#1d262c',ink='#fcfcf1'){
    const can=document.createElement('canvas');can.width=768;can.height=Math.max(96,Math.round(768*h/w));
    const ctx=can.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,can.width,can.height);
    ctx.fillStyle=ink;ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.font='bold '+Math.round(can.height*.62)+'px Arial';
    ctx.fillText(words,384,can.height*.54,708);
    const tx=new T.CanvasTexture(can);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;
    const m=add(g,new T.PlaneGeometry(w,h),WHITE,c,rot);m.material.map=tx;m.material.metalness=.04;
  }
  function pivot(g,c){
    const o=new T.Group();o.position.fromArray(c);g.add(o);return o;
  }
  const cover=groups.rocker,ex=groups.heatex;
  // Recessed inspection bosses and individual lobes along the rocker cover.
  box(cover,GREEN,[0,.602,0],[.557,.047,.183],.013);
  for(const x of [-.207,-.069,.069,.207]){
    box(cover,GREEN,[x,.609,-.081],[.090,.048,.064],.012);
    disc(cover,GREENL,[x,.632,-.063],.013,.009);
    bolt(cover,[x,.639,-.063],null,.007,.008,GREEN);
  }
  for(const x of [-.226,-.148]){
    disc(cover,GREENL,[x,.627,.047],.037,.006);ring(cover,[x,.631,.047],.036,.002,GREEN,Y);
  }
  label(cover,[.114,.635,.048],.121,.042,'VOLVO PENTA   D2-60',Y,'#e8dfca','#383834');
  // Long cast tank, side badge and circular core plugs.
  box(ex,GREEN,[-.053,.522,.196],[.476,.154,.131],.018);
  box(ex,GREENL,[-.056,.576,.258],[.419,.063,.017],.006);
  label(ex,[-.06,.575,.267],.329,.036,'VOLVO PENTA     D2-60');
  label(ex,[.018,.606,.191],.128,.052,'VOLVO COOLANT VCS',Y,'#ede3c7','#454238');
  for(const x of [-.257,-.205,-.146,-.086,-.026,.034,.094,.154]){
    disc(ex,GREENL,[x,.511,.263],.014,.006,AZ);disc(ex,GREEN,[x,.511,.267],.010,.005,AZ);
  }
  disc(ex,GREENL,[.073,.475,.265],.028,.010,AZ);
  circle(4,a=>bolt(ex,[.073+.026*Math.cos(a),.475+.026*Math.sin(a),.274],AZ,.006,.008,GREEN));
  // Alternator cage with a visible copper stator and a perforated cast front cover.
  const alt=groups.alternator;
  disc(alt,iron,[-.278,.36,.22],.063,.135,AX);
  disc(alt,bronze,[-.269,.36,.22],.064,.075,AX);
  for(const x of [-.331,-.302,-.238,-.214])ring(alt,[x,.36,.22],.065,.005,silver,X);
  circle(22,(a,i)=>{
    const C=Math.cos(a),S=Math.sin(a);
    box(alt,silver,[-.271,.36+.065*C,.22+.065*S],[.122,.009,.008],.002,[a,0,0]);
    box(alt,ALU,[-.338,.36+.049*C,.22+.049*S],[.013,.035,.007],.002,[a,0,0]);
    if(i%2===0)box(alt,bronze,[-.331,.36+.048*C,.22+.048*S],[.005,.023,.012],.002,[a,0,0]);
  });
  ring(alt,[-.342,.36,.22],.033,.004,ALU,X);
  // The adjusting strap and bolts A, B and C are built in frontface.js.
  const wheels=[];
  const {pulleys,pitchRadius,crankPitch}=kit;
  for(const [id,y,z,r] of pulleys){
    const g=groups[id],w=pivot(g,[-.37,y,z]);
    wheels.push([w,crankPitch/pitchRadius(r)]);
    // One paint stroke on the rim makes each revolution easy to follow.
    box(w,paint('#e8dbad',.64,.04),[-.021,r-.007,0],[.002,.011,.004],.0005);
    // Cast pulleys in dull brown iron, as on the engine; the alternator pulley stays bright steel.
    const pi=id==='alternator'?iron:paint('#5a4a42',.62,.45),web=id==='alternator'?CAST:paint('#4a3d37',.66,.4);
    for(let i=0;i<5;i++)ring(w,[-.009+i*.0045,0,0],r,.0015,pi,X);
    disc(w,pi,[-.014,0,0],r+.001,.008,AX);
    ring(w,[-.018,0,0],r-.007,.0025,web,X);
    disc(w,web,[-.019,0,0],r*.47,.012,AX);
    if(id==='crankpulley'){disc(w,STEEL,[-.027,0,0],.027,.004,AX);bolt(w,[-.034,0,0],AX,.021,.013)}   // large hex nut on a washer
    else bolt(w,[-.029,0,0],AX,.012,.012);
    circle(id==='circpump'?4:id==='crankpulley'?0:5,a=>{
      const c=[-.02,r*.62*Math.cos(a+Math.PI/4),r*.62*Math.sin(a+Math.PI/4)];
      if(id==='circpump'){disc(w,STEEL,[-.024,c[1],c[2]],.008,.003,AX);bolt(w,[-.029,c[1],c[2]],AX,.0068,.009)}
      else disc(w,BLACK,c,r*.13,.004,AX);
    });
  }
  const water=groups.circpump;
  hose(water,[[-.33,.455,.041],[-.349,.414,.06],[-.344,.404,.12],[-.302,.425,.159],[-.277,.464,.194]],.022,GREEN);
  hose(water,[[-.29,.46,.193],[-.244,.449,.206],[-.179,.446,.217],[-.074,.435,.218]],.018,BLACK);
  clampAt(water,[-.225,.446,.21],[1,0,.1],.02,0);
  const starter=groups.starter,relay=groups.relaybox;
  box(relay,BLACK,[-.132,.465,.286],[.115,.072,.065],.008);
  label(relay,[-.132,.465,.319],.077,.042,'MDI    12 V',null,'#dfd6b7','#302b20');
  for(let k=0;k<4;k++){
    const x=-.174+k*.026;
    box(relay,BLACK,[x,.422,.286],[.021,.027,.036]);
    hose(relay,[[x,.414,.286],[x,.382,.28],[-.118+.006*k,.344,.265],[-.094+.006*k,.22,.255],[.155,.19,.221]],.0033,[RED,BLACK,YEL,BLACK][k]);
  }
  hose(starter,[[.17,.313,.205],[.16,.28,.254],[.147,.166,.235],[.02,.151,.227],[-.06,.19,.201]],.009,RED);
  // Turbine and compressor are transverse at the flywheel end.
  const turbo=groups.turbo;
  box(turbo,GREEN,[.277,.511,.148],[.19,.089,.081],.022);
  disc(turbo,CAST,[.366,.55,.12],.058,.23,AZ);
  disc(turbo,GREEN,[.366,.55,.042],.091,.055,AZ);
  ring(turbo,[.366,.55,.019],.062,.025,GREEN);
  ring(turbo,[.366,.55,.023],.087,.005,GREENL);
  disc(turbo,GREEN,[.366,.55,-.029],.041,.103,AZ);
  circle(8,a=>{
    const x=.366+.087*Math.sin(a),y=.55+.087*Math.cos(a);
    box(turbo,GREEN,[x,y,.037],[.02,.02,.039],.005);bolt(turbo,[x,y,.014],AZ,.006,.012);
  });
  const fabric=document.createElement('canvas');fabric.width=fabric.height=96;
  const ctx=fabric.getContext('2d');ctx.fillStyle='#c1a680';ctx.fillRect(0,0,96,96);
  for(let j=0;j<96;j+=4)for(let k=0;k<96;k+=4){
    ctx.fillStyle=(j+k)%8?'#f1dfc0':'#dfc9a1';ctx.fillRect(j,k,(j+k)%8?3:4,(j+k)%8?4:3)
  }
  const cloth=new T.CanvasTexture(fabric);cloth.encoding=T.sRGBEncoding;cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.repeat.set(6,2);
  const wrapped=add(turbo,lathe([[.04,0],[.074,.004],[.087,.018],[.09,.072],[.081,.117],[.063,.13],[.03,.132]],48),WHITE,[.366,.55,.08],AZ,{ds:true});
  wrapped.material.map=cloth;wrapped.material.roughness=.98;
  for(const z of [.098,.158,.187])ring(turbo,[.366,.55,z],z===.158?.09:.087,.0016,STEEL);
  disc(turbo,GREEN,[.366,.55,.236],.066,.056,AZ);
  circle(6,a=>bolt(turbo,[.366+.054*Math.cos(a),.55+.054*Math.sin(a),.268],AZ,.006,.009,GREEN));
  const air=groups.airfilter;
  // The black intake box is a soft-sided moulding with a raised seam.
  const body=new T.SphereGeometry(1,56,32),v=body.attributes.position;
  const smooth=x=>Math.sign(x)*Math.abs(x)**.52;
  for(let i=0;i<v.count;i++){
    const x=smooth(v.getX(i)),y=smooth(v.getY(i)),z=smooth(v.getZ(i));
    v.setXYZ(i,x*.114+z*.012,y*.096+x*.018-z*.011,z*.103);
  }
  body.computeVertexNormals();add(air,body,BLACK,[.36,.537,-.187]);
  const seam=[];
  circle(64,a=>{const x=smooth(Math.cos(a)),z=smooth(Math.sin(a));seam.push([.36+x*.114+z*.012,.537+x*.018-z*.011,.0-.187+z*.103])});
  add(air,tube(seam,.0025,true,80),CAST);


  disc(air,BLACK,[.366,.55,-.102],.045,.087,AZ);
  for(const z of [-.112,-.052])clampAt(air,[.366,.55,z],[0,0,1],.046,.6);
  hose(air,[[.323,.511,-.19],[.282,.482,-.211],[.24,.385,-.22],[.231,.348,-.215]],.047,RUBBER);
  // Foam filter sleeve pushed over the end of the intake tube, held by a hose clamp.
  const foam=paint('#3b3e41',.98,0);
  disc(air,foam,[.231,.288,-.215],.061,.135);
  disc(air,paint('#111213',1,0),[.231,.2245,-.215],.044,.002);
  clampAt(air,[.231,.342,-.215],[0,1,0],.063,1.4);
  const breather=part('breather',[.05,1,.1]);
  disc(breather,GREEN,[ -.045,.627,.023],.046,.009);
  disc(breather,silver,[-.045,.639,.023],.039,.016);
  ring(breather,[-.045,.647,.023],.033,.002,STEEL,Y);
  bolt(breather,[-.045,.649,.023],null,.009,.006);
  circle(5,a=>bolt(breather,[-.045+.037*Math.cos(a),.648,.023+.037*Math.sin(a)],null,.004,.009));
  hose(breather,[[-.009,.64,.023],[.045,.662,.014],[.245,.657,-.041],[.316,.619,-.062],[.342,.579,-.07]],.009,BLACK);
  clampAt(breather,[.006,.648,.02],[1,.32,-.1],.01,.3);
  clampAt(breather,[.33,.597,-.068],[.5,-1,0],.01,.4);
  hose(groups.aircooler,[[.315,.503,.078],[.282,.421,.181],[.208,.392,.243],[.034,.338,.237],[-.105,.322,.184]],.021,GREEN);
  hose(groups.aircooler,[[.3,.505,.083],[.265,.447,.241],[.202,.413,.261],[-.095,.367,.204]],.017,RUBBER);
  // Additional raised bosses on the timing cover and return pipe.
  const timing=groups.block;
  for(const [y,z,r] of [[.375,-.082,.036],[.445,-.057,.017],[.232,-.093,.024],[.16,.086,.025],[.343,.035,.017]]){
    disc(timing,GREEN,[-.332,y,z],r,.022,AX);
    bolt(timing,[-.346,y,z],AX,.007,.01,GREENL);
  }
  box(timing,GREEN,[-.332,.30,.052],[.015,.232,.016],.005);
  hose(water,[[-.302,.156,.032],[-.314,.112,.103],[-.285,.105,.154],[-.219,.14,.155],[-.162,.178,.144]],.017,BLACK);
  for(const c of [[-.307,.142,.061],[-.211,.142,.155]])clampAt(water,c,[.34,.1,1],.018,1);
  for(const x of [-.315,-.246,-.223])ring(alt,[x,.36,.22],.066,.003,ALU,X);
  disc(alt,CAST,[-.379,.36,.22],.024,.057,AX);
  ring(alt,[-.408,.36,.22],.024,.003,STEEL,X);
  disc(alt,BLACK,[-.408,.36,.22],.021,.002,AX);
  for(const x of [.187,.246])ring(starter,[x,.215,.205],.042,.002,silver,X);
  // Fuel controls and filters on the side opposite the alternator.
  const gov=part('governor',[-.1,.1,-.8]),ip=groups.injpump,ff=groups.fuelfilter;
  box(ip,GREEN,[-.161,.349,-.193],[.193,.097,.081],.012);
  box(ip,GREENL,[-.162,.395,-.19],[.178,.015,.083]);
  box(ip,BLACK,[-.258,.39,-.209],[.027,.04,.052],.007);
  // Emergency stop: a red T-handle on the stop control, standing clear above its label plate.
  const red=paint('#c8261d',.42,.05);
  disc(ip,BLACK,[-.258,.415,-.218],.008,.014);
  box(ip,red,[-.258,.435,-.222],[.012,.03,.012],.004);
  box(ip,red,[-.258,.453,-.222],[.05,.014,.016],.006);
  label(ip,[-.258,.394,-.2365],.046,.02,'STOP',[0,Math.PI,0],'#e4ae39','#2c2418');
  box(gov,GREEN,[-.141,.255,-.247],[.172,.06,.012],.005);
  box(gov,GREEN,[-.081,.29,-.25],[.034,.089,.016],.004);
  const lever=pivot(gov,[-.269,.275,-.25]);
  box(lever,GREEN,[0,.048,0],[.023,.116,.012],.005);
  disc(lever,GREEN,[0,.102,0],.018,.016,AZ);
  bolt(lever,[0,.102,-.013],AZ,.009,.022);
  bolt(lever,[0,0,-.012],AZ,.009,.022);
  const rod=pivot(gov,[-.081,.32,-.266]);
  join(rod,[0,0,0],[-.189,0,0],.004,STEEL);
  const hp=[];for(let i=0;i<=100;i++)hp.push([-.136-i*.00043,.008*Math.sin(i*tau*.08),.008*Math.cos(i*tau*.08)]);
  add(rod,tube(hp,.0017,false,142),silver);
  box(gov,BLACK,[-.081,.32,-.264],[.02,.043,.025],.004);
  hose(gov,[[-.081,.32,-.265],[.047,.33,-.288],[.24,.347,-.296],[.345,.333,-.255]],.006,BLACK);
  disc(ff,GREEN,[.02,.503,-.225],.041,.032);
  ring(ff,[.02,.517,-.225],.036,.004,GREENL,Y);
  for(const n of ['ffOld','ffNew']){
    disc(OJ[n].g,WHITE,[0,-.01,0],.041,.096);
    disc(OJ[n].g,STEEL,[0,.037,0],.042,.005);
    label(OJ[n].g,[0,-.009,-.0413],.047,.023,'FUEL',[0,Math.PI,0],'#f7f7ef','#2e4441');
  }
  for(const n of ['ofOld','ofNew']){
    disc(OJ[n].g,WHITE,[0,0,-.06],.047,.078,AZ);
    label(OJ[n].g,[0,0,-.116],.038,.018,'OIL',[0,Math.PI,0],'#f7f7ef','#2e4441')
  }
  disc(OJ.dip.g,YEL,[0,.048,0],.013,.036);
  disc(OJ.dip.g,YEL,[0,.065,0],.021,.009);
  box(groups.block,GREEN,[-.296,.362,-.141],[.112,.148,.14],.023);
  label(groups.block,[-.353,.37,-.14],.079,.047,'D2-60F',front,'#c3bfb5','#2e3333');
  join(groups.rawpump,[-.315,.29,-.16],[-.287,.29,-.11],.042,GREEN);

  // Relief ribs on the gear case and a fuel supply hose returning under the filter.
  for(const y of [.221,.286,.402])box(timing,GREEN,[-.163,y,-.152],[.165,.009,.028],.004);
  hose(ff,[[.072,.477,-.226],[.101,.414,-.253],[.125,.4,-.239],[.143,.434,-.21]],.009,BLACK);
  for(const x of [-.24,-.083])bolt(ip,[x,.404,-.21],null,.008,.011,GREEN);
  // 150S: one rear suspension bushing, a ribbed upper casting and a bolted diaphragm.
  const drive=groups.driveupper,seal=groups.seal,sd=groups.sdip;
  const alloy=paint('#b8b6ad',.5,.63);
  box(drive,alloy,[.498,.248,0],[.176,.222,.183],.023);
  box(drive,alloy,[.498,.345,0],[.174,.055,.195],.019);
  disc(drive,alloy,[.504,.16,0],.109,.038);
  disc(drive,alloy,[.504,.149,0],.119,.011);
  disc(drive,alloy,[.411,.245,0],.115,.035,AX);
  for(const s of [-1,1]){
    for(let i=0;i<6;i++) box(drive,silver,[.502,.175+.032*i,s*.095],[.16,.006,.014]);
    for(let i=0;i<7;i++) box(drive,silver,[.43+.024*i,.25,s*.094],[.006,.196,.018]);
    for(const x of [.428,.56]){
      disc(drive,alloy,[x,.274,s*.094],.011,.183);bolt(drive,[x,.369,s*.094],null,.009,.014);
    }
    for(let k=0;k<5;k++)join(drive,[.439+k*.03,.151,s*.089],[.439+k*.03,.208,s*.071],.004,alloy);
  }
  for(const x of [.45,.489,.528,.567])box(drive,silver,[x,.361,0],[.008,.035,.186],.003);
  label(drive,[.51,.38,-.016],.11,.044,'150S    2.19:1',Y,'#282c2b','#f9eee1');
  disc(sd,silver,[.47,.381,-.064],.02,.047);
  disc(sd,RED,[.47,.407,-.064],.017,.012);
  box(sd,RED,[.47,.421,-.064],[.047,.03,.012],.005,[0,.7,0]);
  hose(drive,[[.556,.335,-.109],[.548,.283,-.118],[.515,.207,-.122],[.5,.17,-.111]],.005,BLACK);
  const sel=part('selector',[.55,.6,.12]),arm=pivot(sel,[.461,.402,.061]);
  disc(sel,alloy,[.461,.382,.061],.026,.037);
  box(arm,ALU,[0,0,.035],[.024,.01,.092],.003);
  bolt(arm,[0,.01,0],null,.013,.012);bolt(arm,[0,.01,.074],null,.007,.012);
  box(sel,ALU,[.563,.348,.131],[.262,.012,.052],.004);
  box(sel,ALU,[.572,.316,.107],[.025,.073,.033],.004);
  box(sel,BLACK,[.667,.388,.136],[.022,.05,.048],.005);
  hose(sel,[[.663,.405,.136],[.739,.406,.137],[.808,.368,.146],[.839,.295,.14]],.006,BLACK);
  const rod2=join(sel,[.461,.404,.135],[.67,.404,.135],.004,STEEL);
  rod2.userData.moves=true;
  disc(sel,BLACK,[.841,.293,.14],.008,.018);
  const foot=groups.mounts;
  box(foot,BLACK,[.706,.127,0],[.094,.013,.178],.004);
  for(const s of [-1,1]){
    join(foot,[.735,.133,.061*s],[.686,.248,.061*s],.014,BLACK);
    join(foot,[.574,.206,.044*s],[.681,.241,.044*s],.02,alloy);
    bolt(foot,[.74,.137,.064*s],null,.01,.011);
  }
  disc(foot,silver,[.686,.246,0],.045,.127,AZ);
  disc(foot,RUBBER,[.686,.246,0],.039,.134,AZ);
  disc(foot,STEEL,[.686,.246,0],.009,.154,AZ);
  ring(seal,[.5,.123,0],.182,.017,BLACK,Y);
  circle(12,a=>{
    const x=.5+.184*Math.cos(a),z=.184*Math.sin(a);
    disc(seal,STEEL,[x,.141,z],.011,.003);
    bolt(seal,[x,.146,z],null,.007,.008,ZINC)
  });
  // Shaft and gear cutaway, deliberately simplified to show the two right-angle changes.
  const sh=part('shafts',[.4,-.1,-.2]);
  const shaft=pivot(sh,[.5,0,0]),out=pivot(sh,[.5,-.30,0]),input=pivot(sh,[.4,.225,0]);
  disc(shaft,STEEL,[0,-.02,0],.016,.53);
  disc(input,STEEL,[.032,0,0],.019,.09,AX);
  disc(out,STEEL,[.12,0,0],.016,.24,AX);
  function bevel(gr,pos,rot){
    const root=pivot(gr,pos);root.rotation.fromArray(rot);
    add(root,cyl(.042,.026,.023),BRASS);
    circle(16,a=>box(root,BRASS,[.034*Math.sin(a),0,.034*Math.cos(a)],[.008,.032,.006],.001,[-.62,a,0,'YXZ']).rotation.set(-.62,a,0,'YXZ'));
  }
  bevel(input,[.065,0,0],[0,0,-Math.PI/2]);bevel(shaft,[0,.19,0],[0,0,0]);
  bevel(shaft,[0,-.265,0],[Math.PI,0,0]);bevel(out,[.035,0,0],[0,0,Math.PI/2]);
  // Preserve separate service parts and pivots while batching stationary siblings.
  const cut=part('ropecutter',[.92,-.72,.32]);
  // Rope cutter as fitted (owner's photo): one fixed plain blade at the top, bolted to the leg,
  // and three serrated blades on a bronze collar that turns with the propeller. Coordinates: u along
  // the shaft (aft +), v radial, from the collar centre at x .65.
  const CX=.65,CY=-.30,TH=.0025;
  function plate(g,pts,p,pos,rot){
    const sh=new T.Shape();pts.forEach(([u,v],k)=>sh[k?'lineTo':'moveTo'](u,v));sh.closePath();
    const geo=new T.ExtrudeGeometry(sh,{depth:TH,bevelEnabled:false});geo.translate(0,0,-TH/2);
    return add(g,geo,p,pos,rot);
  }
  // Each blade is tall and narrow, with its teeth running up and down both radial edges.
  const teeth=(u0,dir,v0,v1,n,d)=>{const out=[],st=(v1-v0)/n;for(let i=0;i<n;i++)out.push([u0+dir*d,v0+st*(i+.5)],[u0,v0+st*(i+1)]);return out};
  const fin=[[.003,.029],[.015,.029],...teeth(.015,1,.029,.064,6,.0035),[.003,.064],...teeth(.003,-1,.064,.029,6,.0035)];
  const rotor=pivot(cut,[CX,CY,0]);
  // The collar runs aft to the propeller hub. A stainless band clamps it near the hub.
  disc(rotor,BRASS,[.02,0,0],.031,.076,AX);
  disc(rotor,STEEL,[.041,0,0],.0325,.007,AX);
  disc(rotor,BRASS,[0,0,0],.033,.004,AX);
  circle(3,a=>{const arm=pivot(rotor,[0,0,0]);arm.rotation.x=a+Math.PI/3;plate(arm,fin,STEEL,[0,0,0])});
  // The fixed blade has plain, straight edges: only the turning blades are serrated.
  const fixed=[[-.019,.038],[-.006,.038],[-.006,.06],[-.019,.06]];
  plate(cut,fixed,STEEL,[CX,CY,0]);
  box(cut,CAST,[CX-.022,CY+.059,0],[.032,.01,.014]);
  for(const u of [-.032,-.012])bolt(cut,[CX+u,CY+.065,0],null,.0045,.006);
  disc(PSPIN,BRASS,[.007,0,0],.044,.078,AX);
  bolt(PSPIN,[.065,0,0],AX,.022,.021);
  // Animate motions at a common slow-motion factor. The HUD shows unscaled RPM.
  return function detailMotion(angle,turn,throttle,gear){
    wheels.forEach(([w,f])=>w.rotation.x=angle*f);
    lever.rotation.z=throttle*.42;
    rod.rotation.z=-Math.atan2(.102*Math.cos(lever.rotation.z)-.045,.188+.102*Math.sin(lever.rotation.z));
    rod.scale.x=Math.hypot(.102*Math.cos(lever.rotation.z)-.045,.188+.102*Math.sin(lever.rotation.z))/.189;
    arm.rotation.y=gear*.43;
    rod2.position.x=.5655+.037*Math.sin(arm.rotation.y);
    rod2.scale.y=1-.074*Math.sin(arm.rotation.y)/.209;
    rotor.rotation.x=out.rotation.x=turn;shaft.rotation.y=-turn;input.rotation.x=angle;
  };
}

// Camera presets keep the belt end on screen left when viewed from the alternator side.
export function installViews({T,cam,ctl,stage,groups,PARTS,SYS,api,refresh,state,move,clear,seeThrough}){
  const $=id=>document.getElementById(id), vec=a=>new T.Vector3(...a);
  const presets={
    Assembly:[[.142,.177,0],[-.72,.43,1],1.48,1.28,['heatex','alternator','driveupper','prop']],
    Belt:[[-.21,.331,.022],[-1,.10,.09],.90,.86,['circpump','rawpump','alternator']],
    Fuel:[[.009,.365,-.1],[-.19,.43,-1],1.20,.92,['fuelfilter','oilfilter','injectors','injpump']],
    Top:[[.05,.52,0],[0,1,.04],1.24,.88,['oilfill','heatex','airfilter','turbo']],
    Turbo:[[.286,.51,.022],[.89,.82,.33],.91,.77,['turbo','exhaust','breather','airfilter']],
    Drive:[[.536,.036,0],[.65,.28,1],1.07,1.14,['sdip','leg','selector','prop']],
    Prop:[[.751,-.30,0],[.34,.24,1],.75,.62,['anode','ropecutter','prop']]
  };
  const points={
    heatex:[-.083,.574,.264],alternator:[-.31,.36,.258],driveupper:[.53,.25,.1],prop:[.767,-.3,.034],circpump:[-.392,.47,0],rawpump:[-.4,.29,-.16],
    injectors:[-.132,.538,-.228],injpump:[-.174,.37,-.219],fuelfilter:[.021,.41,-.263],oilfilter:[.02,.204,-.256],
    oilfill:[-.158,.663,-.026],turbo:[.372,.616,.148],airfilter:[.368,.585,-.19],exhaust:[.443,.463,.268],breather:[-.044,.638,.022],
    sdip:[.472,.423,-.061],leg:[.494,-.128,.047],selector:[.544,.405,.136],anode:[.614,-.3,.052],ropecutter:[.655,-.29,.05],
    belt:[-.37,.326,.145],battery:[-.44,.1,.5],seacock:[.51,.218,.15],dipstick:[-.06,.495,-.2],governor:[-.21,.321,-.263],
    relaybox:[-.122,.465,.297],fuelpump:[.142,.45,-.207],starter:[.223,.224,.21],shafts:[.5,-.04,0],rocker:[-.01,.605,0],
    pistons:[0,.37,0],crankshaft:[0,.2,0],flydisc:[.33,.2,0],timing:[-.309,.28,-.03],camshaft:[0,.36,-.085],valves:[0,.55,0],gasket:[0,.45,0],strainer:[-.12,.07,-.04],timingcover:[-.35,.29,0]
  };
  const short={heatex:'Heat exchanger',prop:'Folding prop',driveupper:'Upper gear',circpump:'Coolant pump',rawpump:'Raw water pump',injectors:'Fuel pipes',injpump:'Injection pump',fuelfilter:'Fuel filter',oilfilter:'Oil filter',oilfill:'Oil filler',turbo:'Turbo',airfilter:'Intake',exhaust:'Exhaust',breather:'Breather',sdip:'Dipstick',leg:'Drive leg',selector:'Selector',anode:'Anode',ropecutter:'Rope cutter'};
  const dirs={rawpump:[-1,0,-.25],circpump:[-1,.18,.12],belt:[-1,.1,.17],crankpulley:[-1,.12,.12],driveupper:[.55,.6,1],selector:[.3,1,.3],sdip:[.7,1,-.5],seal:[1,.43,.45],sdrain:[.2,-1,.4],prop:[.5,.1,1],breather:[0,1,.2],oilfill:[0,1,.05],rocker:[0,1,0],injectors:[-.13,.7,-1],turbo:[.65,.85,.31],flywheel:[.28,.05,1],sump:[-.25,-1,.5],airfilter:[.7,.65,-1],anode:[0,.1,1],ropecutter:[0,.12,1],governor:[0,0,-1],fuelpump:[.2,.15,-1],oilfilter:[.04,-.1,-1],fuelfilter:[.08,.15,-1],seacock:[.5,.75,1],battery:[-.6,.6,1]};
  let current='Assembly',overlay=true,labels=[],near=false,last='';
  const holder=$('leaders');
  function labelsForView(){
    const st=state(),ids=st.job||!overlay?[]:st.selected?[st.selected]:st.sysFilter||st.explode?[]:presets[current][4];
    holder.replaceChildren();last='';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');holder.append(svg);
    labels=ids.map((id,i)=>{
      const btn=document.createElement('button'),col=SYS[PARTS[id].s].color;
      btn.textContent=short[id]||PARTS[id].n;btn.title=PARTS[id].n;btn.style.setProperty('--marker',col);
      btn.onclick=()=>state().selected===id?api.zoomPart(id):api.select(id);
      const line=document.createElementNS(svg.namespaceURI,'path'),dot=document.createElementNS(svg.namespaceURI,'circle');
      line.setAttribute('stroke','#6a929b');line.setAttribute('stroke-width','1.25');line.setAttribute('fill','none');
      dot.setAttribute('r',4);dot.setAttribute('stroke','white');dot.setAttribute('stroke-width',1.65);dot.setAttribute('fill',col);
      svg.append(line,dot);holder.append(btn);
      return {btn,line,dot,id,pt:target(id)};
    });
  }
  function target(id){
    if(!points[id])return new T.Box3().setFromObject(groups[id]).getCenter(new T.Vector3());
    return vec(points[id]).add(groups[id].position);
  }
  function frame(pos,dir,w,h,snap=false){
    const distance=Math.max(w/cam.aspect,h)/2/Math.tan(cam.fov*Math.PI/360);
    move(pos.clone().addScaledVector(vec(dir).normalize(),distance),pos,snap);
  }
  function mark(name){
    document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)));
  }
  function fit(snap=false,to){
    const st=state(),[pos,dir,w,h]=presets[current];
    const spread=to===undefined?st.explode:to;
    const full=spread>0||current==='Assembly';
    frame(spread?vec(pos).lerp(vec([.22,.51,0]),spread):vec(pos),dir,full?1.48+1.35*spread:w,full?1.28+1.3*spread:h,snap);
    near=false;mark(current);labelsForView();
  }
  function choose(name,snap=false){
    current=name;if(!state().job)clear();fit(snap);
  }
  function focus(id,close=false){
    let p=target(id),sz=new T.Box3().setFromObject(groups[id]).getSize(new T.Vector3());
    const minus=['fuel','oil'].includes(PARTS[id].s),d=dirs[id]||(minus?[-.27,.25,-1]:[-.32,.31,1]);
    if(id==='shafts'||INNER[id]&&!state().explode)seeThrough();
    if(close){
      const width=({prop:.65,leg:.69,shafts:.85,belt:.6,governor:.51,rawpump:.34,injectors:.69,driveupper:.48,dipstick:.38,breather:.31,starter:.41,relaybox:.36,exhaust:.64,oilfilter:.34,fuelfilter:.37,battery:.5,oilfill:.27,airfilter:.49,turbo:.45,alternator:.37,heatex:.75,injpump:.48,ropecutter:.29,sdip:.29,selector:.42,seacock:.32})[id]||Math.max(.31,Math.min(.97,sz.length()*1.33));
      frame(p,d,width,width);near=true;mark('');
    }else{
      const offset=cam.position.clone().sub(ctl.target);
      move(p.clone().add(offset),p,false);near=false;mark('');
    }
    labelsForView();
  }
  for(const name of Object.keys(presets)){
    const b=document.createElement('button');b.textContent=name;b.dataset.view=name;
    b.onclick=()=>choose(name);$('views').append(b);
  }
  api.reset=()=>choose('Assembly',true);api.zoomPart=id=>focus(id,true);
  $('bLabels').onclick=()=>{overlay=!overlay;$('bLabels').setAttribute('aria-pressed',String(overlay));labelsForView()};
  for(const id of ['zIn','zOut'])$(id).onclick=()=>{
    const p=ctl.target.clone(),delta=cam.position.clone().sub(p);move(p.clone().addScaledVector(delta,id==='zIn'?.77:1.3),p,false);
  };
  const cancel=()=>move(null,null,false);
  ctl.addEventListener('start',cancel);
  function step(){
    if(!labels.length)return;
    const w=stage.clientWidth,h=stage.clientHeight;
    const key=cam.matrixWorld.elements.map(x=>x.toFixed(4)).join()+w+'x'+h;
    if(key===last)return;
    last=key;
    const tight=w<575;
    const seen={l:[],r:[]};
    const view=cam.position.clone().sub(ctl.target).normalize();
    const offAxis=view.dot(vec(presets[current][1]).normalize())<.82;
    for(const [i,item] of labels.entries()){
      const {btn,line,dot,pt}=item,p=pt.clone().project(cam);
      const x=(1+p.x)*w/2,y=(1-p.y)*h/2;
      const one=labels.length===1;
      const hide=(!one&&(offAxis||tight&&i!==0&&i!==labels.length-1))||x<0||x>w||y<0||y>h||p.z>1||p.z< -1;
      btn.hidden=hide;dot.style.display=line.style.display=hide?'none':'';
      if(hide)continue;
      const left=one?x>w/2:(i<labels.length/2);
      const limit=seen[left?'l':'r'],width=btn.offsetWidth;
      let yy=Math.max(18,Math.min(h-18,y+(y<h*.5?-1:1)*Math.max(30,h*.07)));
      const slots={Assembly:[.14,.45,.32,.83],Fuel:[.22,.71,.19,.53],Top:[.13,.8,.16,.81],Drive:[.10,.74,.28,.88],Turbo:[.3,.82,.11,.48],Prop:[.36,.68,.5],Belt:[.19,.78,.4]};
      if(!one)yy=h*slots[current][i];
      if(!one&&tight)yy=i===0?20:h-20;
      for(const other of limit)if(Math.abs(yy-other)<38)yy=other+(other<h*.6?39:-39);
      yy=Math.max(18,Math.min(h-18,yy));limit.push(yy);
      const pad=tight?9:Math.max(18,w*.042),xx=left?pad:w-width-pad;
      btn.style.left=xx+'px';btn.style.top=yy+'px';
      const edge=left?xx+width:xx;
      line.setAttribute('d','M'+edge+','+yy+' H'+(edge+(x-edge)*.43)+' L'+x+','+y);
      dot.setAttribute('cx',x);dot.setAttribute('cy',y);
    }
  }
  return {labels:labelsForView,fit,focus,step,spread:to=>fit(false,to),resize(){if(!state().job){if(near&&state().selected)focus(state().selected,true);else fit(true)}}};
}

// Batch only fixed siblings. Each part and each pivot remains a separate raycast target.
export function batchMeshes(T,parent){
  const bins=new Map();
  for(const o of parent.children.slice()){
    if(o.isGroup){batchMeshes(T,o);continue}
    if(!o.isMesh||o.userData.moves||o.material.map||o.material.opacity!==1)continue;
    const key=[o.userData.c,o.material.side,o.material.metalness,o.material.roughness].join('/');
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(o);
  }
  for(const list of bins.values()){
    if(list.length<3)continue;
    const geo=new T.BufferGeometry(),count=list.reduce((sum,m)=>sum+m.geometry.attributes.position.count,0);
    const p=new Float32Array(3*count),n=new Float32Array(3*count),idx=[];
    let offset=0;
    for(const m of list){
      m.updateMatrix();
      const g=m.geometry,position=g.getAttribute('position').clone().applyMatrix4(m.matrix);
      const normal=g.getAttribute('normal').clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(m.matrix));
      p.set(position.array,offset*3);n.set(normal.array,offset*3);
      if(g.index){for(const i of g.index.array)idx.push(i+offset)}
      else{for(let j=0;j<position.count;j++)idx.push(offset+j)}
      offset+=position.count;parent.remove(m);
    }
    geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(n,3));
    geo.setIndex(idx);geo.computeBoundingSphere();
    const obj=new T.Mesh(geo,list[0].material);
    obj.userData.c=list[0].userData.c;obj.receiveShadow=obj.castShadow=true;parent.add(obj);
  }
}
