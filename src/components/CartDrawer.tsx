import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import {
  buildOrderWhatsAppUrl,
  formatPKR,
  getEffectivePrice,
  triggerExternalUrl,
} from '../data/watches';
import { CartItem } from '../types/watch';
import { WatchPhoto } from './WatchPhoto';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

interface CompletedReceipt {
  orderNumber: string;
  fullName: string;
  phone: string;
  city: string;
  total: number;
  whatsappUrl: string;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const { settings, placeOrder } = useStore();

  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [receipt, setReceipt] = useState<CompletedReceipt | null>(null);

  useEffect(() => {
    if (isOpen && step === 'success' && items.length > 0) {
      setStep('cart');
    }
  }, [isOpen, items.length, step]);

  const subtotal = items.reduce(
    (sum, item) => sum + getEffectivePrice(item.product) * item.quantity,
    0
  );

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!fullName.trim() || !phone.trim() || !city.trim() || !address.trim()) {
      setFormError('Please enter your full name, phone number, city, and address.');
      return;
    }

    setSubmitting(true);
    const orderNumber = `ELZ-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      await placeOrder({
        orderNumber,
        fullName: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        notes: notes.trim(),
        items: items.map((i) => ({
          productId: i.product.id,
          name: i.product.name,
          price: getEffectivePrice(i.product),
          quantity: i.quantity,
          image: i.product.images[0] || '',
        })),
        total: subtotal,
      });

      const whatsappUrl = buildOrderWhatsAppUrl({
        orderNumber,
        fullName: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        notes: notes.trim(),
        items,
        total: subtotal,
        whatsappNumber: settings.whatsappNumber,
      });

      setReceipt({
        orderNumber,
        fullName: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        total: subtotal,
        whatsappUrl,
      });

      triggerExternalUrl(whatsappUrl);
      onClearCart();
      setStep('success');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    onClose();
    window.setTimeout(() => {
      if (step === 'success') {
        setStep('cart');
        setReceipt(null);
      }
    }, 300);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[95] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#062B22]/75 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Shopping cart and checkout"
            className="relative z-10 w-full max-w-md bg-[#FAF6EC] text-[#1B1B1B] h-full flex flex-col shadow-[-24px_0_64px_rgba(6,43,34,0.45)]"
          >
            {/* Header */}
            <div className="px-6 py-5 bg-[#062B22] text-[#FAF6EC] border-b border-[#D4AF37]/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {step === 'checkout' && (
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    aria-label="Back to bag"
                    className="p-1.5 text-[#F4DC8A] hover:text-[#FAF6EC] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <div>
                  <h2 className="font-serif-luxury text-lg tracking-wide text-[#FAF6EC]">
                    {step === 'cart' && 'Your ELZORIA Bag'}
                    {step === 'checkout' && 'Cash on Delivery'}
                    {step === 'success' && 'Order Received'}
                  </h2>
                  {step === 'cart' && (
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#F4DC8A]">
                      {items.reduce((s, i) => s + i.quantity, 0)} Items
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close bag"
                className="w-9 h-9 rounded-sm border border-[#D4AF37]/40 hover:bg-[#D4AF37] text-[#FAF6EC] hover:text-[#062B22] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {step === 'cart' && (
                <>
                  {items.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12">
                      <div className="w-16 h-16 rounded-full bg-[#062B22] text-[#D4AF37] flex items-center justify-center mb-5">
                        <ShoppingBag className="w-6 h-6" />
                      </div>
                      <p className="font-serif-luxury text-xl font-semibold text-[#062B22]">
                        Your Bag is Empty
                      </p>
                      <p className="mt-2 text-xs sm:text-sm text-[#1B1B1B]/70 max-w-xs">
                        Discover automatic, chronograph, retro digital, and classic luxury watches.
                      </p>
                      <a
                        href="#collection"
                        onClick={handleClose}
                        className="mt-6 px-7 py-3 bg-[#062B22] hover:bg-[#0B4A3A] text-[#FAF6EC] text-xs font-semibold uppercase tracking-[0.16em] rounded-sm"
                      >
                        Browse Collection
                      </a>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {items.map((item) => {
                        const unitPrice = getEffectivePrice(item.product);
                        return (
                          <div
                            key={item.product.id}
                            className="flex gap-4 p-3.5 bg-white border border-[#062B22]/10 rounded-sm"
                          >
                            <div className="w-20 shrink-0 rounded-sm overflow-hidden">
                              <WatchPhoto
                                src={item.product.images[0]}
                                alt={item.product.name}
                                aspectClass="aspect-square"
                              />
                            </div>

                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h3 className="font-serif-luxury text-sm font-semibold text-[#062B22] truncate">
                                    {item.product.name}
                                  </h3>
                                  <p className="text-[11px] text-[#1B1B1B]/65 mt-0.5 tabular-nums">
                                    {formatPKR(unitPrice)}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(item.product.id)}
                                  aria-label={`Remove ${item.product.name}`}
                                  className="text-[#1B1B1B]/50 hover:text-[#A61E22] p-1 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="mt-3 flex items-center justify-between">
                                <div className="inline-flex items-center border border-[#062B22]/15 rounded-sm bg-[#FAF6EC]">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(item.product.id, -1)}
                                    aria-label="Decrease quantity"
                                    className="w-7 h-7 flex items-center justify-center text-[#062B22] cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-8 text-center text-xs font-semibold tabular-nums">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(item.product.id, 1)}
                                    aria-label="Increase quantity"
                                    className="w-7 h-7 flex items-center justify-center text-[#062B22] cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>

                                <span className="text-sm font-bold text-[#B8902C] tabular-nums">
                                  {formatPKR(unitPrice * item.quantity)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {step === 'checkout' && (
                <form id="elzoria-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
                  <div className="p-3.5 rounded-sm bg-[#062B22]/8 border border-[#062B22]/20 flex items-center gap-3">
                    <Banknote className="w-5 h-5 text-[#062B22] shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-[#062B22] uppercase tracking-wider">
                        Cash on Delivery
                      </p>
                      <p className="text-[11px] text-[#1B1B1B]/70">
                        Free nationwide delivery. Pay in cash upon arrival.
                      </p>
                    </div>
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="p-3 rounded-sm bg-[#A61E22]/10 border border-[#A61E22]/35 text-xs text-[#A61E22]"
                    >
                      {formError}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="cod-fullname"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#062B22] mb-1.5"
                    >
                      Full Name *
                    </label>
                    <input
                      id="cod-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#062B22]/15 focus:border-[#D4AF37] focus:outline-none rounded-sm text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cod-phone"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#062B22] mb-1.5"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="cod-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="03XX-XXXXXXX"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#062B22]/15 focus:border-[#D4AF37] focus:outline-none rounded-sm text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cod-city"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#062B22] mb-1.5"
                    >
                      City *
                    </label>
                    <input
                      id="cod-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Karachi, Lahore, Islamabad..."
                      className="w-full px-3.5 py-2.5 bg-white border border-[#062B22]/15 focus:border-[#D4AF37] focus:outline-none rounded-sm text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cod-address"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#062B22] mb-1.5"
                    >
                      Address *
                    </label>
                    <textarea
                      id="cod-address"
                      rows={3}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House #, Street, Sector / Block"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#062B22]/15 focus:border-[#D4AF37] focus:outline-none rounded-sm text-sm resize-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cod-notes"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#062B22] mb-1.5"
                    >
                      Notes (Optional)
                    </label>
                    <input
                      id="cod-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Gift note or delivery timing"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#062B22]/15 focus:border-[#D4AF37] focus:outline-none rounded-sm text-sm"
                    />
                  </div>
                </form>
              )}

              {step === 'success' && receipt && (
                <div className="py-8 flex flex-col items-center text-center">
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                    className="w-20 h-20 rounded-full bg-[#062B22] border-2 border-[#D4AF37] flex items-center justify-center shadow-lg"
                  >
                    <svg viewBox="0 0 48 48" className="w-10 h-10">
                      <motion.path
                        d="M12 25 L20 33 L36 16"
                        fill="none"
                        stroke="#F4DC8A"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.5, delay: 0.15 }}
                      />
                    </svg>
                  </motion.div>

                  <h3 className="mt-6 font-serif-luxury text-2xl font-semibold text-[#062B22]">
                    Order Received
                  </h3>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#0B4A3A] tabular-nums">
                    Order ID: {receipt.orderNumber}
                  </p>
                  <p className="mt-3 text-sm text-[#1B1B1B]/75 max-w-xs leading-relaxed">
                    Thank you, {receipt.fullName}. Your order has been saved and prepared for WhatsApp confirmation.
                  </p>

                  <div className="mt-6 w-full p-4 bg-white border border-[#D4AF37]/40 rounded-sm text-left text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[#1B1B1B]/65">City</span>
                      <span className="font-semibold">{receipt.city}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#1B1B1B]/65">Phone</span>
                      <span className="font-semibold tabular-nums">{receipt.phone}</span>
                    </div>
                    <div className="pt-2 border-t border-[#062B22]/10 flex justify-between text-sm font-bold">
                      <span className="text-[#062B22]">Total (COD)</span>
                      <span className="text-[#B8902C] tabular-nums">{formatPKR(receipt.total)}</span>
                    </div>
                  </div>

                  <a
                    href={receipt.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 w-full py-3.5 bg-[#062B22] hover:bg-[#0B4A3A] text-[#FAF6EC] text-xs font-semibold uppercase tracking-[0.16em] rounded-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                    <span>Open WhatsApp Order</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-3 py-2 text-xs uppercase tracking-wider text-[#1B1B1B]/65 hover:text-[#062B22] cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              )}
            </div>

            {/* Footer Totals */}
            {step !== 'success' && items.length > 0 && (
              <div className="p-6 bg-white border-t border-[#062B22]/12 space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-serif-luxury text-base font-semibold text-[#062B22]">
                    Total (PKR)
                  </span>
                  <span className="text-xl font-bold text-[#B8902C] tabular-nums">
                    {formatPKR(subtotal)}
                  </span>
                </div>

                {step === 'cart' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full py-3.5 bg-gold-gradient bg-gold-gradient-hover text-[#062B22] text-xs font-bold uppercase tracking-[0.18em] rounded-sm transition-all cursor-pointer"
                  >
                    Proceed to Checkout (COD)
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="elzoria-checkout-form"
                    disabled={submitting}
                    className="w-full py-3.5 bg-[#062B22] hover:bg-[#0B4A3A] disabled:opacity-60 text-[#FAF6EC] text-xs font-semibold uppercase tracking-[0.16em] rounded-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                    <span>{submitting ? 'Saving Order...' : 'Confirm & Order on WhatsApp'}</span>
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
