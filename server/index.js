import express from 'express';
import http from 'http';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { CATEGORIES, CHARACTERS, DIFFICULTIES, ROUND_OPTIONS } from './characters.js';
import { isGuessMatch } from './matcher.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '..', 'client', 'dist');

const PORT = process.env.PORT || 3001;
const app = express();
app.use(cors());

const imageCache = new Map();

function buildFallbackSvg(category) {
  const label = String(category || '¿Quién es?').replace(/[<>&"]/g, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#171F33"/>
        <stop offset="100%" stop-color="#0B1326"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#bg)"/>
    <circle cx="200" cy="145" r="58" fill="#31394D"/>
    <path d="M95 360 C100 265, 145 230, 200 230 C255 230, 300 265, 305 360 Z" fill="#31394D"/>
    <text x="200" y="165" text-anchor="middle" font-family="sans-serif" font-size="72" font-weight="bold" fill="#818CF8">?</text>
    <text x="200" y="380" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#908FA0">${label}</text>
  </svg>`;
}

async function fetchCharacterImage(character) {
  if (imageCache.has(character.id)) {
    return imageCache.get(character.id);
  }

  const endpoints = [
    `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(character.wikiTitle)}`,
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(character.wikiTitle)}`,
  ];

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'QuienEsTrivia/1.0 (local game)' },
      });
      clearTimeout(timer);
      if (!res.ok) continue;

      const data = await res.json();
      const rawUrl = data?.thumbnail?.source || data?.originalimage?.source;
      if (!rawUrl) continue;

      const candidateUrls = rawUrl.includes('/330px-')
        ? [rawUrl.replace('/330px-', '/640px-'), rawUrl]
        : [rawUrl];

      for (const imgUrl of candidateUrls) {
        const imgCtrl = new AbortController();
        const imgTimer = setTimeout(() => imgCtrl.abort(), 4500);
        const imgRes = await fetch(imgUrl, {
          signal: imgCtrl.signal,
          headers: { 'User-Agent': 'QuienEsTrivia/1.0 (local game)' },
        });
        clearTimeout(imgTimer);
        if (!imgRes.ok) continue;

        const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
        const buffer = Buffer.from(await imgRes.arrayBuffer());
        const cached = { buffer, contentType };
        imageCache.set(character.id, cached);
        return cached;
      }
    } catch {
      // Try next endpoint
    }
  }

  const fallback = {
    buffer: Buffer.from(buildFallbackSvg(character.category), 'utf-8'),
    contentType: 'image/svg+xml',
  };
  return fallback;
}

const rooms = new Map();
const recentGlobalHistory = [];
const MAX_GLOBAL_HISTORY = 50;

function recordCharacterUsed(room, charId) {
  if (!charId) return;
  if (!Array.isArray(room.usedHistory)) {
    room.usedHistory = [];
  }
  const roomIdx = room.usedHistory.indexOf(charId);
  if (roomIdx !== -1) room.usedHistory.splice(roomIdx, 1);
  room.usedHistory.push(charId);

  const globalIdx = recentGlobalHistory.indexOf(charId);
  if (globalIdx !== -1) recentGlobalHistory.splice(globalIdx, 1);
  recentGlobalHistory.push(charId);
  if (recentGlobalHistory.length > MAX_GLOBAL_HISTORY) {
    recentGlobalHistory.splice(0, recentGlobalHistory.length - MAX_GLOBAL_HISTORY);
  }
}

app.get('/api/round-image/:code/:round', async (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const roundNum = Number(req.params.round);
  const room = rooms.get(code);

  if (!room || !room.currentCharacter || room.currentRound !== roundNum) {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.send(buildFallbackSvg('¿Quién es?'));
    return;
  }

  const img = await fetchCharacterImage(room.currentCharacter);
  res.setHeader('Content-Type', img.contentType);
  res.setHeader('Cache-Control', 'no-store');
  res.send(img.buffer);
});

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function partitionByFreshness(pool, roomUsedOrder, globalUsedOrder) {
  const roomIndex = new Map(roomUsedOrder.map((id, i) => [id, i]));
  const globalIndex = new Map(globalUsedOrder.map((id, i) => [id, i]));

  const unseenInRoom = shuffle(pool.filter((c) => !roomIndex.has(c.id)));
  const freshBoth = unseenInRoom.filter((c) => !globalIndex.has(c.id));
  const seenGlobally = unseenInRoom
    .filter((c) => globalIndex.has(c.id))
    .sort((a, b) => globalIndex.get(a.id) - globalIndex.get(b.id));

  const seenInRoom = shuffle(pool.filter((c) => roomIndex.has(c.id))).sort(
    (a, b) => roomIndex.get(a.id) - roomIndex.get(b.id)
  );

  return {
    unseen: [...freshBoth, ...seenGlobally],
    seen: seenInRoom,
  };
}

