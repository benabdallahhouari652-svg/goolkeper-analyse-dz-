import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MinusCircle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  Video,
  XCircle,
} from 'lucide-react';
import {
  ACTION_MAP,
  ACTIONS,
  CATEGORY_LABELS,
  formatTime,
  ORIGIN_LABELS,
  UI,
} from '../i18n';
import type {
  EventCategory,
  GoalZone,
  Goalkeeper,
  HalfPeriod,
  Lang,
  MatchEvent,
  Rating,
  ShotOrigin,
} from '../types';

interface LiveTaggingViewProps {
  lang: Lang;
  clockSec: number;
  clockRunning: boolean;
  onToggleClock: () => void;
  onResetClock: () => void;
  onAdjustClock: (delta: number) => void;
  half: HalfPeriod;
  setHalf: (h: HalfPeriod) => void;
  goalkeepers: Goalkeeper[];
  activeGkId: string;
  setActiveGkId: (id: string) => void;
  onAddGk: (gk: Omit<Goalkeeper, 'id'>) => void;
  events: MatchEvent[];
  onTagEvent: (ev: Omit<MatchEvent, 'id' | 'createdAt'>) => void;
  onDeleteEvent: (id: string) => void;
  onOpenEventInVideo: (event: MatchEvent) => void;
}

const CATEGORIES: EventCategory[] = [
  'shot_stopping',
  'crosses',
  'distribution',
  'sweeping',
  'set_pieces',
];

