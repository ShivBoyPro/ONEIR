const layers = new WeakMap(),
  menus = new WeakMap();
const reduced = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
export function showLayer(el, duration = 220, target = 1) {
  if (!el) return;
  el.inert = false;
  const previous = layers.get(el);
  if (!el.hidden && !previous?.closing) return;
  const opacity = el.hidden ? 0 : Number(getComputedStyle(el).opacity);
  previous?.animation?.cancel();
  el.hidden = false;
  if (reduced()) return;
  const animation = el.animate([{ opacity }, { opacity: target }], {
    duration,
    easing: "cubic-bezier(.22,.7,.2,1)",
  });
  layers.set(el, { animation, closing: false });
}
export function hideLayer(el, duration = 180) {
  if (!el || el.hidden || layers.get(el)?.closing) return;
  el.inert = true;
  const previous = layers.get(el),
    opacity = Number(getComputedStyle(el).opacity);
  previous?.animation?.cancel();
  if (reduced()) {
    el.hidden = true;
    layers.delete(el);
    return;
  }
  const animation = el.animate([{ opacity }, { opacity: 0 }], {
      duration,
      easing: "ease-out",
      fill: "forwards",
    }),
    state = { animation, closing: true };
  layers.set(el, state);
  animation.finished
    .then(() => {
      if (layers.get(el) === state) {
        el.hidden = true;
        animation.cancel();
        layers.delete(el);
      }
    })
    .catch(() => {});
}
