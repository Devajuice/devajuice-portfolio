import { useEffect, useRef, useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Navbar from './Navbar';
import Footer from './Footer';
import ScrollProgress from './ScrollProgress';
import BackToTop from './BackToTop';
import { DotShader } from './ui/DotShader';

const ACCENTS = [
  { glow: 'rgba(110, 220, 150, 0.95)', soft: 'rgba(110, 220, 150, 0.28)', ring: 'rgba(110, 220, 150, 0.45)', dotDark: 'rgba(110, 220, 150, 0.58)', dotLight: 'rgba(80, 170, 120, 0.48)' },
  { glow: 'rgba(130, 180, 255, 0.95)', soft: 'rgba(130, 180, 255, 0.28)', ring: 'rgba(130, 180, 255, 0.45)', dotDark: 'rgba(130, 180, 255, 0.58)', dotLight: 'rgba(70, 130, 220, 0.48)' },
  { glow: 'rgba(255, 170, 120, 0.95)', soft: 'rgba(255, 170, 120, 0.28)', ring: 'rgba(255, 170, 120, 0.45)', dotDark: 'rgba(255, 170, 120, 0.58)', dotLight: 'rgba(230, 130, 80, 0.48)' },
  { glow: 'rgba(210, 150, 255, 0.95)', soft: 'rgba(210, 150, 255, 0.28)', ring: 'rgba(210, 150, 255, 0.45)', dotDark: 'rgba(210, 150, 255, 0.58)', dotLight: 'rgba(160, 100, 220, 0.48)' },
  { glow: 'rgba(255, 140, 170, 0.95)', soft: 'rgba(255, 140, 170, 0.28)', ring: 'rgba(255, 140, 170, 0.45)', dotDark: 'rgba(255, 140, 170, 0.58)', dotLight: 'rgba(220, 100, 130, 0.48)' },
  { glow: 'rgba(120, 230, 220, 0.95)', soft: 'rgba(120, 230, 220, 0.28)', ring: 'rgba(120, 230, 220, 0.45)', dotDark: 'rgba(120, 230, 220, 0.58)', dotLight: 'rgba(70, 180, 170, 0.48)' },
];

function pickAccent() {
  return ACCENTS[Math.floor(Math.random() * ACCENTS.length)];
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(hover: none), (pointer: coarse)').matches;
  });

  useEffect(() => {
    const media = window.matchMedia('(hover: none), (pointer: coarse)');
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return isMobile;
}

function MouseSpotlight({ accent }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.28;
    let x = targetX;
    let y = targetY;
    let raf = 0;

    const render = () => {
      raf = 0;
      x += (targetX - x) * 0.12;
      y += (targetY - y) * 0.12;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      if (Math.abs(targetX - x) > 0.4 || Math.abs(targetY - y) > 0.4) {
        raf = window.requestAnimationFrame(render);
      }
    };

    const onMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!raf) raf = window.requestAnimationFrame(render);
    };

    const onDown = (e) => {
      if (e.clientX == null || e.clientY == null) return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!raf) raf = window.requestAnimationFrame(render);
    };

    el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="mouse-spotlight"
      style={{
        '--spot-glow': accent.glow,
        '--spot-soft': accent.soft,
      }}
    />
  );
}

function ClickRipples({ accent }) {
  const [ripples, setRipples] = useState([]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    let id = 0;
    const timers = new Set();
    const onDown = (e) => {
      if (e.button !== 0) return;
      const ripple = { id: ++id, x: e.clientX, y: e.clientY };
      setRipples((prev) => [...prev.slice(-6), ripple]);
      const timer = window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== ripple.id));
        timers.delete(timer);
      }, 900);
      timers.add(timer);
    };

    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {ripples.map((r) => (
        <span
          key={r.id}
          className="bg-click-ripple"
          style={{
            left: r.x,
            top: r.y,
            borderColor: accent.ring,
            boxShadow: `0 0 0 1px ${accent.soft}, 0 0 24px ${accent.soft}`,
          }}
        />
      ))}
    </div>
  );
}

