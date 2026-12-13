// Synthesized sound, no audio files: cast whoosh, splash, bite plip,
// reel clicks under tension, and a little coin arpeggio when a catch lands.

let audioContext = null;

export function unlockFishingSound() {
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (Factory) audioContext = new Factory();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!audioContext) return;
  const start = audioContext.currentTime + delay;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(audioContext.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, volume) {
  if (!audioContext) return;
  const frames = Math.floor(audioContext.sampleRate * seconds);
  const buffer = audioContext.createBuffer(1, frames, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = audioContext.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(audioContext.destination);
  source.start();
}

export const fishingSound = {
  cast() { noiseBurst(0.35, 1800, 0.12); tone(700, 1500, 0.3, 'sine', 0.04); },
  splash(big = false) { noiseBurst(big ? 0.5 : 0.28, big ? 900 : 1400, big ? 0.3 : 0.16); },
  nibble() { tone(900, 620, 0.09, 'sine', 0.07); },
  bite() { tone(1250, 1250, 0.12, 'square', 0.06); tone(1650, 1650, 0.16, 'square', 0.06, 0.1); },
  hook() { tone(420, 880, 0.18, 'triangle', 0.14); this.splash(true); },
  reelClick(tension) { tone(1500 + tension * 900, 1200, 0.03, 'square', 0.025); },
  lineSnap() { tone(1800, 240, 0.25, 'sawtooth', 0.1); },
  escape() { tone(520, 210, 0.4, 'sine', 0.1); },
  catchCoins(value) {
    const notes = [660, 880, 1100, 1320];
    notes.forEach((freq, i) => tone(freq, freq, 0.22, 'triangle', 0.12, i * 0.09));
    if (value >= 60) tone(1760, 1760, 0.4, 'triangle', 0.12, 0.38);
  },
  buy() { tone(880, 880, 0.1, 'triangle', 0.1); tone(1174, 1174, 0.18, 'triangle', 0.1, 0.08); },
  denied() { tone(220, 180, 0.2, 'square', 0.06); },
  dayEnd() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.5, 'sine', 0.1, i * 0.16)); },
};
