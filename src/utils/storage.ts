import type { Goalkeeper, Lang, MatchEvent, MatchInfo, SavedDrill, SavedMatch } from '../types';

const KEYS = {
  lang: 'gk_dz_lang',
  events: 'gk_dz_events',
  gks: 'gk_dz_gks',
  match: 'gk_dz_match',
  drills: 'gk_dz_drills',
  archive: 'gk_dz_archive',
};

export const DEFAULT_GKS: Goalkeeper[] = [
  { id: 'gk-1', name: 'ياسين بن علي', number: 1, club: 'GK Analyse DZ' },
  { id: 'gk-2', name: 'أمين بوزيد', number: 16, club: 'GK Analyse DZ' },
];

export const DEFAULT_MATCH: MatchInfo = {
  title: 'مباراة ودية - تحليل الحراس',
  opponent: 'FC Atlas',
  date: new Date().toISOString().slice(0, 10),
  competition: 'Ligue 1 / Training',
  preRollSec: 4,
  postRollSec: 4,
  notes: '',
};

export function createDemoEvents(gkId: string): MatchEvent[] {
  const now = Date.now();
  return [
    {
      id: 'ev-demo-1',
      timestamp: 45,
      half: '1H',
      goalkeeperId: gkId,
      category: 'shot_stopping',
      actionKey: 'save_hard',
      rating: 'positive',
      goalZone: 3,
      shotOrigin: 'outside_box',
      note: 'ارتماء ممتاز على الزاوية العليا اليمنى',
      drawings: [
        {
          id: 'sh-demo-1',
          tool: 'cone',
          color: '#10b981',
          width: 3,
          points: [
            { x: 0.52, y: 0.72 },
            { x: 0.36, y: 0.25 },
            { x: 0.64, y: 0.25 },
          ],
        },
        {
          id: 'sh-demo-2',
          tool: 'arrow',
          color: '#facc15',
          width: 4,
          points: [
            { x: 0.52, y: 0.72 },
            { x: 0.62, y: 0.29 },
          ],
        },
      ],
      createdAt: now - 500000,
    },
    {
      id: 'ev-demo-2',
      timestamp: 128,
      half: '1H',
      goalkeeperId: gkId,
      category: 'crosses',
      actionKey: 'cross_claim',
      rating: 'positive',
      note: 'خروج واثق لإمساك كرة عرضية من اليسار',
      createdAt: now - 400000,
    },
    {
      id: 'ev-demo-3',
      timestamp: 215,
      half: '1H',
      goalkeeperId: gkId,
      category: 'distribution',
      actionKey: 'dist_long_ok',
      rating: 'positive',
      note: 'تمريرة طويلة دقيقة نحو الجناح الأيمن',
      createdAt: now - 300000,
    },
    {
      id: 'ev-demo-4',
      timestamp: 304,
      half: '1H',
      goalkeeperId: gkId,
      category: 'shot_stopping',
      actionKey: 'goal_gk_error',
      rating: 'negative',
      goalZone: 7,
      shotOrigin: 'inside_box',
      note: 'تغطية القائم القريب كانت مفتوحة',
      createdAt: now - 200000,
    },
    {
      id: 'ev-demo-5',
      timestamp: 410,
      half: '2H',
      goalkeeperId: gkId,
      category: 'sweeping',
      actionKey: 'sweep_ok',
      rating: 'positive',
      note: 'خروج مثالي لتغطية الكرة البينية خلف الدفاع',
      createdAt: now - 150000,
    },
    {
      id: 'ev-demo-6',
      timestamp: 512,
      half: '2H',
      goalkeeperId: gkId,
      category: 'shot_stopping',
      actionKey: 'save_1v1',
      rating: 'positive',
      goalZone: 8,
      shotOrigin: 'six_yard',
      note: 'تضييق زاوية مثالي في الانفراد',
      createdAt: now - 100000,
    },
    {
      id: 'ev-demo-7',
      timestamp: 580,
      half: '2H',
      goalkeeperId: gkId,
      category: 'distribution',
      actionKey: 'dist_short_err',
      rating: 'negative',
      note: 'تمريرة محفوفة بالمخاطر تحت الضغط',
      createdAt: now - 50000,
    },
    {
      id: 'ev-demo-8',
      timestamp: 645,
      half: '2H',
      goalkeeperId: gkId,
      category: 'set_pieces',
      actionKey: 'sp_penalty_save',
      rating: 'positive',
      goalZone: 9,
      shotOrigin: 'penalty',
      note: 'قراءة ممتازة لاتجاه تسديد ركلة الجزاء',
      createdAt: now - 10000,
    },
  ];
}

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export const storage = {
  loadLang: (): Lang => loadJSON<Lang>(KEYS.lang, 'ar'),
  saveLang: (v: Lang) => saveJSON(KEYS.lang, v),
  loadGks: (): Goalkeeper[] => loadJSON<Goalkeeper[]>(KEYS.gks, DEFAULT_GKS),
  saveGks: (v: Goalkeeper[]) => saveJSON(KEYS.gks, v),
  loadMatch: (): MatchInfo => loadJSON<MatchInfo>(KEYS.match, DEFAULT_MATCH),
  saveMatch: (v: MatchInfo) => saveJSON(KEYS.match, v),
  loadEvents: (): MatchEvent[] => {
    const existing = loadJSON<MatchEvent[] | null>(KEYS.events, null);
    if (existing === null) {
      return createDemoEvents(DEFAULT_GKS[0].id);
    }
    return existing;
  },
  saveEvents: (v: MatchEvent[]) => saveJSON(KEYS.events, v),
  loadDrills: (): SavedDrill[] => loadJSON<SavedDrill[]>(KEYS.drills, []),
  saveDrills: (v: SavedDrill[]) => saveJSON(KEYS.drills, v),
  loadArchive: (): SavedMatch[] => {
    const existing = loadJSON<SavedMatch[] | null>(KEYS.archive, null);
    if (existing !== null) return existing;
    return createDemoArchive();
  },
  saveArchive: (v: SavedMatch[]) => saveJSON(KEYS.archive, v),
};

