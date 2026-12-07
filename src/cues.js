import hardback from './audio/hardback.wav';
import pencil from './audio/pencil-check.wav';
import marimba from './audio/marimba-tail.wav';
import feltPen from './audio/felt-line.wav';
import harp from './audio/harp-rise.wav';
import viola from './audio/bowed-curve.wav';
import pluck from './audio/string-release.wav';
import fifth from './audio/open-fifth.wav';
import settling from './audio/settling-harp.wav';
import newspaper from './page-turn.wav';
import piano from './audio/closing-piano.wav';

// Slide and beat numbers follow the public rehearsal URLs.
export const cues = new Map([
  ['2/1', hardback],       // Enter the classroom.
  ['3/3', pencil],         // The complete dataset comes into focus.
  ['5/1', marimba],        // Scores collect into the distribution.
  ['6/1', feltPen],        // Trace the normal reference curve.
  ['7/3', harp],           // GDP takes the lead.
  ['8/5', viola],          // The straight fit bends.
  ['9/2', pluck],          // Release the whisker.
  ['11/6', fifth],         // The speaker reveals the denominator.
  ['12/4', settling],      // The correlation settles at its adjusted value.
  ['14/1', newspaper],     // Bring in the photographed newspaper.
  ['15/1', piano]          // Close on the sources.
]);

// Only recorded WAV files are played. A short release prevents abrupt cuts
// when the presenter interrupts a cue or mutes in the middle of a note.
export function createCuePlayer() {
  const buffers = new Map();
  let context, playing, request = 0;
  function stop() {
    request++;
    if (!playing) return;
    const {source, gain} = playing;
    const now = context.currentTime;
    gain.gain.setValueAtTime(1, now);
    gain.gain.linearRampToValueAtTime(0, now + .045);
    source.stop(now + .05);
    playing = null;
  }
  async function play(url) {
    stop();
    const ticket = request;
    try {
      context ||= new AudioContext();
      // Resume inside the initiating key or click event.
      const ready = context.resume();
      if (!buffers.has(url)) {
        buffers.set(url, fetch(url).then(response => {
          if (!response.ok) throw new Error('Recording unavailable');
          return response.arrayBuffer();
        }).then(bytes => context.decodeAudioData(bytes)).catch(error => {
          buffers.delete(url);
          throw error;
        }));
      }
      const [buffer] = await Promise.all([buffers.get(url), ready]);
      if (ticket !== request) return;
      const source = context.createBufferSource(), gain = context.createGain();
      source.buffer = buffer;
      source.connect(gain).connect(context.destination);
      playing = {source, gain};
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (playing?.source === source) playing = null;
      };
      source.start();
    } catch { /* Classroom browsers can continue the presentation silently. */ }
  }
  function dispose() {
    stop();
    if (context) void context.close().catch(()=>{});
  }
  return {play, stop, dispose};
}