function MobileParallaxBackground({ accent }) {
  const layerA = useRef(null);
  const layerB = useRef(null);
  const layerC = useRef(null);
  const layerD = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    let raf = 0;
    let pointerX = 0;
    let pointerY = 0;

    const update = () => {
      raf = 0;
      const y = window.scrollY || 0;
      const px = pointerX;
      const py = pointerY;
      if (layerA.current) layerA.current.style.transform = `translate3d(${px * -14}px, ${y * 0.18 + py * -10}px, 0)`;
      if (layerB.current) layerB.current.style.transform = `translate3d(${px * 18}px, ${y * -0.1 + py * 14}px, 0)`;
      if (layerC.current) layerC.current.style.transform = `translate3d(${px * -10}px, ${y * 0.07 + py * -8}px, 0)`;
      if (layerD.current) layerD.current.style.transform = `translate3d(${px * 10}px, ${y * -0.04 + py * 10}px, 0)`;
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    const onPoint = (e) => {
      if (e.clientX == null || e.clientY == null) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerX = (e.clientX / w - 0.5);
      pointerY = (e.clientY / h - 0.5);
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPoint, { passive: true });
    window.addEventListener('pointerdown', onPoint, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPoint);
      window.removeEventListener('pointerdown', onPoint);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden="true" className="mobile-parallax">
      <div
        ref={layerA}
        className="mobile-parallax__layer mobile-parallax__orb mobile-parallax__orb--a"
        style={{ background: `radial-gradient(circle at 30% 30%, ${accent.glow}, transparent 68%)` }}
      />
      <div
        ref={layerB}
        className="mobile-parallax__layer mobile-parallax__orb mobile-parallax__orb--b"
        style={{ background: `radial-gradient(circle at 70% 40%, ${accent.soft}, transparent 70%)` }}
      />
      <div ref={layerC} className="mobile-parallax__layer mobile-parallax__ring mobile-parallax__ring--a" style={{ borderColor: accent.ring }} />
      <div ref={layerD} className="mobile-parallax__layer mobile-parallax__ring mobile-parallax__ring--b" style={{ borderColor: accent.soft }} />
      <div className="mobile-parallax__grid" />
      <div className="mobile-parallax__fade" />
    </div>
  );
}

export default function Layout({ theme, toggleTheme, music }) {
  const location = useLocation();
  const outlet = useOutlet();
  const reducedMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const [accent] = useState(pickAccent);

  return (
    <div className="relative min-h-screen bg-bg text-text">
      <a href="#main-content" className="skip-link focus-ring">Skip to content</a>
      <ScrollProgress />

      <div aria-hidden="true" className="site-bg pointer-events-none fixed inset-0 z-0">
        <div className="site-bg__base" />
        {isMobile ? (
          <>
            <MobileParallaxBackground accent={accent} />
            <ClickRipples accent={accent} />
          </>
        ) : (
          <>
            <MouseSpotlight accent={accent} />
            <DotShader
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-90 dark:opacity-100"
              dotColor={theme === 'dark' ? 'rgba(255, 255, 255, 0.11)' : 'rgba(28, 28, 31, 0.09)'}
              accentColor={theme === 'dark' ? accent.dotDark : accent.dotLight}
              dotSize={1.1}
              spacing={28}
              cursorRadius={190}
              distortionStrength={0.3}
              maxScale={2.2}
              waveIntensity={0.12}
              speed={0.45}
              interactive
              overlay={false}
            />
            <ClickRipples accent={accent} />
          </>
        )}
        <div className="site-bg__vignette" />
      </div>

      <Navbar theme={theme} toggleTheme={toggleTheme} music={music} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          id="main-content"
          tabIndex={-1}
          key={location.pathname}
          initial={reducedMotion ? false : { opacity: 0, y: 10, filter: 'blur(4px)' }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(2px)' }}
          transition={reducedMotion ? { duration: 0.01 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          onAnimationStart={() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })}
          className="container-page relative z-10 overflow-x-clip pb-28 pt-24 outline-none md:pb-24 md:pt-28"
        >
          {outlet}
        </motion.main>
      </AnimatePresence>
      <Footer music={music} />
      <BackToTop />
    </div>
  );
}
