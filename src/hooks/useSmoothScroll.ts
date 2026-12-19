import { useEffect } from 'react';
import Lenis from 'lenis';
import Snap from 'lenis/snap';
import 'lenis/dist/lenis.css';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/gsap';

/**
 * Inicializa smooth scrolling con Lenis sincronizado con GSAP ScrollTrigger
 * + auto-encuadre suave por proximidad (lenis/snap) hacia los bloques clave
 * marcados con data-snap="start" | "center" | "end".
 */
export function useSmoothScroll(enabled = true) {
  useEffect(() => {
    if (!enabled || prefersReducedMotion()) return;

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });

    const snap = new Snap(lenis, {
      type: 'proximity',
      distanceThreshold: '28%',
      debounce: 320,
      duration: 0.95,
    });

    const unsubscribers: Array<() => void> = [];
    const registerSnapTargets = () => {
      while (unsubscribers.length > 0) {
        unsubscribers.pop()?.();
      }
      const nodes = document.querySelectorAll<HTMLElement>('[data-snap]');
      nodes.forEach((node) => {
        const align = node.dataset.snap || 'center';
        unsubscribers.push(
          snap.addElement(node, {
            align,
            ignoreTransform: true,
          }),
        );
      });
    };

    registerSnapTargets();

    // Re-calcular posiciones de snap cuando GSAP ScrollTrigger recalcula pins o cargan imágenes
    const onRefresh = () => {
      snap.resize();
    };
    ScrollTrigger.addEventListener('refresh', onRefresh);

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      while (unsubscribers.length > 0) {
        unsubscribers.pop()?.();
      }
      snap.destroy();
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, [enabled]);
}
