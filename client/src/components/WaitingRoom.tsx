import React, { useState } from 'react';
import { CATEGORY_ICONS, PLAYER_AVATAR_STYLES, RoomState } from '../types';

interface WaitingRoomProps {
  room: RoomState;
  myId: string;
  onUpdateConfig: (category: string, difficulty: string, rounds: number) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  error: string | null;
}

export const WaitingRoom: React.FC<WaitingRoomProps> = ({
  room,
  myId,
  onUpdateConfig,
  onStartGame,
  onLeaveRoom,
  error,
}) => {
  const [copied, setCopied] = useState(false);
  const me = room.players.find((p) => p.id === myId);
  const isHost = Boolean(me?.isHost);

  const handleCopy = () => {
    navigator.clipboard.writeText(room.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const emptySlots = Math.max(0, 4 - room.players.length);

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col px-4 py-3 md:px-6 md:py-4 gap-3">
      {/* Header de sala */}
      <header className="w-full max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 shrink-0">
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

        <button
          type="button"
          onClick={onLeaveRoom}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant font-label text-[13px] font-semibold hover:bg-surface-container-highest transition cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Salir de la sala</span>
        </button>
      </header>

      {/* Contenido principal */}
      <main className="w-full max-w-5xl mx-auto flex flex-col gap-4 my-auto flex-1 min-h-0 justify-center">
        {/* Banner superior: Código de sala grande copiable */}
        <section
          aria-label="Código de sala"
          className="w-full p-4 rounded-xl bg-surface-container border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0"
        >
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              Código de la sala
            </span>
            <p className="font-body text-[13px] text-outline">
              Compartí este código con hasta 3 amigos para que se unan (o jugá solo).
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="px-5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center">
              <span className="font-mono text-[26px] md:text-[32px] font-bold tracking-[4px] text-tertiary select-all">
                {room.code}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-surface-container-high text-on-surface border border-outline-variant font-label text-[13px] font-semibold hover:bg-surface-container-highest active:scale-95 transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? '¡Copiado!' : 'Copiar'}</span>
            </button>
          </div>
        </section>

        {/* Grilla de 2 columnas: Jugadores + Configuración */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch min-h-0">
          {/* Columna izquierda: Lista de hasta 4 jugadores */}
          <article className="lg:col-span-5 h-full p-4 rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex flex-col gap-0.5">
                <h1 className="font-headline text-[20px] text-on-surface">Jugadores</h1>
                <p className="font-body text-[13px] text-on-surface-variant">
                  Sala de espera en vivo
                </p>
              </div>
              <span className="inline-flex items-center justify-center px-3 py-0.5 rounded-full bg-surface-container-highest text-on-surface font-mono text-[12px] font-semibold tabular-nums">
                {room.players.length}/4
              </span>
            </header>

            <ul className="flex flex-col gap-2 flex-1 justify-center" aria-label="Lista de jugadores">
              {room.players.map((p) => {
                const avatarStyle = PLAYER_AVATAR_STYLES[p.colorIndex % PLAYER_AVATAR_STYLES.length];
                return (
                  <li
                    key={p.id}
                    className="p-2.5 px-3.5 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full ${avatarStyle} flex items-center justify-center shrink-0 font-title text-[15px] font-semibold`}
                      >
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-[15px] leading-tight font-semibold text-on-surface truncate">
                          {p.name}
                        </span>
                        <span
                          className={`font-body text-[12px] leading-tight ${
                            p.id === myId ? 'text-on-surface-variant' : 'text-tertiary'
                          }`}
                        >
                          {p.id === myId ? 'Vos' : 'Listo'}
                        </span>
                      </div>
                    </div>
                    {p.isHost && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-accent-amber text-on-accent-amber font-label text-[11px] font-semibold shrink-0">
                        <span
                          className="material-symbols-outlined text-[13px]"
                          aria-hidden="true"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          crown
                        </span>
                        <span>Anfitrión</span>
                      </span>
                    )}
                  </li>
                );
              })}

              {Array.from({ length: emptySlots }).map((_, idx) => (
                <li
                  key={`empty-${idx}`}
                  className="p-2.5 px-3.5 rounded-lg bg-surface-container-low border border-dashed border-outline-variant flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-full bg-surface-container-high text-outline flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      person_add
                    </span>
                  </div>
                  <span className="font-body text-[13px] text-outline">
                    Esperando jugador...
                  </span>
                </li>
              ))}
            </ul>
          </article>

          {/* Columna derecha: Panel de configuración */}
          <article className="lg:col-span-7 h-full p-4 rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-4">
              <header className="flex flex-col gap-0.5">
                <h2 className="font-headline text-[20px] text-on-surface">
                  Configuración de la partida
                </h2>
                <p className="font-body text-[13px] text-on-surface-variant">
                  {isHost
                    ? 'Elegí la categoría, dificultad y rondas antes de empezar.'
                    : 'Solo el anfitrión puede ajustar estas opciones antes de empezar.'}
                </p>
              </header>

              {/* Categoría */}
              <section className="flex flex-col gap-2">
                <span className="font-label text-[13px] font-semibold text-on-surface">
                  Categoría
                </span>
                <div className="flex flex-wrap gap-2">
                  {room.categories.map((cat) => {
                    const selected = room.config.category === cat;
                    const icon = CATEGORY_ICONS[cat] || 'category';
                    return (
                      <button
                        key={cat}
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateConfig(cat, room.config.difficulty, room.config.rounds)
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border font-label text-[13px] font-semibold transition ${
                          selected
                            ? 'bg-primary-container text-on-primary-container border-primary'
                            : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:bg-surface-container-highest hover:text-on-surface'
                        } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-85'}`}
                      >
                        {cat !== 'Todas' && (
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            {icon}
                          </span>
                        )}
                        <span>{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Dificultad y Rondas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <section className="flex flex-col gap-2">
                  <span className="font-label text-[13px] font-semibold text-on-surface">
                    Dificultad
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {room.difficulties.map((diff) => {
                      const selected = room.config.difficulty === diff;
                      return (
                        <button
                          key={diff}
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onUpdateConfig(room.config.category, diff, room.config.rounds)
                          }
                          className={`inline-flex items-center justify-center px-3.5 py-1.5 rounded-full border font-label text-[13px] font-semibold transition ${
                            selected
                              ? 'bg-primary-container text-on-primary-container border-primary'
                              : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:bg-surface-container-highest hover:text-on-surface'
                          } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-85'}`}
                        >
                          <span>{diff}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="flex flex-col gap-2">
                  <span className="font-label text-[13px] font-semibold text-on-surface">
                    Rondas
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {room.roundOptions.map((rnd) => {
                      const selected = room.config.rounds === rnd;
                      return (
                        <button
                          key={rnd}
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onUpdateConfig(room.config.category, room.config.difficulty, rnd)
                          }
                          className={`inline-flex items-center justify-center px-3.5 py-1.5 rounded-full border font-label text-[13px] font-semibold tabular-nums transition ${
                            selected
                              ? 'bg-primary-container text-on-primary-container border-primary'
                              : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:bg-surface-container-highest hover:text-on-surface'
                          } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-85'}`}
                        >
                          <span>{rnd}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {error && (
                <div className="px-3.5 py-2 rounded-md bg-error-container text-on-error-container text-[13px]">
                  {error}
                </div>
              )}
            </div>

            <footer className="pt-3 border-t border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="font-body text-[13px] text-on-surface-variant">
                {room.config.category} · {room.config.difficulty} · {room.config.rounds} rondas
              </span>
              {isHost ? (
                <button
                  type="button"
                  onClick={onStartGame}
                  className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-md bg-primary-container text-on-primary-container font-label text-[14px] font-semibold hover:bg-inverse-primary active:scale-95 transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    play_arrow
                  </span>
                  <span>Iniciar partida</span>
                </button>
              ) : (
                <span className="font-label text-[13px] text-tertiary">
                  Esperando que el anfitrión inicie...
                </span>
              )}
            </footer>
          </article>
        </div>
      </main>
    </div>
  );
};
