import { Helmet } from 'react-helmet-async';
import { Laptop, Code2, Wrench, Globe } from 'lucide-react';
import { profile } from '../data/site';
import Reveal from '../components/Reveal';

const sections = [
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

export default function Uses() {
  return (
    <>
      <Helmet>
        <title>Uses | {profile.name}</title>
        <meta name="description" content={`Tools, software, and gear ${profile.name} uses for development and daily work.`} />
      </Helmet>

      <Reveal className="max-w-3xl">
        <p className="section-label">Uses</p>
        <h1 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">What I use</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-text-secondary sm:text-base">
          A living list of the tools, software, and setup I use to build, learn, and stay productive.
        </p>
      </Reveal>

      <div className="mt-10 space-y-4">
        {sections.map((section, index) => {
          const Icon = section.icon;
          return (
            <Reveal as="section" key={section.title} className="card p-5 sm:p-6" delay={index * 0.04}>
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-hover/70 text-text-muted" aria-hidden="true">
                  <Icon size={17} />
                </span>
                <h2 className="text-lg font-semibold tracking-tight text-text">{section.title}</h2>
              </div>
              <ul className="mt-5 divide-y divide-border/70">
                {section.items.map((item) => (
                  <li key={item.name} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-4">
                    <span className="min-w-[10rem] font-mono text-[13px] font-medium text-text">{item.name}</span>
                    <span className="text-sm leading-relaxed text-text-muted">{item.note}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          );
        })}
      </div>

      <Reveal as="p" className="mt-8 font-mono text-[12px] text-text-subtle" delay={0.2}>
        Last updated Dec 2026.
      </Reveal>
    </>
  );
}
