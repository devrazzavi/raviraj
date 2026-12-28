import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { Field, Fields, ListEditor } from './fields.jsx';
import Messages from './Messages.jsx';

const profileFields = [
  ['photo', 'Photo', 'image'], ['name', 'Name'], ['role', 'Headline'], ['tagline', 'Tagline', 'area'],
  ['status', 'Status badge'], ['location', 'Location'], ['about', 'About me', 'area'],
  ['email', 'Public email', 'text', 'Leave empty to keep your email private. The contact form still works.'],
  ['resume', 'Résumé (PDF)', 'file'],
];

const groupFields = [['group', 'Group name'], ['items', 'Items', 'area', 'Separate with commas']];

const lists = {
  Skills: ['skills', 'skill group', groupFields],
  Tools: ['tools', 'tool group', groupFields],
  Learning: ['learning', 'topic', [['title', 'What you are learning'], ['details', 'Details', 'area'], ['link', 'Course link']]],
  Projects: ['projects', 'project', [
    ['title', 'Title'], ['description', 'Short description', 'area'], ['problem', 'The problem', 'area'],
    ['solution', 'What you did', 'area'], ['learned', 'What you learned', 'area'], ['tags', 'Tags', 'text', 'Separate with commas'],
    ['image', 'Screenshot', 'image'], ['code', 'Code link'], ['live', 'Live link']]],
  Writing: ['posts', 'post', [
    ['published', 'Published (visitors can read it)', 'check'], ['title', 'Title'],
    ['type', 'Type', 'select', '', ['Write-up', 'Case study', 'Blog']], ['date', 'Date', 'date'],
    ['summary', 'Summary', 'area'], ['cover', 'Cover image', 'image'],
    ['body', 'Text', 'long', 'Markdown works: ## Heading, - list, **bold**, and ``` around code.'],
    ['slug', 'Page address', 'text', 'Leave empty to make it from the title. Changing it breaks shared links.']]],
  Journey: ['journey', 'entry', [['title', 'Title'], ['place', 'Place'], ['period', 'When'], ['details', 'Details', 'area']]],
  Certificates: ['certificates', 'certificate', [['title', 'Title'], ['issuer', 'Issued by'], ['year', 'Year'], ['link', 'Verification link']]],
  Achievements: ['achievements', 'achievement', [['title', 'Title'], ['year', 'Year'], ['details', 'Details', 'area'], ['link', 'Link']]],
  Recommendations: ['recommendations', 'recommendation', [['name', 'Name'], ['role', 'Their role'], ['quote', 'What they said', 'area', 'Add only words they gave you permission to publish.']]],
  'Extra sections': ['custom', 'section', [['title', 'Heading'], ['body', 'Text', 'area']]],
};

const siteFields = [['title', 'Browser tab title'], ['contactButton', 'Contact button text'], ['resumeButton', 'Résumé button text'], ['footer', 'Footer text', 'text', 'Leave empty for © year and your name.']];

const tabs = ['Messages', 'Profile', ...Object.keys(lists), 'Look and layout'];

function Login({ onDone }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    api('/login', { method: 'POST', body: { password } }).then(onDone).catch((err) => setError(err.message));
  };
  return (
    <main className="mx-auto max-w-sm px-5 py-24">
      <form onSubmit={submit} className="card space-y-4">
        <h1 className="text-xl font-bold">Admin sign in</h1>
        <label className="block text-sm font-medium">Password
          <input type="password" autoComplete="current-password" required className="field mt-1" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-red-400">{error}</p>}
        <button className="btn w-full">Sign in</button>
      </form>
    </main>
  );
}

