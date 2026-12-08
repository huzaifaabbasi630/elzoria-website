import React from 'react';
import { ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { MagneticButton } from './MagneticButton';

export const HeroSection: React.FC = () => {
  const { settings } = useStore();

  return (
    <>
      <section
        id="home"
        className="relative z-10 min-h-screen w-full flex items-center justify-center overflow-hidden bg-transparent pt-28 pb-16"
      >
        <div className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-b from-[#062B22]/30 via-[#062B22]/15 to-[#062B22]/50" />

        <div className="relative z-10 max-w-4xl mx-auto px-5 text-center flex flex-col items-center justify-center">
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="font-serif-luxury text-5xl sm:text-7xl md:text-8xl font-bold tracking-[0.24em] pl-[0.24em] text-[#D4AF37] leading-none"
          >
            {settings.storeName || 'ELZORIA'}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 font-serif-luxury italic text-xl sm:text-3xl tracking-[0.06em] text-[#FAF6EC]"
          >
            {settings.heroTagline || 'Every Moment. Every Style.'}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <MagneticButton
              href="#collection"
              className="inline-flex items-center justify-center px-8 py-3.5 bg-gold-gradient bg-gold-gradient-hover text-[#062B22] text-xs sm:text-sm font-bold uppercase tracking-[0.18em] rounded-sm shadow-[0_10px_28px_rgba(212,175,55,0.3)] transition-all duration-300 whitespace-nowrap"
            >
              Shop Now
            </MagneticButton>
            <MagneticButton
              href="#categories"
              className="inline-flex items-center justify-center px-8 py-3.5 border border-[#F4DC8A]/75 hover:border-[#D4AF37] hover:bg-[#0B4A3A]/55 text-[#FAF6EC] text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] rounded-sm transition-all duration-300 whitespace-nowrap"
            >
              Explore Categories
            </MagneticButton>
          </motion.div>
        </div>

        {/* Small Bouncing Scroll Arrow */}
        <motion.a
          href="#categories"
          aria-label="Scroll to categories"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 text-[#F4DC8A] hover:text-[#FAF6EC] transition-colors"
        >
          <ChevronDown className="w-6 h-6" />
        </motion.a>
      </section>

      <div className="relative z-10 bg-[#0B4A3A] border-y border-[#D4AF37]/30 py-3.5 overflow-hidden select-none">
        <div className="animate-marquee">
          {Array.from({ length: 8 }).map((_, idx) => (
            <span
              key={idx}
              className="mx-6 text-xs font-semibold uppercase tracking-[0.22em] text-[#FAF6EC] whitespace-nowrap inline-flex items-center gap-6"
            >
              <span>ORIGINAL QUALITY</span>
              <span className="text-[#D4AF37]">•</span>
              <span>FREE DELIVERY</span>
              <span className="text-[#D4AF37]">•</span>
              <span>CASH ON DELIVERY</span>
              <span className="text-[#D4AF37]">•</span>
              <span>1 YEAR WARRANTY</span>
              <span className="text-[#D4AF37]">•</span>
            </span>
          ))}
        </div>
      </div>
    </>
  );
};
