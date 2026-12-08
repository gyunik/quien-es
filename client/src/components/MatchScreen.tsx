import React, { useEffect, useState } from 'react';
import { CATEGORY_ICONS, PLAYER_AVATAR_STYLES, RoomState } from '../types';

interface MatchScreenProps {
  room: RoomState;
  myId: string;
  onSubmitGuess: (text: string) => void;
  onNextClueOrPass: () => void;
  onLeaveRoom: () => void;
  error: string | null;
}

export const MatchScreen: React.FC<MatchScreenProps> = ({
  room,
  myId,
  onSubmitGuess,
  onNextClueOrPass,
  onLeaveRoom,
  error,
}) => {
  const [guessText, setGuessText] = useState('');
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    setImageLoaded(false);
  }, [room.imageUrl]);

  const isMyTurn = room.currentTurnPlayerId === myId;
  const openCount = room.openTiles.filter(Boolean).length;
  const categoryIcon = CATEGORY_ICONS[room.roundCategory] || 'category';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMyTurn || !guessText.trim()) return;
    onSubmitGuess(guessText.trim());
    setGuessText('');
  };

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col px-4 py-2.5 md:px-6 md:py-3 gap-2.5">
      {/* Barra superior */}
      <header className="w-full max-w-6xl mx-auto flex flex-col gap-2 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  quiz
                </span>
              </div>
              <span className="font-headline text-[21px] leading-[26px] text-on-surface">
                ¿Quién es?
              </span>
            </div>

            <div className="h-5 w-px bg-outline-variant hidden sm:block" aria-hidden="true" />

            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-surface-container-highest text-on-surface font-label text-[13px] font-semibold tabular-nums">
              <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
                flag
              </span>
              <span>
                Ronda {room.currentRound} de {room.totalRounds}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-[12px] font-semibold">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {categoryIcon}
              </span>
              <span>
                {room.roundCategory} · {room.roundDifficulty}
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md bg-surface-container-high text-on-surface border border-outline-variant font-label text-[13px] font-semibold hover:bg-surface-container-highest transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              logout
            </span>
            <span>Salir</span>
          </button>
        </div>

        {/* Tarjetas compactas de hasta 4 jugadores */}
        <section
          aria-label="Puntajes de jugadores"
          className="grid grid-cols-2 lg:grid-cols-4 gap-2"
        >
          {room.players.map((p) => {
            const isTurn = p.id === room.currentTurnPlayerId;
            const avatarStyle = PLAYER_AVATAR_STYLES[p.colorIndex % PLAYER_AVATAR_STYLES.length];
            return (
              <div
                key={p.id}
                className={`py-1 px-2.5 rounded-lg bg-surface-container border flex items-center justify-between gap-2 transition ${
                  isTurn ? 'border-primary ring-1 ring-primary/40' : 'border-outline-variant'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-full ${avatarStyle} flex items-center justify-center shrink-0 font-title text-[13px] font-semibold`}
                  >
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-[14px] leading-tight font-semibold text-on-surface truncate">
                      {p.name} {p.id === myId ? '(vos)' : ''}
                    </span>
                    <span
                      className={`font-label text-[11px] leading-tight font-semibold ${
                        isTurn ? 'text-primary' : 'text-outline'
                      }`}
                    >
                      {isTurn ? (p.id === myId ? 'Tu turno' : 'Jugando...') : 'En espera'}
                    </span>
                  </div>
                </div>
                <span
                  className={`font-mono text-[14px] font-semibold tabular-nums shrink-0 ${
                    isTurn ? 'text-on-surface' : 'text-on-surface-variant'
                  }`}
                >
                  {p.score} pts
                </span>
              </div>
            );
          })}
        </section>
      </header>

      {/* Cuerpo principal de juego: 2 columnas */}
      <main className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] gap-3 items-stretch flex-1 min-h-0">
        {/* Columna izquierda: Imagen Misteriosa */}
        <article className="lg:col-span-5 h-full min-h-0 overflow-hidden p-3.5 rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-2.5">
          <header className="flex items-center justify-between gap-2 shrink-0">
            <h1 className="font-headline text-[19px] text-on-surface">Imagen Misteriosa</h1>
            <span className="font-label text-[12px] font-semibold text-on-surface-variant tabular-nums">
              {openCount} / 12 bloques descubiertos
            </span>
          </header>

          {/* Marco cuadrado fijo anclado arriba y adaptado al alto disponible */}
          <div className="flex-1 min-h-0 w-full flex items-start justify-center lg:[container-type:size]">
            <div className="relative w-full max-w-[340px] aspect-square lg:max-w-none lg:w-[min(100cqw,100cqh)] lg:h-[min(100cqw,100cqh)] rounded-lg overflow-hidden bg-surface-container-lowest border border-outline-variant select-none">
              {room.imageUrl && (
                <img
                  src={room.imageUrl}
                  alt="Personaje misterioso"
                  draggable={false}
                  onLoad={() => setImageLoaded(true)}
                  onError={() => setImageLoaded(true)}
                  className={`w-full h-full object-cover object-top transition-opacity duration-200 ${
                    imageLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
              <div className="absolute inset-0 grid grid-cols-4 grid-rows-3 gap-0.5 p-0.5">
                {room.openTiles.map((isOpen, idx) => (
                  <div
                    key={idx}
                    className={`rounded-sm flex items-center justify-center transition-opacity duration-300 ${
                      isOpen
                        ? 'opacity-0 pointer-events-none'
                        : 'bg-surface-container-high border border-outline-variant'
                    }`}
                  >
                    {!isOpen && (
                      <span className="font-headline text-[26px] text-primary">?</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Barra destacada de Puntos en juego */}
          <div className="w-full px-4 py-2 rounded-lg bg-accent-amber text-on-accent-amber flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                stars
              </span>
              <span className="font-title text-[14px] font-semibold">Puntos en juego:</span>
            </div>
            <span className="font-headline text-[19px] tabular-nums">{room.pointsInPlay} pts</span>
          </div>
        </article>

        {/* Columna derecha: Pistas + Respuesta + Historial */}
        <article className="lg:col-span-7 h-full min-h-0 overflow-hidden p-3.5 rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-between gap-2.5">
          {/* Pistas reveladas */}
          <section className="flex-1 min-h-0 flex flex-col gap-1.5" aria-labelledby="clues-heading">
            <header className="flex items-center justify-between gap-2 shrink-0">
              <h2 id="clues-heading" className="font-headline text-[19px] text-on-surface">
                Pistas reveladas
              </h2>
              <span className="font-label text-[12px] font-semibold px-3 py-0.5 rounded-full bg-surface-container-highest text-tertiary tabular-nums">
                {room.revealedClues.length} / 5 pistas
              </span>
            </header>

            <ul className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-1.5 pr-1">
              {room.revealedClues.map((clue, idx) => (
                <li
                  key={idx}
                  className="p-2.5 rounded-lg bg-surface-container-high border border-outline-variant flex items-start gap-2.5"
                >
                  <span className="font-label text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary-container text-on-primary-container shrink-0 mt-0.5">
                    Pista {idx + 1}
                  </span>
                  <p className="font-body text-[14px] leading-[19px] text-on-surface text-pretty">
                    {clue}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* Zona de respuesta */}
          <section className="flex flex-col gap-1.5 shrink-0" aria-label="Responder quién es">
            {error && (
              <div className="px-3 py-1 rounded-md bg-error-container text-on-error-container text-[12px]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
              <label className="flex flex-col gap-1 w-full">
                <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                  {isMyTurn
                    ? 'Tu respuesta (acepta minúsculas, solo apellido y errores leves)'
                    : 'Esperando el turno del otro jugador...'}
                </span>
                <input
                  type="text"
                  value={guessText}
                  onChange={(e) => setGuessText(e.target.value)}
                  disabled={!isMyTurn}
                  placeholder={
                    isMyTurn
                      ? 'Escribí el nombre o apellido...'
                      : 'Aguardá tu turno para responder...'
                  }
                  className="w-full px-3.5 py-2 rounded-md bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant font-body text-[14px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary disabled:opacity-50"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <button
                  type="submit"
                  disabled={!isMyTurn || !guessText.trim()}
                  className="sm:col-span-6 inline-flex items-center justify-center gap-2 px-5 py-2 rounded-md bg-primary-container text-on-primary-container font-label text-[13px] font-semibold hover:bg-inverse-primary active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    bolt
                  </span>
                  <span>Arriesgar</span>
                </button>

                <button
                  type="button"
                  disabled={!isMyTurn}
                  onClick={onNextClueOrPass}
                  className="sm:col-span-6 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant font-label text-[13px] font-semibold hover:bg-surface-container-highest active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    skip_next
                  </span>
                  <span>
                    {room.clueIndex >= 5 ? 'Pasar turno' : 'Siguiente pista / Pasar'}
                  </span>
                </button>
              </div>
            </form>
          </section>

          {/* Mini historial */}
          <section
            className="pt-2 border-t border-outline-variant flex flex-col gap-1 shrink-0"
            aria-labelledby="history-heading"
          >
            <h3
              id="history-heading"
              className="font-label text-[12px] font-semibold text-on-surface-variant"
            >
              Intentos recientes
            </h3>
            <ul className="flex flex-col gap-1 max-h-[68px] overflow-y-auto pr-1">
              {room.attempts.length === 0 ? (
                <li className="px-3 py-1.5 rounded-md bg-surface-container-low text-[13px] text-outline">
                  Todavía no hubo intentos en esta ronda.
                </li>
              ) : (
                room.attempts.map((att) => (
                  <li
                    key={att.id}
                    className="px-3 py-1.5 rounded-md bg-surface-container-low flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`material-symbols-outlined text-[16px] shrink-0 ${
                          att.type === 'pass'
                            ? 'text-outline'
                            : att.correct
                              ? 'text-tertiary'
                              : 'text-error'
                        }`}
                        aria-hidden="true"
                      >
                        {att.type === 'pass'
                          ? 'fast_forward'
                          : att.correct
                            ? 'check_circle'
                            : 'cancel'}
                      </span>
                      <span className="font-body text-[13px] text-on-surface truncate">
                        {att.type === 'pass'
                          ? `${att.playerName} ${att.text}`
                          : `${att.playerName} arriesgó "${att.text}"`}
                      </span>
                    </div>
                    <span
                      className={`font-label text-[12px] font-semibold shrink-0 ${
                        att.type === 'pass'
                          ? 'text-outline'
                          : att.correct
                            ? 'text-tertiary'
                            : 'text-error'
                      }`}
                    >
                      {att.type === 'pass' ? 'Pasó' : att.correct ? '¡Correcto!' : 'Incorrecto'}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </section>
        </article>
      </main>
    </div>
  );
};
