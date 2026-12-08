export type SwipeLock = 'none' | 'horizontal' | 'vertical';

const INTERACTIVE_SWIPE_SELECTOR = [
  'button',
  'a',
  'input',
  'textarea',
  'select',
  'option',
  'label',
  'summary',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="listbox"]',
  '[role="option"]',
  '[role="combobox"]',
  '[contenteditable="true"]',
  '[data-no-swipe="true"]',
].join(', ');

export function shouldIgnoreSwipeTarget(
  target: EventTarget | null,
  boundaryEl?: HTMLElement | null
): boolean {
  if (typeof document !== 'undefined' && document.querySelector('[role="dialog"], [aria-modal="true"]')) {
    return true;
  }

  const element =
    typeof Element !== 'undefined' && target instanceof Element
      ? target
      : typeof Node !== 'undefined' && target instanceof Node
        ? target.parentElement
        : null;

  if (!element) return false;
  if (element.closest(INTERACTIVE_SWIPE_SELECTOR)) return true;

  let current: HTMLElement | null = element instanceof HTMLElement ? element : element.parentElement;
  while (current && current !== boundaryEl) {
    if (current.scrollWidth > current.clientWidth + 2 && typeof window !== 'undefined') {
      const overflowX = window.getComputedStyle(current).overflowX;
      if (overflowX === 'auto' || overflowX === 'scroll') {
        return true;
      }
    }
    current = current.parentElement;
  }

  return false;
}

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
