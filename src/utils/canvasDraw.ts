import type { DrawShape, PitchTemplate, Point } from '../types';

export function angleBetweenDeg(vertex: Point, p1: Point, p2: Point, w: number, h: number): number {
  const ax = (p1.x - vertex.x) * w;
  const ay = (p1.y - vertex.y) * h;
  const bx = (p2.x - vertex.x) * w;
  const by = (p2.y - vertex.y) * h;
  const magA = Math.hypot(ax, ay);
  const magB = Math.hypot(bx, by);
  if (magA === 0 || magB === 0) return 0;
  const cos = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (magA * magB)));
  return Math.round((Math.acos(cos) * 180) / Math.PI);
}

export function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  size: number,
  color: string
) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - size * Math.cos(angle - Math.PI / 6),
    toY - size * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    toX - size * Math.cos(angle + Math.PI / 6),
    toY - size * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderShape(
  ctx: CanvasRenderingContext2D,
  shape: DrawShape,
  w: number,
  h: number
) {
  const pts = shape.points;
  if (!pts.length) return;

  ctx.save();
  ctx.strokeStyle = shape.color;
  ctx.fillStyle = shape.color;
  ctx.lineWidth = shape.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (shape.tool === 'pen') {
    ctx.beginPath();
    ctx.moveTo(pts[0].x * w, pts[0].y * h);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x * w, pts[i].y * h);
    }
    ctx.stroke();
  } else if ((shape.tool === 'arrow' || shape.tool === 'dashed') && pts.length >= 2) {
    const x1 = pts[0].x * w;
    const y1 = pts[0].y * h;
    const x2 = pts[1].x * w;
    const y2 = pts[1].y * h;
    if (shape.tool === 'dashed') {
      ctx.setLineDash([10, 7]);
    }
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawArrowHead(ctx, x1, y1, x2, y2, Math.max(12, shape.width * 3.8), shape.color);
  } else if (shape.tool === 'circle' && pts.length >= 2) {
    const cx = pts[0].x * w;
    const cy = pts[0].y * h;
    const rx = (pts[1].x - pts[0].x) * w;
    const ry = (pts[1].y - pts[0].y) * h;
    const radius = Math.hypot(rx, ry);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(shape.color, 0.14);
    ctx.fill();
    ctx.stroke();
  } else if (shape.tool === 'cone' && pts.length >= 2) {
    const ball = { x: pts[0].x * w, y: pts[0].y * h };
    const p1 = { x: pts[1].x * w, y: pts[1].y * h };

    if (pts.length === 2) {
      // preview line from ball to first post
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const p2 = { x: pts[2].x * w, y: pts[2].y * h };
      // translucent shot angle triangle
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(shape.color, 0.22);
      ctx.fill();
      ctx.stroke();

      // bisector line (ideal GK positioning line)
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, shape.width - 1);
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(midX, midY);
      ctx.stroke();
      ctx.setLineDash([]);

      // endpoint markers
      ctx.fillStyle = shape.color;
      [ball, p1, p2].forEach((p, idx) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, idx === 0 ? 7 : 5, 0, Math.PI * 2);
        ctx.fill();
      });

      // angle badge near ball
      const deg = angleBetweenDeg(pts[0], pts[1], pts[2], w, h);
      const label = `${deg}°`;
      ctx.font = 'bold 14px Inter, Cairo, sans-serif';
      const tw = ctx.measureText(label).width;
      const bx = ball.x - tw / 2 - 7;
      const by = ball.y - 34;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(bx, by, tw + 14, 24, 6);
      ctx.fill();
      ctx.strokeStyle = shape.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, ball.x, by + 12);
    }
  } else if (shape.tool === 'text' && shape.text) {
    const x = pts[0].x * w;
    const y = pts[0].y * h;
    ctx.font = 'bold 16px Cairo, Inter, sans-serif';
    const tw = ctx.measureText(shape.text).width;
    ctx.fillStyle = 'rgba(11, 17, 32, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x - 8, y - 16, tw + 16, 30, 6);
    ctx.fill();
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textBaseline = 'middle';
    ctx.fillText(shape.text, x, y - 1);
  }

  ctx.restore();
}

