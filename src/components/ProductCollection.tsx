import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Eye,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import {
  buildProductWhatsAppUrl,
  formatPKR,
  getEffectivePrice,
} from '../data/watches';
import { SortOption, WatchProduct } from '../types/watch';
import { WatchPhoto } from './WatchPhoto';

interface ProductCollectionProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onAddToCart: (product: WatchProduct, qty?: number) => void;
}

export const ProductCollection: React.FC<ProductCollectionProps> = ({
  selectedCategory,
  onSelectCategory,
  onAddToCart,
}) => {
  const { products, categories, settings } = useStore();
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState<number>(100000);

  const [quickViewProduct, setQuickViewProduct] = useState<WatchProduct | null>(null);
  const [quickViewImageIndex, setQuickViewImageIndex] = useState(0);
  const [quickViewQty, setQuickViewQty] = useState(1);

  const visibleProducts = useMemo(
    () => products.filter((p) => p.visible !== false),
    [products]
  );

  const highestPrice = useMemo(() => {
    const maxVal = visibleProducts.reduce((m, p) => Math.max(m, p.price), 100000);
    return Math.max(100000, Math.ceil(maxVal / 5000) * 5000);
  }, [visibleProducts]);

  const filterTabs = useMemo(() => {
    const slugs = categories.map((c) => c.slug);
    return ['All', ...Array.from(new Set(slugs))];
  }, [categories]);

  const isSectionedShowcase =
    selectedCategory === 'All' &&
    searchQuery.trim() === '' &&
    sortBy === 'default' &&
    maxPrice >= highestPrice;

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = visibleProducts.filter((watch) => {
      const matchesCat =
        selectedCategory === 'All' ||
        watch.category.toLowerCase() === selectedCategory.toLowerCase();

      const matchesSearch =
        q === '' ||
        watch.name.toLowerCase().includes(q) ||
        watch.category.toLowerCase().includes(q) ||
        (watch.series ?? '').toLowerCase().includes(q) ||
        watch.description.toLowerCase().includes(q);

      const effective = getEffectivePrice(watch);
      const matchesPrice = effective <= maxPrice;

      return matchesCat && matchesSearch && matchesPrice;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    } else if (sortBy === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => {
        const aNew = a.badge === 'New' ? 1 : 0;
        const bNew = b.badge === 'New' ? 1 : 0;
        return bNew - aNew;
      });
    }

    return sorted;
  }, [visibleProducts, selectedCategory, searchQuery, maxPrice, sortBy]);

  const sectionedCategories = useMemo(() => {
    return categories
      .map((cat) => ({
        category: cat,
        watches: visibleProducts.filter(
          (w) => w.category.toLowerCase() === cat.slug.toLowerCase()
        ),
      }))
      .filter((group) => group.watches.length > 0);
  }, [categories, visibleProducts]);

  const openQuickView = (product: WatchProduct) => {
    setQuickViewProduct(product);
    setQuickViewImageIndex(0);
    setQuickViewQty(1);
  };

  return (
    <section
      id="collection"
      className="relative z-10 py-24 sm:py-32 bg-[#0a0a0a]/90 backdrop-blur-md text-[#FAF6EC]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#D4AF37] mb-2">
              Pure Horological Craft
            </p>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl font-semibold text-[#FAF6EC]">
              The Collection
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#FAF6EC]/75 max-w-md leading-relaxed">
            Explore dedicated 10-watch galleries across Men, Women, Luxury, Automatic, Chronograph, Sports, Classic, Couple, Vintage, Digital, Kids, and Gift Sets.
          </p>
        </motion.div>

        {/* Pill Filter Tabs with Sliding Gold Underline */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 border-b border-[#FAF6EC]/15"
          role="tablist"
          aria-label="Filter watches by category"
        >
          {filterTabs.map((tab) => {
            const active = selectedCategory.toLowerCase() === tab.toLowerCase();
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(tab)}
                className={`relative px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#FAF6EC] bg-[#D4AF37]/25'
                    : 'text-[#FAF6EC]/65 hover:text-[#FAF6EC]'
                }`}
              >
                {tab}
                {active && (
                  <motion.span
                    layoutId="collectionTabUnderline"
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                    className="absolute left-3 right-3 -bottom-3 h-[2.5px] bg-[#D4AF37]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Search, Price Range Slider & Custom Sort Dropdown */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center mb-10 p-4 sm:p-5 rounded-sm bg-[#FAF6EC] border border-[#062B22]/12 shadow-xs">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#0B4A3A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search watches by name or style..."
              aria-label="Search watches"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#062B22]/15 focus:border-[#D4AF37] focus:outline-none rounded-sm text-sm text-[#1B1B1B]"
            />
          </div>

          <div className="md:col-span-4 flex flex-col gap-1.5 px-1">
            <div className="flex items-center justify-between text-xs font-medium text-[#1B1B1B]">
              <span className="inline-flex items-center gap-1.5 text-[#1B1B1B]/75">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Max Price</span>
              </span>
              <span className="font-bold text-[#062B22] tabular-nums">
                {formatPKR(maxPrice)}
              </span>
            </div>
            <input
              type="range"
              min={2500}
              max={highestPrice}
              step={500}
              value={Math.min(maxPrice, highestPrice)}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              aria-label="Maximum price filter"
              className="elzoria-range w-full"
            />
          </div>

          <div className="md:col-span-3 relative">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort watches"
              className="w-full pl-9 pr-8 py-2.5 bg-[#062B22] text-[#FAF6EC] border border-[#062B22] focus:border-[#D4AF37] focus:outline-none rounded-sm text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer appearance-none"
            >
              <option value="default">Sort: Default</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name A–Z</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>

        {/* Count & Reset */}
        <div className="flex items-center justify-between mb-8 text-xs uppercase tracking-[0.16em] text-[#FAF6EC]/70">
          <span>
            Showing{' '}
            <strong className="text-[#D4AF37] tabular-nums">
              {filteredProducts.length}
            </strong>{' '}
            {filteredProducts.length === 1 ? 'Watch' : 'Watches'}
            {isSectionedShowcase
              ? ` across ${sectionedCategories.length} Sections`
              : ''}
          </span>
          {(selectedCategory !== 'All' ||
            searchQuery !== '' ||
            maxPrice < highestPrice ||
            sortBy !== 'default') && (
            <button
              type="button"
              onClick={() => {
                onSelectCategory('All');
                setSearchQuery('');
                setMaxPrice(highestPrice);
                setSortBy('default');
              }}
              className="text-[#F4DC8A] font-semibold hover:text-[#D4AF37] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Product Display: Sectioned 10-Watch Galleries OR Filtered Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center bg-[#FAF6EC] border border-[#062B22]/12 rounded-sm">
            <p className="font-serif-luxury text-2xl text-[#062B22]">
              No watches match your current filters
            </p>
            <p className="mt-2 text-sm text-[#1B1B1B]/70">
              Try raising the price limit or selecting All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('All');
                setSearchQuery('');
                setMaxPrice(highestPrice);
                setSortBy('default');
              }}
              className="mt-6 px-7 py-3 bg-[#062B22] text-[#FAF6EC] text-xs font-semibold uppercase tracking-[0.16em] rounded-sm cursor-pointer"
            >
              Show All Watches
            </button>
          </div>
        ) : isSectionedShowcase ? (
          <div className="space-y-16 sm:space-y-20">
            {sectionedCategories.map(({ category, watches }) => (
              <div
                key={category.id}
                className="pt-8 first:pt-0 border-t first:border-t-0 border-[#FAF6EC]/15"
              >
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D4AF37]">
                      {category.subtitle || category.slug}
                    </p>
                    <div className="mt-1 flex items-center gap-3 flex-wrap">
                      <h3 className="font-serif-luxury text-2xl sm:text-3xl font-semibold text-[#FAF6EC]">
                        {category.name}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-sm bg-[#062B22] text-[#F4DC8A] text-[10px] font-semibold uppercase tracking-[0.14em] tabular-nums">
                        {watches.length} Watches
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectCategory(category.slug)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F4DC8A] hover:text-[#D4AF37] transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <span>View {category.name} Only</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 5-Column Balanced Desktop Grid (10 Watches = 2 Full Rows of 5) */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                  {watches.map((watch) => (
                    <WatchCard
                      key={watch.id}
                      watch={watch}
                      whatsappNumber={settings.whatsappNumber}
                      compact
                      onQuickView={() => openQuickView(watch)}
                      onAddToCart={() => onAddToCart(watch, 1)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5"
          >
            <AnimatePresence mode="popLayout">
              {filteredProducts.map((watch) => (
                <WatchCard
                  key={watch.id}
                  watch={watch}
                  whatsappNumber={settings.whatsappNumber}
                  compact
                  onQuickView={() => openQuickView(watch)}
                  onAddToCart={() => onAddToCart(watch, 1)}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Quick View Modal */}
      <AnimatePresence>
        {quickViewProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickViewProduct(null)}
            className="fixed inset-0 z-[85] bg-[#062B22]/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-[#FAF6EC] text-[#1B1B1B] border border-[#D4AF37]/60 rounded-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-2xl max-h-[92vh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                aria-label="Close modal"
                className="absolute top-4 right-4 z-20 w-9 h-9 rounded-sm bg-[#062B22] text-[#FAF6EC] hover:bg-[#D4AF37] hover:text-[#062B22] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Left Gallery */}
              <div className="md:col-span-6 bg-[#EFE7D4] p-5 flex flex-col gap-3">
                <div className="rounded-sm overflow-hidden border border-[#062B22]/12">
                  <WatchPhoto
                    src={
                      quickViewProduct.images[quickViewImageIndex] ||
                      quickViewProduct.images[0]
                    }
                    alt={quickViewProduct.name}
                    aspectClass="aspect-[4/5]"
                  />
                </div>
                {quickViewProduct.images.length > 1 && (
                  <div className="flex items-center gap-2.5 overflow-x-auto">
                    {quickViewProduct.images.map((imgUrl, idx) => (
                      <button
                        key={imgUrl + idx}
                        type="button"
                        onClick={() => setQuickViewImageIndex(idx)}
                        className={`w-16 rounded-sm overflow-hidden border-2 transition-colors shrink-0 cursor-pointer ${
                          idx === quickViewImageIndex
                            ? 'border-[#D4AF37]'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <WatchPhoto src={imgUrl} alt="" aspectClass="aspect-square" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Details */}
              <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0B4A3A]">
                      {quickViewProduct.category}
                    </span>
                    {quickViewProduct.badge && (
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-sm text-[#FAF6EC] ${
                          quickViewProduct.badge.toLowerCase() === 'sale'
                            ? 'bg-[#A61E22]'
                            : 'bg-[#062B22]'
                        }`}
                      >
                        {quickViewProduct.badge}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 font-serif-luxury text-2xl sm:text-3xl font-semibold text-[#062B22]">
                    {quickViewProduct.name}
                  </h3>

                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="text-2xl font-bold text-[#B8902C] tabular-nums">
                      {formatPKR(getEffectivePrice(quickViewProduct))}
                    </span>
                    {typeof quickViewProduct.salePrice === 'number' &&
                      quickViewProduct.salePrice > 0 &&
                      quickViewProduct.salePrice < quickViewProduct.price && (
                        <span className="text-sm text-[#1B1B1B]/50 line-through tabular-nums">
                          {formatPKR(quickViewProduct.price)}
                        </span>
                      )}
                  </div>

                  <p className="mt-4 text-sm text-[#1B1B1B]/75 leading-relaxed">
                    {quickViewProduct.description}
                  </p>

                  <dl className="mt-6 pt-4 border-t border-[#062B22]/12 space-y-2.5 text-xs">
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#1B1B1B]/60 uppercase tracking-wider">
                        Case Size
                      </dt>
                      <dd className="font-semibold text-[#062B22]">
                        {quickViewProduct.specs.caseSize}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#1B1B1B]/60 uppercase tracking-wider">
                        Movement
                      </dt>
                      <dd className="font-semibold text-[#062B22]">
                        {quickViewProduct.specs.movement}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#1B1B1B]/60 uppercase tracking-wider">
                        Crystal
                      </dt>
                      <dd className="font-semibold text-[#062B22]">
                        {quickViewProduct.specs.crystal}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#1B1B1B]/60 uppercase tracking-wider">
                        Water Resistance
                      </dt>
                      <dd className="font-semibold text-[#062B22]">
                        {quickViewProduct.specs.waterResistance}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#1B1B1B]/60 uppercase tracking-wider">
                        Strap
                      </dt>
                      <dd className="font-semibold text-[#062B22]">
                        {quickViewProduct.specs.strap}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 pt-5 border-t border-[#062B22]/12 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center border border-[#062B22]/20 bg-white rounded-sm">
                      <button
                        type="button"
                        onClick={() => setQuickViewQty((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="w-10 h-10 flex items-center justify-center text-[#062B22] hover:text-[#D4AF37] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center text-sm font-semibold tabular-nums">
                        {quickViewQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuickViewQty((q) => q + 1)}
                        aria-label="Increase quantity"
                        className="w-10 h-10 flex items-center justify-center text-[#062B22] hover:text-[#D4AF37] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={!quickViewProduct.inStock}
                      onClick={() => {
                        onAddToCart(quickViewProduct, quickViewQty);
                        setQuickViewProduct(null);
                      }}
                      className="flex-1 py-3 px-5 bg-gold-gradient hover:brightness-105 disabled:opacity-45 text-[#062B22] text-xs font-bold uppercase tracking-[0.16em] rounded-sm transition-all cursor-pointer"
                    >
                      {quickViewProduct.inStock ? 'Add to Cart' : 'Out of Stock'}
                    </button>
                  </div>

                  <a
                    href={buildProductWhatsAppUrl(
                      quickViewProduct,
                      settings.whatsappNumber
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 bg-[#062B22] hover:bg-[#0B4A3A] text-[#FAF6EC] text-xs font-semibold uppercase tracking-[0.16em] rounded-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                    <span>Order on WhatsApp</span>
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

interface WatchCardProps {
  watch: WatchProduct;
  whatsappNumber: string;
  compact?: boolean;
  onQuickView: () => void;
  onAddToCart: () => void;
}

const WatchCard: React.FC<WatchCardProps> = ({
  watch,
  whatsappNumber,
  compact = false,
  onQuickView,
  onAddToCart,
}) => {
  const effectivePrice = getEffectivePrice(watch);
  const hasSale =
    typeof watch.salePrice === 'number' &&
    watch.salePrice > 0 &&
    watch.salePrice < watch.price;
  const isWomen = watch.category.toLowerCase() === 'women';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.25 }}
      className="group flex flex-col bg-[#FAF6EC] border border-[#062B22]/12 hover:border-[#D4AF37] rounded-sm overflow-hidden shadow-xs hover:-translate-y-1.5 hover:shadow-[0_14px_32px_rgba(212,175,55,0.24)] transition-all duration-300"
    >
      <div className="relative">
        <button
          type="button"
          onClick={onQuickView}
          aria-label={`Inspect ${watch.name}`}
          className="w-full block cursor-pointer"
        >
          <WatchPhoto
            src={watch.images[0]}
            alt={watch.name}
            aspectClass="aspect-[4/5]"
            className="transition-transform duration-300 ease-out group-hover:scale-105"
          />
        </button>

        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
          {watch.badge && (
            <span
              className={`px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] rounded-sm text-[#FAF6EC] shadow-xs ${
                watch.badge.toLowerCase() === 'sale' || hasSale
                  ? 'bg-[#A61E22]'
                  : 'bg-[#062B22]'
              }`}
            >
              {watch.badge}
            </span>
          )}
          {!watch.inStock && (
            <span className="px-2 py-0.5 bg-[#1B1B1B]/85 text-[#FAF6EC] text-[9px] font-semibold uppercase tracking-wider rounded-sm">
              Out of Stock
            </span>
          )}
        </div>
      </div>

      <div className={`${compact ? 'p-3.5 sm:p-4' : 'p-5'} flex flex-col flex-1`}>
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.14em]">
          <span
            className="truncate"
            style={{ color: isWomen ? '#B87260' : '#0B4A3A' }}
          >
            {watch.series || watch.category}
          </span>
        </div>

        <button
          type="button"
          onClick={onQuickView}
          className="mt-1 text-left cursor-pointer"
        >
          <h4 className="font-serif-luxury text-sm sm:text-base font-semibold text-[#062B22] leading-snug line-clamp-2">
            {watch.name}
          </h4>
        </button>

        <p className="mt-1 text-[11px] sm:text-xs text-[#1B1B1B]/70 leading-relaxed line-clamp-2 flex-1">
          {watch.description}
        </p>

        <div className="mt-3 pt-2.5 border-t border-[#062B22]/10 flex items-baseline gap-2 flex-wrap">
          <span className="text-sm sm:text-base font-bold text-[#B8902C] tabular-nums">
            {formatPKR(effectivePrice)}
          </span>
          {hasSale && (
            <span className="text-[11px] text-[#1B1B1B]/50 line-through tabular-nums">
              {formatPKR(watch.price)}
            </span>
          )}
        </div>

        <div className="mt-3 space-y-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onQuickView}
              className="py-1.5 px-2 border border-[#062B22]/25 hover:border-[#062B22] text-[#062B22] text-[10px] font-semibold uppercase tracking-wider rounded-sm flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              <span>View</span>
            </button>
            <button
              type="button"
              disabled={!watch.inStock}
              onClick={onAddToCart}
              className="py-1.5 px-2 bg-gold-gradient hover:brightness-105 disabled:opacity-45 text-[#062B22] text-[10px] font-bold uppercase tracking-wider rounded-sm flex items-center justify-center gap-1 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <ShoppingBag className="w-3 h-3" />
              <span>{watch.inStock ? 'Add' : 'Sold'}</span>
            </button>
          </div>

          <a
            href={buildProductWhatsAppUrl(watch, whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-1.5 px-2.5 bg-[#062B22] hover:bg-[#0B4A3A] text-[#FAF6EC] text-[10px] font-semibold uppercase tracking-wider rounded-sm flex items-center justify-center gap-1 transition-colors"
          >
            <MessageCircle className="w-3 h-3 text-[#D4AF37]" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </motion.article>
  );
};
