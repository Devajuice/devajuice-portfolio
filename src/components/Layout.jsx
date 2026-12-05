import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Navbar from './Navbar';
import Footer from './Footer';
import ScrollProgress from './ScrollProgress';
import BackToTop from './BackToTop';

export default function Layout({ theme, toggleTheme, music }) {
  const location = useLocation();
  const outlet = useOutlet();
  const reducedMotion = useReducedMotion();

  return (
    <div className="relative min-h-screen bg-bg text-text">
      <a href="#main-content" className="skip-link focus-ring">Skip to content</a>
      <ScrollProgress />
      <div aria-hidden="true" className="bg-grid pointer-events-none fixed inset-0" />
      <div aria-hidden="true" className="bg-atmosphere pointer-events-none fixed inset-0" />
      <div aria-hidden="true" className="bg-noise pointer-events-none fixed inset-0" />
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
          className="container-page relative overflow-x-hidden pb-28 pt-24 outline-none md:pb-24 md:pt-28"
        >
          {outlet}
        </motion.main>
      </AnimatePresence>
      <Footer music={music} />
      <BackToTop />
    </div>
  );
}