export default function Admin() {
  const [signedIn, setSignedIn] = useState(null);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Profile');
  const [dirty, setDirty] = useState(false);
  const [note, setNote] = useState('');
  const [importing, setImporting] = useState(false);
  const [username, setUsername] = useState('devrazzavi');

  useEffect(() => { api('/session').then((s) => setSignedIn(s.signedIn)).catch((e) => setNote(e.message)); }, []);
  useEffect(() => { if (signedIn) api('/admin/content').then(setData).catch((e) => setNote(e.message)); }, [signedIn]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (signedIn === null) return <p role="status" className="p-8 text-muted">{note || 'Loading…'}</p>;
  if (!signedIn) return <Login onDone={() => setSignedIn(true)} />;
  if (!data) return <p role="status" className="p-8 text-muted">{note || 'Loading…'}</p>;

  // Always build on the latest state, so a slow upload cannot undo newer typing.
  const update = (key, change) => {
    setData((d) => ({ ...d, [key]: typeof change === 'function' ? change(d[key]) : change }));
    setDirty(true);
    setNote('');
  };

  const save = async () => {
    setNote('Saving…');
    try {
      setData(await api('/admin/content', { method: 'PUT', body: data }));
      setDirty(false);
      setNote('Saved. Your site is updated.');
    } catch (err) {
      if (err.status === 401) setSignedIn(false);
      setNote(err.message);
    }
  };

  const importRepos = async () => {
    setImporting(true);
    setNote('');
    try {
      const repos = await api(`/admin/github/${encodeURIComponent(username.trim())}`);
      const known = new Set(data.projects.map((p) => p.code.toLowerCase()));
      const fresh = repos.filter((r) => !known.has(r.code.toLowerCase()));
      update('projects', (list) => [...list, ...fresh]);
      setNote(`Added ${fresh.length} repositories. Remove any you don't want, then save.`);
    } catch (err) {
      setNote(err.message);
    }
    setImporting(false);
  };

  return (
    <div className="mx-auto max-w-3xl px-5 pb-32 pt-6">
      <header className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">Admin</h1>
        <a href="/" target="_blank" className="btn-ghost">View site</a>
        <button className="btn-ghost" onClick={() => (!dirty || confirm('Discard unsaved changes?')) && api('/logout', { method: 'POST' }).then(() => location.reload())}>Sign out</button>
      </header>

      <nav aria-label="Admin sections" className="mb-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t} aria-current={tab === t ? 'page' : undefined} className={tab === t ? 'btn' : 'btn-ghost'} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>

      {tab === 'Messages' && <Messages />}

      {tab === 'Profile' && (
        <div className="space-y-4">
          <div className="card space-y-4">
            <Fields schema={profileFields} value={data.profile} onChange={(k, v) => update('profile', (p) => ({ ...p, [k]: v }))} />
          </div>
          <h2 className="pt-4 text-lg font-semibold">Links</h2>
          <ListEditor noun="link" items={data.profile.links} schema={[['label', 'Label'], ['url', 'Address (https://…)']]}
            onChange={(change) => update('profile', (p) => ({ ...p, links: change(p.links) }))} />
        </div>
      )}

      {tab === 'Projects' && (
        <div className="card mb-4 flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1"><Field label="GitHub username" value={username} onChange={setUsername} /></div>
          <button className="btn-ghost" disabled={importing} onClick={importRepos}>{importing ? 'Importing…' : 'Import from GitHub'}</button>
        </div>
      )}

      {lists[tab] && (
        <ListEditor key={tab} items={data[lists[tab][0]]} noun={lists[tab][1]} schema={lists[tab][2]}
          onChange={(change) => update(lists[tab][0], change)} />
      )}

      {tab === 'Look and layout' && (
        <div className="space-y-4">
          <div className="card">
            <Field label="Accent colour" type="color" value={data.appearance.accent} onChange={(v) => update('appearance', (x) => ({ ...x, accent: v }))} hint="Pick a bright colour so it stays readable on the dark background." />
            <label className="mt-3 flex min-h-11 items-center gap-3">
              <input type="checkbox" className="size-5 accent-(--accent)" checked={data.appearance.animations !== false}
                onChange={(e) => update('appearance', (x) => ({ ...x, animations: e.target.checked }))} />
              Animations
            </label>
          </div>
          <label className="card flex items-center gap-3">
            <input type="checkbox" className="size-5 accent-(--accent)" checked={data.appearance.terminal}
              onChange={(e) => update('appearance', (x) => ({ ...x, terminal: e.target.checked }))} />
            Show the terminal panel
          </label>
          <div className="card space-y-4">
            <Fields schema={siteFields} value={data.site} onChange={(k, v) => update('site', (x) => ({ ...x, [k]: v }))} />
          </div>
          <h2 className="pt-4 text-lg font-semibold">Sections, in page order</h2>
          {data.order.map((key, i) => {
            const s = data.sections[key];
            const move = (step) => update('order', (list) => {
              const next = [...list];
              [next[i], next[i + step]] = [next[i + step], next[i]];
              return next;
            });
            return (
              <div key={key} className="card space-y-3">
                <Field label={`Heading for "${key}"`} value={s.title} onChange={(v) => update('sections', (all) => ({ ...all, [key]: { ...all[key], title: v } }))} />
                <div className="flex flex-wrap items-center gap-2">
                  <div className="mr-auto">
                    <Field type="check" label="Show this section" value={s.show} onChange={(v) => update('sections', (all) => ({ ...all, [key]: { ...all[key], show: v } }))} />
                  </div>
                  <button type="button" className="btn-ghost" disabled={i === 0} onClick={() => move(-1)} aria-label={`Move ${key} up`}>↑</button>
                  <button type="button" className="btn-ghost" disabled={i === data.order.length - 1} onClick={() => move(1)} aria-label={`Move ${key} down`}>↓</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-bg/95 p-4">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <p role="status" className="mr-auto text-sm text-muted">{note || (dirty ? 'You have unsaved changes.' : 'All changes saved.')}</p>
          <button className="btn" disabled={!dirty} onClick={save}>Save changes</button>
        </div>
      </div>
    </div>
  );
}
