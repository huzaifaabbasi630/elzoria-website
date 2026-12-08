import React, { useState } from 'react';
import { Check, Facebook, Instagram, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { normalizeWhatsAppDigits, triggerExternalUrl } from '../data/watches';

interface ContactAndFooterProps {
  onNavigateAdmin: () => void;
}

export const ContactAndFooter: React.FC<ContactAndFooterProps> = ({ onNavigateAdmin }) => {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const waDigits = normalizeWhatsAppDigits(settings.whatsappNumber);
  const phoneDigits = normalizeWhatsAppDigits(settings.phoneNumber);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) return;

    const text = [
      `Assalam-o-Alaikum ${settings.storeName},`,
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      `Message: ${message.trim()}`,
    ].join('\n');

    triggerExternalUrl(`https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`);
    setSent(true);
    setName('');
    setPhone('');
    setMessage('');
    window.setTimeout(() => setSent(false), 5000);
  };

  return (
    <>
      {/* Contact Section (Soft Cream #EFE7D4) */}
      <section id="contact" className="py-24 sm:py-28 bg-[#EFE7D4] text-[#1B1B1B]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#0B4A3A] mb-2">
              Private Concierge
            </p>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl font-semibold text-[#062B22]">
              Get in Touch
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#1B1B1B]/75 leading-relaxed">
              Need help selecting a timepiece, arranging a velvet gift box, or checking your courier dispatch? Reach us anytime.
            </p>

            <div className="mt-8 space-y-4">
              <a
                href={`tel:+${phoneDigits}`}
                className="flex items-center gap-4 p-4 rounded-sm bg-[#FAF6EC] border border-[#062B22]/12 hover:border-[#D4AF37] transition-colors"
              >
                <div className="w-11 h-11 rounded-sm bg-[#062B22] text-[#D4AF37] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#1B1B1B]/65">
                    Telephone
                  </p>
                  <p className="text-base font-semibold text-[#062B22] tabular-nums">
                    {settings.phoneNumber}
                  </p>
                </div>
              </a>

              <a
                href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                  `Assalam-o-Alaikum ${settings.storeName}, I would like assistance choosing a watch.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-sm bg-[#FAF6EC] border border-[#062B22]/12 hover:border-[#0B4A3A] transition-colors"
              >
                <div className="w-11 h-11 rounded-sm bg-[#0B4A3A] text-[#FAF6EC] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#1B1B1B]/65">
                    WhatsApp Concierge
                  </p>
                  <p className="text-base font-semibold text-[#0B4A3A] tabular-nums">
                    Chat on {settings.phoneNumber}
                  </p>
                </div>
              </a>

              <div className="flex items-center gap-4 p-4 rounded-sm bg-[#FAF6EC] border border-[#062B22]/12">
                <div className="w-11 h-11 rounded-sm bg-[#062B22] text-[#D4AF37] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#1B1B1B]/65">
                    Nationwide Delivery
                  </p>
                  <p className="text-sm font-medium text-[#062B22]">
                    Cash on Delivery Across All Cities in Pakistan
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-7 p-6 sm:p-10 rounded-sm bg-[#FAF6EC] border border-[#062B22]/12 shadow-sm"
          >
            <h3 className="font-serif-luxury text-2xl font-semibold text-[#062B22] mb-6">
              Send an Inquiry
            </h3>

            {sent && (
              <div className="mb-6 p-4 rounded-sm bg-[#0B4A3A]/10 border border-[#0B4A3A]/35 flex items-center gap-3 text-sm text-[#062B22]">
                <Check className="w-4 h-4 text-[#0B4A3A] shrink-0" />
                <span>Your inquiry has been prepared in WhatsApp.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#062B22] mb-2"
                  >
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-4 py-3 bg-white border border-[#062B22]/15 focus:border-[#D4AF37] focus:outline-none rounded-sm text-sm text-[#1B1B1B]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#062B22] mb-2"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full px-4 py-3 bg-white border border-[#062B22]/15 focus:border-[#D4AF37] focus:outline-none rounded-sm text-sm text-[#1B1B1B]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#062B22] mb-2"
                >
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what watch or gift set you are looking for..."
                  className="w-full px-4 py-3 bg-white border border-[#062B22]/15 focus:border-[#D4AF37] focus:outline-none rounded-sm text-sm text-[#1B1B1B] resize-none"
                />
              </div>

              <button
                type="submit"
                className="px-8 py-3.5 bg-[#062B22] hover:bg-[#0B4A3A] text-[#FAF6EC] text-xs font-semibold uppercase tracking-[0.18em] rounded-sm inline-flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Send via WhatsApp</span>
              </button>
            </form>
          </motion.div>
        </div>
      </section>

      {/* Deep Emerald Footer with Large Faded ELZORIA Text */}
      <footer className="relative bg-[#062B22] text-[#FAF6EC] pt-16 pb-10 overflow-hidden border-t border-[#D4AF37]/25">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
            <div className="md:col-span-5">
              <a
                href="#home"
                className="font-serif-luxury text-2xl font-bold tracking-[0.26em] text-[#D4AF37]"
              >
                {settings.storeName || 'ELZORIA'}
              </a>
              <p className="mt-3 text-sm text-[#FAF6EC]/75 max-w-sm leading-relaxed">
                {settings.heroTagline} Crafted automatic, chronograph, classic, retro digital, and luxury gift watches across Pakistan.
              </p>
              <p className="mt-4 text-sm font-semibold text-[#F4DC8A] tabular-nums">
                {settings.phoneNumber}
              </p>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37] mb-4">
                Navigation
              </p>
              <nav className="grid grid-cols-2 gap-3 text-sm text-[#FAF6EC]/80">
                <a href="#home" className="hover:text-[#F4DC8A] transition-colors">
                  Home
                </a>
                <a href="#categories" className="hover:text-[#F4DC8A] transition-colors">
                  Categories
                </a>
                <a href="#collection" className="hover:text-[#F4DC8A] transition-colors">
                  Collection
                </a>
                <a href="#offers" className="hover:text-[#F4DC8A] transition-colors">
                  Offers
                </a>
                <a href="#contact" className="hover:text-[#F4DC8A] transition-colors">
                  Contact
                </a>
                <button
                  type="button"
                  onClick={onNavigateAdmin}
                  className="text-left text-[#F4DC8A] hover:text-[#FAF6EC] cursor-pointer"
                >
                  Admin Panel
                </button>
              </nav>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37] mb-4">
                Connect
              </p>
              <div className="flex items-center gap-3">
                <a
                  href={settings.instagramUrl || 'https://instagram.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-10 h-10 rounded-sm border border-[#D4AF37]/40 hover:bg-[#D4AF37] text-[#FAF6EC] hover:text-[#062B22] flex items-center justify-center transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href={settings.facebookUrl || 'https://facebook.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-10 h-10 rounded-sm border border-[#D4AF37]/40 hover:bg-[#D4AF37] text-[#FAF6EC] hover:text-[#062B22] flex items-center justify-center transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href={`https://wa.me/${waDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="w-10 h-10 rounded-sm bg-[#0B4A3A] hover:bg-[#D4AF37] border border-[#D4AF37]/40 text-[#FAF6EC] hover:text-[#062B22] flex items-center justify-center transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          <div className="py-6 text-center select-none overflow-hidden">
            <p
              aria-hidden="true"
              className="font-serif-luxury text-5xl sm:text-8xl lg:text-[130px] font-bold tracking-[0.22em] text-[#FAF6EC]/[0.06] leading-none"
            >
              {settings.storeName || 'ELZORIA'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF6EC]/65">
            <p>© 2026 {settings.storeName || 'Elzoria'}. All rights reserved.</p>
            <p>Cash on Delivery Nationwide · {settings.phoneNumber}</p>
          </div>
        </div>
      </footer>

      {/* Floating Gentle-Pulse WhatsApp Button */}
      <div className="fixed bottom-5 right-5 z-40">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#0B4A3A] animate-ping opacity-30"
        />
        <a
          href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
            `Assalam-o-Alaikum ${settings.storeName}, I would like to inquire about your watches.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="relative w-12 h-12 rounded-full bg-[#062B22] hover:bg-[#0B4A3A] border-2 border-[#D4AF37] text-[#FAF6EC] shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        >
          <MessageCircle className="w-5 h-5 text-[#D4AF37]" />
        </a>
      </div>
    </>
  );
};
