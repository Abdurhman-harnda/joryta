/** Fire the "fly to cart" animation from any element. Rendered by <FlyToCart />. */
export interface FlyDetail { x: number; y: number; src?: string | null }
export function flyToCart(from: Element | null, src?: string | null) {
  if (typeof window === "undefined" || !from) return;
  const r = from.getBoundingClientRect();
  window.dispatchEvent(new CustomEvent<FlyDetail>("joryta:fly", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, src } }));
}
