import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CUSTOMER_REVIEWS } from '../data/watches';

export const TestimonialsAndGallery: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? CUSTOMER_REVIEWS.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === CUSTOMER_REVIEWS.length - 1 ? 0 : prev + 1));
  };

  const current = CUSTOMER_REVIEWS[activeIndex];

  return (
    <section className="relative z-10 py-24 sm:py-28 bg-[#0a0a0a]/90 backdrop-blur-md text-[#FAF6EC]">
      <div className="max-w-5xl mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#D4AF37] mb-2">
            Collector Reviews
          </p>
          <h2 className="font-serif-luxury text-3xl sm:text-5xl font-semibold text-[#FAF6EC]">
            Trusted Across Pakistan
          </h2>
        </motion.div>

        <div className="bg-white border border-[#D4AF37]/40 rounded-sm p-8 sm:p-12 shadow-sm">
          {current ? (
            <>
              <div className="min-h-[175px] flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="text-center max-w-2xl mx-auto"
                  >
                    <div
                      className="flex items-center justify-center gap-1.5 mb-5"
                      aria-label={`${current.rating} out of 5 stars`}
                    >
                      {Array.from({ length: current.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]"
                        />
                      ))}
                    </div>

                    <p className="font-serif-luxury italic text-lg sm:text-2xl text-[#062B22] leading-relaxed">
                      &ldquo;{current.comment}&rdquo;
                    </p>

                    <div className="mt-7 pt-5 border-t border-[#062B22]/10">
                      <p className="font-semibold text-sm text-[#062B22]">{current.name}</p>
                      <p className="mt-0.5 text-xs text-[#1B1B1B]/65">
                        {current.city} · {current.watchPurchased} · {current.date}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-8 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous testimonial"
                  className="w-10 h-10 rounded-sm border border-[#062B22]/15 hover:bg-[#062B22] text-[#062B22] hover:text-[#FAF6EC] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2">
                  {CUSTOMER_REVIEWS.map((r, idx) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View testimonial ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === activeIndex ? 'w-8 bg-[#D4AF37]' : 'w-2 bg-[#062B22]/20'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next testimonial"
                  className="w-10 h-10 rounded-sm border border-[#062B22]/15 hover:bg-[#062B22] text-[#062B22] hover:text-[#FAF6EC] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <p className="py-12 text-center text-sm text-[#1B1B1B]/70">
              Collector reviews will appear here soon.
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