function pickMatchDeck(category, difficulty, count, roomUsedOrder = []) {
  const exactPool = CHARACTERS.filter(
    (c) => (category === 'Todas' || c.category === category) && c.difficulty === difficulty
  );
  const sameCategoryPool = CHARACTERS.filter(
    (c) => (category === 'Todas' || c.category === category) && c.difficulty !== difficulty
  );
  const restPool =
    category === 'Todas' ? [] : CHARACTERS.filter((c) => c.category !== category);

  const exact = partitionByFreshness(exactPool, roomUsedOrder, recentGlobalHistory);
  const sameCategory = partitionByFreshness(sameCategoryPool, roomUsedOrder, recentGlobalHistory);
  const rest = partitionByFreshness(restPool, roomUsedOrder, recentGlobalHistory);

  const combined = [
    ...exact.unseen,
    ...sameCategory.unseen,
    ...exact.seen,
    ...sameCategory.seen,
    ...rest.unseen,
    ...rest.seen,
  ];
  return combined.slice(0, Math.min(count, combined.length));
}

function openMoreTiles(openTiles, amount) {
  const next = [...openTiles];
  const closedIndices = [];
  for (let i = 0; i < next.length; i++) {
    if (!next[i]) closedIndices.push(i);
  }
  const picked = shuffle(closedIndices).slice(0, amount);
  for (const idx of picked) {
    next[idx] = true;
  }
  return next;
}

function getNextPlayerId(room, currentId) {
  const active = room.players.filter((p) => p.connected);
  if (active.length === 0) return null;
  const idx = room.players.findIndex((p) => p.id === currentId);
  for (let offset = 1; offset <= room.players.length; offset++) {
    const candidate = room.players[(idx + offset) % room.players.length];
    if (candidate.connected) return candidate.id;
  }
  return active[0].id;
}

function startRound(room) {
  const char = room.deck[room.currentRound - 1];
  room.currentCharacter = char;
  recordCharacterUsed(room, char?.id);
  room.clueIndex = 1;
  room.pointsInPlay = 500;
  room.openTiles = openMoreTiles(new Array(12).fill(false), 2);
  room.actedThisClue = new Set();
  room.attempts = [];
  room.roundResult = null;
  room.status = 'playing';

  // Rotate starting player each round
  const connected = room.players.filter((p) => p.connected);
  const startIdx = (room.currentRound - 1) % connected.length;
  room.currentTurnPlayerId = connected[startIdx]?.id || null;

  // Preload image in background so it's ready right away
  fetchCharacterImage(char).catch(() => {});
}

function finishRound(room, winnerPlayer) {
  room.openTiles = new Array(12).fill(true);
  const openCount = 12;
  const isFinal = room.currentRound >= room.config.rounds;

  room.players.forEach((p) => {
    p.lastRoundDelta = winnerPlayer && p.id === winnerPlayer.id ? room.pointsInPlay : 0;
  });

  if (winnerPlayer) {
    winnerPlayer.score += room.pointsInPlay;
  }

  room.roundResult = {
    winnerId: winnerPlayer ? winnerPlayer.id : null,
    winnerName: winnerPlayer ? winnerPlayer.name : null,
    pointsAwarded: winnerPlayer ? room.pointsInPlay : 0,
    clueUsed: room.clueIndex,
    openTilesCount: openCount,
    character: {
      id: room.currentCharacter.id,
      name: room.currentCharacter.name,
      subtitle: room.currentCharacter.subtitle,
      category: room.currentCharacter.category,
      difficulty: room.currentCharacter.difficulty,
      funFact: room.currentCharacter.funFact,
    },
  };

  room.status = isFinal ? 'finished' : 'round_end';
}

function emitRoomState(room) {
  const payload = {
    code: room.code,
    status: room.status,
    config: room.config,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      score: p.score,
      lastRoundDelta: p.lastRoundDelta || 0,
      connected: p.connected,
      colorIndex: p.colorIndex,
    })),
    currentRound: room.currentRound,
    totalRounds: room.config.rounds,
    currentTurnPlayerId: room.currentTurnPlayerId,
    clueIndex: room.clueIndex,
    revealedClues: room.currentCharacter
      ? room.currentCharacter.clues.slice(0, room.clueIndex)
      : [],
    pointsInPlay: room.pointsInPlay,
    openTiles: room.openTiles,
    roundCategory: room.currentCharacter?.category || room.config.category,
    roundDifficulty: room.currentCharacter?.difficulty || room.config.difficulty,
    imageUrl:
      room.currentCharacter && room.currentRound > 0
        ? `/api/round-image/${room.code}/${room.currentRound}?v=${room.matchSeed}`
        : null,
    attempts: room.attempts,
    roundResult: room.roundResult,
    categories: CATEGORIES,
    difficulties: DIFFICULTIES,
    roundOptions: ROUND_OPTIONS,
  };

  io.to(room.code).emit('room_state', payload);
}

