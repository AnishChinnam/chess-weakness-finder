// Finite compositor animations. Native wheel and touch scrolling stay independent.
export function mount(host) {
  const root = host.shadowRoot;
  const frame = root.querySelector(".frame");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce.matches || !frame.animate || host.getBoundingClientRect().bottom <= 0) return;
  const animations = [];
  function play(el, frames, duration, delay) {
    animations.push(el.animate(frames, {
      duration, delay, easing:"cubic-bezier(.22,.68,.32,1)", fill:"backwards"
    }));
  }
  const mist = document.createElement("div");
  mist.style.cssText = "position:absolute;inset:24% 0 12%;background:radial-gradient(ellipse at 28% 60%,#c08aef38,transparent 55%),radial-gradient(ellipse at 80% 65%,#9566be22,transparent 46%)";
  frame.insertBefore(mist,root.querySelector(".title"));
  play(mist,[{transform:"translateX(-12%)",opacity:0},{transform:"none",opacity:1}],4200,0);
  function stop() {
    animations.forEach(animation => animation.cancel());
    reduce.removeEventListener("change", stop);
  }
  reduce.addEventListener("change", stop);
  Promise.allSettled(animations.map(a => a.finished)).then(stop);
  return stop;
}