export function createDemoArchive(): SavedMatch[] {
  const now = Date.now();
  return [
    {
      id: 'match-demo-1',
      info: {
        title: 'الجولة 12 - ضد وفاق سطيف',
        opponent: 'ES Setif',
        date: '2026-12-10',
        competition: 'Ligue 1 Mobilis',
        preRollSec: 4,
        postRollSec: 4,
        notes: 'أداء ممتاز في العرضيات والتصديات القريبة',
      },
      events: [
        { id: 'am1-1', timestamp: 120, half: '1H', goalkeeperId: 'gk-1', category: 'shot_stopping', actionKey: 'save_hard', rating: 'positive', goalZone: 1, shotOrigin: 'outside_box', createdAt: now - 900000 },
        { id: 'am1-2', timestamp: 240, half: '1H', goalkeeperId: 'gk-1', category: 'shot_stopping', actionKey: 'save_easy', rating: 'positive', goalZone: 5, shotOrigin: 'inside_box', createdAt: now - 890000 },
        { id: 'am1-3', timestamp: 480, half: '1H', goalkeeperId: 'gk-1', category: 'distribution', actionKey: 'dist_short_ok', rating: 'positive', createdAt: now - 880000 },
        { id: 'am1-4', timestamp: 710, half: '2H', goalkeeperId: 'gk-1', category: 'shot_stopping', actionKey: 'goal_unstoppable', rating: 'neutral', goalZone: 9, shotOrigin: 'inside_box', createdAt: now - 870000 },
        { id: 'am1-5', timestamp: 890, half: '2H', goalkeeperId: 'gk-1', category: 'sweeping', actionKey: 'sweep_ok', rating: 'positive', createdAt: now - 860000 },
      ],
      savedAt: now - 86400000 * 16,
    },
    {
      id: 'match-demo-2',
      info: {
        title: 'الجولة 13 - ضد مولودية الجزائر',
        opponent: 'MC Alger',
        date: '2026-12-18',
        competition: 'Ligue 1 Mobilis',
        preRollSec: 4,
        postRollSec: 4,
        notes: 'حضور قوي لأمين بوزيد في اللعب بالقدم',
      },
      events: [
        { id: 'am2-1', timestamp: 95, half: '1H', goalkeeperId: 'gk-2', category: 'shot_stopping', actionKey: 'save_1v1', rating: 'positive', goalZone: 4, shotOrigin: 'six_yard', createdAt: now - 700000 },
        { id: 'am2-2', timestamp: 310, half: '1H', goalkeeperId: 'gk-2', category: 'distribution', actionKey: 'dist_long_ok', rating: 'positive', createdAt: now - 690000 },
        { id: 'am2-3', timestamp: 420, half: '1H', goalkeeperId: 'gk-2', category: 'distribution', actionKey: 'dist_short_ok', rating: 'positive', createdAt: now - 680000 },
        { id: 'am2-4', timestamp: 650, half: '2H', goalkeeperId: 'gk-2', category: 'shot_stopping', actionKey: 'save_hard', rating: 'positive', goalZone: 3, shotOrigin: 'outside_box', createdAt: now - 670000 },
        { id: 'am2-5', timestamp: 780, half: '2H', goalkeeperId: 'gk-2', category: 'crosses', actionKey: 'cross_missed', rating: 'negative', createdAt: now - 660000 },
        { id: 'am2-6', timestamp: 910, half: '2H', goalkeeperId: 'gk-2', category: 'shot_stopping', actionKey: 'goal_gk_error', rating: 'negative', goalZone: 7, shotOrigin: 'inside_box', createdAt: now - 650000 },
      ],
      savedAt: now - 86400000 * 8,
    },
  ];
}

