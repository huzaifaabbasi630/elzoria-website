import React, { useRef } from 'react';
import { Award, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { LIFESTYLE_BANNER_IMAGE } from '../data/watches';

const PROMISES = [
  {
    icon: Award,
    title: 'Authentic Quality',
    description: 'Precision calibers, sapphire clarity, and surgical steel inspected prior to dispatch.',
  },
  {
    icon: Truck,
    title: 'Free Delivery',
    description: 'Complimentary insured courier delivery nationwide with Cash on Delivery.',
  },
  {
    icon: ShieldCheck,
    title: '1-Year Warranty',
    description: 'Full mechanical and quartz movement protection backed by our studio.',
  },
  {
    icon: RotateCcw,
    title: 'Easy Returns',
    description: '7-day unworn exchange guarantee for complete collector confidence.',
  },
];

export const SpecialOffersAndPromise: React.FC = () => {
  const bannerRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: bannerRef,
    offset: ['start end', 'end start'],
  });
  const bannerY = useTransform(scrollYProgress, [0, 1], ['-10%', '10%']);

  return (
    <>
      {/* The Elzoria Promise (Deep Emerald Section) */}
      <section
        id="offers"
        className="relative py-24 sm:py-28 bg-[#062B22] text-[#FAF6EC] overflow-hidden"
      >
        <div className="absolute -top-24 left-1/3 w-96 h-96 rounded-full bg-[#D4AF37]/12 blur-[120px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-2xl mx-auto mb-14"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#D4AF37] mb-2">
              Collector Standards
            </p>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl font-semibold text-[#FAF6EC]">
              The Elzoria Promise
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROMISES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.06 }}
                  className="p-7 rounded-sm bg-[#0B4A3A]/55 border border-[#D4AF37]/25 hover:border-[#D4AF37] transition-colors duration-300"
                >
                  <div className="w-12 h-12 rounded-sm bg-gold-gradient text-[#062B22] flex items-center justify-center mb-5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif-luxury text-xl font-semibold text-[#FAF6EC]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#FAF6EC]/80 leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Full-Width Parallax Lifestyle Banner: "Wear Your Time." */}
      <section
        ref={bannerRef}
        className="relative h-[440px] sm:h-[520px] w-full overflow-hidden bg-[#062B22] flex items-center justify-center"
      >
        <motion.div style={{ y: bannerY }} className="absolute -inset-y-16 inset-x-0 z-0">
          <img
            src={LIFESTYLE_BANNER_IMAGE}
            alt="Wear Your Time — ELZORIA editorial wrist shot"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </motion.div>

        <div className="absolute inset-0 z-[1] bg-[#062B22]/55" />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 text-center px-6 max-w-3xl mx-auto"
        >
          <p className="text-xs uppercase tracking-[0.34em] text-[#F4DC8A] mb-3">
            Presence On Every Wrist
          </p>
          <h2 className="font-serif-luxury text-4xl sm:text-6xl md:text-7xl font-bold text-[#FAF6EC]">
            Wear Your Time.
          </h2>
          <a
            href="#collection"
            className="mt-8 inline-flex items-center px-8 py-3.5 bg-gold-gradient bg-gold-gradient-hover text-[#062B22] text-xs font-bold uppercase tracking-[0.18em] rounded-sm shadow-lg transition-all"
          >
            Explore Timepieces
          </a>
        </motion.div>
      </section>
    </>
  );
};
