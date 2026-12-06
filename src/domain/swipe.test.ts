import { describe, expect, it } from 'vitest';
import { resolveSwipeDirection, updateSwipeLock } from './swipe';

describe('Horizontal tab swipe helpers', () => {
  it('locks horizontal early when horizontal movement exceeds slight vertical wobble', () => {
    expect(updateSwipeLock('none', -18, 6)).toBe('horizontal');
    expect(updateSwipeLock('none', 22, -14)).toBe('horizontal');
  });

  it('locks vertical for clear vertical scroll gestures', () => {
    expect(updateSwipeLock('none', 4, -30)).toBe('vertical');
  });

  it('resolves quick thumb flicks and deliberate horizontal swipes', () => {
    expect(
      resolveSwipeDirection({ dx: -36, dy: 14, elapsedMs: 180, locked: 'horizontal' })
    ).toBe('next');
    expect(
      resolveSwipeDirection({ dx: 55, dy: 18, elapsedMs: 500, locked: 'horizontal' })
    ).toBe('prev');
  });

  it('allows completing a confirmed horizontal swipe even if browser fires touchcancel', () => {
    expect(
      resolveSwipeDirection({
        dx: -60,
        dy: 8,
        elapsedMs: 220,
        locked: 'horizontal',
        allowFromCancel: true,
      })
    ).toBe('next');

    expect(
      resolveSwipeDirection({
        dx: -60,
        dy: 8,
        elapsedMs: 220,
        locked: 'none',
        allowFromCancel: true,
      })
    ).toBeNull();
  });

  it('ignores vertical scrolls even with slight horizontal drift', () => {
    expect(
      resolveSwipeDirection({ dx: -40, dy: -90, elapsedMs: 240, locked: 'vertical' })
    ).toBeNull();
  });
});