const ZONES: GoalZone[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const ORIGINS: ShotOrigin[] = ['six_yard', 'inside_box', 'outside_box', 'penalty'];

export function LiveTaggingView({
  lang,
  clockSec,
  clockRunning,
  onToggleClock,
  onResetClock,
  onAdjustClock,
  half,
  setHalf,
  goalkeepers,
  activeGkId,
  setActiveGkId,
  onAddGk,
  events,
  onTagEvent,
  onDeleteEvent,
  onOpenEventInVideo,
}: LiveTaggingViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<EventCategory>('shot_stopping');
  const [ratingOverride, setRatingOverride] = useState<Rating | null>(null);
  const [selectedZone, setSelectedZone] = useState<GoalZone | undefined>(undefined);
  const [selectedOrigin, setSelectedOrigin] = useState<ShotOrigin | undefined>(undefined);
  const [note, setNote] = useState('');
  const [timelineFilter, setTimelineFilter] = useState<EventCategory | 'all'>('all');
  const [toast, setToast] = useState<string | null>(null);
  const [showAddGk, setShowAddGk] = useState(false);
  const [newGkName, setNewGkName] = useState('');
  const [newGkNumber, setNewGkNumber] = useState('22');
  const [newGkClub, setNewGkClub] = useState('');

  const visibleActions = ACTIONS.filter((a) => a.category === selectedCategory);
  const filteredEvents =
    timelineFilter === 'all'
      ? events
      : events.filter((e) => e.category === timelineFilter);

  const handleTag = (actionKey: string, defaultRating: Rating, category: EventCategory) => {
    onTagEvent({
      timestamp: clockSec,
      half,
      goalkeeperId: activeGkId,
      category,
      actionKey,
      rating: ratingOverride ?? defaultRating,
      goalZone: selectedZone,
      shotOrigin: selectedOrigin,
      note: note.trim() || undefined,
    });
    setNote('');
    setRatingOverride(null);
    setSelectedZone(undefined);
    setToast(`${UI.live.taggedToast[lang]} • ${formatTime(clockSec)}`);
    window.setTimeout(() => setToast(null), 2000);
  };

  // Keyboard shortcuts: 1-6 quick tag current category actions, Space toggle clock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        onToggleClock();
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 6 && visibleActions[num - 1]) {
        const act = visibleActions[num - 1];
        handleTag(act.key, act.defaultRating, act.category);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleSaveGk = () => {
    if (!newGkName.trim()) return;
    onAddGk({
      name: newGkName.trim(),
      number: Number(newGkNumber) || 1,
      club: newGkClub.trim() || 'GK Analyse DZ',
    });
    setNewGkName('');
    setNewGkNumber('22');
    setNewGkClub('');
    setShowAddGk(false);
  };

  const ratingBadge = (rating: Rating) => {
    if (rating === 'positive')
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    if (rating === 'negative')
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  };

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-500/50 bg-slate-900/95 px-4 py-2 text-xs font-bold text-emerald-300 shadow-xl md:bottom-6">
          {toast}
        </div>
      )}

      {/* Top Row: Match Clock & Active Goalkeeper */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Match Clock Card */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-7">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-slate-400">
                {UI.live.matchClock[lang]}
              </span>
              <span className="font-mono text-3xl font-extrabold tracking-wider text-white sm:text-4xl">
                {formatTime(clockSec)}
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
              {(['1H', '2H', 'ET'] as HalfPeriod[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setHalf(p)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    half === p
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onToggleClock}
              className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                clockRunning
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              }`}
            >
              {clockRunning ? (
                <>
                  <Pause className="h-4 w-4" />
                  {UI.live.pause[lang]}
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {UI.live.start[lang]}
                </>
              )}
            </button>
            <button
              dir="ltr"
              onClick={() => onAdjustClock(-10)}
              className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              -10s
            </button>
            <button
              dir="ltr"
              onClick={() => onAdjustClock(10)}
              className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              +10s
            </button>
            <button
              onClick={onResetClock}
              title={UI.live.reset[lang]}
              className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active Goalkeeper Card */}
        <div className="flex flex-col justify-center gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-400">
              {UI.live.activeGk[lang]}
            </span>
            <button
              onClick={() => setShowAddGk((v) => !v)}
              className="flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-slate-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {UI.live.addGk[lang]}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {goalkeepers.map((gk) => {
              const active = gk.id === activeGkId;
              return (
                <button
                  key={gk.id}
                  onClick={() => setActiveGkId(gk.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-950/70 text-[11px] font-extrabold text-emerald-400">
                    {gk.number}
                  </span>
                  <span>{gk.name}</span>
                </button>
              );
            })}
          </div>

          {showAddGk && (
            <div className="mt-1 grid grid-cols-1 gap-2 rounded-xl border border-slate-700 bg-slate-950/70 p-3 sm:grid-cols-3">
              <input
                type="text"
                value={newGkName}
                onChange={(e) => setNewGkName(e.target.value)}
                placeholder={UI.live.gkName[lang]}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none sm:col-span-2"
              />
              <input
                type="number"
                value={newGkNumber}
                onChange={(e) => setNewGkNumber(e.target.value)}
                placeholder={UI.live.gkNumber[lang]}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="text"
                value={newGkClub}
                onChange={(e) => setNewGkClub(e.target.value)}
                placeholder={UI.live.gkClub[lang]}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none sm:col-span-2"
              />
              <div className="flex gap-1.5">
                <button
                  onClick={handleSaveGk}
                  className="flex-1 cursor-pointer rounded-lg bg-emerald-500 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  {UI.live.save[lang]}
                </button>
                <button
                  onClick={() => setShowAddGk(false)}
                  className="cursor-pointer rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300"
                >
                  {UI.live.cancel[lang]}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Workspace: Tagging Pad + Goal Map + Timeline */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Tagging Pad & Goal Map */}
        <div className="space-y-4 xl:col-span-7">
          {/* Categories */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition ${
                    selectedCategory === cat
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-slate-700/80 bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {CATEGORY_LABELS[cat][lang]}
                </button>
              ))}
            </div>

            <p className="mb-3 text-[11px] font-medium text-slate-400">
              {UI.live.tapToTag[lang]}
            </p>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {visibleActions.map((act) => {
                const style =
                  act.defaultRating === 'positive'
                    ? 'border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-100'
                    : act.defaultRating === 'negative'
                    ? 'border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-100'
                    : 'border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-100';
                return (
                  <button
                    key={act.key}
                    onClick={() => handleTag(act.key, act.defaultRating, act.category)}
                    className={`flex min-h-[60px] cursor-pointer flex-col items-center justify-center rounded-xl border p-3 text-center text-xs font-bold transition active:scale-95 ${style}`}
                  >
                    <span>{act.label[lang]}</span>
                  </button>
                );
              })}
            </div>

            {/* Rating Override + Note */}
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-800 pt-3 sm:grid-cols-12">
              <div className="flex items-center gap-1.5 sm:col-span-6">
                <span className="text-[11px] font-medium text-slate-400">
                  {UI.live.rating[lang]}:
                </span>
                <button
                  onClick={() =>
                    setRatingOverride(ratingOverride === 'positive' ? null : 'positive')
                  }
                  className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                    ratingOverride === 'positive'
                      ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-emerald-400'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />+
                </button>
                <button
                  onClick={() =>
                    setRatingOverride(ratingOverride === 'neutral' ? null : 'neutral')
                  }
                  className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                    ratingOverride === 'neutral'
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-amber-400'
                  }`}
                >
                  <MinusCircle className="h-3.5 w-3.5" />=
                </button>
                <button
                  onClick={() =>
                    setRatingOverride(ratingOverride === 'negative' ? null : 'negative')
                  }
                  className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                    ratingOverride === 'negative'
                      ? 'border-rose-400 bg-rose-500 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-rose-400'
                  }`}
                >
                  <XCircle className="h-3.5 w-3.5" />-
                </button>
              </div>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={UI.live.quickNote[lang]}
                className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none sm:col-span-6"
              />
            </div>
          </div>

          {/* Interactive Goal Mouth Map & Shot Origin */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">
                  {UI.live.goalMap[lang]}
                </span>
                {selectedZone && (
                  <button
                    onClick={() => setSelectedZone(undefined)}
                    className="cursor-pointer text-[11px] font-semibold text-rose-400 hover:underline"
                  >
                    {UI.live.clearZone[lang]}
                  </button>
                )}
              </div>

              {/* Goal frame 3x3 */}
              <div className="rounded-t-lg border-x-4 border-t-4 border-slate-200 bg-emerald-950/50 p-1.5" dir="ltr">
                <div className="grid grid-cols-3 gap-1.5">
                  {ZONES.map((z) => {
                    const active = selectedZone === z;
                    return (
                      <button
                        key={z}
                        onClick={() => setSelectedZone(active ? undefined : z)}
                        className={`flex h-12 cursor-pointer items-center justify-center rounded-md border text-xs font-bold transition ${
                          active
                            ? 'border-emerald-300 bg-emerald-500 text-slate-950 shadow-inner'
                            : 'border-white/15 bg-slate-900/40 text-slate-300 hover:bg-emerald-500/20'
                        }`}
                      >
                        {z}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="h-1.5 rounded-b-sm bg-emerald-600/70" />
            </div>

            <div className="flex flex-col justify-between sm:col-span-5">
              <div>
                <span className="mb-2 block text-xs font-bold text-slate-200">
                  {UI.live.shotOrigin[lang]}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {ORIGINS.map((o) => {
                    const active = selectedOrigin === o;
                    return (
                      <button
                        key={o}
                        onClick={() => setSelectedOrigin(active ? undefined : o)}
                        className={`cursor-pointer rounded-xl border px-2 py-2.5 text-[11px] font-semibold transition ${
                          active
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {ORIGIN_LABELS[o][lang]}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-[11px] text-slate-400">
                <Plus className="mb-0.5 inline h-3 w-3 text-emerald-400" />{' '}
                {selectedZone ? `Zone ${selectedZone}` : '—'} •{' '}
                {selectedOrigin ? ORIGIN_LABELS[selectedOrigin][lang] : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Live Event Timeline */}
        <div className="flex max-h-[600px] flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-4 xl:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">
              {UI.live.timeline[lang]}{' '}
              <span className="text-xs font-semibold text-emerald-400">
                ({filteredEvents.length})
              </span>
            </h2>
            <select
              value={timelineFilter}
              onChange={(e) => setTimelineFilter(e.target.value as EventCategory | 'all')}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">{UI.live.allEvents[lang]}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c][lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pe-1">
            {filteredEvents.length === 0 ? (
              <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-700 text-xs text-slate-400">
                {UI.live.noEvents[lang]}
              </div>
            ) : (
              [...filteredEvents]
                .sort((a, b) => b.timestamp - a.timestamp || b.createdAt - a.createdAt)
                .map((ev) => {
                  const def = ACTION_MAP[ev.actionKey];
                  const gk = goalkeepers.find((g) => g.id === ev.goalkeeperId);
                  return (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 transition hover:border-slate-700"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-400">
                              {formatTime(ev.timestamp)}
                            </span>
                            <span className="rounded-md bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                              {ev.half}
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${ratingBadge(
                                ev.rating
                              )}`}
                            >
                              {def ? def.label[lang] : ev.actionKey}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                            {gk && (
                              <span>
                                #{gk.number} {gk.name}
                              </span>
                            )}
                            {ev.goalZone && (
                              <span className="text-sky-300">• Z{ev.goalZone}</span>
                            )}
                            {ev.shotOrigin && (
                              <span>• {ORIGIN_LABELS[ev.shotOrigin][lang]}</span>
                            )}
                            {ev.drawings && ev.drawings.length > 0 && (
                              <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-violet-300">
                                {UI.video.hasDrawing[lang]} ({ev.drawings.length})
                              </span>
                            )}
                          </div>
                          {ev.note && (
                            <p className="text-[11px] text-slate-300">{ev.note}</p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            onClick={() => onOpenEventInVideo(ev)}
                            title={UI.live.drawOnVideo[lang]}
                            className="cursor-pointer rounded-lg bg-slate-800 p-1.5 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950"
                          >
                            <Video className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteEvent(ev.id)}
                            className="cursor-pointer rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
