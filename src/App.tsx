/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { Check, ShoppingBag } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AdminPanel } from './components/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import { CategoryGrid } from './components/CategoryGrid';
import { ContactAndFooter } from './components/ContactAndFooter';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FrameSequenceBackground } from './components/FrameSequenceBackground';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { PageLoader } from './components/PageLoader';
import { ProductCollection } from './components/ProductCollection';
import { SaleTimerBar } from './components/SaleTimerBar';
import { SpecialOffersAndPromise } from './components/SpecialOffersAndPromise';
import { TestimonialsAndGallery } from './components/TestimonialsAndGallery';
import { StoreProvider } from './context/StoreContext';
import { CartItem, WatchProduct } from './types/watch';

const CART_STORAGE_KEY = 'elzoria_cart_v3';

function ElzoriaExperience() {
  const lenisRef = useRef<Lenis | null>(null);

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    window.location.pathname.startsWith('/admin')
  );
  const [hasTopBar, setHasTopBar] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage access errors
    }
    return [];
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [toastProduct, setToastProduct] = useState<string | null>(null);

  // Sync browser history popstate for / and /admin navigation
  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (path: '/' | '/admin') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setIsAdminRoute(path.startsWith('/admin'));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Lenis smooth scrolling on storefront route
  useEffect(() => {
    if (isAdminRoute) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const el = document.querySelector(hash);
      if (el) {
        e.preventDefault();
        lenis.scrollTo(el as HTMLElement, { offset: -88 });
      }
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isAdminRoute]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage errors
    }
  }, [cartItems]);

  const scrollToCollection = () => {
    const el = document.getElementById('collection');
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -88 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectCategoryAndScroll = (category: string) => {
    setSelectedCategory(category);
    scrollToCollection();
  };

  const handleAddToCart = (product: WatchProduct, qty = 1) => {
    if (!product.inStock) return;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + qty }
            : item
        );
      }
      return [...prev, { product, quantity: qty }];
    });

    setToastProduct(product.name);
    window.setTimeout(() => {
      setToastProduct((curr) => (curr === product.name ? null : curr));
    }, 3000);
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  if (isAdminRoute) {
    return <AdminPanel onBackToStore={() => navigateTo('/')} />;
  }

  return (
    <div className="min-h-screen text-[#FAF6EC]">
      <FrameSequenceBackground />
      <div className="relative z-10 min-h-screen">
        <PageLoader />

        <SaleTimerBar
          onShopSale={scrollToCollection}
          onVisibilityChange={setHasTopBar}
        />

        <Navbar
          cartCount={totalCount}
          onOpenCart={() => setCartOpen(true)}
          hasTopBar={hasTopBar}
          onNavigateAdmin={() => navigateTo('/admin')}
        />

        <main>
          <HeroSection />
          <CategoryGrid onSelectCategory={handleSelectCategoryAndScroll} />
          <ProductCollection
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onAddToCart={handleAddToCart}
          />
          <SpecialOffersAndPromise />
          <TestimonialsAndGallery />
          <ContactAndFooter onNavigateAdmin={() => navigateTo('/admin')} />
        </main>

        <CartDrawer
          isOpen={cartOpen}
          onClose={() => setCartOpen(false)}
          items={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={() => setCartItems([])}
        />

        {/* Added-to-Cart Toast */}
        <AnimatePresence>
          {toastProduct && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.25 }}
              role="status"
              aria-live="polite"
              className="fixed bottom-5 left-5 z-50 max-w-xs sm:max-w-sm bg-[#062B22] border border-[#D4AF37] rounded-sm px-4 py-3 shadow-[0_14px_36px_rgba(6,43,34,0.5)] flex items-center gap-3"
            >
              <span className="w-6 h-6 rounded-full bg-[#0B4A3A] border border-[#D4AF37] text-[#F4DC8A] flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#FAF6EC] truncate">
                  {toastProduct}
                </p>
                <p className="text-[11px] text-[#F4DC8A]">Added to your bag</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setToastProduct(null);
                  setCartOpen(true);
                }}
                className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37] hover:text-[#FAF6EC] inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>View</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <StoreProvider>
          <ElzoriaExperience />
        </StoreProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
