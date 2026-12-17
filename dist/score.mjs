// Four 8-bar phrases. Render one mono PCM track at a time so seeking and
// playback use the same native media controls as user-selected recordings.
export const songs = [
  ["Lanterns at the Guild", 92, [48,43,45,41,48,40,41,43], [0,4,7,11,7,4,2,4]],
  ["Verdant Workshop", 76, [45,41,48,43,45,40,41,43], [7,3,0,7,10,7,3,2]],
  ["Race for the Crown", 124, [50,45,46,48,50,53,46,48], [0,7,12,10,7,5,3,7]]
];

export function recording([, bpm, roots, motif]) {
  const rate = 22050, beat = 60 / bpm;
  const mix = new Float32Array(Math.ceil(128 * beat * rate));
  function pluck(time, midi, length, level) {
    const step = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / rate;
    const start = Math.round(time * rate);
    const size = Math.min(Math.floor(length * rate), mix.length - start);
    for (let i = 0; i < size; i++) {
      const envelope = Math.min(1, i / 150, (size - i) / 500) * Math.exp(-4 * i / size);
      mix[start+i] += level * envelope * (Math.sin(step*i) + .22*Math.sin(2*step*i));
    }
  }
  for (let bar = 0; bar < 32; bar++) {
    const root = roots[bar % 8], phrase = bar >> 3;
    for (let j = 0; j < 8; j++) {
      const time = (4*bar + j/2)*beat;
      if (j % 4 === 0) pluck(time, root-12, 3*beat, .25);
      if (j % 2 === 0 || phrase === 2) pluck(time, root + [0,7,12,7][j%4], beat, .12);
      if (phrase === 0 && bar < 4 || j === 7 && bar % 2) continue;
      const tone = motif[(j + 2*(bar%3)) % 8];
      pluck(time, root+12+tone, 1.55*beat, .16);
      if (phrase === 2 && j%2 === 0) pluck(time+.25*beat, root+24+tone, beat, .05);
    }
  }
  const bytes = new ArrayBuffer(44 + mix.length*2), view = new DataView(bytes);
  const tag = (offset, value) => [...value].forEach((c,i) => view.setUint8(offset+i,c.charCodeAt(0)));
  tag(0,"RIFF"); tag(8,"WAVEfmt "); tag(36,"data");
  for (const [offset,value] of [[4,bytes.byteLength-8],[16,16],[24,rate],[28,rate*2],[40,mix.length*2]])
    view.setUint32(offset,value,true);
  for (const [offset,value] of [[20,1],[22,1],[32,2],[34,16]]) view.setUint16(offset,value,true);
  const pcm = new Int16Array(bytes,44);
  mix.forEach((v,i) => pcm[i] = Math.max(-1,Math.min(1,v))*32767);
  return new Blob([bytes], {type:"audio/wav"});
}
