import React, { useEffect, useRef } from 'react';

interface WinCelebrationProps {
  active: boolean;
  variant?: 'round' | 'champion';
  triggerKey: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  opacity: number;
  shape: 'rect' | 'circle';
}

const PALETTE_ROUND = ['#818CF8', '#4FDBC8', '#FBBF24', '#F472B6', '#C0C1FF'];
const PALETTE_CHAMPION = ['#FBBF24', '#FDE68A', '#4FDBC8', '#818CF8', '#F472B6'];

export const WinCelebration: React.FC<WinCelebrationProps> = ({
  active,
  variant = 'round',
  triggerKey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = variant === 'champion' ? PALETTE_CHAMPION : PALETTE_ROUND;
    const particles: Particle[] = [];

    const spawnBurst = (originX: number, originY: number, angleDeg: number, spreadDeg: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = ((angleDeg + (Math.random() - 0.5) * spreadDeg) * Math.PI) / 180;
        const speed = 6 + Math.random() * (variant === 'champion' ? 11 : 9);
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          size: 5 + Math.random() * 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.25,
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.1,
          opacity: 1,
          shape: Math.random() > 0.25 ? 'rect' : 'circle',
        });
      }
    };

    const w = window.innerWidth;
    const h = window.innerHeight;
    spawnBurst(w * 0.2, h * 0.65, -62, 55, variant === 'champion' ? 55 : 38);
    spawnBurst(w * 0.8, h * 0.65, -118, 55, variant === 'champion' ? 55 : 38);

    let secondWaveTimer: number | undefined;
    if (variant === 'champion') {
      secondWaveTimer = window.setTimeout(() => {
        spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.45, -90, 120, 50);
      }, 380);
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let alive = 0;
      for (const p of particles) {
        p.vy += 0.24; // gravedad
        p.vx *= 0.985;
        p.vy *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.tilt += p.tiltSpeed;

        if (elapsed > 1800) {
          p.opacity = Math.max(0, p.opacity - 0.022);
        }

        if (p.opacity <= 0.01 || p.y > window.innerHeight + 40) continue;
        alive++;

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (alive > 0 || elapsed < 600) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (secondWaveTimer !== undefined) clearTimeout(secondWaveTimer);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };
  }, [active, variant, triggerKey]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-50"
    />
  );
};
