const preferenceKey = "metarikor-sound";
const volume = 0.32;
const cues = {
  unit: [
    { shape: "triangle", from: 205, to: 105, duration: 0.15, level: 0.24 },
    { shape: "sine", from: 520, to: 390, duration: 0.09, level: 0.1, delay: 0.025 },
  ],
  tactic: [
    { shape: "sine", from: 392, to: 523, duration: 0.15, level: 0.19 },
    { shape: "triangle", from: 660, to: 784, duration: 0.19, level: 0.12, delay: 0.07 },
  ],
  interrupt: [
    { shape: "triangle", from: 520, to: 790, duration: 0.09, level: 0.19 },
    { shape: "sine", from: 1047, to: 680, duration: 0.13, level: 0.14, delay: 0.065 },
  ],
  counter: [
    { shape: "triangle", from: 480, to: 175, duration: 0.15, level: 0.21 },
    { shape: "noise", from: 1550, to: 480, duration: 0.11, level: 0.16 },
  ],
  attack: [
    { shape: "noise", from: 450, to: 1850, duration: 0.19, level: 0.24 },
    { shape: "sine", from: 270, to: 155, duration: 0.14, level: 0.16, delay: 0.055 },
  ],
  block: [
    { shape: "triangle", from: 850, to: 430, duration: 0.08, level: 0.19 },
    { shape: "sine", from: 330, to: 215, duration: 0.14, level: 0.16, delay: 0.02 },
  ],
  impact: [
    { shape: "noise", from: 2100, to: 380, duration: 0.13, level: 0.25 },
    { shape: "triangle", from: 160, to: 65, duration: 0.18, level: 0.23 },
  ],
  victory: [
    { shape: "sine", from: 392, duration: 0.25, level: 0.19 },
    { shape: "sine", from: 494, duration: 0.25, level: 0.19, delay: 0.10 },
    { shape: "triangle", from: 588, duration: 0.32, level: 0.16, delay: 0.20 },
  ],
  defeat: [
    { shape: "sine", from: 329, duration: 0.21, level: 0.18 },
    { shape: "sine", from: 246, duration: 0.22, level: 0.16, delay: 0.10 },
    { shape: "triangle", from: 196, duration: 0.28, level: 0.13, delay: 0.20 },
  ],
  result: [
    { shape: "sine", from: 392, duration: 0.22, level: 0.16 },
    { shape: "sine", from: 523, duration: 0.29, level: 0.15, delay: 0.11 },
  ],
};

let enabled = true;
let context;
let output;
let noise;

try { enabled = localStorage.getItem(preferenceKey) !== "off"; } catch {}

function soundEnabled() {
  return enabled;
}

function setSoundEnabled(value) {
  enabled = value;
  try { localStorage.setItem(preferenceKey, enabled ? "on" : "off"); } catch {}
  if (output) output.gain.value = enabled ? volume : 0;
  if (enabled) unlockSound();
}

function unlockSound() {
  if (!enabled) return;
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!context) {
      context = new Audio();
      output = context.createGain();
      output.gain.value = volume;
      output.connect(context.destination);
    }
    if (context.state !== "running") context.resume().catch(() => {});
  } catch {}
}

function noiseBuffer() {
  if (!noise) {
    noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.2), context.sampleRate);
    const samples = noise.getChannelData(0);
    let seed = 0x2cf57ed3;
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      samples[i] = seed / 0x80000000 - 1;
    }
  }
  return noise;
}

function playVoice(voice, now) {
  const start = now + (voice.delay ?? 0);
  const end = start + voice.duration;
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(voice.level, start + 0.008);
  envelope.gain.exponentialRampToValueAtTime(0.0001, end);
  envelope.connect(output);

  let source;
  if (voice.shape === "noise") {
    source = context.createBufferSource();
    source.buffer = noiseBuffer();
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(voice.from, start);
    filter.frequency.exponentialRampToValueAtTime(voice.to, end);
    source.connect(filter);
    filter.connect(envelope);
  } else {
    source = context.createOscillator();
    source.type = voice.shape;
    source.frequency.setValueAtTime(voice.from, start);
    if (voice.to) source.frequency.exponentialRampToValueAtTime(voice.to, end);
    source.connect(envelope);
  }
  source.start(start);
  source.stop(end + 0.01);
}

function playSound(name) {
  const cue = cues[name];
  if (!enabled || !context || !cue || globalThis.document?.hidden) return;
  const play = () => {
    if (!enabled || context.state !== "running" || globalThis.document?.hidden) return;
    const now = context.currentTime + 0.005;
    for (const voice of cue) playVoice(voice, now);
  };
  if (context.state === "running") play();
  else context.resume().then(play).catch(() => {});
}


export { soundEnabled, setSoundEnabled, unlockSound, playSound };
