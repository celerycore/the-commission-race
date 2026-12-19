import { soundEnabled } from "./sound.mjs?v=time1";

let current;
export function muteMira() { if (current) current.muted = true; }

export function isMiraHit(event) {
  return event.cardId === "mira-golden-howitzer" && !!event.deployOrigin && event.kind === "hit";
}

export async function miraCutIn() {
  if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const video = document.createElement("video");
  if (!video.canPlayType('video/webm; codecs="vp9, opus"')) return;
  current = video;
  video.playsInline = true;
  video.muted = !soundEnabled();
  video.setAttribute("aria-hidden", "true");
  video.style.cssText = "position:fixed;left:0;bottom:0;width:min(88vw,85vh);height:auto;pointer-events:none;z-index:9999;opacity:0;transition:opacity 120ms";
  video.src = new URL("./Mira_Feathered_v3_Alpha.webm", import.meta.url);
  document.body.append(video);
  await new Promise(resolve => {
    let frame;
    const finish = () => {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", finish);
      video.onended = video.onerror = null;
      video.pause();
      video.remove();
      if (current === video) current = undefined;
      resolve();
    };
    const timeout = setTimeout(finish, 4000);
    video.onended = video.onerror = finish;
    document.addEventListener("visibilitychange", finish);
    const tick = () => {
      if (!video.isConnected) return;
      // Let the shot trail off over the existing target impact.
      if (video.currentTime >= 1.83) resolve();
      if (video.readyState >= 2) video.style.opacity = video.currentTime >= 2.58 ? "0" : "1";
      frame = requestAnimationFrame(tick);
    };
    video.play().catch(() => {
      if (!video.isConnected || video.muted) return finish();
      video.muted = true;
      return video.play().catch(finish);
    });
    tick();
  });
}
