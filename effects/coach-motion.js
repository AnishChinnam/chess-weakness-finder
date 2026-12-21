import { animate } from "motion";

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function drawCurve(svg) {
  if (reduce()) return;
  animate(
    svg.querySelector("polyline"),
    { pathLength: [0, 1] },
    { duration: 0.7, ease: "easeOut" },
  );
  animate(
    svg.querySelector(".advantage"),
    { opacity: [0, 1] },
    { duration: 0.5, delay: 0.22 },
  );
}
export function feedbackIn(nodes) {
  if (reduce()) return;
  for (const node of nodes) {
    node.getAnimations().forEach((a) => a.cancel());
    animate(
      node,
      { opacity: [0.3, 1], y: [6, 0] },
      { type: "spring", stiffness: 430, damping: 31 },
    );
  }
}
