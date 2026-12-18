/** Restore focus only to a connected, visible, non-inert control in the viewport.
 * Return false when the caller should use its explicit fallback.
 */
export function restoreVisibleFocus(target: HTMLElement | null): boolean {
  if (!target?.isConnected || target === target.ownerDocument.body ||
      target.closest('[inert], [aria-hidden="true"]') || target.matches(":disabled")) return false;
  const view = target.ownerDocument.defaultView;
  if (!view || !target.getClientRects().length) return false;
  const style = view.getComputedStyle(target);
  if (style.visibility !== "visible" || style.display === "none") return false;
  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0 || rect.right <= 0 || rect.bottom <= 0 ||
      rect.left >= view.innerWidth || rect.top >= view.innerHeight) return false;
  target.focus({ preventScroll: true });
  return target.ownerDocument.activeElement === target;
}
