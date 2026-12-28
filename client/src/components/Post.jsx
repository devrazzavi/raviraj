import { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import { ArrowLeft } from 'lucide-react';
import { api } from '../lib/api.js';

export default function Post({ slug }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/posts/${slug}`).then((d) => {
      document.documentElement.style.setProperty('--accent', d.appearance.accent);
      document.title = `${d.post.title} | ${d.name}`;
      setData(d);
    }).catch((e) => setError(e.message));
  }, [slug]);

  const back = <a href="/#writing" className="inline-flex min-h-11 items-center gap-2 text-sm text-accent"><ArrowLeft className="size-4" aria-hidden="true" />Back to portfolio</a>;

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      {back}
      {error && <p role="alert" className="card mt-6">{error}</p>}
      {!data && !error && <p role="status" className="mt-6 text-muted">Loading…</p>}
      {data && (
        <article className="mt-6">
          {!data.post.published && <p className="card mb-6 text-sm">Draft: only you can see this while signed in.</p>}
          <p className="font-mono text-xs text-accent">{[data.post.type, data.post.date].filter(Boolean).join(' · ')}</p>
          <h1 className="mt-2 text-balance text-3xl font-bold tracking-tight break-words sm:text-4xl">{data.post.title}</h1>
          {data.post.cover && <img src={data.post.cover} alt="" className="mt-6 w-full rounded-2xl border border-line" />}
          <div className="prose-post mt-8"><Markdown>{data.post.body}</Markdown></div>
        </article>
      )}
    </main>
  );
}
