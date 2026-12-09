/* ===== Sound effects and music (added v13.10). Every sound is made live by code with the Web Audio API: no audio files.
   Off by default; the speaker button in the corner turns effects and music on, and the choice is saved on this device. ===== */
(function(){
"use strict";
const G={"pfx": "dropin", "font": "\"Barlow\",system-ui,sans-serif", "bg": "#0b3f8f", "fg": "#fff", "edge": "#062a66", "accent": "#ffd53d", "skipTap": ".egg-crate,.fn-jump", "songs": {"lobby": "fnMenu", "match": "fn", "og": "fnOGm", "endless": "fnOG", "climb0": "fnStorm0", "climb1": "fnStorm1", "climb2": "fnStorm2", "climb3": "fnStorm3", "climb4": "fnStorm4", "climbC1": "fnStormC1", "climbC2": "fnStormC2", "climbC3": "fnStormC3", "climbC4": "fnStormC4"}, "musicBase": "music/", "music": {}};
const noop=()=>{};
const SND={play:noop,music:noop,on:()=>false};window.SND=SND;
const AC=typeof window!=="undefined"&&(window.AudioContext||window.webkitAudioContext);
if(!AC||typeof document==="undefined"||!document.body)return;
const KEY=G.pfx+":sound";
let st={fx:false,mu:false,vol:.8};try{Object.assign(st,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
let NIGHT=0,nightLP,nightVerb;
function setNight(n){NIGHT=n;if(!A||!nightLP)return;const t=A.currentTime;nightLP.frequency.setTargetAtTime(20000*Math.pow(2300/20000,n),t,.4);nightVerb.gain.setTargetAtTime(.5*n,t,.4)}
let A=null,master,sfxBus,musRoot,musBus,noiseBuf,dry,wet,retroOn=false,holdUntil=0;
function setRetro(on){retroOn=on;if(!A)return;const t=A.currentTime;dry.gain.setTargetAtTime(on?0:1,t,.03);wet.gain.setTargetAtTime(on?1:0,t,.03)}
function ctx(){
  if(A)return A;
  try{A=new AC({latencyHint:"playback"})}catch(e){A=new AC()}
  master=A.createGain();master.gain.value=.9*st.vol;
  const comp=A.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4;comp.connect(A.destination);
  // retro mode: the same sounds through a crunchy 4-bit, small-speaker filter
  dry=A.createGain();wet=A.createGain();wet.gain.value=0;master.connect(dry);dry.connect(comp);
  const crush=A.createWaveShaper(),c=new Float32Array(4096);for(let i=0;i<c.length;i++){const x=i/(c.length-1)*2-1,y=Math.tanh(x*1.5);c[i]=Math.round(y*28)/28}crush.curve=c;
  const lp=A.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3800;const hp=A.createBiquadFilter();hp.type="highpass";hp.frequency.value=180;
  const pre=A.createGain();pre.gain.value=4;const post=A.createGain();post.gain.value=.3;master.connect(pre);pre.connect(crush);crush.connect(lp);lp.connect(hp);hp.connect(post);post.connect(wet);wet.connect(comp);setRetro(retroOn);
  sfxBus=A.createGain();sfxBus.gain.value=.7;sfxBus.connect(master);
  musRoot=A.createGain();musRoot.gain.value=.27;musBus=musRoot;
  // night versions of the songs: darker, softer drums, a little slower, more echo and a few twinkles, following the sky
  nightLP=A.createBiquadFilter();nightLP.type="lowpass";nightLP.Q.value=.5;nightLP.frequency.value=20000;musRoot.connect(nightLP);nightLP.connect(master);
  {const len=A.sampleRate*2.6,b=A.createBuffer(2,len,A.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.5)}
   const cv=A.createConvolver();cv.buffer=b;nightVerb=A.createGain();nightVerb.gain.value=0;musRoot.connect(nightVerb);nightVerb.connect(cv);cv.connect(master)}
  noiseBuf=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  return A;
}
const hz=n=>440*Math.pow(2,(n-69)/12);
function pulse(d){pulse.c=pulse.c||{};if(pulse.c[d])return pulse.c[d];const N=32,re=new Float32Array(N),im=new Float32Array(N);for(let k=1;k<N;k++){re[k]=Math.sin(2*Math.PI*k*d)/(k*Math.PI);im[k]=(1-Math.cos(2*Math.PI*k*d))/(k*Math.PI)}return pulse.c[d]=ctx().createPeriodicWave(re,im)}
function tone({t=0,n,f,type="square",dur=.12,vol=.3,slide,bus=sfxBus,detune=0,att=.005,cut}){
  const a=ctx(),s=a.currentTime+t,o=a.createOscillator(),g=a.createGain();
  if(type.startsWith("pulse"))o.setPeriodicWave(pulse(type==="pulse"?.25:.125));else o.type=type;o.frequency.setValueAtTime(f||hz(n),s);o.detune.value=detune;
  if(slide)o.frequency.exponentialRampToValueAtTime(slide,s+dur);
  g.gain.setValueAtTime(0.0001,s);g.gain.exponentialRampToValueAtTime(vol,s+att);g.gain.exponentialRampToValueAtTime(0.0001,s+dur);
  let last=o; o.connect(g);
  if(cut){const fl=a.createBiquadFilter();fl.type="lowpass";fl.frequency.value=cut;g.connect(fl);last=fl}else last=g;
  last.connect(bus);o.start(s);o.stop(s+dur+.05);
}
function noise({t=0,dur=.1,vol=.25,type="highpass",freq=6000,sweep,bus=sfxBus,q=1}){if(bus!==sfxBus&&bus!==verb.n)vol*=1-.55*NIGHT;
  const a=ctx(),s=a.currentTime+t,src=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();
  src.buffer=noiseBuf;src.loop=true;fl.type=type;fl.frequency.setValueAtTime(freq,s);fl.Q.value=q;
  if(sweep)fl.frequency.exponentialRampToValueAtTime(sweep,s+dur);
  g.gain.setValueAtTime(0.0001,s);g.gain.linearRampToValueAtTime(vol,s+.002);g.gain.exponentialRampToValueAtTime(0.0001,s+dur);
  src.connect(fl);fl.connect(g);g.connect(bus);src.start(s,Math.random()*.8);src.stop(s+dur+.05);
}
function verb(){const a=ctx();if(verb.n)return verb.n;const len=a.sampleRate*1.5,b=a.createBuffer(2,len,a.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}
  const cv=a.createConvolver();cv.buffer=b;const g=a.createGain();g.gain.value=.35;cv.connect(g);g.connect(master);
  const send=a.createGain();send.connect(sfxBus);send.connect(cv);return verb.n=send}
function brass({t=0,n,dur=.4,vol=.12,bus}){const a=ctx(),s=a.currentTime+t,out=bus||verb(),fl=a.createBiquadFilter(),g=a.createGain();
  fl.type="lowpass";fl.Q.value=2;fl.frequency.setValueAtTime(500,s);fl.frequency.linearRampToValueAtTime(3200,s+.06);fl.frequency.exponentialRampToValueAtTime(1400,s+dur);
  g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(vol,s+.04);g.gain.setValueAtTime(vol,s+dur*.8);g.gain.exponentialRampToValueAtTime(.0001,s+dur+.15);
  const lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=5.5;lg.gain.setValueAtTime(0,s);lg.gain.linearRampToValueAtTime(dur>.35?12:0,s+dur);lfo.connect(lg);
  [-9,0,9].forEach(dt=>{const o=a.createOscillator();o.type="sawtooth";o.frequency.value=hz(n);o.detune.value=dt;lg.connect(o.detune);o.connect(fl);o.start(s);o.stop(s+dur+.2)});
  lfo.start(s);lfo.stop(s+dur+.2);fl.connect(g);g.connect(out)}
function boom(t=0,vol=.5){tone({t,f:110,slide:48,type:"sine",dur:.7,vol,bus:verb()});noise({t,dur:.25,vol:.12,type:"lowpass",freq:300,bus:verb()})}
function aah({t=0,ns,dur=1,vol=.06}){const a=ctx(),s=a.currentTime+t,g=a.createGain(),out=verb();
  g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(vol,s+dur*.4);g.gain.exponentialRampToValueAtTime(.0001,s+dur);
  const f1=a.createBiquadFilter();f1.type="bandpass";f1.frequency.value=750;f1.Q.value=5;const f2=a.createBiquadFilter();f2.type="bandpass";f2.frequency.value=1150;f2.Q.value=7;f1.connect(g);f2.connect(g);
  ns.forEach((n,k)=>[-6,6].forEach(dt=>{const o=a.createOscillator();o.type="sawtooth";o.frequency.value=hz(n);o.detune.value=dt+k;o.connect(f1);o.connect(f2);o.start(s);o.stop(s+dur+.05)}));
  g.connect(out)}
function fadeBus(start,len){const a=ctx(),g=a.createGain(),s0=a.currentTime;g.gain.setValueAtTime(1,s0+start);g.gain.linearRampToValueAtTime(.0001,s0+start+len);g.connect(verb());return g}
function pluck(t,n,vol=.14,dur=.3){tone({t,n,type:"triangle",dur,vol,att:.002,cut:2200,bus:verb()});tone({t,n:n+12,type:"sine",dur:dur*.4,vol:vol*.3,att:.002,bus:verb()})}
function mallet(t,n,vol=.14){tone({t,n,type:"sine",dur:.45,vol,att:.002,bus:verb()});tone({t,f:hz(n)*4,type:"sine",dur:.06,vol:vol*.35,att:.001})}
function glock(t,n,vol=.1){tone({t,n,type:"sine",dur:1.1,vol,att:.002,bus:verb()});tone({t,f:hz(n)*2.76,type:"sine",dur:.3,vol:vol*.25,att:.001,bus:verb()})}
function flute({t=0,n,dur=.3,vol=.08}){const a=ctx(),s0=a.currentTime+t,o=a.createOscillator(),g=a.createGain(),l=a.createOscillator(),lg=a.createGain();
  o.type="sine";o.frequency.value=hz(n);l.frequency.value=5.2;lg.gain.setValueAtTime(0,s0);lg.gain.linearRampToValueAtTime(dur>.3?10:3,s0+dur);l.connect(lg);lg.connect(o.detune);
  g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(vol,s0+.05);g.gain.setValueAtTime(vol,s0+dur*.8);g.gain.exponentialRampToValueAtTime(.0001,s0+dur+.1);
  o.connect(g);g.connect(verb());o.start(s0);l.start(s0);o.stop(s0+dur+.15);l.stop(s0+dur+.15);noise({t,dur:.06,vol:vol*.4,type:"bandpass",freq:hz(n)*2,q:3,bus:verb()})}
function horn({t=0,n,dur=.4,vol=.1}){const a=ctx(),s0=a.currentTime+t,fl=a.createBiquadFilter(),g=a.createGain();
  fl.type="lowpass";fl.Q.value=.7;fl.frequency.setValueAtTime(400,s0);fl.frequency.linearRampToValueAtTime(1500,s0+.08);fl.frequency.exponentialRampToValueAtTime(900,s0+dur);
  g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(vol,s0+.07);g.gain.setValueAtTime(vol,s0+dur*.85);g.gain.exponentialRampToValueAtTime(.0001,s0+dur+.2);
  [-5,5].forEach(dt=>{const o=a.createOscillator();o.type="sawtooth";o.frequency.value=hz(n);o.detune.value=dt;o.connect(fl);o.start(s0);o.stop(s0+dur+.25)});
  const o2=a.createOscillator();o2.type="triangle";o2.frequency.value=hz(n);o2.connect(fl);o2.start(s0);o2.stop(s0+dur+.25);fl.connect(g);g.connect(verb())}
function strings({t=0,ns,dur=1,vol=.03}){ns.forEach((n,k)=>[-10,10].forEach(dt=>tone({t,n,type:"sawtooth",dur,vol,att:.25,cut:1800,detune:dt+k*2,bus:verb()})))}
function swell(t,dur,vol=.12){const a=ctx(),s0=a.currentTime+t,src=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();src.buffer=noiseBuf;src.loop=true;fl.type="highpass";fl.frequency.value=5000;
  g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(vol,s0+dur);g.gain.exponentialRampToValueAtTime(.0001,s0+dur+.8);src.connect(fl);fl.connect(g);g.connect(verb());src.start(s0);src.stop(s0+dur+.9)}
function roll(t,dur,vol=.35){for(let k=0;k*.05<dur;k++)tone({t:t+k*.05,f:98,slide:80,type:"sine",dur:.12,vol:vol*(.3+.7*k*.05/dur),att:.003})}
function harp(t,ns,gap=.035,vol=.1){ns.forEach((n,i)=>pluck(t+i*gap,n,vol,.6))}
function wub(t,n,{vol=.14,dur=.22,peak=1400,type="sawtooth",slide}={}){const a=ctx(),s0=a.currentTime+t,o=a.createOscillator(),fl=a.createBiquadFilter(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(hz(n),s0);if(slide)o.frequency.exponentialRampToValueAtTime(hz(slide),s0+dur);
  fl.type="lowpass";fl.Q.value=7;fl.frequency.setValueAtTime(180,s0);fl.frequency.linearRampToValueAtTime(peak,s0+Math.min(.07,dur*.4));fl.frequency.exponentialRampToValueAtTime(200,s0+dur);
  g.gain.setValueAtTime(.0001,s0);g.gain.linearRampToValueAtTime(vol,s0+.004);g.gain.setValueAtTime(vol,s0+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,s0+dur);o.connect(fl);fl.connect(g);g.connect(sfxBus);o.start(s0);o.stop(s0+dur+.05)}
function stab(t,ns,vol=.05,dur=.16){ns.forEach(n=>{brass({t,n,dur,vol});tone({t,n:n+12,type:"sawtooth",dur:dur*.8,vol:vol*.35,cut:3200,bus:verb()})})}
function snare(t,vol=.2){noise({t,dur:.13,vol,type:"bandpass",freq:1900,q:.9,bus:verb()});tone({t,f:220,slide:150,type:"triangle",dur:.07,vol:vol*.8})}
function riser(t,dur,vol=.12){const a=ctx(),s0=a.currentTime+t,src=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();src.buffer=noiseBuf;src.loop=true;fl.type="bandpass";fl.Q.value=3;fl.frequency.setValueAtTime(300,s0);fl.frequency.exponentialRampToValueAtTime(7000,s0+dur);
  g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(vol,s0+dur);g.gain.exponentialRampToValueAtTime(.0001,s0+dur+.05);src.connect(fl);fl.connect(g);g.connect(sfxBus);src.start(s0);src.stop(s0+dur+.1)}
const D={
  tap(){mallet(0,84,.12);noise({dur:.015,vol:.08,type:"bandpass",freq:3500,q:5})},
  correct(){glock(0,84,.11);glock(.09,91,.12);pluck(0,60,.12)},
  wrong(){pluck(0,50,.2,.4);pluck(.16,46,.2,.5);boom(0,.25);horn({t:.05,n:50,dur:.4,vol:.06})},
  achievement(){harp(0,[72,76,79,84,88],.05,.08);[88,91,96].forEach((n,i)=>glock(.25+i*.08,n,.08))},
  secret(){const a=ctx();strings({ns:[67,71,74,79],dur:1.4,vol:.022});aah({ns:[71,74,79],dur:1.3,vol:.04});[91,95,98,103,98,103].forEach((n,i)=>glock(.55+i*.07,n,.07))},
  runover(){[67,63,60,55].forEach((n,i)=>pluck(i*.13,n,.16,.35));horn({t:.5,n:43,dur:.8,vol:.07});boom(.5,.3)},
  stormPoke(){tone({f:90,slide:60,type:"sawtooth",dur:.3,vol:.08,cut:400});noise({dur:.3,vol:.15,type:"bandpass",freq:300,sweep:1200,q:2,bus:verb()});pluck(0,40,.12,.3)},
  stormSurge(){roll(0,.6,.3);strings({t:0,ns:[38,45,50,53],dur:1.4,vol:.03});noise({t:.6,dur:1.4,vol:.3,type:"lowpass",freq:1500,sweep:120,bus:verb()});boom(.6,.6);horn({t:.6,n:38,dur:1,vol:.08})},
  driver(){[0,.2].forEach(t=>[349,440].forEach(f=>tone({t,f,type:"sawtooth",dur:.14,vol:.05,cut:900})));[[.5,76],[.62,79],[.74,84]].forEach(([t,n])=>flute({t,n,dur:.12,vol:.07}));glock(.9,91,.08)},
  perfect(){riser(0,.5,.14);snare(.5,.22);boom(.5,.45);stab(.5,[67,71,74,79],.05,.5);wub(.5,31,{vol:.18,dur:.5,peak:900});
   [[.95,74,.14],[1.1,79,.14],[1.25,83,.14],[1.4,86,.9]].forEach(([t,n,d])=>{brass({t,n,dur:d,vol:.09});brass({t,n:n-12,dur:d,vol:.05})});
   snare(1.4,.2);boom(1.4,.5);stab(1.4,[67,71,74],.04,.9);[[1.4,31],[1.55,43],[1.7,31]].forEach(([t,n])=>wub(t,n,{vol:.13,dur:.16}));[91,95,98,103].forEach((n,i)=>mallet(1.45+i*.06,n,.08));swell(.9,.5,.08)},
  results(){stab(0,[67,71,74],.04,.14);stab(.2,[65,69,72],.04,.14);wub(.4,41,{vol:.13,dur:.5,peak:800});stab(.4,[62,65,69],.035,.5)},
  perfectDay(){riser(0,.7,.15);[.7,.85,1].forEach((t,i)=>{snare(t,.2);stab(t,[67,71,74].map(n=>n+i*2),.045,.12)});boom(1.15,.6);stab(1.15,[67,71,74,79],.055,.7);wub(1.15,31,{vol:.18,dur:.6,peak:900});
   [[1.6,74,.14],[1.75,79,.14],[1.9,83,.14],[2.05,86,.14],[2.2,84,.14],[2.35,86,.14],[2.5,91,1.2]].forEach(([t,n,d])=>{brass({t,n,dur:d,vol:.09});brass({t,n:n-12,dur:d,vol:.05})});
   snare(2.5,.22);boom(2.5,.6);stab(2.5,[67,71,74,79],.045,1.2);aah({t:2.5,ns:[79,83,86],dur:1.8,vol:.04});for(let i=0;i<8;i++)mallet(2.55+i*.07,[91,95,98,103][i%4],.07);swell(2,.5,.1)},
  copied(){stab(0,[79,83],.025,.06);mallet(.05,91,.1)},
  skydiveLong(){noise({dur:1.05,vol:.05,type:"bandpass",freq:300,sweep:1400,q:.8});noise({dur:1.05,vol:.22,type:"bandpass",freq:500,sweep:1600,q:.6});
   noise({t:.95,dur:.12,vol:.35,type:"bandpass",freq:900,q:1.5});tone({t:.95,f:140,slide:70,type:"sine",dur:.25,vol:.35});noise({t:1,dur:.55,vol:.08,type:"bandpass",freq:700,sweep:300,q:.8});
   noise({t:1.55,dur:.1,vol:.25,type:"lowpass",freq:500});tone({t:1.6,n:88,type:"sine",dur:.3,vol:.1,bus:verb()})},
  streak(){noise({dur:.12,vol:.12,type:"bandpass",freq:2000,sweep:6000,q:2});[79,84,88].forEach((n,i)=>tone({t:.05+i*.05,n,type:"sawtooth",dur:.2,vol:.07,cut:5000,bus:verb()}));tone({t:.2,n:96,type:"sine",dur:.5,vol:.1,bus:verb()})},
  streakBig(){noise({dur:.3,vol:.15,type:"bandpass",freq:400,sweep:8000,q:3,bus:verb()});boom(.25,.4);[[.25,72],[.35,76],[.45,79],[.55,84]].forEach(([t,n])=>brass({t,n,dur:.3,vol:.08}));tone({t:.55,n:96,type:"sine",dur:.8,vol:.1,bus:verb()})},
  xp(){for(let k=0;k<16;k++)tone({t:k*.05,n:72+k,type:"square",dur:.04,vol:.04,cut:3500});tone({t:.82,n:91,type:"sine",dur:.4,vol:.12,bus:verb()})},
  where(){noise({dur:.4,vol:.18,type:"bandpass",freq:2500,sweep:400,q:1.5});boom(.38,.25);tone({t:.4,f:1760,type:"sine",dur:.35,vol:.12,bus:verb()})},
  hint(){[79,83].forEach((n,i)=>tone({t:i*.08,n,type:"triangle",dur:.3,vol:.1,bus:verb()}))},
  tab(){noise({dur:.12,vol:.15,type:"bandpass",freq:800,sweep:2500,q:1.2});tone({t:.08,f:700,type:"sine",dur:.05,vol:.1})},
  crateFull(){const a=ctx();
   tone({f:620,slide:420,type:"sine",dur:1.1,vol:.07,bus:verb()});tone({f:625,slide:424,type:"sine",dur:1.1,vol:.05,bus:verb()});
   for(let k=0;k<6;k++)noise({t:k*.17,dur:.09,vol:.07,type:"bandpass",freq:900,q:2});
   boom(1.1,.45);noise({t:1.1,dur:.18,vol:.28,type:"lowpass",freq:800});
   noise({t:1.45,dur:.08,vol:.3,type:"bandpass",freq:2500,q:2});noise({t:1.48,dur:.5,vol:.08,type:"highpass",freq:6000,bus:verb()});
   [84,88,91,96].forEach((n,i)=>tone({t:1.5+i*.05,n,type:"sine",dur:.6,vol:.08,bus:verb()}));aah({t:1.45,ns:[72,76,79,84],dur:1.1,vol:.05})},
  mythic(){noise({dur:.5,vol:.15,type:"bandpass",freq:600,sweep:9000,q:4,bus:verb()});boom(.5,.4);[72,76,79,84].forEach(n=>brass({t:.5,n,dur:.8,vol:.05}));[96,100,103,108].forEach((n,i)=>tone({t:.5+i*.04,n,type:"sine",dur:1,vol:.07,bus:verb()}));aah({t:.5,ns:[76,79,84],dur:1.4,vol:.05})},
  party(){const L=6.2,g=fadeBus(4.9,1.3),b=.5; // 120 bpm
   noise({dur:.08,vol:.4,type:"highpass",freq:2000});tone({f:200,slide:1600,type:"sawtooth",dur:.5,vol:.05,cut:4000,bus:g});
   const chords=[[57,60,64,67],[62,66,69,72]],bass=[45,50];
   for(let beat=0;beat<12;beat++){const t=.4+beat*b,c=Math.floor(beat/2)%2;
     tone({t,f:140,slide:45,type:"sine",dur:.25,vol:.5,bus:g});
     noise({t:t+b/2,dur:.16,vol:.1,freq:7000,bus:g});noise({t,dur:.03,vol:.04,freq:9000,bus:g});
     if(beat%2===1)noise({t,dur:.15,vol:.16,type:"bandpass",freq:1500,q:.7,bus:g});
     [0,1,2,3].forEach(k=>tone({t:t+k*b/4,n:bass[c]+(k%2?12:0),type:"sawtooth",dur:.1,vol:.12,cut:1100,bus:g}));
     [.75,.25].forEach(o=>{if(beat%2===(o===.75?0:1))chords[c].forEach((n,k)=>tone({t:t+o*b,n:n+12,type:"sawtooth",dur:.18,vol:.022,cut:3200,detune:k%2?8:-8,bus:g}))});
     noise({t:t+b/4,dur:.03,vol:.06,type:"bandpass",freq:2500,q:3,bus:g});noise({t:t+3*b/4,dur:.03,vol:.06,type:"bandpass",freq:2500,q:3,bus:g});
     if(beat===4||beat===8)tone({t,f:300,slide:1200,type:"sawtooth",dur:b*1.5,vol:.035,cut:3500,bus:g})}},
  next(){noise({dur:.4,vol:.24,type:"bandpass",freq:300,sweep:3500,q:1.5});noise({t:.38,dur:.03,vol:.25,type:"bandpass",freq:2200,q:3});tone({t:.38,f:700,slide:1000,type:"sine",dur:.06,vol:.12})},
};
// Drop-In timing-matched versions
D.skydive=short=>{const k=short?.6:1;[0,.24].forEach(t=>[349,440].forEach(f=>[-8,8].forEach(dt=>tone({t:t*k,f,type:"sawtooth",dur:.17,vol:.075,cut:1500,detune:dt}))));noise({dur:1.05*k,vol:.05,type:"bandpass",freq:300,sweep:1400,q:.8});noise({t:.15*k,dur:.9*k,vol:.2,type:"bandpass",freq:500,sweep:1600,q:.6});
  noise({t:.95*k,dur:.12,vol:.35,type:"bandpass",freq:900,q:1.5});tone({t:.95*k,f:140,slide:70,type:"sine",dur:.25,vol:.35});noise({t:1*k,dur:.55*k,vol:.08,type:"bandpass",freq:700,sweep:300,q:.8});
  noise({t:1.55*k,dur:.1,vol:.25,type:"lowpass",freq:500});tone({t:1.6*k,n:88,type:"sine",dur:.3,vol:.1,bus:verb()})};
D.crateFall=()=>{tone({f:620,slide:420,type:"sine",dur:1.1,vol:.04,bus:verb()});for(let k=0;k<6;k++)noise({t:k*.17,dur:.09,vol:.04,type:"bandpass",freq:900,q:2})};
D.crate=()=>{boom(0,.45);noise({dur:.18,vol:.28,type:"lowpass",freq:800});noise({t:.3,dur:.08,vol:.3,type:"bandpass",freq:2500,q:2});noise({t:.33,dur:.5,vol:.08,type:"highpass",freq:6000,bus:verb()});
  [84,88,91,96].forEach((n,i)=>tone({t:.35+i*.05,n,type:"sine",dur:.6,vol:.08,bus:verb()}));aah({t:.3,ns:[72,76,79,84],dur:1.1,vol:.05})};
D.titleTap=lvl=>{const n=[67,71,74,79,84][Math.max(1,Math.min(5,lvl))-1];
  noise({dur:.15,vol:.12,type:"bandpass",freq:1000,sweep:5000,q:2});tone({t:.05,n,type:"sawtooth",dur:.25,vol:.08,cut:4000,bus:verb()});tone({t:.05,n:n+12,type:"sine",dur:.35,vol:.08,bus:verb()});if(lvl>=5)D.mythic()};

// sky events
// Drop-In's falling star: a whoosh, a sparkle and a soft impact
D.meteor=()=>{noise({dur:.55,vol:.13,type:"bandpass",freq:5200,sweep:700,q:1.1});tone({f:1900,slide:520,type:"sine",dur:.45,vol:.05});glock(.06,96,.08);glock(.14,103,.06);tone({t:.4,f:130,slide:48,type:"sine",dur:.3,vol:.18});noise({t:.4,dur:.18,vol:.08,type:"lowpass",freq:500})};
D.eclipse=()=>{tone({f:110,slide:82,type:"triangle",dur:2.2,vol:.16,att:.6});tone({f:165,slide:123,type:"sine",dur:2.2,vol:.1,att:.8});[0,.5,1,1.5].forEach((t,k)=>tone({t:.3+t,n:84-k*3,type:"sine",dur:.6,vol:.05}))};
// things drifting across the sky
D.chomp=()=>{noise({dur:.06,vol:.3,type:"bandpass",freq:900,q:3});noise({t:.09,dur:.05,vol:.22,type:"bandpass",freq:700,q:3})};
D.peel=(n=1)=>{noise({dur:.18,vol:.18,type:"bandpass",freq:2200+n*300,sweep:1200,q:2});tone({t:.02,f:400+n*80,slide:900+n*80,type:"triangle",dur:.12,vol:.06})};
D.slip=()=>{tone({f:900,slide:180,type:"triangle",dur:.45,vol:.14});noise({t:.42,dur:.12,vol:.25,type:"lowpass",freq:500})};
D.squeak=(n=1)=>{const f=700+n*90;tone({f,slide:f*1.6,type:"square",dur:.09,vol:.08,cut:3000});tone({t:.09,f:f*1.6,slide:f*1.1,type:"square",dur:.1,vol:.07,cut:3000})};
D.layer=(n=1)=>{noise({dur:.05,vol:.22,type:"lowpass",freq:700});tone({f:180+n*22,type:"triangle",dur:.09,vol:.14})};
D.topple=()=>{[0,.08,.16,.26,.36].forEach((t,k)=>noise({t,dur:.08,vol:.25-k*.03,type:"lowpass",freq:600-k*60}));tone({f:420,slide:90,type:"square",dur:.6,vol:.07,cut:1500})};
// collection: the Locker
D.tierUp=()=>{tone({f:520,slide:880,type:"sawtooth",dur:.12,vol:.06,cut:2600});tone({t:.1,f:1320,type:"triangle",dur:.18,vol:.07});noise({dur:.05,vol:.08,type:"highpass",freq:6000})};
D.rarityUp=(r=1)=>{const b=[0,60,64,67,72][r]||64;noise({dur:.5,vol:.07,type:"bandpass",freq:1200,sweep:6000,q:1.5});[0,4,7,12].forEach((k,i)=>tone({t:.18+i*.07,n:b+k,type:"triangle",dur:.35,vol:.08}));tone({t:.46,n:b+19,type:"sine",dur:.6,vol:.06})};
D.newYear=()=>{const N=[[0,67,.1],[.12,67,.1],[.24,67,.1],[.36,72,.5],[.9,76,.18],[1.1,74,.18],[1.3,72,.18],[1.5,79,.6],[2.15,77,.14],[2.3,76,.14],[2.45,74,.14],[2.6,79,1.3]];
 N.forEach(([t,n,d])=>{brass({t,n,dur:d,vol:.07});tone({t,n:n-12,type:"sawtooth",dur:d,vol:.035,cut:1800})});
 [[0,48],[.36,48],[.9,53],[1.5,55],[2.6,48]].forEach(([t,n])=>tone({t,n,type:"sawtooth",dur:.5,vol:.06,cut:600}));
 [60,64,67,72].forEach((n,i)=>tone({t:2.6+i*.02,n,type:"sawtooth",dur:1.4,vol:.035,cut:2400,att:.05}));
 [0,.36,.9,1.5,2.6].forEach(t=>tone({t,f:150,slide:45,type:"sine",dur:.25,vol:.4}));[2.6,2.9,3.15,3.4].forEach(t=>noise({t,dur:.4,vol:.05,type:"bandpass",freq:5000,sweep:2000,q:1}))};
D.nyPop=()=>{tone({f:120,slide:40,type:"sine",dur:.3,vol:.25});noise({dur:.08,vol:.12,type:"bandpass",freq:900,q:.8});for(let i=0;i<6;i++)noise({t:.15+i*.05+Math.random()*.03,dur:.03,vol:.05,type:"highpass",freq:6000})};
D.maxTier=()=>{[[60,0],[64,.12],[67,.24],[72,.36]].forEach(([n,t])=>{tone({t,n,type:"sawtooth",dur:.16,vol:.06,cut:3000});tone({t,n:n-12,type:"square",dur:.16,vol:.04,cut:1500})});
  [72,76,79,84].forEach(n=>tone({t:.5,n,type:"sawtooth",dur:.9,vol:.045,att:.02,cut:3500}));tone({t:.5,f:65,slide:40,type:"sine",dur:.5,vol:.3});noise({t:.5,dur:.6,vol:.08,type:"highpass",freq:5000})};
D.busHorn=()=>{[0,.26].forEach(t=>[349,440].forEach(f=>[-8,8].forEach(dt=>tone({t,f,type:"sawtooth",dur:.2,vol:.06,cut:1300,detune:dt,bus:verb()}))));noise({t:.1,dur:1.4,vol:.05,type:"bandpass",freq:500,sweep:900,q:.7})};

/* ---- music: a small step sequencer that plans a little ahead, and skips late notes rather than cramming them in ---- */






/* climb songs start */
/* harder-mode music: one song builder, five intensity levels (0 = the mode screen, 4 = the final stage). All made live by code. */
function climbSong(o){return {bpm:o.bpm,steps:64,play(i,t){
 const bar=Math.floor(i/16),s=i%16,c=o.ch[bar],L=o.lvl,r=c[0],sq=o.sq,B=musBus;
 if(o.calm){if(s===0)c.forEach((n,k)=>tone({t:t+k*.03,n,type:"triangle",dur:3.2,vol:.03,att:.5,bus:B}));
  if(s===0||s===8)tone({t,n:r-12,type:"sine",dur:1.4,vol:.06,att:.05,bus:B});
  if(s%4===2)tone({t,n:c[(s/4|0)%3]+12,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const m=o.lead[bar];if(m)m.forEach(([q,n,d])=>{if(q===s)tone({t,n:n-12,type:sq?"triangle":"sine",dur:(d||1)*.3+.25,vol:.045,att:.04,bus:B})});
  if(s===0&&bar%2===0)noise({t,dur:2.2,vol:.012,type:"bandpass",freq:900,q:.4,bus:B});return}
 const kick=L===0?(s===0||s===10):L===1?(s%8===0||s===10):(s%4===0||(L>=3&&s===14)||(L>=4&&s===7));
 if(kick)tone({t,f:sq?140:165,slide:42,type:"sine",dur:.22,vol:sq?.42:.55,bus:B});
 if(L>=1&&(s===4||s===12))noise({t,dur:.14,vol:sq?.1:.15,type:"bandpass",freq:sq?2400:1500,q:.8,bus:B});
 if(L>=3&&(s===15||s===7&&L>=4))noise({t,dur:.05,vol:.05,type:"bandpass",freq:1900,q:.8,bus:B});
 if(L>=3&&bar===3&&s>=12)noise({t,dur:.07,vol:.04+.015*(s-12),type:"bandpass",freq:1600,q:.8,bus:B});
 if(L===0?s%4===2:L===1?s%2===0:true)noise({t,dur:.025,vol:(s%4===2?.045:.022)*(L?1:.7),freq:sq?7000:9000,bus:B});
 if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:sq?"triangle":"sawtooth",dur:L?1.7:2.8,vol:sq?.032:.02,cut:sq?undefined:(1000+L*300),att:L?.08:.3,bus:B}));
 const bp=L===0?(s===0||s===8):L===1?(s%4===0||s===6||s===14):L===2?(s%2===0):true;
 if(bp)tone({t,n:r-12+(L>=2&&s%4===2?12:0),type:sq?"square":"sawtooth",dur:L>=3?.09:L?.18:.6,vol:sq?.045:.07,cut:sq?1000:520,bus:B});
 if(L>=2){const a=[0,1,2,1,2,0,1,2][s%8];tone({t,n:c[a]+(L>=4?24:12),type:"square",dur:.07,vol:sq?.022:.02,cut:3200,bus:B})}
 const m=o.lead[bar];
 if(L>=1&&m)m.forEach(([q,n,d])=>{if(q===s){if(sq)tone({t,n,type:"square",dur:(d||1)*.11,vol:.045,cut:4200,bus:B});else brass({t,n,dur:(d||1)*.12,vol:.045,bus:B})}});
 if(L===0&&m&&bar%2===1)m.forEach(([q,n])=>{if(q===s)tone({t,n,type:sq?"triangle":"sine",dur:.55,vol:.04,bus:B})});
 if(o.storm&&s===0&&bar%2===0)noise({t,dur:1.8,vol:.045,type:"bandpass",freq:380,q:.5,bus:B});
 if(L>=4&&bar===3&&(s===0||s===3||s===6))(sq?tone({t,n:c[2]+12,type:"square",dur:.14,vol:.05,bus:B}):brass({t,n:c[2]+12,dur:.15,vol:.05,bus:B}));
}}}
/* climb songs end */
const SONGS={
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC4:{bpm:112,steps:64,play(i,t){
  /* Chapter 4 song: a knightly fanfare over a modern beat. Dm - Bb - F - C */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],c=CH[bar],B=musBus;
  if(s===0||s===7||s===10)tone({t,f:130,slide:42,type:"sine",dur:.24,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.16,vol:.12,type:"bandpass",freq:1400,q:.7,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.03,freq:7600,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.015,n,type:"sawtooth",dur:2,vol:.018,att:.2,cut:900,bus:B}));
  tone({t,n:c[0]-24,type:"triangle",dur:.14,vol:s%4===0?.16:.08,bus:B});
  const M=[[[0,74,2],[2,77],[3,76],[4,74,2],[8,69,3],[12,74],[14,77]],[[0,79,3],[4,77],[6,74],[8,70,4],[14,74]],[[0,77,2],[2,81],[3,79],[4,77,2],[8,72,3],[12,77],[14,79]],[[0,81,3],[4,79],[6,76],[8,79,4],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.14,vol:.05,bus:B});tone({t,n:n-12,type:"triangle",dur:(d||1)*.12,vol:.03,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC3:{bpm:118,steps:64,play(i,t){
  /* Chapter 3 song: bright and bouncy summer pop with a chrome shimmer. C - G - Am - F */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===11)tone({t,f:140,slide:44,type:"sine",dur:.2,vol:.48,bus:B});
  if(s===4||s===12)noise({t,dur:.12,vol:.11,type:"bandpass",freq:1800,q:.8,bus:B});
  if(s%2===1)noise({t,dur:.025,vol:.03,freq:9000,bus:B});
  if(s%4===0)c.forEach((n,k)=>tone({t:t+k*.01,n:n+12,type:"triangle",dur:.32,vol:.025,bus:B}));
  tone({t,n:c[0]-24+(s%4===2?12:0),type:"sine",dur:.16,vol:.12,bus:B});
  if(s%8===6)tone({t,n:c[2]+24,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const M=[[[0,79],[2,76],[4,79],[6,84,2],[10,83],[12,79,3]],[[0,74],[2,79],[4,83,2],[8,81],[10,79],[12,74,3]],[[0,76],[2,81],[4,84,2],[8,83],[10,81],[12,76,2],[14,79]],[[0,77,2],[4,81],[6,84],[8,86,3],[12,84],[14,81]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.12,vol:.04,cut:2600,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.1,vol:.025,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC2:{bpm:124,steps:64,play(i,t){
  /* Chapter 2 song: sunny and splashy, with a little spy swagger. Em - C - G - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:150,slide:42,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.13,vol:.12,type:"bandpass",freq:1600,q:.8,bus:B});noise({t:t+.015,dur:.07,vol:.06,type:"bandpass",freq:2600,q:1,bus:B})}
  if(s%2===0)noise({t,dur:.03,vol:.035,freq:8500,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:"triangle",dur:1.8,vol:.03,att:.06,bus:B}));
  tone({t,n:c[0]-24+[0,0,12,0,7,0,12,7][s%8],type:"sawtooth",dur:.13,vol:.06,cut:520,bus:B});
  if(s%4===2)tone({t,n:c[2]+12,type:"square",dur:.05,vol:.018,cut:3200,bus:B});
  const M=[[[0,76,2],[3,79],[4,83,2],[8,81],[10,79],[12,76,3]],[[0,72],[2,76],[4,79,2],[7,81],[8,79,2],[12,76,2]],[[0,74],[2,79],[4,83,3],[8,86],[10,83],[12,79,2]],[[0,78,2],[4,81],[6,78],[8,74,4],[14,78]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"triangle",dur:(d||1)*.1,vol:.02,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
fnC1:{bpm:118,steps:64,play(i,t){
  /* Chapter 1 song: bright, bouncy, a little nostalgic. D - A - Bm - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[57,61,64],[59,62,66],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8||s===10)tone({t,f:160,slide:44,type:"sine",dur:.22,vol:.5,bus:B});
  if(s===4||s===12){noise({t,dur:.12,vol:.12,type:"bandpass",freq:1400,q:.9,bus:B});noise({t:t+.012,dur:.08,vol:.07,type:"bandpass",freq:2300,q:1,bus:B})}
  if(s%4===2)noise({t,dur:.09,vol:.05,freq:8000,bus:B});else if(s%2===1)noise({t,dur:.02,vol:.02,freq:9000,bus:B});
  if(s===0)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"sawtooth",dur:1.9,vol:.02,cut:1500,att:.08,bus:B}));
  if(s%2===0)tone({t,n:c[0]-12+(s%8===6?12:0),type:"sawtooth",dur:.16,vol:.07,cut:600,bus:B});
  if(s%4===3)tone({t,n:c[1]+12,type:"square",dur:.06,vol:.02,cut:3000,bus:B});
  const M=[[[0,74,2],[2,76],[4,78,2],[8,81,3],[12,78,2]],[[0,76],[2,73],[4,69,2],[8,73],[10,76,3]],[[0,78],[2,81],[4,83,2],[8,81],[10,78],[12,74,2]],[[0,79],[2,78],[4,76],[6,74],[8,76,5]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.13,vol:.045,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.1,vol:.012,cut:4000,bus:B})}})
 }},
 fnStorm0:climbSong({bpm:108,lvl:0,ch:[[52,55,59],[48,52,55],[50,54,57],[47,50,54]],lead:[null,[[0,71],[4,74],[8,76],[12,74]],null,[[0,71],[6,69],[10,67]]]}),
 fnStorm1:climbSong({bpm:122,lvl:1,ch:[[57,60,64],[53,57,60],[55,59,62],[52,55,59]],lead:[[[0,69],[3,72],[6,76],[10,74]],[[0,72],[4,69],[8,65,2]],[[0,71],[3,74],[6,79],[10,76]],[[0,76],[4,74],[8,71,3]]]}),
 fnStorm2:climbSong({bpm:132,lvl:2,ch:[[50,53,57],[46,50,53],[48,52,55],[45,48,52]],lead:[[[0,74],[2,77],[4,81],[8,79],[11,77]],[[0,74],[4,70],[8,72,2]],[[0,76],[2,79],[4,84],[8,81]],[[0,79],[3,76],[6,72],[8,74,3]]]}),
 fnStorm3:climbSong({bpm:144,lvl:3,storm:true,ch:[[48,51,55],[44,48,51],[46,50,53],[43,47,50]],lead:[[[0,72],[2,75],[4,79],[7,77],[10,75]],[[0,72],[3,68],[6,72],[8,75,2]],[[0,74],[2,77],[4,82],[8,79]],[[0,79],[2,74],[4,71],[8,67,3]]]}),
 fnStorm4:climbSong({bpm:156,lvl:4,storm:true,ch:[[54,57,61],[50,54,57],[52,56,59],[49,53,56]],lead:[[[0,78],[2,81],[4,85],[6,83],[8,81],[11,78]],[[0,81],[2,78],[4,74],[8,78,2]],[[0,80],[2,83],[4,88],[8,85]],[[0,85],[2,80],[4,77],[6,73],[8,77,2]]]}),
 fnStormC1:climbSong({bpm:76,lvl:0,calm:true,ch:[[57,60,64],[53,57,60],[55,59,62],[52,55,59]],lead:[[[0,69],[3,72],[6,76],[10,74]],[[0,72],[4,69],[8,65,2]],[[0,71],[3,74],[6,79],[10,76]],[[0,76],[4,74],[8,71,3]]]}),
 fnStormC2:climbSong({bpm:82,lvl:0,calm:true,ch:[[50,53,57],[46,50,53],[48,52,55],[45,48,52]],lead:[[[0,74],[2,77],[4,81],[8,79],[11,77]],[[0,74],[4,70],[8,72,2]],[[0,76],[2,79],[4,84],[8,81]],[[0,79],[3,76],[6,72],[8,74,3]]]}),
 fnStormC3:climbSong({bpm:89,lvl:0,calm:true,storm:true,ch:[[48,51,55],[44,48,51],[46,50,53],[43,47,50]],lead:[[[0,72],[2,75],[4,79],[7,77],[10,75]],[[0,72],[3,68],[6,72],[8,75,2]],[[0,74],[2,77],[4,82],[8,79]],[[0,79],[2,74],[4,71],[8,67,3]]]}),
 fnStormC4:climbSong({bpm:97,lvl:0,calm:true,storm:true,ch:[[54,57,61],[50,54,57],[52,56,59],[49,53,56]],lead:[[[0,78],[2,81],[4,85],[6,83],[8,81],[11,78]],[[0,81],[2,78],[4,74],[8,78,2]],[[0,80],[2,83],[4,88],[8,85]],[[0,85],[2,80],[4,77],[6,73],[8,77,2]]]}),
 fnMenu:{bpm:96,steps:64,play(i,t){ // chill lobby: Fmaj7 Em7 Dm7 Cmaj7, warm keys, laid-back beat
   const bar=Math.floor(i/16),s=i%16;const ch=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]][bar],r=ch[0];
   if(s===0||s===7)ch.forEach((n,k)=>{tone({t,n:n+12,type:"sine",dur:s?.9:1.4,vol:.045,att:.01,bus:musBus});tone({t,n:n+24,type:"triangle",dur:.25,vol:.012,bus:musBus})});
   if(s===0||s===10)tone({t,n:r-12,type:"sine",dur:.5,vol:.28,bus:musBus});
   if(s===0||s===6||s===10)tone({t,f:120,slide:45,type:"sine",dur:.25,vol:.4,bus:musBus});
   if(s===4||s===12)noise({t,dur:.2,vol:.1,type:"bandpass",freq:1400,q:.7,bus:musBus});
   if(s%2===0)noise({t:t+(s%4===2?.04:0),dur:.03,vol:.035,freq:8000,bus:musBus});
   const mel={1:[[0,76],[3,79],[6,81],[10,79],[12,76]],3:[[0,74],[3,76],[6,79],[8,76],[11,72]]}[bar];
   if(mel)mel.forEach(([q,n])=>{if(q===s)tone({t,n,type:"triangle",dur:.35,vol:.06,bus:musBus})});
 }},
 fn:{bpm:128,steps:64,play(i,t){ // D minor epic lobby: Dm Bb F C, pumping pads, plucky arp, brass stabs
   const bar=Math.floor(i/16),s=i%16,a=A,at=a.currentTime+t;
   const roots=[50,46,53,48],tri=[[62,65,69],[58,62,65],[60,65,69],[60,64,67]][bar],r=roots[bar];
   if(!SONGS.pad){SONGS.pad=a.createGain();SONGS.pad.connect(musBus)}
   const pad=SONGS.pad.gain;
   if(s%4===0){tone({t,f:160,slide:42,type:"sine",dur:.26,vol:.6,bus:musBus});pad.setTargetAtTime(.3,at,.008);pad.setTargetAtTime(1,at+.03,.07)}
   if(s===4||s===12){noise({t,dur:.16,vol:.16,type:"bandpass",freq:1500,q:.7,bus:musBus});noise({t,dur:.08,vol:.08,freq:5000,bus:musBus})}
   if(s%2===1)noise({t,dur:.03,vol:.05,freq:9000,bus:musBus});
   if(s===0)tri.forEach((n,k)=>[-8,8].forEach(dt=>tone({t,n,type:"sawtooth",dur:1.8,vol:.03,cut:1600,att:.2,detune:dt+k,bus:SONGS.pad})));
   if(s%2===0)tone({t,n:r-24,type:"sine",dur:.2,vol:.3,bus:SONGS.pad});
   const arp=[0,1,2,1,2,0,1,2,0,2,1,2,0,1,2,1];tone({t,n:tri[arp[s]]+12,type:"square",dur:.09,vol:.035,cut:2600,bus:musBus});
   if(s===0||(s===10&&bar%2===1))brass({t,n:tri[2]+(s?2:0),dur:s?.18:.3,vol:.05,bus:musBus});
   const hook=[[0,74],[2,77],[4,81],[7,79],[8,77],[11,74],[12,76]];
   if(bar===3)hook.forEach(([q,n])=>{if(q===s)brass({t,n,dur:.16,vol:.04,bus:musBus})});
 }},
 fnOGm:{bpm:128,steps:64,play(i,t){ // Match OG-style: faster, driving version of the OG lobby feel (Dm Bb C A)
   const bar=Math.floor(i/16),s=i%16,M=musBus;const roots=[38,46,48,45],r=roots[bar],ch=[[62,65,69],[62,65,70],[64,67,72],[61,64,69]][bar];
   if(s%4===0||s===14)tone({t,f:150,slide:44,type:"sine",dur:.22,vol:.55,bus:M});
   if(s===4||s===12){noise({t,dur:.13,vol:.18,type:"bandpass",freq:1900,q:.9,bus:M});tone({t,f:220,slide:150,type:"triangle",dur:.07,vol:.16,bus:M})}
   noise({t,dur:.025,vol:s%2?.045:.025,freq:9000,bus:M});
   if(s%2===0||s===3||s===11){const a=A,s0=a.currentTime+t,o=a.createOscillator(),fl=a.createBiquadFilter(),g=a.createGain();o.type="sawtooth";o.frequency.value=hz(r-12+(s%4===2?12:0));
     fl.type="lowpass";fl.Q.value=6;fl.frequency.setValueAtTime(200,s0);fl.frequency.linearRampToValueAtTime(1500,s0+.05);fl.frequency.exponentialRampToValueAtTime(250,s0+.15);
     g.gain.setValueAtTime(.0001,s0);g.gain.linearRampToValueAtTime(.14,s0+.004);g.gain.exponentialRampToValueAtTime(.0001,s0+.16);o.connect(fl);fl.connect(g);g.connect(M);o.start(s0);o.stop(s0+.2)}
   if(s===0||s===10)ch.forEach(n=>brass({t,n,dur:.12,vol:.028,bus:M}));
   {const n=[...ch,ch[0]+12][s%4]+12;tone({t,n,type:"sine",dur:.12,vol:.035,att:.002,bus:M})}
   const mel=[[[0,74],[3,77],[6,81],[10,79],[12,77]],[[0,77],[3,74],[6,70],[10,74],[12,77]],[[0,79],[3,76],[6,72],[10,76],[12,79]],[[0,81],[6,85],[10,88]]][bar];
   mel.forEach(([q,n])=>{if(q===s){brass({t,n,dur:.22,vol:.04,bus:M});brass({t,n:n-12,dur:.22,vol:.022,bus:M})}});
   if(bar===3&&s>=12)noise({t,dur:.05,vol:.1,type:"bandpass",freq:1900,q:.9,bus:M});
 }},
 fnOG:{bpm:116,steps:128,play(i,t){ // OG-style lobby: bouncy drums, wobbly synth bass, orchestral stabs, mallet ostinato, horn tune (Gm Eb Bb F)
   const bar=Math.floor(i/16)%4,half=Math.floor(i/64),s=i%16,M=musBus;
   const roots=[43,39,46,41],r=roots[bar],ch=[[67,70,74],[67,70,75],[70,74,77],[69,72,77]][bar];
   if([0,7,8,10].includes(s))tone({t,f:150,slide:44,type:"sine",dur:.24,vol:.55,bus:M});
   if(s===4||s===12){noise({t,dur:.14,vol:.18,type:"bandpass",freq:1900,q:.9,bus:M});tone({t,f:210,slide:150,type:"triangle",dur:.08,vol:.18,bus:M})}
   if(s%2===0)noise({t,dur:.03,vol:.045,freq:8500,bus:M});if(s%4===2)noise({t,dur:.1,vol:.04,freq:7000,bus:M});
   if([0,3,6,8,11,14].includes(s)){const a=A,s0=a.currentTime+t,o=a.createOscillator(),fl=a.createBiquadFilter(),g=a.createGain();o.type="sawtooth";o.frequency.value=hz(r-12+(s===6||s===14?12:0));
     fl.type="lowpass";fl.Q.value=6;fl.frequency.setValueAtTime(200,s0);fl.frequency.linearRampToValueAtTime(1300,s0+.06);fl.frequency.exponentialRampToValueAtTime(250,s0+.2);
     g.gain.setValueAtTime(.0001,s0);g.gain.linearRampToValueAtTime(.16,s0+.004);g.gain.exponentialRampToValueAtTime(.0001,s0+.22);o.connect(fl);fl.connect(g);g.connect(M);o.start(s0);o.stop(s0+.26)}
   if((s===0&&bar%2===0)||(s===6&&bar%2===1)){ch.forEach(n=>brass({t,n,dur:.14,vol:.03,bus:M}));ch.forEach(n=>tone({t,n:n+12,type:"sawtooth",dur:.12,vol:.014,cut:3000,bus:M}))}
   if(s%2===0){const n=[...ch,ch[1]+12,ch[2]+12,ch[1]+12,ch[2],ch[1]][(s/2)%8]+12;tone({t,n,type:"sine",dur:.3,vol:.05,att:.002,bus:M});tone({t,f:hz(n)*4,type:"sine",dur:.05,vol:.012,att:.001,bus:M})}
   if(half===1){const mel=[[67,0,70,74,0,72,70,0],[70,0,67,63,0,67,70,72],[74,0,77,74,72,70,0,69],[72,0,0,69,0,65,0,0]][bar];
     if(s%2===0){const n=mel[s/2];if(n){const len=(mel[s/2+1]===0?2:1)*.26;brass({t,n,dur:len,vol:.045,bus:M});brass({t,n:n-12,dur:len,vol:.025,bus:M})}}}
   if(bar===3&&half===1&&s===12)noise({t,dur:.6,vol:.06,freq:5000,bus:M});
 }},
 mEclipse:{bpm:66,steps:64,play(i,t){ // eclipse: slow and uneasy in D minor, a low drone, a ticking pulse and a falling bell line
   const bar=Math.floor(i/16),s=i%16;const ch=[[50,53,57],[46,50,53],[43,46,50],[45,49,52]][bar];
   if(s===0){tone({t,n:ch[0]-24,type:"sawtooth",dur:3.4,vol:.07,att:.6,cut:420,bus:musBus});ch.forEach((n,k)=>tone({t,n:n+12,type:"sawtooth",dur:3.2,vol:.018,att:.9,cut:900,detune:k*4-4,bus:musBus}))}
   if(s===0||s===3)tone({t,f:70,slide:40,type:"sine",dur:.35,vol:s?.2:.32,bus:musBus});
   if(s%4===2)tone({t,n:86,type:"sine",dur:.05,vol:.02,bus:musBus});
   const bell={0:74,6:73,8:72,12:69}[s];if(bell&&(bar%2===0||s>4))tone({t,n:bell-(bar===3?2:0),type:"sine",dur:1.6,vol:.045,att:.004,bus:musBus});
   if(s===8&&bar%2)noise({t,dur:1.4,vol:.03,type:"bandpass",freq:600,sweep:2400,q:4,bus:musBus});
 }},
 mBlood:{bpm:74,steps:64,play(i,t){ // blood moon: a dark, cinematic event track in E phrygian, with timpani hits, low brass, string tremolo and a choir-like swell
   const bar=Math.floor(i/16),s=i%16;const ch=[[52,55,59],[53,57,60],[52,55,59],[50,53,57]][bar];
   if(s===0)ch.forEach((n,k)=>[-9,9].forEach(dt=>tone({t,n,type:"sawtooth",dur:3.5,vol:.016,att:.35,cut:1500,detune:dt+k*2,bus:musBus})));
   if(s%2===0&&s<14)tone({t,n:ch[s/2%3]+12,type:"sawtooth",dur:.16,vol:.012,att:.01,cut:2400,bus:musBus});
   if(s===0||s===6||s===10){tone({t,f:95,slide:40,type:"sine",dur:.6,vol:s?.32:.45,bus:musBus});noise({t,dur:.2,vol:.1,type:"lowpass",freq:260,bus:musBus})}
   if(s===4||s===12)noise({t,dur:.16,vol:.13,type:"bandpass",freq:900,q:1.1,bus:musBus});
   if(s%2===1)noise({t,dur:.025,vol:.03,freq:8500,bus:musBus});
   if(s===8&&(bar===1||bar===3))[64,65,71].forEach(n=>tone({t,n,type:"sawtooth",dur:1.8,vol:.012,att:.6,cut:1100,detune:n===65?-6:6,bus:musBus}));
   if(bar===3&&s===12)noise({t,dur:.9,vol:.07,type:"bandpass",freq:500,sweep:5000,q:1.4,bus:musBus});
 }},
 mCalm:{bpm:70,steps:64,play(i,t){ // calm moon: soft sine chords, a slow music-box line and a gentle brush, no drums
   const bar=Math.floor(i/16),s=i%16;const ch=[[48,52,55,59],[45,48,52,55],[41,45,48,52],[43,47,50,55]][bar];
   if(s===0)ch.forEach((n,k)=>tone({t:t+k*.04,n:n+12,type:"sine",dur:3,vol:.035,att:.3,bus:musBus}));
   if(s===0||s===8)tone({t,n:ch[0]-12,type:"sine",dur:1.8,vol:.16,att:.05,bus:musBus});
   const box=[[0,76],[3,79],[6,83],[10,79],[13,76]];box.forEach(([q,n])=>{if(q===s)tone({t,n:n-(bar===2?2:0),type:"sine",dur:1,vol:.04,att:.003,bus:musBus})});
   if(s===8)noise({t,dur:.5,vol:.02,type:"bandpass",freq:3500,q:.8,bus:musBus});
 }}
};
let want="lobby",cur=null,timer=null,step=0,nextT=0,src=null;
/* Songs play from small recorded loops of the same code-made music (smoother on slow devices). Until a file has loaded,
   or if it can't load, the song is made live by the sequencer instead. */
// Test switch: the recorded loops are only used with ?music=files in the address; everyone else gets the live code music.
const FILEMODE=false;  // recorded loops are parked on the possible-updates branch
const FILES=FILEMODE?(G.music||{}):{},BUF={},LOADING={};
const decode=ab=>new Promise((res,rej)=>{const p=A.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)});
function load(k){if(!FILES[k]||BUF[k]||LOADING[k])return LOADING[k];
  LOADING[k]=fetch(G.musicBase+k+".mp3").then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(decode).then(b=>{BUF[k]=b;if(cur===k&&!src)startSong(k)}).catch(noop);return LOADING[k]}
function preload(){if(!A)return;const ks=[...new Set(Object.values(G.songs))];ks.sort((a,b)=>(b===G.songs[want])-(a===G.songs[want]));ks.reduce((p,k)=>p.then(()=>load(k)),Promise.resolve())}
function schedule(){const S=SONGS[cur];if(!S)return;const n=window.SKY?SKY.now().night:0;if(Math.abs(n-NIGHT)>.01)setNight(n);const dt=60/(S.bpm*(1-.1*NIGHT))/4,now=A.currentTime;
  if(nextT<now+.02){const skip=Math.ceil((now+.05-nextT)/dt);step=(step+skip)%S.steps;nextT+=skip*dt}
  while(nextT<now+.6){try{S.play(step,nextT-now);if(NIGHT>.05&&step%32===0)tone({t:nextT-now,n:[84,86,88,91,93,96][Math.random()*6|0],type:"sine",dur:1.6,vol:.03*NIGHT,att:.01,bus:musBus})}catch(e){}step=(step+1)%S.steps;nextT+=dt}}
function startSong(k){
  clearInterval(timer);timer=null;if(src){const s=src;src=null;try{s.stop(A.currentTime+1.2)}catch(e){}}
  if(musBus&&musBus!==musRoot){const g=musBus;g.gain.setTargetAtTime(0,A.currentTime,.12);setTimeout(()=>{try{g.disconnect()}catch(e){}},1500)}
  musBus=musRoot;cur=k;delete SONGS.pad;if(!k)return;
  musBus=A.createGain();musBus.gain.setValueAtTime(.0001,A.currentTime);musBus.gain.setTargetAtTime(1,A.currentTime,.2);musBus.connect(musRoot);
  const f=FILES[k],b=BUF[k];
  if(f&&b){src=A.createBufferSource();src.buffer=b;src.loop=true;src.loopStart=f.pad;src.loopEnd=f.pad+f.L;const g=A.createGain();g.gain.value=f.gain;src.connect(g);g.connect(musBus);src.start(A.currentTime+.03,f.pad);return}
  load(k);step=0;nextT=A.currentTime+.12;timer=setInterval(schedule,90)}
// sky events change the menu and summary music: something darker during an eclipse, scarier for a blood moon, calmer for a super or blue moon
function moodSong(w){if(w!=="lobby"&&w!=="endless")return null;if(window.__raining&&SONGS.mRain)return "mRain";const e=window.EV&&EV.today&&EV.today();if(!e)return null;const n=window.SKY?SKY.isNight():false;
  if(!n&&e.solar)return "mEclipse";if(n&&e.lunar==="total")return "mBlood";if(n&&e.lunar)return "mEclipse";if(n&&(e.supermoon||e.blue))return "mCalm";return null}
function applyMusic(){const k=st.mu&&A&&A.state==="running"&&!document.hidden&&Date.now()>=holdUntil?(moodSong(want)||(want==="lobby"&&window.__lobbySong&&SONGS[window.__lobbySong]?window.__lobbySong:null)||G.songs[want]||null):null;if(k!==cur)startSong(k)}
SND.refresh=()=>{if(A)applyMusic()};setInterval(()=>{if(A&&st.mu)applyMusic()},30000);
function wake(){if(!(st.fx||st.mu))return;ctx();if(st.mu)preload();if(A.state!=="running")A.resume().then(applyMusic,noop);else applyMusic()}
SND.on=()=>st.fx;
SND.state=()=>({music:cur,want,audio:A?A.state:"none",file:!!src});
SND.play=(name,...a)=>{if(!st.fx||document.hidden)return;const f=D[name];if(!f)return;ctx();if(A.state!=="running")A.resume().catch(noop);try{f(...a)}catch(e){}};
SND.music=k=>{want=k;if(A)applyMusic()};
SND.hold=ms=>{holdUntil=Date.now()+ms;if(A)applyMusic();setTimeout(()=>{if(A)applyMusic()},ms+50)};
SND.retro=on=>setRetro(!!on);
["pointerdown","touchend","keydown","click"].forEach(ev=>addEventListener(ev,wake,{capture:true,passive:true}));
document.addEventListener("visibilitychange",()=>{if(!A)return;if(document.hidden){applyMusic();A.suspend().catch(noop)}else if(st.fx||st.mu)A.resume().then(applyMusic,noop)});

/* ---- taps on buttons, tabs and links ---- */
document.addEventListener("click",e=>{
  const el=e.target.closest&&e.target.closest("button,summary,a,[role=tab]");if(!el||el.closest("#snd"))return;
  if(el.matches(".opt")||el.closest(G.skipTap))return;
  if(el.matches(".tab")){SND.music("lobby");return SND.play("tab")}
  if(/copy/i.test(el.id||""))return SND.play("copied");
  if(el.matches("summary")&&el.closest("#ach-root"))return SND.play("hint");
  SND.play("tap");
},true);

/* ---- the speaker button and its two switches ---- */
const SPK='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>';
const ICON_ON=SPK+'<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICON_OFF=SPK+'<path d="m16 9 6 6m0-6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const css=document.createElement("style");css.textContent=`
#snd{position:fixed;bottom:calc(14px + env(safe-area-inset-bottom));right:14px;z-index:1003;font:600 14px/1.3 ${G.font}}
#snd-btn{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;cursor:pointer;border:2px solid ${G.edge};background:${G.bg};color:${G.fg};box-shadow:0 3px 0 ${G.edge}}
#snd-btn:focus-visible{outline:3px solid ${G.accent};outline-offset:2px}
#snd-pop{position:absolute;right:0;bottom:52px;min-width:210px;padding:12px 14px;border-radius:12px;background:${G.bg};color:${G.fg};border:2px solid ${G.edge};box-shadow:0 8px 24px rgba(0,0,0,.35)}
#snd-pop[hidden]{display:none}
#snd-pop label{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:6px 0;cursor:pointer}
#snd-pop input{width:20px;height:20px;accent-color:${G.accent};cursor:pointer}
#snd-pop .vol input{width:110px;height:auto}
body.tw-panel #snd{bottom:8px;right:8px}body.tw-panel #snd-btn{width:34px;height:34px}`;
document.head.appendChild(css);
const box=document.createElement("div");box.id="snd";
box.innerHTML=`<button id="snd-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Sound settings"></button>
<div id="snd-pop" hidden><label>Sound effects <input type="checkbox" id="snd-fx"></label><label>Music <input type="checkbox" id="snd-mu"></label><label class="vol">Volume <input type="range" id="snd-vol" min="0" max="1" step="0.05" aria-label="Volume"></label></div>`;
document.body.appendChild(box);
const btn=box.querySelector("#snd-btn"),pop=box.querySelector("#snd-pop"),fx=box.querySelector("#snd-fx"),mu=box.querySelector("#snd-mu"),vol=box.querySelector("#snd-vol");vol.value=st.vol;
vol.oninput=()=>{st.vol=+vol.value;if(master)master.gain.setTargetAtTime(.9*st.vol,A.currentTime,.03)};vol.onchange=()=>{save();SND.play("tap")};
const paint=()=>{fx.checked=st.fx;mu.checked=st.mu;btn.innerHTML=st.fx||st.mu?ICON_ON:ICON_OFF;btn.setAttribute("aria-label","Sound settings: "+(st.fx||st.mu?"on":"off"))};paint();
btn.onclick=()=>{pop.hidden=!pop.hidden;btn.setAttribute("aria-expanded",String(!pop.hidden))};
document.addEventListener("click",e=>{if(!pop.hidden&&!box.contains(e.target)){pop.hidden=true;btn.setAttribute("aria-expanded","false")}});
fx.onchange=()=>{st.fx=fx.checked;save();paint();wake();if(st.fx)SND.play("tap")};
mu.onchange=()=>{st.mu=mu.checked;save();paint();wake();if(A)applyMusic()};

/* ---- hooks into the game ---- */
const allX=qs=>!!qs&&qs.length>0&&qs.every(q=>q&&q.t==="x");
const matchSong=()=>S&&(allX(S.qs)||allX(S.pool))?"og":"match";
const _q=question;question=function(){_q.apply(this,arguments);if(!S||!S.qs)return;SND.music(matchSong());const q=S.qs[S.i];if(S.i>0)SND.play(q&&q.clue?"where":"next");else if(q&&q.clue)setTimeout(()=>SND.play("where"),300)};
const _eq=endlessQ;endlessQ=function(){_eq.apply(this,arguments);if(!S)return;SND.music(matchSong());SND.play(S.cur&&S.cur.clue?"where":"next")};
const _a=answer;answer=function(btn){const q=S&&S.qs&&S.qs[S.i],ok=!!q&&btn.dataset.o===q.a;_a.apply(this,arguments);SND.play(ok?"correct":"wrong")};
const _ea=endlessAnswer;endlessAnswer=function(btn){const ok=!!(S&&S.cur)&&btn.dataset.o===S.cur.a,prev=S?S.streak:0;_ea.apply(this,arguments);
  if(ok){SND.play("correct");const s=S.streak;if(s>0&&s%5===0)setTimeout(()=>SND.play(s===10||s%25===0?"streakBig":"streak"),260)}
  else SND.play(prev>=3?"runover":"wrong")};
const _r=results;results=function(fresh){_r.apply(this,arguments);SND.music("lobby");if(!fresh||!S||!S.qs)return;
  const n=S.marks.filter(Boolean).length,t=S.qs.length,dailyish=S.mode==="main"||S.mode==="daily";
  if(n===t&&t>0){let day=false;try{day=dailyish&&typeof allPerfectToday==="function"&&allPerfectToday()}catch(e){}SND.play(day?"perfectDay":"perfect")}
  else{SND.play("results");setTimeout(()=>SND.play("xp"),700)}};
const _sv=setView;setView=function(){_sv.apply(this,arguments);SND.music("lobby")};
const _ev=endlessView;endlessView=function(){_ev.apply(this,arguments);SND.music("lobby")};
const _ee=endlessEnd;endlessEnd=function(){_ee.apply(this,arguments);SND.music("endless")};

})();
/* answer log: every answer in every mode, kept on this device for future XP */
(()=>{if(typeof answer!=="function"||typeof endlessAnswer!=="function"||typeof dayKey==="undefined")return;const K="dropin:alog";
 const log=(mode,q,ok)=>{if(!q||!q.id)return;try{const L=JSON.parse(localStorage.getItem(K)||"{}");(L[dayKey]=L[dayKey]||[]).push(mode+"|"+q.id+"|"+(ok?1:0));localStorage.setItem(K,JSON.stringify(L))}catch(e){}};
 const modeOf=()=>!S?"?":S.mode==="daily"&&S.t?"daily-"+S.t:S.mode==="season"&&S.title?"topic:"+S.title:S.mode||"?";
 const fa=answer;answer=function(btn){const q=S&&S.qs&&S.qs[S.i],m=modeOf(),ok=!!q&&btn&&btn.dataset.o===q.a;const r=fa.apply(this,arguments);if(q)log(m,q,ok);return r};
 const fe=endlessAnswer;endlessAnswer=function(btn){const q=S&&S.cur,ok=!!q&&btn&&btn.dataset.o===q.a;const r=fe.apply(this,arguments);if(q)log("endless",q,ok);return r};
 const wrap=(o,mode)=>{const w=window[o];if(w&&w.collect&&!w.collect.__l){const f=w.collect;w.collect=function(q){if(!window.__nolog)log(mode,q,true);return f.apply(this,arguments)};w.collect.__l=1}};
 wrap("__locker","crate");wrap("__dex","grass");window.__alog=log;
})();
/* New Year's fireworks: the first time the game is opened on January 1 (local time), once per year. Tap to close. */
(()=>{const C={pfx:"dropin",top:"Happy New Year!",snd:"maxTier",ms:9000,colors:["#ffe14d","#3d8bff","#b04bff","#4ee35a","#ff6b6b","#5fe3ff"],css:`#ny{position:fixed;inset:0;z-index:20000;pointer-events:none;transition:opacity .4s}
#ny.out{opacity:0}#ny canvas{position:absolute;inset:0;width:100%;height:100%}
.ny-t{position:absolute;left:50%;top:22%;transform:translate(-50%,-50%);text-align:center;color:#fff;pointer-events:auto;width:max-content;max-width:94vw;padding:14px 34px 16px;border-radius:18px;background:rgba(8,14,40,.6);animation:nyIn 1s ease-out both;text-shadow:0 2px 10px rgba(0,0,0,.6)}
.ny-x{position:absolute;top:6px;right:8px;border:0;background:none;color:#fff;font-size:18px;cursor:pointer;opacity:.8;padding:4px}.ny-x:hover{opacity:1}
.ny-t span{display:block;white-space:nowrap}.ny-t b{display:block;line-height:1}
@keyframes nyIn{from{opacity:0;transform:translate(-50%,-40%) scale(.9)}to{opacity:1;transform:translate(-50%,-50%)}}
@media (prefers-reduced-motion:reduce){.ny-t{animation:none}}
.ny-t span{font-family:var(--cond);font-weight:800;font-size:34px;text-transform:uppercase;letter-spacing:1px;color:#ffe14d}.ny-t b{font-family:var(--cond);font-weight:800;font-size:76px}`},K=C.pfx+":newyear";
 function show(year){if(document.getElementById("ny"))return;year=year||new Date().getFullYear();
  const RM=matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const o=document.createElement("div");o.id="ny";o.setAttribute("role","dialog");o.setAttribute("aria-label",`Happy New Year ${year}`);
  o.innerHTML=`<canvas aria-hidden="true"></canvas><div class="ny-t"><button class="ny-x" type="button" aria-label="Close">✕</button><span>${C.top}</span><b>${year}</b></div>`;
  const st=document.createElement("style");st.textContent=C.css;o.appendChild(st);document.body.appendChild(o);
  const cv=o.querySelector("canvas"),x=cv.getContext("2d"),dpr=Math.min(2,devicePixelRatio||1);let W,H;
  const size=()=>{W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0)};size();addEventListener("resize",size);
  const cols=C.colors,P=[],R=[];let t0=performance.now(),next=0,raf,done=false;const phone=W<600;
  try{window.SND&&SND.play("newYear")}catch(e){}let lastPop=0;
  function launch(){R.push({x:W*(.15+Math.random()*.7),y:H,vx:(Math.random()-.5)*1.2,vy:-(H*.0105+Math.random()*H*.004),c:cols[Math.random()*cols.length|0],ty:H*(.15+Math.random()*.3)})}
  function burst(r){const now=performance.now();if(now-lastPop>250){lastPop=now;try{window.SND&&SND.play("nyPop")}catch(e){}}const n=phone?46:80,ring=Math.random()<.35;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s=ring?3.2:1+Math.random()*3.4;
   P.push({x:r.x,y:r.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,c:Math.random()<.2?"#fff":r.c})}}
  function frame(now){const el=now-t0;x.globalCompositeOperation="destination-out";x.fillStyle="rgba(0,0,0,.22)";x.fillRect(0,0,W,H);x.globalCompositeOperation="lighter";
   if(el<C.ms&&now>next){launch();if(Math.random()<.4)launch();next=now+380+Math.random()*420}
   for(let i=R.length-1;i>=0;i--){const r=R[i];r.x+=r.vx;r.y+=r.vy;r.vy+=.06;x.fillStyle=r.c;x.fillRect(r.x-1,r.y-1,2.5,5);if(r.vy>=0||r.y<=r.ty){burst(r);R.splice(i,1)}}
   for(let i=P.length-1;i>=0;i--){const p=P[i];p.x+=p.vx;p.y+=p.vy;p.vx*=.985;p.vy=p.vy*.985+.035;p.life-=.012;
    if(p.life<=0){P.splice(i,1);continue}x.globalAlpha=Math.max(0,p.life);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,1.8,0,7);x.fill()}
   x.globalAlpha=1;if(!done&&(el<C.ms||P.length||R.length))raf=requestAnimationFrame(frame)}
  if(!RM)raf=requestAnimationFrame(frame);
  const close=()=>{if(done)return;done=true;cancelAnimationFrame(raf);o.classList.add("out");removeEventListener("resize",size);setTimeout(()=>o.remove(),400)};
  o.querySelector(".ny-x").onclick=close;addEventListener("keydown",function k(e){if(e.key==="Escape"||e.key==="Enter"){close();removeEventListener("keydown",k)}});
  setTimeout(close,RM?6000:C.ms+3000)}
 window.__ny={show};
 const d=new Date();if(d.getMonth()===0&&d.getDate()===1){let last=null;try{last=localStorage.getItem(K)}catch(e){}
  if(last!==String(d.getFullYear())){try{localStorage.setItem(K,String(d.getFullYear()))}catch(e){}setTimeout(()=>show(d.getFullYear()),700)}}
})();
/* Harder-and-harder mode: stages that climb in difficulty, with a health bar that wrong answers chip away at.
   Daily runs use a seed from the date, so everyone gets the same questions and loot that day. */
(()=>{if(typeof Q==="undefined"||typeof withOpts!=="function"||!document.querySelector(".tabs"))return;
 const C={pfx:"dropin",name:"Storm Runners",winWord:"Victory Royale",maxHp:100,maxSh:100,startSh:0,reviveHp:50,
 blurb:"A try-hard run: seven stages, about thirty questions, and every stage hits harder than the last. You land with 100 health and no shield. Wrong answers do damage, and if your health runs out you're eliminated.",
 rules:["Misses do <b>20</b> damage on Uncommon, <b>30</b> Rare, <b>40</b> Legendary and <b>50</b> Mythic, and damage grows every stage (up to double in the Endgame). Shield takes the hit first.","Get <b>3 right in a row</b> to heal 10, and once you're at full health it goes to your shield. In the storm stages there's no time to heal.","The last three stages have a <b>storm clock</b>. Run out of time and it counts as a miss.","After each stage, you can grab one of two loot items. Bandages only heal up to 75 and Small Shields only fill up to 50. Very rarely you'll find a <b>Reboot Card</b>: hold it and it brings you back once with 50 health.","Even at full health and shield, a bad Storm Circle or Endgame can still knock you out.","The further you get, the more XP each answer is worth."],
 stages:[{name:"The Drop",sub:"Land and loot up",n:3,tiers:["e"],mult:1,intro:"Thank the bus driver and jump. Three easy ones to get you on the ground."},
  {name:"Early Game",sub:"First fights",n:4,tiers:["e","m"],mult:1,intro:"You've got your first loot. Time for your first fights."},
  {name:"First Circle",sub:"The storm starts moving",n:4,tiers:["m"],mult:1.15,intro:"The first circle is closing. All Rare questions from here."},
  {name:"Mid Game",sub:"Rotate to the zone",n:5,tiers:["m","h"],mult:1.3,intro:"Rotate and keep your head down. Legendary questions start showing up."},
  {name:"Storm Circles",sub:"The circle closes in",n:5,tiers:["h"],mult:1.5,timer:20,noStreak:true,intro:"The circle is shrinking fast. Every question is Legendary and hits for 60."},
  {name:"Moving Zones",sub:"Nowhere is safe",n:5,tiers:["h","x"],mult:1.7,timer:17,noStreak:true,intro:"The zone won't sit still. Legendary and Mythic questions, and they hit hard."},
  {name:"Endgame",sub:"The last few squads",n:5,tiers:["x"],mult:2,timer:15,noStreak:true,intro:"All Mythic, double damage, 15 seconds each. Win this and it's yours."}],
 dmg:{e:20,m:30,h:40,x:50},streakHeal:{hp:10,over:true},
 streakText:g=>`3 in a row: +${g} heal`,hurtText:d=>`−${d}`,timeoutText:"The storm got you.",reviveText:"Rebooted! You're back in with 50 health.",
 timerText:t=>`Storm clock: ${t} seconds per question. Running out counts as a miss.`,noStreakText:"No more streak heals from here: there's no time to heal in the storm.",
 alive:n=>`${n} left`,
 loot:[{name:"Bandages",desc:"+15 health, up to 75",hp:15,hpCap:75,w:6,icon:`<svg class="cl-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 16.5h7.5a1.5 1.5 0 0 1 0 3H12" fill="#f4ede0" stroke="#5b4a35" stroke-width=".9" stroke-linejoin="round"/><circle cx="10" cy="12" r="7" fill="#f7f1e6" stroke="#5b4a35" stroke-width=".9"/><circle cx="10" cy="12" r="4.4" fill="none" stroke="#d9cdb6" stroke-width="1"/><circle cx="10" cy="12" r="2" fill="#bba98a" stroke="#5b4a35" stroke-width=".8"/><path d="M15.5 17.2v1.6M18 17.2v1.6" stroke="#d9cdb6" stroke-width=".8"/></svg>`},
  {name:"Med Kit",desc:"Full health",full:true,w:2,icon:`<svg class="cl-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6V4.6A1.6 1.6 0 0 1 10.6 3h2.8A1.6 1.6 0 0 1 15 4.6V6" fill="none" stroke="#2a3245" stroke-width="1.4"/><rect x="2.5" y="6" width="19" height="14.5" rx="2.6" fill="#f3f5f8" stroke="#2a3245" stroke-width=".9"/><rect x="2.5" y="6" width="19" height="3" rx="1.2" fill="#d8dde6"/><path d="M10.3 10.5h3.4v2.6h2.6v3.4h-2.6v2.6h-3.4v-2.6H7.7v-3.4h2.6z" fill="#e5383b"/></svg>`},
  {name:"Small Shield Potion",desc:"+25 shield, up to 50",sh:25,shCap:50,w:6,icon:`<svg class="cl-ic" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="clSs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe0ff"/><stop offset="1" stop-color="#1d6fe0"/></linearGradient></defs><path d="M9.4 2.6h5.2l-.3 3.6H9.7z" fill="#cdb38e" stroke="#4a3a28" stroke-width=".8" stroke-linejoin="round"/><rect x="9" y="6" width="6" height="1.4" rx=".5" fill="#d9e1ea" stroke="#3a4a63" stroke-width=".8"/><path d="M9.2 7.4h5.6v1.2c1.9.7 2.8 2 2.8 3.8v6.2a3 3 0 0 1-3 3h-5.2a3 3 0 0 1-3-3v-6.2c0-1.8.9-3.1 2.8-3.8z" fill="#eef6fb" fill-opacity=".85" stroke="#3a4a63" stroke-width=".8"/><path d="M6.6 13.4c1.8-.6 3.6.4 5.4 0s3.8-.6 5.4 0v5.2a3 3 0 0 1-3 3H9.6a3 3 0 0 1-3-3z" fill="url(#clSs)"/><circle cx="9.4" cy="16" r=".7" fill="#dff6ff"/><circle cx="13.6" cy="17.6" r=".6" fill="#dff6ff"/><circle cx="11.4" cy="19.4" r=".55" fill="#dff6ff"/><circle cx="15" cy="15.2" r=".45" fill="#dff6ff"/><path d="M8 10.6v6" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".85"/></svg>`},
  {name:"Shield Potion",desc:"+50 shield",sh:50,w:3,icon:`<svg class="cl-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="7.4" y="1.4" width="9.2" height="3.4" rx="1" fill="#c8955a" stroke="#123068" stroke-width=".9"/><rect x="6.4" y="4.4" width="11.2" height="2.6" rx="1.1" fill="#dfe8f5" stroke="#123068" stroke-width=".9"/><path d="M7.6 7h8.8c3.6 1.5 5.6 4.3 5.6 7.6 0 4.6-4 7.6-10 7.6S2 19.2 2 14.6C2 11.3 4 8.5 7.6 7z" fill="#3a8dff" stroke="#123068" stroke-width=".9"/><path d="M12 10.4l3.6 1.4v2.9c0 2.2-1.6 3.6-3.6 4.3-2-.7-3.6-2.1-3.6-4.3v-2.9z" fill="#bfe0ff"/><path d="M4.6 12.4c.6-1.6 1.6-2.6 2.8-3.2" stroke="#fff" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".8"/></svg>`},
  {name:"Slurp Juice",desc:"+30 health, extra goes to shield",hp:30,over:true,w:3,icon:`<svg class="cl-ic" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="clSl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb6ff"/><stop offset="1" stop-color="#3fe0a8"/></linearGradient></defs><rect x="7" y="2.4" width="10" height="3.4" rx="1" fill="#3a9be8" stroke="#123c6b" stroke-width=".8"/><path d="M7.4 3.6h9.2M7.4 4.7h9.2" stroke="#9fd6ff" stroke-width=".5"/><path d="M7.6 5.8h8.8v1.4l1.4 1.6v10.4a2.8 2.8 0 0 1-2.8 2.8H9a2.8 2.8 0 0 1-2.8-2.8V8.8l1.4-1.6z" fill="#f2f5fb" fill-opacity=".85" stroke="#4a3f7a" stroke-width=".8" stroke-linejoin="round"/><path d="M6.6 11.2c2.2-.8 4.6.6 6.8-.2s2.8-.6 3.8-.2v8.4a2.4 2.4 0 0 1-2.4 2.4H9a2.4 2.4 0 0 1-2.4-2.4z" fill="url(#clSl)"/><path d="M9.4 17.6c-.6-1.6.8-3 2.2-2.4 1.2.5.8 2.2-.4 2" fill="none" stroke="#d6f5ff" stroke-width=".9" stroke-linecap="round"/><path d="M12.6 14.4c.8-.6 2-.4 2.2.6" fill="none" stroke="#d6f5ff" stroke-width=".8" stroke-linecap="round"/><circle cx="14.6" cy="18.4" r=".6" fill="#e6fff6"/><circle cx="8.6" cy="13.6" r=".5" fill="#e6fff6"/><circle cx="15.4" cy="13" r=".45" fill="#e6fff6"/><path d="M8 8.6v2" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".9"/></svg>`},
  {name:"Chug Jug",desc:"Full health and shield",full:true,fullSh:true,w:1,icon:`<svg class="cl-ic" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="clCj" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fe2ff"/><stop offset="1" stop-color="#46e6a6"/></linearGradient><linearGradient id="clCm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d97a8"/><stop offset=".35" stop-color="#d5dbe4"/><stop offset="1" stop-color="#97a1b2"/></linearGradient><linearGradient id="clCb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1f56c4"/><stop offset=".4" stop-color="#3f86f0"/><stop offset="1" stop-color="#2160cc"/></linearGradient></defs><path d="M6 6.6C4.9 9 4.5 11 4.5 13s.4 4 1.5 6.4h12c1.1-2.4 1.5-4.4 1.5-6.4s-.4-4-1.5-6.4z" fill="url(#clCj)" stroke="#34405a" stroke-width=".6"/><path d="M7 8.6c-.6 1.4-.8 2.6-.8 3.6M7 15c-.4.9-.5 1.7-.5 2.4" stroke="#eafeff" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".9"/><path d="M10.9 6.8h2.2v12.4h-2.2z" fill="url(#clCm)" stroke="#5a6478" stroke-width=".4"/><path d="M5.7 6.4h12.6l.5 1.6H5.2z" fill="url(#clCm)" stroke="#5a6478" stroke-width=".5"/><path d="M4.6 11.9h14.8v2.2H4.6z" fill="url(#clCm)" stroke="#5a6478" stroke-width=".5"/><path d="M5.2 18h13.6l-.5 1.6H5.7z" fill="url(#clCm)" stroke="#5a6478" stroke-width=".5"/><path d="M5.8 19.6h12.4v.9c0 .7-2.8 1.3-6.2 1.3s-6.2-.6-6.2-1.3z" fill="url(#clCb)" stroke="#173a7a" stroke-width=".5"/><path d="M5.8 4.4h12.4v2c0 .7-2.8 1.2-6.2 1.2s-6.2-.5-6.2-1.2z" fill="url(#clCb)" stroke="#173a7a" stroke-width=".5"/><ellipse cx="12" cy="4.4" rx="6.2" ry="1.4" fill="#5c9cf6" stroke="#173a7a" stroke-width=".5"/><ellipse cx="12" cy="4.4" rx="4.6" ry=".9" fill="none" stroke="#2c6ad8" stroke-width=".5"/><ellipse cx="12" cy="4.2" rx="1" ry=".45" fill="#c9d1dd" stroke="#5a6478" stroke-width=".4"/></svg>`},
  {name:"Reboot Card",desc:"Rare! Hold it: brings you back once with 50 health",hold:true,w:1,icon:`<svg class="cl-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2" fill="#2d6bff" stroke="#10255a" stroke-width=".9"/><rect x="6.6" y="4" width="10.8" height="1.4" rx=".6" fill="#ffd34d"/><circle cx="12" cy="10.6" r="3.2" fill="#fff"/><path d="M6.8 19.8c.8-3.6 2.8-5.4 5.2-5.4s4.4 1.8 5.2 5.4z" fill="#fff"/></svg>`}],
 lootText:"Pick up one (or skip it):",centerText:"",
 music:{lobby:"climb0",stage:["climb1","climb1","climb2","climb2","climb3","climb3","climb4"],calm:["climbC1","climbC1","climbC2","climbC2","climbC3","climbC3","climbC4"]},
 sndStage:"busHorn",sndHeal:"crate",sndHurt:"stormPoke",sndWin:"maxTier",sndLose:"topple",
 collect:q=>{window.__locker&&__locker.collect(q)},
 winBtn:"Claim the Victory Royale",shareTitle:"Drop-In Daily · Storm Runners",winShare:"#1 Victory Royale 👑",loseShare:(w,n)=>`Eliminated in ${w} · placed #${n}`,
 winHTML:`<svg class="cl-crown" viewBox="0 0 64 44" aria-hidden="true"><path d="M6 38 2 10l16 12L32 2l14 20 16-12-4 28z" fill="#ffd34d" stroke="#7a5200" stroke-width="3" stroke-linejoin="round"/><rect x="6" y="36" width="52" height="6" rx="2" fill="#f2b705" stroke="#7a5200" stroke-width="3"/></svg><span class="cl-place">#1</span><span class="cl-big">Victory Royale</span>`,
 loseHTML:(w,n)=>`<span class="cl-k">Eliminated in ${esc(w)}</span><span class="cl-place">#${n}</span><span class="cl-big2">Run it back?</span>`,
 hpHTML:(hp,sh,mh,ms)=>`<div class="cl-bars" role="img" aria-label="Health ${hp} of ${mh}, shield ${sh} of ${ms}"><div class="cl-bar sh"><i style="width:${100*sh/ms}%"></i><b>${sh}</b></div><div class="cl-bar hp"><i style="width:${100*hp/mh}%"></i><b>${hp}</b></div></div>`,
 css:`#tab-climb{order:3;grid-column:1/-1!important}.cl-hpwrap{margin:6px 0 12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cl-card .cl-hpwrap{justify-content:center}.cl-bars{display:flex;flex-direction:column;gap:4px;flex:1;min-width:200px;max-width:340px}
.cl-bar{position:relative;height:16px;background:#26345e;transform:skewX(-14deg);border-radius:3px;overflow:hidden;box-shadow:inset 0 0 0 2px rgba(255,255,255,.35)}
.cl-bar.sh{height:12px}.cl-bar i{display:block;height:100%;transition:width .45s ease}
.cl-bar.hp i{background:linear-gradient(#7af08a,#2fbf4a)}.cl-bar.sh i{background:linear-gradient(#8fd2ff,#2b8cff)}
.cl-bar b{position:absolute;right:8px;top:50%;transform:translateY(-50%) skewX(14deg);font-family:var(--cond);font-size:13px;color:#fff;text-shadow:0 1px 2px #000}.cl-bar.sh b{font-size:11px}
.cl-hold{display:inline-flex;align-items:center;gap:4px;padding:2px 8px 2px 2px;border-radius:8px;background:#fff3c4;border:2px solid #e0a800;font-family:var(--cond);font-size:13px;text-transform:uppercase}.cl-hold .cl-ic{width:26px;height:26px}
.cl-stage{background:#1f5fd6;color:#fff}
.cl-timer{height:8px;border-radius:5px;background:#e3e9f5;overflow:hidden;margin:-4px 0 12px}.cl-timer i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#c04bff,#7b2cff);transform-origin:left;animation:clT linear forwards}@keyframes clT{to{transform:scaleX(0)}}
.cl-path{list-style:none;padding:0;margin:12px 0;display:flex;flex-direction:column;gap:6px;counter-reset:s}
.cl-path li{counter-increment:s;display:flex;gap:10px;align-items:baseline;padding:8px 10px;border-radius:8px;background:#eef3fc}
.cl-path li::before{content:counter(s);font-family:var(--cond);font-weight:800;font-size:18px;color:#1f5fd6;min-width:18px}
.cl-path li b{font-family:var(--cond);font-size:18px;text-transform:uppercase}.cl-path li span{color:#5a6787;font-size:14px}
.cl-path li.done{background:#fff6d6}.cl-path li.done::before{content:"✓";color:#c99a00}
.cl-daily{padding:10px 12px;border-radius:10px;background:#eef3fc;font-size:15px}
.cl-rules{padding-left:20px}.cl-rules li{margin:6px 0}
.cl-card{text-align:center}.cl-card h2{margin:4px 0}.cl-k{font-family:var(--cond);font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#5a6787}
.cl-warn{font-weight:700;color:#7b2cff;margin:6px 0}.cl-heal{font-weight:700;color:#2c8a43}
.cl-pick{font-weight:700;margin:14px 0 6px}.cl-loot{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.cl-item{display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 8px;border:2px solid #cfd9ee;border-radius:12px;background:#fff;cursor:pointer;font:inherit;color:inherit}
.cl-item.rare{border-color:#e0a800;background:#fffbea;box-shadow:0 0 0 3px rgba(224,168,0,.25)}
.cl-item:hover:not(:disabled){border-color:#1f5fd6}.cl-item.on{border-color:#2fbf4a;background:#effbf1}.cl-item:disabled:not(.on){opacity:.45}
.cl-item b{font-family:var(--cond);font-size:16px;text-transform:uppercase}.cl-item span{font-size:13px;color:#5a6787}.cl-ic{width:44px;height:44px}
.cl-msg{font-size:15px;font-weight:700;color:#5a6787;margin-left:6px}
.cl-flash{position:fixed;inset:0;pointer-events:none;z-index:50;box-shadow:inset 0 0 90px 30px rgba(170,60,255,.55);animation:clF .6s ease-out forwards}@keyframes clF{to{opacity:0}}
.cl-end{text-align:center;display:flex;flex-direction:column;align-items:center;gap:2px;margin:6px 0 14px}
.cl-crown{width:86px}.cl-place{font-family:var(--cond);font-weight:800;font-size:64px;line-height:1}.cl-end.win .cl-place{color:#e0a800}
.cl-big{font-family:var(--cond);font-weight:800;font-size:36px;text-transform:uppercase;color:#e0a800;letter-spacing:1px}.cl-big2{font-family:var(--cond);font-size:22px;text-transform:uppercase}`},KEY=C.pfx+":climb",DKEY=C.pfx+":climbday";
 const J=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
 const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const stats=()=>Object.assign({clRuns:0,clWins:0,clBest:0,clFlawless:0,clNoItems:0,clBadges:0},J(KEY)||{});
 const snd=n=>{try{window.SND&&n&&SND.play(n)}catch(e){}};
 const mus=k=>{setTimeout(()=>{try{window.SND&&k&&SND.music(k)}catch(e){}},0)};
 const RM=matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
 const today=()=>typeof dayKey!=="undefined"?dayKey:new Date().toISOString().slice(0,10);
 const seeded=str=>{let h=1779033703^str.length;for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19}
  let a=h>>>0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
 const st=document.createElement("style");st.textContent=C.css;document.head.appendChild(st);
 let R=null;
 /* health */
 function hpHTML(){return C.hpHTML(R.hp,R.sh,C.maxHp,C.maxSh)+(R.hold?`<span class="cl-hold" title="${esc(R.hold.name)}">${R.hold.icon}<b>${esc(R.hold.name)}</b></span>`:"")}
 function paintHp(){const h=document.getElementById("cl-hp");if(h)h.innerHTML=hpHTML()}
 function heal(it){const b={hp:R.hp,sh:R.sh};
  if(it.full){R.hp=C.maxHp;if(it.fullSh)R.sh=C.maxSh}
  if(it.hp){const cap=it.hpCap||C.maxHp;if(R.hp<cap){const used=Math.min(cap-R.hp,it.hp);R.hp+=used;if(it.over&&C.maxSh&&R.hp>=C.maxHp)R.sh=Math.min(C.maxSh,R.sh+(it.hp-used))}
   else if(it.over&&C.maxSh&&R.hp>=C.maxHp)R.sh=Math.min(C.maxSh,R.sh+it.hp)}
  if(it.sh&&C.maxSh){const cap=it.shCap||C.maxSh;if(R.sh<cap)R.sh=Math.min(cap,R.sh+it.sh)}
  return (R.hp-b.hp)+(R.sh-b.sh)}
 function hurt(n){let left=n;if(R.sh){const s=Math.min(R.sh,left);R.sh-=s;left-=s}R.hp=Math.max(0,R.hp-left)}
 /* questions */
 const rnd=()=>R.rnd();
 function pick(tiers){for(let tries=0;tries<6;tries++){const t=tiers[Math.floor(rnd()*tiers.length)];
   const pool=Q.filter(q=>q.t===t&&!R.used.has(q.id)&&(!C.okQ||C.okQ(q)));if(pool.length){const q=pool[Math.floor(rnd()*pool.length)];R.used.add(q.id);return withOpts(q,rnd)}}
  const any=Q.filter(q=>!R.used.has(q.id));const q=any[Math.floor(rnd()*any.length)];R.used.add(q.id);return withOpts(q,rnd)}
 const stage=()=>C.stages[R.st];
 const total=C.stages.reduce((a,s)=>a+s.n,0);
 const alive=()=>{const done=C.stages.slice(0,R.st).reduce((a,s)=>a+s.n,0)+R.i;return Math.max(2,Math.round(100*Math.pow(1-done/total,1.6)))};
 function hud(){const s=stage(),lab=s.sub2?s.sub2(R.i,R):"";return `<div class="hud cl-hud"><span class="chip cl-stage">${esc(s.name)}</span><span class="score">${lab?esc(lab)+" · ":""}Q${R.i+1} of ${s.n}${C.alive?` · ${C.alive(alive())}`:""}</span></div><div id="cl-hp" class="cl-hpwrap">${hpHTML()}</div>`}
 /* screens */
 const tab=document.createElement("button");
 function setTab(){document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected",String(b===tab)))}
 function stop(){if(R){clearTimeout(R.tmo);clearInterval(R.tick)}}
 function view(){stop();S=null;R=null;const s=stats(),d=(J(DKEY)||{})[today()];setTab();mus(C.music.lobby);
  app.innerHTML=`<h2>${C.name}</h2><p class="muted">${C.blurb}</p>
   <ol class="cl-path">${C.stages.map((x,k)=>`<li${k<s.clBest?' class="done"':""}><b>${esc(x.name)}</b><span>${esc(x.sub)}${x.timer?` · ${x.timer}s clock`:""}</span></li>`).join("")}</ol>
   <div class="cl-daily">${d?`<b>Today's run:</b> ${d.won?C.winShare:esc(C.loseShare(d.where,d.place))} · ${d.right}/${d.total} right. A new run comes at midnight.`
    :`<b>Today's run</b> is the same for everyone, and you get one try. Practice runs are random and unlimited.`}</div>
   <div class="row" style="margin-top:12px">${d?"":`<button class="btn" id="cl-day">Start today's run</button>`}<button class="btn${d?"":" ghost"}" id="cl-go">Practice run</button></div>
   <div class="estats" style="margin-top:14px"><div class="estat"><span>Runs</span><b>${s.clRuns}</b></div><div class="estat"><span>${C.winWord}s</span><b>${s.clWins}</b></div><div class="estat"><span>Furthest</span><b>${s.clBest?esc(C.stages[Math.min(s.clBest,C.stages.length)-1].name):"–"}</b></div>${C.badges?`<div class="estat"><span>Badges</span><b>${s.clBadges}</b></div>`:""}</div>
   <h3 class="ach-h">How it works</h3><ul class="cl-rules">${C.rules.map(r=>`<li>${r}</li>`).join("")}</ul>`;
  const start=daily=>{R={st:0,i:0,hp:C.maxHp,sh:C.startSh||0,streak:0,right:0,total:0,miss:0,items:0,badges:[],used:new Set(),daily,hold:null,
   rnd:daily?seeded(C.pfx+":"+today()):Math.random};S={mode:"climb"};if(C.setup)C.setup(R);stageCard()};
  document.getElementById("cl-go").onclick=()=>start(false);const dy=document.getElementById("cl-day");if(dy)dy.onclick=()=>start(true)}
 function stageCard(){const s=stage();snd(C.sndStage);mus((C.music.calm||C.music.stage)[R.st]);
  let loot=[];if(R.st>0&&!s.center&&!s.noLoot){const bag=C.loot.filter(it=>!(it.hold&&R.hold)).flatMap(it=>Array(it.w).fill(it));
   for(let g=0;loot.length<2&&g<50;g++){const it=bag[Math.floor(rnd()*bag.length)];if(!loot.includes(it))loot.push(it)}}
  const intro=typeof s.intro==="function"?s.intro(R):s.intro,prev=C.stages[R.st-1];
  app.innerHTML=`<div class="cl-card"><span class="cl-k">${R.daily?"Today's run · ":""}Stage ${R.st+1} of ${C.stages.length}</span><h2>${esc(s.name)}</h2><p>${intro}</p>
   ${s.timer?`<p class="cl-warn">${C.timerText(s.timer)}</p>`:""}${s.noStreak&&!(prev&&prev.noStreak)?`<p class="cl-warn">${C.noStreakText}</p>`:""}
   <div id="cl-hp" class="cl-hpwrap">${hpHTML()}</div>
   ${R.note?`<p class="cl-heal">${R.note}</p>`:""}${s.center?`<p class="cl-heal">${C.centerText}</p>`:""}
   ${loot.length?`<p class="cl-pick">${C.lootText}</p><div class="cl-loot">${loot.map((it,k)=>`<button class="cl-item${it.hold?" rare":""}" type="button" data-k="${k}">${it.icon}<b>${esc(it.name)}</b><span>${esc(it.desc)}</span></button>`).join("")}</div>`:""}
   <div class="row" style="margin-top:14px"><button class="btn" id="cl-next">${R.st?"Keep going":"Let's go"}</button></div></div>`;
  R.note=null;if(s.center){heal({full:true});setTimeout(()=>{paintHp();snd(C.sndHeal)},350)}
  const nx=document.getElementById("cl-next");nx.onclick=()=>{R.i=0;question()};
  app.querySelectorAll(".cl-item").forEach(b=>b.onclick=()=>{const it=loot[+b.dataset.k];if(it.hold)R.hold=it;else heal(it);R.items++;paintHp();snd(C.sndHeal);
   app.querySelectorAll(".cl-item").forEach(x=>{x.disabled=true;x.classList.toggle("on",x===b)});nx.focus()});
  nx.focus()}
 function question(){const s=stage();mus(C.music.stage[R.st]);const q=(s.gen&&s.gen(R,rnd))||pick(s.tiers);R.cur=q;R.done=false;
  app.innerHTML=`<div id="cl-q">`+hud()+(s.timer?`<div class="cl-timer"><i style="animation-duration:${s.timer}s"></i></div>`:"")+
   (q.era&&typeof shownLabel==="function"&&shownLabel(q)?`<span class="era">${esc(shownLabel(q))}</span>`:"")+`<div>${chip(q.t)}</div>`+
   (q.clue?`<p class="clue">${esc(q.q)}</p>`:`<p class="q">${esc(q.q)}</p>`)+
   `<div class="opts">${q.opts.map((o,k)=>`<button class="opt" data-o="${esc(o)}"><span class="k">${"ABCD"[k]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="after"></div></div>`;
  app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>answer_(b));
  if(s.timer){const end=Date.now()+s.timer*1000;R.tmo=setTimeout(()=>answer_(null),s.timer*1000);
   R.tick=setInterval(()=>{const l=Math.ceil((end-Date.now())/1000);if(l<=3&&l>0)snd("tap");if(l<=0)clearInterval(R.tick)},1000)}}
 function answer_(btn){if(!R||R.done||!document.getElementById("cl-q"))return;R.done=true;stop();const q=R.cur,ok=!!btn&&btn.dataset.o===q.a,s=stage();
  app.querySelectorAll(".opt").forEach(b=>{b.disabled=true;if(b.dataset.o===q.a)b.classList.add("right");else if(b===btn)b.classList.add("wrong");else b.classList.add("dim")});
  const tb=app.querySelector(".cl-timer i");if(tb)tb.style.animationPlayState="paused";
  R.total++;let msg="";
  if(ok){R.right++;R.streak++;snd("correct");
   if(R.streak%3===0&&!s.noStreak){const got=heal(C.streakHeal);if(got)msg=C.streakText(got)}
   if(!q.gen)try{window.__nolog=1;C.collect&&C.collect(q)}catch(e){}finally{window.__nolog=0}}
  else{R.streak=0;R.miss++;const d=Math.round(C.dmg[q.t]*(s.mult||1));hurt(d);msg=(btn?"":C.timeoutText+" ")+C.hurtText(d);snd(C.sndHurt);
   if(!RM){const v=document.createElement("div");v.className="cl-flash";document.body.appendChild(v);setTimeout(()=>v.remove(),600)}
   if(R.hp<=0&&R.hold){msg+=` ${C.reviveText}`;R.hold=null;R.hp=C.reviveHp;R.sh=0;setTimeout(()=>snd(C.sndHeal),500)}}
  try{window.__alog&&__alog("climb-"+(R.st+1),q,ok)}catch(e){}
  paintHp();const out=R.hp<=0,last=R.i+1>=s.n,won=last&&R.st+1>=C.stages.length&&!out;
  document.getElementById("after").innerHTML=`<div class="explain" style="border-color:${ok?"var(--right)":"var(--wrong)"}">
    <span class="verdict" style="color:${ok?"var(--right)":"var(--wrong)"}">${ok?"Hit!":btn?"Missed.":"Time's up!"}${msg?` <span class="cl-msg">${msg}</span>`:""}</span>
    <p>${esc(q.e)}</p><span class="src">${q.gen?"":esc(q.id)+" · "}Source: ${srcLink(q.s)}${q.gen?"":` · <button class="rep-btn" type="button" data-q="${esc(q.id)}" aria-label="Report this question">🚩 Report</button>`}</span></div>
    <div class="row" style="margin-top:12px"><button class="btn" id="next">${out?"See how you did":won?C.winBtn:last?"Clear the stage":"Next question"}</button></div>`;
  const nb=document.getElementById("next");nb.focus();
  nb.onclick=()=>{if(out)return end(false);if(last&&s.onClear)s.onClear(R);if(won)return end(true);if(last){R.st++;return stageCard()}R.i++;question()}}
 function end(won){stop();const s=stats(),reached=won?C.stages.length:R.st+1;s.clRuns++;if(won){s.clWins++;if(!R.miss)s.clFlawless++;if(!R.items)s.clNoItems++}
  s.clBest=Math.max(s.clBest,reached);s.clBadges+=R.badges.length;put(KEY,s);
  const where=C.stages[Math.min(reached,C.stages.length)-1].name,place=alive();
  if(R.daily){const all=J(DKEY)||{};all[today()]={won,where,place,right:R.right,total:R.total,stage:reached};const ks=Object.keys(all).sort();while(ks.length>30)delete all[ks.shift()];put(DKEY,all)}
  const share=`${C.shareTitle}${R.daily?" · "+today():" (practice)"}\n${won?C.winShare:C.loseShare(where,place)}\n${R.right}/${R.total} right${R.badges.length?` · ${R.badges.length} badge${R.badges.length>1?"s":""}`:""}`;
  if(won){snd(C.sndWin);if(!RM&&typeof confetti==="function")try{confetti(2600,120)}catch(e){}}else snd(C.sndLose);
  mus(C.music.lobby);
  app.innerHTML=`<div class="cl-end ${won?"win":"lose"}">${won?C.winHTML:C.loseHTML(where,place)}${R.badges.length?`<div class="cl-badges">${R.badges.map(b=>C.badgeHTML(b)).join("")}</div>`:""}</div>
   <div class="estats"><div class="estat"><span>This run</span><b>${R.right}/${R.total}</b></div><div class="estat"><span>${C.winWord}s</span><b>${s.clWins}</b></div><div class="estat"><span>Runs</span><b>${s.clRuns}</b></div></div>
   <pre class="share" id="share">${esc(share)}</pre>
   <div class="row"><button class="btn" id="copy">Copy result</button><button class="btn ghost" id="again">Practice run</button><button class="btn ghost" id="back">Back</button><span class="toast" id="toast"></span></div>`;
  document.getElementById("copy").onclick=()=>copyText(share,"toast",document.getElementById("share"));
  document.getElementById("again").onclick=()=>{view();document.getElementById("cl-go").click()};
  document.getElementById("back").onclick=view;S={mode:"climb-end"};
  try{window.gameAch&&gameAch.check()}catch(e){}}
 tab.className="tab";tab.setAttribute("role","tab");tab.id="tab-climb";tab.dataset.v="climb";tab.textContent=C.name;
 const et=document.getElementById("tab-endless");et?et.after(tab):document.querySelector(".tabs").appendChild(tab);
 tab.onclick=()=>{view();scrollTo({top:0});snd("tab")};
 document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest(".tab");if(t&&t!==tab)stop()},true);
 window.__climb={view,stats,cur:()=>R&&R.cur,run:()=>R};
})();
/* XP and levels: worked out from everything saved on this device (dailies, the answer log, Endless,
   achievements, secrets, collections), so play from before levels existed counts and synced saves add up. */
(()=>{if(typeof QBYID==="undefined"||typeof dayKey==="undefined"||!document.querySelector("header"))return;
 const C={pfx:"dropin",dayPfx:"dropin3",ekey:"dropin:endless",delay:250,cap:0,
 reach:l=>(l-1)*80000,
 right:{e:1000,m:1500,h:2000,x:2500},wrong:0,mainDone:5000,setDone:2000,mainPerfect:3000,setPerfect:1000,oldRight:750,oldWrong:0,
 climb:{mult:[1,1.25,1.5,1.75,2.25],win:20000,label:"Storm Runners"},mile:7500,secret:12500,coll:{maxed:5000,chapterDone:40000,legendary:20000},
 title:"Levels",otherLabel:"Topics, Seasons and Where Am I?",findLabel:"Supply drops and the Battle Bus",upSound:"xp",
 stripHTML:(I,f)=>`<span class="xp-lv"><small>Level</small><b>${I.l}</b></span><span class="xp-mid"><span class="xp-track"><span class="xp-fill" style="width:${I.pct}%"></span></span><span class="xp-n">${f(I.into)} / ${f(I.need)} XP</span></span>`,
 bigHTML:(I,f)=>`<span class="xp-lv xp-lv-lg"><small>Level</small><b>${I.l}</b></span><span class="xp-big-n">${f(I.into)} / ${f(I.need)} XP</span>`,
 upHTML:(a,b)=>`<div class="xp-up-in"><span class="xp-up-k">Level up!</span><span class="xp-lv xp-lv-lg"><small>Level</small><b>${b}</b></span></div>`,
 welcomeTop:I=>`<span class="xp-lv xp-lv-lg" style="margin:0 auto 6px"><small>Level</small><b>${I.l}</b></span>`,
 how:[`Every right answer: ${(1000).toLocaleString()} XP for ${TIERS.e.tier}, up to ${(2500).toLocaleString()} for ${TIERS.x.tier}.`,
  `Finish the Daily Drop: +5,000 (and +3,000 more if it's perfect). Other daily sets: +2,000, perfect +1,000.`,
  `Storm Runners pays more the further you get (up to 2.25×), plus +20,000 for a Victory Royale.`,`Endless, Topics, Seasons, Where Am I?, supply drops and the Battle Bus all count, one answer at a time.`,
  `Achievements +7,500, secrets +12,500, maxed passes +5,000, a full chapter +40,000 and Legendary slots +20,000.`],
 rewardsNote:"Every level takes 80,000 XP, and there's no cap. Rewards are on the way: every 10 levels unlocks a chapter's sky and song, with its seasons in between.",
 css:`.xp-strip{display:flex;align-items:center;gap:10px;width:100%;margin:10px 0 0;padding:6px 12px 6px 6px;border:0;border-radius:12px;background:rgba(10,22,58,.55);color:#fff;cursor:pointer;font:inherit;text-align:left;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
.xp-strip:hover{background:rgba(10,22,58,.7)}.xp-strip:focus-visible{outline:3px solid #ffe14d;outline-offset:2px}
.xp-lv{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;min-width:46px;height:42px;padding:0 6px;border-radius:9px;background:linear-gradient(#3d8bff,#1f5fd6);box-shadow:inset 0 -3px 0 rgba(0,0,0,.25),0 0 0 2px #fff;color:#fff;font-family:var(--cond);line-height:1;flex:none}
.xp-lv small{font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;opacity:.9}.xp-lv b{font-size:22px;font-weight:800}
.xp-lv-lg{min-width:72px;height:64px;border-radius:12px}.xp-lv-lg small{font-size:13px}.xp-lv-lg b{font-size:34px}
.xp-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.xp-track{display:block;height:10px;border-radius:6px;background:rgba(255,255,255,.22);overflow:hidden}
.xp-fill{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#ffe14d,#ffb627);transition:width .6s ease}
.xp-n{font-family:var(--cond);font-weight:600;font-size:14px;letter-spacing:.5px}
#xp-root .xp-track{background:#dfe7f6}.xp-track-lg{height:16px!important;border-radius:9px}
.xp-big{display:flex;align-items:center;gap:14px;margin:6px 0 12px}.xp-big-n{font-family:var(--cond);font-weight:700;font-size:22px}
.xp-tab{width:100%;border-collapse:collapse}.xp-tab td{padding:7px 4px;border-bottom:1px solid #e3e9f5}.xp-tab td:last-child{text-align:right;font-weight:700;white-space:nowrap}
.xp-how{padding-left:20px;margin:6px 0}.xp-how li{margin:6px 0}
.xp-pill{position:fixed;left:50%;top:14px;transform:translate(-50%,0);z-index:9998;padding:8px 16px;border-radius:999px;background:#0d1b3d;color:#ffe14d;font-family:var(--cond);font-weight:800;font-size:20px;letter-spacing:.5px;box-shadow:0 6px 18px rgba(0,0,0,.3);pointer-events:none;transition:opacity .3s,transform .3s}
.xp-pill.out{opacity:0;transform:translate(-50%,-10px)}
.xp-up{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:9999;cursor:pointer;animation:xpIn .35s cubic-bezier(.2,1.4,.4,1)}
.xp-up-in{display:flex;align-items:center;gap:14px;padding:10px 18px 10px 12px;border-radius:14px;background:linear-gradient(135deg,#1b2f72,#3b1d7a);color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.35),0 0 0 3px #ffe14d}
.xp-up-in .xp-lv-lg{order:-1}.xp-up-k{font-family:var(--cond);font-weight:800;font-size:28px;text-transform:uppercase;letter-spacing:1px;color:#ffe14d;white-space:nowrap}
.xp-up.out{opacity:0;transform:translate(-50%,-14px);transition:.28s}
@keyframes xpIn{from{opacity:0;transform:translate(-50%,-30px) scale(.9)}to{opacity:1;transform:translate(-50%,0)}}
.xp-wel{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(5,12,35,.55);padding:16px}
.xp-wel-card{max-width:380px;background:#fff;color:#0d1b3d;border-radius:16px;padding:20px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.4)}
.xp-wel-card h3{margin:4px 0 8px;font-family:var(--cond);font-size:28px;text-transform:uppercase}
@media (prefers-reduced-motion:reduce){.xp-up{animation:none}.xp-fill{transition:none}}`};
 const U=C.unit||"XP",P=C.pfx,SEEN=P+":xpseen",BASE=P+":xpbase",BOOST=15*60e3,CANDY=P+":candy",fmt=n=>Math.round(n).toLocaleString();
 const J=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
 const dayRe=new RegExp("^"+C.dayPfx+":(\\d{4}-\\d{2}-\\d{2}):(main|e|m|h|x)$");
 const tierOf=(id,set)=>{const q=QBYID[id];return q&&C.right[q.t]!=null?q.t:(set&&set!=="main"?set:"m")};
 function tally(){
  const T={daily:0,bonus:0,climb:0,endless:0,finds:0,other:0,old:0,ach:0,sec:0,coll:0,candy:0,answers:0},got=new Set();
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),m=k&&k.match(dayRe);if(!m)continue;const v=J(k);
   if(!v||!Array.isArray(v.ids)||!Array.isArray(v.marks))continue;const set=m[2];
   v.ids.forEach(id=>got.add(m[1]+"|"+set+"|"+id));v.marks.forEach((ok,j)=>{T.daily+=ok?C.right[tierOf(v.ids[j],set)]:C.wrong;T.answers++});
   if(v.marks.length&&v.marks.length>=v.ids.length){T.bonus+=set==="main"?C.mainDone:C.setDone;if(v.marks.every(Boolean))T.bonus+=set==="main"?C.mainPerfect:C.setPerfect}}
  const L=J(P+":alog")||{};let eR=0,eW=0;
  for(const d in L)for(const s of (L[d]||[])){const p=String(s).split("|");if(p.length<3)continue;const ok=p.pop()==="1",id=p.pop(),mode=p.join("|");
   const ds=mode==="main"?"main":mode.startsWith("daily-")?mode.slice(6):null;
   if(ds){if(!got.has(d+"|"+ds+"|"+id)){T.daily+=ok?C.right[tierOf(id,ds)]:C.wrong;T.answers++}continue}  // a set still being played counts right away
   if(mode.startsWith("daily"))continue;const xp=ok?C.right[tierOf(id)]:C.wrong;T.answers++;
   const cm=C.climb&&mode.match(/^climb-(\d+)$/);if(cm){T.climb+=Math.round(xp*(C.climb.mult[+cm[1]-1]||1));continue}
   if(mode==="endless"){T.endless+=xp;ok?eR++:eW++}else if(mode==="crate"||mode==="grass")T.finds+=xp;else T.other+=xp}
  const E=J(C.ekey)||{};const preR=Math.max(0,(E.right||0)-eR),preW=Math.max(0,((E.total||0)-(E.right||0))-eW);
  T.old=preR*C.oldRight+preW*C.oldWrong;T.answers+=preR+preW;
  if(C.climb)T.climb+=((J(P+":climb")||{}).clWins||0)*C.climb.win;
  T.ach=((J(P+":ach")||[]).length)*C.mile;T.sec=((J(P+":secrets")||[]).length)*C.secret;
  const cs=Object.assign({},J(P+":collsum")||{},C.extra?C.extra():{});for(const k in C.coll)T.coll+=(+cs[k]||0)*C.coll[k];
  if(C.candy){const c=J(CANDY)||{};T.candy=+c.xp||0}
  T.base=T.daily+T.bonus+T.climb+T.endless+T.finds+T.other+T.old+T.ach+T.sec+T.coll;
  let rb=J(P+":xprebal");if(rb==null){rb=J(SEEN)!=null?T.base:0;try{localStorage.setItem(P+":xprebal",JSON.stringify(rb))}catch(e){}}
  T.rebal=+rb||0;T.total=T.base+T.candy+T.rebal;return T}
 const reach=C.reach,levelOf=t=>{let l=1;while((!C.cap||l<C.cap)&&reach(l+1)<=t)l++;return l};
 const info=t=>{const l=levelOf(t),max=C.cap&&l>=C.cap,a=reach(l),b=max?a:reach(l+1);return {l,max,into:t-a,need:b-a,pct:max?100:Math.min(100,100*(t-a)/(b-a))}};
 /* the level strip under the header */
 const st=document.createElement("style");st.textContent=C.css;document.head.appendChild(st);
 const strip=document.createElement("button");strip.className="xp-strip";strip.type="button";
 document.querySelector("header").after(strip);
 function paint(t){const I=info(t);strip.setAttribute("aria-label",`Level ${I.l}${I.max?", max level":`, ${fmt(I.into)} of ${fmt(I.need)} ${U} to the next level`}. Open levels.`);
  strip.innerHTML=C.stripHTML(I,fmt)+boostHTML()}
 const boostLeft=()=>C.candy?Math.max(0,((J(CANDY)||{}).until||0)-Date.now()):0;
 const mmss=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
 function boostHTML(){const l=boostLeft();return l?`<span class="xp-boost" title="Rare Candy: double ${U}">2× ${mmss(l)}</span>`:""}
 let tick=null;function ticker(){clearInterval(tick);if(!boostLeft())return;tick=setInterval(()=>{const b=strip.querySelector(".xp-boost"),l=boostLeft();
  if(!l){clearInterval(tick);paint(last||0);if(document.getElementById("xp-root"))view();return}if(b)b.textContent="2× "+mmss(l);const v=document.getElementById("xp-boost-t");if(v)v.textContent=mmss(l)},1000)}
 /* +XP pill and level-up banner */
 let pill=null,pillT,pillSum=0;
 function plus(n,dbl){pillSum=pill?pillSum+n:n;if(!pill){pill=document.createElement("div");pill.className="xp-pill";pill.setAttribute("aria-hidden","true");document.body.appendChild(pill)}
  pill.textContent=`+${fmt(pillSum)} ${U}`+(dbl?" (2×)":"");pill.classList.remove("out");pill.animate([{transform:"translate(-50%,8px) scale(.92)",opacity:.4},{transform:"translate(-50%,0) scale(1)",opacity:1}],{duration:220,easing:"ease-out"});
  clearTimeout(pillT);pillT=setTimeout(()=>{const p=pill;if(!p)return;p.classList.add("out");setTimeout(()=>p.remove(),300);pill=null},1900)}
 let bannerQ=[],bannerOn=false;
 function levelUp(from,to){bannerQ.push([from,to]);if(!bannerOn)nextBanner()}
 function nextBanner(){const n=bannerQ.shift();if(!n){bannerOn=false;return}bannerOn=true;const [from,to]=n;if(pill){pill.remove();pill=null}
  const d=document.createElement("div");d.className="xp-up";d.setAttribute("role","status");d.innerHTML=C.upHTML(from,to);document.body.appendChild(d);
  try{window.SND&&SND.play(C.upSound)}catch(e){}
  const R=matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;if(!R&&typeof confetti==="function"&&!document.querySelector(".vr"))try{confetti(1300,50)}catch(e){}
  const close=()=>{if(!d.isConnected)return;d.classList.add("out");setTimeout(()=>{d.remove();nextBanner()},280)};d.onclick=close;setTimeout(close,3400)}
 /* welcome: XP for everything played before levels existed */
 function welcome(t){const I=info(t),T=tally();const o=document.createElement("div");o.className="xp-wel";o.setAttribute("role","dialog");o.setAttribute("aria-label","Levels are here");
  o.innerHTML=`<div class="xp-wel-card">${C.welcomeTop(I)}<h3>Levels are here!</h3><p>Everything you played before today still counts. You earned <b>${fmt(t)} ${U}</b> from ${fmt(T.answers)} answers, plus your achievements, secrets and collections.</p>
   <p class="muted" style="font-size:14px">From now on, every answer in every mode gives ${U}. Tap the level bar any time to see where it came from.</p><button class="btn" type="button">Nice!</button></div>`;
  document.body.appendChild(o);const b=o.querySelector("button");b.focus();b.onclick=()=>{o.remove();try{window.SND&&SND.play(C.upSound)}catch(e){}}}
 /* keep it up to date: anything that saves game data triggers a quiet recount */
 let last=null,timer=null,setRef=null,setStart=0;
 const si=Storage.prototype.setItem;
 function check(quiet,live){if(typeof S!=="undefined"&&S&&last!=null){const ref=S.qs||S;if(ref!==setRef){setRef=ref;setStart=last}}const T=tally();let t=T.total,dbl=false;const seen=J(SEEN);
  if(C.candy){const bs=J(BASE),c=J(CANDY)||{};   // while a Rare Candy is active, new EXP counts twice
   if(live&&bs!=null&&T.base>bs&&Date.now()<(c.until||0)&&!info(t).max){c.xp=(+c.xp||0)+(T.base-bs);try{si.call(localStorage,CANDY,JSON.stringify(c))}catch(e){}t+=T.base-bs;dbl=true}
   try{si.call(localStorage,BASE,JSON.stringify(T.base))}catch(e){}}
  paint(t);if(document.getElementById("xp-root"))view();
  if(seen==null){try{localStorage.setItem(SEEN,JSON.stringify(t))}catch(e){}if(t>0&&!quiet)setTimeout(()=>welcome(t),600);last=t;return}
  if(t>seen){if(!quiet){plus(t-seen,dbl);const a=levelOf(seen),b=levelOf(t);if(b>a)setTimeout(()=>levelUp(a,b),450)}try{localStorage.setItem(SEEN,JSON.stringify(t))}catch(e){}}
  else if(t<seen){try{localStorage.setItem(SEEN,JSON.stringify(t))}catch(e){}}last=t}
 Storage.prototype.setItem=function(k,v){si.call(this,k,v);if(this===localStorage&&typeof k==="string"&&k!==SEEN&&k!==P+":xprebal"&&(k.startsWith(P+":")||k.startsWith(C.dayPfx+":"))){clearTimeout(timer);timer=setTimeout(()=>check(false,true),C.delay)}};
 /* the Levels page */
 const ROWS=[["daily","Daily sets"],["bonus","Finishing and perfect sets"],["climb",C.climb?C.climb.label:""],["endless","Endless"],["other",C.otherLabel],["finds",C.findLabel],["old","Endless from before levels"],["ach","Achievements"],["sec","Secrets"],["coll","Collections"],["candy","Rare Candy (double EXP)"],["rebal","Kept from before the XP rebalance"]];
 function view(){const T=tally(),I=info(T.total);
  app.innerHTML=`<div id="xp-root"><h2>${C.title}</h2><div class="xp-big">${C.bigHTML(I,fmt)}</div>
   <div class="xp-track xp-track-lg"><span class="xp-fill" style="width:${I.pct}%"></span></div>
   <p class="muted" style="margin:8px 0 16px">${I.max?`You've reached the max level. Total: <b>${fmt(T.total)} ${U}</b>.`:`<b>${fmt(I.need-I.into)} ${U}</b> to Level ${I.l+1}. Total: ${fmt(T.total)} ${U}.`}</p>
   ${C.candy?candyHTML(T,I):""}
   <h3 class="ach-h">Where your ${U} came from</h3><table class="xp-tab">${ROWS.filter(([k])=>T[k]).map(([k,n])=>`<tr><td>${n}</td><td>${fmt(T[k])}</td></tr>`).join("")||`<tr><td>Nothing yet. Play a set to start leveling up!</td><td></td></tr>`}</table>
   <h3 class="ach-h">How to earn ${U}</h3><ul class="xp-how">${C.how.map(h=>`<li>${h}</li>`).join("")}</ul>
   <p class="muted" style="font-size:14px;margin-top:14px">${C.rewardsNote}</p></div>`;
  const cb=document.getElementById("xp-candy");if(cb)cb.onclick=useCandy}
 function candies(){const e=C.candy.earned(),u=(J(CANDY)||{}).used||0;return {e,u,left:Math.max(0,e-u)}}
 function candyHTML(T,I){const c=candies(),l=boostLeft();return `<div class="xp-candy">${C.candy.icon}<div><b>Rare Candy × ${c.left}</b><span>${l?`Double ${U} is on: <b id="xp-boost-t">${mmss(l)}</b> left. `:""}Each one doubles every bit of ${U} you earn for 15 minutes, so use it right before you play. You get one for every Pokémon you master.</span></div>
   ${c.left&&!I.max?`<button class="btn" id="xp-candy" type="button">${l?"Add 15 minutes":"Use one"}</button>`:""}</div>`}
 function useCandy(){const c=candies(),T=tally(),I=info(T.total);if(!c.left||I.max)return;const cur=J(CANDY)||{};
  try{si.call(localStorage,CANDY,JSON.stringify({used:(cur.used||0)+1,xp:+cur.xp||0,until:Math.max(Date.now(),cur.until||0)+BOOST}))}catch(e){}
  try{window.SND&&SND.play(C.upSound)}catch(e){}paint(last||T.total);view();ticker()}
 strip.onclick=()=>{S=null;document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected","false"));view();scrollTo({top:0});try{window.SND&&SND.play("tab")}catch(e){}};
 function setGain(){const T=tally();let g=T.total-setStart;if(C.candy){const c=J(CANDY)||{},bs=J(BASE);if(bs!=null&&T.base>bs&&Date.now()<(c.until||0))g+=T.base-bs}return Math.max(0,Math.round(g))}
 function est(qs,marks){return Math.round(qs.reduce((a,q,k)=>a+(marks[k]?(C.right[q.t]||0):0),0))}
 window.__xp={tally,info,check,view,setGain,est};
 check(false);ticker();
})();
/* Rewards: backgrounds and songs unlocked by level, or by finishing the matching collection.
   Shown on the Levels page; the chosen background sits in the sky behind everything, the chosen song replaces the menu music. */
(()=>{if(!window.__xp)return;
 const C={pfx:"dropin",skyHost:".fn-sky",skyBefore:".fn-moon",isleSel:".fn-isle path.far",thumbBg:"linear-gradient(#4f9dff,#bfe3ff)",noteIcon:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12" fill="none" stroke="#fff" stroke-width="2"/><circle cx="6.5" cy="18" r="2.6" fill="#fff"/><circle cx="17.5" cy="16" r="2.6" fill="#fff"/></svg>`,lockIcon:`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="#fff" stroke="#2a3245" stroke-width="1.4"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#2a3245" stroke-width="1"/><circle cx="12" cy="15.4" r="1.5" fill="#2a3245"/></svg>`,newTitle:"New reward unlocked!",
 blurb:"Maxing a season's pass in the Locker unlocks its sky early, and finishing a chapter unlocks its song. Pick one to make it yours.",
 later:"More chapters are on the way: every 10 levels brings a new chapter, with its seasons in between.",
 groups:[{id:"c1",name:"Chapter 1"},{id:"c2",name:"Chapter 2"},{id:"c3",name:"Chapter 3"},{id:"c4",name:"Chapter 4"}],items:[{id:"C1S1",kind:"sky",group:"c1",name:"Season 1",sub:"First Steps",level:1,collText:"max the Season 1 pass",coll:c=>(c.maxedIds||[]).includes("C1S1"),tint:"linear-gradient(#7cc8ff55,#ffffff00 70%)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g opacity=".85" style="animation:rwGlide 46s linear -14s infinite"><g transform="translate(0 40)" style="--fd:0s"><g transform="scale(.45)"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#111"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#111"/></g></g><g transform="translate(10 35)" style="--fd:-.12s"><g transform="scale(.45)"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#111"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#111"/></g></g><g transform="translate(18 43)" style="--fd:-.06s"><g transform="scale(.45)"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#111"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#111"/></g></g><g transform="translate(7 47)" style="--fd:-.24s"><g transform="scale(.45)"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#111"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#111"/></g></g></g><g filter="url(#rwB1)"><g opacity="0.55" style="animation:rwDrift 40s ease-in-out 0s infinite alternate"><g transform="translate(26 14) scale(0.9)"><ellipse cx="9" cy="3" rx="9" ry="2.4" fill="#fff"/></g></g><g opacity="0.5" style="animation:rwDrift 52s ease-in-out -10s infinite alternate"><g transform="translate(104 20) scale(0.7)"><path d="M0 5a3 3 0 0 1 4-3a4 4 0 0 1 7 0a3 3 0 0 1 4 3H0z" fill="#fff"/></g></g><g opacity="0.45" style="animation:rwDrift 60s ease-in-out -20s infinite alternate"><g transform="translate(62 8) scale(0.55)"><path d="M0 4h22a3 3 0 0 0-5-3a4 4 0 0 0-7-1a3 3 0 0 0-5 2a2 2 0 0 0-5 2z" fill="#fff"/></g></g></g><defs><filter id="rwB1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".6"/></filter></defs></svg></div><div class="rw-low"><div class="rw-loww"><svg class="rw-art" viewBox="0 30 160 60" preserveAspectRatio="xMidYMax meet"><defs><filter id="rwB1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".6"/></filter></defs><g filter="url(#rwB1)"><g opacity="0.85" style="animation:rwDrift 28s ease-in-out 0s infinite alternate"><g transform="translate(4 74) scale(1.5)"><path d="M0 6a4 4 0 0 1 4-4a5 5 0 0 1 9-1a4 4 0 0 1 6 3a3 3 0 0 1 0 6H2a3 3 0 0 1-2-4z" fill="#fff"/></g></g><g opacity="0.75" style="animation:rwDrift 36s ease-in-out -8s infinite alternate"><g transform="translate(50 80) scale(1.1)"><path d="M0 5a3 3 0 0 1 4-3a4 4 0 0 1 7 0a3 3 0 0 1 4 3H0z" fill="#fff"/></g></g><g opacity="0.8" style="animation:rwDrift 32s ease-in-out -16s infinite alternate"><g transform="translate(92 72) scale(1.3)"><path d="M0 4h22a3 3 0 0 0-5-3a4 4 0 0 0-7-1a3 3 0 0 0-5 2a2 2 0 0 0-5 2z" fill="#fff"/></g></g><g opacity="0.85" style="animation:rwDrift 30s ease-in-out -4s infinite alternate"><g transform="translate(128 78) scale(1.6)"><path d="M0 6a4 4 0 0 1 4-4a5 5 0 0 1 9-1a4 4 0 0 1 6 3a3 3 0 0 1 0 6H2a3 3 0 0 1-2-4z" fill="#fff"/></g></g><g opacity="0.6" style="animation:rwDrift 44s ease-in-out -12s infinite alternate"><g transform="translate(72 66) scale(0.8)"><ellipse cx="9" cy="3" rx="9" ry="2.4" fill="#fff"/></g></g></g></svg></div></div>`},{id:"C1S2",kind:"sky",group:"c1",name:"Season 2",sub:"Fort Knights",level:2,collText:"max the Season 2 pass",coll:c=>(c.maxedIds||[]).includes("C1S2"),tint:"linear-gradient(#ffb85a55,#ffd27a22 60%,#0000)",art:`<div class="rw-bunt" style="background-image:url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2290%22%20height%3D%2226%22%20viewBox%3D%220%200%2090%2026%22%3E%3Cpath%20d%3D%22M0%202Q15%209%2030%202Q45%209%2060%202Q75%209%2090%202%22%20fill%3D%22none%22%20stroke%3D%22%235a3a1a%22%20stroke-width%3D%221%22%20opacity%3D%22.75%22/%3E%3Cpath%20d%3D%22M10%204.6l5%2011%205-11z%22%20fill%3D%22%23d94040%22/%3E%3Cpath%20d%3D%22M40%204.6l5%2011%205-11z%22%20fill%3D%22%232d6bd6%22/%3E%3Cpath%20d%3D%22M70%204.6l5%2011%205-11z%22%20fill%3D%22%23f2c230%22/%3E%3C/svg%3E')"></div>`,isle:top=>{const castle=(x,s)=>{const y=Math.max(top(x-30*s),top(x),top(x+30*s))+2;return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 40V-22h6v-5h5v5h6v-14h5v-4h4v4h5v14h6v-5h5v5h6V40z" style="fill:var(--isle,#6fa7c9);filter:brightness(.78)"/><path d="M-4 -40v-9l6 2.5-6 2.5" fill="#d94040"><animateTransform attributeName="transform" type="skewY" values="0;8;0" dur="1.5s" repeatCount="indefinite"/></path><path d="M-3 0v-7a3 3 0 0 1 6 0v7z" fill="#2a2a3a" opacity=".55"/></g>`};return castle(1150,1.7)+castle(1335,1.8)},isleBack:true},{id:"C1S3",kind:"sky",group:"c1",name:"Season 3",sub:"Meteor Strike",level:3,collText:"max the Season 3 pass",coll:c=>(c.maxedIds||[]).includes("C1S3"),tint:"linear-gradient(#5a8cff33,#0000 70%)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><linearGradient id="rwT3" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe8ff" stop-opacity="0"/><stop offset=".7" stop-color="#cfeeff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient><radialGradient id="rwH3"><stop offset=".45" stop-color="#ffb85a" stop-opacity=".9"/><stop offset=".7" stop-color="#ff7a3a" stop-opacity=".45"/><stop offset="1" stop-color="#ff5a2a" stop-opacity="0"/></radialGradient><filter id="rwB3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4"/></filter><filter id="rwB3s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.5"/></filter></defs><g transform="translate(16 6)"><g style="animation:rwComet 60s ease-in-out infinite alternate"><path d="M134 0C118 10 100 22 86 31Q83 34 87.5 35.2C102 26 120 13 138 4z" fill="url(#rwT3)" filter="url(#rwB3)" style="animation:rwShimmer 1.8s ease-in-out infinite"/><path d="M134 1C118 11 101 23 88 32" fill="none" stroke="#fff" stroke-width=".8" stroke-linecap="round" opacity=".6" filter="url(#rwB3s)"/><circle cx="85" cy="34" r="7.5" fill="url(#rwH3)" filter="url(#rwB3s)" style="animation:rwPulse 2.4s ease-in-out infinite"/><g style="transform-box:fill-box;transform-origin:center;animation:rwSpin 14s linear infinite"><path d="M80.4 33.2l1.6-3.4 3-1.4 3.2.8 1.8 2.4.4 3-1.4 2.8-2.8 1.6-3.4-.2-2.2-1.8z" fill="#1b1b22" stroke="#ff9a4a" stroke-width=".55" stroke-linejoin="round"/><path d="M82.6 31.4l1.8-.6M86.4 34.6l1.4 1.2M83 36l1.4-.4" stroke="#3a3a46" stroke-width=".7" stroke-linecap="round"/><circle cx="86.6" cy="31.6" r=".8" fill="#2c2c36"/></g><circle cx="88" cy="31.0" r="0.90" fill="#ffd8a0" opacity="0" style="animation:rwSpark 1.6s ease-out 0.00s infinite"/><circle cx="92" cy="28.4" r="0.82" fill="#ffd8a0" opacity="0" style="animation:rwSpark 1.8s ease-out 0.25s infinite"/><circle cx="96" cy="25.8" r="0.74" fill="#ffd8a0" opacity="0" style="animation:rwSpark 2.0s ease-out 0.50s infinite"/><circle cx="100" cy="23.2" r="0.66" fill="#ffd8a0" opacity="0" style="animation:rwSpark 2.2s ease-out 0.75s infinite"/><circle cx="104" cy="20.6" r="0.58" fill="#ffd8a0" opacity="0" style="animation:rwSpark 2.4s ease-out 1.00s infinite"/><circle cx="108" cy="18.0" r="0.50" fill="#ffd8a0" opacity="0" style="animation:rwSpark 2.6s ease-out 1.25s infinite"/><circle cx="112" cy="15.4" r="0.42" fill="#ffd8a0" opacity="0" style="animation:rwSpark 2.8s ease-out 1.50s infinite"/><circle cx="116" cy="12.8" r="0.34" fill="#ffd8a0" opacity="0" style="animation:rwSpark 3.0s ease-out 1.75s infinite"/></g></g></svg></div>`},{id:"C1S4",kind:"sky",group:"c1",name:"Season 4",sub:"Brace for Impact",level:4,collText:"max the Season 4 pass",coll:c=>(c.maxedIds||[]).includes("C1S4"),tint:"linear-gradient(#7a4bd844,#ff7a4a22 60%,#0000)",art:`<div class="rw-side"><svg class="rw-art" viewBox="0 0 70 160" preserveAspectRatio="xMidYMax meet"><defs><filter id="rwB4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter><filter id="rwB4s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.6"/></filter><path id="rwP4" d="M18 160C20 110 30 70 44 30"/></defs><path d="M18 160C20 110 30 70 44 30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5" filter="url(#rwB4)" stroke-dasharray="150" stroke-dashoffset="150"><animate attributeName="stroke-dashoffset" values="150;0;0;0" keyTimes="0;.5;.92;1" dur="14s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.5;.5;0" keyTimes="0;.05;.85;1" dur="14s" repeatCount="indefinite"/></path><path d="M18 160C20 110 30 70 44 30" fill="none" stroke="#e0ecff" stroke-width="1" stroke-linecap="round" opacity=".7" filter="url(#rwB4s)" stroke-dasharray="150" stroke-dashoffset="150"><animate attributeName="stroke-dashoffset" values="150;0;0;0" keyTimes="0;.5;.92;1" dur="14s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.7;.7;0" keyTimes="0;.05;.85;1" dur="14s" repeatCount="indefinite"/></path><g opacity="0"><animateMotion dur="14s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.5;1" calcMode="linear" rotate="auto"><mpath href="#rwP4"/></animateMotion><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.04;.48;.53;1" dur="14s" repeatCount="indefinite"/><g transform="scale(.8)"><path d="M-6 -1.6h8.5l3.5 1.6-3.5 1.6H-6z" fill="#16181f" stroke="#4a5068" stroke-width=".5"/><path d="M2.5 -1.6l3.5 1.6-3.5 1.6z" fill="#2a2e3a"/><path d="M-6 -1.6l-2.4-2.2h2.6l2 2.2zM-6 1.6l-2.4 2.2h2.6l2-2.2z" fill="#2a2e3a" stroke="#4a5068" stroke-width=".4"/><path d="M-4 -.2h6" stroke="#e8ecf4" stroke-width=".35"/><circle cx="-.6" cy="0" r=".7" fill="#7ae8ff"/><path d="M-6 -1.1L-10.5 0-6 1.1z" fill="#5ab8ff"><animate attributeName="d" values="M-6 -1.1L-10.5 0-6 1.1z;M-6 -1.1L-12 0-6 1.1z;M-6 -1.1L-10.5 0-6 1.1z" dur=".25s" repeatCount="indefinite"/></path><path d="M-6 -.6L-8.6 0-6 .6z" fill="#e8f8ff"/></g></g><g opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.5;.53;.88;1" dur="14s" repeatCount="indefinite"/><circle cx="44" cy="26" r="14" fill="#fff" opacity=".0"><animate attributeName="opacity" values="0;0;.9;0;0" keyTimes="0;.5;.52;.6;1" dur="14s" repeatCount="indefinite"/></circle><path d="M44 26C38 23 34 25 30 22S24 18 20 19C16 16 12 18 8 14S2 12-2 13C-6 10-10 12-14 9M44 26C48 22 52 24 56 20S62 17 66 18C70 15 74 17 78 14" fill="none" stroke="#9b6bff" stroke-width="6" stroke-linejoin="round" opacity=".45" filter="url(#rwB4)"/><path d="M44 26C38 23 34 25 30 22S24 18 20 19C16 16 12 18 8 14S2 12-2 13C-6 10-10 12-14 9M44 26C48 22 52 24 56 20S62 17 66 18C70 15 74 17 78 14" fill="none" stroke="#f4f8ff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="120" stroke-dashoffset="120"><animate attributeName="stroke-dashoffset" values="120;120;0;0" keyTimes="0;.5;.6;1" dur="14s" repeatCount="indefinite"/></path></g></svg></div>`},{id:"C1S5",kind:"sky",group:"c1",name:"Season 5",sub:"Worlds Collide",level:5,collText:"max the Season 5 pass",coll:c=>(c.maxedIds||[]).includes("C1S5"),tint:"linear-gradient(#6a4bff44,#3fd0ff22 55%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><radialGradient id="rwG5" cx=".5" cy=".3" r=".5"><stop offset="0" stop-color="#e8f4ff" stop-opacity=".9"/><stop offset=".5" stop-color="#9b8cff" stop-opacity=".35"/><stop offset="1" stop-color="#7a5cff" stop-opacity="0"/></radialGradient><filter id="rwB5" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="rwB5s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.5"/></filter></defs><ellipse cx="80" cy="22" rx="70" ry="24" fill="url(#rwG5)" style="animation:rwPulse 5s ease-in-out infinite"/><path d="M20 30C26 27 30 25 34 24S38 27 40 28C44 25 48 20 52 18S58 22 62 23C65 20 67 16 70 15S76 19 80 21C84 18 88 14 92 12S96 17 98 19C102 17 108 15 112 14S118 18 120 20C124 18 130 16 134 16" fill="none" stroke="#9b8cff" stroke-width="7" stroke-linecap="round" opacity=".55" filter="url(#rwB5)"/><path d="M20 30C26 27 30 25 34 24S38 27 40 28C44 25 48 20 52 18S58 22 62 23C65 20 67 16 70 15S76 19 80 21C84 18 88 14 92 12S96 17 98 19C102 17 108 15 112 14S118 18 120 20C124 18 130 16 134 16" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" filter="url(#rwB5s)" style="animation:rwShimmer 2.6s ease-in-out infinite"/></svg></div>`},{id:"C1S6",kind:"sky",group:"c1",name:"Season 6",sub:"Darkness Rises",level:6,collText:"max the Season 6 pass",coll:c=>(c.maxedIds||[]).includes("C1S6"),tint:"linear-gradient(#5a1a9a55,#b04bff22 60%,#0000)",art:`<svg class="rw-art rw-thumbonly" viewBox="0 0 160 90"><path d="M0 90V70q40-14 80-8t80-6v34z" fill="#6fa7c9"/><rect x="66" y="40" width="26" height="26" rx="2" fill="#8a3ad6" transform="rotate(12 79 53)"/></svg>`,isle:top=>{const xs=[];for(let x=1320;x<=1450;x+=10)xs.push(x);const pts=xs.map(x=>`${x} ${(top(x)-27).toFixed(1)}`).join(" L");
  return `<defs><linearGradient id="rwC6" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c88bff"/><stop offset="1" stop-color="#5a1aa8"/></linearGradient><filter id="rwB6i" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs>
  <g><animateMotion dur="16s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" path="M${pts}"/>
  <g transform="scale(1.8)"><ellipse cx="0" cy="14" rx="26" ry="7" fill="#b04bff" opacity=".5" filter="url(#rwB6i)"/>
  <g><animateTransform attributeName="transform" type="rotate" values="0;360;0" keyTimes="0;.5;1" dur="16s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/>
  <rect x="-15" y="-15" width="30" height="30" rx="2" fill="url(#rwC6)"/><path d="M-15 0h30M0 -15v30" stroke="#f0d8ff" stroke-width=".8" opacity=".6"/>
  <path d="M-10 -10l3 1.5M4 8l3-1.5M-8 9l2 1M6 -9l2 1M-11 2l2 1M9 1l2-1" stroke="#ffe6ff" stroke-width="1.2" stroke-linecap="round"><animate attributeName="opacity" values="1;.25;1" dur="3s" repeatCount="indefinite"/></path></g></g></g>`}},{id:"C1S7",kind:"sky",group:"c1",name:"Season 7",sub:"You Better Watch Out",level:7,collText:"max the Season 7 pass",coll:c=>(c.maxedIds||[]).includes("C1S7"),tint:"linear-gradient(#cfe8ff66,#ffffff22 70%,#0000)",art:`<div class="rw-snowL" style="animation-duration:32s;opacity:0.7"><i style="left:79.9%;top:16.3%;width:1.7px;height:1.7px"></i><i style="left:82.3%;top:5.8%;width:2.0px;height:2.0px"></i><i style="left:55.8%;top:30.6%;width:1.6px;height:1.6px"></i><i style="left:63.1%;top:25.0%;width:2.4px;height:2.4px"></i><i style="left:2.8%;top:47.9%;width:1.6px;height:1.6px"></i><i style="left:81.3%;top:25.4%;width:2.4px;height:2.4px"></i><i style="left:18.3%;top:16.1%;width:1.5px;height:1.5px"></i><i style="left:77.9%;top:26.7%;width:1.6px;height:1.6px"></i><i style="left:19.2%;top:4.0%;width:1.6px;height:1.6px"></i><i style="left:56.0%;top:21.9%;width:2.2px;height:2.2px"></i><i style="left:7.6%;top:42.0%;width:2.6px;height:2.6px"></i><i style="left:74.0%;top:37.2%;width:2.4px;height:2.4px"></i><i style="left:9.5%;top:23.1%;width:1.5px;height:1.5px"></i><i style="left:78.2%;top:26.9%;width:1.5px;height:1.5px"></i><i style="left:44.5%;top:38.8%;width:2.1px;height:2.1px"></i><i style="left:12.1%;top:46.8%;width:1.5px;height:1.5px"></i><i style="left:84.3%;top:48.7%;width:2.3px;height:2.3px"></i><i style="left:94.6%;top:26.5%;width:1.7px;height:1.7px"></i><i style="left:47.2%;top:36.9%;width:2.3px;height:2.3px"></i><i style="left:38.4%;top:47.4%;width:1.4px;height:1.4px"></i><i style="left:49.6%;top:2.0%;width:1.8px;height:1.8px"></i><i style="left:98.9%;top:5.9%;width:2.6px;height:2.6px"></i><i style="left:90.5%;top:34.4%;width:1.5px;height:1.5px"></i><i style="left:47.2%;top:34.6%;width:1.5px;height:1.5px"></i><i style="left:29.8%;top:4.6%;width:2.4px;height:2.4px"></i><i style="left:91.5%;top:46.2%;width:2.3px;height:2.3px"></i><i style="left:57.6%;top:3.1%;width:2.0px;height:2.0px"></i><i style="left:76.1%;top:37.8%;width:1.4px;height:1.4px"></i><i style="left:0.8%;top:4.4%;width:2.5px;height:2.5px"></i><i style="left:11.3%;top:19.5%;width:2.0px;height:2.0px"></i><i style="left:88.4%;top:6.8%;width:1.7px;height:1.7px"></i><i style="left:77.2%;top:4.3%;width:1.6px;height:1.6px"></i><i style="left:2.5%;top:47.9%;width:1.7px;height:1.7px"></i><i style="left:50.2%;top:19.0%;width:2.6px;height:2.6px"></i><i style="left:71.2%;top:30.1%;width:2.0px;height:2.0px"></i><i style="left:26.8%;top:42.0%;width:1.5px;height:1.5px"></i><i style="left:62.2%;top:14.8%;width:1.7px;height:1.7px"></i><i style="left:45.4%;top:9.5%;width:2.1px;height:2.1px"></i><i style="left:7.1%;top:0.9%;width:1.6px;height:1.6px"></i><i style="left:9.0%;top:43.9%;width:2.0px;height:2.0px"></i><i style="left:67.9%;top:39.0%;width:1.6px;height:1.6px"></i><i style="left:95.1%;top:19.2%;width:2.0px;height:2.0px"></i><i style="left:48.8%;top:34.8%;width:2.3px;height:2.3px"></i><i style="left:19.4%;top:41.4%;width:1.9px;height:1.9px"></i><i style="left:25.1%;top:43.2%;width:2.4px;height:2.4px"></i><i style="left:85.8%;top:16.2%;width:2.5px;height:2.5px"></i><i style="left:77.6%;top:48.5%;width:2.3px;height:2.3px"></i><i style="left:100.0%;top:23.9%;width:2.3px;height:2.3px"></i><i style="left:78.1%;top:26.2%;width:2.0px;height:2.0px"></i><i style="left:40.0%;top:43.4%;width:1.9px;height:1.9px"></i><i style="left:74.7%;top:28.1%;width:2.2px;height:2.2px"></i><i style="left:30.9%;top:3.9%;width:2.2px;height:2.2px"></i><i style="left:14.5%;top:18.0%;width:2.3px;height:2.3px"></i><i style="left:4.9%;top:45.6%;width:2.1px;height:2.1px"></i><i style="left:56.1%;top:33.9%;width:1.5px;height:1.5px"></i><i style="left:2.2%;top:36.0%;width:2.1px;height:2.1px"></i><i style="left:63.9%;top:41.2%;width:1.7px;height:1.7px"></i><i style="left:16.1%;top:48.4%;width:1.5px;height:1.5px"></i><i style="left:51.6%;top:31.2%;width:2.5px;height:2.5px"></i><i style="left:8.7%;top:35.1%;width:1.5px;height:1.5px"></i><i style="left:45.4%;top:31.0%;width:2.4px;height:2.4px"></i><i style="left:4.7%;top:37.4%;width:1.6px;height:1.6px"></i><i style="left:40.5%;top:49.1%;width:2.4px;height:2.4px"></i><i style="left:7.7%;top:0.2%;width:1.4px;height:1.4px"></i><i style="left:78.1%;top:1.9%;width:2.3px;height:2.3px"></i><i style="left:80.7%;top:40.9%;width:2.5px;height:2.5px"></i><i style="left:63.3%;top:41.2%;width:2.1px;height:2.1px"></i><i style="left:66.8%;top:3.5%;width:2.1px;height:2.1px"></i><i style="left:99.0%;top:19.4%;width:2.3px;height:2.3px"></i><i style="left:17.8%;top:24.1%;width:2.0px;height:2.0px"></i><i style="left:76.9%;top:16.1%;width:2.0px;height:2.0px"></i><i style="left:19.0%;top:28.9%;width:2.5px;height:2.5px"></i><i style="left:38.7%;top:33.0%;width:2.1px;height:2.1px"></i><i style="left:19.6%;top:34.8%;width:1.7px;height:1.7px"></i><i style="left:61.4%;top:49.7%;width:1.8px;height:1.8px"></i><i style="left:66.9%;top:17.0%;width:2.2px;height:2.2px"></i><i style="left:19.1%;top:25.0%;width:2.3px;height:2.3px"></i><i style="left:21.3%;top:17.7%;width:1.7px;height:1.7px"></i><i style="left:15.8%;top:33.5%;width:2.4px;height:2.4px"></i><i style="left:52.7%;top:22.3%;width:1.8px;height:1.8px"></i><i style="left:23.9%;top:47.1%;width:2.0px;height:2.0px"></i><i style="left:68.2%;top:14.0%;width:1.6px;height:1.6px"></i><i style="left:0.9%;top:14.8%;width:1.9px;height:1.9px"></i><i style="left:52.1%;top:30.8%;width:2.2px;height:2.2px"></i><i style="left:87.7%;top:40.1%;width:2.2px;height:2.2px"></i><i style="left:80.5%;top:27.1%;width:2.0px;height:2.0px"></i><i style="left:91.5%;top:44.7%;width:1.9px;height:1.9px"></i><i style="left:86.7%;top:21.5%;width:2.3px;height:2.3px"></i><i style="left:2.4%;top:29.7%;width:2.5px;height:2.5px"></i><i style="left:43.9%;top:43.5%;width:2.2px;height:2.2px"></i><i style="left:2.0%;top:3.8%;width:1.8px;height:1.8px"></i><i style="left:97.1%;top:32.8%;width:2.1px;height:2.1px"></i><i style="left:86.0%;top:17.5%;width:1.6px;height:1.6px"></i><i style="left:44.6%;top:45.4%;width:1.6px;height:1.6px"></i><i style="left:49.3%;top:14.7%;width:1.8px;height:1.8px"></i><i style="left:9.2%;top:45.4%;width:1.7px;height:1.7px"></i><i style="left:78.9%;top:8.6%;width:1.9px;height:1.9px"></i><i style="left:2.4%;top:29.4%;width:2.0px;height:2.0px"></i><i style="left:43.2%;top:10.0%;width:2.2px;height:2.2px"></i><i style="left:3.6%;top:46.7%;width:2.0px;height:2.0px"></i><i style="left:61.1%;top:21.2%;width:1.4px;height:1.4px"></i><i style="left:3.0%;top:36.3%;width:2.0px;height:2.0px"></i><i style="left:27.8%;top:26.9%;width:2.4px;height:2.4px"></i><i style="left:51.0%;top:25.9%;width:2.1px;height:2.1px"></i><i style="left:87.4%;top:1.6%;width:2.2px;height:2.2px"></i><i style="left:57.6%;top:35.8%;width:1.6px;height:1.6px"></i><i style="left:82.9%;top:39.7%;width:1.7px;height:1.7px"></i><i style="left:94.8%;top:2.6%;width:2.1px;height:2.1px"></i><i style="left:8.6%;top:9.4%;width:2.2px;height:2.2px"></i><i style="left:70.5%;top:24.0%;width:1.7px;height:1.7px"></i><i style="left:54.5%;top:22.4%;width:1.9px;height:1.9px"></i><i style="left:41.0%;top:23.1%;width:1.8px;height:1.8px"></i><i style="left:12.2%;top:24.8%;width:1.7px;height:1.7px"></i><i style="left:79.3%;top:47.8%;width:2.3px;height:2.3px"></i><i style="left:33.0%;top:23.8%;width:2.3px;height:2.3px"></i><i style="left:22.9%;top:40.0%;width:1.5px;height:1.5px"></i><i style="left:96.8%;top:27.8%;width:2.3px;height:2.3px"></i><i style="left:60.0%;top:42.5%;width:1.9px;height:1.9px"></i><i style="left:9.1%;top:10.3%;width:2.3px;height:2.3px"></i><i style="left:98.4%;top:11.4%;width:2.0px;height:2.0px"></i><i style="left:78.1%;top:15.2%;width:1.7px;height:1.7px"></i><i style="left:76.4%;top:5.8%;width:1.8px;height:1.8px"></i><i style="left:59.5%;top:24.8%;width:2.5px;height:2.5px"></i><i style="left:48.4%;top:20.5%;width:1.6px;height:1.6px"></i><i style="left:81.6%;top:2.5%;width:1.4px;height:1.4px"></i><i style="left:36.5%;top:40.2%;width:1.7px;height:1.7px"></i><i style="left:46.8%;top:4.6%;width:1.7px;height:1.7px"></i><i style="left:94.0%;top:43.0%;width:1.5px;height:1.5px"></i><i style="left:95.5%;top:23.4%;width:1.6px;height:1.6px"></i><i style="left:36.7%;top:48.1%;width:1.6px;height:1.6px"></i><i style="left:79.9%;top:66.3%;width:1.7px;height:1.7px"></i><i style="left:82.3%;top:55.8%;width:2.0px;height:2.0px"></i><i style="left:55.8%;top:80.6%;width:1.6px;height:1.6px"></i><i style="left:63.1%;top:75.0%;width:2.4px;height:2.4px"></i><i style="left:2.8%;top:97.9%;width:1.6px;height:1.6px"></i><i style="left:81.3%;top:75.4%;width:2.4px;height:2.4px"></i><i style="left:18.3%;top:66.1%;width:1.5px;height:1.5px"></i><i style="left:77.9%;top:76.7%;width:1.6px;height:1.6px"></i><i style="left:19.2%;top:54.0%;width:1.6px;height:1.6px"></i><i style="left:56.0%;top:71.9%;width:2.2px;height:2.2px"></i><i style="left:7.6%;top:92.0%;width:2.6px;height:2.6px"></i><i style="left:74.0%;top:87.2%;width:2.4px;height:2.4px"></i><i style="left:9.5%;top:73.1%;width:1.5px;height:1.5px"></i><i style="left:78.2%;top:76.9%;width:1.5px;height:1.5px"></i><i style="left:44.5%;top:88.8%;width:2.1px;height:2.1px"></i><i style="left:12.1%;top:96.8%;width:1.5px;height:1.5px"></i><i style="left:84.3%;top:98.7%;width:2.3px;height:2.3px"></i><i style="left:94.6%;top:76.5%;width:1.7px;height:1.7px"></i><i style="left:47.2%;top:86.9%;width:2.3px;height:2.3px"></i><i style="left:38.4%;top:97.4%;width:1.4px;height:1.4px"></i><i style="left:49.6%;top:52.0%;width:1.8px;height:1.8px"></i><i style="left:98.9%;top:55.9%;width:2.6px;height:2.6px"></i><i style="left:90.5%;top:84.4%;width:1.5px;height:1.5px"></i><i style="left:47.2%;top:84.6%;width:1.5px;height:1.5px"></i><i style="left:29.8%;top:54.6%;width:2.4px;height:2.4px"></i><i style="left:91.5%;top:96.2%;width:2.3px;height:2.3px"></i><i style="left:57.6%;top:53.1%;width:2.0px;height:2.0px"></i><i style="left:76.1%;top:87.8%;width:1.4px;height:1.4px"></i><i style="left:0.8%;top:54.4%;width:2.5px;height:2.5px"></i><i style="left:11.3%;top:69.5%;width:2.0px;height:2.0px"></i><i style="left:88.4%;top:56.8%;width:1.7px;height:1.7px"></i><i style="left:77.2%;top:54.3%;width:1.6px;height:1.6px"></i><i style="left:2.5%;top:97.9%;width:1.7px;height:1.7px"></i><i style="left:50.2%;top:69.0%;width:2.6px;height:2.6px"></i><i style="left:71.2%;top:80.1%;width:2.0px;height:2.0px"></i><i style="left:26.8%;top:92.0%;width:1.5px;height:1.5px"></i><i style="left:62.2%;top:64.8%;width:1.7px;height:1.7px"></i><i style="left:45.4%;top:59.5%;width:2.1px;height:2.1px"></i><i style="left:7.1%;top:50.9%;width:1.6px;height:1.6px"></i><i style="left:9.0%;top:93.9%;width:2.0px;height:2.0px"></i><i style="left:67.9%;top:89.0%;width:1.6px;height:1.6px"></i><i style="left:95.1%;top:69.2%;width:2.0px;height:2.0px"></i><i style="left:48.8%;top:84.8%;width:2.3px;height:2.3px"></i><i style="left:19.4%;top:91.4%;width:1.9px;height:1.9px"></i><i style="left:25.1%;top:93.2%;width:2.4px;height:2.4px"></i><i style="left:85.8%;top:66.2%;width:2.5px;height:2.5px"></i><i style="left:77.6%;top:98.5%;width:2.3px;height:2.3px"></i><i style="left:100.0%;top:73.9%;width:2.3px;height:2.3px"></i><i style="left:78.1%;top:76.2%;width:2.0px;height:2.0px"></i><i style="left:40.0%;top:93.4%;width:1.9px;height:1.9px"></i><i style="left:74.7%;top:78.1%;width:2.2px;height:2.2px"></i><i style="left:30.9%;top:53.9%;width:2.2px;height:2.2px"></i><i style="left:14.5%;top:68.0%;width:2.3px;height:2.3px"></i><i style="left:4.9%;top:95.6%;width:2.1px;height:2.1px"></i><i style="left:56.1%;top:83.9%;width:1.5px;height:1.5px"></i><i style="left:2.2%;top:86.0%;width:2.1px;height:2.1px"></i><i style="left:63.9%;top:91.2%;width:1.7px;height:1.7px"></i><i style="left:16.1%;top:98.4%;width:1.5px;height:1.5px"></i><i style="left:51.6%;top:81.2%;width:2.5px;height:2.5px"></i><i style="left:8.7%;top:85.1%;width:1.5px;height:1.5px"></i><i style="left:45.4%;top:81.0%;width:2.4px;height:2.4px"></i><i style="left:4.7%;top:87.4%;width:1.6px;height:1.6px"></i><i style="left:40.5%;top:99.1%;width:2.4px;height:2.4px"></i><i style="left:7.7%;top:50.2%;width:1.4px;height:1.4px"></i><i style="left:78.1%;top:51.9%;width:2.3px;height:2.3px"></i><i style="left:80.7%;top:90.9%;width:2.5px;height:2.5px"></i><i style="left:63.3%;top:91.2%;width:2.1px;height:2.1px"></i><i style="left:66.8%;top:53.5%;width:2.1px;height:2.1px"></i><i style="left:99.0%;top:69.4%;width:2.3px;height:2.3px"></i><i style="left:17.8%;top:74.1%;width:2.0px;height:2.0px"></i><i style="left:76.9%;top:66.1%;width:2.0px;height:2.0px"></i><i style="left:19.0%;top:78.9%;width:2.5px;height:2.5px"></i><i style="left:38.7%;top:83.0%;width:2.1px;height:2.1px"></i><i style="left:19.6%;top:84.8%;width:1.7px;height:1.7px"></i><i style="left:61.4%;top:99.7%;width:1.8px;height:1.8px"></i><i style="left:66.9%;top:67.0%;width:2.2px;height:2.2px"></i><i style="left:19.1%;top:75.0%;width:2.3px;height:2.3px"></i><i style="left:21.3%;top:67.7%;width:1.7px;height:1.7px"></i><i style="left:15.8%;top:83.5%;width:2.4px;height:2.4px"></i><i style="left:52.7%;top:72.3%;width:1.8px;height:1.8px"></i><i style="left:23.9%;top:97.1%;width:2.0px;height:2.0px"></i><i style="left:68.2%;top:64.0%;width:1.6px;height:1.6px"></i><i style="left:0.9%;top:64.8%;width:1.9px;height:1.9px"></i><i style="left:52.1%;top:80.8%;width:2.2px;height:2.2px"></i><i style="left:87.7%;top:90.1%;width:2.2px;height:2.2px"></i><i style="left:80.5%;top:77.1%;width:2.0px;height:2.0px"></i><i style="left:91.5%;top:94.7%;width:1.9px;height:1.9px"></i><i style="left:86.7%;top:71.5%;width:2.3px;height:2.3px"></i><i style="left:2.4%;top:79.7%;width:2.5px;height:2.5px"></i><i style="left:43.9%;top:93.5%;width:2.2px;height:2.2px"></i><i style="left:2.0%;top:53.8%;width:1.8px;height:1.8px"></i><i style="left:97.1%;top:82.8%;width:2.1px;height:2.1px"></i><i style="left:86.0%;top:67.5%;width:1.6px;height:1.6px"></i><i style="left:44.6%;top:95.4%;width:1.6px;height:1.6px"></i><i style="left:49.3%;top:64.7%;width:1.8px;height:1.8px"></i><i style="left:9.2%;top:95.4%;width:1.7px;height:1.7px"></i><i style="left:78.9%;top:58.6%;width:1.9px;height:1.9px"></i><i style="left:2.4%;top:79.4%;width:2.0px;height:2.0px"></i><i style="left:43.2%;top:60.0%;width:2.2px;height:2.2px"></i><i style="left:3.6%;top:96.7%;width:2.0px;height:2.0px"></i><i style="left:61.1%;top:71.2%;width:1.4px;height:1.4px"></i><i style="left:3.0%;top:86.3%;width:2.0px;height:2.0px"></i><i style="left:27.8%;top:76.9%;width:2.4px;height:2.4px"></i><i style="left:51.0%;top:75.9%;width:2.1px;height:2.1px"></i><i style="left:87.4%;top:51.6%;width:2.2px;height:2.2px"></i><i style="left:57.6%;top:85.8%;width:1.6px;height:1.6px"></i><i style="left:82.9%;top:89.7%;width:1.7px;height:1.7px"></i><i style="left:94.8%;top:52.6%;width:2.1px;height:2.1px"></i><i style="left:8.6%;top:59.4%;width:2.2px;height:2.2px"></i><i style="left:70.5%;top:74.0%;width:1.7px;height:1.7px"></i><i style="left:54.5%;top:72.4%;width:1.9px;height:1.9px"></i><i style="left:41.0%;top:73.1%;width:1.8px;height:1.8px"></i><i style="left:12.2%;top:74.8%;width:1.7px;height:1.7px"></i><i style="left:79.3%;top:97.8%;width:2.3px;height:2.3px"></i><i style="left:33.0%;top:73.8%;width:2.3px;height:2.3px"></i><i style="left:22.9%;top:90.0%;width:1.5px;height:1.5px"></i><i style="left:96.8%;top:77.8%;width:2.3px;height:2.3px"></i><i style="left:60.0%;top:92.5%;width:1.9px;height:1.9px"></i><i style="left:9.1%;top:60.3%;width:2.3px;height:2.3px"></i><i style="left:98.4%;top:61.4%;width:2.0px;height:2.0px"></i><i style="left:78.1%;top:65.2%;width:1.7px;height:1.7px"></i><i style="left:76.4%;top:55.8%;width:1.8px;height:1.8px"></i><i style="left:59.5%;top:74.8%;width:2.5px;height:2.5px"></i><i style="left:48.4%;top:70.5%;width:1.6px;height:1.6px"></i><i style="left:81.6%;top:52.5%;width:1.4px;height:1.4px"></i><i style="left:36.5%;top:90.2%;width:1.7px;height:1.7px"></i><i style="left:46.8%;top:54.6%;width:1.7px;height:1.7px"></i><i style="left:94.0%;top:93.0%;width:1.5px;height:1.5px"></i><i style="left:95.5%;top:73.4%;width:1.6px;height:1.6px"></i><i style="left:36.7%;top:98.1%;width:1.6px;height:1.6px"></i></div><div class="rw-snowL" style="animation-duration:21s;opacity:0.85"><i style="left:76.2%;top:46.8%;width:3.7px;height:3.7px"></i><i style="left:75.6%;top:46.2%;width:2.6px;height:2.6px"></i><i style="left:69.5%;top:48.1%;width:3.1px;height:3.1px"></i><i style="left:1.5%;top:14.5%;width:3.0px;height:3.0px"></i><i style="left:41.3%;top:36.2%;width:2.6px;height:2.6px"></i><i style="left:0.7%;top:32.9%;width:3.8px;height:3.8px"></i><i style="left:48.3%;top:34.0%;width:3.4px;height:3.4px"></i><i style="left:67.1%;top:39.7%;width:2.4px;height:2.4px"></i><i style="left:70.3%;top:21.8%;width:2.9px;height:2.9px"></i><i style="left:80.3%;top:6.5%;width:3.7px;height:3.7px"></i><i style="left:81.2%;top:41.7%;width:3.7px;height:3.7px"></i><i style="left:21.8%;top:29.7%;width:3.7px;height:3.7px"></i><i style="left:54.3%;top:34.1%;width:2.5px;height:2.5px"></i><i style="left:66.8%;top:1.3%;width:3.1px;height:3.1px"></i><i style="left:2.7%;top:15.4%;width:2.6px;height:2.6px"></i><i style="left:27.5%;top:6.4%;width:3.4px;height:3.4px"></i><i style="left:52.7%;top:38.7%;width:3.5px;height:3.5px"></i><i style="left:71.0%;top:30.2%;width:3.1px;height:3.1px"></i><i style="left:77.0%;top:21.6%;width:2.9px;height:2.9px"></i><i style="left:39.7%;top:1.2%;width:2.7px;height:2.7px"></i><i style="left:62.2%;top:19.6%;width:3.0px;height:3.0px"></i><i style="left:9.6%;top:7.7%;width:3.6px;height:3.6px"></i><i style="left:80.0%;top:17.9%;width:3.7px;height:3.7px"></i><i style="left:57.2%;top:37.4%;width:2.6px;height:2.6px"></i><i style="left:95.7%;top:22.7%;width:2.6px;height:2.6px"></i><i style="left:6.7%;top:3.2%;width:2.4px;height:2.4px"></i><i style="left:77.7%;top:39.7%;width:2.8px;height:2.8px"></i><i style="left:29.5%;top:45.6%;width:2.7px;height:2.7px"></i><i style="left:90.1%;top:41.2%;width:3.0px;height:3.0px"></i><i style="left:45.7%;top:20.2%;width:2.9px;height:2.9px"></i><i style="left:70.4%;top:33.9%;width:3.8px;height:3.8px"></i><i style="left:12.0%;top:15.4%;width:3.1px;height:3.1px"></i><i style="left:79.1%;top:49.6%;width:3.5px;height:3.5px"></i><i style="left:9.4%;top:38.1%;width:2.7px;height:2.7px"></i><i style="left:43.1%;top:3.7%;width:2.4px;height:2.4px"></i><i style="left:42.9%;top:43.9%;width:2.8px;height:2.8px"></i><i style="left:2.9%;top:34.5%;width:2.8px;height:2.8px"></i><i style="left:8.6%;top:10.1%;width:3.6px;height:3.6px"></i><i style="left:90.1%;top:24.9%;width:3.1px;height:3.1px"></i><i style="left:69.1%;top:17.2%;width:2.9px;height:2.9px"></i><i style="left:78.0%;top:33.3%;width:3.6px;height:3.6px"></i><i style="left:57.0%;top:41.3%;width:3.6px;height:3.6px"></i><i style="left:23.7%;top:32.0%;width:3.2px;height:3.2px"></i><i style="left:16.1%;top:11.0%;width:2.9px;height:2.9px"></i><i style="left:94.7%;top:1.7%;width:3.7px;height:3.7px"></i><i style="left:95.0%;top:20.1%;width:3.3px;height:3.3px"></i><i style="left:30.3%;top:2.1%;width:2.4px;height:2.4px"></i><i style="left:73.1%;top:11.5%;width:3.1px;height:3.1px"></i><i style="left:28.6%;top:0.5%;width:2.9px;height:2.9px"></i><i style="left:46.0%;top:48.1%;width:3.1px;height:3.1px"></i><i style="left:97.1%;top:20.0%;width:3.6px;height:3.6px"></i><i style="left:51.7%;top:1.1%;width:3.7px;height:3.7px"></i><i style="left:68.7%;top:28.9%;width:3.0px;height:3.0px"></i><i style="left:0.8%;top:43.7%;width:2.5px;height:2.5px"></i><i style="left:10.8%;top:38.8%;width:2.8px;height:2.8px"></i><i style="left:33.8%;top:13.7%;width:3.1px;height:3.1px"></i><i style="left:78.9%;top:16.6%;width:2.6px;height:2.6px"></i><i style="left:55.1%;top:17.7%;width:3.7px;height:3.7px"></i><i style="left:6.2%;top:20.9%;width:3.0px;height:3.0px"></i><i style="left:80.9%;top:9.4%;width:3.5px;height:3.5px"></i><i style="left:55.1%;top:41.5%;width:3.5px;height:3.5px"></i><i style="left:50.3%;top:36.1%;width:2.6px;height:2.6px"></i><i style="left:75.4%;top:10.6%;width:3.2px;height:3.2px"></i><i style="left:16.6%;top:47.4%;width:3.0px;height:3.0px"></i><i style="left:65.6%;top:25.4%;width:3.4px;height:3.4px"></i><i style="left:19.5%;top:38.7%;width:2.9px;height:2.9px"></i><i style="left:64.2%;top:46.6%;width:3.3px;height:3.3px"></i><i style="left:75.5%;top:24.5%;width:3.1px;height:3.1px"></i><i style="left:91.3%;top:23.6%;width:2.5px;height:2.5px"></i><i style="left:31.2%;top:23.8%;width:2.4px;height:2.4px"></i><i style="left:9.8%;top:28.5%;width:2.6px;height:2.6px"></i><i style="left:94.2%;top:6.0%;width:2.8px;height:2.8px"></i><i style="left:9.4%;top:19.1%;width:2.4px;height:2.4px"></i><i style="left:61.2%;top:6.9%;width:2.6px;height:2.6px"></i><i style="left:35.3%;top:5.7%;width:2.8px;height:2.8px"></i><i style="left:94.1%;top:15.9%;width:3.4px;height:3.4px"></i><i style="left:65.7%;top:33.7%;width:3.0px;height:3.0px"></i><i style="left:44.1%;top:32.5%;width:2.6px;height:2.6px"></i><i style="left:4.5%;top:5.3%;width:2.4px;height:2.4px"></i><i style="left:46.5%;top:4.6%;width:3.0px;height:3.0px"></i><i style="left:76.2%;top:96.8%;width:3.7px;height:3.7px"></i><i style="left:75.6%;top:96.2%;width:2.6px;height:2.6px"></i><i style="left:69.5%;top:98.1%;width:3.1px;height:3.1px"></i><i style="left:1.5%;top:64.5%;width:3.0px;height:3.0px"></i><i style="left:41.3%;top:86.2%;width:2.6px;height:2.6px"></i><i style="left:0.7%;top:82.9%;width:3.8px;height:3.8px"></i><i style="left:48.3%;top:84.0%;width:3.4px;height:3.4px"></i><i style="left:67.1%;top:89.7%;width:2.4px;height:2.4px"></i><i style="left:70.3%;top:71.8%;width:2.9px;height:2.9px"></i><i style="left:80.3%;top:56.5%;width:3.7px;height:3.7px"></i><i style="left:81.2%;top:91.7%;width:3.7px;height:3.7px"></i><i style="left:21.8%;top:79.7%;width:3.7px;height:3.7px"></i><i style="left:54.3%;top:84.1%;width:2.5px;height:2.5px"></i><i style="left:66.8%;top:51.3%;width:3.1px;height:3.1px"></i><i style="left:2.7%;top:65.4%;width:2.6px;height:2.6px"></i><i style="left:27.5%;top:56.4%;width:3.4px;height:3.4px"></i><i style="left:52.7%;top:88.7%;width:3.5px;height:3.5px"></i><i style="left:71.0%;top:80.2%;width:3.1px;height:3.1px"></i><i style="left:77.0%;top:71.6%;width:2.9px;height:2.9px"></i><i style="left:39.7%;top:51.2%;width:2.7px;height:2.7px"></i><i style="left:62.2%;top:69.6%;width:3.0px;height:3.0px"></i><i style="left:9.6%;top:57.7%;width:3.6px;height:3.6px"></i><i style="left:80.0%;top:67.9%;width:3.7px;height:3.7px"></i><i style="left:57.2%;top:87.4%;width:2.6px;height:2.6px"></i><i style="left:95.7%;top:72.7%;width:2.6px;height:2.6px"></i><i style="left:6.7%;top:53.2%;width:2.4px;height:2.4px"></i><i style="left:77.7%;top:89.7%;width:2.8px;height:2.8px"></i><i style="left:29.5%;top:95.6%;width:2.7px;height:2.7px"></i><i style="left:90.1%;top:91.2%;width:3.0px;height:3.0px"></i><i style="left:45.7%;top:70.2%;width:2.9px;height:2.9px"></i><i style="left:70.4%;top:83.9%;width:3.8px;height:3.8px"></i><i style="left:12.0%;top:65.4%;width:3.1px;height:3.1px"></i><i style="left:79.1%;top:99.6%;width:3.5px;height:3.5px"></i><i style="left:9.4%;top:88.1%;width:2.7px;height:2.7px"></i><i style="left:43.1%;top:53.7%;width:2.4px;height:2.4px"></i><i style="left:42.9%;top:93.9%;width:2.8px;height:2.8px"></i><i style="left:2.9%;top:84.5%;width:2.8px;height:2.8px"></i><i style="left:8.6%;top:60.1%;width:3.6px;height:3.6px"></i><i style="left:90.1%;top:74.9%;width:3.1px;height:3.1px"></i><i style="left:69.1%;top:67.2%;width:2.9px;height:2.9px"></i><i style="left:78.0%;top:83.3%;width:3.6px;height:3.6px"></i><i style="left:57.0%;top:91.3%;width:3.6px;height:3.6px"></i><i style="left:23.7%;top:82.0%;width:3.2px;height:3.2px"></i><i style="left:16.1%;top:61.0%;width:2.9px;height:2.9px"></i><i style="left:94.7%;top:51.7%;width:3.7px;height:3.7px"></i><i style="left:95.0%;top:70.1%;width:3.3px;height:3.3px"></i><i style="left:30.3%;top:52.1%;width:2.4px;height:2.4px"></i><i style="left:73.1%;top:61.5%;width:3.1px;height:3.1px"></i><i style="left:28.6%;top:50.5%;width:2.9px;height:2.9px"></i><i style="left:46.0%;top:98.1%;width:3.1px;height:3.1px"></i><i style="left:97.1%;top:70.0%;width:3.6px;height:3.6px"></i><i style="left:51.7%;top:51.1%;width:3.7px;height:3.7px"></i><i style="left:68.7%;top:78.9%;width:3.0px;height:3.0px"></i><i style="left:0.8%;top:93.7%;width:2.5px;height:2.5px"></i><i style="left:10.8%;top:88.8%;width:2.8px;height:2.8px"></i><i style="left:33.8%;top:63.7%;width:3.1px;height:3.1px"></i><i style="left:78.9%;top:66.6%;width:2.6px;height:2.6px"></i><i style="left:55.1%;top:67.7%;width:3.7px;height:3.7px"></i><i style="left:6.2%;top:70.9%;width:3.0px;height:3.0px"></i><i style="left:80.9%;top:59.4%;width:3.5px;height:3.5px"></i><i style="left:55.1%;top:91.5%;width:3.5px;height:3.5px"></i><i style="left:50.3%;top:86.1%;width:2.6px;height:2.6px"></i><i style="left:75.4%;top:60.6%;width:3.2px;height:3.2px"></i><i style="left:16.6%;top:97.4%;width:3.0px;height:3.0px"></i><i style="left:65.6%;top:75.4%;width:3.4px;height:3.4px"></i><i style="left:19.5%;top:88.7%;width:2.9px;height:2.9px"></i><i style="left:64.2%;top:96.6%;width:3.3px;height:3.3px"></i><i style="left:75.5%;top:74.5%;width:3.1px;height:3.1px"></i><i style="left:91.3%;top:73.6%;width:2.5px;height:2.5px"></i><i style="left:31.2%;top:73.8%;width:2.4px;height:2.4px"></i><i style="left:9.8%;top:78.5%;width:2.6px;height:2.6px"></i><i style="left:94.2%;top:56.0%;width:2.8px;height:2.8px"></i><i style="left:9.4%;top:69.1%;width:2.4px;height:2.4px"></i><i style="left:61.2%;top:56.9%;width:2.6px;height:2.6px"></i><i style="left:35.3%;top:55.7%;width:2.8px;height:2.8px"></i><i style="left:94.1%;top:65.9%;width:3.4px;height:3.4px"></i><i style="left:65.7%;top:83.7%;width:3.0px;height:3.0px"></i><i style="left:44.1%;top:82.5%;width:2.6px;height:2.6px"></i><i style="left:4.5%;top:55.3%;width:2.4px;height:2.4px"></i><i style="left:46.5%;top:54.6%;width:3.0px;height:3.0px"></i></div><div class="rw-snowL" style="animation-duration:13s;opacity:0.95"><i style="left:57.2%;top:12.0%;width:5.0px;height:5.0px"></i><i style="left:51.0%;top:15.9%;width:4.7px;height:4.7px"></i><i style="left:3.4%;top:27.4%;width:4.1px;height:4.1px"></i><i style="left:94.8%;top:27.7%;width:4.7px;height:4.7px"></i><i style="left:21.5%;top:4.0%;width:4.1px;height:4.1px"></i><i style="left:35.0%;top:8.7%;width:5.4px;height:5.4px"></i><i style="left:29.8%;top:21.2%;width:4.5px;height:4.5px"></i><i style="left:36.8%;top:8.9%;width:5.0px;height:5.0px"></i><i style="left:83.4%;top:28.4%;width:4.2px;height:4.2px"></i><i style="left:76.9%;top:1.7%;width:5.0px;height:5.0px"></i><i style="left:43.7%;top:9.6%;width:5.6px;height:5.6px"></i><i style="left:7.3%;top:16.0%;width:5.0px;height:5.0px"></i><i style="left:4.4%;top:38.1%;width:3.8px;height:3.8px"></i><i style="left:17.6%;top:43.8%;width:3.9px;height:3.9px"></i><i style="left:86.9%;top:8.1%;width:4.5px;height:4.5px"></i><i style="left:29.9%;top:32.6%;width:4.9px;height:4.9px"></i><i style="left:17.0%;top:13.1%;width:4.7px;height:4.7px"></i><i style="left:91.2%;top:23.9%;width:5.0px;height:5.0px"></i><i style="left:80.6%;top:33.9%;width:5.3px;height:5.3px"></i><i style="left:38.1%;top:36.5%;width:4.0px;height:4.0px"></i><i style="left:20.6%;top:3.1%;width:5.3px;height:5.3px"></i><i style="left:17.4%;top:23.6%;width:4.4px;height:4.4px"></i><i style="left:28.0%;top:6.6%;width:4.6px;height:4.6px"></i><i style="left:49.3%;top:26.4%;width:5.0px;height:5.0px"></i><i style="left:87.6%;top:26.8%;width:4.8px;height:4.8px"></i><i style="left:17.7%;top:18.8%;width:4.4px;height:4.4px"></i><i style="left:70.4%;top:6.3%;width:4.7px;height:4.7px"></i><i style="left:23.1%;top:44.6%;width:4.1px;height:4.1px"></i><i style="left:57.4%;top:15.9%;width:4.9px;height:4.9px"></i><i style="left:2.3%;top:38.9%;width:4.3px;height:4.3px"></i><i style="left:39.6%;top:29.7%;width:5.5px;height:5.5px"></i><i style="left:56.3%;top:26.2%;width:4.0px;height:4.0px"></i><i style="left:16.4%;top:9.0%;width:5.3px;height:5.3px"></i><i style="left:1.9%;top:40.6%;width:4.4px;height:4.4px"></i><i style="left:76.9%;top:23.3%;width:5.4px;height:5.4px"></i><i style="left:38.8%;top:8.2%;width:4.5px;height:4.5px"></i><i style="left:57.2%;top:62.0%;width:5.0px;height:5.0px"></i><i style="left:51.0%;top:65.9%;width:4.7px;height:4.7px"></i><i style="left:3.4%;top:77.4%;width:4.1px;height:4.1px"></i><i style="left:94.8%;top:77.7%;width:4.7px;height:4.7px"></i><i style="left:21.5%;top:54.0%;width:4.1px;height:4.1px"></i><i style="left:35.0%;top:58.7%;width:5.4px;height:5.4px"></i><i style="left:29.8%;top:71.2%;width:4.5px;height:4.5px"></i><i style="left:36.8%;top:58.9%;width:5.0px;height:5.0px"></i><i style="left:83.4%;top:78.4%;width:4.2px;height:4.2px"></i><i style="left:76.9%;top:51.7%;width:5.0px;height:5.0px"></i><i style="left:43.7%;top:59.6%;width:5.6px;height:5.6px"></i><i style="left:7.3%;top:66.0%;width:5.0px;height:5.0px"></i><i style="left:4.4%;top:88.1%;width:3.8px;height:3.8px"></i><i style="left:17.6%;top:93.8%;width:3.9px;height:3.9px"></i><i style="left:86.9%;top:58.1%;width:4.5px;height:4.5px"></i><i style="left:29.9%;top:82.6%;width:4.9px;height:4.9px"></i><i style="left:17.0%;top:63.1%;width:4.7px;height:4.7px"></i><i style="left:91.2%;top:73.9%;width:5.0px;height:5.0px"></i><i style="left:80.6%;top:83.9%;width:5.3px;height:5.3px"></i><i style="left:38.1%;top:86.5%;width:4.0px;height:4.0px"></i><i style="left:20.6%;top:53.1%;width:5.3px;height:5.3px"></i><i style="left:17.4%;top:73.6%;width:4.4px;height:4.4px"></i><i style="left:28.0%;top:56.6%;width:4.6px;height:4.6px"></i><i style="left:49.3%;top:76.4%;width:5.0px;height:5.0px"></i><i style="left:87.6%;top:76.8%;width:4.8px;height:4.8px"></i><i style="left:17.7%;top:68.8%;width:4.4px;height:4.4px"></i><i style="left:70.4%;top:56.3%;width:4.7px;height:4.7px"></i><i style="left:23.1%;top:94.6%;width:4.1px;height:4.1px"></i><i style="left:57.4%;top:65.9%;width:4.9px;height:4.9px"></i><i style="left:2.3%;top:88.9%;width:4.3px;height:4.3px"></i><i style="left:39.6%;top:79.7%;width:5.5px;height:5.5px"></i><i style="left:56.3%;top:76.2%;width:4.0px;height:4.0px"></i><i style="left:16.4%;top:59.0%;width:5.3px;height:5.3px"></i><i style="left:1.9%;top:90.6%;width:4.4px;height:4.4px"></i><i style="left:76.9%;top:73.3%;width:5.4px;height:5.4px"></i><i style="left:38.8%;top:58.2%;width:4.5px;height:4.5px"></i></div><div class="rw-snowD"></div><div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><filter id="rwB7" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter></defs><g filter="url(#rwB7)" style="animation:rwDrift 20s ease-in-out infinite alternate"><path d="M-240 22Q-200 30-160 22T-80 22T0 26Q40 14 80 22T160 18T240 22T320 18T400 22" fill="none" stroke="#7affc8" stroke-width="7" opacity=".3"/></g><g filter="url(#rwB7)" style="animation:rwDrift 26s ease-in-out infinite alternate-reverse"><path d="M-240 30Q-190 20-140 28T-40 30T0 32Q50 20 90 28T160 24T260 28T360 24T420 28" fill="none" stroke="#7ac8ff" stroke-width="5" opacity=".24"/></g></svg></div>`},{id:"C1S8",kind:"sky",group:"c1",name:"Season 8",sub:"X Marks the Spot",level:8,collText:"max the Season 8 pass",coll:c=>(c.maxedIds||[]).includes("C1S8"),tint:"linear-gradient(#ff7a3a33,#ffb85a22 60%,#0000)",art:`<svg class="rw-art rw-thumbonly" viewBox="0 0 160 90"><path d="M0 90V72q40-12 80-6t80-4v28z" fill="#6fa7c9"/><circle cx="84" cy="22" r="12" fill="#5a4a4a" opacity=".6"/><path d="M50 76L74 44h20L118 76z" fill="#3a2a2a"/><path d="M74 44h20l-4 5H78z" fill="#ff7a3a"/></svg>`,isle:top=>{const x=1318,y=Math.max(top(x-40),top(x),top(x+40))+6;let smoke="",em="";for(let k=0;k<5;k++)smoke+=`<circle cx="0" cy="-58" r="${12+k*2}" fill="#5a4a4a" opacity="0" filter="url(#rwB8i)"><animate attributeName="opacity" values="0;.7;0" keyTimes="0;.15;1" dur="9s" begin="${k*1.8}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;14 -130" dur="9s" begin="${k*1.8}s" repeatCount="indefinite"/></circle>`;
  for(let i=0;i<9;i++)em+=`<circle cx="${-12+(i*7)%26}" cy="-58" r="2" fill="#ffb05a" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;.1;1" dur="${4+(i%3)}s" begin="${i*.7}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;8 -110" dur="${4+(i%3)}s" begin="${i*.7}s" repeatCount="indefinite"/></circle>`;
  return `<defs><radialGradient id="rwV8" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="#ff6a2a" stop-opacity=".6"/><stop offset="1" stop-color="#ff6a2a" stop-opacity="0"/></radialGradient><filter id="rwB8i" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs>
  <g transform="translate(${x} ${y}) scale(1.25)"><ellipse cx="0" cy="-40" rx="80" ry="50" fill="url(#rwV8)"><animate attributeName="opacity" values="1;.6;1" dur="3s" repeatCount="indefinite"/></ellipse>${smoke}
  <path d="M-100 40L-75 0L-22 -58h44L75 0L100 40z" fill="#3a2a2a"/><path d="M-22 -58h44l-8 9h-28z" fill="#ff7a3a"><animate attributeName="opacity" values="1;.55;1" dur="1.6s" repeatCount="indefinite"/></path><path d="M-6 -50l-8 22M8 -50l4 18" stroke="#ff7a3a" stroke-width="3" stroke-linecap="round" opacity=".8"/>${em}</g>`},isleBack:true},{id:"C1S9",kind:"sky",group:"c1",name:"Season 9",sub:"The Future Is Yours",level:9,collText:"max the Season 9 pass",coll:c=>(c.maxedIds||[]).includes("C1S9"),tint:"linear-gradient(#3fe0d033,#7a8cff22 60%,#0000)",art:`<div class="rw-grid9"></div><div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><filter id="rwB9" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.5"/></filter></defs><g transform="translate(0 30) scale(.8)"><g style="animation:rwBlimp 70s linear infinite"><g style="animation:rwFloat 6s ease-in-out infinite"><g transform="translate(43 0) scale(-1 1)"><path d="M0 0c0-4 9-6 20-6s20 2 20 6-9 6-20 6S0 4 0 0z" fill="#dfe6f2" stroke="#4a5470" stroke-width=".6"/><path d="M2 -1.6h36" stroke="#9aa6c0" stroke-width=".5"/><path d="M4 2h32" stroke="#9aa6c0" stroke-width=".5"/><path d="M10 -2.4h18v4.8H10z" fill="#ffd36a" opacity=".9"/><path d="M12 -1h14M12 1h10" stroke="#3a3f5a" stroke-width=".6"/><path d="M38 0l5-4v8z" fill="#c5cede" stroke="#4a5470" stroke-width=".5"/><path d="M36-3l4-4h2l-3 4z" fill="#c5cede" stroke="#4a5470" stroke-width=".5"/><path d="M16 6h8l-1 2.4h-6z" fill="#8a96b0" stroke="#4a5470" stroke-width=".5"/><circle cx="18.5" cy="7.2" r=".5" fill="#7affea"/><circle cx="21.5" cy="7.2" r=".5" fill="#7affea"/></g></g></g><path d="M-5 40Q60 28 170 34" fill="none" stroke="#7affea" stroke-width="1.4" stroke-linecap="round" opacity=".85" stroke-dasharray="22 60" filter="url(#rwB9)" style="animation:rwDash 6s linear infinite"/><path d="M-5 22Q80 12 170 20" fill="none" stroke="#ffd36a" stroke-width="1.1" stroke-linecap="round" opacity=".75" stroke-dasharray="14 70" filter="url(#rwB9)" style="animation:rwDash 9s linear infinite"/><path d="M-5 52Q70 46 170 50" fill="none" stroke="#b9a8ff" stroke-width=".9" stroke-linecap="round" opacity=".6" stroke-dasharray="10 80" filter="url(#rwB9)" style="animation:rwDash 12s linear infinite"/></svg></div>`},{id:"C1SX",kind:"sky",group:"c1",name:"Season X",sub:"Out of Time",level:10,collText:"max the Season X pass",coll:c=>(c.maxedIds||[]).includes("C1SX"),tint:"linear-gradient(#2a1a6a66,#6a4bff22 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><radialGradient id="rwR"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#a8bcff"/><stop offset="1" stop-color="#4f6aff" stop-opacity="0"/></radialGradient><radialGradient id="rwBH"><stop offset=".25" stop-color="#05030f"/><stop offset=".6" stop-color="#2a1a6a" stop-opacity=".8"/><stop offset="1" stop-color="#6a4bff" stop-opacity="0"/></radialGradient></defs><circle cx="28" cy="20" r="9" fill="url(#rwR)" opacity=".8" style="transform-box:fill-box;transform-origin:center;animation:rwPulse 3.4s ease-in-out infinite"/><circle cx="136" cy="40" r="10" fill="url(#rwR)" opacity=".8" style="transform-box:fill-box;transform-origin:center;animation:rwPulse 4.2s ease-in-out infinite"/><circle cx="58" cy="44" r="6" fill="url(#rwR)" opacity=".8" style="transform-box:fill-box;transform-origin:center;animation:rwPulse 2.8s ease-in-out infinite"/><circle cx="108" cy="52" r="5" fill="url(#rwR)" opacity=".8" style="transform-box:fill-box;transform-origin:center;animation:rwPulse 3.8s ease-in-out infinite"/><g style="transform-origin:110px 20px;animation:rwSpin 30s linear infinite"><circle cx="110" cy="20" r="13" fill="url(#rwBH)"/><path d="M98 20a12 5 0 0 0 24 0" fill="none" stroke="#c8b8ff" stroke-width=".8" opacity=".7"/><path d="M122 20a12 5 0 0 0-24 0" fill="none" stroke="#c8b8ff" stroke-width=".5" opacity=".4"/></g></svg></div>`},{id:"song-c1",kind:"song",group:"c1",name:"Chapter 1 song",sub:"An original track for the first chapter",level:10,collText:"finish every Chapter 1 pass",coll:c=>(c.chDone||[]).includes("Chapter 1"),song:"fnC1"},{id:"C2S1",kind:"sky",group:"c2",name:"Season 1",sub:"New World",level:11,collText:"max the Season 1 pass",coll:c=>(c.maxedIds||[]).includes("C2S1"),tint:"linear-gradient(#ffb36b44,#7cc8ff22 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g fill="#fff" opacity=".85"><g style="animation:rwDrift 38s linear infinite alternate"><ellipse cx="118" cy="30" rx="12" ry="3.2"/><ellipse cx="124" cy="27.5" rx="7" ry="3"/></g></g></svg></div>`,isle:top=>(top=>{const up=[],dn=[];for(let x=1192;x<=1336;x+=4){const y=top(x);if(y>36)continue;up.push(x+" "+y.toFixed(1));dn.unshift(x+" "+Math.min(y+7+(x%16===0?5:x%8===0?2:0),38).toFixed(1))}const pine=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20l6 9h-3l5 7h-3l4 6H-9l4-6h-3l5-7h-3z" fill="#2c5a44"/><path d="M-1 2h2v3h-2z" fill="#5a4030"/></g>`};return `<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="#f2f6ff"/>`+[[1092,1.5],[1112,1.2],[1148,1.4],[1344,1.4],[1362,1.1],[1392,1.3]].map(([x,s])=>pine(x,s)).join("")})(top)+(top=>`<g><animateTransform attributeName="transform" type="translate" values="40 0;1640 0" dur="30s" repeatCount="indefinite"/><g transform="translate(0 53.5) scale(2.4)"><path d="M0 0h16l-3 4H3z" fill="#f4f1e8"/><path d="M5 0v-6h6l2 6z" fill="#d94040"/><path d="M-26 3.6h26" stroke="#fff" stroke-width="1" opacity=".7"/></g></g>`)(top),isleB:top=>`<rect x="-500" y="44" width="3200" height="90" fill="#2f86c8"/>`+(()=>{let d="M-560 44";for(let x=-560;x<2700;x+=40)d+=" q10 -4 20 0 t20 0";return `<path d="${d}" fill="none" stroke="#bfe7ff" stroke-width="2.4" opacity="0.9"><animateTransform attributeName="transform" type="translate" values="0 0;-40 0" dur="5s" repeatCount="indefinite"/></path>`})()},{id:"C2S2",kind:"sky",group:"c2",name:"Season 2",sub:"Top Secret",level:12,collText:"max the Season 2 pass",coll:c=>(c.maxedIds||[]).includes("C2S2"),tint:"linear-gradient(#0b1a3a66,#1d2f5a33 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwHeli 22s linear infinite"><g transform="translate(0 18) translate(24 0) scale(-1 1)"><path d="M0 4q0-4 6-4h6q4 0 5 3l7 1v2l-7 0q-1 3-5 3H6q-6 0-6-5z" fill="#1b1d2b"/><path d="M8 8l-2 3h10l-2-3" fill="none" stroke="#1b1d2b" stroke-width=".8"/><path d="M-4 -1.2h26" stroke="#1b1d2b" stroke-width=".9" style="transform-box:fill-box;transform-origin:center;animation:rwRotor .18s linear infinite"/><path d="M9 -1v1.5" stroke="#1b1d2b" stroke-width="1"/><path d="M22 4l2.5-3h1.2l-1 4z" fill="#1b1d2b"/><path d="M25 -.2v4.4" stroke="#1b1d2b" stroke-width=".7" style="transform-box:fill-box;transform-origin:center;animation:rwRotor .12s linear infinite"/><circle cx="21.5" cy="5.6" r=".8" fill="#ff4d4d" style="animation:rwPulse 1s steps(2) infinite"/></g></g></svg></div>`,isle:top=>(top=>{const up=[],dn=[];for(let x=1192;x<=1336;x+=4){const y=top(x);if(y>36)continue;up.push(x+" "+y.toFixed(1));dn.unshift(x+" "+Math.min(y+7+(x%16===0?5:x%8===0?2:0),38).toFixed(1))}const pine=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20l6 9h-3l5 7h-3l4 6H-9l4-6h-3l5-7h-3z" fill="#2c5a44"/><path d="M-1 2h2v3h-2z" fill="#5a4030"/></g>`};return `<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="#f2f6ff"/>`+[[1092,1.5],[1112,1.2],[1148,1.4],[1344,1.4],[1362,1.1],[1392,1.3]].map(([x,s])=>pine(x,s)).join("")})(top)+(top=>{const beam=(x,d,rev)=>{const y=top(x);return `<g transform="translate(${x} ${y})"><path d="M0 0L-46 -1100H46z" fill="url(#rwBeamI)" style="transform-box:view-box;transform-origin:0 0;animation:rwSweep ${d}s ease-in-out infinite${rev?" reverse":""}"/><rect x="-9" y="-6" width="18" height="8" rx="2" fill="#2a2f45"/><circle cx="0" cy="-6" r="5" fill="#fff6c8"/></g>`};return `<defs><linearGradient id="rwBeamI" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6c8" stop-opacity=".6"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></linearGradient></defs>`+beam(1060,7,0)+beam(1400,9,1)})(top)},{id:"C2S3",kind:"sky",group:"c2",name:"Season 3",sub:"Splashdown!",level:13,collText:"max the Season 3 pass",coll:c=>(c.maxedIds||[]).includes("C2S3"),tint:"linear-gradient(#7cc8ff55,#bfe8ff22 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g fill="#fff" opacity=".9"><g style="animation:rwDrift 42s linear infinite alternate"><ellipse cx="116" cy="20" rx="13" ry="3.4"/><ellipse cx="122" cy="17.4" rx="7" ry="3"/></g><g style="animation:rwDrift 55s linear infinite alternate-reverse"><ellipse cx="90" cy="38" rx="9" ry="2.4"/></g></g></svg></div>`,isle:top=>(top=>{const up=[],dn=[];for(let x=1192;x<=1336;x+=4){const y=top(x);if(y>36)continue;up.push(x+" "+y.toFixed(1));dn.unshift(x+" "+Math.min(y+7+(x%16===0?5:x%8===0?2:0),38).toFixed(1))}const pine=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20l6 9h-3l5 7h-3l4 6H-9l4-6h-3l5-7h-3z" fill="#2c5a44"/><path d="M-1 2h2v3h-2z" fill="#5a4030"/></g>`};return `<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="#f2f6ff"/>`+[[1092,1.5],[1112,1.2],[1148,1.4],[1344,1.4],[1362,1.1],[1392,1.3]].map(([x,s])=>pine(x,s)).join("")})(top)+(top=>`<rect x="-500" y="45" width="3200" height="90" fill="#3d9ae0" opacity=".82"/>`+(()=>{let d="M-560 45";for(let x=-560;x<2700;x+=40)d+=" q10 -4 20 0 t20 0";return `<path d="${d}" fill="none" stroke="#d8f2ff" stroke-width="2.4" opacity="1"><animateTransform attributeName="transform" type="translate" values="0 0;-40 0" dur="4s" repeatCount="indefinite"/></path>`})()+(()=>{let d="M-560 52";for(let x=-560;x<2700;x+=40)d+=" q10 -4 20 0 t20 0";return `<path d="${d}" fill="none" stroke="#9fd4ff" stroke-width="2.4" opacity="0.7"><animateTransform attributeName="transform" type="translate" values="0 0;-40 0" dur="6s" repeatCount="indefinite"/></path>`})())(top)},{id:"C2S4",kind:"sky",group:"c2",name:"Season 4",sub:"Nexus War",level:14,collText:"max the Season 4 pass",coll:c=>(c.maxedIds||[]).includes("C2S4"),tint:"linear-gradient(#3a0f1a77,#d62b3a18 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><circle cx="26" cy="8" r="0.5" fill="#fff" style="animation:rwPulse 2.2s ease-in-out infinite"/><circle cx="40" cy="30" r="0.4" fill="#fff" style="animation:rwPulse 3.1s ease-in-out infinite"/><circle cx="58" cy="12" r="0.6" fill="#fff" style="animation:rwPulse 2.6s ease-in-out infinite"/><circle cx="72" cy="40" r="0.4" fill="#fff" style="animation:rwPulse 3.6s ease-in-out infinite"/><circle cx="90" cy="6" r="0.5" fill="#fff" style="animation:rwPulse 2.9s ease-in-out infinite"/><circle cx="132" cy="48" r="0.5" fill="#fff" style="animation:rwPulse 2.4s ease-in-out infinite"/><circle cx="138" cy="10" r="0.4" fill="#fff" style="animation:rwPulse 3.3s ease-in-out infinite"/><circle cx="64" cy="56" r="0.4" fill="#fff" style="animation:rwPulse 2.7s ease-in-out infinite"/><circle cx="30" cy="50" r="0.5" fill="#fff" style="animation:rwPulse 3.9s ease-in-out infinite"/><circle cx="120" cy="30" r="0.4" fill="#fff" style="animation:rwPulse 3s ease-in-out infinite"/></svg></div>`,isle:top=>{const up=[],dn=[];for(let x=1192;x<=1336;x+=4){const y=top(x);if(y>36)continue;up.push(x+" "+y.toFixed(1));dn.unshift(x+" "+Math.min(y+7+(x%16===0?5:x%8===0?2:0),38).toFixed(1))}const pine=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20l6 9h-3l5 7h-3l4 6H-9l4-6h-3l5-7h-3z" fill="#2c5a44"/><path d="M-1 2h2v3h-2z" fill="#5a4030"/></g>`};return `<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="#f2f6ff"/>`+[[1092,1.5],[1112,1.2],[1148,1.4],[1344,1.4],[1362,1.1],[1392,1.3]].map(([x,s])=>pine(x,s)).join("")},isleB:top=>{const x=1010;return `<defs><radialGradient id="rwGiantG"><stop offset=".55" stop-color="#c0282a" stop-opacity=".35"/><stop offset="1" stop-color="#c0282a" stop-opacity="0"/></radialGradient></defs><g transform="translate(${x} 60)" opacity=".25"><g><animateTransform attributeName="transform" type="translate" values="0 60;0 0;0 60" dur="40s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/><ellipse cx="0" cy="-330" rx="330" ry="300" fill="url(#rwGiantG)"/><path d="M-420 60C-400 -120 -300 -190 -170 -220C-150 -330 -120 -440 0 -470C120 -440 150 -330 170 -220C300 -190 400 -120 420 60Z" fill="#2a0c10"/><path d="M-110 -250C-120 -350 -80 -430 0 -445C80 -430 120 -350 110 -250Q0 -205 -110 -250Z" fill="#180608"/><g fill="#ff5a3a"><path d="M-62 -345l40 12-40 6z"><animate attributeName="opacity" values=".5;1;.5" dur="3s" repeatCount="indefinite"/></path><path d="M62 -345l-40 12 40 6z"><animate attributeName="opacity" values=".5;1;.5" dur="3s" repeatCount="indefinite"/></path></g></g></g>`}},{id:"C2S5",kind:"sky",group:"c2",name:"Season 5",sub:"Zero Point",level:15,collText:"max the Season 5 pass",coll:c=>(c.maxedIds||[]).includes("C2S5"),tint:"linear-gradient(#0d2a4a88,#2b8aff18 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><radialGradient id="rwZP"><stop offset="0" stop-color="#bff4ff"/><stop offset=".3" stop-color="#3ab8f0"/><stop offset=".7" stop-color="#1a5fc0" stop-opacity=".8"/><stop offset="1" stop-color="#0b2a7a" stop-opacity="0"/></radialGradient></defs><circle cx="44" cy="32" r="10" fill="none" stroke="#3ab8f0" stroke-width=".7" style="transform-box:fill-box;transform-origin:center;animation:rwRing 6s ease-out 0s infinite"/><circle cx="44" cy="32" r="10" fill="none" stroke="#3ab8f0" stroke-width=".7" style="transform-box:fill-box;transform-origin:center;animation:rwRing 6s ease-out 2s infinite"/><circle cx="44" cy="32" r="10" fill="none" stroke="#3ab8f0" stroke-width=".7" style="transform-box:fill-box;transform-origin:center;animation:rwRing 6s ease-out 4s infinite"/><circle cx="44" cy="32" r="11" fill="url(#rwZP)" style="animation:rwPulse 2.6s ease-in-out infinite"/><circle cx="44" cy="32" r="3.6" fill="#7fdcff"/><circle cx="44" cy="32" r="1.6" fill="#d8f8ff"/><path d="M44 21.5l1.2 4-2 3 1.4 3.5M44 32l3.6-2.4 2.4 1.6 3.2-1M44 32l-3 2.6-3.6-.4-2.6 2.2M44 32l.8 4.2-1.6 3 .8 3" fill="none" stroke="#e8fbff" stroke-width=".5" stroke-linecap="round" style="animation:rwPulse 1.8s ease-in-out infinite"/></svg></div>`,isle:top=>{const up=[],dn=[];for(let x=1192;x<=1336;x+=4){const y=top(x);if(y>36)continue;up.push(x+" "+y.toFixed(1));dn.unshift(x+" "+Math.min(y+7+(x%16===0?5:x%8===0?2:0),38).toFixed(1))}const pine=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20l6 9h-3l5 7h-3l4 6H-9l4-6h-3l5-7h-3z" fill="#2c5a44"/><path d="M-1 2h2v3h-2z" fill="#5a4030"/></g>`};return `<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="#f2f6ff"/>`+[[1092,1.5],[1112,1.2],[1148,1.4],[1344,1.4],[1362,1.1],[1392,1.3]].map(([x,s])=>pine(x,s)).join("")}},{id:"C2S6",kind:"sky",group:"c2",name:"Season 6",sub:"Primal",level:16,collText:"max the Season 6 pass",coll:c=>(c.maxedIds||[]).includes("C2S6"),tint:"linear-gradient(#ff8a4a55,#ffd36b18 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwDrift 24s ease-in-out infinite alternate"><g transform="translate(104 8) scale(0.5)" style="--fd:0s"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#141018"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#141018"/></g><g transform="translate(118 14) scale(0.4)" style="--fd:0.12s"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#141018"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#141018"/></g></g><g style="animation:rwDrift 30s ease-in-out infinite alternate-reverse"><g transform="translate(30 18) scale(0.42)" style="--fd:0.2s"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#141018"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#141018"/></g></g></svg></div>`,isle:top=>{const x=1300,y=Math.max(top(x-40),top(x),top(x+40))+8;const vein=(d,w,dur)=>`<path d="${d}" fill="none" stroke="#5fe0ff" stroke-width="${w}" filter="url(#rwSpG)"><animate attributeName="opacity" values=".35;1;.35" dur="${dur}s" repeatCount="indefinite"/></path><path d="${d}" fill="none" stroke="#d8fbff" stroke-width="${w/3}"/>`;return `<defs><linearGradient id="rwSp" x1="0" x2="1"><stop offset="0" stop-color="#6e6878"/><stop offset=".5" stop-color="#4f4a5c"/><stop offset="1" stop-color="#34303f"/></linearGradient><filter id="rwSpG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs><g transform="translate(${x} ${y}) scale(2.3)"><path d="M-58 30L-50 8L-40 2L-44 -8L-30 -16L-24 -12L-20 -40L-14 -52L-16 -78L-9 -96L-11 -130L-5 -158L-3 -196L3 -198L6 -160L11 -128L9 -98L16 -76L13 -50L21 -38L25 -14L32 -18L44 -6L41 4L52 10L60 30Z" fill="url(#rwSp)"/><path d="M-24 -12L-6 -20L8 -14M-14 -52L2 -58L13 -50M-9 -96L4 -100M-5 -158L4 -160" fill="none" stroke="#2c2834" stroke-width="2.2" stroke-linecap="round"/><g fill="#5a5466"><path d="M-62 30l6-14 10 2 4 12z"/><path d="M50 30l8-12 9 4 1 8z"/><path d="M-36 30l4-8 7 1 1 7z"/></g><g fill="#4f4a5c"><g><animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur="5s" repeatCount="indefinite"/><path d="M-26 -176l8-4 4 8-8 4z"/><path d="M18 -190l8 2-2 8-8-2z"/></g><g><animateTransform attributeName="transform" type="translate" values="0 -4;0 3;0 -4" dur="6s" repeatCount="indefinite"/><path d="M-20 -214l6-2 2 6-6 2z"/><path d="M14 -224l7 1-1 7-7-1z"/></g></g>`+vein("M0 20L-6 -10L4 -40L-3 -70L3 -100L-2 -140L0 -190",4,3)+vein("M-30 18L-20 -8M30 18L20 -8",3,4)+`<defs><radialGradient id="rwSpZ"><stop offset="0" stop-color="#bff4ff"/><stop offset=".35" stop-color="#3ab8f0"/><stop offset=".75" stop-color="#1a5fc0"/><stop offset="1" stop-color="#0b2a7a"/></radialGradient></defs><g><animateTransform attributeName="transform" type="translate" values="0 0;0 -8;0 0" dur="4s" repeatCount="indefinite"/><circle cx="0" cy="-222" r="16" fill="#3ab8f0" filter="url(#rwSpG)" opacity=".8"><animate attributeName="opacity" values=".5;.95;.5" dur="2.6s" repeatCount="indefinite"/></circle><circle cx="0" cy="-222" r="10" fill="url(#rwSpZ)"/><circle cx="-3" cy="-225" r="2.6" fill="#d8f8ff" opacity=".8"/><path d="M0 -232l1 3.5-1.6 2.5 1 3.5M0 -222l3.4-2 2.6 1.2M0 -222l-3 2-3.2-.2M0 -222l.6 3.6-1.2 2.8" fill="none" stroke="#e8fbff" stroke-width=".6" stroke-linecap="round"><animate attributeName="opacity" values=".5;1;.5" dur="1.8s" repeatCount="indefinite"/></path></g></g>`}},{id:"C2S7",kind:"sky",group:"c2",name:"Season 7",sub:"Invasion",level:17,collText:"max the Season 7 pass",coll:c=>(c.maxedIds||[]).includes("C2S7"),tint:"linear-gradient(#2a0f4a77,#b04bff18 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><linearGradient id="rwUfoB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0a8ff" stop-opacity=".55"/><stop offset="1" stop-color="#e0a8ff" stop-opacity="0"/></linearGradient></defs><g style="animation:rwFloat 6s ease-in-out infinite"><path d="M38 26L26 70h40L54 26z" fill="url(#rwUfoB)" style="animation:rwPulse 3s ease-in-out infinite"/><ellipse cx="46" cy="22" rx="30" ry="6" fill="#2e1f45"/><ellipse cx="46" cy="20" rx="30" ry="4" fill="#4e3478"/><path d="M32 18a14 8 0 0 1 28 0z" fill="#c890ff" opacity=".8"/><circle cx="20.0" cy="22.5" r=".9" fill="#ff8ae8" style="animation:rwPulse 1.2s steps(2) 0.00s infinite"/><circle cx="26.5" cy="22.5" r=".9" fill="#ff8ae8" style="animation:rwPulse 1.2s steps(2) 0.15s infinite"/><circle cx="33.0" cy="22.5" r=".9" fill="#ff8ae8" style="animation:rwPulse 1.2s steps(2) 0.30s infinite"/><circle cx="39.5" cy="22.5" r=".9" fill="#ff8ae8" style="animation:rwPulse 1.2s steps(2) 0.45s infinite"/><circle cx="46.0" cy="22.5" r=".9" fill="#ff8ae8" style="animation:rwPulse 1.2s steps(2) 0.60s infinite"/><circle cx="52.5" cy="22.5" r=".9" fill="#ff8ae8" style="animation:rwPulse 1.2s steps(2) 0.75s infinite"/><circle cx="59.0" cy="22.5" r=".9" fill="#ff8ae8" style="animation:rwPulse 1.2s steps(2) 0.90s infinite"/><circle cx="65.5" cy="22.5" r=".9" fill="#ff8ae8" style="animation:rwPulse 1.2s steps(2) 1.05s infinite"/><circle cx="72.0" cy="22.5" r=".9" fill="#ff8ae8" style="animation:rwPulse 1.2s steps(2) 1.20s infinite"/></g><g style="animation:rwZip 9s ease-in-out infinite"><ellipse cx="124" cy="16" rx="6" ry="1.6" fill="#4e3478"/><path d="M121 15.5a3 2 0 0 1 6 0z" fill="#c890ff"/></g><g style="animation:rwZip 12s ease-in-out 3s infinite reverse"><ellipse cx="140" cy="40" rx="5" ry="1.3" fill="#4e3478"/><path d="M137.6 39.6a2.4 1.6 0 0 1 4.8 0z" fill="#c890ff"/></g></svg></div>`,isle:top=>{const up=[],dn=[];for(let x=1192;x<=1336;x+=4){const y=top(x);if(y>36)continue;up.push(x+" "+y.toFixed(1));dn.unshift(x+" "+Math.min(y+7+(x%16===0?5:x%8===0?2:0),38).toFixed(1))}const pine=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20l6 9h-3l5 7h-3l4 6H-9l4-6h-3l5-7h-3z" fill="#2c5a44"/><path d="M-1 2h2v3h-2z" fill="#5a4030"/></g>`};return `<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="#f2f6ff"/>`+[[1092,1.5],[1112,1.2],[1148,1.4],[1344,1.4],[1362,1.1],[1392,1.3]].map(([x,s])=>pine(x,s)).join("")}},{id:"C2S8",kind:"sky",group:"c2",name:"Season 8",sub:"Cubed",level:18,collText:"max the Season 8 pass",coll:c=>(c.maxedIds||[]).includes("C2S8"),tint:"linear-gradient(#4a1a6a77,#b04bff22 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwFloat 6s ease-in-out 0s infinite"><g transform="translate(36 20) scale(1.6)" ><g style="transform-box:fill-box;transform-origin:center;animation:rwSpin 40s linear infinite"><path d="M0-6L6-3 0 0-6-3z" fill="#d8a8ff"/><path d="M-6-3L0 0v7l-6-3z" fill="#8a3be0"/><path d="M6-3L0 0v7l6-3z" fill="#5a1aa8"/><path d="M-2-3.2l2-1 2 1-2 1z" fill="none" stroke="#ffe6ff" stroke-width=".35" stroke-linecap="round"/><path d="M-4.4-1.4v3.6M-4.4.4l1.6.8M-2.2-.4v3.6" fill="none" stroke="#ffe6ff" stroke-width=".35" stroke-linecap="round"/><path d="M2.2 0v3.4l2-1M4.4-1.2v2.4l-1 .5" fill="none" stroke="#ffe6ff" stroke-width=".35" stroke-linecap="round"/></g></g></g><g style="animation:rwFloat 7s ease-in-out 1s infinite"><g transform="translate(118 16) scale(2.2)" ><g style="transform-box:fill-box;transform-origin:center;animation:rwSpin 55s linear infinite"><path d="M0-6L6-3 0 0-6-3z" fill="#ffe9a8"/><path d="M-6-3L0 0v7l-6-3z" fill="#e8b23a"/><path d="M6-3L0 0v7l6-3z" fill="#b07a12"/><path d="M0-4.4v2.4M-1.6-3.2h3.2" fill="none" stroke="#fff6d8" stroke-width=".35" stroke-linecap="round"/><path d="M-4.6-.6l2.2 1.1v2.6M-3.5 2.2l-1.1-.6" fill="none" stroke="#fff6d8" stroke-width=".35" stroke-linecap="round"/><path d="M2 .2l2.4-1.2M3.2-.4v3.4M2 2.6l2.4-1.2" fill="none" stroke="#fff6d8" stroke-width=".35" stroke-linecap="round"/></g></g></g><g style="animation:rwFloat 5s ease-in-out 2s infinite"><g transform="translate(84 44) scale(1.2)" ><g style="transform-box:fill-box;transform-origin:center;animation:rwSpin 35s linear infinite"><path d="M0-6L6-3 0 0-6-3z" fill="#d8a8ff"/><path d="M-6-3L0 0v7l-6-3z" fill="#8a3be0"/><path d="M6-3L0 0v7l6-3z" fill="#5a1aa8"/><path d="M-1.8-3.6l3.6 1.2M1.8-3.6l-3.6 1.2" fill="none" stroke="#ffe6ff" stroke-width=".35" stroke-linecap="round"/><path d="M-3.4-.6v3.4M-4.6.6l2.4 1.2" fill="none" stroke="#ffe6ff" stroke-width=".35" stroke-linecap="round"/><path d="M2.4 .6a1.1 1.1 0 1 0 1.8-.9M3.3.2v2.8" fill="none" stroke="#ffe6ff" stroke-width=".35" stroke-linecap="round"/></g></g></g><g style="animation:rwFloat 8s ease-in-out 0.5s infinite"><g transform="translate(60 10) scale(1.3)" ><g style="transform-box:fill-box;transform-origin:center;animation:rwSpin 48s linear infinite"><path d="M0-6L6-3 0 0-6-3z" fill="#a8d8ff"/><path d="M-6-3L0 0v7l-6-3z" fill="#3b8ae0"/><path d="M6-3L0 0v7l6-3z" fill="#1a4fa8"/><path d="M-2.4-3l2.4 1.2 2.4-1.2" fill="none" stroke="#e6f6ff" stroke-width=".35" stroke-linecap="round"/><path d="M-4.6 1.6l2.4-2.4v3.6" fill="none" stroke="#e6f6ff" stroke-width=".35" stroke-linecap="round"/><path d="M2.2-.2l2.2 3M4.4-1.2l-2.2 3" fill="none" stroke="#e6f6ff" stroke-width=".35" stroke-linecap="round"/></g></g></g><g style="animation:rwFloat 6.5s ease-in-out 1.5s infinite"><g transform="translate(140 46) scale(1.4)" ><g style="transform-box:fill-box;transform-origin:center;animation:rwSpin 42s linear infinite"><path d="M0-6L6-3 0 0-6-3z" fill="#d8a8ff"/><path d="M-6-3L0 0v7l-6-3z" fill="#8a3be0"/><path d="M6-3L0 0v7l6-3z" fill="#5a1aa8"/><path d="M-2-3.2l2-1 2 1-2 1z" fill="none" stroke="#ffe6ff" stroke-width=".35" stroke-linecap="round"/><path d="M-4.4-1.4v3.6M-4.4.4l1.6.8M-2.2-.4v3.6" fill="none" stroke="#ffe6ff" stroke-width=".35" stroke-linecap="round"/><path d="M2.2 0v3.4l2-1M4.4-1.2v2.4l-1 .5" fill="none" stroke="#ffe6ff" stroke-width=".35" stroke-linecap="round"/></g></g></g></svg></div>`,isle:top=>(top=>{const up=[],dn=[];for(let x=1192;x<=1336;x+=4){const y=top(x);if(y>36)continue;up.push(x+" "+y.toFixed(1));dn.unshift(x+" "+Math.min(y+7+(x%16===0?5:x%8===0?2:0),38).toFixed(1))}const pine=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20l6 9h-3l5 7h-3l4 6H-9l4-6h-3l5-7h-3z" fill="#2c5a44"/><path d="M-1 2h2v3h-2z" fill="#5a4030"/></g>`};return `<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="#f2f6ff"/>`+[[1092,1.5],[1112,1.2],[1148,1.4],[1344,1.4],[1362,1.1],[1392,1.3]].map(([x,s])=>pine(x,s)).join("")})(top)+(top=>{const x=1400,y=Math.min(top(x),46);let smoke="";for(let k=0;k<5;k++)smoke+=`<circle cx="${-10+k*6}" cy="-30" r="${16+k*3}" fill="#4a4250" opacity="0" filter="url(#rwMsB)"><animate attributeName="opacity" values="0;.7;0" keyTimes="0;.15;1" dur="9s" begin="${k*1.8}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;30 -260" dur="9s" begin="${k*1.8}s" repeatCount="indefinite"/></circle>`;return `<defs><filter id="rwMsB" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs><g transform="translate(${x} ${y}) scale(1.6)">${smoke}<g transform="rotate(-16)"><ellipse cx="0" cy="0" rx="110" ry="22" fill="#2e1f45"/><ellipse cx="0" cy="-6" rx="110" ry="15" fill="#4e3478"/><path d="M-48 -14a48 26 0 0 1 96 0z" fill="#8a5ab8" opacity=".85"/><path d="M-20 -30l14 10-6 8M18 -34l-6 14 10 4" fill="none" stroke="#1b1424" stroke-width="2.5"/>`+[-80,-56,-32,32,56,80].map((cx,i)=>`<circle cx="${cx}" cy="2" r="3.2" fill="${i%2?"#ff8ae8":"#5a3f70"}"><animate attributeName="opacity" values="1;.2;1" dur="${1.3+i*.3}s" repeatCount="indefinite"/></circle>`).join("")+`</g><path d="M-120 34q30-14 60-8t60 0t60-6t60 10v20h-240z" fill="#6a5a4a"/></g>`})(top)},{id:"C2R",kind:"sky",group:"c2",name:"Chapter 2 Remix",sub:"The Remix",level:19,collText:"max the Chapter 2 Remix pass",coll:c=>(c.maxedIds||[]).includes("C2R"),tint:"linear-gradient(#2a0f4a66,#ff4dd622 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwNote 9s linear 0s infinite"><path d="M34 60v-7l5-1.4v6" fill="none" stroke="#ff8ae8" stroke-width=".8"/><circle cx="33" cy="60" r="1.3" fill="#ff8ae8"/><circle cx="38" cy="58.6" r="1.3" fill="#ff8ae8"/></g><g style="animation:rwNote 11s linear 3s infinite"><path d="M70 60v-7l5-1.4v6" fill="none" stroke="#8ae8ff" stroke-width=".8"/><circle cx="69" cy="60" r="1.3" fill="#8ae8ff"/><circle cx="74" cy="58.6" r="1.3" fill="#8ae8ff"/></g><g style="animation:rwNote 10s linear 6s infinite"><path d="M112 60v-7l5-1.4v6" fill="none" stroke="#ffe98a" stroke-width=".8"/><circle cx="111" cy="60" r="1.3" fill="#ffe98a"/><circle cx="116" cy="58.6" r="1.3" fill="#ffe98a"/></g><g style="animation:rwNote 12s linear 1.5s infinite"><path d="M132 60v-7l5-1.4v6" fill="none" stroke="#ff8ae8" stroke-width=".8"/><circle cx="131" cy="60" r="1.3" fill="#ff8ae8"/><circle cx="136" cy="58.6" r="1.3" fill="#ff8ae8"/></g></svg></div>`,isle:top=>{const up=[],dn=[];for(let x=1192;x<=1336;x+=4){const y=top(x);if(y>36)continue;up.push(x+" "+y.toFixed(1));dn.unshift(x+" "+Math.min(y+7+(x%16===0?5:x%8===0?2:0),38).toFixed(1))}const pine=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20l6 9h-3l5 7h-3l4 6H-9l4-6h-3l5-7h-3z" fill="#2c5a44"/><path d="M-1 2h2v3h-2z" fill="#5a4030"/></g>`};return `<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="#f2f6ff"/>`+[[1092,1.5],[1112,1.2],[1148,1.4],[1344,1.4],[1362,1.1],[1392,1.3]].map(([x,s])=>pine(x,s)).join("")},isleB:top=>{const bars=[[700,"#ff4dd6",.6,0],[760,"#4dd6ff",.8,.2],[880,"#ffe14d",.5,.1],[1000,"#ff4dd6",.7,.3],[1110,"#4dd6ff",.65,.15],[1450,"#ffe14d",.55,0],[1510,"#ff4dd6",.75,.25],[1570,"#4dd6ff",.6,.1],[300,"#4dd6ff",.7,.2],[420,"#ffe14d",.6,.05],[540,"#ff4dd6",.8,.3]];return bars.map(([x,c,d,dl])=>`<rect x="${x-20}" y="${top(x)-320}" width="40" height="${420}" rx="4" fill="${c}" opacity=".85" style="transform-box:fill-box;transform-origin:50% 100%;animation:rwEq ${d}s ease-in-out ${dl}s infinite alternate"/>`).join("")}},{id:"song-c2",kind:"song",group:"c2",name:"Chapter 2 song",sub:"An original track for the second chapter",level:20,collText:"finish every Chapter 2 pass",coll:c=>(c.chDone||[]).includes("Chapter 2"),song:"fnC2"},{id:"C3S1",kind:"sky",group:"c3",name:"Season 1",sub:"Flipped",level:22,collText:"max the Season 1 pass",coll:c=>(c.maxedIds||[]).includes("C3S1"),tint:"linear-gradient(#bfe2ff55,#e8f4ff22 60%,#0000)",art:`<div class="rw-sn0"></div><div class="rw-sn1"></div><div class="rw-sn2"></div><div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g fill="#fff" opacity=".9"><g style="animation:rwDrift 46s linear infinite alternate"><ellipse cx="36" cy="18" rx="12" ry="3.2"/><ellipse cx="42" cy="15.4" rx="7" ry="3"/></g><g style="animation:rwDrift 60s linear infinite alternate-reverse"><ellipse cx="120" cy="26" rx="10" ry="2.6"/></g></g></svg></div>`,isle:top=>(top=>{const tree=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1.5 0h3v-8h-3z" fill="#5a4030"/><circle cx="0" cy="-12" r="7" fill="#3f8a4a"/><circle cx="-4" cy="-9" r="4.5" fill="#4a9a52"/><circle cx="4" cy="-10" r="5" fill="#357a40"/><path d="M-7 -14q7-9 14 0q-3-1.6-4.6-.4-2.4-1.4-4.8 0-2-1.2-4.6.4z" fill="#fff"/><path d="M-8 -9.6q4-3.4 7-.6-3.6-.6-7 .6zM1.6 -10.4q3.6-3 7.2 0-3.6-.8-7.2 0z" fill="#fff" opacity=".9"/></g>`};return [[1060,1.3],[1090,1],[1140,1.2],[1350,1.3],[1378,1],[1410,1.2]].map(([x,s])=>tree(x,s)).join("")})(top)+(top=>{const up=[],dn=[];for(let x=60;x<=1620;x+=5){const y=top(x);up.push(x+" "+y.toFixed(1));dn.unshift(x+" 120")}return up.length?`<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="#f4f8ff"/>`:""})(top)},{id:"C3S2",kind:"sky",group:"c3",name:"Season 2",sub:"Resistance",level:24,collText:"max the Season 2 pass",coll:c=>(c.maxedIds||[]).includes("C3S2"),tint:"linear-gradient(#3a1a1a55,#ff5a3a14 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwBlimp 40s linear 0s infinite"><g transform="translate(0 16) scale(-1 1)"><ellipse cx="0" cy="0" rx="16" ry="5" fill="#3a3f4a"/><ellipse cx="0" cy="-1.4" rx="15" ry="3" fill="#5a6070"/><path d="M14 -1l6-4v9l-6-3z" fill="#2a2e36"/><rect x="-5" y="4.4" width="9" height="2.6" rx="1" fill="#2a2e36"/><path d="M-6 -1h11" stroke="#ff4d3a" stroke-width=".8"/><circle cx="-14" cy="0" r=".9" fill="#ff4d3a" style="animation:rwPulse 1s steps(2) infinite"/></g></g><g style="animation:rwBlimp 52s linear -20s infinite"><g transform="translate(0 34) scale(-0.7 0.7)"><ellipse cx="0" cy="0" rx="16" ry="5" fill="#3a3f4a"/><ellipse cx="0" cy="-1.4" rx="15" ry="3" fill="#5a6070"/><path d="M14 -1l6-4v9l-6-3z" fill="#2a2e36"/><rect x="-5" y="4.4" width="9" height="2.6" rx="1" fill="#2a2e36"/><path d="M-6 -1h11" stroke="#ff4d3a" stroke-width=".8"/><circle cx="-14" cy="0" r=".9" fill="#ff4d3a" style="animation:rwPulse 1s steps(2) infinite"/></g></g></svg></div>`,isle:top=>(top=>{const tree=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1.5 0h3v-8h-3z" fill="#5a4030"/><circle cx="0" cy="-12" r="7" fill="#3f8a4a"/><circle cx="-4" cy="-9" r="4.5" fill="#4a9a52"/><circle cx="4" cy="-10" r="5" fill="#357a40"/></g>`};return [[1060,1.3],[1090,1],[1140,1.2],[1350,1.3],[1378,1],[1410,1.2]].map(([x,s])=>tree(x,s)).join("")})(top)+(top=>{const x=1250,y=top.lo(x-30,x+30)+5;return `<defs><linearGradient id="rwCo" x1="0" x2="1"><stop offset="0" stop-color="#2a2e38"/><stop offset=".5" stop-color="#4a505e"/><stop offset="1" stop-color="#22262e"/></linearGradient><linearGradient id="rwCoE" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6a2a"/><stop offset=".5" stop-color="#ffb43a"/><stop offset="1" stop-color="#ffe680"/></linearGradient><filter id="rwCoG" x="-80%" y="-20%" width="260%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs><g transform="translate(${x} ${y}) scale(1.35)"><path d="M-60 12L-34 -40L-20 -44L-14 12z" fill="#3a3f4a"/><path d="M60 12L34 -40L20 -44L14 12z" fill="#3a3f4a"/><path d="M-50 10L-32 -30L-24 -32L-20 10z" fill="#d8a83a"/><path d="M50 10L32 -30L24 -32L20 10z" fill="#d8a83a"/><path d="M-20 12L-16 -60L-12 -190L-8 -228h16L12 -190L16 -60L20 12z" fill="url(#rwCo)"/><path d="M-14 -228L-20 -250L-10 -236M14 -228L20 -252L10 -236M-4 -228L-2 -258L4 -228" fill="#2a2e38" stroke="#2a2e38" stroke-width="2" stroke-linejoin="round"/><rect x="-5" y="-200" width="10" height="190" rx="3" fill="url(#rwCoE)" filter="url(#rwCoG)"><animate attributeName="opacity" values=".7;1;.7" dur="2.2s" repeatCount="indefinite"/></rect><rect x="-3" y="-200" width="6" height="190" rx="2" fill="url(#rwCoE)"/>${[-190,-160,-130,-100,-70,-40].map((h,i)=>`<g fill="${i<2?"#ffe680":i<4?"#ffb43a":"#ff6a2a"}"><rect x="-12" y="${h}" width="5" height="12" rx="1"/><rect x="7" y="${h}" width="5" height="12" rx="1"/><animate attributeName="opacity" values=".5;1;.5" dur="${1.4+i*.2}s" repeatCount="indefinite"/></g><rect x="-10" y="${h+14}" width="20" height="2" fill="#1b1d24"/>`).join("")}<circle cx="-24" cy="-36" r="1.6" fill="#ff8a3a"/><circle cx="24" cy="-36" r="1.6" fill="#ff8a3a"/><path d="M-70 12h140" stroke="#5a5048" stroke-width="5"/></g>`})(top)},{id:"C3S3",kind:"sky",group:"c3",name:"Season 3",sub:"Vibin'",level:26,collText:"max the Season 3 pass",coll:c=>(c.maxedIds||[]).includes("C3S3"),tint:"linear-gradient(#ff8ad655,#ffd36b18 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwSeed 11s linear 0s infinite"><circle cx="30" cy="70" r="0.9" fill="#ffb8f0" opacity=".9"/><circle cx="30" cy="70" r="2.0" fill="#ffb8f0" opacity=".25"/></g><g style="animation:rwSeed 13s linear 3s infinite"><circle cx="52" cy="70" r="0.7" fill="#b8f0ff" opacity=".9"/><circle cx="52" cy="70" r="1.5" fill="#b8f0ff" opacity=".25"/></g><g style="animation:rwSeed 12s linear 6s infinite"><circle cx="76" cy="70" r="1" fill="#fff0a8" opacity=".9"/><circle cx="76" cy="70" r="2.2" fill="#fff0a8" opacity=".25"/></g><g style="animation:rwSeed 14s linear 1.5s infinite"><circle cx="98" cy="70" r="0.8" fill="#ffb8f0" opacity=".9"/><circle cx="98" cy="70" r="1.8" fill="#ffb8f0" opacity=".25"/></g><g style="animation:rwSeed 12s linear 8s infinite"><circle cx="118" cy="70" r="0.9" fill="#b8f0ff" opacity=".9"/><circle cx="118" cy="70" r="2.0" fill="#b8f0ff" opacity=".25"/></g><g style="animation:rwSeed 15s linear 4.5s infinite"><circle cx="136" cy="70" r="0.7" fill="#fff0a8" opacity=".9"/><circle cx="136" cy="70" r="1.5" fill="#fff0a8" opacity=".25"/></g><g style="animation:rwSeed 13s linear 9s infinite"><circle cx="64" cy="70" r="0.8" fill="#ffb8f0" opacity=".9"/><circle cx="64" cy="70" r="1.8" fill="#ffb8f0" opacity=".25"/></g></svg></div>`,isle:top=>(top=>{const tree=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1.5 0h3v-8h-3z" fill="#5a4030"/><circle cx="0" cy="-12" r="7" fill="#3f8a4a"/><circle cx="-4" cy="-9" r="4.5" fill="#4a9a52"/><circle cx="4" cy="-10" r="5" fill="#357a40"/></g>`};return [[1060,1.3],[1090,1],[1140,1.2],[1350,1.3],[1378,1],[1410,1.2]].map(([x,s])=>tree(x,s)).join("")})(top)+(top=>{const x=1250,y=top(x)+3;const up=[],dn=[],hi=[];for(let a=x-100;a<=x+100;a+=4){const g=top(a)+.5;up.push(a+" "+g.toFixed(1));dn.unshift(a+" "+(g+9).toFixed(1));hi.push(a+" "+(g+2).toFixed(1))}const lake=`<path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="url(#rwLk)"/><path d="M${hi.join(" L")}" fill="none" stroke="#bff0ff" stroke-width="1.5" opacity=".6"/>`;return `<defs><filter id="rwRtG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter><linearGradient id="rwLk" x1="0" x2="1"><stop offset="0" stop-color="#3a8ae8"/><stop offset=".5" stop-color="#7ad8ff"><animate attributeName="offset" values=".3;.7;.3" dur="5s" repeatCount="indefinite"/></stop><stop offset="1" stop-color="#3a8ae8"/></linearGradient></defs>${lake}<g transform="translate(${x} ${y}) scale(1.5)"><ellipse cx="0" cy="-92" rx="76" ry="48" fill="#a46aff" opacity=".4" filter="url(#rwRtG)"><animate attributeName="opacity" values=".25;.55;.25" dur="4s" repeatCount="indefinite"/></ellipse><path d="M-7 8C-9 -20 -11 -50 -4 -72L4 -72C11 -50 9 -20 7 8Z" fill="#4a3a6a"/><path d="M-6 6C-16 8 -22 10 -28 9M6 6C16 8 22 10 30 8" fill="none" stroke="#7ad8ff" stroke-width="2" opacity=".8"/><path d="M-4 -60C-20 -70 -30 -66 -42 -76M4 -58C20 -70 32 -64 44 -74" fill="none" stroke="#4a3a6a" stroke-width="4" stroke-linecap="round"/><g><ellipse cx="-32" cy="-86" rx="26" ry="16" fill="#8a5aef"/><ellipse cx="28" cy="-88" rx="28" ry="17" fill="#4a8af0"/><ellipse cx="0" cy="-102" rx="30" ry="18" fill="#b46af0"/><ellipse cx="-10" cy="-76" rx="20" ry="11" fill="#5a9af8"/></g><g fill="#e0c8ff"><ellipse cx="-24" cy="-92" rx="11" ry="6"/><ellipse cx="8" cy="-108" rx="12" ry="6"/></g><g fill="#c8e8ff"><ellipse cx="32" cy="-94" rx="10" ry="6"/><ellipse cx="-8" cy="-80" rx="8" ry="4"/></g></g>`})(top)},{id:"C3S4",kind:"sky",group:"c3",name:"Season 4",sub:"Paradise",level:28,collText:"max the Season 4 pass",coll:c=>(c.maxedIds||[]).includes("C3S4"),tint:"linear-gradient(#9aa8c855,#e8ecff18 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><linearGradient id="rwChr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#b8c2d8"/><stop offset=".6" stop-color="#6a7490"/><stop offset="1" stop-color="#d8e0f0"/></linearGradient></defs><g style="animation:rwFloat 7s ease-in-out 0s infinite"><g transform="translate(36 22) scale(1.1)"><path d="M-14 0h28l-6 8-6 3-6-2-6 2z" fill="#6a5a4a"/><path d="M-14 0q14-3 28 0" fill="#5c9a6a"/><rect x="-6" y="-9" width="9" height="9" fill="#d8d0c0"/><path d="M-7 -9l5.5-4 5.5 4z" fill="#b04a3a"/><rect x="5" y="-6" width="5" height="6" fill="#e8e0d0"/></g></g><g style="animation:rwFloat 8s ease-in-out 2s infinite"><g transform="translate(120 34) scale(0.85)"><path d="M-12 0h24l-4 7-8 4-8-4z" fill="#7a6a58"/><path d="M-12 0q12-2 24 0" fill="#6aaa5a"/><path d="M-1.2 0v-10h2.4v10z" fill="#6a4a30"/><circle cx="0" cy="-13" r="5" fill="#3f8a4a"/><circle cx="-3.5" cy="-10" r="3" fill="#4a9a52"/><path d="M5 0v-5h4v5" fill="#c84a3a"/></g></g><g style="animation:rwFloat 9s ease-in-out 1s infinite"><g transform="translate(84 12) scale(0.75)"><path d="M-16 0h32l-8 6-10 5-8-3z" fill="#5a5048"/><path d="M-16 0q16-2 32 0" fill="#8ac06a"/><rect x="-12" y="-4" width="16" height="4" fill="#3a8ac8"/><path d="M-12 -4h16" stroke="#fff" stroke-width=".6"/><path d="M8 0v-9" stroke="#ddd" stroke-width=".8"/><path d="M4 -9q4-4 8 0z" fill="#f05a8a"/></g></g><g style="animation:rwBlob 6s ease-in-out 0s infinite"><path transform="translate(70 14) scale(1)" d="M0-5c3 0 5 2 5 4.5S3 5 0 5-5 3.6-5 1-3-5 0-5z" fill="url(#rwChr)"/></g><g style="animation:rwBlob 7s ease-in-out 1s infinite"><path transform="translate(96 48) scale(0.8)" d="M0-5c3 0 5 2 5 4.5S3 5 0 5-5 3.6-5 1-3-5 0-5z" fill="url(#rwChr)"/></g><g style="animation:rwBlob 5s ease-in-out 2s infinite"><path transform="translate(56 52) scale(0.6)" d="M0-5c3 0 5 2 5 4.5S3 5 0 5-5 3.6-5 1-3-5 0-5z" fill="url(#rwChr)"/></g><g style="animation:rwBlob 6.5s ease-in-out 0.5s infinite"><path transform="translate(140 12) scale(0.7)" d="M0-5c3 0 5 2 5 4.5S3 5 0 5-5 3.6-5 1-3-5 0-5z" fill="url(#rwChr)"/></g></svg></div>`,isle:top=>(top=>{const up=[],dn=[];for(let x=880;x<=1600;x+=5){const y=top(x);up.push(x+" "+(y-.5).toFixed(1));dn.unshift(x+" 120")}return up.length?`<defs><linearGradient id="rwChrI" x1="0" x2="1"><stop offset="0" stop-color="#e8eef8"/><stop offset=".5" stop-color="#8a94b0"/><stop offset="1" stop-color="#d8e0f0"><animate attributeName="offset" values=".7;1;.7" dur="3s" repeatCount="indefinite"/></stop></linearGradient></defs><path d="M${up.join(" L")} L${dn.join(" L")}Z" fill="url(#rwChrI)"/>`:""})(top)+(top=>{const tree=(x,s)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1.5 0h3v-8h-3z" fill="url(#rwChrI)"/><circle cx="0" cy="-12" r="7" fill="url(#rwChrI)"/><circle cx="-4" cy="-9" r="4.5" fill="#e8eef8"/><circle cx="4" cy="-10" r="5" fill="#8a94b0"/></g>`};return [[1060,1.3],[1090,1],[1140,1.2],[1350,1.3],[1378,1],[1410,1.2]].map(([x,s])=>tree(x,s)).join("")})(top)},{id:"song-c3",kind:"song",group:"c3",name:"Chapter 3 song",sub:"An original track for the third chapter",level:30,collText:"finish every Chapter 3 pass",coll:c=>(c.chDone||[]).includes("Chapter 3"),song:"fnC3"},{id:"C4S1",kind:"sky",group:"c4",name:"Season 1",sub:"A New Beginning",level:32,collText:"max the Season 1 pass",coll:c=>(c.maxedIds||[]).includes("C4S1"),tint:"linear-gradient(#5a1a2a66,#ff4a4a14 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><filter id="rwRfG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter></defs><g style="animation:rwPulse 4s ease-in-out infinite"><path d="M28 10l6 5-3 4 7 3-2 5 8 2-4 6 6 3" fill="none" stroke="#ff3a3a" stroke-width="2.6" filter="url(#rwRfG)"/><path d="M28 10l6 5-3 4 7 3-2 5 8 2-4 6 6 3" fill="none" stroke="#ffd0c8" stroke-width=".7"/></g><g style="animation:rwFloat 7s ease-in-out 0s infinite"><g transform="translate(116 18) scale(1.4)"><path d="M-8-2l6-4 9 1 3 5-5 6-9 1-5-4z" fill="#6a6478"/><path d="M-8-2l6-4 9 1 3 5" fill="none" stroke="#8a8498" stroke-width=".6"/><path d="M-3 0l2-2 2 1-1 3z" fill="#5ad8ff"/><path d="M3 2l1.5-1.5 1.5 1-1 2z" fill="#9aeaff"/></g></g><g style="animation:rwFloat 8s ease-in-out 2s infinite"><g transform="translate(136 34) scale(1)"><path d="M-8-2l6-4 9 1 3 5-5 6-9 1-5-4z" fill="#6a6478"/><path d="M-8-2l6-4 9 1 3 5" fill="none" stroke="#8a8498" stroke-width=".6"/><path d="M-3 0l2-2 2 1-1 3z" fill="#5ad8ff"/><path d="M3 2l1.5-1.5 1.5 1-1 2z" fill="#9aeaff"/></g></g><g style="animation:rwFloat 6s ease-in-out 1s infinite"><g transform="translate(96 40) scale(0.8)"><path d="M-8-2l6-4 9 1 3 5-5 6-9 1-5-4z" fill="#6a6478"/><path d="M-8-2l6-4 9 1 3 5" fill="none" stroke="#8a8498" stroke-width=".6"/><path d="M-3 0l2-2 2 1-1 3z" fill="#5ad8ff"/><path d="M3 2l1.5-1.5 1.5 1-1 2z" fill="#9aeaff"/></g></g></svg></div>`,isle:top=>(top=>{const tree=(x,s,c)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1.5 0h3v-8h-3z" fill="#5a4030"/><circle cx="0" cy="-12" r="7" fill="${c}"/><circle cx="-4" cy="-9" r="4.5" fill="${c}" opacity=".85"/></g>`};return [[1060,1.3,"#d8783a"],[1090,1,"#4a9a52"],[1130,1.2,"#e8a03a"],[1360,1.3,"#c85a3a"],[1388,1,"#4a9a52"],[1418,1.2,"#e8a03a"]].map(([x,s,c])=>tree(x,s,c)).join("")})(top)+(top=>{const x=1270,y=top.lo(x-67,x+67)+4;return `<g transform="translate(${x} ${y}) scale(1.4)"><path d="M-30 8V-22h6v-6h6v6h6v-6h6v6h6v-6h6v6h6v-6h6v6h6v-6h6v6h6V8z" fill="#8a8498"/><path d="M-48 8V-30h16V8zM32 8V-30h16V8z" fill="#7e7890"/><path d="M-12 8V-60h24V8z" fill="#7a7488"/><path d="M-16 -60l16-22 16 22z" fill="#6a3a4a"/><path d="M-50 -30l10-14 10 14zM30 -30l10-14 10 14z" fill="#6a3a4a"/><path d="M-6 8v-14a6 6 0 0 1 12 0v14z" fill="#3a3448"/><g fill="#ffd27a"><rect x="-3" y="-44" width="6" height="8"/><rect x="-42" y="-22" width="4" height="6"/><rect x="38" y="-22" width="4" height="6"/></g><path d="M0 -82v-14l10 4-10 4" fill="#d84a4a"/></g>`})(top)},{id:"C4S2",kind:"sky",group:"c4",name:"Season 2",sub:"MEGA",level:34,collText:"max the Season 2 pass",coll:c=>(c.maxedIds||[]).includes("C4S2"),tint:"linear-gradient(#3a1a5a77,#ff4dd622 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwHover 6s linear 0s infinite"><rect x="0" y="14" width="7" height="1.6" rx=".8" fill="#ff4dd6"/><rect x="-14" y="14.4" width="14" height=".8" fill="#ff4dd6" opacity=".35"/></g><g style="animation:rwHover 8s linear 2s infinite"><rect x="0" y="22" width="7" height="1.6" rx=".8" fill="#4dd6ff"/><rect x="-14" y="22.4" width="14" height=".8" fill="#4dd6ff" opacity=".35"/></g><g style="animation:rwHover 7s linear 4s infinite"><rect x="0" y="30" width="7" height="1.6" rx=".8" fill="#ffe14d"/><rect x="-14" y="30.4" width="14" height=".8" fill="#ffe14d" opacity=".35"/></g><g style="animation:rwHover 9s linear 5s infinite"><rect x="0" y="18" width="7" height="1.6" rx=".8" fill="#4dd6ff"/><rect x="-14" y="18.4" width="14" height=".8" fill="#4dd6ff" opacity=".35"/></g><g style="animation:rwLeaf 13s linear 0s infinite"><path transform="translate(30 -4) scale(.45)" d="M0-3c2-2 4 0 2 2 2 2 0 4-2 2-2 2-4 0-2-2-2-2 0-4 2-2z" fill="#ffb8d8"/></g><g style="animation:rwLeaf 15s linear 4s infinite"><path transform="translate(62 -4) scale(.45)" d="M0-3c2-2 4 0 2 2 2 2 0 4-2 2-2 2-4 0-2-2-2-2 0-4 2-2z" fill="#ffb8d8"/></g><g style="animation:rwLeaf 12s linear 8s infinite"><path transform="translate(90 -4) scale(.45)" d="M0-3c2-2 4 0 2 2 2 2 0 4-2 2-2 2-4 0-2-2-2-2 0-4 2-2z" fill="#ffb8d8"/></g><g style="animation:rwLeaf 16s linear 2s infinite"><path transform="translate(124 -4) scale(.45)" d="M0-3c2-2 4 0 2 2 2 2 0 4-2 2-2 2-4 0-2-2-2-2 0-4 2-2z" fill="#ffb8d8"/></g><g style="animation:rwLeaf 14s linear 6s infinite"><path transform="translate(146 -4) scale(.45)" d="M0-3c2-2 4 0 2 2 2 2 0 4-2 2-2 2-4 0-2-2-2-2 0-4 2-2z" fill="#ffb8d8"/></g></svg></div>`,isle:top=>{const b=[[1180,40,"#ff4dd6"],[1210,70,"#4dd6ff"],[1236,52,"#ffe14d"],[1262,96,"#ff4dd6"],[1290,64,"#4dd6ff"],[1318,84,"#ffe14d"],[1346,48,"#ff4dd6"],[1372,60,"#4dd6ff"]];return b.map(([x,h,c],i)=>{const y=top.lo(x-11,x+11)+4,w=22;let win="";for(let r=0;r<h-10;r+=9)win+=`<rect x="${x-w/2+4}" y="${y-h+6+r}" width="${w-8}" height="2" fill="${c}" opacity=".7"><animate attributeName="opacity" values=".4;.9;.4" dur="${2+((i+r)%4)}s" repeatCount="indefinite"/></rect>`;return `<rect x="${x-w/2}" y="${y-h}" width="${w}" height="${h+10}" fill="#2a2440"/>${win}<rect x="${x-w/2}" y="${y-h}" width="${w}" height="2" fill="${c}"/>`}).join("")+`<g transform="translate(1118 ${top.lo(1098,1138)+3})"><path d="M-14 0v-26M14 0v-26M-20 -26h40M-17 -20h34" stroke="#e8463a" stroke-width="4"/></g>`+[[1150,2.8]].map(([x,k])=>{const y=top(x)+3;return y>64?"":`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-1.5 0q1-6-3-11M1.5 0q0-7 4-12M0-6q1-4 0-8" stroke="#5a3a3a" stroke-width="2" fill="none"/><g fill="#ffb8d8"><circle cx="-5" cy="-13" r="6"/><circle cx="5" cy="-14" r="6.5"/><circle cx="0" cy="-18" r="6"/></g><g fill="#ffd6ea"><circle cx="-2" cy="-17" r="3"/><circle cx="6" cy="-16" r="2.5"/></g><g fill="#ff9ac8"><circle cx="-7" cy="-10" r="2"/><circle cx="8" cy="-11" r="2"/></g></g>`}).join("")+[1080,1135,1196,1240,1300,1350,1395,1430].map((x,i)=>`<ellipse cx="${x}" cy="${top(x)+4+(i%3)}" rx="1.6" ry=".8" fill="#ffc8e0"/>`).join("")}},{id:"C4S3",kind:"sky",group:"c4",name:"Season 3",sub:"Wilds",level:36,collText:"max the Season 3 pass",coll:c=>(c.maxedIds||[]).includes("C4S3"),tint:"linear-gradient(#2a5a3a66,#9aff9a14 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwDrift 26s ease-in-out infinite alternate"><g transform="translate(30 14) scale(0.45)" style="--fd:0s"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#1a2a1a"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#1a2a1a"/></g><g transform="translate(44 20) scale(0.36)" style="--fd:0.15s"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#1a2a1a"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#1a2a1a"/></g></g><g style="animation:rwDrift 32s ease-in-out infinite alternate-reverse"><g transform="translate(118 12) scale(0.4)" style="--fd:0.1s"><path class="rw-wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#1a2a1a"/><path class="rw-wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#1a2a1a"/></g></g><g opacity=".16"><ellipse cx="40" cy="60" rx="50" ry="5" fill="#e8fff0" style="animation:rwDrift 20s ease-in-out infinite alternate"/><ellipse cx="120" cy="56" rx="44" ry="4" fill="#e8fff0" style="animation:rwDrift 24s ease-in-out infinite alternate-reverse"/></g></svg></div>`,isle:top=>(top=>{const tree=(x,s,c)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1.5 0h3v-8h-3z" fill="#5a4030"/><circle cx="0" cy="-12" r="7" fill="${c}"/><circle cx="-4" cy="-9" r="4.5" fill="${c}" opacity=".85"/></g>`};return [[1056,1.4,"#2f7a3a"],[1086,1.1,"#3f9a4a"],[1404,1.4,"#2f7a3a"],[1434,1.1,"#3f9a4a"]].map(([x,s,c])=>tree(x,s,c)).join("")})(top)+(top=>{const x=1300,y=top.lo(x-60,x+60)+4;return `<g transform="translate(1178 ${top.lo(1150,1206)+1})"><ellipse rx="28" ry="6" fill="#8a7a5a"/><ellipse rx="22" ry="4.2" cy=".5" fill="#4a3a28"/><ellipse rx="14" ry="2.6" cy="1.2" fill="#2e2418"/><path d="M-26-2l-5-2M26-2l5-3M-12-5l-2-3M13-5l3-3" stroke="#8a7a5a" stroke-width="2"/></g><g transform="translate(${x} ${y}) scale(1.4)"><path d="M-50 8h100l-8-14h-84z" fill="#8a8a6a"/><path d="M-40 -6h80l-8-14h-64z" fill="#9a9a78"/><path d="M-30 -20h60l-8-14h-44z" fill="#8a8a6a"/><path d="M-16 -34h32v-14h-32z" fill="#9a9a78"/><path d="M-6 8v-10h12v10z" fill="#2a2a1a"/><path d="M-4 -40h8v6h-8z" fill="#2a2a1a"/><g fill="none" stroke="#3a8a3a" stroke-width="2.4" stroke-linecap="round"><path d="M-36 -20q2 8-2 14"/><path d="M28 -20q-2 10 2 16"/><path d="M-12 -48q-3 10 1 16"/><path d="M14 -48q3 8-1 14"/></g><g fill="#2f7a3a"><circle cx="-58" cy="0" r="12"/><circle cx="58" cy="-2" r="13"/><circle cx="-48" cy="-12" r="9"/><circle cx="50" cy="-14" r="9"/></g></g>`})(top)},{id:"C4S4",kind:"sky",group:"c4",name:"Season 4",sub:"Last Resort",level:38,collText:"max the Season 4 pass",coll:c=>(c.maxedIds||[]).includes("C4S4"),tint:"linear-gradient(#4a0f2a77,#ff4a6a14 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwSeed 10s linear 0s infinite"><path d="M30 70l1-2 1 2-1 2z" fill="#ffd23a"/></g><g style="animation:rwSeed 12s linear 3s infinite"><path d="M52 70l1-2 1 2-1 2z" fill="#ffd23a"/></g><g style="animation:rwSeed 11s linear 6s infinite"><path d="M78 70l1-2 1 2-1 2z" fill="#ffd23a"/></g><g style="animation:rwSeed 13s linear 1.5s infinite"><path d="M104 70l1-2 1 2-1 2z" fill="#ffd23a"/></g><g style="animation:rwSeed 10s linear 8s infinite"><path d="M128 70l1-2 1 2-1 2z" fill="#ffd23a"/></g><g style="animation:rwSeed 12s linear 4.5s infinite"><path d="M142 70l1-2 1 2-1 2z" fill="#ffd23a"/></g><g style="animation:rwSeed 14s linear 9s infinite"><path d="M66 70l1-2 1 2-1 2z" fill="#ffd23a"/></g></svg></div>`,isle:top=>(top=>{const tree=(x,s,c)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1.5 0h3v-8h-3z" fill="#5a4030"/><circle cx="0" cy="-12" r="7" fill="${c}"/><circle cx="-4" cy="-9" r="4.5" fill="${c}" opacity=".85"/></g>`};return [[1060,1.3,"#d8783a"],[1090,1,"#4a9a52"],[1130,1.2,"#e8a03a"],[1360,1.3,"#c85a3a"],[1388,1,"#4a9a52"],[1418,1.2,"#e8a03a"]].map(([x,s,c])=>tree(x,s,c)).join("")})(top)+(top=>{const x=1250,y=top.lo(x-56,x+56)+5;return `<defs><radialGradient id="rwGold"><stop offset="0" stop-color="#fff2b8"/><stop offset=".5" stop-color="#ffd23a" stop-opacity=".7"/><stop offset="1" stop-color="#ffb000" stop-opacity="0"/></radialGradient></defs><g transform="translate(${x} ${y}) scale(1.4)"><circle cx="0" cy="-26" r="40" fill="url(#rwGold)"><animate attributeName="opacity" values=".5;1;.5" dur="3s" repeatCount="indefinite"/></circle><path d="M-40 8V-40h80V8z" fill="#5a5060"/><circle cx="0" cy="-18" r="24" fill="#8a8494"/><circle cx="0" cy="-18" r="18" fill="#6a6474"/><g style="transform-box:fill-box;transform-origin:center;animation:rwSpin 10s linear infinite"><path d="M0 -32v28M-14 -18h28M-10 -28l20 20M10 -28l-20 20" stroke="#c8c2d0" stroke-width="2.4"/></g><circle cx="0" cy="-18" r="4" fill="#ffd23a"/><g fill="#ffd23a"><path d="M30 4h12l-2-5h-8z"/><path d="M34 -1h10l-2-4h-6z"/></g><g stroke="#ff3a4a" stroke-width="1.3"><path d="M-38 -34L38 2M-38 2L38 -34M-38 -16H38"><animate attributeName="opacity" values=".35;.9;.35" dur="1.6s" repeatCount="indefinite"/></path></g><g transform="translate(-40 -40)"><path d="M0 0l8-6" stroke="#3a3440" stroke-width="2"/><g style="transform-box:fill-box;transform-origin:0 50%;animation:rwCam 6s ease-in-out infinite alternate"><path d="M7-10h11v6H7z" fill="#d8d4dc"/><path d="M18-9l3-1v6l-3-1z" fill="#3a3440"/><circle cx="9.5" cy="-8.5" r="1" fill="#ff2a3a"><animate attributeName="opacity" values="1;.2;1" dur="1.2s" repeatCount="indefinite"/></circle></g></g></g>`})(top)},{id:"C4OG",kind:"sky",group:"c4",name:"Fortnite: OG",sub:"Time travel",level:39,collText:"max the Fortnite: OG pass",coll:c=>(c.maxedIds||[]).includes("C4OG"),tint:"linear-gradient(#1a3a7a66,#ffb84a14 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><radialGradient id="rwTt"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#8ad8ff"/><stop offset=".7" stop-color="#3a6aff" stop-opacity=".6"/><stop offset="1" stop-color="#3a2aaa" stop-opacity="0"/></radialGradient></defs><circle cx="40" cy="28" r="22" fill="url(#rwTt)" style="animation:rwPulse 5s ease-in-out infinite"/><g style="transform-origin:40px 28px;animation:rwSpin 12s linear infinite"><circle cx="40" cy="28" r="15" fill="none" stroke="#ffd27a" stroke-width=".8" stroke-dasharray="2 3"/></g><g style="transform-origin:40px 28px;animation:rwSpin 20s linear infinite reverse"><circle cx="40" cy="28" r="19" fill="none" stroke="#bfe8ff" stroke-width=".6" stroke-dasharray="6 4"/></g><defs><filter id="rwBog" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4"/></filter></defs><path d="M88 12C91 10 93 11 95 9S98 10 100 8C102 9 104 7 106 6S110 8 112 7C114 8 116 6 118 6" fill="none" stroke="#9b8cff" stroke-width="5" stroke-linecap="round" opacity=".55" filter="url(#rwBog)"/><path d="M88 12C91 10 93 11 95 9S98 10 100 8C102 9 104 7 106 6S110 8 112 7C114 8 116 6 118 6" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" style="animation:rwPulse 2.6s ease-in-out infinite"/><g transform="translate(72 10) scale(.5) translate(-115 -40)"><g style="animation:rwFloat 7s ease-in-out infinite"><g><path d="M115.50 53.58L115.50 48.73L109.56 53.58L109.56 58.42Z" fill="#a058e5" stroke="#d8b0ff" stroke-width=".25" stroke-linejoin="round"><animate attributeName="d" values="M115.50 53.58L115.50 48.73L109.56 53.58L109.56 58.42Z;M115.10 53.58L115.50 48.73L109.77 53.58L109.37 58.42Z;M114.70 53.58L115.50 48.73L110.00 53.58L109.20 58.42Z;M114.31 53.58L115.50 48.73L110.25 53.58L109.06 58.42Z;M113.92 53.58L115.50 48.73L110.51 53.58L108.93 58.42Z;M113.53 53.58L115.50 48.73L110.79 53.58L108.83 58.42Z;M113.15 53.58L115.50 48.73L111.09 53.58L108.75 58.42Z;M112.78 53.58L115.50 48.73L111.40 53.58L108.69 58.42Z;M112.42 53.58L115.50 48.73L111.73 53.58L108.65 58.42Z;M112.07 53.58L115.50 48.73L112.07 53.58L108.64 58.42Z;M111.73 53.58L115.50 48.73L112.42 53.58L108.65 58.42Z;M111.40 53.58L115.50 48.73L112.78 53.58L108.69 58.42Z;M111.09 53.58L115.50 48.73L113.15 53.58L108.75 58.42Z;M110.79 53.58L115.50 48.73L113.53 53.58L108.83 58.42Z;M110.51 53.58L115.50 48.73L113.92 53.58L108.93 58.42Z;M110.25 53.58L115.50 48.73L114.31 53.58L109.06 58.42Z;M110.00 53.58L115.50 48.73L114.70 53.58L109.20 58.42Z;M109.77 53.58L115.50 48.73L115.10 53.58L109.37 58.42Z;M109.56 53.58L115.50 48.73L115.50 53.58L109.56 58.42Z;M109.37 53.58L115.50 48.73L115.90 53.58L109.77 58.42Z;M109.20 53.58L115.50 48.73L116.30 53.58L110.00 58.42Z;M109.06 53.58L115.50 48.73L116.69 53.58L110.25 58.42Z;M108.93 53.58L115.50 48.73L117.08 53.58L110.51 58.42Z;M108.83 53.58L115.50 48.73L117.47 53.58L110.79 58.42Z;M108.75 53.58L115.50 48.73L117.85 53.58L111.09 58.42Z;M108.69 53.58L115.50 48.73L118.22 53.58L111.40 58.42Z;M108.65 53.58L115.50 48.73L118.58 53.58L111.73 58.42Z;M108.64 53.58L115.50 48.73L118.93 53.58L112.07 58.42Z;M108.65 53.58L115.50 48.73L119.27 53.58L112.42 58.42Z;M108.69 53.58L115.50 48.73L119.60 53.58L112.78 58.42Z;M108.75 53.58L115.50 48.73L119.91 53.58L113.15 58.42Z;M108.83 53.58L115.50 48.73L120.21 53.58L113.53 58.42Z;M108.93 53.58L115.50 48.73L120.49 53.58L113.92 58.42Z;M109.06 53.58L115.50 48.73L120.75 53.58L114.31 58.42Z;M109.20 53.58L115.50 48.73L121.00 53.58L114.70 58.42Z;M109.37 53.58L115.50 48.73L121.23 53.58L115.10 58.42Z;M109.56 53.58L115.50 48.73L121.44 53.58L115.50 58.42Z" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0;0;0;0;0;0;0;0;0;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="fill" values="#a058e5;#a35de6;#a661e8;#a965ea;#ac6aec;#af6eee;#b271ef;#b575f1;#b879f2;#ba7cf4;#bc7ff5;#bf82f6;#c185f8;#c288f9;#c48afa;#c68cfb;#c78efb;#c890fc;#c991fd;#ca92fd;#cb93fd;#cb93fe;#cb94fe;#cb94fe;#cb93fe;#cb93fd;#ca92fd;#c991fd;#c890fc;#c78efb;#c68cfb;#c48afa;#c288f9;#c185f8;#bf82f6;#bc7ff5;#ba7cf4" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/></path><path d="M121.44 58.42L115.50 63.27L115.50 58.42L121.44 53.58Z" fill="#6827ad" stroke="#d8b0ff" stroke-width=".25" stroke-linejoin="round"><animate attributeName="d" values="M121.44 58.42L115.50 63.27L115.50 58.42L121.44 53.58Z;M121.23 58.42L115.50 63.27L115.90 58.42L121.63 53.58Z;M121.00 58.42L115.50 63.27L116.30 58.42L121.80 53.58Z;M120.75 58.42L115.50 63.27L116.69 58.42L121.94 53.58Z;M120.49 58.42L115.50 63.27L117.08 58.42L122.07 53.58Z;M120.21 58.42L115.50 63.27L117.47 58.42L122.17 53.58Z;M119.91 58.42L115.50 63.27L117.85 58.42L122.25 53.58Z;M119.60 58.42L115.50 63.27L118.22 58.42L122.31 53.58Z;M119.27 58.42L115.50 63.27L118.58 58.42L122.35 53.58Z;M118.93 58.42L115.50 63.27L118.93 58.42L122.36 53.58Z;M118.58 58.42L115.50 63.27L119.27 58.42L122.35 53.58Z;M118.22 58.42L115.50 63.27L119.60 58.42L122.31 53.58Z;M117.85 58.42L115.50 63.27L119.91 58.42L122.25 53.58Z;M117.47 58.42L115.50 63.27L120.21 58.42L122.17 53.58Z;M117.08 58.42L115.50 63.27L120.49 58.42L122.07 53.58Z;M116.69 58.42L115.50 63.27L120.75 58.42L121.94 53.58Z;M116.30 58.42L115.50 63.27L121.00 58.42L121.80 53.58Z;M115.90 58.42L115.50 63.27L121.23 58.42L121.63 53.58Z;M115.50 58.42L115.50 63.27L121.44 58.42L121.44 53.58Z;M115.10 58.42L115.50 63.27L121.63 58.42L121.23 53.58Z;M114.70 58.42L115.50 63.27L121.80 58.42L121.00 53.58Z;M114.31 58.42L115.50 63.27L121.94 58.42L120.75 53.58Z;M113.92 58.42L115.50 63.27L122.07 58.42L120.49 53.58Z;M113.53 58.42L115.50 63.27L122.17 58.42L120.21 53.58Z;M113.15 58.42L115.50 63.27L122.25 58.42L119.91 53.58Z;M112.78 58.42L115.50 63.27L122.31 58.42L119.60 53.58Z;M112.42 58.42L115.50 63.27L122.35 58.42L119.27 53.58Z;M112.07 58.42L115.50 63.27L122.36 58.42L118.93 53.58Z;M111.73 58.42L115.50 63.27L122.35 58.42L118.58 53.58Z;M111.40 58.42L115.50 63.27L122.31 58.42L118.22 53.58Z;M111.09 58.42L115.50 63.27L122.25 58.42L117.85 53.58Z;M110.79 58.42L115.50 63.27L122.17 58.42L117.47 53.58Z;M110.51 58.42L115.50 63.27L122.07 58.42L117.08 53.58Z;M110.25 58.42L115.50 63.27L121.94 58.42L116.69 53.58Z;M110.00 58.42L115.50 63.27L121.80 58.42L116.30 53.58Z;M109.77 58.42L115.50 63.27L121.63 58.42L115.90 53.58Z;M109.56 58.42L115.50 63.27L121.44 58.42L115.50 53.58Z" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;1;1;1;1;1;1;1;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="fill" values="#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/></path><path d="M115.50 53.58L121.44 58.42L121.44 53.58L115.50 48.73Z" fill="#6827ad" stroke="#d8b0ff" stroke-width=".25" stroke-linejoin="round"><animate attributeName="d" values="M115.50 53.58L121.44 58.42L121.44 53.58L115.50 48.73Z;M115.10 53.58L121.23 58.42L121.63 53.58L115.50 48.73Z;M114.70 53.58L121.00 58.42L121.80 53.58L115.50 48.73Z;M114.31 53.58L120.75 58.42L121.94 53.58L115.50 48.73Z;M113.92 53.58L120.49 58.42L122.07 53.58L115.50 48.73Z;M113.53 53.58L120.21 58.42L122.17 53.58L115.50 48.73Z;M113.15 53.58L119.91 58.42L122.25 53.58L115.50 48.73Z;M112.78 53.58L119.60 58.42L122.31 53.58L115.50 48.73Z;M112.42 53.58L119.27 58.42L122.35 53.58L115.50 48.73Z;M112.07 53.58L118.93 58.42L122.36 53.58L115.50 48.73Z;M111.73 53.58L118.58 58.42L122.35 53.58L115.50 48.73Z;M111.40 53.58L118.22 58.42L122.31 53.58L115.50 48.73Z;M111.09 53.58L117.85 58.42L122.25 53.58L115.50 48.73Z;M110.79 53.58L117.47 58.42L122.17 53.58L115.50 48.73Z;M110.51 53.58L117.08 58.42L122.07 53.58L115.50 48.73Z;M110.25 53.58L116.69 58.42L121.94 53.58L115.50 48.73Z;M110.00 53.58L116.30 58.42L121.80 53.58L115.50 48.73Z;M109.77 53.58L115.90 58.42L121.63 53.58L115.50 48.73Z;M109.56 53.58L115.50 58.42L121.44 53.58L115.50 48.73Z;M109.37 53.58L115.10 58.42L121.23 53.58L115.50 48.73Z;M109.20 53.58L114.70 58.42L121.00 53.58L115.50 48.73Z;M109.06 53.58L114.31 58.42L120.75 53.58L115.50 48.73Z;M108.93 53.58L113.92 58.42L120.49 53.58L115.50 48.73Z;M108.83 53.58L113.53 58.42L120.21 53.58L115.50 48.73Z;M108.75 53.58L113.15 58.42L119.91 53.58L115.50 48.73Z;M108.69 53.58L112.78 58.42L119.60 53.58L115.50 48.73Z;M108.65 53.58L112.42 58.42L119.27 53.58L115.50 48.73Z;M108.64 53.58L112.07 58.42L118.93 53.58L115.50 48.73Z;M108.65 53.58L111.73 58.42L118.58 53.58L115.50 48.73Z;M108.69 53.58L111.40 58.42L118.22 53.58L115.50 48.73Z;M108.75 53.58L111.09 58.42L117.85 53.58L115.50 48.73Z;M108.83 53.58L110.79 58.42L117.47 53.58L115.50 48.73Z;M108.93 53.58L110.51 58.42L117.08 53.58L115.50 48.73Z;M109.06 53.58L110.25 58.42L116.69 53.58L115.50 48.73Z;M109.20 53.58L110.00 58.42L116.30 53.58L115.50 48.73Z;M109.37 53.58L109.77 58.42L115.90 53.58L115.50 48.73Z;M109.56 53.58L109.56 58.42L115.50 53.58L115.50 48.73Z" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="fill" values="#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6a28af;#6c29b2;#6f2bb6;#722cba;#752ebd;#7830c1;#7b31c5;#7e33c9;#8235ce;#8537d2;#8839d6;#8c3dd9;#8f41db;#9346dd;#964bdf;#994fe1;#9d54e3;#a058e5" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/></path><path d="M109.56 58.42L109.56 53.58L115.50 58.42L115.50 63.27Z" fill="#772fc0" stroke="#d8b0ff" stroke-width=".25" stroke-linejoin="round"><animate attributeName="d" values="M109.56 58.42L109.56 53.58L115.50 58.42L115.50 63.27Z;M109.37 58.42L109.77 53.58L115.90 58.42L115.50 63.27Z;M109.20 58.42L110.00 53.58L116.30 58.42L115.50 63.27Z;M109.06 58.42L110.25 53.58L116.69 58.42L115.50 63.27Z;M108.93 58.42L110.51 53.58L117.08 58.42L115.50 63.27Z;M108.83 58.42L110.79 53.58L117.47 58.42L115.50 63.27Z;M108.75 58.42L111.09 53.58L117.85 58.42L115.50 63.27Z;M108.69 58.42L111.40 53.58L118.22 58.42L115.50 63.27Z;M108.65 58.42L111.73 53.58L118.58 58.42L115.50 63.27Z;M108.64 58.42L112.07 53.58L118.93 58.42L115.50 63.27Z;M108.65 58.42L112.42 53.58L119.27 58.42L115.50 63.27Z;M108.69 58.42L112.78 53.58L119.60 58.42L115.50 63.27Z;M108.75 58.42L113.15 53.58L119.91 58.42L115.50 63.27Z;M108.83 58.42L113.53 53.58L120.21 58.42L115.50 63.27Z;M108.93 58.42L113.92 53.58L120.49 58.42L115.50 63.27Z;M109.06 58.42L114.31 53.58L120.75 58.42L115.50 63.27Z;M109.20 58.42L114.70 53.58L121.00 58.42L115.50 63.27Z;M109.37 58.42L115.10 53.58L121.23 58.42L115.50 63.27Z;M109.56 58.42L115.50 53.58L121.44 58.42L115.50 63.27Z;M109.77 58.42L115.90 53.58L121.63 58.42L115.50 63.27Z;M110.00 58.42L116.30 53.58L121.80 58.42L115.50 63.27Z;M110.25 58.42L116.69 53.58L121.94 58.42L115.50 63.27Z;M110.51 58.42L117.08 53.58L122.07 58.42L115.50 63.27Z;M110.79 58.42L117.47 53.58L122.17 58.42L115.50 63.27Z;M111.09 58.42L117.85 53.58L122.25 58.42L115.50 63.27Z;M111.40 58.42L118.22 53.58L122.31 58.42L115.50 63.27Z;M111.73 58.42L118.58 53.58L122.35 58.42L115.50 63.27Z;M112.07 58.42L118.93 53.58L122.36 58.42L115.50 63.27Z;M112.42 58.42L119.27 53.58L122.35 58.42L115.50 63.27Z;M112.78 58.42L119.60 53.58L122.31 58.42L115.50 63.27Z;M113.15 58.42L119.91 53.58L122.25 58.42L115.50 63.27Z;M113.53 58.42L120.21 53.58L122.17 58.42L115.50 63.27Z;M113.92 58.42L120.49 53.58L122.07 58.42L115.50 63.27Z;M114.31 58.42L120.75 53.58L121.94 58.42L115.50 63.27Z;M114.70 58.42L121.00 53.58L121.80 58.42L115.50 63.27Z;M115.10 58.42L121.23 53.58L121.63 58.42L115.50 63.27Z;M115.50 58.42L121.44 53.58L121.44 58.42L115.50 63.27Z" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="fill" values="#772fc0;#7830c1;#7930c2;#7930c3;#7930c3;#7930c3;#7930c3;#7930c2;#7830c1;#772fc0;#762fbf;#752ebe;#742dbc;#722cba;#702bb8;#6f2ab5;#6c29b3;#6a28b0;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/></path><path d="M115.50 53.58L109.56 58.42L115.50 63.27L121.44 58.42Z" fill="#6827ad" stroke="#d8b0ff" stroke-width=".25" stroke-linejoin="round"><animate attributeName="d" values="M115.50 53.58L109.56 58.42L115.50 63.27L121.44 58.42Z;M115.10 53.58L109.37 58.42L115.50 63.27L121.23 58.42Z;M114.70 53.58L109.20 58.42L115.50 63.27L121.00 58.42Z;M114.31 53.58L109.06 58.42L115.50 63.27L120.75 58.42Z;M113.92 53.58L108.93 58.42L115.50 63.27L120.49 58.42Z;M113.53 53.58L108.83 58.42L115.50 63.27L120.21 58.42Z;M113.15 53.58L108.75 58.42L115.50 63.27L119.91 58.42Z;M112.78 53.58L108.69 58.42L115.50 63.27L119.60 58.42Z;M112.42 53.58L108.65 58.42L115.50 63.27L119.27 58.42Z;M112.07 53.58L108.64 58.42L115.50 63.27L118.93 58.42Z;M111.73 53.58L108.65 58.42L115.50 63.27L118.58 58.42Z;M111.40 53.58L108.69 58.42L115.50 63.27L118.22 58.42Z;M111.09 53.58L108.75 58.42L115.50 63.27L117.85 58.42Z;M110.79 53.58L108.83 58.42L115.50 63.27L117.47 58.42Z;M110.51 53.58L108.93 58.42L115.50 63.27L117.08 58.42Z;M110.25 53.58L109.06 58.42L115.50 63.27L116.69 58.42Z;M110.00 53.58L109.20 58.42L115.50 63.27L116.30 58.42Z;M109.77 53.58L109.37 58.42L115.50 63.27L115.90 58.42Z;M109.56 53.58L109.56 58.42L115.50 63.27L115.50 58.42Z;M109.37 53.58L109.77 58.42L115.50 63.27L115.10 58.42Z;M109.20 53.58L110.00 58.42L115.50 63.27L114.70 58.42Z;M109.06 53.58L110.25 58.42L115.50 63.27L114.31 58.42Z;M108.93 53.58L110.51 58.42L115.50 63.27L113.92 58.42Z;M108.83 53.58L110.79 58.42L115.50 63.27L113.53 58.42Z;M108.75 53.58L111.09 58.42L115.50 63.27L113.15 58.42Z;M108.69 53.58L111.40 58.42L115.50 63.27L112.78 58.42Z;M108.65 53.58L111.73 58.42L115.50 63.27L112.42 58.42Z;M108.64 53.58L112.07 58.42L115.50 63.27L112.07 58.42Z;M108.65 53.58L112.42 58.42L115.50 63.27L111.73 58.42Z;M108.69 53.58L112.78 58.42L115.50 63.27L111.40 58.42Z;M108.75 53.58L113.15 58.42L115.50 63.27L111.09 58.42Z;M108.83 53.58L113.53 58.42L115.50 63.27L110.79 58.42Z;M108.93 53.58L113.92 58.42L115.50 63.27L110.51 58.42Z;M109.06 53.58L114.31 58.42L115.50 63.27L110.25 58.42Z;M109.20 53.58L114.70 58.42L115.50 63.27L110.00 58.42Z;M109.37 53.58L115.10 58.42L115.50 63.27L109.77 58.42Z;M109.56 53.58L115.50 58.42L115.50 63.27L109.56 58.42Z" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;1;1;1;1;1;1;1;1;1" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="fill" values="#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6a28b0;#6c29b3;#6f2ab5;#702bb8;#722cba;#742dbc;#752ebe;#762fbf;#772fc0" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/></path><path d="M115.50 48.73L121.44 53.58L115.50 58.42L109.56 53.58Z" fill="#ba7cf4" stroke="#d8b0ff" stroke-width=".25" stroke-linejoin="round"><animate attributeName="d" values="M115.50 48.73L121.44 53.58L115.50 58.42L109.56 53.58Z;M115.50 48.73L121.63 53.58L115.90 58.42L109.77 53.58Z;M115.50 48.73L121.80 53.58L116.30 58.42L110.00 53.58Z;M115.50 48.73L121.94 53.58L116.69 58.42L110.25 53.58Z;M115.50 48.73L122.07 53.58L117.08 58.42L110.51 53.58Z;M115.50 48.73L122.17 53.58L117.47 58.42L110.79 53.58Z;M115.50 48.73L122.25 53.58L117.85 58.42L111.09 53.58Z;M115.50 48.73L122.31 53.58L118.22 58.42L111.40 53.58Z;M115.50 48.73L122.35 53.58L118.58 58.42L111.73 53.58Z;M115.50 48.73L122.36 53.58L118.93 58.42L112.07 53.58Z;M115.50 48.73L122.35 53.58L119.27 58.42L112.42 53.58Z;M115.50 48.73L122.31 53.58L119.60 58.42L112.78 53.58Z;M115.50 48.73L122.25 53.58L119.91 58.42L113.15 53.58Z;M115.50 48.73L122.17 53.58L120.21 58.42L113.53 53.58Z;M115.50 48.73L122.07 53.58L120.49 58.42L113.92 53.58Z;M115.50 48.73L121.94 53.58L120.75 58.42L114.31 53.58Z;M115.50 48.73L121.80 53.58L121.00 58.42L114.70 53.58Z;M115.50 48.73L121.63 53.58L121.23 58.42L115.10 53.58Z;M115.50 48.73L121.44 53.58L121.44 58.42L115.50 53.58Z;M115.50 48.73L121.23 53.58L121.63 58.42L115.90 53.58Z;M115.50 48.73L121.00 53.58L121.80 58.42L116.30 53.58Z;M115.50 48.73L120.75 53.58L121.94 58.42L116.69 53.58Z;M115.50 48.73L120.49 53.58L122.07 58.42L117.08 53.58Z;M115.50 48.73L120.21 53.58L122.17 58.42L117.47 53.58Z;M115.50 48.73L119.91 53.58L122.25 58.42L117.85 53.58Z;M115.50 48.73L119.60 53.58L122.31 58.42L118.22 53.58Z;M115.50 48.73L119.27 53.58L122.35 58.42L118.58 53.58Z;M115.50 48.73L118.93 53.58L122.36 58.42L118.93 53.58Z;M115.50 48.73L118.58 53.58L122.35 58.42L119.27 53.58Z;M115.50 48.73L118.22 53.58L122.31 58.42L119.60 53.58Z;M115.50 48.73L117.85 53.58L122.25 58.42L119.91 53.58Z;M115.50 48.73L117.47 53.58L122.17 58.42L120.21 53.58Z;M115.50 48.73L117.08 53.58L122.07 58.42L120.49 53.58Z;M115.50 48.73L116.69 53.58L121.94 58.42L120.75 53.58Z;M115.50 48.73L116.30 53.58L121.80 58.42L121.00 53.58Z;M115.50 48.73L115.90 53.58L121.63 58.42L121.23 53.58Z;M115.50 48.73L115.50 53.58L121.44 58.42L121.44 53.58Z" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;1;0;0;0;0;0;0;0;0;0;0" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="fill" values="#ba7cf4;#b879f2;#b575f1;#b271ef;#af6eee;#ac6aec;#a965ea;#a661e8;#a35de6;#a058e5;#9d54e3;#994fe1;#964bdf;#9346dd;#8f41db;#8c3dd9;#8839d6;#8537d2;#8235ce;#7e33c9;#7b31c5;#7830c1;#752ebd;#722cba;#6f2bb6;#6c29b2;#6a28af;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad;#6827ad" keyTimes="0.0000;0.0278;0.0556;0.0833;0.1111;0.1389;0.1667;0.1944;0.2222;0.2500;0.2778;0.3056;0.3333;0.3611;0.3889;0.4167;0.4444;0.4722;0.5000;0.5278;0.5556;0.5833;0.6111;0.6389;0.6667;0.6944;0.7222;0.7500;0.7778;0.8056;0.8333;0.8611;0.8889;0.9167;0.9444;0.9722;1.0000" dur="2.4s" repeatCount="indefinite"/></path></g><g fill="none" stroke="#e8f4ff" stroke-linecap="round" stroke-width=".7" opacity=".75"><path d="M105 52q10-6 21 0" stroke-dasharray="5 7" style="animation:rwWind 1.4s linear infinite"/><path d="M104 59q11 6 23 0" stroke-dasharray="6 6" style="animation:rwWind 1.8s linear infinite reverse"/><path d="M107 56q8-3 17 0" stroke-dasharray="3 6" stroke-width=".5" style="animation:rwWind 1.1s linear infinite"/></g><path d="M104 38h22l-5 6-5 4-6-4z" fill="#6a5a4a"/><path d="M104 38h22v1.6h-22z" fill="#5aa84a"/><path d="M110 38v-6h10v6z" fill="#e8dcc0"/><path d="M108.5 32.4l6.5-5 6.5 5z" fill="#a84a3a"/><path d="M113.5 38v-3.5h2.4V38z" fill="#6a4a30"/><path d="M117 33.5h2v2h-2z" fill="#8ad8ff"/></g></g><path d="M40 28V18" stroke="#fff" stroke-width="1" stroke-linecap="round" style="transform-origin:40px 28px;animation:rwSpin 8s linear infinite"/><path d="M40 28h6" stroke="#fff" stroke-width="1.2" stroke-linecap="round" style="transform-origin:40px 28px;animation:rwSpin 48s linear infinite"/></svg></div>`,isle:top=>(top=>{const tree=(x,s,c)=>{const y=top(x)+2;return y>56?"":`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1.5 0h3v-8h-3z" fill="#5a4030"/><circle cx="0" cy="-12" r="7" fill="${c}"/><circle cx="-4" cy="-9" r="4.5" fill="${c}" opacity=".85"/></g>`};return [[1060,1.3,"#d8783a"],[1090,1,"#4a9a52"],[1130,1.2,"#e8a03a"],[1360,1.3,"#c85a3a"],[1388,1,"#4a9a52"],[1418,1.2,"#e8a03a"]].map(([x,s,c])=>tree(x,s,c)).join("")})(top)+(top=>{const x=1250,y=top.lo(x-56,x+56)+4,vx=1392,vy=top.lo(1350,1434)+5;return `<g transform="translate(${vx} ${vy}) scale(1.3)"><path d="M-34 10L-10-26h20L34 10z" fill="#5a4a48"/><path d="M-10-26h20l-4 5h-12z" fill="#ff6a2a"/><path d="M-3-24l-4 14 3 2zM4-23l3 10-2 1z" fill="#ff9a3a" opacity=".8"/>${[0,1,2].map(i=>`<circle cx="0" cy="-30" r="${4+i}" fill="#8a8494" opacity=".55" style="animation:rwSmokeUp 6s ease-out ${i*2}s infinite"/>`).join("")}</g><g transform="translate(${x} ${y}) scale(.95)"><path d="M-40 8h80l-6-8h-68z" fill="#5a5048"/><g stroke="#3a3f4a" stroke-width="1.6" fill="none"><path d="M-30 0V-96M-20 0V-96"/><path d="M-30 -96h10M-30 0l10-16-10-16 10-16-10-16 10-16-10-16"/><path d="M-20 -40h11M-20 -72h11"/></g><path d="M-9 0V-76q9-30 18 0V0z" fill="#2a2b33"/><path d="M-9 0V-76q4-14 9-24v100z" fill="#1c1d24"/><path d="M-4 -96q4-10 8 0z" fill="#e8742a"/><path d="M-9 -64h18v3h-18zM-9 -20h18v3h-18z" fill="#6a6c78"/><circle cx="0" cy="-48" r="3" fill="#8ad8ff" stroke="#6a6c78" stroke-width="1"/><path d="M9 -4V-44q4-10 8 0V-4z" fill="#33343e"/><path d="M9 -30h8v3h-8z" fill="#6a6c78"/><path d="M-9 0l-9 8v-16l9-10zM9 0l9 8v-6zM17 -4l5 8v-12z" fill="#e8742a"/>${[0,1,2].map(i=>`<circle cx="${-14+i*14}" cy="6" r="6" fill="#e8e8f0" opacity=".5" style="animation:rwSteam 4s ease-out ${i*1.3}s infinite"/>`).join("")}</g>`})(top)},{id:"song-c4",kind:"song",group:"c4",name:"Chapter 4 song",sub:"An original track for the fourth chapter",level:40,collText:"finish every Chapter 4 pass",coll:c=>(c.chDone||[]).includes("Chapter 4"),song:"fnC4"}],
 css:`@keyframes rwFloat{50%{transform:translateY(-1.6%)}}@keyframes rwSnowL{from{transform:translateY(0)}to{transform:translateY(50%)}}@keyframes rwFlapU{0%{opacity:1}50%{opacity:0}}@keyframes rwFlapD{0%{opacity:0}50%{opacity:1}}@keyframes rwBunt{0%,100%{transform:translateX(-6px) rotate(-.4deg)}50%{transform:translateX(6px) rotate(.4deg)}}@keyframes rwSnowD{from{background-position:0 0,0 0,0 0,0 0,0 0,0 0}to{background-position:20px 360px,-14px 360px,10px 360px,-8px 360px,12px 360px,-18px 360px}}@keyframes rwSpark{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(9px,-5px)}}@keyframes rwRollX{from{transform:translateX(-26px)}to{transform:translateX(14px)}}@keyframes rwRollR{from{transform:rotate(0)}to{transform:rotate(180deg)}}@keyframes rwBlimp{from{transform:translateX(-60px)}to{transform:translateX(220px)}}@keyframes rwGlide{from{transform:translateX(-30px)}to{transform:translateX(190px)}}@keyframes rwFlap{50%{transform:scaleY(.4)}}
@keyframes rwDrift{to{transform:translateX(10px)}}@keyframes rwSway{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}@keyframes rwFlutter{0%,100%{transform:skewX(0)}50%{transform:skewX(10deg)}}
@keyframes rwComet{from{transform:translate(8px,-5px)}to{transform:translate(-10px,6px)}}@keyframes rwFall{0%{transform:translate(0,0);opacity:0}6%{opacity:1}80%{opacity:1}100%{transform:translate(-62px,44px);opacity:0}}@keyframes rwTrail{0%{stroke-dashoffset:60;opacity:0}8%{opacity:1}45%,88%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
@keyframes rwFlicker{0%,100%{opacity:1}47%{opacity:.55}50%{opacity:1}83%{opacity:.7}86%{opacity:1}}@keyframes rwShimmer{50%{opacity:.6}}@keyframes rwRunes{50%{opacity:.25}}
@keyframes rwSmoke{0%{opacity:0;transform:translate(0,0) scale(.6)}15%{opacity:.7}100%{opacity:0;transform:translate(8px,-70px) scale(1.8)}}@keyframes rwEmber{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}100%{opacity:0;transform:translate(5px,-60px)}}
@keyframes rwShoot{0%,70%{opacity:0;transform:translate(0,0)}72%{opacity:1}85%{opacity:0;transform:translate(-50px,25px)}100%{opacity:0}}@keyframes rwGridMove{to{background-position:44px 44px}}@keyframes rwPulse{50%{opacity:.6}}@keyframes rwSnow{to{transform:translateY(50%)}}
@keyframes rwDash{to{stroke-dashoffset:-164}}@keyframes rwSpin{to{transform:rotate(360deg)}}
.rw-sky{position:absolute;inset:0;pointer-events:none}.rw-sky .rw-art,.rw-mini .rw-art{position:absolute;inset:0;width:100%;height:100%}.rw-snow{position:absolute;inset:-100% 0 0;background-image:radial-gradient(circle,#fff 1.2px,transparent 1.6px),radial-gradient(circle,#fff .9px,transparent 1.3px);background-size:46px 46px,29px 29px;background-position:0 0,13px 17px;opacity:.85;animation:rwSnow 18s linear infinite}.rw-grid9{position:absolute;inset:0;animation:rwGridMove 8s linear infinite;background-image:linear-gradient(#bff6ff33 1px,transparent 1px),linear-gradient(90deg,#bff6ff33 1px,transparent 1px);background-size:44px 44px}.rw-tint{position:absolute;inset:0}.rw-bunt{position:absolute;left:-30px;right:-30px;top:5%;height:26px;background-repeat:repeat-x;animation:rwBunt 7s ease-in-out infinite;transform-origin:50% 0}.rw-mini .rw-bunt{top:4px;background-size:45px 13px;height:13px}.rw-snowL{position:absolute;left:0;right:0;top:-100%;height:200%;animation:rwSnowL linear infinite;will-change:transform}.rw-snowL i{position:absolute;border-radius:50%;background:#fff}.rw-snowD{position:absolute;inset:0;opacity:.8;background-image:radial-gradient(circle at 23px 41px,#fff 1.1px,transparent 1.6px),radial-gradient(circle at 71px 12px,#fff 1.3px,transparent 1.8px),radial-gradient(circle at 48px 77px,#fff 1px,transparent 1.5px),radial-gradient(circle at 109px 58px,#fff 1.6px,transparent 2.1px),radial-gradient(circle at 15px 140px,#fff 1.2px,transparent 1.7px),radial-gradient(circle at 132px 103px,#fff 1.4px,transparent 1.9px);background-size:97px 90px,131px 120px,97px 90px,173px 180px,173px 180px,131px 120px;animation:rwSnowD 14s linear infinite}.rw-wu{animation:rwFlapU .36s steps(1) infinite;animation-delay:var(--fd,0s)}.rw-wd{animation:rwFlapD .36s steps(1) infinite;animation-delay:var(--fd,0s)}.rw-low{position:absolute;left:0;right:0;bottom:var(--rw-low,0);height:45%}.rw-topw svg,.rw-loww svg,.rw-side svg{overflow:visible}.rw-side{position:absolute;right:0;bottom:var(--rw-low,0);height:78%;width:42%}@media (min-width:1100px){.rw-side{width:calc((100% - 700px)/2)}}.rw-mini .rw-side{bottom:0;height:100%;width:50%}.rw-topw,.rw-loww{position:absolute;top:0;bottom:0;left:0;right:0;margin:0 auto;max-width:640px}.rw-topw.rw-big{max-width:none}.rw-loww{max-width:960px}.rw-mini .rw-low{bottom:0}
@media (prefers-reduced-motion:reduce){.rw-art,.rw-art *{animation:none!important}}
.rw-g{margin:14px 0 6px;font-size:15px}.rw-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.rw-tabs::-webkit-scrollbar{display:none}.rw-tab{flex:none;border:2px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:6px 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;opacity:.7}.rw-tab small{font-weight:500;opacity:.8}.rw-tab.on{opacity:1;background:var(--rw-tab,#ffd23a);color:#1b1d33;border-color:#1b1d33}.rw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
.rw-card{display:flex;flex-direction:column;gap:3px;padding:8px;text-align:center;border-radius:12px;border:2px solid #d5deef;background:#fff}.rw-card.on{border-color:#2fbf4a;background:#effbf1}
.rw-card b{font-size:14px}.rw-card span{font-size:12px;color:#5a6787;line-height:1.25}.rw-card small{font-size:12px;color:#7a8099;margin-top:auto}
.rw-card .btn{margin-top:auto;padding:6px 10px;font-size:14px}.rw-thumb{position:relative;height:72px;border-radius:8px;overflow:hidden}
.rw-mini{position:absolute;inset:0;overflow:hidden}.rw-note{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(135deg,#2a3b8f,#7a3bd6)}.rw-note svg{width:34px;height:34px}
.rw-card.locked .rw-thumb>*:not(.rw-lock){filter:grayscale(.85) brightness(.75)}.rw-lock{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#fff;font-weight:800;font-size:15px;text-shadow:0 1px 3px #000c}.rw-lock svg{width:20px;height:20px}.rw-lock em{background:#0d1b3dcc;color:#fff;border-radius:999px;padding:2px 10px;font-size:14px;text-shadow:none}.rw-card.locked b,.rw-card.locked span{color:#8a90a6}
.rw-sec h3 small{font-size:13px;font-weight:600;color:#7a8099;margin-left:6px}
.rw-toast{position:fixed;left:50%;bottom:20px;transform:translate(-50%,30px);opacity:0;z-index:9997;display:flex;flex-direction:column;align-items:center;padding:10px 18px;border:0;border-radius:12px;cursor:pointer;font:inherit;transition:.35s}
.rw-toast.in{transform:translate(-50%,0);opacity:1}.rw-toast b{font-size:15px}.rw-toast span{font-size:14px}@keyframes rwBoat{from{transform:translateX(-20px)}to{transform:translateX(180px)}}@keyframes rwWave{to{transform:translateX(-20px)}}@keyframes rwSweep{0%,100%{transform:rotate(-24deg)}50%{transform:rotate(24deg)}}@keyframes rwHeli{from{transform:translateX(-40px)}to{transform:translateX(190px)}}@keyframes rwRotor{50%{transform:scaleX(.15)}}@keyframes rwRing{0%{transform:scale(.6);opacity:.9}100%{transform:scale(6);opacity:0}}@keyframes rwZip{0%,100%{transform:translate(0,0)}30%{transform:translate(30px,6px)}60%{transform:translate(-12px,10px)}}@keyframes rwEq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}@keyframes rwNote{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(6px,-60px);opacity:0}}@keyframes rwLeaf{0%{transform:translate(0,0) rotate(0);opacity:0}8%{opacity:1}100%{transform:translate(-18px,72px) rotate(320deg);opacity:0}}@keyframes rwRain{to{background-position:-30px 120px,-20px 90px}}.rw-rain{position:absolute;inset:0;background-image:repeating-linear-gradient(105deg,#cfe8ff55 0 1px,transparent 1px 22px),repeating-linear-gradient(105deg,#cfe8ff33 0 1px,transparent 1px 14px);background-size:30px 120px,20px 90px;animation:rwRain .7s linear infinite}@media (prefers-reduced-motion:reduce){.rw-rain{animation:none}}@keyframes rwBlimp{from{transform:translateX(-30px)}to{transform:translateX(190px)}}@keyframes rwSeed{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(4px,-66px);opacity:0}}@keyframes rwBlob{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(3px,-2px) scale(1.15)}}@keyframes rwAsh{0%{transform:translate(0,0);opacity:0}10%{opacity:.9}100%{transform:translate(-10px,44px);opacity:0}}@keyframes rwCable{from{transform:translate(62px,84px)}to{transform:translate(100px,60px)}}@keyframes rwPlume{0%{transform:translate(0,0) scale(.6);opacity:.9}100%{transform:translate(8px,-34px) scale(2.2);opacity:0}}.rw-sn0{position:absolute;left:0;top:0;width:1px;height:1px;border-radius:50%;box-shadow:32.4vw 15.1vh 0 1px #ffffffe6,32.4vw -84.9vh 0 1px #ffffffe6,65.1vw 7.2vh 0 1px #ffffffe6,65.1vw -92.8vh 0 1px #ffffffe6,53.6vw 36.6vh 0 1px #ffffffe6,53.6vw -63.4vh 0 1px #ffffffe6,5.8vw 50.7vh 0 1px #ffffffe6,5.8vw -49.3vh 0 1px #ffffffe6,3.7vw 43.4vh 0 1px #ffffffe6,3.7vw -56.6vh 0 1px #ffffffe6,7.0vw 9.1vh 0 1px #ffffffe6,7.0vw -90.9vh 0 1px #ffffffe6,42.5vw 82.7vh 0 1px #ffffffe6,42.5vw -17.3vh 0 1px #ffffffe6,12.4vw 22.3vh 0 1px #ffffffe6,12.4vw -77.7vh 0 1px #ffffffe6,62.7vw 94.8vh 0 1px #ffffffe6,62.7vw -5.2vh 0 1px #ffffffe6,57.7vw 39.7vh 0 1px #ffffffe6,57.7vw -60.3vh 0 1px #ffffffe6,97.6vw 4.7vh 0 1px #ffffffe6,97.6vw -95.3vh 0 1px #ffffffe6,85.8vw 29.0vh 0 1px #ffffffe6,85.8vw -71.0vh 0 1px #ffffffe6,14.4vw 11.8vh 0 1px #ffffffe6,14.4vw -88.2vh 0 1px #ffffffe6,30.8vw 81.6vh 0 1px #ffffffe6,30.8vw -18.4vh 0 1px #ffffffe6,18.1vw 58.2vh 0 1px #ffffffe6,18.1vw -41.8vh 0 1px #ffffffe6,63.9vw 37.2vh 0 1px #ffffffe6,63.9vw -62.8vh 0 1px #ffffffe6,54.8vw 6.3vh 0 1px #ffffffe6,54.8vw -93.7vh 0 1px #ffffffe6,6.0vw 20.6vh 0 1px #ffffffe6,6.0vw -79.4vh 0 1px #ffffffe6,68.0vw 42.8vh 0 1px #ffffffe6,68.0vw -57.2vh 0 1px #ffffffe6,31.4vw 58.6vh 0 1px #ffffffe6,31.4vw -41.4vh 0 1px #ffffffe6,45.3vw 30.0vh 0 1px #ffffffe6,45.3vw -70.0vh 0 1px #ffffffe6,79.4vw 69.9vh 0 1px #ffffffe6,79.4vw -30.1vh 0 1px #ffffffe6,24.4vw 57.4vh 0 1px #ffffffe6,24.4vw -42.6vh 0 1px #ffffffe6,52.5vw 87.5vh 0 1px #ffffffe6,52.5vw -12.5vh 0 1px #ffffffe6,72.9vw 28.8vh 0 1px #ffffffe6,72.9vw -71.2vh 0 1px #ffffffe6,98.0vw 11.8vh 0 1px #ffffffe6,98.0vw -88.2vh 0 1px #ffffffe6,41.8vw 75.7vh 0 1px #ffffffe6,41.8vw -24.3vh 0 1px #ffffffe6,15.2vw 48.9vh 0 1px #ffffffe6,15.2vw -51.1vh 0 1px #ffffffe6,3.9vw 66.8vh 0 1px #ffffffe6,3.9vw -33.2vh 0 1px #ffffffe6,76.5vw 57.3vh 0 1px #ffffffe6,76.5vw -42.7vh 0 1px #ffffffe6,87.5vw 31.4vh 0 1px #ffffffe6,87.5vw -68.6vh 0 1px #ffffffe6,69.5vw 59.4vh 0 1px #ffffffe6,69.5vw -40.6vh 0 1px #ffffffe6,58.0vw 45.6vh 0 1px #ffffffe6,58.0vw -54.4vh 0 1px #ffffffe6,84.0vw 94.5vh 0 1px #ffffffe6,84.0vw -5.5vh 0 1px #ffffffe6,47.4vw 66.4vh 0 1px #ffffffe6,47.4vw -33.6vh 0 1px #ffffffe6,6.1vw 70.1vh 0 1px #ffffffe6,6.1vw -29.9vh 0 1px #ffffffe6,64.7vw 99.3vh 0 1px #ffffffe6,64.7vw -0.7vh 0 1px #ffffffe6,82.2vw 28.5vh 0 1px #ffffffe6,82.2vw -71.5vh 0 1px #ffffffe6,38.6vw 66.9vh 0 1px #ffffffe6,38.6vw -33.1vh 0 1px #ffffffe6,2.3vw 46.2vh 0 1px #ffffffe6,2.3vw -53.8vh 0 1px #ffffffe6,16.8vw 11.7vh 0 1px #ffffffe6,16.8vw -88.3vh 0 1px #ffffffe6,5.9vw 76.8vh 0 1px #ffffffe6,5.9vw -23.2vh 0 1px #ffffffe6,12.9vw 24.8vh 0 1px #ffffffe6,12.9vw -75.2vh 0 1px #ffffffe6,39.1vw 87.1vh 0 1px #ffffffe6,39.1vw -12.9vh 0 1px #ffffffe6,8.1vw 44.9vh 0 1px #ffffffe6,8.1vw -55.1vh 0 1px #ffffffe6,54.9vw 88.3vh 0 1px #ffffffe6,54.9vw -11.7vh 0 1px #ffffffe6,81.9vw 86.4vh 0 1px #ffffffe6,81.9vw -13.6vh 0 1px #ffffffe6,27.8vw 41.5vh 0 1px #ffffffe6,27.8vw -58.5vh 0 1px #ffffffe6,35.9vw 88.4vh 0 1px #ffffffe6,35.9vw -11.6vh 0 1px #ffffffe6,95.8vw 15.1vh 0 1px #ffffffe6,95.8vw -84.9vh 0 1px #ffffffe6,17.6vw 23.2vh 0 1px #ffffffe6,17.6vw -76.8vh 0 1px #ffffffe6,23.3vw 48.5vh 0 1px #ffffffe6,23.3vw -51.5vh 0 1px #ffffffe6,58.9vw 26.3vh 0 1px #ffffffe6,58.9vw -73.7vh 0 1px #ffffffe6,0.4vw 41.9vh 0 1px #ffffffe6,0.4vw -58.1vh 0 1px #ffffffe6,36.9vw 56.6vh 0 1px #ffffffe6,36.9vw -43.4vh 0 1px #ffffffe6,95.3vw 69.0vh 0 1px #ffffffe6,95.3vw -31.0vh 0 1px #ffffffe6,51.5vw 61.8vh 0 1px #ffffffe6,51.5vw -38.2vh 0 1px #ffffffe6,67.6vw 5.4vh 0 1px #ffffffe6,67.6vw -94.6vh 0 1px #ffffffe6,90.0vw 78.0vh 0 1px #ffffffe6,90.0vw -22.0vh 0 1px #ffffffe6,87.5vw 79.8vh 0 1px #ffffffe6,87.5vw -20.2vh 0 1px #ffffffe6,39.2vw 39.9vh 0 1px #ffffffe6,39.2vw -60.1vh 0 1px #ffffffe6,10.4vw 63.4vh 0 1px #ffffffe6,10.4vw -36.6vh 0 1px #ffffffe6,6.2vw 6.7vh 0 1px #ffffffe6,6.2vw -93.3vh 0 1px #ffffffe6,20.9vw 16.2vh 0 1px #ffffffe6,20.9vw -83.8vh 0 1px #ffffffe6,34.0vw 5.3vh 0 1px #ffffffe6,34.0vw -94.7vh 0 1px #ffffffe6,0.0vw 15.1vh 0 1px #ffffffe6,0.0vw -84.9vh 0 1px #ffffffe6,10.1vw 36.4vh 0 1px #ffffffe6,10.1vw -63.6vh 0 1px #ffffffe6,2.6vw 87.4vh 0 1px #ffffffe6,2.6vw -12.6vh 0 1px #ffffffe6,61.4vw 14.9vh 0 1px #ffffffe6,61.4vw -85.1vh 0 1px #ffffffe6,25.2vw 34.7vh 0 1px #ffffffe6,25.2vw -65.3vh 0 1px #ffffffe6;animation:rwSn 9s linear infinite}.rw-sn1{position:absolute;left:0;top:0;width:1px;height:1px;border-radius:50%;box-shadow:36.4vw 12.3vh 0 0.6px #ffffffb3,36.4vw -87.7vh 0 0.6px #ffffffb3,84.9vw 99.3vh 0 0.6px #ffffffb3,84.9vw -0.7vh 0 0.6px #ffffffb3,46.6vw 48.4vh 0 0.6px #ffffffb3,46.6vw -51.6vh 0 0.6px #ffffffb3,8.6vw 10.2vh 0 0.6px #ffffffb3,8.6vw -89.8vh 0 0.6px #ffffffb3,34.3vw 26.5vh 0 0.6px #ffffffb3,34.3vw -73.5vh 0 0.6px #ffffffb3,82.9vw 16.1vh 0 0.6px #ffffffb3,82.9vw -83.9vh 0 0.6px #ffffffb3,2.3vw 95.1vh 0 0.6px #ffffffb3,2.3vw -4.9vh 0 0.6px #ffffffb3,52.8vw 14.7vh 0 0.6px #ffffffb3,52.8vw -85.3vh 0 0.6px #ffffffb3,54.3vw 2.7vh 0 0.6px #ffffffb3,54.3vw -97.3vh 0 0.6px #ffffffb3,52.8vw 97.9vh 0 0.6px #ffffffb3,52.8vw -2.1vh 0 0.6px #ffffffb3,86.3vw 69.6vh 0 0.6px #ffffffb3,86.3vw -30.4vh 0 0.6px #ffffffb3,26.1vw 36.7vh 0 0.6px #ffffffb3,26.1vw -63.3vh 0 0.6px #ffffffb3,16.7vw 77.2vh 0 0.6px #ffffffb3,16.7vw -22.8vh 0 0.6px #ffffffb3,53.3vw 77.9vh 0 0.6px #ffffffb3,53.3vw -22.1vh 0 0.6px #ffffffb3,33.0vw 22.3vh 0 0.6px #ffffffb3,33.0vw -77.7vh 0 0.6px #ffffffb3,81.2vw 98.5vh 0 0.6px #ffffffb3,81.2vw -1.5vh 0 0.6px #ffffffb3,85.3vw 80.6vh 0 0.6px #ffffffb3,85.3vw -19.4vh 0 0.6px #ffffffb3,81.8vw 74.0vh 0 0.6px #ffffffb3,81.8vw -26.0vh 0 0.6px #ffffffb3,22.7vw 51.8vh 0 0.6px #ffffffb3,22.7vw -48.2vh 0 0.6px #ffffffb3,35.6vw 2.9vh 0 0.6px #ffffffb3,35.6vw -97.1vh 0 0.6px #ffffffb3,2.8vw 27.9vh 0 0.6px #ffffffb3,2.8vw -72.1vh 0 0.6px #ffffffb3,25.9vw 69.3vh 0 0.6px #ffffffb3,25.9vw -30.7vh 0 0.6px #ffffffb3,95.7vw 44.7vh 0 0.6px #ffffffb3,95.7vw -55.3vh 0 0.6px #ffffffb3,93.7vw 98.8vh 0 0.6px #ffffffb3,93.7vw -1.2vh 0 0.6px #ffffffb3,95.5vw 36.5vh 0 0.6px #ffffffb3,95.5vw -63.5vh 0 0.6px #ffffffb3,22.0vw 22.7vh 0 0.6px #ffffffb3,22.0vw -77.3vh 0 0.6px #ffffffb3,19.7vw 20.4vh 0 0.6px #ffffffb3,19.7vw -79.6vh 0 0.6px #ffffffb3,62.4vw 90.0vh 0 0.6px #ffffffb3,62.4vw -10.0vh 0 0.6px #ffffffb3,84.0vw 47.9vh 0 0.6px #ffffffb3,84.0vw -52.1vh 0 0.6px #ffffffb3,65.3vw 80.0vh 0 0.6px #ffffffb3,65.3vw -20.0vh 0 0.6px #ffffffb3,8.5vw 66.1vh 0 0.6px #ffffffb3,8.5vw -33.9vh 0 0.6px #ffffffb3,91.0vw 78.2vh 0 0.6px #ffffffb3,91.0vw -21.8vh 0 0.6px #ffffffb3,75.0vw 47.8vh 0 0.6px #ffffffb3,75.0vw -52.2vh 0 0.6px #ffffffb3,17.9vw 78.9vh 0 0.6px #ffffffb3,17.9vw -21.1vh 0 0.6px #ffffffb3,33.3vw 80.1vh 0 0.6px #ffffffb3,33.3vw -19.9vh 0 0.6px #ffffffb3,97.2vw 39.6vh 0 0.6px #ffffffb3,97.2vw -60.4vh 0 0.6px #ffffffb3,40.1vw 94.7vh 0 0.6px #ffffffb3,40.1vw -5.3vh 0 0.6px #ffffffb3,72.5vw 17.0vh 0 0.6px #ffffffb3,72.5vw -83.0vh 0 0.6px #ffffffb3,12.7vw 15.1vh 0 0.6px #ffffffb3,12.7vw -84.9vh 0 0.6px #ffffffb3,90.5vw 80.7vh 0 0.6px #ffffffb3,90.5vw -19.3vh 0 0.6px #ffffffb3,14.6vw 82.7vh 0 0.6px #ffffffb3,14.6vw -17.3vh 0 0.6px #ffffffb3,98.0vw 65.7vh 0 0.6px #ffffffb3,98.0vw -34.3vh 0 0.6px #ffffffb3,35.0vw 54.9vh 0 0.6px #ffffffb3,35.0vw -45.1vh 0 0.6px #ffffffb3,13.1vw 1.4vh 0 0.6px #ffffffb3,13.1vw -98.6vh 0 0.6px #ffffffb3,97.1vw 65.0vh 0 0.6px #ffffffb3,97.1vw -35.0vh 0 0.6px #ffffffb3,52.7vw 93.4vh 0 0.6px #ffffffb3,52.7vw -6.6vh 0 0.6px #ffffffb3,43.4vw 87.2vh 0 0.6px #ffffffb3,43.4vw -12.8vh 0 0.6px #ffffffb3,82.6vw 21.1vh 0 0.6px #ffffffb3,82.6vw -78.9vh 0 0.6px #ffffffb3,25.2vw 29.3vh 0 0.6px #ffffffb3,25.2vw -70.7vh 0 0.6px #ffffffb3,24.1vw 58.6vh 0 0.6px #ffffffb3,24.1vw -41.4vh 0 0.6px #ffffffb3,25.9vw 41.9vh 0 0.6px #ffffffb3,25.9vw -58.1vh 0 0.6px #ffffffb3,13.1vw 91.0vh 0 0.6px #ffffffb3,13.1vw -9.0vh 0 0.6px #ffffffb3,35.4vw 45.8vh 0 0.6px #ffffffb3,35.4vw -54.2vh 0 0.6px #ffffffb3,58.3vw 90.4vh 0 0.6px #ffffffb3,58.3vw -9.6vh 0 0.6px #ffffffb3,42.1vw 91.8vh 0 0.6px #ffffffb3,42.1vw -8.2vh 0 0.6px #ffffffb3;animation:rwSn 13s linear infinite}.rw-sn2{position:absolute;left:0;top:0;width:1px;height:1px;border-radius:50%;box-shadow:50.2vw 53.2vh 0 1.6px #ffffff,50.2vw -46.8vh 0 1.6px #ffffff,52.4vw 1.9vh 0 1.6px #ffffff,52.4vw -98.1vh 0 1.6px #ffffff,44.0vw 18.3vh 0 1.6px #ffffff,44.0vw -81.7vh 0 1.6px #ffffff,0.4vw 79.9vh 0 1.6px #ffffff,0.4vw -20.1vh 0 1.6px #ffffff,17.2vw 47.3vh 0 1.6px #ffffff,17.2vw -52.7vh 0 1.6px #ffffff,72.5vw 55.6vh 0 1.6px #ffffff,72.5vw -44.4vh 0 1.6px #ffffff,32.6vw 51.8vh 0 1.6px #ffffff,32.6vw -48.2vh 0 1.6px #ffffff,55.5vw 78.4vh 0 1.6px #ffffff,55.5vw -21.6vh 0 1.6px #ffffff,10.6vw 56.0vh 0 1.6px #ffffff,10.6vw -44.0vh 0 1.6px #ffffff,24.8vw 27.7vh 0 1.6px #ffffff,24.8vw -72.3vh 0 1.6px #ffffff,77.2vw 50.8vh 0 1.6px #ffffff,77.2vw -49.2vh 0 1.6px #ffffff,56.2vw 76.0vh 0 1.6px #ffffff,56.2vw -24.0vh 0 1.6px #ffffff,91.2vw 44.3vh 0 1.6px #ffffff,91.2vw -55.7vh 0 1.6px #ffffff,61.3vw 50.6vh 0 1.6px #ffffff,61.3vw -49.4vh 0 1.6px #ffffff,51.2vw 69.3vh 0 1.6px #ffffff,51.2vw -30.7vh 0 1.6px #ffffff,45.2vw 53.3vh 0 1.6px #ffffff,45.2vw -46.7vh 0 1.6px #ffffff,47.8vw 94.2vh 0 1.6px #ffffff,47.8vw -5.8vh 0 1.6px #ffffff,69.9vw 87.7vh 0 1.6px #ffffff,69.9vw -12.3vh 0 1.6px #ffffff,94.2vw 26.0vh 0 1.6px #ffffff,94.2vw -74.0vh 0 1.6px #ffffff,56.0vw 94.3vh 0 1.6px #ffffff,56.0vw -5.7vh 0 1.6px #ffffff,84.0vw 13.7vh 0 1.6px #ffffff,84.0vw -86.3vh 0 1.6px #ffffff,12.2vw 44.2vh 0 1.6px #ffffff,12.2vw -55.8vh 0 1.6px #ffffff,7.3vw 24.1vh 0 1.6px #ffffff,7.3vw -75.9vh 0 1.6px #ffffff,7.3vw 66.9vh 0 1.6px #ffffff,7.3vw -33.1vh 0 1.6px #ffffff,78.4vw 89.7vh 0 1.6px #ffffff,78.4vw -10.3vh 0 1.6px #ffffff,15.4vw 71.6vh 0 1.6px #ffffff,15.4vw -28.4vh 0 1.6px #ffffff,66.0vw 14.3vh 0 1.6px #ffffff,66.0vw -85.7vh 0 1.6px #ffffff,88.3vw 96.8vh 0 1.6px #ffffff,88.3vw -3.2vh 0 1.6px #ffffff,22.0vw 95.3vh 0 1.6px #ffffff,22.0vw -4.7vh 0 1.6px #ffffff,39.8vw 48.7vh 0 1.6px #ffffff,39.8vw -51.3vh 0 1.6px #ffffff;animation:rwSn 7s linear infinite}@keyframes rwSn{from{transform:translate(0,0)}to{transform:translate(4vw,100vh)}}@media (prefers-reduced-motion:reduce){.rw-sn0,.rw-sn1,.rw-sn2{animation:none}}@keyframes rwGhost{0%,100%{transform:translate(0,0);opacity:.2}50%{transform:translate(4px,-5px);opacity:1}}@keyframes rwBolt{0%,91%,95%,100%{opacity:0}92%,94%{opacity:1}}@keyframes rwHover{from{transform:translateX(-20px)}to{transform:translateX(190px)}}@keyframes rwCubeX{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}@keyframes rwWind{to{stroke-dashoffset:-24}}@keyframes rwCam{from{transform:rotate(-10deg)}to{transform:rotate(14deg)}}@keyframes rwSmokeUp{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:.6}100%{transform:translate(6px,-34px) scale(2);opacity:0}}@keyframes rwSteam{0%{transform:translate(0,0) scale(.5);opacity:0}20%{opacity:.5}100%{transform:translate(0,-8px) scale(1.6);opacity:0}}@keyframes rwSnowP{0%{transform:translate(0,0);opacity:0}8%{opacity:1}100%{transform:translate(-8px,80px);opacity:.2}}
.rw-sky{--rw-low:21vh}body[data-rwsky^="C2"] .fn-isle .far{fill:#5c9684!important}body[data-rwsky="C2S3"] .fn-sun{transform:scale(1.45);filter:brightness(1.25) saturate(1.2)}body[data-rwsky^="C3"] .fn-isle .far{fill:#5aa874!important}body[data-rwsky^="C4"] .fn-isle .far{fill:#7aa85a!important}body[data-rwsky="C4S2"] .fn-isle .far{fill:#78c48a!important}body[data-rwsky="C2S6"] .fn-isle .far{fill:#c8763c!important}body[data-rwsky="C2S2"] .fn-storm{background:repeating-linear-gradient(168deg,rgba(255,255,255,.2) 0 3px,transparent 3px 24px),linear-gradient(180deg,#e2f6ff 0,#6ab8ee 4%,#2a78bc 32%,#103a74 100%)!important}.rw-sky .rw-thumbonly{display:none}.fn-isle svg{overflow:visible}.rw-card{font-family:inherit}.rw-card b{font-family:var(--cond);text-transform:uppercase;letter-spacing:.3px;font-size:15px}.rw-toast{background:#0d1b3d;color:#ffe14d;box-shadow:0 6px 18px rgba(0,0,0,.3)}.rw-toast span{color:#fff}`},P=C.pfx,K=P+":reward",SEENK=P+":rwseen";
 const J=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
 const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const st=document.createElement("style");st.textContent=C.css+`body.rw-looking .wrap,body.rw-looking .snd,body.rw-looking .fn-feed,body.rw-looking #xpp,body.rw-looking #tod,body.rw-looking .xp-pill,body.rw-looking .rw-toast{opacity:0!important;pointer-events:none!important;transition:opacity .4s}.rw-back{position:fixed;inset:0;z-index:9999;border:0;background:transparent;cursor:pointer;color:#fff;font:600 14px system-ui,sans-serif;display:flex;align-items:flex-end;justify-content:center;padding-bottom:28px;text-shadow:0 1px 4px #000}`;document.head.appendChild(st);
 const level=()=>{const t=__xp.tally().total;return __xp.info(t).l};
 const cs=()=>J(P+":collsum")||{};
 const open=it=>window.__rwAll||level()>=it.level||(it.coll&&it.coll(cs()));
 const why=it=>it.level?`Level ${it.level}${it.collText?` or ${it.collText}`:""}`:it.collText;
 const sel=()=>Object.assign({sky:null,song:null},J(K)||{});
 /* the background layer */
 const layer=document.createElement("div");layer.className="rw-sky";layer.setAttribute("aria-hidden","true");
 function mount(){const host=document.querySelector(C.skyHost);if(!host)return false;if(layer.parentNode!==host)C.skyBefore&&host.querySelector(C.skyBefore)?host.insertBefore(layer,host.querySelector(C.skyBefore)):host.prepend(layer);return true}
 function applySky(){const s=sel(),it=C.items.find(x=>x.id===s.sky&&x.kind==="sky");if(it&&!open(it)){paintSky(null);return}paintSky(it)}
 /* features that stand on the island are drawn inside the island itself, on its real ground line */
 let groundY=null;
 function ground(){if(groundY)return groundY;const far=C.isleSel&&document.querySelector(C.isleSel);if(!far||!far.getTotalLength)return null;
  const L=far.getTotalLength(),m={};for(let d=0;d<=L;d+=2){const pt=far.getPointAtLength(d),x=Math.round(pt.x/10);if(m[x]==null||pt.y<m[x])m[x]=pt.y}
  groundY=x=>{const k=x/10,a=Math.floor(k),b=a+1,ya=m[a]??122,yb=m[b]??ya;return ya+(yb-ya)*(k-a)};
  /* the lowest ground under a footprint, so a building stands on its whole base instead of its middle */
  groundY.lo=(a,b)=>{let y=-1e9;for(let i=0;i<=10;i++)y=Math.max(y,groundY(a+(b-a)*i/10));return y};return groundY}
 function paintIsle(it){document.querySelectorAll(".rw-islefx").forEach(e=>e.remove());if(!it||!(it.isle||it.isleB))return;const far=document.querySelector(C.isleSel),top=ground();if(!far||!top)return;
  const mk=(fn,k)=>{const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.setAttribute("class","rw-islefx");g.innerHTML=`<clipPath id="rwIsleClip${k}"><rect x="-500" y="-800" width="3000" height="918"/></clipPath><g clip-path="url(#rwIsleClip${k})">${fn(top)}</g>`;return g};
  if(it.isle){const g=mk(it.isle,"f");it.isleBack?far.before(g):far.after(g)}
  if(it.isleB)far.before(mk(it.isleB,"b"))}
 function paintSky(it){mount();paintIsle(it);layer.innerHTML=it?`<div class="rw-tint" style="background:${it.tint||"none"}"></div>${it.art}`:"";document.body.dataset.rwsky=it?it.id:""}
 function applySong(){const s=sel(),it=C.items.find(x=>x.id===s.song&&x.kind==="song");window.__lobbySong=it&&open(it)?it.song:null;
  try{if(window.SND&&SND.state){const w=SND.state().want;if(w)SND.music(w)}}catch(e){}}
 /* rewards section on the Levels page */
 function cardHTML(it,s){const o=open(it),on=s[it.kind]===it.id;
  return `<div class="rw-card${o?"":" locked"}${on?" on":""}"><div class="rw-thumb">${it.kind==="sky"?`<div class="rw-mini" style="background:${C.thumbBg}"><div class="rw-tint" style="background:${it.tint||"none"}"></div>${it.art}</div>`:`<div class="rw-note">${C.noteIcon}</div>`}${o?"":`<span class="rw-lock">${C.lockIcon}${it.level?`<em style="font-style:normal">Level ${it.level}</em>`:""}</span>`}</div>
   <b>${esc(it.name)}</b><span>${esc(it.sub)}</span>
   ${o?`<button class="btn${on?"":" ghost"} rw-use" type="button" data-id="${it.id}" data-k="${it.kind}"${on?' aria-pressed="true"':""}>${on?"Using":it.kind==="song"?"Use song":"Use sky"}</button>`:(it.level&&it.collText?`<small>or ${esc(it.collText)}</small>`:`<small>${esc(why(it))}</small>`)}</div>`}
 function curGroup(s){const ids=C.groups.map(g=>g.id);let g=J(P+":rwgrp");if(ids.includes(g))return g;
  const on=C.items.find(it=>it.id===s.sky)||C.items.find(it=>it.id===s.song);if(on)return on.group;
  const opened=C.items.filter(open);return opened.length?opened[opened.length-1].group:ids[0]}
 function section(){const s=sel(),n=C.items.filter(open).length,g=curGroup(s);
  return `<section class="rw-sec"><h3 class="ach-h">Rewards <small>${n}/${C.items.length} unlocked</small></h3><p class="muted" style="font-size:14px">${C.blurb}</p>
   <div class="row" style="margin:8px 0 10px"><button class="btn rw-look" type="button">Look at the sky</button><button class="btn ghost rw-def" type="button" data-k="sky"${s.sky?"":" disabled"}>Default sky</button><button class="btn ghost rw-def" type="button" data-k="song"${s.song?"":" disabled"}>Default song</button></div>
   <div class="rw-tabs" role="tablist">${C.groups.map(x=>{const its=C.items.filter(it=>it.group===x.id),o=its.filter(open).length;return `<button type="button" class="rw-tab${x.id===g?" on":""}" role="tab" aria-selected="${x.id===g}" data-g="${x.id}">${esc(x.name)} <small>${o}/${its.length}</small></button>`}).join("")}</div>
   <div class="rw-grid">${C.items.filter(it=>it.group===g).map(it=>cardHTML(it,s)).join("")}</div></section>`}
 function addSection(){const r=document.getElementById("xp-root");if(!r||r.querySelector(".rw-sec"))return;
  const note=[...r.querySelectorAll("p.muted")].pop();const wrap=document.createElement("div");wrap.innerHTML=section();
  (note&&note.parentNode===r?note:r.lastChild).before(wrap.firstChild);
  r.querySelectorAll(".rw-use").forEach(b=>b.onclick=()=>{const s=sel();s[b.dataset.k]=b.dataset.id;put(K,s);b.dataset.k==="sky"?applySky():applySong();try{window.SND&&SND.play("tab")}catch(e){}refresh()});
  r.querySelectorAll(".rw-look").forEach(b=>b.onclick=look);
  {const on=r.querySelector(".rw-tab.on");if(on&&on.parentNode)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-12}
  r.querySelectorAll(".rw-tab").forEach(b=>b.onclick=()=>{put(P+":rwgrp",b.dataset.g);try{window.SND&&SND.play("tab")}catch(e){}refresh()});
  r.querySelectorAll(".rw-def").forEach(b=>b.onclick=()=>{const s=sel();s[b.dataset.k]=null;put(K,s);b.dataset.k==="sky"?applySky():applySong();refresh()})}
 function look(){document.body.classList.add("rw-looking");const t=document.createElement("button");t.type="button";t.className="rw-back";t.textContent="Tap anywhere to go back";
  const done=()=>{document.body.classList.remove("rw-looking");t.remove();removeEventListener("keydown",k)},k=e=>{if(e.key==="Escape")done()};
  setTimeout(()=>{t.onclick=done;document.body.appendChild(t);addEventListener("keydown",k)},50)}
 function refresh(){const r=document.getElementById("xp-root");if(!r)return;const old=r.querySelector(".rw-sec");if(old)old.remove();addSection()}
 new MutationObserver(()=>addSection()).observe(document.getElementById("app")||document.body,{childList:true,subtree:false});
 /* tell the player when something new unlocks */
 function checkNew(quiet){const seen=new Set(J(SEENK)||[]),now=C.items.filter(open).map(x=>x.id),fresh=now.filter(id=>!seen.has(id));
  if(fresh.length){put(SEENK,now);if(!quiet){const it=C.items.find(x=>x.id===fresh[0]);
   const t=document.createElement("button");t.type="button";t.className="rw-toast";t.innerHTML=`<b>${C.newTitle}</b><span>${esc(it.name)}${fresh.length>1?` and ${fresh.length-1} more`:""}</span>`;
   t.onclick=()=>{t.remove();document.querySelector(".xp-strip")?.click()};document.body.appendChild(t);setTimeout(()=>t.classList.add("in"),30);setTimeout(()=>{t.classList.remove("in");setTimeout(()=>t.remove(),400)},6000)}}}
 const si=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){si.call(this,k,v);if(this===localStorage&&(k===P+":xpseen"||k===P+":collsum"))setTimeout(()=>{checkNew(false);applySky();if(document.getElementById("xp-root"))refresh()},50)};
 window.__rewards={applySky,applySong,refresh,items:C.items};
 checkNew(J(SEENK)==null);
 if(!mount())setTimeout(()=>{applySky()},500);applySky();applySong();
})();

/* report a problem: flag a question from its answer, or report a bug from the footer */
(()=>{if(typeof QBYID==="undefined"||!document.getElementById("syncBtn"))return;
 const API=location.hostname.endsWith("discordsays.com")?"":"https://drop-in-daily-bot.towfiq-aziz11.workers.dev",P="dropin";
 const REASONS={question:[["wrong","The answer is wrong"],["two","More than one answer is right"],["outdated","It's out of date"],["typo","Typo or unclear wording"],["link","The source link is broken"],["other","Something else"]],bug:[["bug","Something's broken"],["other","Something else"]]};
 const dev=()=>{let d=localStorage.getItem(P+":dev");if(!d){d=Math.random().toString(36).slice(2,12)+Date.now().toString(36);try{localStorage.setItem(P+":dev",d)}catch(e){}}return d};
 const esc2=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 function open(kind,q){
  const o=document.createElement("div");o.className="rep-pop";
  o.innerHTML=`<form class="rep-card" role="dialog" aria-label="Report a problem"><h3>${kind==="bug"?"Report a problem":"Report this question"}</h3>
   ${q?`<p class="rep-q">${esc2(q.q)}</p>`:`<p class="rep-q">Spotted a bug or something that looks off? Tell us what happened.</p>`}
   <div class="rep-rs">${REASONS[kind].map(([k,t],i)=>`<label><input type="radio" name="r" value="${k}"${i?"":" checked"}> ${t}</label>`).join("")}</div>
   <textarea maxlength="500" placeholder="${kind==="bug"?"What happened? What were you doing?":"Optional: what should it say instead? A link helps."}"></textarea>
   <p class="rep-fine">Sends the question, your note and basic device info (no name). See the privacy page.</p>
   <div class="rep-row"><button class="btn" type="submit">Send</button><button class="btn ghost" type="button" data-x>Cancel</button></div><p class="rep-msg" role="status"></p></form>`;
  document.body.appendChild(o);const close=()=>o.remove();o.onclick=e=>{if(e.target===o)close()};o.querySelector("[data-x]").onclick=close;
  o.querySelector("form").onsubmit=async e=>{e.preventDefault();const b=o.querySelector("[type=submit]"),msg=o.querySelector(".rep-msg");b.disabled=true;msg.textContent="Sending…";
   const ver=(document.querySelector(".ver summary span")||{}).textContent||"",tab=document.querySelector('.tab[aria-selected="true"]');
   const body={kind,dev:dev(),reason:o.querySelector("input[name=r]:checked").value,note:o.querySelector("textarea").value,version:ver.split(" ")[0],
    mode:typeof S!=="undefined"&&S?S.mode+(S.t?"-"+S.t:""):"",page:tab?tab.textContent:"",device:navigator.userAgent.slice(0,120),screen:innerWidth+"×"+innerHeight};
   if(q)Object.assign(body,{qid:q.id,q:q.q,a:q.a,src:typeof q.s==="string"?q.s:""});
   try{const r=await fetch(API+"/report/send",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));
    if(r.ok){msg.textContent="Thanks! We'll double-check it.";setTimeout(close,1400)}else{msg.textContent=j.error||"Couldn't send that. Try again in a bit.";b.disabled=false}}
   catch(err){msg.textContent="Couldn't send that. Check your connection and try again.";b.disabled=false}};
 }
 document.addEventListener("click",e=>{const t=e.target.closest(".rep-btn");if(t){const q=QBYID[t.dataset.q];if(q)open("question",q)}});
 const sb=document.getElementById("syncBtn"),rb=document.createElement("button");rb.className="syncbtn";rb.type="button";rb.id="repBtn";rb.textContent="Report a problem";rb.style.marginLeft="8px";rb.onclick=()=>open("bug",null);sb.after(rb);
})();
