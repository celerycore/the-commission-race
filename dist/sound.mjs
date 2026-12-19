const preferenceKey = "metarikor-sound";
let volume = 0.32;
export function setEffectsLevel(level) {
  volume = .32 * level;
  if (output) output.gain.value = enabled ? volume : 0;
}
export function mixerContext() {
  unlockSound();
  return context;
}
const cues = {
  timeHaste: [
    {shape:"noise",from:850,to:5400,duration:.22,level:.13},
    {shape:"triangle",from:440,to:660,duration:.16,level:.32},
    {shape:"triangle",from:660,to:880,delay:.065,duration:.2,level:.3},
    {shape:"sine",from:1320,delay:.125,duration:.36,level:.21}
  ],
  timeSlow: [
    {shape:"sine",from:590,to:220,duration:.62,level:.38},
    {shape:"triangle",from:392,to:294,delay:.16,duration:.34,level:.24},
    {shape:"triangle",from:196,to:147,delay:.42,duration:.42,level:.31}
  ],
  timeStasis: [
    {shape:"noise",from:4500,to:900,duration:.07,level:.28},
    {shape:"sine",from:1175,duration:.16,level:.25},
    {shape:"noise",from:3000,to:650,delay:.17,duration:.09,level:.31},
    {shape:"sine",from:784,delay:.17,duration:.65,level:.28},
    {shape:"sine",from:1571,delay:.17,duration:.48,level:.14}
  ],
  fragile: [
    { shape: "noise", from: 6800, to: 420, duration: .22, level: .42 },
    { shape: "triangle", from: 2970, to: 1820, duration: .15, level: .18 },
    { shape: "sine", from: 3690, duration: .28, level: .12, delay: .09 },
    { shape: "sine", from: 2440, duration: .36, level: .14, delay: .21 },
    { shape: "sine", from: 1930, duration: .42, level: .11, delay: .32 },
  ],
  rally: [
    { shape: "triangle", from: 292, to: 294, duration: .22, level: .38 },
    { shape: "triangle", from: 438, to: 440, duration: .21, level: .36, delay: .19 },
    { shape: "triangle", from: 580, to: 587, duration: .76, level: .36, delay: .38 },
    { shape: "sine", from: 294, duration: .74, level: .25, delay: .39 },
  ],
  thaw: [
    { shape: "noise", from: 5600, to: 850, duration: .19, level: .34 },
    { shape: "triangle", from: 2240, to: 1170, duration: .14, level: .18, delay: .06 },
    { shape: "noise", from: 3100, to: 260, duration: .48, level: .18, delay: .11 },
    { shape: "sine", from: 1680, to: 620, duration: .38, level: .18, delay: .21 },
  ],
  "on-thaw": [
    { shape: "triangle", from: 659, duration: .32, level: .21 },
    { shape: "sine", from: 988, duration: .46, level: .26, delay: .11 },
    { shape: "sine", from: 1318, duration: .66, level: .22, delay: .22 },
    { shape: "sine", from: 1976, duration: .82, level: .13, delay: .3 },
  ],
  cleanse: [
    { shape: "sine", from: 587, to: 740, duration: .28, level: .24 },
    { shape: "sine", from: 880, duration: .42, level: .21, delay: .12 },
    { shape: "sine", from: 1175, duration: .5, level: .18, delay: .24 },
    { shape: "sine", from: 1760, duration: .55, level: .1, delay: .36 },
  ],
  ribbon: [
    { shape: "noise", from: 2900, to: 550, duration: .13, level: .18 },
    { shape: "triangle", from: 330, to: 165, duration: .22, level: .3 },
    { shape: "sine", from: 1320, duration: .52, level: .17, delay: .07 },
    { shape: "sine", from: 990, duration: .48, level: .15, delay: .16 },
  ],
  attune: [
    { shape: "sine", from: 392, to: 523, duration: .26, level: .28 },
    { shape: "triangle", from: 784, duration: .38, level: .18, delay: .11 },
    { shape: "sine", from: 1046, duration: .55, level: .19, delay: .22 },
  ],
  manaRise: [
    { shape: "triangle", from: 196, to: 587, duration: .29, level: .26 },
    { shape: "sine", from: 880, duration: .28, level: .24, delay: .18 },
    { shape: "sine", from: 1175, duration: .42, level: .19, delay: .31 },
  ],
  rivalChime: [{ shape: "triangle", from: 294, to: 147, duration: .38, level: .32 }],
  dice: [
    { shape: "noise", from: 3200, to: 900, duration: .055, level: .20 },
    { shape: "noise", from: 2500, to: 720, duration: .055, level: .26, delay: .13 },
    { shape: "noise", from: 2300, to: 800, duration: .052, level: .19, delay: .23 },
    { shape: "triangle", from: 530, to: 170, duration: .085, level: .20, delay: .41 },
    { shape: "noise", from: 1700, to: 630, duration: .065, level: .28, delay: .41 },
    { shape: "triangle", from: 660, to: 320, duration: .064, level: .12, delay: .52 },
  ],
  danger: [
    { shape: "triangle", from: 740, to: 510, duration: .21, level: .26 },
    { shape: "triangle", from: 988, to: 730, duration: .29, level: .24, delay: .15 },
  ],
  queue: [
    { shape: "sine", from: 622, to: 932, duration: .19, level: .24 },
    { shape: "sine", from: 1244, duration: .21, level: .14, delay: .1 },
  ],
  dispel: [
    { shape: "noise", from: 2500, to: 280, duration: .18, level: .2 },
    { shape: "triangle", from: 920, to: 110, duration: .36, level: .22 },
  ],
  lightning: [
    { shape: "noise", from: 5300, to: 640, duration: .16, level: .35 },
    { shape: "noise", from: 3800, to: 220, duration: .14, level: .24, delay: .11 },
    { shape: "triangle", from: 152, to: 42, duration: .36, level: .28, delay: .12 },
  ],
  fireball: [
    { shape: "noise", from: 420, to: 2450, duration: .19, level: .29 },
    { shape: "noise", from: 1900, to: 245, duration: .19, level: .36, delay: .18 },
    { shape: "sine", from: 195, to: 48, duration: .39, level: .32, delay: .18 },
  ],
  ward: [
    { shape: "sine", from: 659, duration: .37, level: .16 },
    { shape: "sine", from: 988, duration: .42, level: .14, delay: .08 },
    { shape: "sine", from: 1318, duration: .32, level: .1, delay: .14 },
  ],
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
      prepareSample("glass");
      prepareSample("Heal");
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

// Use the duel's gesture-unlocked mixer even when the rival resolves a spell.
let voice;
export function prepareFireballVoice() {
  if (!enabled || !context) return;
  voice ??= fetch(new URL("./aelune-v4.wav?v=2", import.meta.url))
    .then(response => response.arrayBuffer())
    .then(bytes => context.decodeAudioData(bytes))
    .catch(() => { voice = undefined; });
  return voice;
}

export function startFireballVoice(buffer) {
  if (!buffer || !enabled || context?.state !== "running") return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(output);
  const start = context.currentTime;
  source.start(start);
  return () => context.currentTime - start;
}

const samples = {};
function prepareSample(name) {
  return samples[name] ??= fetch(new URL(`./${name}.wav`, import.meta.url))
    .then(response => response.arrayBuffer())
    .then(bytes => context.decodeAudioData(bytes))
    .catch(() => { delete samples[name]; });
}

// A repeated room snapshot has the same count, so it cannot replay a cue.
export async function playSampleEvents(name, before = 0, after = 0) {
  if (after <= before || !enabled || !context || globalThis.document?.hidden) return;
  const buffer = await prepareSample(name);
  if (!buffer || !enabled || context.state !== "running" || globalThis.document?.hidden) return;
  for (let i = 0; i < after - before; i++) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(output);
    source.start(context.currentTime + i * 0.12);
  }
}
