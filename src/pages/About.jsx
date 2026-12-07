import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion, useReducedMotion } from 'framer-motion';
import { Send, ArrowDownToLine, MapPin, ChevronDown } from 'runeicons-react';
import { Copy, Check, Laptop, Code2, Wrench, Globe } from 'lucide-react';
import { GithubIcon, LinkedinIcon, InstagramIcon, LibreFmIcon, ListenBrainzIcon } from '../components/BrandIcons';
import { profile, about, experiences } from '../data/site';
import Reveal from '../components/Reveal';
import { useToast } from '../components/useToast';

const usesSections = [
  {
    title: 'Workspace',
    icon: Laptop,
    items: [
      { name: 'Laptop', note: 'My daily driver for development, study, and everything in between.' },
      { name: 'Nothing Phone (1)', note: 'For testing, communication, and music on the go.' },
    ],
  },
  {
    title: 'Development',
    icon: Code2,
    items: [
      { name: 'Zed', note: 'Primary editor — fast, minimal, and built for focus.' },
      { name: 'Git + GitHub', note: 'Version control and where my projects live.' },
      { name: 'Vite', note: 'Fast dev server and build tool for frontend projects.' },
      { name: 'React', note: 'My go-to for building interfaces.' },
      { name: 'Tailwind CSS', note: 'Utility-first styling for moving quickly without fighting CSS.' },
      { name: 'Node.js', note: 'Runtime for tooling and backend experiments.' },
      { name: 'Python', note: 'For data analysis, scripts, and problem solving.' },
    ],
  },
  {
    title: 'Tools',
    icon: Wrench,
    items: [
      { name: 'Vercel', note: 'Hosting and serverless functions for personal projects.' },
      { name: 'Figma', note: 'For quick UI exploration and visual references.' },
      { name: 'Chrome DevTools', note: 'Debugging, performance checks, and responsive testing.' },
    ],
  },
  {
    title: 'This site',
    icon: Globe,
    items: [
      { name: 'React + Vite', note: 'The foundation — fast builds and a simple component model.' },
      { name: 'Tailwind CSS v4', note: 'Design tokens and styling.' },
      { name: 'Framer Motion', note: 'Subtle motion and page transitions, with reduced-motion support.' },
      { name: 'ListenBrainz API', note: 'Powers the live listening features.' },
      { name: 'Geist & Geist Mono', note: 'Typography for body text and technical UI details.' },
    ],
  },
];

