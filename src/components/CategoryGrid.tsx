import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { WatchPhoto } from './WatchPhoto';

interface CategoryGridProps {
  onSelectCategory: (categorySlug: string) => void;
}

export const CategoryGrid: React.FC<CategoryGridProps> = ({ onSelectCategory }) => {
  const { categories, products } = useStore();

  const countBySlug = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const prod of products) {
      if (prod.visible === false) continue;
      const key = prod.category.toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [products]);

  return (
    <section
      id="categories"
      className="relative z-10 py-24 sm:py-28 bg-[#0a0a0a]/90 backdrop-blur-md text-[#FAF6EC] overflow-hidden"
    >
      {/* Subtle Champagne Gold Glow Behind Header */}
      <div className="absolute -top-24 right-0 w-96 h-96 rounded-full bg-[#D4AF37]/12 blur-[120px] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#D4AF37] mb-2">
              Curated Collections
            </p>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl font-semibold text-[#FAF6EC]">
              Shop by Category
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#FAF6EC]/75 max-w-md leading-relaxed">
            Every style of traditional and modern horology—each category curated with 10+ distinct watches ready for nationwide delivery.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {categories.map((cat, idx) => {
            const count = countBySlug.get(cat.slug.toLowerCase()) || 0;
            return (
              <motion.button
                key={cat.id}
                type="button"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: (idx % 4) * 0.05 }}
                onClick={() => onSelectCategory(cat.slug)}
                className="group relative rounded-sm overflow-hidden bg-[#062B22] text-left border border-[#062B22]/10 hover:border-[#D4AF37] shadow-sm hover:shadow-[0_14px_34px_rgba(6,43,34,0.18)] transition-all duration-300 cursor-pointer"
              >
                <WatchPhoto
                  src={cat.image}
                  alt={cat.name}
                  aspectClass="aspect-[4/3]"
                  className="transition-transform duration-500 ease-out group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#062B22]/90 via-[#062B22]/25 to-transparent" />

                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-sm bg-[#062B22]/85 border border-[#D4AF37]/40 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F4DC8A] tabular-nums">
                  {count} {count === 1 ? 'Watch' : 'Watches'}
                </span>

                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
                  <div>
                    <h3 className="font-serif-luxury text-lg sm:text-xl text-[#FAF6EC] leading-snug">
                      {cat.name}
                    </h3>
                    {cat.subtitle && (
                      <p className="text-xs text-[#F4DC8A] mt-0.5">{cat.subtitle}</p>
                    )}
                  </div>

                  <span className="w-9 h-9 rounded-sm bg-[#FAF6EC]/15 group-hover:bg-[#D4AF37] text-[#FAF6EC] group-hover:text-[#062B22] flex items-center justify-center shrink-0 transition-colors duration-300">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
