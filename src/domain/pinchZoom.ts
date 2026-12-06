export interface PinchTransformInput {
  initialDistance: number;
  currentDistance: number;
  centerX: number;
  centerY: number;
  anchorX: number;
  anchorY: number;
  midX: number;
  midY: number;
  minScale?: number;
  maxScale?: number;
}

export interface PinchTransformOutput {
  scale: number;
  x: number;
  y: number;
}

export function computePinchTransform({
  initialDistance,
  currentDistance,
  centerX,
  centerY,
  anchorX,
  anchorY,
  midX,
  midY,
  minScale = 1,
  maxScale = 3.2,
}: PinchTransformInput): PinchTransformOutput {
  const safeInitial = Math.max(8, initialDistance);
  const rawScale = currentDistance / safeInitial;
  const scale = Math.min(maxScale, Math.max(minScale, rawScale));

  if (scale <= 1.001) {
    return { scale: 1, x: 0, y: 0 };
  }

  const offsetFromCenterX = anchorX - centerX;
  const offsetFromCenterY = anchorY - centerY;
  const x = midX - centerX - scale * offsetFromCenterX;
  const y = midY - centerY - scale * offsetFromCenterY;

  return {
    scale: Number(scale.toFixed(4)),
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}
