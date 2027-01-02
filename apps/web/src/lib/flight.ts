/** Carries a drawing from where it was touched to where it is shown large. `to` is drawn inside `frame`, which crops it. False when nothing flies. */
export function flight(from: DOMRect, to: SVGElement | null, frame: Element | null): boolean {
  if (!to || !frame || document.documentElement.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const end = to.getBoundingClientRect(), box = frame.getBoundingClientRect(), twin = to.cloneNode(true) as SVGElement;
  if (!end.width || box.bottom < 0) return false;
  twin.setAttribute('style', `position:fixed;z-index:55;pointer-events:none;margin:0;left:${end.left}px;top:${end.top}px;width:${end.width}px!important;height:${end.height}px!important;right:auto;bottom:auto;transform-origin:0 0;clip-path:inset(0 ${Math.max(0, end.right - box.right)}px ${Math.max(0, end.bottom - box.bottom)}px 0)`);
  document.body.append(twin);
  const timing = { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' };
  to.animate([{ opacity: 0 }, { opacity: 0 }], timing);
  twin.animate([{ transform: `translate(${from.left - end.left}px, ${from.top - end.top}px) scale(${from.width / end.width})` }, { transform: 'none' }], timing).finished.finally(() => twin.remove());
  return true;
}
