export type AnimationPreset = 'slanted-sweep' | 'broadcast-slam' | 'cinema-fade';

export type AspectMode = '16:9' | '1:1';

export type BackgroundMode = 'stadium' | 'transparent';

export type BroadcastVisibility = 'in' | 'out';

export type BoardMode = 'fixture-list' | 'knockout-bracket';

export interface MatchFixture {
  id: string;
  time: string;
  teamA: string;
  teamB: string;
}

export interface ByTeam {
  id: string;
  name: string;
}

export interface BracketLabels {
  round1: string;
  quarterFinal: string;
  semiFinal: string;
  winner: string;
}

export interface KnockoutBracket {
  labels: BracketLabels;
  round1: string[]; // 8 teams
  quarterFinals: string[]; // 4 slots
  semiFinals: string[]; // 2 slots
  winner: string; // 1 champion slot
}

export interface BroadcastState {
  boardMode: BoardMode;
  headerTitle: string;
  bannerText: string;
  leftColumnHeader: string;
  rightColumnHeader: string;
  vsLabel: string;
  byTeamsTitle: string;
  showByTeams: boolean;
  matches: MatchFixture[];
  byTeams: ByTeam[];
  bracket: KnockoutBracket;
  visibility: BroadcastVisibility;
  animationPreset: AnimationPreset;
  animationSpeed: number; // 0.6 (fast) to 1.6 (dramatic), default 1
  aspectMode: AspectMode;
  bgMode: BackgroundMode;
  sequenceId: number;
  updatedAt: string;
}
