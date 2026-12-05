import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Lightweight CSS-3D ambience layer. Purely decorative: no pointer events,
 * transforms/opacity only, and it freezes for users who prefer reduced motion.
 */
const AuroraScene: React.FC = () => {
  const reducedMotion = useReducedMotion();

  const float = (delay: number, duration: number) =>
    reducedMotion
      ? {}
      : {
          animate: { y: [0, -26, 0], x: [0, 18, 0], rotate: [0, 8, 0] },
          transition: { duration, repeat: Infinity, ease: 'easeInOut' as const, delay },
        };

  const slowSpin = (duration: number, extra: Record<string, number | string> = {}) =>
    reducedMotion
      ? {}
      : {
          animate: { rotateZ: 360, ...extra },
          transition: { duration, repeat: Infinity, ease: 'linear' as const },
        };

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden [perspective:1200px]"
      aria-hidden
    >
      <div className="absolute inset-0 bg-gradient-to-br from-midnight-50 via-lavender-50 to-midnight-100 dark:from-midnight-950 dark:via-midnight-950 dark:to-midnight-900" />

      <motion.div
        className="absolute -left-24 top-[-8%] h-[28rem] w-[28rem] rounded-full bg-lavender-500/20 blur-3xl dark:bg-lavender-600/15"
        {...float(0, 18)}
      />
      <motion.div
        className="absolute -right-32 top-1/3 h-[26rem] w-[26rem] rounded-full bg-midnight-500/20 blur-3xl dark:bg-lavender-500/10"
        {...float(2, 22)}
      />
      <motion.div
        className="absolute bottom-[-15%] left-1/3 h-[24rem] w-[24rem] rounded-full bg-lavender-300/20 blur-3xl dark:bg-midnight-700/40"
        {...float(1, 20)}
      />

      {/* Floating 3D glass plates for depth */}
      {!reducedMotion && (
        <>
          <motion.div
            className="absolute left-[8%] top-[22%] h-40 w-64 rounded-2xl border border-white/40 bg-gradient-to-br from-white/40 to-lavender-300/20 shadow-[0_20px_60px_-20px_rgba(125,95,255,0.5)] [transform-style:preserve-3d] dark:border-white/10 dark:from-lavender-500/10 dark:to-transparent"
            style={{ transform: 'rotateX(48deg) rotateY(-18deg) rotateZ(-12deg)' }}
            {...float(0.5, 16)}
          />
          <motion.div
            className="absolute right-[10%] top-[58%] h-36 w-56 rounded-2xl border border-white/40 bg-gradient-to-tr from-white/30 to-midnight-300/20 shadow-[0_20px_60px_-20px_rgba(94,84,160,0.5)] [transform-style:preserve-3d] dark:border-white/10 dark:from-lavender-500/10 dark:to-transparent"
            style={{ transform: 'rotateX(42deg) rotateY(22deg) rotateZ(10deg)' }}
            {...float(2.5, 20)}
          />
        </>
      )}

      {!reducedMotion && (
        <motion.div
          className="absolute left-1/2 top-1/2 h-[42rem] w-[42rem] [transform-style:preserve-3d]"
          style={{ x: '-50%', y: '-50%' }}
          {...slowSpin(80, { rotateX: 62 })}
        >
          <div className="absolute inset-0 rounded-full border border-lavender-400/15 dark:border-lavender-400/10" />
          <div className="absolute inset-12 rounded-full border border-lavender-400/15" />
          <div className="absolute inset-24 rounded-full border border-lavender-400/10" />
        </motion.div>
      )}
    </div>
  );
};

export default AuroraScene;
