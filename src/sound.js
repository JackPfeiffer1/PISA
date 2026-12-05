// A small, local Foley score. All sources share one room and a master limiter.
let room;
let previousGesture;

function makeRoom() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  const ctx = new Context();
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -16;
  master.ratio.value = 4;
  master.knee.value = 9;
  master.connect(ctx.destination);
  const air = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 1.4), ctx.sampleRate);
  const samples = air.getChannelData(0);
  let last = 0;
  for (let i=0; i<samples.length; i++) {
    last = .45 * last + .55 * (2*Math.random()-1);
    samples[i] = last;
  }
  return {ctx, master, air};
}

function gesture({ctx, master, air}) {
  const now = ctx.currentTime + .008;
  const bus = ctx.createGain();
  bus.connect(master);
  const nodes = [bus];
  const voices = [];
  // Two quiet early reflections give strikes depth on stereo and mono speakers.
  for (const [delay, volume] of [[.033,.11],[.067,.055]]) {
    const tap = ctx.createDelay(.1), level = ctx.createGain();
    tap.delayTime.value=delay; level.gain.value=volume;
    bus.connect(tap).connect(level).connect(master);
    nodes.push(tap,level);
  }
  const finish = () => nodes.forEach(n=>n.disconnect());
  const cleanup = setTimeout(finish, 2300);
  function stop() {
    clearTimeout(cleanup);
    const at=ctx.currentTime;
    bus.gain.cancelScheduledValues(at);
    bus.gain.setTargetAtTime(0,at,.009);
    for(const voice of voices) {
      try {voice.stop(at+.05)} catch { /* Already released. */ }
    }
    setTimeout(finish,150);
  }
  function route(source, offset, length, amplitude, attack, pan) {
    const start=now+offset, envelope=ctx.createGain(), stereo=ctx.createStereoPanner();
    stereo.pan.value=pan;
    envelope.gain.setValueAtTime(.00001,start);
    envelope.gain.exponentialRampToValueAtTime(amplitude,start+attack);
    envelope.gain.exponentialRampToValueAtTime(.00001,start+length);
    source.connect(envelope).connect(stereo).connect(bus);
    nodes.push(source,envelope,stereo);
  }
  function tone(hz,offset,length,amplitude,{to=hz,attack=.004,pan=0}={}) {
    const source=ctx.createOscillator(), at=now+offset;
    source.frequency.setValueAtTime(hz,at);
    if(hz!==to)source.frequency.exponentialRampToValueAtTime(to,at+length*.86);
    route(source,offset,length,amplitude,attack,pan);
    source.start(at);source.stop(at+length+.01);voices.push(source);
  }
  function brush(offset,length,amplitude,from,to,pan=0) {
    const at=now+offset, source=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    source.buffer=air;filter.type='bandpass';filter.Q.value=.8;
    filter.frequency.setValueAtTime(from,at);
    filter.frequency.exponentialRampToValueAtTime(to,at+length);
    source.connect(filter);
    route(filter,offset,length,amplitude,Math.min(.025,length/4),pan);
    source.start(at,Math.random()*.18);source.stop(at+length+.01);
    nodes.push(source);voices.push(source);
  }
  function wood(hz,at=0,volume=.09,length=.18,pan=0) {
    tone(hz,at,length,volume,{pan});
    tone(hz*2.73,at,length*.42,volume*.34,{pan});
    tone(hz*4.16,at,length*.22,volume*.15,{pan});
    brush(at,.03,volume*.7,2400,760,pan);
  }
  function bell(hz,at=0,volume=.08,length=.5,pan=0) {
    tone(hz,at,length,volume,{attack:.008,pan});
    tone(hz*2,at,length*.73,volume*.23,{pan});
    tone(hz*3.92,at,length*.34,volume*.13,{pan});
  }
  return {tone,brush,wood,bell,stop};
}

const score = {
  step(g, pitch){g.wood(pitch,0,.075,.145);g.brush(.01,.065,.05,1700,800,.1)},
  trace(g, pitch){g.brush(0,.19,.13,950,2600,-.15);g.wood(pitch,.075,.065,.16,.16)},
  group(g, pitch){g.wood(pitch,0,.066,.14,-.12);g.wood(pitch*1.5,.067,.055,.17,.14)},
  page(g, pitch){g.brush(0,.27,.21,800,2900,-.22);g.brush(.085,.18,.13,2300,620,.2);g.bell(pitch,.09,.075,.36)},
  back(g){g.brush(0,.14,.13,2200,620,.13);g.wood(294,.045,.065,.15)},
  restart(g){g.wood(440,0,.065,.12);g.wood(294,.09,.08,.2)},
  open(g){g.wood(349,0,.075,.17,-.12);g.bell(523,.065,.063,.26,.12)},
  dismiss(g){g.wood(523,0,.055,.13,.1);g.wood(349,.055,.055,.12,-.1)},
  select(g){g.wood(440,0,.045,.085)},
  jump(g){g.brush(0,.17,.17,600,2400);g.bell(440,.065,.08,.35)},
  fullscreen(g){g.bell(294,0,.07,.26,-.13);g.bell(587,.05,.05,.33,.13)},
  unmute(g){g.wood(440,0,.075,.13);g.bell(659,.08,.065,.28)},
  joke(g){g.wood(392,0,.082,.14,-.12);g.wood(247,.145,.098,.18,.12)},
  whisker(g){
    g.brush(0,.48,.19,1900,650,-.12);
    [523,466,392,330].forEach((hz,i)=>g.wood(hz,[.07,.23,.34,.43][i],.072,.15,.22-i*.12));
  },
  suspense(g){g.brush(0,.43,.13,1150,400);g.tone(196,.04,.62,.10,{to:147,attack:.07})},
  billion(g){
    g.wood(196,0,.17,.32);
    g.tone(146.83,.004,.78,.115,{attack:.015});
    g.bell(293.66,.014,.10,.92,-.24);
    g.bell(440,.075,.074,1.0,.22);
    g.bell(587.33,.17,.06,1.08,.08);
  },
  flatten(g){
    g.wood(523,0,.076,.2);
    g.brush(.16,.7,.145,2400,520,.1);
    g.tone(440,.19,1.09,.09,{to:174.61,attack:.075,pan:-.13});
    g.bell(293.66,1.12,.063,.48,.13);
  }
};
export function silence() {
  previousGesture?.stop();
  previousGesture=undefined;
}
export function navigationCue(slide, beat, sectionChange) {
  if(slide===10 && beat===4)return 'suspense';
  if(slide===10 && beat===5)return 'billion';
  if(slide===11 && beat===3)return 'flatten';
  if(slide===8 && beat===1)return 'whisker';
  if((slide===0&&beat===2)||(slide===14&&beat===4))return 'joke';
  if(sectionChange)return 'page';
  if([4,5,7,9,11].includes(slide))return 'trace';
  if([2,6,10,13].includes(slide))return 'group';
  return 'step';
}
export function playCue(kind, variation=0) {
  try {
    room ||= makeRoom();
    if(!room)return;
    if(room.ctx.state==='suspended')void room.ctx.resume().catch(()=>{});
    silence();
    previousGesture=gesture(room);
    const pitches=[293.66,349.23,392,440];
    score[kind](previousGesture,pitches[variation%pitches.length]);
  } catch { /* Visual cues also work when the device has no audio output. */ }
}
