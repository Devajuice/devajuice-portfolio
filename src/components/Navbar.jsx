import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, Terminal } from 'runeicons-react';
import { Home, User, FolderKanban, Music, Laptop } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from 'framer-motion';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { profile } from '../data/site';
import { cn } from '../lib/utils';
import PillNavigation from './ui/PillNavigation';
import MusicPill from './MusicPill';

const navItems = [
  { id: '/', label: 'Home', icon: Home },
  { id: '/about', label: 'About', icon: User },
  { id: '/projects', label: 'Projects', icon: FolderKanban },
  { id: '/listening', label: 'Listening', icon: Music },
  { id: '/uses', label: 'Uses', icon: Laptop },
];

export default function Navbar({ theme, toggleTheme, music }) {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const active = navItems.find((i) => i.id === location.pathname)?.id || '/';

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 8);
    };
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <>
      <header
        className={cn(
          'glass-nav fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-200',
          scrolled
            ? 'border-b border-border/80 bg-bg/92 backdrop-blur-md'
            : 'border-b border-transparent bg-bg/78 backdrop-blur-sm'
        )}
      >
        <div className="container-page grid h-16 grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-4">
          <Link
            to="/"
            className="focus-ring inline-flex w-fit items-center gap-2 rounded-lg font-semibold tracking-tight text-text"
            aria-label={`${profile.shortName} home`}
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface/80 text-text-muted shadow-sm">
              <Terminal size={17} />
            </span>
            <span className="hidden text-sm sm:inline">{profile.shortName}</span>
          </Link>

          <div className="hidden justify-self-center md:block">
            <PillNavigation
              items={navItems.map(({ id, label }) => ({ id, label }))}
              value={active}
              onChange={(id) => navigate(id)}
              ariaLabel="Primary navigation"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <div className="hidden lg:block">
              <MusicPill music={music} />
            </div>
            <motion.button
              type="button"
              onClick={toggleTheme}
              whileTap={reducedMotion ? undefined : { scale: 0.94 }}
              whileHover={reducedMotion ? undefined : { y: -1 }}
              className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface/80 text-text-muted transition-colors duration-200 hover:bg-surface-hover hover:text-text"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </motion.button>
          </div>
        </div>
      </header>

      <MobileNav
        items={navItems}
        activeId={active}
        reducedMotion={reducedMotion}
        onSelect={(id) => navigate(id)}
      />
    </>
  );
}

