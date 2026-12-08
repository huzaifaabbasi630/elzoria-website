import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';

interface SaleTimerBarProps {
  onShopSale: () => void;
  onVisibilityChange: (visible: boolean) => void;
}

export const SaleTimerBar: React.FC<SaleTimerBarProps> = ({
  onShopSale,
  onVisibilityChange,
}) => {
  const { settings } = useStore();
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    const end = new Date(settings.saleEndIso).getTime();
    return Number.isNaN(end) ? 0 : Math.max(0, end - Date.now());
  });
  const [endedNoticeDismissed, setEndedNoticeDismissed] = useState(false);

  useEffect(() => {
    setEndedNoticeDismissed(false);
    const update = () => {
      const end = new Date(settings.saleEndIso).getTime();
      const diff = Number.isNaN(end) ? 0 : Math.max(0, end - Date.now());
      setRemainingMs(diff);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [settings.saleEndIso, settings.saleEnabled]);

  // If countdown hits zero, show "Sale Ended" briefly then auto-hide
  useEffect(() => {
    if (!settings.saleEnabled) {
      onVisibilityChange(false);
      return;
    }

    if (remainingMs === 0) {
      onVisibilityChange(true);
      const hideTimer = window.setTimeout(() => {
        setEndedNoticeDismissed(true);
        onVisibilityChange(false);
      }, 2500);
      return () => window.clearTimeout(hideTimer);
    }

    onVisibilityChange(true);
  }, [settings.saleEnabled, remainingMs, onVisibilityChange]);

  if (!settings.saleEnabled || (remainingMs === 0 && endedNoticeDismissed)) {
    return null;
  }

  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="fixed top-0 inset-x-0 z-[60] h-[40px] bg-gold-gradient text-[#062B22] border-b border-[#B8902C]/40 flex items-center justify-center px-3 sm:px-6 shadow-sm">
      {remainingMs === 0 ? (
        <p className="text-xs font-bold uppercase tracking-[0.2em]">Sale Ended</p>
      ) : (
        <div className="max-w-7xl w-full flex items-center justify-center gap-3 sm:gap-5 text-[11px] sm:text-xs font-semibold">
          <span className="uppercase tracking-[0.14em] truncate">
            {settings.saleMessage || 'SALE ENDS IN'}
          </span>

          <span className="font-bold tabular-nums tracking-wider whitespace-nowrap">
            {pad(days)} Days : {pad(hours)} Hrs : {pad(mins)} Min : {pad(secs)} Sec
          </span>

          <button
            type="button"
            onClick={onShopSale}
            className="hidden sm:inline-flex px-3 py-1 bg-[#062B22] hover:bg-[#0B4A3A] text-[#FAF6EC] text-[10px] font-semibold uppercase tracking-[0.16em] rounded-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            Shop the Sale
          </button>
        </div>
      )}
    </div>
  );
};
