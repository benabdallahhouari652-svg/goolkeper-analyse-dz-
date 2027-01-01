export type Lang = 'ar' | 'fr' | 'en';

export type TabId = 'live' | 'video' | 'board' | 'lab' | 'reports';

export type EventCategory =
  | 'shot_stopping'
  | 'crosses'
  | 'distribution'
  | 'sweeping'
  | 'set_pieces';

export type Rating = 'positive' | 'neutral' | 'negative';

export type ShotOrigin = 'six_yard' | 'inside_box' | 'outside_box' | 'penalty';

export type HalfPeriod = '1H' | '2H' | 'ET';

export type GoalZone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface Point {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export type DrawTool = 'pen' | 'arrow' | 'dashed' | 'circle' | 'cone' | 'text';

export interface ShapeKeyframe {
  time: number; // video timestamp in seconds
  points: Point[]; // shape points at that time (normalized 0..1)
}

export interface VideoClip {
  id: string;
  title: string;
  startSec: number;
  endSec: number;
  createdAt: number;
}

export interface DrawShape {
  id: string;
  tool: DrawTool;
  color: string;
  width: number;
  points: Point[]; // for pen: polyline, for arrow/dashed/circle: [start, end], for cone: [ball, leftPost, rightPost], for text: [pos]
  text?: string;
  keyframes?: ShapeKeyframe[]; // optional motion tracking keyframes
}

export interface MatchEvent {
  id: string;
  timestamp: number; // seconds from kickoff / video
  half: HalfPeriod;
  goalkeeperId: string;
  category: EventCategory;
  actionKey: string;
  rating: Rating;
  goalZone?: GoalZone;
  shotOrigin?: ShotOrigin;
  note?: string;
  drawings?: DrawShape[];
  createdAt: number;
}

export interface Goalkeeper {
  id: string;
  name: string;
  number: number;
  club: string;
}

export interface MatchInfo {
  title: string;
  opponent: string;
  date: string;
  competition: string;
  preRollSec: number;
  postRollSec: number;
  videoSyncOffsetSec: number; // video_time = event_time + videoSyncOffsetSec
  notes: string;
}

export type TokenType = 'gk' | 'def' | 'att' | 'ball' | 'cone' | 'mannequin';

export interface BoardToken {
  id: string;
  type: TokenType;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  label?: string;
}

export type PitchTemplate = 'penalty_box' | 'half_pitch' | 'full_pitch' | 'goal_front';

export interface SavedDrill {
  id: string;
  name: string;
  template: PitchTemplate;
  tokens: BoardToken[];
  shapes: DrawShape[];
  createdAt: number;
}

export interface SavedMatch {
  id: string;
  info: MatchInfo;
  events: MatchEvent[];
  savedAt: number;
}

// Penalty Scouting Bank
export interface PenaltyRecord {
  id: string;
  playerName: string;
  team: string;
  foot: 'right' | 'left';
  zone: GoalZone;
  gkDiveSide: 'left' | 'center' | 'right';
  outcome: 'goal' | 'saved' | 'missed';
  runUp: 'straight' | 'stutter' | 'angled';
  note?: string;
  createdAt: number;
}

// Distribution Pitch Map
export interface DistributionEntry {
  id: string;
  goalkeeperId: string;
  method: 'foot_short' | 'foot_long' | 'throw' | 'drop_kick';
  success: boolean;
  start: Point; // normalized 0..1 on horizontal pitch (left goal -> right)
  end: Point;
  createdAt: number;
}

// GK Training Session Planner
export interface TrainingSession {
  id: string;
  title: string;
  date: string;
  durationMin: number;
  objective: 'shot_stopping' | 'crosses' | 'distribution' | 'sweeping' | 'physical';
  load: 'low' | 'medium' | 'high';
  linkedDrillIds: string[];
  attendeeIds: string[];
  notes: string;
  createdAt: number;
}


