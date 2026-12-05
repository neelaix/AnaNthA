import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { useCelebrationStore } from '../../store/celebrationStore';

const COLORS = ['#b8a8ff', '#9d88ff', '#7d5fff', '#ffd166', '#51cf66', '#f8f7ff'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  color: string;
  life: number;
}

const ConfettiBurst: React.FC<{ seed: number }> = ({ seed }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    const originX = width / 2;
    const originY = height * 0.42;
    const particles: Particle[] = Array.from({ length: 140 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 9;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 4 + Math.random() * 7,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 1,
      };
    });

    let frame = 0;
    const gravity = 0.22;

    const render = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);
      let alive = false;

      for (const p of particles) {
        p.vy += gravity;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.spin;
        p.life -= 0.008;

        if (p.life <= 0 || p.y > height + 40) continue;
        alive = true;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }

      if (alive && frame < 300) {
        requestAnimationFrame(render);
      }
    };

    const raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [seed]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0" aria-hidden />;
};

const Star3D: React.FC = () => (
  <div className="[perspective:900px]">
    <motion.div
      className="relative h-32 w-32 [transform-style:preserve-3d]"
      initial={{ rotateX: -30, rotateY: 0, scale: 0.4, opacity: 0 }}
      animate={{ rotateX: -12, rotateY: 360, scale: 1, opacity: 1 }}
      transition={{
        rotateY: { duration: 6, repeat: Infinity, ease: 'linear' },
        default: { type: 'spring', stiffness: 160, damping: 14 },
      }}
    >
      {[0, 60, 120].map((angle) => (
        <div
          key={angle}
          className="absolute inset-0 rounded-full border-4 border-lavender-400/70 bg-gradient-to-br from-lavender-500/30 to-transparent shadow-[0_0_40px_rgba(157,136,255,0.55)]"
          style={{ transform: `rotateY(${angle}deg)` }}
        />
      ))}
      <div className="absolute inset-0 flex items-center justify-center [transform:translateZ(40px)]">
        <Sparkles className="h-12 w-12 text-lavender-200 drop-shadow-[0_0_18px_rgba(184,168,255,0.9)]" />
      </div>
    </motion.div>
  </div>
);

const CelebrationLayer: React.FC = () => {
  const current = useCelebrationStore((state) => state.current);
  const dismiss = useCelebrationStore((state) => state.dismiss);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(dismiss, 5200);
    return () => clearTimeout(timer);
  }, [current, dismiss]);

  const isFocus = current?.kind === 'focus';
  const heading = isFocus ? 'You did it!' : 'Task complete!';
  const message = isFocus
    ? `${current?.minutes ?? 25} minutes of deep focus. Your future self thanks you.`
    : current?.title
      ? `“${current.title}” is done. Keep the momentum going.`
      : 'Another task conquered. Keep the momentum going.';

  return (
    <AnimatePresence>
      {current && (
        <motion.div
          key={current.id}
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={heading}
        >
          <div className="absolute inset-0 bg-midnight-950/70 backdrop-blur-md" onClick={dismiss} />

          {!reducedMotion && <ConfettiBurst seed={current.id} />}

          <motion.div
            className="relative z-10 mx-4 w-full max-w-md rounded-3xl border border-lavender-400/30 bg-gradient-to-br from-midnight-900/95 via-midnight-900/90 to-lavender-900/40 p-8 text-center shadow-[0_30px_80px_rgba(0,0,0,0.6)]"
            initial={{ opacity: 0, y: 40, rotateX: -18 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 180, damping: 18 }}
          >
            <button
              type="button"
              onClick={dismiss}
              className="absolute right-4 top-4 rounded-full p-1.5 text-lavender-300 hover:bg-white/10"
              aria-label="Dismiss celebration"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-6 flex justify-center">
              {reducedMotion ? (
                <Sparkles className="h-20 w-20 text-lavender-300" />
              ) : (
                <Star3D />
              )}
            </div>

            <h2 className="mb-2 text-3xl font-bold text-midnight-50">{heading}</h2>
            <p className="mx-auto mb-6 max-w-sm text-lavender-200/80">{message}</p>

            {isFocus && current?.minutes ? (
              <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-lavender-500/15 px-4 py-2 text-sm font-semibold text-lavender-200">
                <Sparkles className="h-4 w-4" /> +{current.minutes} focus minutes logged
              </div>
            ) : null}

            <button
              type="button"
              onClick={dismiss}
              className="btn-primary w-full"
            >
              Keep going
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CelebrationLayer;
