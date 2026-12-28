// One small component per section. Each gets the whole content object.
import { ArrowUpRight } from 'lucide-react';
import { splitList } from '../lib/api.js';
import ContactForm from './ContactForm.jsx';

export const external = { target: '_blank', rel: 'noreferrer' };
const grid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

const OutLink = ({ href, label, children }) => (
  <a href={href} aria-label={label} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent" {...external}>
    {children}<ArrowUpRight className="size-4" aria-hidden="true" />
  </a>
);

const Groups = ({ items }) => (
  <div data-stagger className={grid}>
    {items.map((s, i) => (
      <div key={i} className="card">
        <h3 className="mb-3 font-semibold text-accent">{s.group}</h3>
        <ul className="flex flex-wrap gap-2">
          {splitList(s.items).map((x) => <li key={x} className="rounded-md border border-line px-2.5 py-1 text-sm">{x}</li>)}
        </ul>
      </div>
    ))}
  </div>
);

export const sectionViews = {
  about: ({ data, terminal }) => (
    <div className="grid items-start gap-10 lg:grid-cols-2">
      <p data-reveal className="whitespace-pre-line text-lg leading-8 text-muted">{data.profile.about}</p>
      {terminal && <div data-reveal className="min-w-0">{terminal}</div>}
    </div>
  ),

  learning: ({ data }) => (
    <ul data-stagger className={grid}>
      {data.learning.map((x, i) => (
        <li key={i} className="card">
          <h3 className="font-semibold">{x.title}</h3>
          <p className="mt-1 text-sm leading-6 text-muted">{x.details}</p>
          {x.link && <OutLink href={x.link} label={`Open ${x.title}`}>Open</OutLink>}
        </li>
      ))}
    </ul>
  ),

  skills: ({ data }) => <Groups items={data.skills} />,
  tools: ({ data }) => <Groups items={data.tools} />,

  projects: ({ data }) => (
    <>
      {data.projects.length === 0 && <p className="card text-muted">Projects are on the way. Check back soon.</p>}
      <div data-stagger className={grid}>
        {data.projects.map((x, i) => {
          const story = [['The problem', x.problem], ['What I did', x.solution], ['What I learned', x.learned]].filter(([, v]) => v);
          return (
            <article key={i} className="card flex flex-col gap-3">
              {x.image && <img src={x.image} alt="" loading="lazy" className="aspect-video w-full rounded-lg object-cover" />}
              <h3 className="text-lg font-semibold break-words">{x.title}</h3>
              <p className="grow text-sm leading-6 text-muted">{x.description}</p>
              {story.length > 0 && (
                <details className="text-sm">
                  <summary className="flex min-h-11 cursor-pointer items-center text-accent">Project story</summary>
                  {story.map(([label, value]) => (
                    <div key={label} className="mt-2">
                      <h4 className="font-semibold">{label}</h4>
                      <p className="whitespace-pre-line leading-6 text-muted">{value}</p>
                    </div>
                  ))}
                </details>
              )}
              <p className="font-mono text-xs text-accent">{splitList(x.tags).join(' · ')}</p>
              <div className="flex gap-4">
                {x.code && <OutLink href={x.code} label={`Code for ${x.title}`}>Code</OutLink>}
                {x.live && <OutLink href={x.live} label={`Live demo of ${x.title}`}>Live</OutLink>}
              </div>
            </article>
          );
        })}
      </div>
    </>
  ),

  writing: ({ data }) => (
    <ul data-stagger className={grid}>
      {data.posts.map((x) => (
        <li key={x.slug} className="card">
          <a href={`/writeups/${x.slug}`} className="block space-y-2">
            {x.cover && <img src={x.cover} alt="" loading="lazy" className="aspect-video w-full rounded-lg object-cover" />}
            <p className="font-mono text-xs text-accent">{[x.type, x.date].filter(Boolean).join(' · ')}</p>
            <h3 className="text-lg font-semibold break-words">{x.title}</h3>
            <p className="text-sm leading-6 text-muted">{x.summary}</p>
          </a>
        </li>
      ))}
    </ul>
  ),

  journey: ({ data }) => (
    <ol data-stagger className="space-y-6 border-l border-line pl-6">
      {data.journey.map((j, i) => (
        <li key={i}>
          <p className="font-mono text-xs text-accent">{j.period}</p>
          <h3 className="font-semibold">{j.title}</h3>
          {j.place && <p className="text-sm text-muted">{j.place}</p>}
          <p className="mt-1 max-w-2xl whitespace-pre-line text-muted">{j.details}</p>
        </li>
      ))}
    </ol>
  ),

  certificates: ({ data }) => (
    <ul data-stagger className="grid gap-4 sm:grid-cols-2">
      {data.certificates.map((c, i) => (
        <li key={i} className="card">
          <h3 className="font-semibold">{c.title}</h3>
          <p className="text-sm text-muted">{[c.issuer, c.year].filter(Boolean).join(' · ')}</p>
          {c.link && <OutLink href={c.link} label={`Verify ${c.title}`}>Verify</OutLink>}
        </li>
      ))}
    </ul>
  ),

  achievements: ({ data }) => (
    <ul data-stagger className="grid gap-4 sm:grid-cols-2">
      {data.achievements.map((a, i) => (
        <li key={i} className="card">
          <p className="font-mono text-xs text-accent">{a.year}</p>
          <h3 className="font-semibold">{a.title}</h3>
          <p className="whitespace-pre-line text-sm leading-6 text-muted">{a.details}</p>
          {a.link && <OutLink href={a.link} label={`Details of ${a.title}`}>Details</OutLink>}
        </li>
      ))}
    </ul>
  ),

  recommendations: ({ data }) => (
    <div data-stagger className="grid gap-4 sm:grid-cols-2">
      {data.recommendations.map((r, i) => (
        <figure key={i} className="card">
          <blockquote className="leading-7">“{r.quote}”</blockquote>
          <figcaption className="mt-3 text-sm text-muted">{[r.name, r.role].filter(Boolean).join(', ')}</figcaption>
        </figure>
      ))}
    </div>
  ),

  contact: ({ data }) => (
    <div data-reveal className="max-w-2xl space-y-4">
      {data.profile.email && <p className="text-muted">Or email me at <a className="text-accent underline" href={`mailto:${data.profile.email}`}>{data.profile.email}</a></p>}
      <ContactForm />
    </div>
  ),
};
