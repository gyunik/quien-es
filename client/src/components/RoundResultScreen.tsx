import React, { useEffect, useState } from 'react';
import { CATEGORY_ICONS, PLAYER_AVATAR_STYLES, RoomState } from '../types';
import { WinCelebration } from './WinCelebration';

interface RoundResultScreenProps {
  room: RoomState;
  myId: string;
  onNextRound: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

export const RoundResultScreen: React.FC<RoundResultScreenProps> = ({
  room,
  myId,
  onNextRound,
  onPlayAgain,
  onBackToLobby,
}) => {
  const isFinished = room.status === 'finished';
  const [viewMode, setViewMode] = useState<'round' | 'podium'>(isFinished ? 'podium' : 'round');

  useEffect(() => {
    setViewMode(isFinished ? 'podium' : 'round');
  }, [isFinished, room.currentRound]);

  const result = room.roundResult;
  if (!result) return null;

  const me = room.players.find((p) => p.id === myId);
  const isHost = Boolean(me?.isHost);
  const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);
  const winnerPlayer = room.players.find((p) => p.id === result.winnerId);
  const categoryIcon = CATEGORY_ICONS[result.character.category] || 'history_edu';

  const isMyRoundWin = Boolean(result.winnerId && result.winnerId === myId);
  const hasAnyChampion = Boolean(isFinished && (sortedPlayers[0]?.score ?? 0) > 0);
  const shouldCelebrate = isMyRoundWin || hasAnyChampion;
  const celebrationVariant = hasAnyChampion ? 'champion' : 'round';

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col px-4 py-2.5 md:px-6 md:py-3 gap-2.5">
      <WinCelebration
        active={shouldCelebrate}
        variant={celebrationVariant}
        triggerKey={`${room.code}-${room.currentRound}-${room.status}`}
      />

      {/* Header superior */}
      <header className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                quiz
              </span>
            </div>
            <span className="font-headline text-[22px] leading-[28px] text-on-surface">
              ¿Quién es?
            </span>
          </div>

          <div className="h-5 w-px bg-outline-variant hidden sm:block" aria-hidden="true" />

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-surface-container-highest text-on-surface font-label text-[13px] font-semibold tabular-nums">
            <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
              flag
            </span>
            <span>
              {isFinished && viewMode === 'podium'
                ? 'Partida finalizada'
                : `Ronda ${room.currentRound} de ${room.totalRounds}`}
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label text-[13px] font-semibold">
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {categoryIcon}
            </span>
            <span>
              {result.character.category} · {result.character.difficulty}
            </span>
          </span>
        </div>

