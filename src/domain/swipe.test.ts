import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveSwipeDirection, shouldIgnoreSwipeTarget, updateSwipeLock } from './swipe';

describe('Horizontal tab swipe helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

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

  it('allows swipes starting on cards, buttons, links, and checkboxes while ignoring text inputs, open modals, and horizontal scroll containers', () => {
    class MockNode {
      parentElement: MockHTMLElement | null = null;
    }
    class MockElement extends MockNode {
      constructor(private opts: { excludedControl?: boolean } = {}) {
        super();
      }
      closest(selector: string) {
        if (this.opts.excludedControl && selector.includes('textarea')) return this;
        let p = this.parentElement;
        while (p) {
          if (p.opts.excludedControl && selector.includes('textarea')) return p;
          p = p.parentElement;
        }
        return null;
      }
    }
    class MockHTMLElement extends MockElement {
      scrollWidth = 100;
      clientWidth = 100;
      overflowX = 'visible';
      constructor(
        opts: { excludedControl?: boolean; scrollWidth?: number; clientWidth?: number; overflowX?: string } = {}
      ) {
        super(opts);
        this.scrollWidth = opts.scrollWidth ?? 100;
        this.clientWidth = opts.clientWidth ?? 100;
        this.overflowX = opts.overflowX ?? 'visible';
      }
    }

    let modalOpen = false;
    vi.stubGlobal('Node', MockNode);
    vi.stubGlobal('Element', MockElement);
    vi.stubGlobal('HTMLElement', MockHTMLElement);
    vi.stubGlobal('document', {
      querySelector: () => (modalOpen ? {} : null),
    });
    vi.stubGlobal('window', {
      getComputedStyle: (el: MockHTMLElement) => ({ overflowX: el.overflowX }),
    });

    const boundary = new MockHTMLElement();

    // Card tiles, buttons, links, and checkbox/radio rows must NOT block swipes
    const clickableCardButton = new MockHTMLElement({ excludedControl: false });
    clickableCardButton.parentElement = boundary;
    expect(shouldIgnoreSwipeTarget(clickableCardButton as unknown as EventTarget, boundary as unknown as HTMLElement)).toBe(false);

    const textInsideButton = new MockNode();
    textInsideButton.parentElement = clickableCardButton;
    expect(shouldIgnoreSwipeTarget(textInsideButton as unknown as EventTarget, boundary as unknown as HTMLElement)).toBe(false);

    // Search/text inputs, textareas, selects, and [data-no-swipe] still block swipes
    const textInputEl = new MockHTMLElement({ excludedControl: true });
    textInputEl.parentElement = boundary;
    expect(shouldIgnoreSwipeTarget(textInputEl as unknown as EventTarget, boundary as unknown as HTMLElement)).toBe(true);

    const hScroller = new MockHTMLElement({ scrollWidth: 400, clientWidth: 200, overflowX: 'auto' });
    hScroller.parentElement = boundary;
    const childInScroller = new MockHTMLElement();
    childInScroller.parentElement = hScroller;
    expect(shouldIgnoreSwipeTarget(childInScroller as unknown as EventTarget, boundary as unknown as HTMLElement)).toBe(true);

    modalOpen = true;
    expect(shouldIgnoreSwipeTarget(clickableCardButton as unknown as EventTarget, boundary as unknown as HTMLElement)).toBe(true);
  });
});
