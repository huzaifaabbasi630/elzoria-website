import React, { useState } from 'react';
import { FALLBACK_WATCH_PHOTO, SECONDARY_FALLBACK_PHOTO } from '../data/watches';

interface WatchPhotoProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
}

export const WatchPhoto: React.FC<WatchPhotoProps> = ({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/5]',
}) => {
  const [loaded, setLoaded] = useState(false);
  const [currentSrc, setCurrentSrc] = useState<string>(src || FALLBACK_WATCH_PHOTO);
  const [fallbackLevel, setFallbackLevel] = useState(0);

  // Sync if prop src updates (e.g. admin edits image)
  React.useEffect(() => {
    setCurrentSrc(src || FALLBACK_WATCH_PHOTO);
    setFallbackLevel(0);
    setLoaded(false);
  }, [src]);

  const handleError = () => {
    if (fallbackLevel === 0) {
      setFallbackLevel(1);
      setCurrentSrc(FALLBACK_WATCH_PHOTO);
    } else if (fallbackLevel === 1) {
      setFallbackLevel(2);
      setCurrentSrc(SECONDARY_FALLBACK_PHOTO);
    } else {
      setLoaded(true);
    }
  };

  return (
    <div className={`relative w-full ${aspectClass} overflow-hidden bg-[#EFE7D4]`}>
      {!loaded && <div className="absolute inset-0 skeleton-shimmer bg-[#EFE7D4]" />}
      <img
        src={currentSrc}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
};
