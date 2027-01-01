import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Compass,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { UI } from '../i18n';
import type {
  DistributionEntry,
  GoalZone,
  Goalkeeper,
  Lang,
  PenaltyRecord,
  Point,
  SavedDrill,
  TrainingSession,
} from '../types';
import { drawArrowHead } from '../utils/canvasDraw';

interface GkLabViewProps {
  lang: Lang;
  goalkeepers: Goalkeeper[];
  activeGkId: string;
  drills: SavedDrill[];
  penalties: PenaltyRecord[];
  onAddPenalty: (p: Omit<PenaltyRecord, 'id' | 'createdAt'>) => void;
  onDeletePenalty: (id: string) => void;
  distribution: DistributionEntry[];
  onAddDistribution: (d: Omit<DistributionEntry, 'id' | 'createdAt'>) => void;
  onClearDistribution: () => void;
  trainings: TrainingSession[];
  onAddTraining: (t: Omit<TrainingSession, 'id' | 'createdAt'>) => void;
  onDeleteTraining: (id: string) => void;
}

const ZONES: GoalZone[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const T = {
  addPenalty: { ar: 'تسجيل ركلة جزاء جديدة', fr: 'Ajouter un penalty', en: 'Log Penalty' },
  playerName: { ar: 'اسم المسدد', fr: 'Tireur', en: 'Taker Name' },
  team: { ar: 'الفريق', fr: 'Équipe', en: 'Team' },
  foot: { ar: 'القدم', fr: 'Pied', en: 'Foot' },
  right: { ar: 'يمنى', fr: 'Droit', en: 'Right' },
  left: { ar: 'يسرى', fr: 'Gauche', en: 'Left' },
  center: { ar: 'وسط', fr: 'Centre', en: 'Center' },
  diveSide: { ar: 'اتجاه ارتماء الحارس', fr: 'Plongeon GB', en: 'GK Dive Side' },
  outcome: { ar: 'النتيجة', fr: 'Résultat', en: 'Outcome' },
  goal: { ar: 'هدف', fr: 'But', en: 'Goal' },
  saved: { ar: 'تصدي', fr: 'Arrêté', en: 'Saved' },
  missed: { ar: 'خارج المرمى', fr: 'Manqué', en: 'Missed' },
  runUp: { ar: 'طريقة الركض', fr: 'Course d\'élan', en: 'Run-up' },
  straight: { ar: 'مباشر', fr: 'Directe', en: 'Straight' },
  stutter: { ar: 'توقف/تمويه', fr: 'Hachée', en: 'Stutter' },
  angled: { ar: 'مائل', fr: 'En biais', en: 'Angled' },
  filterTeam: { ar: 'تصفية حسب الفريق / اللاعب...', fr: 'Filtrer équipe / tireur...', en: 'Filter team / taker...' },
  distHint: {
    ar: 'اضغط نقطتين على الملعب: نقطة انطلاق الكرة من الحارس → نقطة وصول الكرة',
    fr: 'Cliquez 2 points : départ du gardien → zone d\'arrivée',
    en: 'Click 2 points on pitch: origin from GK → target landing zone',
  },
  success: { ar: 'دقيقة / ناجحة', fr: 'Réussie', en: 'Accurate' },
  fail: { ar: 'خاطئة', fr: 'Ratée', en: 'Inaccurate' },
  methodShort: { ar: 'قدم قصيرة', fr: 'Pied court', en: 'Short Foot' },
  methodLong: { ar: 'قدم طويلة', fr: 'Pied long', en: 'Long Foot' },
  methodThrow: { ar: 'رمية يد', fr: 'Main', en: 'Throw' },
  methodDrop: { ar: 'ضربة طائرة', fr: 'Dégagement', en: 'Drop Kick' },
  leftWing: { ar: 'الجهة اليسرى', fr: 'Aile gauche', en: 'Left Wing' },
  centerLane: { ar: 'العمق', fr: 'Axe central', en: 'Center' },
  rightWing: { ar: 'الجهة اليمنى', fr: 'Aile droite', en: 'Right Wing' },
  clearMap: { ar: 'مسح الخريطة', fr: 'Effacer carte', en: 'Clear Map' },
  sessionTitle: { ar: 'عنوان الحصة التدريبية', fr: 'Titre de la séance', en: 'Session Title' },
  duration: { ar: 'المدة (د)', fr: 'Durée (min)', en: 'Duration (min)' },
  load: { ar: 'الحمل', fr: 'Charge', en: 'Load' },
  low: { ar: 'خفيف', fr: 'Faible', en: 'Low' },
  medium: { ar: 'متوسط', fr: 'Moyen', en: 'Medium' },
  high: { ar: 'عالي', fr: 'Élevé', en: 'High' },
  drills: { ar: 'التمارين المرتبطة (السبورة)', fr: 'Exercices liés', en: 'Linked Drills' },
  attendance: { ar: 'الحراس الحاضرون', fr: 'Gardiens présents', en: 'GK Attendance' },
  addSession: { ar: 'حفظ الحصة', fr: 'Ajouter séance', en: 'Save Session' },
};

export function GkLabView({
  lang,
  goalkeepers,
  activeGkId,
  drills,
  penalties,
  onAddPenalty,
  onDeletePenalty,
  distribution,
  onAddDistribution,
  onClearDistribution,
  trainings,
  onAddTraining,
  onDeleteTraining,
}: GkLabViewProps) {
  const [sub, setSub] = useState<'penalties' | 'distribution' | 'training'>('penalties');

  // Penalty Bank state
  const [pName, setPName] = useState('');
  const [pTeam, setPTeam] = useState('');
  const [pFoot, setPFoot] = useState<'right' | 'left'>('right');
  const [pZone, setPZone] = useState<GoalZone>(7);
  const [pDive, setPDive] = useState<'left' | 'center' | 'right'>('left');
  const [pOutcome, setPOutcome] = useState<'goal' | 'saved' | 'missed'>('goal');
  const [pRunUp, setPRunUp] = useState<'straight' | 'stutter' | 'angled'>('straight');
  const [pFilter, setPFilter] = useState('');

  // Distribution Map state
  const distCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const distBoxRef = useRef<HTMLDivElement | null>(null);
  const [dMethod, setDMethod] = useState<DistributionEntry['method']>('foot_long');
  const [dSuccess, setDSuccess] = useState(true);
  const [dStart, setDStart] = useState<Point | null>(null);

  // Training Planner state
  const [tTitle, setTTitle] = useState('');
  const [tDate, setTDate] = useState(new Date().toISOString().slice(0, 10));
  const [tDuration, setTDuration] = useState(60);
  const [tObjective, setTObjective] = useState<TrainingSession['objective']>('shot_stopping');
  const [tLoad, setTLoad] = useState<TrainingSession['load']>('medium');
  const [tDrills, setTDrills] = useState<string[]>([]);
  const [tAttendees, setTAttendees] = useState<string[]>(() => goalkeepers.map((g) => g.id));
  const [tNotes, setTNotes] = useState('');

  const filteredPenalties = penalties.filter((p) => {
    const q = pFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      p.playerName.toLowerCase().includes(q) || p.team.toLowerCase().includes(q)
    );
  });

  const handleSavePenalty = () => {
    if (!pName.trim()) return;
    onAddPenalty({
      playerName: pName.trim(),
      team: pTeam.trim() || 'Opponent',
      foot: pFoot,
      zone: pZone,
      gkDiveSide: pDive,
      outcome: pOutcome,
      runUp: pRunUp,
    });
    setPName('');
  };

  // Distribution Pitch Drawing
  const renderDistCanvas = () => {
    const canvas = distCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;

    // Horizontal football pitch
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#14532d' : '#166534';
      ctx.fillRect((w / 10) * i, 0, w / 10 + 1, h);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    const px = w * 0.04;
    const py = h * 0.06;
    const pw = w - px * 2;
    const ph = h - py * 2;
    ctx.strokeRect(px, py, pw, ph);

    // Wing guide lines
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(px, py + ph / 3);
    ctx.lineTo(px + pw, py + ph / 3);
    ctx.moveTo(px, py + (ph * 2) / 3);
    ctx.lineTo(px + pw, py + (ph * 2) / 3);
    ctx.stroke();
    ctx.restore();

    // Halfway line & circle
    ctx.beginPath();
    ctx.moveTo(w / 2, py);
    ctx.lineTo(w / 2, py + ph);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, ph * 0.16, 0, Math.PI * 2);
    ctx.stroke();

    // Penalty boxes
    const bw = pw * 0.16;
    const bh = ph * 0.56;
    ctx.strokeRect(px, (h - bh) / 2, bw, bh);
    ctx.strokeRect(px + pw - bw, (h - bh) / 2, bw, bh);

    // Saved passes
    distribution.forEach((d) => {
      const col = d.success ? '#34d399' : '#fb7185';
      const x1 = d.start.x * w;
      const y1 = d.start.y * h;
      const x2 = d.end.x * w;
      const y2 = d.end.y * h;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 2.8;
      if (!d.success) ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      drawArrowHead(ctx, x1, y1, x2, y2, 10, col);
      ctx.beginPath();
      ctx.arc(x1, y1, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    if (dStart) {
      ctx.save();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(dStart.x * w, dStart.y * h, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  useEffect(() => {
    if (sub !== 'distribution') return;
    const sync = () => {
      const c = distCanvasRef.current;
      const b = distBoxRef.current;
      if (!c || !b) return;
      const r = b.getBoundingClientRect();
      c.width = Math.max(320, Math.floor(r.width));
      c.height = Math.max(200, Math.floor(r.height));
      renderDistCanvas();
    };
    sync();
    const obs = new ResizeObserver(sync);
    if (distBoxRef.current) obs.observe(distBoxRef.current);
    return () => obs.disconnect();
  });

  useEffect(() => {
    if (sub === 'distribution') renderDistCanvas();
  }, [distribution, dStart, sub]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDistClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pt: Point = {
      x: Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0.03, Math.min(0.97, (e.clientY - rect.top) / rect.height)),
    };
    if (!dStart) {
      setDStart(pt);
    } else {
      onAddDistribution({
        goalkeeperId: activeGkId,
        method: dMethod,
        success: dSuccess,
        start: dStart,
        end: pt,
      });
      setDStart(null);
    }
  };

  const lanePct = (filterFn: (d: DistributionEntry) => boolean) => {
    const subset = distribution.filter(filterFn);
    if (subset.length === 0) return { total: 0, pct: 0 };
    const ok = subset.filter((d) => d.success).length;
    return { total: subset.length, pct: Math.round((ok / subset.length) * 100) };
  };

  const handleSaveTraining = () => {
    if (!tTitle.trim()) return;
    onAddTraining({
      title: tTitle.trim(),
      date: tDate,
      durationMin: tDuration,
      objective: tObjective,
      load: tLoad,
      linkedDrillIds: tDrills,
      attendeeIds: tAttendees,
      notes: tNotes.trim(),
    });
    setTTitle('');
    setTNotes('');
    setTDrills([]);
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-2">
        {[
          { id: 'penalties' as const, label: UI.lab.penalties[lang], icon: Target },
          { id: 'distribution' as const, label: UI.lab.distribution[lang], icon: Compass },
          { id: 'training' as const, label: UI.lab.training[lang], icon: CalendarDays },
        ].map((item) => {
          const Icon = item.icon;
          const active = sub === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setSub(item.id)}
              className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. PENALTY SCOUTING BANK */}
      {sub === 'penalties' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 xl:col-span-5">
            <h3 className="text-sm font-bold text-white">{T.addPenalty[lang]}</h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder={T.playerName[lang]}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="text"
                value={pTeam}
                onChange={(e) => setPTeam(e.target.value)}
                placeholder={T.team[lang]}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
              <select
                value={pFoot}
                onChange={(e) => setPFoot(e.target.value as 'right' | 'left')}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="right">{T.foot[lang]}: {T.right[lang]}</option>
                <option value="left">{T.foot[lang]}: {T.left[lang]}</option>
              </select>
              <select
                value={pRunUp}
                onChange={(e) => setPRunUp(e.target.value as PenaltyRecord['runUp'])}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="straight">{T.runUp[lang]}: {T.straight[lang]}</option>
                <option value="stutter">{T.runUp[lang]}: {T.stutter[lang]}</option>
                <option value="angled">{T.runUp[lang]}: {T.angled[lang]}</option>
              </select>
              <select
                value={pDive}
                onChange={(e) => setPDive(e.target.value as PenaltyRecord['gkDiveSide'])}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="left">{T.diveSide[lang]}: {T.left[lang]}</option>
                <option value="center">{T.diveSide[lang]}: {T.center[lang]}</option>
                <option value="right">{T.diveSide[lang]}: {T.right[lang]}</option>
              </select>
              <select
                value={pOutcome}
                onChange={(e) => setPOutcome(e.target.value as PenaltyRecord['outcome'])}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="goal">{T.outcome[lang]}: {T.goal[lang]}</option>
                <option value="saved">{T.outcome[lang]}: {T.saved[lang]}</option>
                <option value="missed">{T.outcome[lang]}: {T.missed[lang]}</option>
              </select>
            </div>

            {/* Select Target Zone */}
            <div>
              <div className="rounded-t-lg border-x-4 border-t-4 border-slate-200 bg-emerald-950/60 p-1.5" dir="ltr">
                <div className="grid grid-cols-3 gap-1.5">
                  {ZONES.map((z) => (
                    <button
                      key={z}
                      onClick={() => setPZone(z)}
                      className={`h-10 cursor-pointer rounded-md border text-xs font-bold ${
                        pZone === z
                          ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                          : 'border-white/15 bg-slate-900/40 text-slate-300'
                      }`}
                    >
                      Z{z}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-1.5 rounded-b-sm bg-emerald-600/70" />
            </div>

            <button
              onClick={handleSavePenalty}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              {T.addPenalty[lang]}
            </button>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                {UI.lab.penalties[lang]} ({filteredPenalties.length})
              </h3>
              <input
                type="text"
                value={pFilter}
                onChange={(e) => setPFilter(e.target.value)}
                placeholder={T.filterTeam[lang]}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {/* Penalty Tendency Goal Map */}
            <div className="rounded-t-lg border-x-4 border-t-4 border-slate-200 bg-emerald-950/60 p-2" dir="ltr">
              <div className="grid grid-cols-3 gap-2">
                {ZONES.map((z) => {
                  const list = filteredPenalties.filter((p) => p.zone === z);
                  return (
                    <div
                      key={z}
                      className="flex min-h-[64px] flex-col items-center justify-center rounded-lg border border-white/10 bg-slate-950/40 p-1.5"
                    >
                      <span className="text-[10px] text-slate-400">Z{z}</span>
                      <div className="mt-1 flex flex-wrap justify-center gap-1">
                        {list.map((p) => (
                          <span
                            key={p.id}
                            title={`${p.playerName} (${p.outcome})`}
                            className={`h-3.5 w-3.5 rounded-full border border-white/60 ${
                              p.outcome === 'saved'
                                ? 'bg-emerald-400'
                                : p.outcome === 'goal'
                                ? 'bg-rose-500'
                                : 'bg-amber-400'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="h-1.5 rounded-b-sm bg-emerald-600/70" />

            <div className="max-h-56 space-y-2 overflow-y-auto pe-1">
              {filteredPenalties.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{p.playerName}</span>{' '}
                    <span className="text-slate-400">({p.team})</span>
                    <div className="mt-0.5 flex flex-wrap gap-2 text-[10px] text-slate-400">
                      <span>Z{p.zone}</span>
                      <span>• {p.foot === 'right' ? T.right[lang] : T.left[lang]}</span>
                      <span>• {T[p.runUp][lang]}</span>
                      <span
                        className={`font-bold ${
                          p.outcome === 'saved'
                            ? 'text-emerald-400'
                            : p.outcome === 'goal'
                            ? 'text-rose-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {T[p.outcome][lang]}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => onDeletePenalty(p.id)}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. DISTRIBUTION PITCH MAP */}
      {sub === 'distribution' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['foot_short', T.methodShort[lang]],
                  ['foot_long', T.methodLong[lang]],
                  ['throw', T.methodThrow[lang]],
                  ['drop_kick', T.methodDrop[lang]],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setDMethod(m)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                    dMethod === m
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setDSuccess(true)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                  dSuccess ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-emerald-400'
                }`}
              >
                ✓ {T.success[lang]}
              </button>
              <button
                onClick={() => setDSuccess(false)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                  !dSuccess ? 'bg-rose-500 text-white' : 'bg-slate-800 text-rose-400'
                }`}
              >
                ✕ {T.fail[lang]}
              </button>
              <button
                onClick={onClearDistribution}
                className="cursor-pointer rounded-xl bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
              >
                {T.clearMap[lang]}
              </button>
            </div>
          </div>

          <p className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200">
            {T.distHint[lang]} {dStart ? ' (1/2 ✓)' : '(0/2)'}
          </p>

          <div
            ref={distBoxRef}
            className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-700 bg-emerald-950 shadow-2xl"
          >
            <canvas
              ref={distCanvasRef}
              onPointerDown={handleDistClick}
              className="touch-none-canvas h-full w-full cursor-crosshair"
            />
          </div>

          {/* Wing Accuracy Stats */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: T.leftWing[lang], stat: lanePct((d) => d.end.y < 1 / 3) },
              { label: T.centerLane[lang], stat: lanePct((d) => d.end.y >= 1 / 3 && d.end.y <= 2 / 3) },
              { label: T.rightWing[lang], stat: lanePct((d) => d.end.y > 2 / 3) },
            ].map((lane) => (
              <div
                key={lane.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-center"
              >
                <p className="text-xs font-semibold text-slate-300">{lane.label}</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-400">
                  {lane.stat.pct}%
                </p>
                <p className="text-[11px] text-slate-400">
                  {lane.stat.total} {lang === 'ar' ? 'تمريرة' : lang === 'fr' ? 'passes' : 'passes'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. GK TRAINING SESSION PLANNER */}
      {sub === 'training' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 xl:col-span-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <ClipboardList className="h-4 w-4 text-emerald-400" />
              {UI.lab.training[lang]}
            </h3>
            <input
              type="text"
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              placeholder={T.sessionTitle[lang]}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={tDate}
                onChange={(e) => setTDate(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                value={tDuration}
                onChange={(e) => setTDuration(Number(e.target.value) || 60)}
                placeholder={T.duration[lang]}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
              <select
                value={tObjective}
                onChange={(e) => setTObjective(e.target.value as TrainingSession['objective'])}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="shot_stopping">{lang === 'ar' ? 'التصديات' : lang === 'fr' ? 'Arrêts' : 'Shot Stopping'}</option>
                <option value="crosses">{lang === 'ar' ? 'الكرات العرضية' : lang === 'fr' ? 'Centres & Aérien' : 'Crosses & Aerial'}</option>
                <option value="distribution">{lang === 'ar' ? 'التوزيع والقدم' : lang === 'fr' ? 'Relance' : 'Distribution'}</option>
                <option value="sweeping">{lang === 'ar' ? 'اللعب خلف الدفاع' : lang === 'fr' ? 'Sorties' : 'Sweeping'}</option>
                <option value="physical">{lang === 'ar' ? 'البدني والرشاقة' : lang === 'fr' ? 'Physique / Agilité' : 'Physical / Agility'}</option>
              </select>
              <select
                value={tLoad}
                onChange={(e) => setTLoad(e.target.value as TrainingSession['load'])}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="low">{T.load[lang]}: {T.low[lang]}</option>
                <option value="medium">{T.load[lang]}: {T.medium[lang]}</option>
                <option value="high">{T.load[lang]}: {T.high[lang]}</option>
              </select>
            </div>

            {/* Attendance */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-400">
                {T.attendance[lang]}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {goalkeepers.map((gk) => {
                  const checked = tAttendees.includes(gk.id);
                  return (
                    <button
                      key={gk.id}
                      onClick={() =>
                        setTAttendees((prev) =>
                          prev.includes(gk.id)
                            ? prev.filter((id) => id !== gk.id)
                            : [...prev, gk.id]
                        )
                      }
                      className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        checked
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                          : 'border-slate-700 bg-slate-800 text-slate-400'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      #{gk.number} {gk.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Link Drills */}
            {drills.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-slate-400">
                  {T.drills[lang]}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {drills.map((d) => {
                    const checked = tDrills.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        onClick={() =>
                          setTDrills((prev) =>
                            prev.includes(d.id)
                              ? prev.filter((id) => id !== d.id)
                              : [...prev, d.id]
                          )
                        }
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          checked
                            ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                            : 'border-slate-700 bg-slate-800 text-slate-400'
                        }`}
                      >
                        {d.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <textarea
              value={tNotes}
              onChange={(e) => setTNotes(e.target.value)}
              rows={2}
              placeholder={UI.reports.coachNotes[lang]}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />

            <button
              onClick={handleSaveTraining}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              {T.addSession[lang]}
            </button>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 xl:col-span-7">
            <h3 className="text-sm font-bold text-white">
              {UI.lab.training[lang]} ({trainings.length})
            </h3>
            {trainings.map((tr) => (
              <div
                key={tr.id}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-white">{tr.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className="font-mono text-emerald-400">{tr.date}</span>
                      <span>• {tr.durationMin} {lang === 'ar' ? 'د' : 'min'}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        {T[tr.load][lang]}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-300">
                        {({
                          shot_stopping: { ar: 'التصديات', fr: 'Arrêts', en: 'Shot Stopping' },
                          crosses: { ar: 'الكرات العرضية', fr: 'Centres & Aérien', en: 'Crosses & Aerial' },
                          distribution: { ar: 'التوزيع والقدم', fr: 'Relance', en: 'Distribution' },
                          sweeping: { ar: 'اللعب خلف الدفاع', fr: 'Sorties', en: 'Sweeping' },
                          physical: { ar: 'البدني والرشاقة', fr: 'Physique / Agilité', en: 'Physical / Agility' },
                        } as Record<string, Record<Lang, string>>)[tr.objective]?.[lang] ?? tr.objective}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => onDeleteTraining(tr.id)}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {tr.notes && (
                  <p className="mt-2 text-xs text-slate-300">{tr.notes}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {tr.attendeeIds.map((id) => {
                    const gk = goalkeepers.find((g) => g.id === id);
                    if (!gk) return null;
                    return (
                      <span
                        key={id}
                        className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300"
                      >
                        #{gk.number} {gk.name}
                      </span>
                    );
                  })}
                  {tr.linkedDrillIds.map((did) => {
                    const dr = drills.find((d) => d.id === did);
                    if (!dr) return null;
                    return (
                      <span
                        key={did}
                        className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300"
                      >
                        📋 {dr.name}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
