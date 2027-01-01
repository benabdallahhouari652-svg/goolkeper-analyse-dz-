import type { DrawShape, Point, ShapeKeyframe } from '../types';

const TIME_TOLERANCE = 0.05;

function roundTime(t: number): number {
  return Math.max(0, Math.round(t * 100) / 100);
}

export function sortKeyframes(keyframes: ShapeKeyframe[]): ShapeKeyframe[] {
  return [...keyframes].sort((a, b) => a.time - b.time);
}

export function interpolatePoints(a: Point[], b: Point[], t: number): Point[] {
  const len = Math.min(a.length, b.length);
  const out: Point[] = [];
  for (let i = 0; i < len; i++) {
    out.push({
      x: a[i].x + (b[i].x - a[i].x) * t,
      y: a[i].y + (b[i].y - a[i].y) * t,
    });
  }
  return out.length > 0 ? out : a;
}

/**
 * Returns a copy of `shape` with its `points` evaluated at `time` (seconds)
 * by linearly interpolating between its motion-tracking keyframes.
 */
export function getShapeAtTime(shape: DrawShape, time: number): DrawShape {
  const kfs = shape.keyframes;
  if (!kfs || kfs.length === 0) return shape;
  if (kfs.length === 1) return { ...shape, points: kfs[0].points };

  const sorted = sortKeyframes(kfs);
  if (time <= sorted[0].time) return { ...shape, points: sorted[0].points };
  const last = sorted[sorted.length - 1];
  if (time >= last.time) return { ...shape, points: last.points };

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time;
      const t = span <= 0.0001 ? 0 : (time - a.time) / span;
      return {
        ...shape,
        points: interpolatePoints(a.points, b.points, t),
      };
    }
  }
  return shape;
}

export function upsertKeyframe(
  shape: DrawShape,
  time: number,
  points: Point[]
): DrawShape {
  const t = roundTime(time);
  const cloned = points.map((p) => ({ x: p.x, y: p.y }));
  const existing = shape.keyframes ? [...shape.keyframes] : [];
  const idx = existing.findIndex((k) => Math.abs(k.time - t) <= TIME_TOLERANCE);
  if (idx >= 0) {
    existing[idx] = { time: t, points: cloned };
  } else {
    existing.push({ time: t, points: cloned });
  }
  const sorted = sortKeyframes(existing);
  return {
    ...shape,
    keyframes: sorted,
  };
}

export function removeKeyframeNear(
  shape: DrawShape,
  time: number,
  tolerance = 0.2
): DrawShape {
  if (!shape.keyframes || shape.keyframes.length === 0) return shape;
  const remaining = shape.keyframes.filter((k) => Math.abs(k.time - time) > tolerance);
  if (remaining.length === 0) {
    return { ...shape, keyframes: undefined };
  }
  return { ...shape, keyframes: sortKeyframes(remaining) };
}

export function translatePoints(points: Point[], dx: number, dy: number): Point[] {
  return points.map((p) => ({
    x: Math.max(0, Math.min(1, p.x + dx)),
    y: Math.max(0, Math.min(1, p.y + dy)),
  }));
}

