import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const LETTERS = ['E', 'L', 'Z', 'O', 'R', 'I', 'A'];

export const PageLoader: React.FC = () => {
  const [phase, setPhase] = useState<'drawing' | 'curtain' | 'done'>('drawing');

  useEffect(() => {
    // Under 2.5 seconds total (~1.85s)
    const t1 = window.setTimeout(() => setPhase('curtain'), 1150);
    const t2 = window.setTimeout(() => setPhase('done'), 1850);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      className="fixed inset-0 z-[120] pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Left & Right Deep Emerald Curtains */}
      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: phase === 'curtain' ? '-100%' : '0%' }}
        transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
        className="absolute inset-y-0 left-0 w-1/2 bg-[#062B22] border-r border-[#D4AF37]/25"
      />
      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: phase === 'curtain' ? '100%' : '0%' }}
        transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
        className="absolute inset-y-0 right-0 w-1/2 bg-[#062B22] border-l border-[#D4AF37]/25"
      />

      <AnimatePresence>
        {phase === 'drawing' && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.22 } }}
            className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6"
          >
            <div className="w-24 h-24 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full">
                <motion.circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, rotate: -90 }}
                  animate={{ pathLength: 1, rotate: -90 }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: '60px 60px' }}
                />
              </svg>
            </div>

            <div className="mt-5 flex items-center gap-2 sm:gap-3" aria-label="ELZORIA">
              {LETTERS.map((letter, idx) => (
                <motion.span
                  key={letter + idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.25 + idx * 0.055 }}
                  className="font-serif-luxury text-2xl sm:text-3xl tracking-[0.22em] text-[#D4AF37] font-semibold"
                >
                  {letter}
                </motion.span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
