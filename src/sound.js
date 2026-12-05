let audio;
export function playCue(kind) {
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    audio ||= new Context();
    if (audio.state==='suspended') void audio.resume().catch(()=>{});
    const t = audio.currentTime;
    const tones = kind==='reveal' ? [392, 587.33] : [293.66];
    tones.forEach((pitch,i)=>{
      const osc = audio.createOscillator(), gain = audio.createGain();
      const start = t+i*.07, duration = kind==='reveal'?.22:.12;
      osc.type='sine'; osc.frequency.setValueAtTime(pitch,start);
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(.042,start+.009);
      gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
      osc.connect(gain).connect(audio.destination);
      osc.onended=()=>{osc.disconnect();gain.disconnect()};
      osc.start(start); osc.stop(start+duration+.015);
    });
  } catch { /* Audio is optional on managed classroom browsers. */ }
}
