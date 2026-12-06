export type SwipeLock = 'none' | 'horizontal' | 'vertical';

export function updateSwipeLock(current: SwipeLock, dx: number, dy: number): SwipeLock {
  if (current !== 'none') return current;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  if (absY > 24 && absY > absX * 1.35) {
    return 'vertical';
  }
  if (absX > 10 && absX > absY * 1.05) {
    return 'horizontal';
  }
  return 'none';
}

export function resolveSwipeDirection(params: {
  dx: number;
  dy: number;
  elapsedMs: number;
  locked: SwipeLock;
  allowFromCancel?: boolean;
}): 'next' | 'prev' | null {
  const { dx, dy, elapsedMs, locked, allowFromCancel = false } = params;
  if (locked === 'vertical') return null;
  if (allowFromCancel && locked !== 'horizontal') return null;

  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const isQuickFlick = elapsedMs < 350 && absX > 30 && absX >= absY;
  const isDeliberateSwipe = absX > 42 && absX > absY * 1.05;

  if (!isQuickFlick && !isDeliberateSwipe) return null;
  return dx < 0 ? 'next' : 'prev';
}
