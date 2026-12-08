import React, { useState } from 'react';

interface HomeScreenProps {
  onCreateRoom: (name: string) => void;
  onJoinRoom: (code: string, name: string) => void;
  error: string | null;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onCreateRoom,
  onJoinRoom,
  error,
}) => {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = error || localError;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setLocalError('Ingresá tu nombre para crear una sala.');
      return;
    }
    setLocalError(null);
    onCreateRoom(name.trim());
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setLocalError('Ingresá tu nombre arriba antes de unirte.');
      return;
    }
    if (joinCode.trim().length < 4) {
      setLocalError('Ingresá un código de 4 letras o números para unirte.');
      return;
    }
    setLocalError(null);
    onJoinRoom(joinCode.trim(), name.trim());
  };

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col justify-between px-4 py-4 md:px-6 md:py-5 gap-3">
      {/* Header de marca */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between shrink-0">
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
        <span className="font-label text-[12px] font-semibold text-on-surface-variant px-3.5 py-1 rounded-full bg-surface-container-high border border-outline-variant">
          Trivia multijugador
        </span>
      </header>

      {/* Contenido principal centrado */}
      <main className="w-full max-w-lg mx-auto my-auto py-2 flex flex-col gap-5">
        <section className="text-center flex flex-col items-center gap-1.5">
          <h1 className="font-headline text-[30px] md:text-[42px] leading-[36px] md:leading-[48px] tracking-tight text-on-surface text-balance">
            ¿Cuánto sabés de verdad?
          </h1>
          <p className="font-body text-[15px] leading-[22px] text-on-surface-variant text-pretty max-w-prose">
            Armá una sala en segundos o sumate con el código de tus amigos para competir en vivo.
          </p>
        </section>

        {/* Tarjeta principal de Inicio */}
        <article className="w-full p-5 md:p-6 rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-5">
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 w-full">
              <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                Tu nombre
              </span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined absolute left-4 text-outline text-[20px] pointer-events-none"
                >
                  person
                </span>
                <input
                  type="text"
                  maxLength={18}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="Ej. Sofía"
                  className="w-full pl-12 pr-4 py-3.5 rounded-md bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant font-body text-[16px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary"
                />
              </div>
            </label>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-primary-container text-on-primary-container font-label text-[14px] font-semibold hover:bg-inverse-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                add_circle
              </span>
              <span>Crear sala</span>
            </button>
          </form>

          {/* Separador */}
          <div className="flex items-center gap-4" role="separator">
            <div className="h-px flex-1 bg-outline-variant" />
            <span className="font-label text-[12px] font-semibold text-outline">o</span>
            <div className="h-px flex-1 bg-outline-variant" />
          </div>

          {/* Sección Unirse con código */}
          <section aria-labelledby="join-heading" className="flex flex-col gap-2">
            <h2 id="join-heading" className="font-title text-[16px] font-semibold text-on-surface">
              Unirse con código
            </h2>
            <form onSubmit={handleJoin} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-stretch">
              <label className="sm:col-span-7 flex flex-col">
                <span className="sr-only">Código de 4 letras</span>
                <input
                  type="text"
                  maxLength={4}
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                    if (localError) setLocalError(null);
                  }}
                  placeholder="KL49"
                  aria-label="Código de 4 letras"
                  className="w-full h-full px-4 py-3.5 rounded-md bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant font-mono text-[16px] font-semibold uppercase tracking-widest text-center focus:outline-none focus:border-tertiary focus:ring-2 focus:ring-tertiary"
                />
              </label>
              <button
                type="submit"
                className="sm:col-span-5 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-surface-container-high text-on-surface border border-outline-variant font-label text-[14px] font-semibold hover:bg-surface-container-highest active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tertiary transition cursor-pointer"
              >
                <span>Unirse</span>
              </button>
            </form>
          </section>

          {displayError && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-md bg-error-container text-on-error-container flex items-center gap-2 text-[14px]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                error
              </span>
              <span>{displayError}</span>
            </div>
          )}
        </article>
      </main>

      {/* Footer discreto */}
      <footer className="w-full max-w-5xl mx-auto text-center">
        <p className="font-body text-[14px] text-outline">
          De 1 a 4 jugadores por sala · Personajes ocultos e imagen progresiva
        </p>
      </footer>
    </div>
  );
};
