import React, { useRef, useState } from 'react';
import {
  Archive,
  BarChart2,
  Database,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Printer,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { ACTION_MAP, CATEGORY_LABELS, formatTime, UI } from '../i18n';
import type {
  EventCategory,
  GoalZone,
  Goalkeeper,
  Lang,
  MatchEvent,
  MatchInfo,
  SavedMatch,
} from '../types';

interface ReportsViewProps {
  lang: Lang;
  match: MatchInfo;
  setMatch: (m: MatchInfo) => void;
  events: MatchEvent[];
  goalkeepers: Goalkeeper[];
  archive: SavedMatch[];
  onSaveMatchToArchive: () => void;
  onLoadArchivedMatch: (m: SavedMatch) => void;
  onDeleteArchivedMatch: (id: string) => void;
  onLoadDemo: () => void;
  onClearAll: () => void;
  onImportEvents: (events: MatchEvent[]) => void;
}

const CATEGORIES: EventCategory[] = [
  'shot_stopping',
  'crosses',
  'distribution',
  'sweeping',
  'set_pieces',
];

const ZONES: GoalZone[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function computeStats(list: MatchEvent[]) {
  const saves = list.filter((e) => ACTION_MAP[e.actionKey]?.isSave).length;
  const goals = list.filter((e) => ACTION_MAP[e.actionKey]?.isGoal).length;
  const shots = saves + goals;
  const savePct = shots > 0 ? Math.round((saves / shots) * 100) : 0;

  const distOk = list.filter((e) => ACTION_MAP[e.actionKey]?.isDistSuccess).length;
  const distErr = list.filter((e) => ACTION_MAP[e.actionKey]?.isDistFail).length;
  const distTotal = distOk + distErr;
  const distPct = distTotal > 0 ? Math.round((distOk / distTotal) * 100) : 0;

  const positive = list.filter((e) => e.rating === 'positive').length;
  const positivePct = list.length > 0 ? Math.round((positive / list.length) * 100) : 0;

  return { total: list.length, saves, goals, savePct, distPct, positivePct };
}

export function ReportsView({
  lang,
  match,
  setMatch,
  events,
  goalkeepers,
  archive,
  onSaveMatchToArchive,
  onLoadArchivedMatch,
  onDeleteArchivedMatch,
  onLoadDemo,
  onClearAll,
  onImportEvents,
}: ReportsViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [subTab, setSubTab] = useState<'current' | 'compare'>('current');
  const [includeArchive, setIncludeArchive] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const stats = computeStats(events);

  // Combined events for GK comparison
  const comparisonPool = includeArchive
    ? [...events, ...archive.flatMap((m) => m.events)]
    : events;

  const gkStats = goalkeepers.map((gk) => ({
    gk,
    ...computeStats(comparisonPool.filter((e) => e.goalkeeperId === gk.id)),
  }));

  const handleArchiveSave = () => {
    onSaveMatchToArchive();
    setToast(UI.reports.archivedToast[lang]);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handleExportCsv = () => {
    const header = [
      'Time',
      'Half',
      'Goalkeeper',
      'Category',
      'Action',
      'Rating',
      'Zone',
      'Origin',
      'Note',
    ];
    const rows = events.map((ev) => {
      const gk = goalkeepers.find((g) => g.id === ev.goalkeeperId)?.name ?? '';
      const act = ACTION_MAP[ev.actionKey]?.label[lang] ?? ev.actionKey;
      return [
        formatTime(ev.timestamp),
        ev.half,
        gk,
        CATEGORY_LABELS[ev.category][lang],
        act,
        ev.rating,
        ev.goalZone ?? '',
        ev.shotOrigin ?? '',
        (ev.note ?? '').replace(/"/g, '""'),
      ]
        .map((c) => `"${c}"`)
        .join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `goolkeper-analyse-dz-${match.date}.csv`;
    a.click();
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ match, events, goalkeepers, archive }, null, 2)],
      { type: 'application/json' }
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `goolkeper-analyse-dz-backup-${match.date}.json`;
    a.click();
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.events)) {
          onImportEvents(parsed.events);
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-500/50 bg-slate-900/95 px-4 py-2 text-xs font-bold text-emerald-300 shadow-xl md:bottom-6">
          {toast}
        </div>
      )}

      {/* Header & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 print-card">
        <div>
          <h2 className="text-lg font-extrabold text-white print-text-dark">
            {UI.reports.title[lang]}
          </h2>
          <p className="text-xs text-emerald-400">
            {UI.appName} • {match.title} ({match.date})
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            onClick={handleArchiveSave}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/15 px-3 py-2 text-xs font-bold text-violet-200 hover:bg-violet-500/25"
          >
            <Archive className="h-4 w-4" />
            {UI.reports.saveToArchive[lang]}
          </button>
          <button
            onClick={handleExportCsv}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {UI.reports.exportCsv[lang]}
          </button>
          <button
            onClick={handleExportJson}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
            {UI.reports.exportJson[lang]}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <Upload className="h-4 w-4" />
            {UI.reports.importJson[lang]}
          </button>
          <button
            onClick={() => window.print()}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
          >
            <Printer className="h-4 w-4" />
            {UI.reports.printPdf[lang]}
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="no-print flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab('current')}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === 'current'
              ? 'bg-emerald-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <BarChart2 className="h-4 w-4" />
          {UI.reports.viewCurrent[lang]}
        </button>
        <button
          onClick={() => setSubTab('compare')}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === 'compare'
              ? 'bg-emerald-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Users className="h-4 w-4" />
          {UI.reports.viewCompare[lang]} ({archive.length})
        </button>
      </div>

      {subTab === 'current' ? (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: UI.reports.totalActions[lang], value: stats.total, color: 'text-white' },
              { label: UI.reports.saves[lang], value: stats.saves, color: 'text-emerald-400' },
              { label: UI.reports.goalsConceded[lang], value: stats.goals, color: 'text-rose-400' },
              { label: UI.reports.savePct[lang], value: `${stats.savePct}%`, color: 'text-emerald-300' },
              { label: UI.reports.distPct[lang], value: `${stats.distPct}%`, color: 'text-sky-300' },
              { label: UI.reports.positivePct[lang], value: `${stats.positivePct}%`, color: 'text-amber-300' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-center print-card"
              >
                <p className="text-[11px] font-medium text-slate-400 print-text-muted">
                  {kpi.label}
                </p>
                <p className={`mt-1 text-2xl font-extrabold ${kpi.color} print-text-dark`}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          {/* Goal Heatmap & Category Breakdown */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-6 print-card">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-white print-text-dark">
                  {UI.reports.heatmapTitle[lang]}
                </h3>
                <span className="text-[10px] font-medium text-slate-400">
                  {UI.reports.heatmapLegend[lang]}
                </span>
              </div>

              <div className="rounded-t-lg border-x-4 border-t-4 border-slate-200 bg-emerald-950/60 p-2" dir="ltr">
                <div className="grid grid-cols-3 gap-2">
                  {ZONES.map((z) => {
                    const zEvents = events.filter((e) => e.goalZone === z);
                    const zSaves = zEvents.filter((e) => ACTION_MAP[e.actionKey]?.isSave).length;
                    const zGoals = zEvents.filter((e) => ACTION_MAP[e.actionKey]?.isGoal).length;
                    const bg =
                      zGoals > zSaves
                        ? 'bg-rose-500/35 border-rose-400/60'
                        : zSaves > 0
                        ? 'bg-emerald-500/35 border-emerald-400/60'
                        : 'bg-slate-900/40 border-white/10';
                    return (
                      <div
                        key={z}
                        className={`flex h-20 flex-col items-center justify-center rounded-lg border ${bg}`}
                      >
                        <span className="text-[10px] font-semibold text-slate-300">
                          Z{z}
                        </span>
                        {zSaves > 0 || zGoals > 0 ? (
                          <div className="mt-1 flex items-center gap-2 text-xs font-extrabold">
                            <span className="text-emerald-300">{zSaves}S</span>
                            <span className="text-rose-300">{zGoals}G</span>
                          </div>
                        ) : (
                          <span className="mt-1 text-xs text-slate-500">—</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="h-2 rounded-b-sm bg-emerald-600/70" />
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-6 print-card">
              <h3 className="mb-3 text-sm font-bold text-white print-text-dark">
                {UI.reports.byCategory[lang]}
              </h3>
              <div className="space-y-3">
                {CATEGORIES.map((cat) => {
                  const catEvents = events.filter((e) => e.category === cat);
                  const pct =
                    events.length > 0
                      ? Math.round((catEvents.length / events.length) * 100)
                      : 0;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200 print-text-dark">
                          {CATEGORY_LABELS[cat][lang]}
                        </span>
                        <span className="font-bold text-emerald-400">
                          {catEvents.length} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Match Details & Notes */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 print-card">
            <h3 className="mb-3 text-sm font-bold text-white print-text-dark">
              {UI.reports.matchDetails[lang]}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                value={match.title}
                onChange={(e) => setMatch({ ...match, title: e.target.value })}
                placeholder={UI.reports.matchTitle[lang]}
                className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="text"
                value={match.opponent}
                onChange={(e) => setMatch({ ...match, opponent: e.target.value })}
                placeholder={UI.reports.opponent[lang]}
                className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="text"
                value={match.competition}
                onChange={(e) => setMatch({ ...match, competition: e.target.value })}
                placeholder={UI.reports.competition[lang]}
                className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="date"
                value={match.date}
                onChange={(e) => setMatch({ ...match, date: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <textarea
              value={match.notes}
              onChange={(e) => setMatch({ ...match, notes: e.target.value })}
              rows={3}
              placeholder={UI.reports.coachNotes[lang]}
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />

            <div className="no-print mt-3 flex flex-wrap items-center justify-end gap-2">
              <button
                onClick={onLoadDemo}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-slate-700"
              >
                <Database className="h-3.5 w-3.5" />
                {UI.reports.demoData[lang]}
              </button>
              <button
                onClick={onClearAll}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {UI.reports.clearAll[lang]}
              </button>
            </div>
          </div>
        </>
      ) : (
        /* GK & Multi-Match Comparison Tab */
        <div className="space-y-4">
          {/* Goalkeeper Side-by-Side Comparison */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                {UI.reports.gkComparison[lang]}
              </h3>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={includeArchive}
                  onChange={(e) => setIncludeArchive(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>{UI.reports.includeArchive[lang]}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {gkStats.map((item) => (
                <div
                  key={item.gk.id}
                  className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-sm font-extrabold text-emerald-400 ring-1 ring-emerald-500/40">
                      #{item.gk.number}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">{item.gk.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {item.gk.club} • {item.total} {UI.reports.totalActions[lang]}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div>
                      <div className="mb-1 flex justify-between">
                        <span className="text-slate-300">{UI.reports.savePct[lang]}</span>
                        <span className="font-bold text-emerald-400">
                          {item.savePct}% ({item.saves}S / {item.goals}G)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${item.savePct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between">
                        <span className="text-slate-300">{UI.reports.distPct[lang]}</span>
                        <span className="font-bold text-sky-400">{item.distPct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-sky-500"
                          style={{ width: `${item.distPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between">
                        <span className="text-slate-300">{UI.reports.positivePct[lang]}</span>
                        <span className="font-bold text-amber-400">{item.positivePct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-amber-400"
                          style={{ width: `${item.positivePct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Match Archive Table & Trend */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <h3 className="mb-3 text-sm font-bold text-white">
              {UI.reports.matchArchive[lang]}
            </h3>

            {archive.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                {UI.reports.noArchive[lang]}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-start text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 text-start font-semibold">{UI.reports.matchTitle[lang]}</th>
                      <th className="py-2 text-start font-semibold">{UI.reports.date[lang]}</th>
                      <th className="py-2 text-center font-semibold">{UI.reports.saves[lang]}</th>
                      <th className="py-2 text-center font-semibold">{UI.reports.goalsConceded[lang]}</th>
                      <th className="py-2 text-center font-semibold">{UI.reports.savePct[lang]}</th>
                      <th className="py-2 text-center font-semibold">{UI.reports.distPct[lang]}</th>
                      <th className="py-2 text-center font-semibold">{UI.reports.positivePct[lang]}</th>
                      <th className="py-2 text-end font-semibold"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {archive.map((m) => {
                      const s = computeStats(m.events);
                      return (
                        <tr key={m.id} className="hover:bg-slate-800/40">
                          <td className="py-3 font-bold text-white">
                            {m.info.title}
                            <div className="text-[10px] font-normal text-slate-400">
                              vs {m.info.opponent}
                            </div>
                          </td>
                          <td className="py-3 font-mono text-[11px] text-slate-300">
                            {m.info.date}
                          </td>
                          <td className="py-3 text-center font-bold text-emerald-400">
                            {s.saves}
                          </td>
                          <td className="py-3 text-center font-bold text-rose-400">
                            {s.goals}
                          </td>
                          <td className="py-3 text-center font-bold text-emerald-300">
                            {s.savePct}%
                          </td>
                          <td className="py-3 text-center font-bold text-sky-300">
                            {s.distPct}%
                          </td>
                          <td className="py-3 text-center font-bold text-amber-300">
                            {s.positivePct}%
                          </td>
                          <td className="py-3 text-end">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => onLoadArchivedMatch(m)}
                                className="flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                              >
                                <FolderOpen className="h-3.5 w-3.5" />
                                {UI.reports.loadMatch[lang]}
                              </button>
                              <button
                                onClick={() => onDeleteArchivedMatch(m.id)}
                                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
