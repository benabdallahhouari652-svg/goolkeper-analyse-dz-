import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  Move,
  Pencil,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { UI } from '../i18n';
import type {
  BoardToken,
  DrawShape,
  Lang,
  PitchTemplate,
  Point,
  SavedDrill,
  TokenType,
} from '../types';
import { drawPitchBackground, renderShape } from '../utils/canvasDraw';

interface TacticalBoardViewProps {
  lang: Lang;
  drills: SavedDrill[];
  onSaveDrill: (drill: SavedDrill) => void;
  onDeleteDrill: (id: string) => void;
}

const DEFAULT_TOKENS: BoardToken[] = [
  { id: 't-gk', type: 'gk', x: 0.5, y: 0.22, label: 'GK' },
  { id: 't-def1', type: 'def', x: 0.36, y: 0.38, label: '4' },
  { id: 't-def2', type: 'def', x: 0.64, y: 0.38, label: '5' },
  { id: 't-att1', type: 'att', x: 0.5, y: 0.56, label: '9' },
  { id: 't-ball', type: 'ball', x: 0.53, y: 0.54 },
  { id: 't-cone1', type: 'cone', x: 0.32, y: 0.28 },
  { id: 't-cone2', type: 'cone', x: 0.68, y: 0.28 },
];

const TEMPLATES: PitchTemplate[] = [
  'penalty_box',
  'half_pitch',
  'full_pitch',
  'goal_front',
];

const TOKEN_TYPES: TokenType[] = ['gk', 'def', 'att', 'ball', 'cone', 'mannequin'];

