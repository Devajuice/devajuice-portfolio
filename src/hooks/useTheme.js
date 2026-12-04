import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export function useTheme() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem('theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#fafaf9' : '#111214');
  }, [theme]);

  const toggleTheme = useCallback((event) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const applyTheme = () => {
      // Apply DOM attrs immediately so View Transition captures the new state.
      const root = document.documentElement;
      root.dataset.theme = next;
      root.style.colorScheme = next;
      localStorage.setItem('theme', next);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', next === 'light' ? '#fafaf9' : '#111214');
    };

    // Smooth, composited circular reveal (no per-element repaint).
    if (
      typeof document !== 'undefined' &&
      typeof document.startViewTransition === 'function' &&
      !prefersReduced
    ) {
      const x = event?.clientX ?? window.innerWidth;
      const y = event?.clientY ?? 0;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      try {
        const transition = document.startViewTransition(() => {
          flushSync(() => {
            applyTheme();
            setTheme(next);
          });
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 480,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {});
        return;
      } catch {
        // fall through to plain switch
      }
    }

    applyTheme();
    setTheme(next);
  }, [theme]);

  return { theme, toggleTheme };
}
