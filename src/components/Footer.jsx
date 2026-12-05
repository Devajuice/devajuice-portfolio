import { Mail, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { profile } from '../data/site';
import Quote from './Quote';
import MusicPill from './MusicPill';
import { GithubIcon, LinkedinIcon, InstagramIcon, LastfmIcon, LibreFmIcon, ListenBrainzIcon } from './BrandIcons';
import { useToast } from './useToast';

const socialLinkClass = 'focus-ring muted-link inline-flex rounded-lg p-2.5 transition-colors hover:bg-surface-hover';

export default function Footer({ music }) {
  const showToast = useToast();
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      showToast?.('Email copied to clipboard', 'success', 2200);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast?.('Could not copy email', 'error', 2600);
    }
  };

  return (
    <footer className="relative border-t border-border/70">
      <div className="container-page py-10 pb-28 sm:py-12 md:pb-12">
        <Quote />
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row">
          <div className="flex flex-col items-center gap-3 sm:items-start">
            <p className="font-mono text-[12px] text-text-muted">
              © {new Date().getFullYear()} {profile.name}. Built with care.
            </p>
            <MusicPill music={music} className="max-w-full" />
          </div>
          <div className="flex items-center gap-1">
            <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className={socialLinkClass}><GithubIcon className="h-[18px] w-[18px]" /></a>
            <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className={socialLinkClass}><LinkedinIcon className="h-[18px] w-[18px]" /></a>
            <a href={profile.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={socialLinkClass}><InstagramIcon className="h-[18px] w-[18px]" /></a>
            <a href={profile.lastfm} target="_blank" rel="noopener noreferrer" aria-label="Last.fm" className={socialLinkClass}><LastfmIcon className="h-[18px] w-[18px]" /></a>
            <a href={profile.librefm} target="_blank" rel="noopener noreferrer" aria-label="Libre.fm" className={socialLinkClass}><LibreFmIcon className="h-[18px] w-[18px]" /></a>
            <a href={profile.listenbrainz} target="_blank" rel="noopener noreferrer" aria-label="ListenBrainz" className={socialLinkClass}><ListenBrainzIcon className="h-[18px] w-[18px]" /></a>
            <a href={`mailto:${profile.email}`} aria-label="Email" className={socialLinkClass}><Mail size={18} aria-hidden="true" /></a>
            <button
              type="button"
              onClick={copyEmail}
              aria-label={copied ? 'Email copied' : 'Copy email address'}
              title={copied ? 'Copied!' : 'Copy email'}
              className={socialLinkClass}
            >
              {copied ? <Check size={18} aria-hidden="true" className="text-live" /> : <Copy size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