export function drawPitchBackground(
  ctx: CanvasRenderingContext2D,
  template: PitchTemplate,
  w: number,
  h: number
) {
  ctx.save();
  // Rich grass gradient with subtle mowing stripes
  const stripes = template === 'goal_front' ? 1 : 8;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#14532d' : '#166534';
    if (template === 'full_pitch') {
      ctx.fillRect((w / stripes) * i, 0, w / stripes + 1, h);
    } else {
      ctx.fillRect(0, (h / stripes) * i, w, h / stripes + 1);
    }
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.0045);

  if (template === 'penalty_box') {
    const pad = w * 0.06;
    const topY = h * 0.14;
    // Goal line
    ctx.beginPath();
    ctx.moveTo(pad, topY);
    ctx.lineTo(w - pad, topY);
    ctx.stroke();

    // Goal frame above line
    const gw = w * 0.24;
    const gh = h * 0.08;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect((w - gw) / 2, topY - gh, gw, gh);
    ctx.strokeRect((w - gw) / 2, topY - gh, gw, gh);

    // 18-yard box
    const boxW = w * 0.72;
    const boxH = h * 0.56;
    ctx.strokeRect((w - boxW) / 2, topY, boxW, boxH);

    // 6-yard box
    const smallW = w * 0.36;
    const smallH = h * 0.2;
    ctx.strokeRect((w - smallW) / 2, topY, smallW, smallH);

    // Penalty spot
    const penY = topY + boxH * 0.65;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(w / 2, penY, 4, 0, Math.PI * 2);
    ctx.fill();

    // Penalty arc (D)
    ctx.beginPath();
    ctx.arc(w / 2, penY, h * 0.22, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  } else if (template === 'half_pitch') {
    const pad = w * 0.05;
    const topY = h * 0.12;
    const botY = h * 0.94;
    ctx.strokeRect(pad, topY, w - pad * 2, botY - topY);

    // Goal
    const gw = w * 0.2;
    const gh = h * 0.06;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect((w - gw) / 2, topY - gh, gw, gh);
    ctx.strokeRect((w - gw) / 2, topY - gh, gw, gh);

    // 18-yard box
    const boxW = w * 0.56;
    const boxH = (botY - topY) * 0.34;
    ctx.strokeRect((w - boxW) / 2, topY, boxW, boxH);

    // 6-yard box
    const smallW = w * 0.28;
    const smallH = (botY - topY) * 0.12;
    ctx.strokeRect((w - smallW) / 2, topY, smallW, smallH);

    // Penalty spot & arc
    const penY = topY + boxH * 0.68;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(w / 2, penY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w / 2, penY, h * 0.11, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();

    // Center circle arc at bottom
    ctx.beginPath();
    ctx.arc(w / 2, botY, h * 0.16, Math.PI, Math.PI * 2);
    ctx.stroke();
  } else if (template === 'full_pitch') {
    const px = w * 0.05;
    const py = h * 0.07;
    const pw = w - px * 2;
    const ph = h - py * 2;
    ctx.strokeRect(px, py, pw, ph);

    // Halfway line
    ctx.beginPath();
    ctx.moveTo(w / 2, py);
    ctx.lineTo(w / 2, py + ph);
    ctx.stroke();

    // Center circle
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, ph * 0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 4, 0, Math.PI * 2);
    ctx.fill();

    // Left & Right penalty boxes
    const bw = pw * 0.17;
    const bh = ph * 0.56;
    ctx.strokeRect(px, (h - bh) / 2, bw, bh);
    ctx.strokeRect(px + pw - bw, (h - bh) / 2, bw, bh);

    // Small boxes
    const sw = pw * 0.06;
    const sh = ph * 0.28;
    ctx.strokeRect(px, (h - sh) / 2, sw, sh);
    ctx.strokeRect(px + pw - sw, (h - sh) / 2, sw, sh);
  } else if (template === 'goal_front') {
    // Sky / stadium stand backdrop + grass foreground
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h * 0.62);

    const grass = ctx.createLinearGradient(0, h * 0.62, 0, h);
    grass.addColorStop(0, '#166534');
    grass.addColorStop(1, '#14532d');
    ctx.fillStyle = grass;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    // Goal net & frame
    const gx = w * 0.16;
    const gy = h * 0.22;
    const gw = w * 0.68;
    const gh = h * 0.42;

    // Net grid
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    const cols = 16;
    const rows = 8;
    for (let i = 0; i <= cols; i++) {
      const x = gx + (gw / cols) * i;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x, gy + gh);
      ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      const y = gy + (gh / rows) * j;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + gw, y);
      ctx.stroke();
    }

    // Thick white posts & crossbar
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = Math.max(5, w * 0.008);
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh);
    ctx.lineTo(gx, gy);
    ctx.lineTo(gx + gw, gy);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();

    // Goal line
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, gy + gh);
    ctx.lineTo(w, gy + gh);
    ctx.stroke();
  }

  ctx.restore();
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(16,185,129,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
