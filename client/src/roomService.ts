import {
  get,
  onDisconnect,
  onValue,
  ref,
  remove,
  runTransaction,
  set,
  Unsubscribe,
} from 'firebase/database';
import {
  CATEGORIES,
  CHARACTERS,
  Character,
  DIFFICULTIES,
  ROUND_OPTIONS,
} from './characters';
import { getDb, isFirebaseConfigured } from './firebase';
import { fetchCharacterImageUrl } from './imageLoader';
import { isGuessMatch } from './matcher';
import { AttemptEntry, PlayerInfo, RoomConfig, RoomState, RoundResult } from './types';

interface StoredPlayer extends PlayerInfo {
  joinedAt: number;
}

interface StoredRoom {
  code: string;
  status: 'lobby' | 'playing' | 'round_end' | 'finished';
  config: RoomConfig;
  players?: Record<string, StoredPlayer>;
  deckIds?: string[];
  usedHistory?: string[];
  currentRound: number;
  currentCharacterId?: string | null;
  currentTurnPlayerId?: string | null;
  clueIndex: number;
  pointsInPlay: number;
  openTiles?: boolean[];
  actedThisClue?: string[];
  attempts?: AttemptEntry[];
  roundResult?: RoundResult | null;
  matchSeed: number;
  createdAt: number;
}

