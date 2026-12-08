import React, { useEffect, useState } from 'react';
import { CATEGORY_ICONS, PLAYER_AVATAR_STYLES, RoomState } from '../types';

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

  return (
    <div className="min-h-screen flex flex-col px-4 py-6 md:px-8 md:py-6 gap-6">
      {/* Header superior */}
      <header className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                quiz
              </span>
            </div>
            <span className="font-headline text-[24px] leading-[30px] text-on-surface">
              ¿Quién es?
            </span>
          </div>

          <div className="h-6 w-px bg-outline-variant hidden sm:block" aria-hidden="true" />

          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-surface-container-highest text-on-surface font-label text-[14px] font-semibold tabular-nums">
            <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
              flag
            </span>
            <span>
              {isFinished && viewMode === 'podium'
                ? 'Partida finalizada'
                : `Ronda ${room.currentRound} de ${room.totalRounds}`}
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label text-[14px] font-semibold">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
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
            className={`px-4 py-1.5 rounded-full font-label text-[12px] font-semibold transition cursor-pointer ${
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
            className={`px-4 py-1.5 rounded-full font-label text-[12px] font-semibold transition cursor-pointer ${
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
      <main className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch my-auto">
        {/* Columna izquierda: Personaje Revelado + Dato curioso */}
        <article className="lg:col-span-5 h-full p-6 rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold text-tertiary">
                Personaje revelado
              </span>
              <span
                className="material-symbols-outlined text-[20px] text-tertiary"
                aria-hidden="true"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                verified
              </span>
            </header>

            <div className="w-full aspect-square rounded-lg overflow-hidden bg-surface-container-lowest border border-outline-variant">
              {room.imageUrl && (
                <img
                  src={room.imageUrl}
                  alt={result.character.name}
                  className="w-full h-full object-cover object-top"
                />
              )}
            </div>

            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-[32px] leading-[38px] text-on-surface text-balance">
                {result.character.name}
              </h1>
              <p className="font-body text-[14px] text-on-surface-variant">
                {result.character.subtitle}
              </p>
            </div>
          </div>

          <aside
            className="p-4 rounded-lg bg-surface-container-high border border-outline-variant flex flex-col gap-1"
            aria-label="Dato curioso"
          >
            <div className="flex items-center gap-1.5 text-accent-amber">
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                lightbulb
              </span>
              <span className="font-label text-[14px] font-semibold">Dato curioso</span>
            </div>
            <p className="font-body text-[14px] leading-[20px] text-on-surface text-pretty">
              {result.character.funFact}
            </p>
          </aside>
        </article>

        {/* Columna derecha: Ganador + Posiciones / Podio + Acciones */}
        <article className="lg:col-span-7 h-full p-6 rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-6">
            {/* Destacado ganador de la ronda */}
            {winnerPlayer ? (
              <section
                aria-label="Ganador de la ronda"
                className="p-4 rounded-lg bg-tertiary-container text-on-tertiary-container flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-full ${
                      PLAYER_AVATAR_STYLES[winnerPlayer.colorIndex % PLAYER_AVATAR_STYLES.length]
                    } flex items-center justify-center shrink-0 font-title text-[20px] font-semibold border-2 border-on-tertiary-container`}
                  >
                    {winnerPlayer.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-title text-[20px] font-semibold">
                      ¡{winnerPlayer.name} adivinó primero!
                    </span>
                    <span className="font-body text-[14px]">
                      Acertó en la Pista {result.clueUsed}
                    </span>
                  </div>
                </div>
                <span className="font-headline text-[24px] px-4 py-1 rounded-full bg-surface-container-lowest text-tertiary tabular-nums">
                  +{result.pointsAwarded} pts
                </span>
              </section>
            ) : (
              <section
                aria-label="Resultado de la ronda"
                className="p-4 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-between gap-4"
              >
                <div className="flex flex-col">
                  <span className="font-title text-[18px] font-semibold text-on-surface">
                    ¡Se acabaron las 5 pistas!
                  </span>
                  <span className="font-body text-[14px] text-on-surface-variant">
                    Nadie logró adivinar al personaje en esta ronda.
                  </span>
                </div>
                <span className="font-headline text-[20px] px-4 py-1 rounded-full bg-surface-container-lowest text-outline tabular-nums">
                  0 pts
                </span>
              </section>
            )}

            {/* Panel 1: Tabla de posiciones */}
            {viewMode === 'round' && (
              <section aria-labelledby="standings-heading" className="flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2">
                  <h2 id="standings-heading" className="font-headline text-[24px] text-on-surface">
                    Tabla de posiciones
                  </h2>
                  <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                    {sortedPlayers.length}{' '}
                    {sortedPlayers.length === 1 ? 'jugador' : 'jugadores'}
                  </span>
                </header>

                <ul className="flex flex-col gap-2">
                  {sortedPlayers.map((p, idx) => {
                    const avatarStyle =
                      PLAYER_AVATAR_STYLES[p.colorIndex % PLAYER_AVATAR_STYLES.length];
                    return (
                      <li
                        key={p.id}
                        className={`p-4 rounded-lg bg-surface-container-high border flex items-center justify-between gap-4 ${
                          idx === 0 ? 'border-primary' : 'border-outline-variant'
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span
                            className={`font-headline text-[20px] w-7 text-center tabular-nums ${
                              idx === 0 ? 'text-accent-amber' : 'text-on-surface-variant'
                            }`}
                          >
                            {idx + 1}°
                          </span>
                          <div
                            className={`w-10 h-10 rounded-full ${avatarStyle} flex items-center justify-center shrink-0 font-title text-[16px] font-semibold`}
                          >
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-title text-[16px] font-semibold text-on-surface truncate">
                              {p.name} {p.id === myId ? '(vos)' : ''}
                            </span>
                            <span
                              className={`font-body text-[14px] ${
                                p.lastRoundDelta > 0 ? 'text-tertiary' : 'text-on-surface-variant'
                              }`}
                            >
                              {p.lastRoundDelta > 0
                                ? `+${p.lastRoundDelta} pts esta ronda`
                                : 'Sin puntos esta ronda'}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-[20px] font-semibold text-on-surface tabular-nums shrink-0">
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
              <section aria-labelledby="podium-heading" className="flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2">
                  <h2 id="podium-heading" className="font-headline text-[24px] text-on-surface">
                    {isFinished ? 'Podio final de la partida' : 'Podio parcial'}
                  </h2>
                  <span className="font-label text-[12px] font-semibold text-accent-amber">
                    {room.currentRound} de {room.totalRounds} rondas completadas
                  </span>
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-2">
                  {/* 2° Lugar */}
                  {sortedPlayers[1] && (
                    <div className="order-2 sm:order-1 p-4 rounded-xl bg-surface-container-high border border-outline-variant flex flex-col items-center text-center gap-2">
                      <span className="font-label text-[12px] font-semibold px-2.5 py-1 rounded-full bg-surface-container-highest text-on-surface">
                        2° Puesto
                      </span>
                      <div
                        className={`w-12 h-12 rounded-full ${
                          PLAYER_AVATAR_STYLES[
                            sortedPlayers[1].colorIndex % PLAYER_AVATAR_STYLES.length
                          ]
                        } flex items-center justify-center font-title text-[20px] font-semibold`}
                      >
                        {sortedPlayers[1].name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-title text-[16px] font-semibold text-on-surface">
                        {sortedPlayers[1].name}
                      </span>
                      <span className="font-mono text-[16px] font-semibold text-on-surface-variant tabular-nums">
                        {sortedPlayers[1].score} pts
                      </span>
                    </div>
                  )}

                  {/* 1° Lugar */}
                  {sortedPlayers[0] && (
                    <div
                      className={`${
                        sortedPlayers.length === 1 ? 'sm:col-span-3' : 'order-1 sm:order-2'
                      } p-6 rounded-xl bg-surface-container-highest border-2 border-accent-amber flex flex-col items-center text-center gap-2`}
                    >
                      <span
                        className="material-symbols-outlined text-[24px] text-accent-amber"
                        aria-hidden="true"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        crown
                      </span>
                      <span className="font-label text-[12px] font-semibold px-4 py-1 rounded-full bg-accent-amber text-on-accent-amber">
                        1° Campeón
                      </span>
                      <div
                        className={`w-14 h-14 rounded-full ${
                          PLAYER_AVATAR_STYLES[
                            sortedPlayers[0].colorIndex % PLAYER_AVATAR_STYLES.length
                          ]
                        } flex items-center justify-center font-title text-[20px] font-semibold`}
                      >
                        {sortedPlayers[0].name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-title text-[20px] font-semibold text-on-surface">
                        {sortedPlayers[0].name}
                      </span>
                      <span className="font-mono text-[20px] font-semibold text-accent-amber tabular-nums">
                        {sortedPlayers[0].score} pts
                      </span>
                    </div>
                  )}

                  {/* 3° Lugar */}
                  {sortedPlayers[2] && (
                    <div className="order-3 p-4 rounded-xl bg-surface-container-high border border-outline-variant flex flex-col items-center text-center gap-2">
                      <span className="font-label text-[12px] font-semibold px-2.5 py-1 rounded-full bg-surface-container-highest text-on-surface">
                        3° Puesto
                      </span>
                      <div
                        className={`w-12 h-12 rounded-full ${
                          PLAYER_AVATAR_STYLES[
                            sortedPlayers[2].colorIndex % PLAYER_AVATAR_STYLES.length
                          ]
                        } flex items-center justify-center font-title text-[20px] font-semibold`}
                      >
                        {sortedPlayers[2].name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-title text-[16px] font-semibold text-on-surface">
                        {sortedPlayers[2].name}
                      </span>
                      <span className="font-mono text-[16px] font-semibold text-on-surface-variant tabular-nums">
                        {sortedPlayers[2].score} pts
                      </span>
                    </div>
                  )}
                </div>

                {/* 4° Lugar */}
                {sortedPlayers[3] && (
                  <div className="px-4 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-label text-[14px] font-semibold text-outline tabular-nums">
                        4°
                      </span>
                      <div
                        className={`w-8 h-8 rounded-full ${
                          PLAYER_AVATAR_STYLES[
                            sortedPlayers[3].colorIndex % PLAYER_AVATAR_STYLES.length
                          ]
                        } flex items-center justify-center font-label text-[14px] font-semibold`}
                      >
                        {sortedPlayers[3].name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-body text-[14px] text-on-surface">
                        {sortedPlayers[3].name}
                      </span>
                    </div>
                    <span className="font-mono text-[16px] font-semibold text-on-surface-variant tabular-nums">
                      {sortedPlayers[3].score} pts
                    </span>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Pie de tarjeta */}
          <footer className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-between gap-4">
            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={onBackToLobby}
                  className="inline-flex items-center justify-center gap-1.5 px-6 py-3.5 rounded-md bg-surface-container-high text-on-surface border border-outline-variant font-label text-[14px] font-semibold hover:bg-surface-container-highest transition cursor-pointer"
                >
                  <span>Volver a la sala</span>
                </button>

                <button
                  type="button"
                  onClick={isFinished ? onPlayAgain : onNextRound}
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-md bg-primary-container text-on-primary-container font-label text-[14px] font-semibold hover:bg-inverse-primary active:scale-95 transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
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
