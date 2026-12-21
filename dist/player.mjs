import { mixerContext, setEffectsLevel, soundEnabled } from "./sound.mjs?v=time1";

const key = "commission-player-v1";
const clock = seconds => [Math.floor(seconds/60), Math.floor(seconds%60)]
  .map(v => String(v).padStart(2,"0")).join(":");

export function createPlayer(toggleAudio) {
  const settings = {master:100, music:50, effects:100, musicMute:false, effectsMute:false,
    duelMusic:true, shuffle:false, repeat:false, track:0};
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const k in settings) {
      if (typeof saved?.[k] === typeof settings[k]) settings[k] = saved[k];
    }
  } catch {}
  const save = () => { try { localStorage.setItem(key,JSON.stringify(settings)); } catch {} };
  const tracks = [
    {
        "name": "TOSEN JORDAN",
        "duration": 247.896,
        "src": "./ost/1.mp3"
    },
    {
        "name": "Don’t Bully, I’ll Come",
        "duration": 252.96,
        "src": "./ost/2.mp3?v=252960"
    },
    {
        "name": "cutely thinking about doing tax evasion",
        "duration": 156.456,
        "src": "./ost/3.mp3"
    },
    {
        "name": "うおおおおおおおお😭😭😭💢💢",
        "duration": 162.84,
        "src": "./ost/4.mp3"
    },
    {
        "name": "WIT GAME",
        "duration": 148.032,
        "src": "./ost/5.mp3"
    },
    {
        "name": "Willy",
        "duration": 219.648,
        "src": "./ost/6.mp3",
        "album": "The Commissioner's Guild Official Soundtrack"
    },
    {
        "name": "Punch you in the dick",
        "duration": 105.048,
        "src": "./ost/7.mp3",
        "album": "The Commissioner's Guild Official Soundtrack"
    },
    {
        "name": "Cold Side of the Door",
        "duration": 258.408,
        "src": "./ost/8.mp3",
        "album": "The Commissioner's Guild Official Soundtrack"
    },
    {
        "name": "No Pickles",
        "duration": 82.152,
        "src": "./ost/9.mp3",
        "album": "The Commissioner's Guild Official Soundtrack"
    }
];
  let index = tracks[settings.track] ? settings.track : 0;
  const audio = new Audio();
  let gain, analyser, bins, frame, url;
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label","Music player");
  dialog.id = "guild-radio";
  dialog.style.cssText = `width:min(430px,94vw);max-width:none;max-height:88dvh;padding:0;
    margin:auto;background:#181522;color:#fff;border:1px solid #ab8655;border-radius:13px;
    overflow:auto;overscroll-behavior:contain;box-shadow:0 14px 70px #000b`;
  const host = document.createElement("div");
  dialog.append(host);
  document.body.append(dialog);
  const root = host.attachShadow({mode:"open"});
  const $ = id => root.getElementById(id);
  root.innerHTML = `<style>
    *,*::before,*::after,::placeholder,::file-selector-button{font-family:"Guild Ledger",system-ui,sans-serif!important;font-synthesis:none!important}
    :host{display:block;font:14px system-ui;text-align:left;color:#fff5da;letter-spacing:normal}
    *{box-sizing:border-box}
    header,section,footer,.row{display:flex;align-items:center;gap:6px}
    header,footer{justify-content:space-between;color:#f4ce8c;text-transform:uppercase;font:bold 12px system-ui;letter-spacing:2px}
    header{position:sticky;top:0;background:#302337;padding:5px 53px 5px 15px;z-index:1}
    main{padding:12px}
    article{background:#100f19;border:1px solid #58455a;padding:12px;border-radius:8px;color:#98edda}
    strong{display:block;overflow:hidden;overflow-wrap:anywhere;font-size:16px}
    canvas{clear:both;display:block;width:100%;height:32px;margin:6px 0}
    small,output{font:12px monospace}
    button{min-height:42px;min-width:42px;padding:4px 9px;color:inherit;background:#30283b;border:1px solid #594658;border-radius:7px;cursor:pointer;font:600 13px system-ui;touch-action:manipulation}
    button[aria-pressed=true],button[aria-current=true],#play{background:#193e3d;color:#9bffdf;border-color:#5ebaa6}
    input{width:100%;min-width:0;height:32px;accent-color:#78dfcf;margin:0}
    section{margin:8px 0;flex-wrap:wrap}section button{flex:1}
    .row{display:grid;grid-template-columns:54px 1fr 36px 60px;font-size:13px;margin:3px 0}
    output{text-align:right}
    footer{border-top:1px solid #564053;margin-top:10px;padding:8px 0}
    #list{max-height:25dvh;overflow:auto}
    #list button{display:flex;width:100%;align-items:center;justify-content:space-between;text-align:left;gap:6px;margin-bottom:3px}
    span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    @media(max-height:500px) and (min-width:600px){main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}#list{max-height:30dvh}footer{margin:0}}
  </style>
  <header>♦ Guild Radio<button id="close" aria-label="Close player">✕</button></header>
  <main><div><article><div id="album"><img id="cover" src="./ost/cover.webp" alt="Soundtrack cover" width="68" style="float:left;margin-right:12px;border-radius:5px">
  <div id="albumName" style="color:#f4ce8c;font:600 13px/1.4 system-ui;margin-bottom:6px">The Commissioner's Race Official Soundtrack</div></div><strong id="title" aria-live="polite"></strong>
  <canvas width="320" height="32"></canvas>
  <div style="display:flex;justify-content:space-between"><small id="status" role="status">Ready</small><small id="time"></small></div>
  <input id="seek" type="range" aria-label="Seek" min="0" step=".1" value="0"></article>
  <section><button id="prev" aria-label="Previous">|◀</button><button id="play">Play</button>
  <button id="next" aria-label="Next">▶|</button><button id="shuffle">Shuffle</button><button id="repeat" title="Repeat track">Repeat</button></section>
  </div><div>${["master","music","effects"].map((k,i)=>`<div class="row"><label for="${k}">${["Master","Music","SFX"][i]}</label>
    <input type="range" id="${k}" value="${settings[k]}"><output id="${k}Value"></output>
    <button id="${k}Mute" aria-label="Mute ${k}">Mute</button></div>`).join("")}
  <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
    <input type="checkbox" id="duelMusic" style="width:20px;flex:none">Auto-shuffle at duel start if music is paused or stopped
  </label>
  <footer><span id="count"></span><button id="add">+ Local files</button></footer>
  <input type="file" hidden multiple accept="audio/*" id="files"><div id="list"></div></div></main>`;
  const wide = matchMedia("(max-height:500px) and (min-width:600px)");
  function resize() { dialog.style.width = wide.matches ? "min(800px,94vw)" : "min(430px,94vw)"; }
  wide.addEventListener("change",resize);
  resize();
  function sync() {
    const master = soundEnabled() ? settings.master/100 : 0;
    setEffectsLevel(master * (settings.effectsMute ? 0 : settings.effects/100));
    if (gain) gain.gain.value = master * (settings.musicMute ? 0 : settings.music/100);
    for (const k of ["master","music","effects"]) {
      $(k+"Value").value = settings[k]+"%";
      const muted = k==="master" ? !soundEnabled() : settings[k+"Mute"];
      $(k+"Mute").setAttribute("aria-pressed",muted);
      $(k+"Mute").textContent = muted ? "Muted" : "Mute";
    }
    for (const k of ["shuffle","repeat"]) $(k).setAttribute("aria-pressed",settings[k]);
    audio.loop = settings.repeat;
    save();
  }
  for (const k of ["master","music","effects"]) {
    $(k).oninput = () => { settings[k] = +$(k).value; sync(); };
  }
  $("duelMusic").checked = settings.duelMusic;
  $("duelMusic").onchange = () => {
    settings.duelMusic = $("duelMusic").checked;
    save();
  };
  $("masterMute").onclick = toggleAudio;
  for (const k of ["musicMute","effectsMute","shuffle","repeat"]) {
    $(k).onclick = () => { settings[k] = !settings[k]; sync(); };
  }
  function progress() {
    const duration = tracks[index].duration || 0;
    $("seek").max = duration;
    $("seek").disabled = !duration;
    $("seek").value = audio.currentTime;
    $("time").textContent = clock(audio.currentTime)+" / "+clock(duration);
  }
  function select(i) {
    audio.pause();
    if (url) URL.revokeObjectURL(url);
    url = null;
    audio.removeAttribute("src");
    audio.load();
    index = i;
    if (tracks[i].src) settings.track = i;
    $("albumName").textContent = tracks[i].album ?? "The Commissioner's Race Official Soundtrack";
    $("album").hidden = !tracks[i].src;
    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: tracks[i].name,
        album: tracks[i].src ? $("albumName").textContent : "",
        artwork: tracks[i].src ? [{src:$("cover").src,type:"image/webp"}] : []
      });
    }
    $("title").textContent = (i+1)+" · "+tracks[i].name;
    $("status").textContent = "Ready";
    Array.from($("list").children).forEach((el,j)=>el.setAttribute("aria-current",i===j));
    progress();
    save();
  }
  function loadTrack() {
    if (audio.hasAttribute("src")) return;
    const track = tracks[index];
    audio.src = track.src ? new URL(track.src, import.meta.url).href : (url = URL.createObjectURL(track.file));
  }
  async function play() {
    try {
      if (!soundEnabled()) toggleAudio();
      const ctx = mixerContext();
      if (!gain) {
        gain = ctx.createGain();
        analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        bins = new Uint8Array(analyser.frequencyBinCount);
        ctx.createMediaElementSource(audio).connect(analyser).connect(gain).connect(ctx.destination);
        sync();
      }
      loadTrack();
      await audio.play();
    } catch (err) {
      if (err.name !== "AbortError") $("status").textContent = "Cannot play · try another track";
    }
  }
  const history = [];
  function jump(i) {
    history.push(index);
    if (history.length > 100) history.shift();
    select(i);
    play();
  }
  function next() {
    const step = settings.shuffle ? 1+Math.floor(Math.random()*(tracks.length-1)) : 1;
    jump((index+step)%tracks.length);
  }
  $("next").onclick = audio.onended = next;
  $("prev").onclick = () => { select(history.pop() ?? (index+tracks.length-1)%tracks.length); play(); };
  $("play").onclick = () => audio.paused ? play() : audio.pause();
  $("seek").oninput = () => { loadTrack(); audio.currentTime = +$("seek").value; };
  audio.ontimeupdate = progress;
  audio.onloadedmetadata = () => {
    if (Number.isFinite(audio.duration)) tracks[index].duration = audio.duration;
    progress();
  };
  const pen = root.querySelector("canvas").getContext("2d");
  function draw() {
    cancelAnimationFrame(frame);
    pen.clearRect(0,0,320,32);
    const active = dialog.open && !audio.paused && analyser;
    if (active) analyser.getByteFrequencyData(bins);
    pen.fillStyle = "#81dec6";
    for (let i=0;i<40;i++) {
      const h = active ? 2+bins[i+1]/9 : 2;
      pen.fillRect(i*8,32-h,6,h);
    }
    if (active && !matchMedia("(prefers-reduced-motion: reduce)").matches) frame=requestAnimationFrame(draw);
  }
  audio.onplaying = audio.onpause = () => {
    $("play").textContent = audio.paused ? "Play" : "Pause";
    $("status").textContent = audio.paused ? "Paused" : "Playing";
    draw();
  };
  function appendRows() {
    while ($("list").childElementCount < tracks.length) {
      const i = $("list").childElementCount;
      const row = document.createElement("button");
      const label = document.createElement("span");
      label.textContent = (i+1)+" · "+tracks[i].name;
      row.append(label, tracks[i].duration ? clock(tracks[i].duration) : "Local");
      row.onclick = () => jump(i);
      $("list").append(row);
    }
    $("count").textContent = "Playlist · "+tracks.length;
  }
  $("add").onclick = () => $("files").click();
  $("files").onchange = e => {
    for (const file of e.target.files) tracks.push({name:file.name,file});
    appendRows();
    e.target.value = "";
  };
  appendRows();
  select(index);
  $("close").onclick = () => dialog.close();
  dialog.onclose = draw;
  function startDuelMusic() {
    if (!settings.duelMusic || (!audio.paused && !audio.ended)) return;
    if (!soundEnabled() || settings.musicMute || !settings.music || !settings.master) return;
    settings.shuffle = true;
    settings.repeat = false;
    sync();
    jump(Math.floor(Math.random() * tracks.length));
  }
  return {sync, startDuelMusic, toggle() {
    if (dialog.open) return dialog.close();
    dialog.showModal();
    draw();
  }};
}