export function TacticalBoardView({
  lang,
  drills,
  onSaveDrill,
  onDeleteDrill,
}: TacticalBoardViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const [template, setTemplate] = useState<PitchTemplate>('penalty_box');
  const [tokens, setTokens] = useState<BoardToken[]>(DEFAULT_TOKENS);
  const [shapes, setShapes] = useState<DrawShape[]>([]);
  const [mode, setMode] = useState<'move' | 'arrow' | 'pen'>('move');
  const [color, setColor] = useState('#facc15');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [activeShape, setActiveShape] = useState<DrawShape | null>(null);

  useEffect(() => {
    const sync = () => {
      const c = canvasRef.current;
      const b = boxRef.current;
      if (!c || !b) return;
      const r = b.getBoundingClientRect();
      c.width = Math.max(320, Math.floor(r.width));
      c.height = Math.max(200, Math.floor(r.height));
      renderBoard();
    };
    sync();
    const obs = new ResizeObserver(sync);
    if (boxRef.current) obs.observe(boxRef.current);
    return () => obs.disconnect();
  });

  const renderBoard = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawPitchBackground(ctx, template, c.width, c.height);
    shapes.forEach((s) => renderShape(ctx, s, c.width, c.height));
    if (activeShape) renderShape(ctx, activeShape, c.width, c.height);
  };

  useEffect(() => {
    renderBoard();
  }, [template, shapes, activeShape]); // eslint-disable-line react-hooks/exhaustive-deps

  const getNorm = (e: React.PointerEvent<HTMLElement>): Point => {
    const rect = boxRef.current!.getBoundingClientRect();
    return {
      x: Math.max(0.03, Math.min(0.97, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0.04, Math.min(0.96, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode === 'move') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNorm(e);
    setActiveShape({
      id: `bs-${Date.now()}`,
      tool: mode === 'arrow' ? 'arrow' : 'pen',
      color,
      width: 3,
      points: [pt, pt],
    });
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeShape) return;
    const pt = getNorm(e);
    if (activeShape.tool === 'pen') {
      setActiveShape({ ...activeShape, points: [...activeShape.points, pt] });
    } else {
      setActiveShape({ ...activeShape, points: [activeShape.points[0], pt] });
    }
  };

  const handleCanvasUp = () => {
    if (!activeShape) return;
    setShapes((s) => [...s, activeShape]);
    setActiveShape(null);
  };

  const handleTokenDown = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    if (mode !== 'move') return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(id);
  };

  const handleTokenMove = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    if (draggingId !== id) return;
    const pt = getNorm(e);
    setTokens((prev) =>
      prev.map((t) => (t.id === id ? { ...t, x: pt.x, y: pt.y } : t))
    );
  };

  const addToken = (type: TokenType) => {
    const labelMap: Partial<Record<TokenType, string>> = {
      gk: 'GK',
      def: String(tokens.filter((t) => t.type === 'def').length + 1),
      att: String(tokens.filter((t) => t.type === 'att').length + 7),
    };
    setTokens((prev) => [
      ...prev,
      {
        id: `t-${Date.now()}`,
        type,
        x: 0.5 + (Math.random() - 0.5) * 0.14,
        y: 0.5 + (Math.random() - 0.5) * 0.14,
        label: labelMap[type],
      },
    ]);
  };

  const handleSave = () => {
    const name = window.prompt(UI.board.drillNamePrompt[lang]);
    if (!name || !name.trim()) return;
    onSaveDrill({
      id: `drill-${Date.now()}`,
      name: name.trim(),
      template,
      tokens,
      shapes,
      createdAt: Date.now(),
    });
  };

  const handleExportPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    const out = document.createElement('canvas');
    out.width = c.width;
    out.height = c.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    drawPitchBackground(ctx, template, out.width, out.height);
    shapes.forEach((s) => renderShape(ctx, s, out.width, out.height));

    // Draw tokens onto PNG
    tokens.forEach((t) => {
      const x = t.x * out.width;
      const y = t.y * out.height;
      ctx.save();
      if (t.type === 'ball') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (t.type === 'cone') {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x + 9, y + 8);
        ctx.lineTo(x - 9, y + 8);
        ctx.closePath();
        ctx.fill();
      } else if (t.type === 'mannequin') {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x - 7, y - 14, 14, 28);
      } else {
        ctx.fillStyle =
          t.type === 'gk' ? '#10b981' : t.type === 'def' ? '#38bdf8' : '#ef4444';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (t.label) {
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(t.label, x, y);
        }
      }
      ctx.restore();
    });

    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `gk-drill-${Date.now()}.png`;
    a.click();
  };

  const tokenStyle = (type: TokenType) => {
    switch (type) {
      case 'gk':
        return 'h-9 w-9 rounded-full bg-emerald-400 text-slate-950 border-2 border-white shadow-lg';
      case 'def':
        return 'h-8 w-8 rounded-full bg-sky-400 text-slate-950 border-2 border-white shadow-lg';
      case 'att':
        return 'h-8 w-8 rounded-full bg-rose-500 text-white border-2 border-white shadow-lg';
      case 'ball':
        return 'h-5 w-5 rounded-full bg-white border-2 border-slate-900 shadow-md';
      case 'cone':
        return 'h-6 w-6 bg-orange-500 border border-white shadow-md [clip-path:polygon(50%_0%,0%_100%,100%_100%)]';
      case 'mannequin':
        return 'h-9 w-4 rounded-sm bg-yellow-400 border border-slate-900 shadow-md';
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl}
              onClick={() => setTemplate(tpl)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                template === tpl
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {UI.board.templates[tpl][lang]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setMode('move')}
            className={`flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
              mode === 'move' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            {UI.board.modeMove[lang]}
          </button>
          <button
            onClick={() => setMode('arrow')}
            className={`flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
              mode === 'arrow' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <ArrowRight className="h-3.5 w-3.5" />
            {UI.board.modeDraw[lang]}
          </button>
          <button
            onClick={() => setMode('pen')}
            className={`flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold ${
              mode === 'pen' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          {['#facc15', '#ffffff', '#ef4444', '#38bdf8'].map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`h-5 w-5 cursor-pointer rounded-full border ${
                color === c ? 'scale-125 border-white' : 'border-slate-600'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Tactical Board Canvas */}
        <div className="space-y-3 xl:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {TOKEN_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => addToken(type)}
                  className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
                >
                  + {UI.board.tokens[type][lang]}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShapes([])}
                className="cursor-pointer rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-slate-700"
              >
                {UI.board.clearDrawings[lang]}
              </button>
              <button
                onClick={() => {
                  setTokens(DEFAULT_TOKENS);
                  setShapes([]);
                }}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {UI.board.resetBoard[lang]}
              </button>
              <button
                onClick={handleSave}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-emerald-400"
              >
                <Save className="h-3.5 w-3.5" />
                {UI.board.saveDrill[lang]}
              </button>
              <button
                onClick={handleExportPng}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-bold text-sky-300 hover:bg-sky-500/30"
              >
                <Download className="h-3.5 w-3.5" />
                PNG
              </button>
            </div>
          </div>

          <div
            ref={boxRef}
            className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-700 bg-emerald-950 shadow-2xl"
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasDown}
              onPointerMove={handleCanvasMove}
              onPointerUp={handleCanvasUp}
              onPointerCancel={handleCanvasUp}
              className={`touch-none-canvas absolute inset-0 h-full w-full ${
                mode === 'move' ? 'cursor-default' : 'cursor-crosshair'
              }`}
            />

            {tokens.map((t) => (
              <div
                key={t.id}
                onPointerDown={(e) => handleTokenDown(e, t.id)}
                onPointerMove={(e) => handleTokenMove(e, t.id)}
                onPointerUp={() => setDraggingId(null)}
                onDoubleClick={() =>
                  setTokens((prev) => prev.filter((item) => item.id !== t.id))
                }
                style={{
                  left: `${t.x * 100}%`,
                  top: `${t.y * 100}%`,
                }}
                className={`touch-none-canvas absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center text-[11px] font-extrabold select-none ${tokenStyle(
                  t.type
                )} ${mode === 'move' ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none opacity-95'}`}
              >
                {t.label}
              </div>
            ))}
          </div>
        </div>

        {/* Saved Drills Library */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 xl:col-span-3">
          <h2 className="mb-3 text-sm font-bold text-white">
            {UI.board.savedDrills[lang]} ({drills.length})
          </h2>
          {drills.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
              {UI.board.noDrills[lang]}
            </div>
          ) : (
            <div className="space-y-2">
              {drills.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5"
                >
                  <button
                    onClick={() => {
                      setTemplate(d.template);
                      setTokens(d.tokens);
                      setShapes(d.shapes);
                    }}
                    className="flex-1 cursor-pointer text-start"
                  >
                    <p className="text-xs font-bold text-emerald-300">{d.name}</p>
                    <p className="text-[10px] text-slate-400">
                      {UI.board.templates[d.template][lang]} • {d.tokens.length} items
                    </p>
                  </button>
                  <button
                    onClick={() => onDeleteDrill(d.id)}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
