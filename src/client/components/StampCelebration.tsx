import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { motion, useReducedMotion } from 'motion/react';
import { CheckCircle, Confetti } from '@phosphor-icons/react';

interface StampCelebrationProps {
  onDone: () => void;
}

export function StampCelebration({ onDone }: StampCelebrationProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!prefersReduced) {
      const colors = ['#008751', '#FFFFFF', '#F59E0B', '#6366F1', '#0EA5E9'];
      void confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.58 },
        colors,
      });
      const secondBurst = window.setTimeout(() => {
        void confetti({
          particleCount: 45,
          angle: 60,
          spread: 55,
          origin: { x: 0.12, y: 0.65 },
          colors,
        });
        void confetti({
          particleCount: 45,
          angle: 120,
          spread: 55,
          origin: { x: 0.88, y: 0.65 },
          colors,
        });
      }, 220);

      const closeTimer = window.setTimeout(onDone, 1450);
      return () => {
        window.clearTimeout(secondBurst);
        window.clearTimeout(closeTimer);
      };
    }

    const shortTimer = window.setTimeout(onDone, 700);
    return () => window.clearTimeout(shortTimer);
  }, [onDone, prefersReduced]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-white/75 px-4 backdrop-blur-xs"
      role="status"
      aria-live="assertive"
      onClick={onDone}
    >
      <motion.div
        initial={prefersReduced ? { opacity: 1 } : { scale: 1.45, rotate: -14, opacity: 0 }}
        animate={prefersReduced ? { opacity: 1 } : { scale: 1, rotate: -5, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        className="card-tactile-emerald flex flex-col items-center rounded-3xl border-4 border-[#008751] bg-white px-8 py-7 text-center"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F8F0] text-[#008751]">
          <Confetti weight="fill" className="h-8 w-8" />
        </div>
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border-2 border-[#008751] bg-[#008751] px-4 py-1 text-xs font-extrabold tracking-widest text-white uppercase">
          <CheckCircle weight="fill" className="h-4 w-4" />
          <span>Pulse Stamped!</span>
        </div>
        <p className="font-display mt-3 text-2xl font-extrabold text-[#0C3324]">
          Omo, you don count!
        </p>
        <p className="mt-1 text-sm font-medium text-[#3B5C4E]">
          Loading Nigeria&apos;s live numbers...
        </p>
      </motion.div>
    </div>
  );
}