io.on('connection', (socket) => {
  socket.on('create_room', ({ playerName }, cb) => {
    const cleanName = String(playerName || '').trim().slice(0, 18);
    if (!cleanName) {
      cb?.({ error: 'Ingresá tu nombre para crear la sala.' });
      return;
    }

    const code = generateRoomCode();
    const room = {
      code,
      status: 'lobby',
      config: {
        category: 'Todas',
        difficulty: 'Medio',
        rounds: 5,
      },
      players: [
        {
          id: socket.id,
          name: cleanName,
          isHost: true,
          score: 0,
          lastRoundDelta: 0,
          connected: true,
          colorIndex: 0,
        },
      ],
      deck: [],
      usedHistory: [],
      currentRound: 0,
      currentCharacter: null,
      currentTurnPlayerId: null,
      clueIndex: 1,
      pointsInPlay: 500,
      openTiles: new Array(12).fill(false),
      actedThisClue: new Set(),
      attempts: [],
      roundResult: null,
      matchSeed: Date.now(),
    };

    rooms.set(code, room);
    socket.join(code);
    cb?.({ ok: true, code });
    emitRoomState(room);
  });

  socket.on('join_room', ({ code, playerName }, cb) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    const cleanName = String(playerName || '').trim().slice(0, 18);

    if (!cleanName) {
      cb?.({ error: 'Ingresá tu nombre antes de unirte.' });
      return;
    }
    if (cleanCode.length < 4) {
      cb?.({ error: 'Ingresá un código de 4 letras o números para unirte.' });
      return;
    }

    const room = rooms.get(cleanCode);
    if (!room) {
      cb?.({ error: `No existe una sala con el código ${cleanCode}.` });
      return;
    }
    if (room.status !== 'lobby') {
      cb?.({ error: 'La partida ya comenzó en esa sala.' });
      return;
    }
    if (room.players.length >= 4) {
      cb?.({ error: 'La sala está llena (máximo 4 jugadores).' });
      return;
    }
    if (room.players.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
      cb?.({ error: 'Ya hay un jugador con ese nombre en la sala.' });
      return;
    }

    const usedColors = new Set(room.players.map((p) => p.colorIndex));
    const nextColor = [0, 1, 2, 3].find((c) => !usedColors.has(c)) ?? room.players.length % 4;

    room.players.push({
      id: socket.id,
      name: cleanName,
      isHost: false,
      score: 0,
      lastRoundDelta: 0,
      connected: true,
      colorIndex: nextColor,
    });

    socket.join(cleanCode);
    cb?.({ ok: true, code: cleanCode });
    emitRoomState(room);
  });

  socket.on('update_config', ({ code, category, difficulty, rounds }, cb) => {
    const room = rooms.get(code);
    if (!room || room.status !== 'lobby') return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player?.isHost) {
      cb?.({ error: 'Solo el anfitrión puede cambiar la configuración.' });
      return;
    }

    if (CATEGORIES.includes(category)) room.config.category = category;
    if (DIFFICULTIES.includes(difficulty)) room.config.difficulty = difficulty;
    if (ROUND_OPTIONS.includes(Number(rounds))) room.config.rounds = Number(rounds);

    cb?.({ ok: true });
    emitRoomState(room);
  });

  socket.on('start_game', ({ code }, cb) => {
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player?.isHost) {
      cb?.({ error: 'Solo el anfitrión puede iniciar la partida.' });
      return;
    }

    room.players = room.players.filter((p) => p.connected);
    room.players.forEach((p) => {
      p.score = 0;
      p.lastRoundDelta = 0;
    });

    room.matchSeed = Date.now();
    room.deck = pickMatchDeck(
      room.config.category,
      room.config.difficulty,
      room.config.rounds,
      room.usedHistory
    );
    room.currentRound = 1;
    startRound(room);

    cb?.({ ok: true });
    emitRoomState(room);
  });

  socket.on('submit_guess', ({ code, text }, cb) => {
    const room = rooms.get(code);
    if (!room || room.status !== 'playing' || !room.currentCharacter) return;
    if (room.currentTurnPlayerId !== socket.id) {
      cb?.({ error: 'Esperá tu turno para arriesgar.' });
      return;
    }

    const cleanGuess = String(text || '').trim().slice(0, 60);
    if (!cleanGuess) {
      cb?.({ error: 'Escribí el nombre o apellido del personaje.' });
      return;
    }

    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return;

    const correct = isGuessMatch(cleanGuess, room.currentCharacter.acceptedNames);
    if (correct) {
      room.attempts.unshift({
        id: `att-${Date.now()}`,
        playerId: player.id,
        playerName: player.name,
        type: 'guess',
        text: cleanGuess,
        correct: true,
        points: room.pointsInPlay,
      });
      finishRound(room, player);
      cb?.({ ok: true, correct: true });
      emitRoomState(room);
      return;
    }

    room.attempts.unshift({
      id: `att-${Date.now()}`,
      playerId: player.id,
      playerName: player.name,
      type: 'guess',
      text: cleanGuess,
      correct: false,
    });
    room.attempts = room.attempts.slice(0, 12);

    advanceClueOrTurn(room, socket.id);
    cb?.({ ok: true, correct: false });
    emitRoomState(room);
  });

  socket.on('next_clue_or_pass', ({ code }, cb) => {
    const room = rooms.get(code);
    if (!room || room.status !== 'playing' || !room.currentCharacter) return;
    if (room.currentTurnPlayerId !== socket.id) {
      cb?.({ error: 'Esperá tu turno.' });
      return;
    }

    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return;

    room.attempts.unshift({
      id: `att-${Date.now()}`,
      playerId: player.id,
      playerName: player.name,
      type: 'pass',
      text: 'pidió siguiente pista',
      correct: null,
    });
    room.attempts = room.attempts.slice(0, 12);

    advanceClueOrTurn(room, socket.id);
    cb?.({ ok: true });
    emitRoomState(room);
  });

  socket.on('next_round', ({ code }, cb) => {
    const room = rooms.get(code);
    if (!room || room.status !== 'round_end') return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player?.isHost) {
      cb?.({ error: 'Solo el anfitrión puede pasar a la siguiente ronda.' });
      return;
    }

    room.currentRound += 1;
    startRound(room);
    cb?.({ ok: true });
    emitRoomState(room);
  });

  socket.on('play_again', ({ code }, cb) => {
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player?.isHost) {
      cb?.({ error: 'Solo el anfitrión puede reiniciar la partida.' });
      return;
    }

    room.players = room.players.filter((p) => p.connected);
    room.players.forEach((p) => {
      p.score = 0;
      p.lastRoundDelta = 0;
    });
    room.matchSeed = Date.now();
    room.deck = pickMatchDeck(
      room.config.category,
      room.config.difficulty,
      room.config.rounds,
      room.usedHistory
    );
    room.currentRound = 1;
    startRound(room);
    cb?.({ ok: true });
    emitRoomState(room);
  });

  socket.on('back_to_lobby', ({ code }, cb) => {
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player?.isHost) {
      cb?.({ error: 'Solo el anfitrión puede volver a la sala.' });
      return;
    }

    room.status = 'lobby';
    room.currentRound = 0;
    room.currentCharacter = null;
    room.roundResult = null;
    room.attempts = [];
    room.players = room.players.filter((p) => p.connected);
    room.players.forEach((p) => {
      p.score = 0;
      p.lastRoundDelta = 0;
    });
    cb?.({ ok: true });
    emitRoomState(room);
  });

  socket.on('leave_room', ({ code }, cb) => {
    handlePlayerLeave(socket, code);
    cb?.({ ok: true });
  });

  socket.on('disconnect', () => {
    for (const code of rooms.keys()) {
      handlePlayerLeave(socket, code);
    }
  });
});