function MobileNav({ items, activeId, onSelect, reducedMotion }) {
  const barRef = useRef(null);
  const itemRefs = useRef([]);
  const pointerDownRef = useRef(false);
  const draggingRef = useRef(false);
  const didDragRef = useRef(false);
  const startXRef = useRef(0);

  const targetX = useMotionValue(0);
  const targetW = useMotionValue(0);

  const springX = useSpring(targetX, { stiffness: 420, damping: 34, mass: 0.55 });
  const springW = useSpring(targetW, { stiffness: 420, damping: 34, mass: 0.55 });
  const xVelocity = useVelocity(springX);

  // Liquid stretch: moving fast => stretch horizontally and squash vertically.
  const scaleX = useTransform(xVelocity, (v) => {
    const abs = Math.min(Math.abs(v), 2600);
    return 1 + (abs / 2600) * 0.42;
  });
  const scaleY = useTransform(xVelocity, (v) => {
    const abs = Math.min(Math.abs(v), 2600);
    return 1 - (abs / 2600) * 0.24;
  });

  const [dragging, setDragging] = useState(false);
  const [hoverIndex, setHoverIndex] = useState(null);

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );
  const [prevActiveIndex, setPrevActiveIndex] = useState(activeIndex);
  if (prevActiveIndex !== activeIndex) {
    setPrevActiveIndex(activeIndex);
    setHoverIndex(null);
  }
  const visualIndex = hoverIndex != null ? hoverIndex : activeIndex;

  const measure = useCallback((index) => {
    const el = itemRefs.current[index];
    const bar = barRef.current;
    if (!el || !bar) return null;
    return { x: el.offsetLeft, w: el.offsetWidth };
  }, []);

  const syncToIndex = useCallback(
    (index, immediate = false) => {
      const m = measure(index);
      if (!m) return;
      if (immediate) {
        // Jump without spring lag on mount/resize/layout changes.
        springX.jump(m.x);
        springW.jump(m.w);
        targetX.set(m.x);
        targetW.set(m.w);
      } else {
        targetX.set(m.x);
        targetW.set(m.w);
      }
    },
    [measure, springW, springX, targetW, targetX]
  );

  const mountedRef = useRef(false);
  useLayoutEffect(() => {
    // Jump on first mount (no slide-in from origin), animate on tab switches.
    syncToIndex(activeIndex, !mountedRef.current);
    mountedRef.current = true;
  }, [activeIndex, syncToIndex]);

  useEffect(() => {
    if (!barRef.current) return;
    const onResize = () => syncToIndex(activeIndex, true);
    window.addEventListener('resize', onResize);

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncToIndex(activeIndex, true));
      ro.observe(barRef.current);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [activeIndex, syncToIndex]);

  const indexFromClientX = useCallback(
    (clientX) => {
      const bar = barRef.current;
      if (!bar) return activeIndex;
      const rect = bar.getBoundingClientRect();
      const localX = clientX - rect.left;
      let closest = 0;
      let closestDist = Infinity;
      for (let i = 0; i < items.length; i += 1) {
        const el = itemRefs.current[i];
        if (!el) continue;
        const mid = el.offsetLeft + el.offsetWidth / 2;
        const dist = Math.abs(localX - mid);
        if (dist < closestDist) {
          closestDist = dist;
          closest = i;
        }
      }
      return closest;
    },
    [activeIndex, items.length]
  );

  const moveToPointer = useCallback(
    (clientX) => {
      const bar = barRef.current;
      if (!bar) return;
      const idx = indexFromClientX(clientX);
      setHoverIndex(idx);

      const m = measure(idx);
      if (!m) return;

      // Follow the finger directly (centered on pointer), clamped within the bar.
      // The spring lag behind this target is what creates the liquid stretch.
      const rect = bar.getBoundingClientRect();
      const localX = clientX - rect.left;
      const half = m.w / 2;
      const minX = itemRefs.current[0]?.offsetLeft ?? m.x;
      const last = itemRefs.current[items.length - 1];
      const maxX = last ? last.offsetLeft + last.offsetWidth - m.w : m.x;
      const rawX = localX - half;
      const clampedX = Math.max(minX, Math.min(maxX, rawX));

      targetX.set(clampedX);
      targetW.set(m.w);
    },
    [indexFromClientX, items.length, measure, targetW, targetX]
  );

  const handlePointerDown = (e) => {
    if (reducedMotion) return;
    if (e.button != null && e.button !== 0) return;
    pointerDownRef.current = true;
    draggingRef.current = false;
    didDragRef.current = false;
    startXRef.current = e.clientX;
    barRef.current?.setPointerCapture?.(e.pointerId);

    // Immediate visual feedback on press (animates the liquid pill to the tab).
    const idx = indexFromClientX(e.clientX);
    setHoverIndex(idx);
    if (idx !== activeIndex) {
      syncToIndex(idx, false);
    }
  };

  const handlePointerMove = (e) => {
    if (!pointerDownRef.current) return;
    const dx = e.clientX - startXRef.current;
    if (!draggingRef.current && Math.abs(dx) > 6) {
      draggingRef.current = true;
      didDragRef.current = true;
      setDragging(true);
    }
    if (draggingRef.current) {
      moveToPointer(e.clientX);
    }
  };

  const finishDrag = (e) => {
    if (!pointerDownRef.current) return;
    const wasDrag = draggingRef.current;
    pointerDownRef.current = false;
    draggingRef.current = false;
    setDragging(false);

    const idx = indexFromClientX(e.clientX);

    if (wasDrag) {
      // Commit the drag selection.
      setHoverIndex(null);
      syncToIndex(idx, false);
      const item = items[idx];
      if (item && item.id !== activeId) {
        onSelect(item.id);
      }
    } else {
      // Tap: keep the press feedback; let the Link handle navigation.
      const item = items[idx];
      if (!item || item.id === activeId) {
        setHoverIndex(null);
        syncToIndex(activeIndex, false);
      }
      // Otherwise keep hoverIndex until the route change confirms it.
    }
  };

  const handlePointerUp = (e) => {
    finishDrag(e);
  };

  const handlePointerCancel = () => {
    pointerDownRef.current = false;
    draggingRef.current = false;
    setDragging(false);
    setHoverIndex(null);
    syncToIndex(activeIndex, false);
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] md:hidden"
      aria-label="Mobile navigation"
    >
      <div
        ref={barRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className={cn(
          'glass-nav relative mx-auto flex max-w-md touch-none select-none items-center justify-around rounded-2xl border border-border/80 bg-bg/94 p-1.5 shadow-lg backdrop-blur-md',
          dragging && 'cursor-grabbing'
        )}
        style={{ WebkitTapHighlightColor: 'transparent', WebkitUserSelect: 'none', userSelect: 'none' }}
      >
        {/* Liquid glass active indicator */}
        {!reducedMotion && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 left-0 top-1.5 z-0 rounded-xl"
            style={{
              x: springX,
              width: springW,
              scaleX,
              scaleY,
              transformOrigin: '50% 50%',
              background:
                'linear-gradient(180deg, color-mix(in srgb, var(--color-surface-hover) 78%, transparent) 0%, color-mix(in srgb, var(--color-surface-hover) 92%, transparent) 100%)',
              border: '1px solid color-mix(in srgb, var(--color-text) 10%, transparent)',
              boxShadow:
                '0 1px 2px rgb(0 0 0 / 0.05), 0 8px 20px rgb(0 0 0 / 0.08), inset 0 1px 0 color-mix(in srgb, white 20%, transparent), inset 0 -1px 0 color-mix(in srgb, black 6%, transparent)',
              backdropFilter: 'blur(10px) saturate(140%)',
              WebkitBackdropFilter: 'blur(10px) saturate(140%)',
              willChange: 'transform, width',
            }}
          />
        )}

        {items.map((item, index) => {
          const Icon = item.icon;
          const isActive = activeId === item.id;
          const isVisual = visualIndex === index;
          return (
            <Link
              key={item.id}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              to={item.id}
              aria-current={isActive ? 'page' : undefined}
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
              onClick={(e) => {
                // Suppress the native link click after a drag-swipe; navigation
                // was already committed on pointer up.
                if (didDragRef.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  didDragRef.current = false;
                }
              }}
              className={cn(
                'focus-ring relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 transition-colors duration-200',
                isActive || isVisual ? 'text-text' : 'text-text-muted hover:text-text'
              )}
            >
              {isActive && reducedMotion && <span className="absolute inset-0 -z-10 rounded-xl bg-surface-hover" />}
              <Icon
                size={18}
                aria-hidden="true"
                strokeWidth={isActive || isVisual ? 2.2 : 1.8}
                className="relative"
              />
              <span className="relative font-mono text-[10px] leading-none tracking-[0.01em]">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

