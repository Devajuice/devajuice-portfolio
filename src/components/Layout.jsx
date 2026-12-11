import { useEffect, useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Navbar from './Navbar';
import Footer from './Footer';
import ScrollProgress from './ScrollProgress';
import BackToTop from './BackToTop';
import { DotShader } from './ui/DotShader';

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





export default function Layout({ theme, toggleTheme, music }) {
  const location = useLocation();
  const outlet = useOutlet();
  const reducedMotion = useReducedMotion();
  const isMobile = useIsMobile();

  return (
    <div className="relative min-h-screen bg-bg text-text">
      <a href="#main-content" className="skip-link focus-ring">Skip to content</a>
      <ScrollProgress />

      <div aria-hidden="true" className="site-bg pointer-events-none fixed inset-0 z-0">
        <div className="site-bg__base" />
        {!isMobile && (
          <DotShader
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-90 dark:opacity-100"
            dotColor={theme === 'dark' ? 'rgba(255, 255, 255, 0.11)' : 'rgba(28, 28, 31, 0.09)'}
            accentColor={theme === 'dark' ? 'rgba(255, 255, 255, 0.11)' : 'rgba(28, 28, 31, 0.09)'}
            dotSize={1.1}
            spacing={28}
            distortionStrength={0}
            maxScale={1}
            waveIntensity={0.12}
            speed={0.45}
            interactive={false}
            overlay={false}
          />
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
