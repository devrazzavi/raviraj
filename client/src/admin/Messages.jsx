import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export default function Messages() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/admin/messages').then(setList).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    const timer = setInterval(load, 30_000);
    return () => clearInterval(timer);
  }, []);

  const act = (id, options) => api(`/admin/messages/${id}`, options).then(load).catch((e) => setError(e.message));

  if (error) return <p role="alert" className="text-red-400">{error}</p>;
  if (!list) return <p role="status" className="text-muted">Loading…</p>;
  if (!list.length) return <p className="card text-muted">No messages yet.</p>;

  return (
    <ul className="space-y-4">
      {list.map((m) => (
        <li key={m.id} className={`card space-y-2 ${m.read ? '' : 'border-accent'}`}>
          <p className="font-semibold">{m.name} {!m.read && <span className="ml-2 rounded bg-accent px-2 text-xs text-black">New</span>}</p>
          <p className="text-sm text-muted break-all"><a className="underline" href={`mailto:${m.email}`}>{m.email}</a> · {new Date(m.date).toLocaleString()}</p>
          <p className="whitespace-pre-line break-words">{m.message}</p>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => act(m.id, { method: 'PATCH', body: { read: !m.read } })}>Mark {m.read ? 'unread' : 'read'}</button>
            <button className="btn-ghost text-red-400" onClick={() => confirm('Delete this message?') && act(m.id, { method: 'DELETE' })}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
