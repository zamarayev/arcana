import { describe, expect, it } from 'vitest';
import { computePinchTransform } from './pinchZoom';

describe('computePinchTransform', () => {
  it('clamps scale between 1 and maxScale (3.2)', () => {
    const shrunk = computePinchTransform({
      initialDistance: 200,
      currentDistance: 90,
      centerX: 200,
      centerY: 300,
      anchorX: 200,
      anchorY: 300,
      midX: 200,
      midY: 300,
    });
    expect(shrunk).toEqual({ scale: 1, x: 0, y: 0 });

    const zoomedMax = computePinchTransform({
      initialDistance: 100,
      currentDistance: 500,
      centerX: 200,
      centerY: 300,
      anchorX: 200,
      anchorY: 300,
      midX: 200,
      midY: 300,
    });
    expect(zoomedMax.scale).toBe(3.2);
  });

  it('keeps the pinch anchor point fixed under the fingers while zooming and panning', () => {
    const res = computePinchTransform({
      initialDistance: 100,
      currentDistance: 200,
      centerX: 150,
      centerY: 250,
      anchorX: 200, // +50 from center
      anchorY: 220, // -30 from center
      midX: 210, // finger midpoint shifted +10px right
      midY: 220,
    });

    // At scale 2: offset from center (50, -30) scales to (100, -60).
    // Desired midpoint relative to center is (60, -30), so translate is (60 - 100, -30 - (-60)) = (-40, 30).
    expect(res.scale).toBe(2);
    expect(res.x).toBe(-40);
    expect(res.y).toBe(30);
  });
});