const CLIENT_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `player-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const GLOBAL_HISTORY_KEY = 'quienes_recent_global_history';
const MAX_GLOBAL_HISTORY = 50;

export function getMyId(): string {
  return CLIENT_ID;
}

function getRecentGlobalHistory(): string[] {
  try {
    const raw = localStorage.getItem(GLOBAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function recordGlobalCharacterUsed(charId?: string): void {
  if (!charId) return;
  try {
    const history = getRecentGlobalHistory().filter((id) => id !== charId);
    history.push(charId);
    if (history.length > MAX_GLOBAL_HISTORY) {
      history.splice(0, history.length - MAX_GLOBAL_HISTORY);
    }
    localStorage.setItem(GLOBAL_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage errors
  }
}

function toArray<T>(val: T[] | Record<string, T> | null | undefined): T[] {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  return Object.values(val);
}

function getSortedPlayers(playersMap?: Record<string, StoredPlayer>): StoredPlayer[] {
  if (!playersMap) return [];
  return Object.values(playersMap).sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0));
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function partitionByFreshness(
  pool: Character[],
  roomUsedOrder: string[],
  globalUsedOrder: string[]
) {
  const roomIndex = new Map(roomUsedOrder.map((id, i) => [id, i]));
  const globalIndex = new Map(globalUsedOrder.map((id, i) => [id, i]));

  const unseenInRoom = shuffle(pool.filter((c) => !roomIndex.has(c.id)));
  const freshBoth = unseenInRoom.filter((c) => !globalIndex.has(c.id));
  const seenGlobally = unseenInRoom
    .filter((c) => globalIndex.has(c.id))
    .sort((a, b) => (globalIndex.get(a.id) ?? 0) - (globalIndex.get(b.id) ?? 0));

  const seenInRoom = shuffle(pool.filter((c) => roomIndex.has(c.id))).sort(
    (a, b) => (roomIndex.get(a.id) ?? 0) - (roomIndex.get(b.id) ?? 0)
  );

  return {
    unseen: [...freshBoth, ...seenGlobally],
    seen: seenInRoom,
  };
}

function pickMatchDeckIds(
  category: string,
  difficulty: string,
  count: number,
  roomUsedOrder: string[] = []
): string[] {
  const globalUsed = getRecentGlobalHistory();
  const exactPool = CHARACTERS.filter(
    (c) => (category === 'Todas' || c.category === category) && c.difficulty === difficulty
  );
  const sameCategoryPool = CHARACTERS.filter(
    (c) => (category === 'Todas' || c.category === category) && c.difficulty !== difficulty
  );
  const restPool =
    category === 'Todas' ? [] : CHARACTERS.filter((c) => c.category !== category);

  const exact = partitionByFreshness(exactPool, roomUsedOrder, globalUsed);
  const sameCategory = partitionByFreshness(sameCategoryPool, roomUsedOrder, globalUsed);
  const rest = partitionByFreshness(restPool, roomUsedOrder, globalUsed);

  const combined = [
    ...exact.unseen,
    ...sameCategory.unseen,
    ...exact.seen,
    ...sameCategory.seen,
    ...rest.unseen,
    ...rest.seen,
  ];
  return combined.slice(0, Math.min(count, combined.length)).map((c) => c.id);
}

function openMoreTiles(openTiles: boolean[], amount: number): boolean[] {
  const next = [...openTiles];
  const closedIndices: number[] = [];
  for (let i = 0; i < next.length; i++) {
    if (!next[i]) closedIndices.push(i);
  }
  const picked = shuffle(closedIndices).slice(0, amount);
  for (const idx of picked) {
    next[idx] = true;
  }
  return next;
}

function getNextPlayerId(players: StoredPlayer[], currentId: string | null | undefined): string | null {
  const active = players.filter((p) => p.connected);
  if (active.length === 0) return null;
  const idx = players.findIndex((p) => p.id === currentId);
  if (idx === -1) return active[0].id;
  for (let offset = 1; offset <= players.length; offset++) {
    const candidate = players[(idx + offset) % players.length];
    if (candidate.connected) return candidate.id;
  }
  return active[0].id;
}

function setupRoundOnRoom(room: StoredRoom): void {
  const deckIds = toArray(room.deckIds);
  const charId = deckIds[room.currentRound - 1] ?? null;
  const used = toArray(room.usedHistory).filter((id) => id !== charId);
  if (charId) {
    used.push(charId);
    recordGlobalCharacterUsed(charId);
  }

  room.currentCharacterId = charId;
  room.usedHistory = used;
  room.clueIndex = 1;
  room.pointsInPlay = 500;
  room.openTiles = openMoreTiles(new Array<boolean>(12).fill(false), 2);
  room.actedThisClue = [];
  room.attempts = [];
  room.roundResult = null;
  room.status = 'playing';

  const connected = getSortedPlayers(room.players).filter((p) => p.connected);
  const startIdx = connected.length > 0 ? (room.currentRound - 1) % connected.length : 0;
  room.currentTurnPlayerId = connected[startIdx]?.id ?? null;
}

function finishRoundOnRoom(room: StoredRoom, winnerId: string | null): void {
  const char = CHARACTERS.find((c) => c.id === room.currentCharacterId);
  if (!char) return;

  room.openTiles = new Array<boolean>(12).fill(true);
  const isFinal = room.currentRound >= room.config.rounds;
  const playersMap = room.players ?? {};
  const winnerPlayer = winnerId ? playersMap[winnerId] : undefined;

  for (const p of Object.values(playersMap)) {
    p.lastRoundDelta = winnerPlayer && p.id === winnerPlayer.id ? room.pointsInPlay : 0;
  }
  if (winnerPlayer) {
    winnerPlayer.score += room.pointsInPlay;
  }

  room.roundResult = {
    winnerId: winnerPlayer ? winnerPlayer.id : null,
    winnerName: winnerPlayer ? winnerPlayer.name : null,
    pointsAwarded: winnerPlayer ? room.pointsInPlay : 0,
    clueUsed: room.clueIndex,
    openTilesCount: 12,
    character: {
      id: char.id,
      name: char.name,
      subtitle: char.subtitle,
      category: char.category,
      difficulty: char.difficulty,
      funFact: char.funFact,
    },
  };

  room.status = isFinal ? 'finished' : 'round_end';
}

function advanceClueOrTurnOnRoom(room: StoredRoom, actingPlayerId: string): void {
  const actedSet = new Set(toArray(room.actedThisClue));
  actedSet.add(actingPlayerId);

  const players = getSortedPlayers(room.players);
  const connected = players.filter((p) => p.connected);
  const allActed = connected.length > 0 && connected.every((p) => actedSet.has(p.id));

  if (allActed) {
    if (room.clueIndex >= 5) {
      finishRoundOnRoom(room, null);
      return;
    }
    room.clueIndex += 1;
    room.pointsInPlay = Math.max(100, 600 - room.clueIndex * 100);
    room.openTiles = openMoreTiles(
      toArray(room.openTiles).length === 12
        ? toArray(room.openTiles)
        : new Array<boolean>(12).fill(false),
      2
    );
    room.actedThisClue = [];
  } else {
    room.actedThisClue = Array.from(actedSet);
  }

  room.currentTurnPlayerId = getNextPlayerId(players, actingPlayerId);
}

function toRoomState(stored: StoredRoom, resolvedImages: Map<string, string>): RoomState {
  const players = getSortedPlayers(stored.players).map((p) => ({
    id: p.id,
    name: p.name,
    isHost: p.isHost,
    score: p.score,
    lastRoundDelta: p.lastRoundDelta || 0,
    connected: p.connected,
    colorIndex: p.colorIndex,
  }));

  const currentChar = stored.currentCharacterId
    ? CHARACTERS.find((c) => c.id === stored.currentCharacterId)
    : undefined;

  const openTiles = toArray(stored.openTiles);

  return {
    code: stored.code,
    status: stored.status,
    config: stored.config,
    players,
    currentRound: stored.currentRound || 0,
    totalRounds: stored.config?.rounds || 5,
    currentTurnPlayerId: stored.currentTurnPlayerId ?? null,
    clueIndex: stored.clueIndex || 1,
    revealedClues: currentChar ? currentChar.clues.slice(0, stored.clueIndex || 1) : [],
    pointsInPlay: stored.pointsInPlay ?? 500,
    openTiles: openTiles.length === 12 ? openTiles : new Array<boolean>(12).fill(false),
    roundCategory: currentChar?.category || stored.config?.category || 'Todas',
    roundDifficulty: currentChar?.difficulty || stored.config?.difficulty || 'Medio',
    imageUrl: currentChar && stored.currentRound > 0 ? resolvedImages.get(currentChar.id) ?? null : null,
    attempts: toArray(stored.attempts),
    roundResult: stored.roundResult ?? null,
    categories: CATEGORIES,
    difficulties: DIFFICULTIES,
    roundOptions: ROUND_OPTIONS,
  };
}

let activeUnsubscribe: Unsubscribe | null = null;
let activeRoomCode: string | null = null;
let activeDisconnectCancel: (() => Promise<void>) | null = null;
const resolvedImages = new Map<string, string>();
const pendingImageFetches = new Set<string>();

function cleanupSubscription(): void {
  if (activeUnsubscribe) {
    activeUnsubscribe();
    activeUnsubscribe = null;
  }
  if (activeDisconnectCancel) {
    activeDisconnectCancel().catch(() => {});
    activeDisconnectCancel = null;
  }
  activeRoomCode = null;
}

async function registerPlayerDisconnect(code: string, status: StoredRoom['status']): Promise<void> {
  if (activeDisconnectCancel) {
    await activeDisconnectCancel().catch(() => {});
    activeDisconnectCancel = null;
  }
  const db = getDb();
  if (status === 'lobby') {
    const playerRef = ref(db, `rooms/${code}/players/${CLIENT_ID}`);
    const od = onDisconnect(playerRef);
    await od.remove();
    activeDisconnectCancel = () => od.cancel();
  } else {
    const connRef = ref(db, `rooms/${code}/players/${CLIENT_ID}/connected`);
    const od = onDisconnect(connRef);
    await od.set(false);
    activeDisconnectCancel = () => od.cancel();
  }
}

async function ensureRoomConsistency(code: string, stored: StoredRoom): Promise<void> {
  const players = getSortedPlayers(stored.players);
  const connected = players.filter((p) => p.connected);
  if (connected.length === 0) return;

  // Let only the earliest connected player repair host / turn state after an abrupt disconnect
  if (connected[0].id !== CLIENT_ID) return;

  const hasConnectedHost = connected.some((p) => p.isHost);
  const turnPlayerMissingOrDisconnected =
    stored.status === 'playing' &&
    (!stored.currentTurnPlayerId ||
      !connected.some((p) => p.id === stored.currentTurnPlayerId));

  if (!hasConnectedHost || turnPlayerMissingOrDisconnected) {
    const db = getDb();
    await runTransaction(ref(db, `rooms/${code}`), (current: StoredRoom | null) => {
      if (!current || !current.players) return current;
      const curPlayers = getSortedPlayers(current.players);
      const curConnected = curPlayers.filter((p) => p.connected);
      if (curConnected.length === 0) return null;

      if (!curConnected.some((p) => p.isHost)) {
        for (const p of Object.values(current.players)) {
          p.isHost = p.id === curConnected[0].id;
        }
      }
      if (
        current.status === 'playing' &&
        (!current.currentTurnPlayerId ||
          !curConnected.some((p) => p.id === current.currentTurnPlayerId))
      ) {
        if (current.currentTurnPlayerId) {
          advanceClueOrTurnOnRoom(current, current.currentTurnPlayerId);
        } else {
          current.currentTurnPlayerId = curConnected[0].id;
        }
      }
      return current;
    });
  }
}

function subscribeToRoom(
  code: string,
  onState: (state: RoomState | null) => void,
  onError: (msg: string) => void
): void {
  cleanupSubscription();
  activeRoomCode = code;
  const db = getDb();
  const roomRef = ref(db, `rooms/${code}`);
  let lastStatus: StoredRoom['status'] | null = null;
  let latestStored: StoredRoom | null = null;

  activeUnsubscribe = onValue(
    roomRef,
    (snapshot) => {
      const stored = snapshot.val() as StoredRoom | null;
      if (!stored) {
        cleanupSubscription();
        onState(null);
        return;
      }

      latestStored = stored;

      // Update disconnect rule if transitioning between lobby and active match
      if (lastStatus !== stored.status) {
        const wasLobby = lastStatus === 'lobby';
        const isLobby = stored.status === 'lobby';
        if (lastStatus === null || wasLobby !== isLobby) {
          registerPlayerDisconnect(code, stored.status).catch(() => {});
        }
        lastStatus = stored.status;
      }

      ensureRoomConsistency(code, stored).catch(() => {});

      const charId = stored.currentCharacterId;
      if (charId && stored.currentRound > 0 && !resolvedImages.has(charId) && !pendingImageFetches.has(charId)) {
        const char = CHARACTERS.find((c) => c.id === charId);
        if (char) {
          pendingImageFetches.add(charId);
          fetchCharacterImageUrl(char.id, char.wikiTitle, char.category)
            .then((url) => {
              resolvedImages.set(charId, url);
              if (latestStored && activeRoomCode === code && latestStored.currentCharacterId === charId) {
                onState(toRoomState(latestStored, resolvedImages));
              }
            })
            .finally(() => {
              pendingImageFetches.delete(charId);
            });
        }
      }

      onState(toRoomState(stored, resolvedImages));
    },
    (err) => {
      onError(err.message || 'Error de conexión con Firebase.');
    }
  );
}

async function generateUniqueRoomCode(): Promise<string> {
  const db = getDb();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 10; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    const snap = await get(ref(db, `rooms/${code}`));
    if (!snap.exists()) return code;
  }
  throw new Error('No se pudo generar un código de sala libre. Intentá de nuevo.');
}

export const roomService = {
  isConfigured(): boolean {
    return isFirebaseConfigured;
  },

  async createRoom(
    playerName: string,
    onState: (state: RoomState | null) => void,
    onError: (msg: string) => void
  ): Promise<{ ok?: boolean; error?: string }> {
    try {
      const cleanName = String(playerName || '').trim().slice(0, 18);
      if (!cleanName) {
        return { error: 'Ingresá tu nombre para crear la sala.' };
      }

      const db = getDb();
      const code = await generateUniqueRoomCode();
      const room: StoredRoom = {
        code,
        status: 'lobby',
        config: {
          category: 'Todas',
          difficulty: 'Medio',
          rounds: 5,
        },
        players: {
          [CLIENT_ID]: {
            id: CLIENT_ID,
            name: cleanName,
            isHost: true,
            score: 0,
            lastRoundDelta: 0,
            connected: true,
            colorIndex: 0,
            joinedAt: Date.now(),
          },
        },
        deckIds: [],
        usedHistory: [],
        currentRound: 0,
        currentCharacterId: null,
        currentTurnPlayerId: null,
        clueIndex: 1,
        pointsInPlay: 500,
        openTiles: new Array<boolean>(12).fill(false),
        actedThisClue: [],
        attempts: [],
        roundResult: null,
        matchSeed: Date.now(),
        createdAt: Date.now(),
      };

      await set(ref(db, `rooms/${code}`), room);
      subscribeToRoom(code, onState, onError);
      return { ok: true };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'No se pudo crear la sala.' };
    }
  },

  async joinRoom(
    code: string,
    playerName: string,
    onState: (state: RoomState | null) => void,
    onError: (msg: string) => void
  ): Promise<{ ok?: boolean; error?: string }> {
    try {
      const cleanCode = String(code || '').trim().toUpperCase();
      const cleanName = String(playerName || '').trim().slice(0, 18);

      if (!cleanName) {
        return { error: 'Ingresá tu nombre antes de unirte.' };
      }
      if (cleanCode.length < 4) {
        return { error: 'Ingresá un código de 4 letras o números para unirte.' };
      }

      const db = getDb();
      const roomRef = ref(db, `rooms/${cleanCode}`);
      const snap = await get(roomRef);
      if (!snap.exists()) {
        return { error: `No existe una sala con el código ${cleanCode}.` };
      }

      let joinError: string | null = null;
      await runTransaction(roomRef, (room: StoredRoom | null) => {
        if (!room) {
          joinError = `No existe una sala con el código ${cleanCode}.`;
          return room;
        }
        if (room.status !== 'lobby') {
          joinError = 'La partida ya comenzó en esa sala.';
          return;
        }
        const players = getSortedPlayers(room.players);
        if (players.length >= 4) {
          joinError = 'La sala está llena (máximo 4 jugadores).';
          return;
        }
        if (players.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
          joinError = 'Ya hay un jugador con ese nombre en la sala.';
          return;
        }

        const usedColors = new Set(players.map((p) => p.colorIndex));
        const nextColor = [0, 1, 2, 3].find((c) => !usedColors.has(c)) ?? players.length % 4;

        if (!room.players) room.players = {};
        room.players[CLIENT_ID] = {
          id: CLIENT_ID,
          name: cleanName,
          isHost: false,
          score: 0,
          lastRoundDelta: 0,
          connected: true,
          colorIndex: nextColor,
          joinedAt: Date.now(),
        };
        return room;
      });

      if (joinError) {
        return { error: joinError };
      }

      subscribeToRoom(cleanCode, onState, onError);
      return { ok: true };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'No se pudo unir a la sala.' };
    }
  },

  async updateConfig(
    code: string,
    category: string,
    difficulty: string,
    rounds: number
  ): Promise<{ ok?: boolean; error?: string }> {
    const db = getDb();
    let txError: string | null = null;

    await runTransaction(ref(db, `rooms/${code}`), (room: StoredRoom | null) => {
      if (!room || room.status !== 'lobby') return;
      const player = room.players?.[CLIENT_ID];
      if (!player?.isHost) {
        txError = 'Solo el anfitrión puede cambiar la configuración.';
        return;
      }
      if (CATEGORIES.includes(category)) room.config.category = category;
      if (DIFFICULTIES.includes(difficulty)) room.config.difficulty = difficulty;
      if (ROUND_OPTIONS.includes(Number(rounds))) room.config.rounds = Number(rounds);
      return room;
    });

    return txError ? { error: txError } : { ok: true };
  },

  async startGame(code: string): Promise<{ ok?: boolean; error?: string }> {
    const db = getDb();
    let txError: string | null = null;

    await runTransaction(ref(db, `rooms/${code}`), (room: StoredRoom | null) => {
      if (!room) return;
      const player = room.players?.[CLIENT_ID];
      if (!player?.isHost) {
        txError = 'Solo el anfitrión puede iniciar la partida.';
        return;
      }

      const nextPlayers: Record<string, StoredPlayer> = {};
      for (const p of getSortedPlayers(room.players)) {
        if (p.connected) {
          p.score = 0;
          p.lastRoundDelta = 0;
          nextPlayers[p.id] = p;
        }
      }
      room.players = nextPlayers;
      room.matchSeed = Date.now();
      room.deckIds = pickMatchDeckIds(
        room.config.category,
        room.config.difficulty,
        room.config.rounds,
        toArray(room.usedHistory)
      );
      room.currentRound = 1;
      setupRoundOnRoom(room);
      return room;
    });

    return txError ? { error: txError } : { ok: true };
  },

  async submitGuess(
    code: string,
    text: string
  ): Promise<{ ok?: boolean; correct?: boolean; error?: string }> {
    const cleanGuess = String(text || '').trim().slice(0, 60);
    if (!cleanGuess) {
      return { error: 'Escribí el nombre o apellido del personaje.' };
    }

    const db = getDb();
    let txError: string | null = null;
    let wasCorrect = false;

    await runTransaction(ref(db, `rooms/${code}`), (room: StoredRoom | null) => {
      if (!room || room.status !== 'playing' || !room.currentCharacterId) return;
      if (room.currentTurnPlayerId !== CLIENT_ID) {
        txError = 'Esperá tu turno para arriesgar.';
        return;
      }
      const player = room.players?.[CLIENT_ID];
      if (!player) return;

      const char = CHARACTERS.find((c) => c.id === room.currentCharacterId);
      if (!char) return;

      const correct = isGuessMatch(cleanGuess, char.acceptedNames);
      wasCorrect = correct;

      const attempts = toArray(room.attempts);
      if (correct) {
        attempts.unshift({
          id: `att-${Date.now()}`,
          playerId: player.id,
          playerName: player.name,
          type: 'guess',
          text: cleanGuess,
          correct: true,
          points: room.pointsInPlay,
        });
        room.attempts = attempts;
        finishRoundOnRoom(room, player.id);
      } else {
        attempts.unshift({
          id: `att-${Date.now()}`,
          playerId: player.id,
          playerName: player.name,
          type: 'guess',
          text: cleanGuess,
          correct: false,
        });
        room.attempts = attempts.slice(0, 12);
        advanceClueOrTurnOnRoom(room, CLIENT_ID);
      }
      return room;
    });

    return txError ? { error: txError } : { ok: true, correct: wasCorrect };
  },

  async nextClueOrPass(code: string): Promise<{ ok?: boolean; error?: string }> {
    const db = getDb();
    let txError: string | null = null;

    await runTransaction(ref(db, `rooms/${code}`), (room: StoredRoom | null) => {
      if (!room || room.status !== 'playing' || !room.currentCharacterId) return;
      if (room.currentTurnPlayerId !== CLIENT_ID) {
        txError = 'Esperá tu turno.';
        return;
      }
      const player = room.players?.[CLIENT_ID];
      if (!player) return;

      const attempts = toArray(room.attempts);
      attempts.unshift({
        id: `att-${Date.now()}`,
        playerId: player.id,
        playerName: player.name,
        type: 'pass',
        text: 'pidió siguiente pista',
        correct: null,
      });
      room.attempts = attempts.slice(0, 12);
      advanceClueOrTurnOnRoom(room, CLIENT_ID);
      return room;
    });

    return txError ? { error: txError } : { ok: true };
  },

  async nextRound(code: string): Promise<{ ok?: boolean; error?: string }> {
    const db = getDb();
    let txError: string | null = null;

    await runTransaction(ref(db, `rooms/${code}`), (room: StoredRoom | null) => {
      if (!room || room.status !== 'round_end') return;
      const player = room.players?.[CLIENT_ID];
      if (!player?.isHost) {
        txError = 'Solo el anfitrión puede pasar a la siguiente ronda.';
        return;
      }
      room.currentRound += 1;
      setupRoundOnRoom(room);
      return room;
    });

    return txError ? { error: txError } : { ok: true };
  },

  async playAgain(code: string): Promise<{ ok?: boolean; error?: string }> {
    return this.startGame(code);
  },

  async backToLobby(code: string): Promise<{ ok?: boolean; error?: string }> {
    const db = getDb();
    let txError: string | null = null;

    await runTransaction(ref(db, `rooms/${code}`), (room: StoredRoom | null) => {
      if (!room) return;
      const player = room.players?.[CLIENT_ID];
      if (!player?.isHost) {
        txError = 'Solo el anfitrión puede volver a la sala.';
        return;
      }

      const nextPlayers: Record<string, StoredPlayer> = {};
      for (const p of getSortedPlayers(room.players)) {
        if (p.connected) {
          p.score = 0;
          p.lastRoundDelta = 0;
          nextPlayers[p.id] = p;
        }
      }
      room.players = nextPlayers;
      room.status = 'lobby';
      room.currentRound = 0;
      room.currentCharacterId = null;
      room.currentTurnPlayerId = null;
      room.roundResult = null;
      room.attempts = [];
      return room;
    });

    return txError ? { error: txError } : { ok: true };
  },

  async leaveRoom(code: string): Promise<void> {
    cleanupSubscription();
    const db = getDb();
    const roomRef = ref(db, `rooms/${code}`);

    await runTransaction(roomRef, (room: StoredRoom | null) => {
      if (!room || !room.players || !room.players[CLIENT_ID]) return room;
      const leaving = room.players[CLIENT_ID];

      if (room.status === 'lobby') {
        delete room.players[CLIENT_ID];
        const remaining = getSortedPlayers(room.players);
        if (remaining.length === 0) {
          return null;
        }
        if (leaving.isHost) {
          room.players[remaining[0].id].isHost = true;
        }
      } else {
        leaving.connected = false;
        const connected = getSortedPlayers(room.players).filter((p) => p.connected);
        if (connected.length === 0) {
          return null;
        }
        if (leaving.isHost) {
          room.players[connected[0].id].isHost = true;
        }
        if (room.status === 'playing' && room.currentTurnPlayerId === leaving.id) {
          advanceClueOrTurnOnRoom(room, leaving.id);
        }
      }

      return room;
    });

    // Ensure any stale empty node is cleaned up
    const check = await get(roomRef);
    const val = check.val() as StoredRoom | null;
    if (val && getSortedPlayers(val.players).filter((p) => p.connected).length === 0) {
      await remove(roomRef).catch(() => {});
    }
  },
};
