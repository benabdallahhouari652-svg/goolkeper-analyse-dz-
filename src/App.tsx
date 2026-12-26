import { useEffect, useState } from 'react';
import { AboutOwnerModal, AlgeriaFlag } from './components/AboutOwnerModal';
import { GkLabView } from './components/GkLabView';
import { Header } from './components/Header';
import { LiveTaggingView } from './components/LiveTaggingView';
import { ReportsView } from './components/ReportsView';
import { TacticalBoardView } from './components/TacticalBoardView';
import { VideoTelestrationView } from './components/VideoTelestrationView';
import { UI } from './i18n';
import type {
  DistributionEntry,
  DrawShape,
  Goalkeeper,
  HalfPeriod,
  Lang,
  MatchEvent,
  MatchInfo,
  PenaltyRecord,
  SavedDrill,
  SavedMatch,
  TabId,
  TrainingSession,
} from './types';
import { createDemoEvents, storage } from './utils/storage';

export function App() {
  const [lang, setLang] = useState<Lang>(() => storage.loadLang());
  const [activeTab, setActiveTab] = useState<TabId>('live');
  const [goalkeepers, setGoalkeepers] = useState<Goalkeeper[]>(() => storage.loadGks());
  const [activeGkId, setActiveGkId] = useState<string>(() => storage.loadGks()[0]?.id ?? 'gk-1');
  const [match, setMatch] = useState<MatchInfo>(() => storage.loadMatch());
  const [events, setEvents] = useState<MatchEvent[]>(() => storage.loadEvents());
  const [drills, setDrills] = useState<SavedDrill[]>(() => storage.loadDrills());
  const [archive, setArchive] = useState<SavedMatch[]>(() => storage.loadArchive());
  const [penalties, setPenalties] = useState<PenaltyRecord[]>(() => storage.loadPenalties());
  const [distribution, setDistribution] = useState<DistributionEntry[]>(() =>
    storage.loadDistribution()
  );
  const [trainings, setTrainings] = useState<TrainingSession[]>(() => storage.loadTrainings());

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [clockSec, setClockSec] = useState(0);
  const [clockRunning, setClockRunning] = useState(false);
  const [half, setHalf] = useState<HalfPeriod>('1H');
  const [showAbout, setShowAbout] = useState(false);

  // Apply language direction dynamically (RTL for Arabic, LTR for French/English)
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    storage.saveLang(lang);
  }, [lang]);

  // Persist data offline-first
  useEffect(() => storage.saveGks(goalkeepers), [goalkeepers]);
  useEffect(() => storage.saveMatch(match), [match]);
  useEffect(() => storage.saveEvents(events), [events]);
  useEffect(() => storage.saveDrills(drills), [drills]);
  useEffect(() => storage.saveArchive(archive), [archive]);
  useEffect(() => storage.savePenalties(penalties), [penalties]);
  useEffect(() => storage.saveDistribution(distribution), [distribution]);
  useEffect(() => storage.saveTrainings(trainings), [trainings]);

  // Live match timer
  useEffect(() => {
    if (!clockRunning) return;
    const id = window.setInterval(() => {
      setClockSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [clockRunning]);

  const handleAddGk = (gk: Omit<Goalkeeper, 'id'>) => {
    const newGk: Goalkeeper = { ...gk, id: `gk-${Date.now()}` };
    setGoalkeepers((prev) => [...prev, newGk]);
    setActiveGkId(newGk.id);
  };

  const handleTagEvent = (ev: Omit<MatchEvent, 'id' | 'createdAt'>) => {
    const created: MatchEvent = {
      ...ev,
      id: `ev-${Date.now()}`,
      createdAt: Date.now(),
    };
    setEvents((prev) => [...prev, created]);
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    if (selectedEventId === id) setSelectedEventId(null);
  };

  const handleOpenEventInVideo = (ev: MatchEvent) => {
    setSelectedEventId(ev.id);
    setActiveTab('video');
  };

  const handleSaveDrawingsToEvent = (eventId: string, drawings: DrawShape[]) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, drawings } : e))
    );
  };

  const handleQuickTagAtTime = (timeSec: number, drawings: DrawShape[]) => {
    const created: MatchEvent = {
      id: `ev-${Date.now()}`,
      timestamp: timeSec,
      half,
      goalkeeperId: activeGkId,
      category: 'shot_stopping',
      actionKey: 'save_hard',
      rating: 'positive',
      drawings,
      createdAt: Date.now(),
    };
    setEvents((prev) => [...prev, created]);
    setSelectedEventId(created.id);
  };

  const handleSaveDrill = (drill: SavedDrill) => {
    setDrills((prev) => [drill, ...prev]);
  };

  const handleDeleteDrill = (id: string) => {
    setDrills((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSaveMatchToArchive = () => {
    const saved: SavedMatch = {
      id: `match-${Date.now()}`,
      info: { ...match },
      events: [...events],
      savedAt: Date.now(),
    };
    setArchive((prev) => [saved, ...prev]);
  };

  const handleLoadArchivedMatch = (m: SavedMatch) => {
    setMatch({ ...m.info });
    setEvents([...m.events]);
    setSelectedEventId(null);
    setActiveTab('live');
  };

  const handleDeleteArchivedMatch = (id: string) => {
    setArchive((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#0b1120] pb-20 text-slate-100 md:pb-8">
      <Header
        lang={lang}
        setLang={setLang}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        eventCount={events.length}
        onOpenAbout={() => setShowAbout(true)}
      />

      <main className="mx-auto max-w-7xl px-4 py-5">
        {activeTab === 'live' && (
          <LiveTaggingView
            lang={lang}
            clockSec={clockSec}
            clockRunning={clockRunning}
            onToggleClock={() => setClockRunning((r) => !r)}
            onResetClock={() => {
              setClockRunning(false);
              setClockSec(0);
            }}
            onAdjustClock={(delta) => setClockSec((s) => Math.max(0, s + delta))}
            half={half}
            setHalf={setHalf}
            goalkeepers={goalkeepers}
            activeGkId={activeGkId}
            setActiveGkId={setActiveGkId}
            onAddGk={handleAddGk}
            events={events}
            onTagEvent={handleTagEvent}
            onDeleteEvent={handleDeleteEvent}
            onOpenEventInVideo={handleOpenEventInVideo}
          />
        )}

        {activeTab === 'video' && (
          <VideoTelestrationView
            lang={lang}
            events={events}
            selectedEventId={selectedEventId}
            setSelectedEventId={setSelectedEventId}
            preRollSec={match.preRollSec}
            setPreRollSec={(sec) => setMatch((m) => ({ ...m, preRollSec: sec }))}
            postRollSec={match.postRollSec}
            setPostRollSec={(sec) => setMatch((m) => ({ ...m, postRollSec: sec }))}
            videoSyncOffsetSec={match.videoSyncOffsetSec ?? 0}
            setVideoSyncOffsetSec={(sec) =>
              setMatch((m) => ({ ...m, videoSyncOffsetSec: sec }))
            }
            onSaveDrawingsToEvent={handleSaveDrawingsToEvent}
            onQuickTagAtTime={handleQuickTagAtTime}
          />
        )}

        {activeTab === 'board' && (
          <TacticalBoardView
            lang={lang}
            drills={drills}
            onSaveDrill={handleSaveDrill}
            onDeleteDrill={handleDeleteDrill}
          />
        )}

        {activeTab === 'lab' && (
          <GkLabView
            lang={lang}
            goalkeepers={goalkeepers}
            activeGkId={activeGkId}
            drills={drills}
            penalties={penalties}
            onAddPenalty={(p) =>
              setPenalties((prev) => [{ ...p, id: `pen-${Date.now()}`, createdAt: Date.now() }, ...prev])
            }
            onDeletePenalty={(id) =>
              setPenalties((prev) => prev.filter((p) => p.id !== id))
            }
            distribution={distribution}
            onAddDistribution={(d) =>
              setDistribution((prev) => [...prev, { ...d, id: `dist-${Date.now()}`, createdAt: Date.now() }])
            }
            onClearDistribution={() => setDistribution([])}
            trainings={trainings}
            onAddTraining={(t) =>
              setTrainings((prev) => [{ ...t, id: `tr-${Date.now()}`, createdAt: Date.now() }, ...prev])
            }
            onDeleteTraining={(id) =>
              setTrainings((prev) => prev.filter((t) => t.id !== id))
            }
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            lang={lang}
            match={match}
            setMatch={setMatch}
            events={events}
            goalkeepers={goalkeepers}
            archive={archive}
            onSaveMatchToArchive={handleSaveMatchToArchive}
            onLoadArchivedMatch={handleLoadArchivedMatch}
            onDeleteArchivedMatch={handleDeleteArchivedMatch}
            onLoadDemo={() => setEvents(createDemoEvents(activeGkId))}
            onClearAll={() => {
              if (window.confirm(lang === 'ar' ? 'هل تريد مسح جميع الأحداث؟' : 'Clear all events?')) {
                setEvents([]);
                setSelectedEventId(null);
              }
            }}
            onImportEvents={(imported) => setEvents(imported)}
          />
        )}
      </main>

      {/* Owner / Project Credit Footer (also shown in printed PDF reports) */}
      <footer className="mx-auto mt-6 max-w-7xl border-t border-slate-800/80 px-4 pt-4 text-center text-[11px] text-slate-400 print-text-muted">
        <p className="flex flex-wrap items-center justify-center gap-1.5 font-semibold text-slate-300 print-text-dark">
          <span>{UI.owner.preparedBy[lang]}:</span>
          <button
            onClick={() => setShowAbout(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-emerald-400 hover:underline print-text-dark"
          >
            <AlgeriaFlag className="h-4.5 w-4.5" />
            <span>
              {UI.owner.name[lang]} ({UI.owner.nameAlt[lang]})
            </span>
          </button>
        </p>
        <p className="mt-0.5 text-[10px] text-slate-500 print-text-muted">
          {UI.owner.role[lang]} • WhatsApp:{' '}
          <a
            href={UI.owner.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="font-mono font-bold text-emerald-400 hover:underline print-text-dark"
          >
            {UI.owner.whatsappDisplay}
          </a>{' '}
          • © 2026 {UI.appName}
        </p>
      </footer>

      {showAbout && (
        <AboutOwnerModal lang={lang} onClose={() => setShowAbout(false)} />
      )}
    </div>
  );
}

export default App;