        {/* Selector de vista: Fin de ronda vs Podio final */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container border border-outline-variant"
          role="tablist"
          aria-label="Vista de resultados"
        >
          <button
            role="tab"
            aria-selected={viewMode === 'round'}
            type="button"
            onClick={() => setViewMode('round')}
            className={`px-3.5 py-1 rounded-full font-label text-[12px] font-semibold transition cursor-pointer ${
              viewMode === 'round'
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Fin de ronda
          </button>
          <button
            role="tab"
            aria-selected={viewMode === 'podium'}
            type="button"
            onClick={() => setViewMode('podium')}
            className={`px-3.5 py-1 rounded-full font-label text-[12px] font-semibold transition cursor-pointer ${
              viewMode === 'podium'
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Podio final
          </button>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] gap-3 items-stretch flex-1 min-h-0">
        {/* Columna izquierda: Personaje Revelado + Dato curioso */}
        <article className="lg:col-span-5 h-full min-h-0 overflow-hidden p-3.5 rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-between gap-2.5">
          <div className="flex-1 min-h-0 flex flex-col gap-2">
            <header className="flex items-center justify-between gap-2 shrink-0">
              <span className="font-label text-[12px] font-semibold text-tertiary">
                Personaje revelado
              </span>
              <span
                className="material-symbols-outlined text-[18px] text-tertiary"
                aria-hidden="true"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                verified
              </span>
            </header>

            <div className="flex-1 min-h-0 w-full flex items-start justify-center lg:[container-type:size]">
              <div className="w-full max-w-[260px] aspect-square lg:max-w-none lg:w-[min(100cqw,100cqh)] lg:h-[min(100cqw,100cqh)] rounded-lg overflow-hidden bg-surface-container-lowest border border-outline-variant">
                {room.imageUrl && (
                  <img
                    src={room.imageUrl}
                    alt={result.character.name}
                    className="w-full h-full object-cover object-top"
                  />
                )}
              </div>
            </div>

            <div className="flex flex-col gap-0.5 shrink-0">
              <h1 className="font-headline text-[22px] xl:text-[26px] leading-tight text-on-surface text-balance">
                {result.character.name}
              </h1>
              <p className="font-body text-[13px] text-on-surface-variant">
                {result.character.subtitle}
              </p>
            </div>
          </div>

          <aside
            className="p-2.5 rounded-lg bg-surface-container-high border border-outline-variant flex flex-col gap-1 shrink-0"
            aria-label="Dato curioso"
          >
            <div className="flex items-center gap-1.5 text-accent-amber">
              <span
                className="material-symbols-outlined text-[15px]"
                aria-hidden="true"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                lightbulb
              </span>
              <span className="font-label text-[12px] font-semibold">Dato curioso</span>
            </div>
            <p className="font-body text-[13px] leading-[18px] text-on-surface text-pretty">
              {result.character.funFact}
            </p>
          </aside>
        </article>

        {/* Columna derecha: Ganador + Posiciones / Podio + Acciones */}
        <article className="lg:col-span-7 h-full min-h-0 overflow-hidden p-3.5 rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-between gap-2.5">
          <div className="flex-1 min-h-0 flex flex-col gap-2.5">
            {/* Destacado ganador de la ronda */}
            {winnerPlayer ? (
              <section
                aria-label="Ganador de la ronda"
                className={`p-3 rounded-lg bg-tertiary-container text-on-tertiary-container flex flex-wrap items-center justify-between gap-3 shrink-0 ${
                  isMyRoundWin ? 'animate-win-glow' : 'animate-win-pop'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full ${
                      PLAYER_AVATAR_STYLES[winnerPlayer.colorIndex % PLAYER_AVATAR_STYLES.length]
                    } flex items-center justify-center shrink-0 font-title text-[18px] font-semibold border-2 border-on-tertiary-container`}
                  >
                    {winnerPlayer.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-title text-[18px] font-semibold leading-tight">
                      ¡{winnerPlayer.name} adivinó primero!
                    </span>
                    <span className="font-body text-[13px]">
                      Acertó en la Pista {result.clueUsed}
                    </span>
                  </div>
                </div>
                <span className="font-headline text-[22px] px-3.5 py-0.5 rounded-full bg-surface-container-lowest text-tertiary tabular-nums">
                  +{result.pointsAwarded} pts
                </span>
              </section>
            ) : (
              <section
                aria-label="Resultado de la ronda"
                className="p-3.5 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-between gap-3 shrink-0"
              >
                <div className="flex flex-col">
                  <span className="font-title text-[17px] font-semibold text-on-surface">
                    ¡Se acabaron las 5 pistas!
                  </span>
                  <span className="font-body text-[13px] text-on-surface-variant">
                    Nadie logró adivinar al personaje en esta ronda.
                  </span>
                </div>
                <span className="font-headline text-[18px] px-3.5 py-0.5 rounded-full bg-surface-container-lowest text-outline tabular-nums">
                  0 pts
                </span>
              </section>
            )}

            {/* Panel 1: Tabla de posiciones */}
            {viewMode === 'round' && (
              <section
                aria-labelledby="standings-heading"
                className="flex-1 min-h-0 flex flex-col gap-2.5"
              >
                <header className="flex items-center justify-between gap-2 shrink-0">
                  <h2 id="standings-heading" className="font-headline text-[20px] text-on-surface">
                    Tabla de posiciones
                  </h2>
                  <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                    {sortedPlayers.length}{' '}
                    {sortedPlayers.length === 1 ? 'jugador' : 'jugadores'}
                  </span>
                </header>

                <ul className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 pr-1">
                  {sortedPlayers.map((p, idx) => {
                    const avatarStyle =
                      PLAYER_AVATAR_STYLES[p.colorIndex % PLAYER_AVATAR_STYLES.length];
                    return (
                      <li
                        key={p.id}
                        className={`p-2.5 px-3.5 rounded-lg bg-surface-container-high border flex items-center justify-between gap-3 ${
                          idx === 0 ? 'border-primary' : 'border-outline-variant'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`font-headline text-[18px] w-6 text-center tabular-nums ${
                              idx === 0 ? 'text-accent-amber' : 'text-on-surface-variant'
                            }`}
                          >
                            {idx + 1}°
                          </span>
                          <div
                            className={`w-9 h-9 rounded-full ${avatarStyle} flex items-center justify-center shrink-0 font-title text-[15px] font-semibold`}
                          >
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-title text-[15px] leading-tight font-semibold text-on-surface truncate">
                              {p.name} {p.id === myId ? '(vos)' : ''}
                            </span>
                            <span
                              className={`font-body text-[12px] leading-tight ${
                                p.lastRoundDelta > 0 ? 'text-tertiary' : 'text-on-surface-variant'
                              }`}
                            >
                              {p.lastRoundDelta > 0
                                ? `+${p.lastRoundDelta} pts esta ronda`
                                : 'Sin puntos esta ronda'}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-[18px] font-semibold text-on-surface tabular-nums shrink-0">
                          {p.score} pts
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Panel 2: Podio 1°, 2°, 3° */}
            {viewMode === 'podium' && (
              <section
                aria-labelledby="podium-heading"
                className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3 pr-1"
              >
                <header className="flex items-center justify-between gap-2 shrink-0">
                  <h2 id="podium-heading" className="font-headline text-[20px] text-on-surface">
                    {isFinished ? 'Podio final de la partida' : 'Podio parcial'}
                  </h2>
                  <span className="font-label text-[12px] font-semibold text-accent-amber">
                    {room.currentRound} de {room.totalRounds} rondas completadas
                  </span>
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  {/* 2° Lugar */}
                  {sortedPlayers[1] && (
                    <div className="order-2 sm:order-1 p-3 rounded-xl bg-surface-container-high border border-outline-variant flex flex-col items-center text-center gap-1.5">
                      <span className="font-label text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface-container-highest text-on-surface">
                        2° Puesto
                      </span>
                      <div
                        className={`w-10 h-10 rounded-full ${
                          PLAYER_AVATAR_STYLES[
                            sortedPlayers[1].colorIndex % PLAYER_AVATAR_STYLES.length
                          ]
                        } flex items-center justify-center font-title text-[18px] font-semibold`}
                      >
                        {sortedPlayers[1].name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-title text-[15px] font-semibold text-on-surface truncate max-w-full">
                        {sortedPlayers[1].name}
                      </span>
                      <span className="font-mono text-[15px] font-semibold text-on-surface-variant tabular-nums">
                        {sortedPlayers[1].score} pts
                      </span>
                    </div>
                  )}

                  {/* 1° Lugar */}
                  {sortedPlayers[0] && (
                    <div
                      className={`${
                        sortedPlayers.length === 1 ? 'sm:col-span-3' : 'order-1 sm:order-2'
                      } p-4 rounded-xl bg-surface-container-highest border-2 border-accent-amber flex flex-col items-center text-center gap-1.5 ${
                        hasAnyChampion ? 'animate-champion-glow' : ''
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-[22px] text-accent-amber ${
                          hasAnyChampion ? 'animate-crown-float' : ''
                        }`}
                        aria-hidden="true"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        crown
                      </span>
                      <span className="font-label text-[11px] font-semibold px-3 py-0.5 rounded-full bg-accent-amber text-on-accent-amber">
                        1° Campeón
                      </span>
                      <div
                        className={`w-12 h-12 rounded-full ${
                          PLAYER_AVATAR_STYLES[
                            sortedPlayers[0].colorIndex % PLAYER_AVATAR_STYLES.length
                          ]
                        } flex items-center justify-center font-title text-[18px] font-semibold`}
                      >
                        {sortedPlayers[0].name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-title text-[18px] font-semibold text-on-surface truncate max-w-full">
                        {sortedPlayers[0].name}
                      </span>
                      <span className="font-mono text-[18px] font-semibold text-accent-amber tabular-nums">
                        {sortedPlayers[0].score} pts
                      </span>
                    </div>
                  )}

                  {/* 3° Lugar */}
                  {sortedPlayers[2] && (
                    <div className="order-3 p-3 rounded-xl bg-surface-container-high border border-outline-variant flex flex-col items-center text-center gap-1.5">
                      <span className="font-label text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface-container-highest text-on-surface">
                        3° Puesto
                      </span>
                      <div
                        className={`w-10 h-10 rounded-full ${
                          PLAYER_AVATAR_STYLES[
                            sortedPlayers[2].colorIndex % PLAYER_AVATAR_STYLES.length
                          ]
                        } flex items-center justify-center font-title text-[18px] font-semibold`}
                      >
                        {sortedPlayers[2].name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-title text-[15px] font-semibold text-on-surface truncate max-w-full">
                        {sortedPlayers[2].name}
                      </span>
                      <span className="font-mono text-[15px] font-semibold text-on-surface-variant tabular-nums">
                        {sortedPlayers[2].score} pts
                      </span>
                    </div>
                  )}
                </div>

                {/* 4° Lugar */}
                {sortedPlayers[3] && (
                  <div className="px-3.5 py-2 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-label text-[13px] font-semibold text-outline tabular-nums">
                        4°
                      </span>
                      <div
                        className={`w-7 h-7 rounded-full ${
                          PLAYER_AVATAR_STYLES[
                            sortedPlayers[3].colorIndex % PLAYER_AVATAR_STYLES.length
                          ]
                        } flex items-center justify-center font-label text-[13px] font-semibold`}
                      >
                        {sortedPlayers[3].name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-body text-[14px] text-on-surface">
                        {sortedPlayers[3].name}
                      </span>
                    </div>
                    <span className="font-mono text-[15px] font-semibold text-on-surface-variant tabular-nums">
                      {sortedPlayers[3].score} pts
                    </span>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Pie de tarjeta */}
          <footer className="pt-3 border-t border-outline-variant flex flex-wrap items-center justify-between gap-3 shrink-0">
            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={onBackToLobby}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-md bg-surface-container-high text-on-surface border border-outline-variant font-label text-[14px] font-semibold hover:bg-surface-container-highest transition cursor-pointer"
                >
                  <span>Volver a la sala</span>
                </button>

                <button
                  type="button"
                  onClick={isFinished ? onPlayAgain : onNextRound}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-primary-container text-on-primary-container font-label text-[14px] font-semibold hover:bg-inverse-primary active:scale-95 transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {isFinished ? 'replay' : 'arrow_forward'}
                  </span>
                  <span>{isFinished ? 'Jugar de nuevo' : 'Siguiente ronda'}</span>
                </button>
              </>
            ) : (
              <span className="font-body text-[14px] text-on-surface-variant ml-auto">
                Esperando a que el anfitrión continúe...
              </span>
            )}
          </footer>
        </article>
      </main>
    </div>
  );
};
