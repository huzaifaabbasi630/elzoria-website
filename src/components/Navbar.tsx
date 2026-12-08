import React, { useEffect, useState } from 'react';
import { Menu, Phone, Shield, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { normalizeWhatsAppDigits } from '../data/watches';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  hasTopBar: boolean;
  onNavigateAdmin: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Categories', href: '#categories' },
  { label: 'Collection', href: '#collection' },
  { label: 'Offers', href: '#offers' },
  { label: 'Contact', href: '#contact' },
];

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  onOpenCart,
  hasTopBar,
  onNavigateAdmin,
}) => {
  const { settings } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const phoneDigits = normalizeWhatsAppDigits(settings.phoneNumber);

  return (
    <>
      <header
        style={{ top: hasTopBar ? '40px' : '0px' }}
        className={`fixed inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#062B22]/95 backdrop-blur-md border-b border-[#D4AF37]/25 py-3 shadow-[0_12px_32px_rgba(6,43,34,0.35)]'
            : 'bg-gradient-to-b from-[#062B22]/75 to-transparent py-4 border-b border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-4">
          {/* Left: Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-sm border border-[#D4AF37]/45 text-[#FAF6EC] hover:border-[#D4AF37] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <a
              href="#home"
              className="font-serif-luxury text-xl sm:text-2xl font-bold tracking-[0.26em] text-[#D4AF37] whitespace-nowrap"
            >
              {settings.storeName || 'ELZORIA'}
            </a>
          </div>

          {/* Center: Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="group relative text-xs font-medium uppercase tracking-[0.16em] text-[#FAF6EC]/90 hover:text-[#F4DC8A] transition-colors whitespace-nowrap py-1"
              >
                {link.label}
                <span className="absolute left-0 bottom-0 h-[1.5px] w-0 bg-[#D4AF37] transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </nav>

          {/* Right: Phone, Admin, and Cart */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <a
              href={`tel:+${phoneDigits}`}
              className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[#F4DC8A] hover:text-[#FAF6EC] tabular-nums whitespace-nowrap transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{settings.phoneNumber}</span>
            </a>

            <button
              type="button"
              onClick={onNavigateAdmin}
              aria-label="Admin Panel"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-sm border border-[#D4AF37]/35 hover:border-[#D4AF37] text-[#FAF6EC]/85 hover:text-[#F4DC8A] text-[11px] font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Admin</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open cart with ${cartCount} items`}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm border border-[#D4AF37]/55 hover:border-[#D4AF37] bg-[#062B22]/70 hover:bg-[#D4AF37] text-[#FAF6EC] hover:text-[#062B22] text-xs font-semibold uppercase tracking-[0.14em] transition-all duration-200 whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <motion.span
                key={cartCount}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                className="tabular-nums inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-sm bg-gold-gradient text-[#062B22] text-[11px] font-bold"
              >
                {cartCount}
              </motion.span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Animated Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="fixed inset-0 z-[90] bg-[#062B22] flex flex-col justify-between p-6 sm:p-10 lg:hidden"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif-luxury text-2xl font-bold tracking-[0.26em] text-[#D4AF37]">
                {settings.storeName || 'ELZORIA'}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-11 h-11 rounded-sm border border-[#D4AF37]/45 text-[#FAF6EC] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-5">
              {NAV_LINKS.map((link, idx) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.06 + idx * 0.05 }}
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-serif-luxury text-3xl text-[#FAF6EC] hover:text-[#D4AF37] border-b border-white/10 pb-3 transition-colors"
                >
                  {link.label}
                </motion.a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateAdmin();
                }}
                className="text-left font-serif-luxury text-2xl text-[#D4AF37] pt-2 cursor-pointer"
              >
                Admin Panel
              </button>
            </nav>

            <div className="pt-5 border-t border-white/10">
              <p className="text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
                Concierge &amp; WhatsApp Orders
              </p>
              <a
                href={`tel:+${phoneDigits}`}
                className="mt-1 inline-block text-lg font-medium text-[#FAF6EC] tabular-nums"
              >
                {settings.phoneNumber}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
