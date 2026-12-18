export interface HorizontalScrollState {
  overflow: boolean;
  canScrollLeft: boolean;
  canScrollRight: boolean;
}

// Catha tables use left-to-right layout. Clamp bounce/rounding at the edges.
export function horizontalScrollState(
  scrollLeft: number, clientWidth: number, scrollWidth: number,
): HorizontalScrollState {
  const unavailable = { overflow: false, canScrollLeft: false, canScrollRight: false };
  if (![scrollLeft, clientWidth, scrollWidth].every(Number.isFinite) || clientWidth <= 0) return unavailable;
  const limit = Math.max(0, scrollWidth - clientWidth);
  if (limit <= 1) return unavailable;
  const left = Math.min(limit, Math.max(0, scrollLeft));
  return { overflow: true, canScrollLeft: left > 1, canScrollRight: left < limit - 1 };
}
