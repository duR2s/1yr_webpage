import { useEffect, useState } from 'react';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import { LoginGate } from '@/components/LoginGate';
import { SoundtrackDrawer } from '@/components/SoundtrackDrawer';
import { HeroSection } from '@/sections/HeroSection';
import { CounterSection } from '@/sections/CounterSection';
import { LetterSection } from '@/sections/LetterSection';
import { GallerySection } from '@/sections/GallerySection';
import { MessageSection } from '@/sections/MessageSection';
import { visualAssets } from '@/data/assets';

function preloadImage(src?: string): Promise<void> {
  if (!src) return Promise.resolve();
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(() => resolve());
      } else {
        resolve();
      }
    };
    img.onerror = () => resolve();
    img.src = src;
  });
}

export function App() {
  const [passcode, setPasscode] = useState('');
  const [isRevealed, setIsRevealed] = useState(false);
  const [isPageReady, setIsPageReady] = useState(false);
  const [isGalleryExpanded, setIsGalleryExpanded] = useState(false);

  useSmoothScroll(isRevealed);

  // Precargar fuentes, imágenes clave y esperar inicialización de GSAP/fluidos en paralelo al login
  useEffect(() => {
    let cancelled = false;

    const waitForWindowLoad =
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            window.addEventListener('load', () => resolve(), { once: true });
          });

    const waitForFonts = document.fonts?.ready
      ? document.fonts.ready.then(() => undefined).catch(() => undefined)
      : Promise.resolve();

    const waitForFrames = () =>
      new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => resolve());
        });
      });

    const readiness = Promise.all([
      waitForFonts,
      waitForWindowLoad,
      preloadImage(visualAssets.skyClouds),
      preloadImage(visualAssets.klimtKiss),
      preloadImage(visualAssets.groveAvenue),
    ]).then(waitForFrames);

    const safetyTimeout = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 5500);
    });

    Promise.race([readiness, safetyTimeout]).then(() => {
      if (!cancelled) setIsPageReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Bloquear scroll mientras el login/loading siga visible
  useEffect(() => {
    if (isRevealed) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [isRevealed]);

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      <main className="flex w-full flex-col">
        <HeroSection />
        <CounterSection />
        <LetterSection />
        <GallerySection
          passcode={passcode}
          onExpandedChange={setIsGalleryExpanded}
        />
        <MessageSection />
      </main>

      <SoundtrackDrawer
        isHidden={!isRevealed || isGalleryExpanded}
        autoPlay={isRevealed}
      />

      {!isRevealed && (
        <LoginGate
          isPageReady={isPageReady}
          onAuthenticated={setPasscode}
          onRevealComplete={() => setIsRevealed(true)}
        />
      )}
    </div>
  );
}

export default App;
