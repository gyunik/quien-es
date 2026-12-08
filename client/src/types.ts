export interface PlayerInfo {
  id: string;
  name: string;
  isHost: boolean;
  score: number;
  lastRoundDelta: number;
  connected: boolean;
  colorIndex: number;
}

export interface AttemptEntry {
  id: string;
  playerId: string;
  playerName: string;
  type: 'guess' | 'pass';
  text: string;
  correct: boolean | null;
  points?: number;
}

export interface RevealedCharacter {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  difficulty: string;
  funFact: string;
}

export interface RoundResult {
  winnerId: string | null;
  winnerName: string | null;
  pointsAwarded: number;
  clueUsed: number;
  openTilesCount: number;
  character: RevealedCharacter;
}

export interface RoomConfig {
  category: string;
  difficulty: string;
  rounds: number;
}

export interface RoomState {
  code: string;
  status: 'lobby' | 'playing' | 'round_end' | 'finished';
  config: RoomConfig;
  players: PlayerInfo[];
  currentRound: number;
  totalRounds: number;
  currentTurnPlayerId: string | null;
  clueIndex: number;
  revealedClues: string[];
  pointsInPlay: number;
  openTiles: boolean[];
  roundCategory: string;
  roundDifficulty: string;
  imageUrl: string | null;
  attempts: AttemptEntry[];
  roundResult: RoundResult | null;
  categories: string[];
  difficulties: string[];
  roundOptions: number[];
}

export const PLAYER_AVATAR_STYLES = [
  'bg-accent-indigo text-on-accent-indigo',
  'bg-accent-pink text-on-accent-pink',
  'bg-accent-teal text-on-accent-teal',
  'bg-accent-amber text-on-accent-amber',
];

export const CATEGORY_ICONS: Record<string, string> = {
  Todas: 'apps',
  Historia: 'history_edu',
  Música: 'music_note',
  Arte: 'palette',
  Fútbol: 'sports_soccer',
  'Fórmula 1': 'sports_motorsports',
};
