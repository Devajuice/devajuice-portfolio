import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, Terminal } from 'runeicons-react';
import { Home, User, FolderKanban, Music } from 'lucide-react';
import { useEffect, useState } from 'react';
import { profile } from '../data/site';
import { cn } from '../lib/utils';
import PillNavigation from './ui/PillNavigation';
import MusicPill from './MusicPill';

const navItems = [
  { id: '/', label: 'Home', icon: Home },
  { id: '/about', label: 'About', icon: User },
  { id: '/projects', label: 'Projects', icon: FolderKanban },
  { id: '/listening', label: 'Listening', icon: Music },
];

export default function Navbar({ theme, toggleTheme, music }) {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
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
            <button
              type="button"
              onClick={toggleTheme}
              className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface/80 text-text-muted transition-colors duration-200 hover:bg-surface-hover hover:text-text"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>
      </header>

      <nav
        className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="glass-nav mx-auto flex max-w-md items-center justify-around rounded-2xl border border-border/80 bg-bg/94 p-1.5 shadow-lg backdrop-blur-md">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <Link
                key={item.id}
                to={item.id}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'focus-ring flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 transition-colors duration-200',
                  isActive ? 'bg-surface-hover text-text' : 'text-text-muted hover:text-text'
                )}
              >
                <Icon size={18} aria-hidden="true" strokeWidth={isActive ? 2.2 : 1.8} />
                <span className="font-mono text-[10px] leading-none tracking-[0.01em]">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