export default function About() {
  const [expandedGroups, setExpandedGroups] = useState({});
  const [copied, setCopied] = useState(false);
  const reduced = useReducedMotion();
  const showToast = useToast();

  const toggleGroup = (label) => {
    setExpandedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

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
    <>
      <Helmet>
        <title>About | {profile.name}</title>
        <meta name="description" content={about.short} />
      </Helmet>

      <Reveal className="max-w-3xl">
        <p className="section-label">About</p>
        <h1 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">A bit more about me</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-text-secondary sm:text-base">{about.short}</p>
      </Reveal>

      <div className="mt-10 grid min-w-0 gap-4 [&>*]:min-w-0">
        <Reveal as="section" className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-text">Background</h2>
          <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-text-secondary">
            {about.paragraphs.map((p) => <p key={p}>{p}</p>)}
          </div>
        </Reveal>

        <Reveal as="section" className="card p-5 sm:p-6" delay={0.04}>
          <h2 className="text-lg font-semibold tracking-tight text-text">Education</h2>
          <div className="mt-5 space-y-5">
            {about.education.map((item) => (
              <div key={item.title} className="relative border-l border-border pl-5">
                <span className="absolute top-1.5 -left-[4.5px] h-2 w-2 rounded-full bg-text-subtle" aria-hidden="true" />
                <h3 className="font-medium text-text">{item.title}</h3>
                <p className="mt-1 font-mono text-[12px] text-text-muted">{item.subtitle}</p>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{item.description}</p>
              </div>
            ))}
          </div>
        </Reveal>

        {experiences.length > 0 && (
          <Reveal as="section" className="card p-5 sm:p-6" delay={0.08}>
            <h2 className="text-lg font-semibold tracking-tight text-text">Experience</h2>
            <div className="mt-5 space-y-5">
              {experiences.map((exp) => (
                <div key={`${exp.company}-${exp.role}`} className="flex flex-col gap-2 border-l border-border pl-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <a href={exp.url} target="_blank" rel="noopener noreferrer" className="focus-ring rounded-sm font-medium text-text underline-offset-4 hover:underline">{exp.company}</a>
                    <p className="mt-0.5 text-sm text-text-muted">{exp.role}</p>
                    <p className="text-sm text-text-muted">{exp.location}</p>
                  </div>
                  <p className="shrink-0 font-mono text-[12px] text-text-muted">{exp.period}</p>
                </div>
              ))}
            </div>
          </Reveal>
        )}

        {about.interests?.length > 0 && (
          <Reveal as="section" className="card p-5 sm:p-6" delay={0.12}>
            <h2 className="text-lg font-semibold tracking-tight text-text">Beyond code</h2>
            <div className="mt-5 space-y-6">
              {about.interests.map((group) => {
                const items = group.items || [];
                const limit = 4;
                const hasMore = items.length > limit;
                const isExpanded = !!expandedGroups[group.label];
                const visibleItems = hasMore && !isExpanded ? items.slice(0, limit) : items;

                return (
                  <div key={group.label}>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <p className="text-[15px] font-semibold text-text">{group.label}</p>
                      {hasMore && (
                        <button
                          type="button"
                          onClick={() => toggleGroup(group.label)}
                          className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-text-muted transition hover:text-text"
                          aria-expanded={isExpanded}
                        >
                          {isExpanded ? 'Show less' : `Show all (${items.length})`}
                          <motion.span animate={{ rotate: isExpanded ? 180 : 0 }} transition={reduced ? { duration: 0 } : { duration: 0.2 }} className="inline-flex">
                            <ChevronDown size={14} aria-hidden="true" />
                          </motion.span>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                      {visibleItems.map((item, i) => {
                        const label = item.title ? `${item.title} ${group.label === 'Reading' ? 'cover' : 'poster'}` : `${group.label} ${group.label === 'Reading' ? 'cover' : 'poster'}`;
                        const isExtra = i >= limit;
                        const content = (
                          <>
                            <div className="aspect-[2/3] overflow-hidden rounded-xl border border-border bg-surface-hover">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={label}
                                  className="h-full w-full object-cover transition duration-300 ease-out [@media(hover:hover)]:group-hover:scale-[1.03]"
                                  loading="lazy"
                                  decoding="async"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center px-3 text-center">
                                  <span className="font-mono text-[11px] leading-relaxed text-text-subtle">Add poster</span>
                                </div>
                              )}
                            </div>
                            <figcaption className="mt-2 truncate text-[12px] text-text-muted" title={item.title}>
                              {item.title || 'Untitled'}
                            </figcaption>
                          </>
                        );

                        const Fig = reduced ? 'figure' : motion.figure;
                        const motionProps = !reduced && isExtra ? {
                          initial: { opacity: 0, y: 10 },
                          animate: { opacity: 1, y: 0 },
                          transition: { duration: 0.28, delay: Math.min((i - limit) * 0.03, 0.2), ease: [0.22, 1, 0.36, 1] },
                        } : {};

                        return (
                          <Fig key={`${group.label}-${item.title}-${i}`} className="min-w-0" {...motionProps}>
                            {item.url ? (
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group focus-ring block rounded-xl"
                              >
                                {content}
                              </a>
                            ) : (
                              <div className="group">{content}</div>
                            )}
                          </Fig>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        )}

        <Reveal as="section" className="card p-5 sm:p-6" delay={about.interests?.length > 0 ? 0.16 : 0.12}>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-text">What I use</h2>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">
                Tools, software, and setup I use to build, learn, and stay productive.
              </p>
            </div>
            <p className="hidden shrink-0 font-mono text-[11px] text-text-subtle sm:block">Updated Dec 2026</p>
          </div>
          <div className="mt-6 space-y-6">
            {usesSections.map((section) => {
              const Icon = section.icon;
              return (
                <div key={section.title}>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-hover/70 text-text-muted" aria-hidden="true">
                      <Icon size={15} />
                    </span>
                    <h3 className="text-[15px] font-semibold text-text">{section.title}</h3>
                  </div>
                  <ul className="mt-3 divide-y divide-border/70">
                    {section.items.map((item) => (
                      <li key={item.name} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-4">
                        <span className="min-w-[10rem] font-mono text-[13px] font-medium text-text">{item.name}</span>
                        <span className="text-sm leading-relaxed text-text-muted">{item.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="mt-5 font-mono text-[11px] text-text-subtle sm:hidden">Updated Dec 2026</p>
        </Reveal>

        <Reveal as="section" className="card p-5 sm:p-6" delay={about.interests?.length > 0 ? 0.2 : 0.16}>
          <h2 className="text-lg font-semibold tracking-tight text-text">Let&apos;s connect</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-text-secondary">Have an idea, opportunity, or just want to say hi? Feel free to reach out.</p>
          <p className="mt-4 inline-flex items-center gap-2 font-mono text-[12px] text-text-muted"><MapPin size={14} aria-hidden="true" /> {profile.location}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={`mailto:${profile.email}`} className="btn-primary focus-ring"><Send size={15} /> Email</a>
            <button type="button" onClick={copyEmail} className="btn-secondary focus-ring" aria-label={copied ? 'Email copied' : 'Copy email address'}>
              {copied ? <Check size={15} aria-hidden="true" className="text-live" /> : <Copy size={15} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy email'}
            </button>
            <a href={profile.resume} download={profile.resumeName} className="btn-secondary focus-ring"><ArrowDownToLine size={15} /> Resume</a>
            <a href={profile.github} target="_blank" rel="noopener noreferrer" className="btn-secondary focus-ring"><GithubIcon className="h-4 w-4" /> GitHub</a>
            <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="btn-secondary focus-ring"><LinkedinIcon className="h-4 w-4" /> LinkedIn</a>
            <a href={profile.instagram} target="_blank" rel="noopener noreferrer" className="btn-secondary focus-ring"><InstagramIcon className="h-4 w-4" /> Instagram</a>
            <a href={profile.librefm} target="_blank" rel="noopener noreferrer" className="btn-secondary focus-ring"><LibreFmIcon className="h-4 w-4" /> Libre.fm</a>
            <a href={profile.listenbrainz} target="_blank" rel="noopener noreferrer" className="btn-secondary focus-ring"><ListenBrainzIcon className="h-4 w-4" /> ListenBrainz</a>
          </div>
        </Reveal>
      </div>
    </>
  );
}
