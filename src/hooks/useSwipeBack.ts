import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  resolveSwipeDirection,
  shouldIgnoreSwipeTarget,
  updateSwipeLock,
  type SwipeLock,
} from '../domain/swipe';

interface UseSwipeBackOptions {
  enabled: boolean;
  onBack: () => void;
  resetKey?: string | number | null;
}

export function useSwipeBack({ enabled, onBack, resetKey }: UseSwipeBackOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onBackRef = useRef(onBack);
  const suppressClickRef = useRef(false);

  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [snapBack, setSnapBack] = useState(false);

  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useLayoutEffect(() => {
    setSnapBack(false);
    setDragOffsetX(0);
    suppressClickRef.current = false;
  }, [enabled, resetKey]);

  useEffect(() => {
    if (!enabled) return;
    const el = containerRef.current;
    if (!el) return;

    const gesture = {
      active: false,
      mode: 'none' as 'none' | 'touch' | 'pointer',
      multiTouch: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      startTime: 0,
      locked: 'none' as SwipeLock,
    };

    const canStartSwipe = (target: EventTarget | null) => {
      return !shouldIgnoreSwipeTarget(target, el);
    };

    const applyDrag = (dx: number) => {
      const clamped = Math.max(-96, Math.min(96, dx * 0.5));
      setSnapBack(false);
      setDragOffsetX(clamped);
    };

    const finishGesture = (dx: number, dy: number, allowFromCancel = false) => {
      const elapsedMs = Date.now() - gesture.startTime;
      const direction = resolveSwipeDirection({
        dx,
        dy,
        elapsedMs,
        locked: gesture.locked,
        allowFromCancel,
      });

      if (direction === 'prev' || direction === 'next') {
        setSnapBack(false);
        setDragOffsetX(0);
        onBackRef.current();
      } else {
        setSnapBack(true);
        setDragOffsetX(0);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        gesture.multiTouch = true;
        gesture.active = false;
        gesture.mode = 'none';
        setSnapBack(true);
        setDragOffsetX(0);
        return;
      }
      if (gesture.multiTouch || !canStartSwipe(e.target)) return;
      const tTouch = e.touches[0];
      gesture.active = true;
      gesture.mode = 'touch';
      gesture.startX = tTouch.clientX;
      gesture.startY = tTouch.clientY;
      gesture.lastX = tTouch.clientX;
      gesture.lastY = tTouch.clientY;
      gesture.startTime = Date.now();
      gesture.locked = 'none';
      suppressClickRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        gesture.multiTouch = true;
        if (gesture.active) {
          gesture.active = false;
          gesture.mode = 'none';
          setSnapBack(true);
          setDragOffsetX(0);
        }
        return;
      }
      if (
        gesture.multiTouch ||
        !gesture.active ||
        gesture.mode !== 'touch' ||
        e.touches.length !== 1
      ) {
        return;
      }
      const tTouch = e.touches[0];
      const dx = tTouch.clientX - gesture.startX;
      const dy = tTouch.clientY - gesture.startY;
      gesture.lastX = tTouch.clientX;
      gesture.lastY = tTouch.clientY;
      gesture.locked = updateSwipeLock(gesture.locked, dx, dy);

      if (gesture.locked === 'horizontal') {
        if (Math.abs(dx) > 12) {
          suppressClickRef.current = true;
        }
        if (e.cancelable) e.preventDefault();
        applyDrag(dx);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (gesture.multiTouch) {
        if (e.touches.length === 0) {
          gesture.multiTouch = false;
        }
        gesture.active = false;
        gesture.mode = 'none';
        return;
      }
      if (!gesture.active || gesture.mode !== 'touch') return;
      gesture.active = false;
      gesture.mode = 'none';
      const tTouch = e.changedTouches[0];
      const dx = (tTouch ? tTouch.clientX : gesture.lastX) - gesture.startX;
      const dy = (tTouch ? tTouch.clientY : gesture.lastY) - gesture.startY;
      finishGesture(dx, dy, false);
      if (suppressClickRef.current) {
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 120);
      }
    };

    const onTouchCancel = (e: TouchEvent) => {
      if (gesture.multiTouch) {
        if (e.touches.length === 0) {
          gesture.multiTouch = false;
        }
        gesture.active = false;
        gesture.mode = 'none';
        suppressClickRef.current = false;
        setSnapBack(true);
        setDragOffsetX(0);
        return;
      }
      if (gesture.active && gesture.mode === 'touch') {
        const dx = gesture.lastX - gesture.startX;
        const dy = gesture.lastY - gesture.startY;
        gesture.active = false;
        gesture.mode = 'none';
        finishGesture(dx, dy, true);
        if (suppressClickRef.current) {
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 120);
        }
        return;
      }
      gesture.active = false;
      gesture.mode = 'none';
      suppressClickRef.current = false;
      setSnapBack(true);
      setDragOffsetX(0);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0 || !canStartSwipe(e.target)) return;
      gesture.active = true;
      gesture.mode = 'pointer';
      gesture.pointerId = e.pointerId;
      gesture.startX = e.clientX;
      gesture.startY = e.clientY;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
      gesture.startTime = Date.now();
      gesture.locked = 'none';
      suppressClickRef.current = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!gesture.active || gesture.mode !== 'pointer' || e.pointerId !== gesture.pointerId) {
        return;
      }
      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
      gesture.locked = updateSwipeLock(gesture.locked, dx, dy);

      if (gesture.locked === 'horizontal') {
        if (Math.abs(dx) > 18) {
          suppressClickRef.current = true;
          window.getSelection()?.removeAllRanges();
        }
        applyDrag(dx);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!gesture.active || gesture.mode !== 'pointer' || e.pointerId !== gesture.pointerId) {
        return;
      }
      gesture.active = false;
      gesture.mode = 'none';
      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      finishGesture(dx, dy, false);
      if (suppressClickRef.current) {
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 80);
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (!gesture.active || gesture.mode !== 'pointer' || e.pointerId !== gesture.pointerId) {
        return;
      }
      gesture.active = false;
      gesture.mode = 'none';
      suppressClickRef.current = false;
      setSnapBack(true);
      setDragOffsetX(0);
    };

    const onDragStart = (e: DragEvent) => {
      if (gesture.active && gesture.mode === 'pointer') {
        e.preventDefault();
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchCancel, { passive: true });
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('dragstart', onDragStart);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchCancel);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('dragstart', onDragStart);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [enabled, resetKey]);

  const handleClickCapture = (e: MouseEvent) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const dragStyle: CSSProperties = {
    transform: dragOffsetX !== 0 ? `translate3d(${dragOffsetX}px, 0, 0)` : undefined,
    opacity: dragOffsetX !== 0 ? Math.max(0.68, 1 - Math.abs(dragOffsetX) / 260) : undefined,
    transition: snapBack
      ? 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out'
      : 'none',
  };

  return {
    containerRef,
    dragStyle,
    containerProps: {
      'data-swipe-back': enabled ? 'true' : undefined,
      onClickCapture: handleClickCapture,
    },
  };
}