function advanceClueOrTurn(room, actingPlayerId) {
  room.actedThisClue.add(actingPlayerId);
  const connected = room.players.filter((p) => p.connected);
  const allActed = connected.every((p) => room.actedThisClue.has(p.id));

  if (allActed) {
    if (room.clueIndex >= 5) {
      finishRound(room, null);
      return;
    }
    room.clueIndex += 1;
    room.pointsInPlay = Math.max(100, 600 - room.clueIndex * 100);
    room.openTiles = openMoreTiles(room.openTiles, 2);
    room.actedThisClue = new Set();
  }

  room.currentTurnPlayerId = getNextPlayerId(room, actingPlayerId);
}

function handlePlayerLeave(socket, code) {
  const room = rooms.get(code);
  if (!room) return;
  const idx = room.players.findIndex((p) => p.id === socket.id);
  if (idx === -1) return;

  const leaving = room.players[idx];
  socket.leave(code);

  if (room.status === 'lobby') {
    room.players.splice(idx, 1);
    if (room.players.length === 0) {
      rooms.delete(code);
      return;
    }
    if (leaving.isHost) {
      room.players[0].isHost = true;
    }
  } else {
    leaving.connected = false;
    const connected = room.players.filter((p) => p.connected);
    if (connected.length === 0) {
      rooms.delete(code);
      return;
    }
    if (leaving.isHost) {
      connected[0].isHost = true;
    }
    if (room.status === 'playing' && room.currentTurnPlayerId === leaving.id) {
      advanceClueOrTurn(room, leaving.id);
    }
  }

  emitRoomState(room);
}

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`Servidor ¿Quién es? escuchando en http://localhost:${PORT}`);
});
