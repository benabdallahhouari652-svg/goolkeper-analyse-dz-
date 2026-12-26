import {
  Activity,
  BarChart3,
  FlaskConical,
  Globe,
  Info,
  LayoutGrid,
  Shield,
  Video,
} from 'lucide-react';
import { UI } from '../i18n';
import type { Lang, TabId } from '../types';

interface HeaderProps {
  lang: Lang;
  setLang: (l: Lang) => void;
  activeTab: TabId;
  setActiveTab: (t: TabId) => void;
  eventCount: number;
  onOpenAbout: () => void;
}

const LANGS: { id: Lang; label: string }[] = [
  { id: 'ar', label: 'AR' },
  { id: 'fr', label: 'FR' },
  { id: 'en', label: 'EN' },
];

export function Header({
  lang,
  setLang,
  activeTab,
  setActiveTab,
  eventCount,
  onOpenAbout,
}: HeaderProps) {
  const navItems: { id: TabId; label: string; icon: typeof Activity }[] = [
    { id: 'live', label: UI.tabs.live[lang], icon: Activity },
    { id: 'video', label: UI.tabs.video[lang], icon: Video },
    { id: 'board', label: UI.tabs.board[lang], icon: LayoutGrid },
    { id: 'lab', label: UI.tabs.lab[lang], icon: FlaskConical },
    { id: 'reports', label: UI.tabs.reports[lang], icon: BarChart3 },
  ];

  return (
    <>
      <header className="no-print sticky top-0 z-40 border-b border-slate-800/90 bg-[#0b1120]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-950/50">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight text-white sm:text-base">
                {UI.appName}
              </h1>
              <p className="text-[11px] font-medium text-emerald-400">
                {UI.subtitle[lang]}
              </p>
            </div>
          </div>

          {/* Desktop / Tablet Nav */}
          <nav className="hidden items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/30'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.id === 'live' && eventCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-slate-950/20 text-slate-950'
                          : 'bg-slate-800 text-emerald-400'
                      }`}
                    >
                      {eventCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Language Switcher & About */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
              <Globe className="mx-1 hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              {LANGS.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setLang(l.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    lang === l.id
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <button
              onClick={onOpenAbout}
              title={UI.owner.buttonLabel[lang]}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 p-2 text-emerald-400 transition hover:border-emerald-500/40 hover:bg-emerald-500/10"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-[#0b1120]/95 px-2 py-2 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
