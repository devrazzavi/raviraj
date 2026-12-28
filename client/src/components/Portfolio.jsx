import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Download, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api.js';
import Terminal from './Terminal.jsx';
import { external, sectionViews } from './sections.jsx';
import { motionAllowed, spotlight, useAnimations } from '../lib/animate.js';

function Section({ id, title, children }) {
  return (
    <section id={id} className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
      <h2 data-reveal className="heading mb-8 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
      {children}
    </section>
  );
}

export default function Portfolio() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const root = useRef(null);
  useAnimations(root, data);

  useEffect(() => {
    api('/content').then(setData).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!data) return;
    document.documentElement.style.setProperty('--accent', data.appearance.accent);
    document.title = data.site.title || `${data.profile.name} | Portfolio`;
  }, [data]);

  if (error) return <p role="alert" className="p-8">{error}</p>;
  if (!data) return <p role="status" className="p-8 text-muted">Loading…</p>;

  const { profile: p, sections, site, order, skills, projects, custom } = data;
  // Empty sections stay hidden.
  const has = {
    about: p.about, projects: true, contact: true, writing: data.posts.length,
    ...Object.fromEntries(['learning', 'skills', 'tools', 'journey', 'certificates', 'achievements', 'recommendations']
      .map((key) => [key, data[key].length])),
  };
  const visible = (id) => sections[id].show && Boolean(has[id]);
  const navLabels = { about: 'About', skills: 'Skills', projects: 'Projects', writing: 'Writing', contact: 'Contact' };

  const animate = motionAllowed(data.appearance.animations);

  const terminal = data.appearance.terminal && <Terminal profile={p} skills={skills} projects={projects} animate={animate} />;

  return (
    <div ref={root} className={animate ? 'animated' : ''} onPointerMove={animate ? spotlight : undefined}>
      <div data-progress aria-hidden="true" className="fixed inset-x-0 top-0 z-30 h-0.5 origin-left scale-x-0 bg-accent" />
      <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
        <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center gap-4 px-5">
          <a href="#top" className="flex min-h-14 shrink-0 items-center gap-2 font-semibold">
            <ShieldCheck className="size-5 text-accent" aria-hidden="true" /><span className="sr-only sm:not-sr-only">{p.name}</span>
          </a>
          <div className="ml-auto flex gap-1 overflow-x-auto">
            {['about', 'skills', 'projects', 'contact'].filter(visible).map((id) => (
              <a key={id} href={`#${id}`} className="flex min-h-14 items-center px-2 text-sm capitalize sm:px-3 text-muted hover:text-accent">{id}</a>
            ))}
          </div>
        </nav>
      </header>

      <main id="top">
        <div className="relative isolate">
          <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
          <div aria-hidden="true" className="glow absolute -z-10" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:py-24">
            <div className="min-w-0 space-y-6">
              {p.status && <p data-hero className="inline-block rounded-full border border-line bg-card px-3 py-1 font-mono text-xs text-accent">{p.status}</p>}
              <h1 data-hero className="text-balance text-4xl font-bold tracking-tight sm:text-6xl">{p.role}</h1>
              <p data-hero className="max-w-xl text-lg leading-8 text-muted">{p.tagline}</p>
              {p.location && <p data-hero className="flex items-center gap-2 text-sm text-muted"><MapPin className="size-4" aria-hidden="true" />{p.location}</p>}
              <div data-hero className="flex flex-wrap gap-3">
                {visible('contact') && <a href="#contact" className="btn"><Mail className="size-4" aria-hidden="true" />{site.contactButton || 'Contact me'}</a>}
                {p.resume && <a href={p.resume} className="btn-ghost" {...external}><Download className="size-4" aria-hidden="true" />{site.resumeButton || 'Résumé'}</a>}
                {p.links.filter((l) => l.url).map((l) => (
                  <a key={l.url} href={l.url} className="btn-ghost" {...external}>{l.label}<ArrowUpRight className="size-4" aria-hidden="true" /></a>
                ))}
              </div>
            </div>
            {p.photo ? (
              <div data-hero className="order-first mx-auto w-full max-w-xs sm:max-w-sm lg:order-none lg:max-w-md">
                <div className="portrait">
                  <img src={p.photo} alt={`Portrait of ${p.name}`} width="900" height="900" fetchPriority="high" className="relative aspect-square w-full object-cover" />
                </div>
              </div>
            ) : terminal || null}
          </div>
        </div>

        {order.filter(visible).map((id) => {
          const View = sectionViews[id];
          return (
            <Section key={id} id={id} title={sections[id].title}>
              <View data={data} terminal={p.photo ? terminal : null} />
            </Section>
          );
        })}

        {custom.map((c, i) => (
          <Section key={i} title={c.title}>
            <p data-reveal className="max-w-3xl whitespace-pre-line leading-8 text-muted">{c.body}</p>
          </Section>
        ))}
      </main>

      <footer className="border-t border-line px-5 py-8 text-center text-sm text-muted">{site.footer || `© ${new Date().getFullYear()} ${p.name}`}</footer>
    </div>
  );
}
