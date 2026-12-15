import { animate } from "motion";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const running = new WeakMap();
const ease = [0.4, 0, 0.2, 1];
function play(element, keyframes, duration) {
  running.get(element)?.stop();
  const animation = animate(element, keyframes, {
    duration: reduced.matches ? 0 : duration,
    ease,
  });
  running.set(element, animation);
  return animation;
}
export function settle(element) {
  running.get(element)?.stop();
  running.delete(element);
  element.style.removeProperty("opacity");
  element.style.removeProperty("transform");
}
export function reveal(element, lift = 4) {
  if (!element || reduced.matches) return;
  const animation = play(
    element,
    lift ? { opacity: [0, 1], y: [lift, 0] } : { opacity: [0, 1] },
    0.18,
  );
  Promise.resolve(animation).then(() => {
    if (running.get(element) === animation)
      element.style.removeProperty("transform");
  });
}
export function showLayer(element) {
  if (!element || (!element.hidden && !element.inert)) return;
  const opacity = element.hidden
    ? 0
    : Number(getComputedStyle(element).opacity);
  element.inert = false;
  element.hidden = false;
  play(element, { y: [(1 - opacity) * 7, 0], opacity: [opacity, 1] }, 0.16);
}
export function hideLayer(element) {
  if (!element || element.hidden || element.inert) return;
  element.inert = true;
  const animation = play(
    element,
    { y: 6, opacity: [Number(getComputedStyle(element).opacity), 0] },
    0.14,
  );
  Promise.resolve(animation).then(() => {
    if (running.get(element) === animation && element.inert)
      element.hidden = true;
  });
}
export function closeDialog(element, complete) {
  if (!element.open) return;
  element.dataset.closing = "true";
  if (reduced.matches) {
    complete();
    return;
  }
  const animation = play(
    element,
    { opacity: [Number(getComputedStyle(element).opacity), 0], y: [0, 4] },
    0.14,
  );
  Promise.resolve(animation).then(() => {
    if (running.get(element) !== animation) return;
    complete();
    element.style.removeProperty("opacity");
    element.style.removeProperty("transform");
  });
}
export function showDialog(element) {
  delete element.dataset.closing;
  element.inert = false;
  if (!element.open) element.showModal();
  reveal(element);
}
