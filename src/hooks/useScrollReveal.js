import { useEffect } from 'react';

const REVEAL_SELECTOR = '[data-reveal]';

/**
 * Lightweight, once-only IntersectionObserver scroll-reveal hook.
 * Toggles `.is-revealed` directly on DOM nodes to avoid React re-renders.
 * Respects prefers-reduced-motion and falls back immediately when
 * IntersectionObserver is unavailable.
 */
export function useScrollReveal(containerRef) {
  useEffect(() => {
    const root = containerRef?.current || document;
    const targets = Array.from(root.querySelectorAll(REVEAL_SELECTOR));
    if (!targets.length) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -4% 0px',
      }
    );

    targets.forEach((el) => {
      if (!el.classList.contains('is-revealed')) {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [containerRef]);
}
