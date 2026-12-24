import { prepareFireballVoice, startFireballVoice } from "./sound.mjs?v=time1";

// Measured in Aelune Green Screen v4. Keep the audio tail after the picture fades.
const shoutEnd = 1.795, impact = 1.935;
let clip;
export function muteFireball() { if (clip) clip.muted = true; }
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function prepareFireball() {
  if (reduced()) return;
  prepareFireballVoice();
  if (clip && !clip.error) return;
  clip = document.createElement("video");
  clip.playsInline = true;
  clip.preload = "auto";
  clip.muted = true;
  for (const [path,type] of [["./aelune-v4.mp4?v=2",'video/mp4; codecs="avc1.42E01E"'],["./aelune-v4.webm",'video/webm; codecs="vp9"']]) {
    const source = document.createElement("source");
    source.type = type;
    source.src = new URL(path,import.meta.url);
    clip.append(source);
  }
  clip.load();
}

function overlay(name) {
  const layer = document.createElement("div");
  layer.className = name;
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden";
  document.body.append(layer);
  return layer;
}

function burst(host) {
  const box = (host.querySelector(".workshop-hp") || host).getBoundingClientRect();
  const layer = overlay("fireball-impact");
  const size = Math.min(260, Math.max(144, innerWidth * .4));
  const x = box.left + box.width/2, y = box.top + box.height/2;
  function flare(css, frames, duration) {
    const node = document.createElement("i");
    node.style.cssText = 'position:absolute;left:'+x+'px;top:'+y+'px;border-radius:50%;'+css;
    layer.append(node);
    node.animate(frames, {duration, easing:"cubic-bezier(.12,.64,.22,1)", fill:"both"});
  }
  const disc = 'width:'+size+'px;height:'+size+'px;margin:'+(-size/2)+'px;';
  const expand = (scale,opacity) => ({transform:'scale('+scale+')',opacity});
  flare(disc+'background:radial-gradient(white 6%,#fff7a3 17%,#ffaf18 30%,#ff4c0ccc 44%,transparent 69%)',
    [expand(.25,1),expand(.95,1),expand(1.25,0)],470);
  flare(disc+'box-shadow:inset 0 0 14px 3px #ffbe43,0 0 9px #ff7327;border:3px solid #fffbca',
    [expand(.14,1),expand(1.15,0)],540);
  for (let i=0;i<24;i++) {
    const angle = 'rotate('+(i*137.5)+'deg) ';
    const ray = (offset,scale,opacity) => ({transform:angle+'translateX('+offset+'px) scaleX('+scale+')',opacity});
    flare('width:24px;height:4px;background:#fffaca;box-shadow:0 0 7px 2px #ff6e00;transform-origin:left center',
      [ray(0,.4,1),ray(size*.23,1,1),ray(size*(.33+i%5*.08),.12,0)],390+i%7*54);
  }
  setTimeout(() => layer.remove(), 750);
}

function paint(ctx, video) {
  const {width, height} = ctx.canvas;
  ctx.drawImage(video,0,0,width,height);
  const frame = ctx.getImageData(0,0,width,height);
  const p = frame.data;
  for (let i=0;i<p.length;i+=4) {
    const spill = p[i+1] - Math.max(p[i],p[i+2]);
    if (spill > 55) p[i+3] = 0;
    else if (spill > 0) p[i+1] -= spill;
  }
  ctx.putImageData(frame,0,0);
}

// Resolve on the first visible blast frame so HP and combat markers share its cue.
async function playClip(arena,key) {
  const host = arena.querySelector('[data-battle-target="'+key+'"]');
  if (!host || reduced() || document.hidden || !Element.prototype.animate) return false;
  prepareFireball();
  const video = clip;
  let layer, raf, timer;
  try {
    video.muted = true;
    video.currentTime = 0;
    const ready = await Promise.race([
      Promise.all([video.play(), Promise.race([prepareFireballVoice(), new Promise(resolve => setTimeout(resolve,300))])]),
      new Promise(resolve => { timer = setTimeout(resolve, 3500); })
    ]);
    clearTimeout(timer);
    if (!ready || document.hidden || !host.isConnected) return false;
    if (video.currentTime > .04) video.currentTime = 0;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 960; canvas.height = video.videoHeight || 540;
    const ctx = canvas.getContext("2d", {willReadFrequently:true});
    if (!ctx) return false;
    layer = overlay("aelune-cutin");
    layer.style.background = "linear-gradient(transparent 3%,#230e28bd 40%,#461625ce 60%,transparent 97%)";
    const box = host.getBoundingClientRect();
    const mirror = box.left + box.width/2 > innerWidth/2;
    canvas.style.cssText = 'position:absolute;left:50%;top:50%;width:min(100%,145vh,1200px);mask-image:linear-gradient(black 88%,transparent);transform:translate(-50%,-50%) scaleX('+(mirror?-1:1)+')';
    layer.append(canvas);
    startFireballVoice(ready[1]);
    let last = -1;
    return await new Promise((resolve,reject) => {
      timer = setTimeout(() => resolve(false), 3400);
      function tick() {
        try {
          if (!host.isConnected || document.hidden || video.error) return resolve(false);
          const t = video.currentTime;
          if (t >= impact && last >= 0) {
            burst(host);
            return resolve(true);
          }
          layer.style.opacity = Math.min(1,t/.09,(impact-t)/(impact-shoutEnd));
          if (video.readyState >= 2 && last !== Math.floor(video.currentTime*30)) {
            last = Math.floor(video.currentTime*30);
            paint(ctx,video);
          }
          raf = requestAnimationFrame(tick);
        } catch (error) { reject(error); }
      }
      tick();
    });
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    layer?.remove();
    video.pause();
  }
}

// A slow connection or disabled video decoder must not suppress the cast.
export async function fireballCutIn(arena,key) {
  const host = arena.querySelector('[data-battle-target="'+key+'"]');
  if (!host || reduced() || document.hidden || !Element.prototype.animate) return false;
  if (await playClip(arena,key)) return true;
  if (!host.isConnected || document.hidden) return false;
  const layer = overlay("aelune-cutin fireball-fallback");
  try {
    const banner = document.createElement("div");
    banner.textContent = "Aelune · Fireball";
    banner.style.cssText = "position:absolute;top:33%;width:100%;height:30%;display:flex;align-items:center;justify-content:flex-end;padding-right:8%;box-sizing:border-box;color:#fff6cf;font:bold min(5vw,32px) serif;text-shadow:0 2px 6px #470a00;background:linear-gradient(90deg,transparent 12%,#631209ee 50%,#ed6027),url(./art/aelune-battle-witch.webp) left 20%/55% auto no-repeat #37131a;border-block:2px solid #ffcd74";
    layer.append(banner);
    await banner.animate([{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.85},{opacity:0}],700).finished;
    if (!host.isConnected || document.hidden) return false;
    burst(host);
    return true;
  } finally {layer.remove()}
}
