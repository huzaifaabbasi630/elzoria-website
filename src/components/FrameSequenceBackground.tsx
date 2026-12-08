import { useEffect, useRef } from 'react';

const FRAME_COUNT = 90;

export function FrameSequenceBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !context) {
      console.error('Unable to initialize the frame sequence canvas.');
      return;
    }

    let animationFrame = 0;
    let disposed = false;
    const frames = Array.from({ length: FRAME_COUNT }, () => new Image());
    let requestedFrame = 0;
    let renderedFrame = 0;

    const drawFrame = (index: number) => {
      const image = frames[index];
      if (!image?.complete || image.naturalWidth === 0) return;

      const width = window.innerWidth;
      const height = window.innerHeight;
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      context.drawImage(
        image,
        (width - drawWidth) / 2,
        (height - drawHeight) / 2,
        drawWidth,
        drawHeight
      );
      renderedFrame = index;
    };

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      drawFrame(renderedFrame);
    };

    const updateFrame = () => {
      animationFrame = 0;
      const maxScroll = window.innerHeight;
      const progress =
        maxScroll > 0
          ? Math.min(1, Math.max(0, window.scrollY / maxScroll))
          : 0;
      requestedFrame = Math.round(progress * (FRAME_COUNT - 1));
      drawFrame(requestedFrame);
    };

    const scheduleFrame = () => {
      if (!animationFrame) {
        animationFrame = window.requestAnimationFrame(updateFrame);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('scroll', scheduleFrame, { passive: true });

    frames.forEach((image, index) => {
      image.decoding = 'async';
      image.onload = () => {
        if (!disposed && index === requestedFrame) drawFrame(index);
      };
      image.onerror = () => {
        console.error(`Unable to load frame image ${index + 1}.`);
      };
      image.src = `/frame/frame_${String(index + 1).padStart(4, '0')}.webp`;
    });

    scheduleFrame();

    return () => {
      disposed = true;
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('scroll', scheduleFrame);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      frames.forEach((image) => {
        image.onload = null;
        image.onerror = null;
        image.src = '';
      });
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 w-full h-screen z-0 pointer-events-none"
      />
      <div className="fixed inset-0 z-[1] pointer-events-none bg-gradient-to-b from-[#062B22]/35 via-black/25 to-[#062B22]/55" />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 38%, rgba(0, 0, 0, 0.42) 100%)',
        }}
      />
    </>
  );
}