export function getShapeAnchor(points: Point[]): Point {
  if (!points.length) return { x: 0.5, y: 0.5 };
  return points[0];
}

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function hitTestShape(
  shape: DrawShape,
  pt: Point,
  w: number,
  h: number
): boolean {
  const pts = shape.points;
  if (!pts.length) return false;
  const px = pt.x * w;
  const py = pt.y * h;
  const tol = 16;

  if (shape.tool === 'circle' && pts.length >= 2) {
    const cx = pts[0].x * w;
    const cy = pts[0].y * h;
    const rx = (pts[1].x - pts[0].x) * w;
    const ry = (pts[1].y - pts[0].y) * h;
    const radius = Math.hypot(rx, ry);
    const d = Math.hypot(px - cx, py - cy);
    return d <= Math.max(radius + tol, 24);
  }

  if ((shape.tool === 'arrow' || shape.tool === 'dashed') && pts.length >= 2) {
    return (
      distToSegment(px, py, pts[0].x * w, pts[0].y * h, pts[1].x * w, pts[1].y * h) <= tol
    );
  }

  if (shape.tool === 'pen') {
    for (let i = 0; i < pts.length - 1; i++) {
      if (
        distToSegment(
          px,
          py,
          pts[i].x * w,
          pts[i].y * h,
          pts[i + 1].x * w,
          pts[i + 1].y * h
        ) <= tol
      ) {
        return true;
      }
    }
    return Math.hypot(px - pts[0].x * w, py - pts[0].y * h) <= tol;
  }

  if (shape.tool === 'cone' && pts.length >= 2) {
    const a = { x: pts[0].x * w, y: pts[0].y * h };
    const b = { x: pts[1].x * w, y: pts[1].y * h };
    if (Math.hypot(px - a.x, py - a.y) <= 22) return true;
    if (distToSegment(px, py, a.x, a.y, b.x, b.y) <= tol) return true;
    if (pts.length >= 3) {
      const c = { x: pts[2].x * w, y: pts[2].y * h };
      if (distToSegment(px, py, a.x, a.y, c.x, c.y) <= tol) return true;
      if (distToSegment(px, py, b.x, b.y, c.x, c.y) <= tol) return true;
      // Point-in-triangle check
      const sign = (p1: Point, p2: Point, p3: Point) =>
        (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
      const p = { x: px, y: py };
      const d1 = sign(p, a, b);
      const d2 = sign(p, b, c);
      const d3 = sign(p, c, a);
      const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
      const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
      return !(hasNeg && hasPos);
    }
    return false;
  }

  if (shape.tool === 'text') {
    const x = pts[0].x * w;
    const y = pts[0].y * h;
    const approxW = Math.max(60, (shape.text?.length ?? 4) * 10);
    return px >= x - 14 && px <= x + approxW + 14 && py >= y - 24 && py <= y + 24;
  }

  return false;
}

export function drawSelectionRing(
  ctx: CanvasRenderingContext2D,
  shape: DrawShape,
  w: number,
  h: number
) {
  const anchor = getShapeAnchor(shape.points);
  const x = anchor.x * w;
  const y = anchor.y * h;
  ctx.save();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Fast browser-side optical template matching (RGB SAD) for player/GK tracking
// ---------------------------------------------------------------------------

export interface TrackPatch {
  size: number; // odd, e.g. 21
  data: Float32Array; // length = size * size * 3
}

export function extractPatch(
  image: ImageData,
  normX: number,
  normY: number,
  patchSize = 21
): TrackPatch {
  const { width, height, data } = image;
  const half = Math.floor(patchSize / 2);
  const cx = Math.round(normX * (width - 1));
  const cy = Math.round(normY * (height - 1));
  const out = new Float32Array(patchSize * patchSize * 3);

  let k = 0;
  for (let py = -half; py <= half; py++) {
    const sy = Math.max(0, Math.min(height - 1, cy + py));
    for (let px = -half; px <= half; px++) {
      const sx = Math.max(0, Math.min(width - 1, cx + px));
      const idx = (sy * width + sx) * 4;
      out[k++] = data[idx];
      out[k++] = data[idx + 1];
      out[k++] = data[idx + 2];
    }
  }
  return { size: patchSize, data: out };
}

export function blendPatch(
  current: TrackPatch,
  next: TrackPatch,
  alpha = 0.12
): TrackPatch {
  const out = new Float32Array(current.data.length);
  const inv = 1 - alpha;
  for (let i = 0; i < out.length; i++) {
    out[i] = current.data[i] * inv + next.data[i] * alpha;
  }
  return { size: current.size, data: out };
}

/**
 * Searches a local window around `(prevX, prevY)` using weighted RGB SAD.
 * Returns normalized coordinates and a 0..1 match confidence score.
 */
export function matchPatch(
  image: ImageData,
  template: TrackPatch,
  prevX: number,
  prevY: number,
  searchRadius = 26
): { x: number; y: number; confidence: number } {
  const { width, height, data } = image;
  const size = template.size;
  const half = Math.floor(size / 2);
  const tpl = template.data;

  const startX = Math.round(prevX * (width - 1));
  const startY = Math.round(prevY * (height - 1));

  let bestScore = Infinity;
  let bestX = startX;
  let bestY = startY;
  const pixelCount = size * size;

  // Coarse pass (step 2) for speed, then fine pass (step 1) around best hit
  const evaluate = (cx: number, cy: number): number => {
    let sad = 0;
    let k = 0;
    for (let py = -half; py <= half; py++) {
      const sy = Math.max(0, Math.min(height - 1, cy + py));
      const rowOffset = sy * width;
      for (let px = -half; px <= half; px++) {
        const sx = Math.max(0, Math.min(width - 1, cx + px));
        const idx = (rowOffset + sx) * 4;
        const dr = Math.abs(data[idx] - tpl[k++]);
        const dg = Math.abs(data[idx + 1] - tpl[k++]);
        const db = Math.abs(data[idx + 2] - tpl[k++]);
        sad += dr + dg + db;
      }
    }
    // Slight preference for smaller frame-to-frame jumps to reduce jitter on grass
    const jump = Math.hypot(cx - startX, cy - startY);
    return sad / (pixelCount * 3) + jump * 0.14;
  };

  const minX = Math.max(half, startX - searchRadius);
  const maxX = Math.min(width - 1 - half, startX + searchRadius);
  const minY = Math.max(half, startY - searchRadius);
  const maxY = Math.min(height - 1 - half, startY + searchRadius);

  for (let cy = minY; cy <= maxY; cy += 2) {
    for (let cx = minX; cx <= maxX; cx += 2) {
      const score = evaluate(cx, cy);
      if (score < bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }
  }

  // Fine refinement
  const rMinX = Math.max(minX, bestX - 2);
  const rMaxX = Math.min(maxX, bestX + 2);
  const rMinY = Math.max(minY, bestY - 2);
  const rMaxY = Math.min(maxY, bestY + 2);
  for (let cy = rMinY; cy <= rMaxY; cy++) {
    for (let cx = rMinX; cx <= rMaxX; cx++) {
      const score = evaluate(cx, cy);
      if (score < bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }
  }

  // Convert avg RGB diff (0..255) to confidence (0..1)
  const confidence = Math.max(0, Math.min(1, 1 - bestScore / 85));
  return {
    x: bestX / (width - 1),
    y: bestY / (height - 1),
    confidence,
  };
}
