import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import { api } from '../lib/api.js';

export function Field({ label, type = 'text', value, onChange, hint, options }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const upload = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return setError('The file is larger than 4 MB.');
    const body = new FormData();
    body.append('file', file);
    setBusy(true);
    setError('');
    try {
      onChange((await api('/admin/upload', { method: 'POST', body })).url);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  if (type === 'check') {
    return (
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
        <input type="checkbox" className="size-5 accent-(--accent)" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
        {label}
      </label>
    );
  }

  const isFile = type === 'image' || type === 'file';
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {type === 'select' ? (
        <select id={id} className="field" value={value || options[0]} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : type === 'area' || type === 'long' ? (
        <textarea id={id} rows={type === 'long' ? 14 : 4} className={`field ${type === 'long' ? 'font-mono text-sm' : ''}`} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {type === 'image' && value && <img src={value} alt="Current upload" className="size-11 rounded-lg object-cover" />}
          <input id={id} type={type === 'color' || type === 'date' ? type : 'text'} className={type === 'color' ? 'h-11 w-20 bg-transparent' : 'field min-w-0 flex-1'}
            value={value} onChange={(e) => onChange(e.target.value)} />
          {isFile && (
            <label className="btn-ghost focus-within:outline-2 focus-within:outline-accent">
              <Upload className="size-4" aria-hidden="true" />{busy ? 'Uploading…' : 'Upload'}
              <input type="file" className="sr-only" onChange={upload} accept={type === 'image' ? 'image/png,image/jpeg,image/webp,image/gif' : 'application/pdf'} />
            </label>
          )}
        </div>
      )}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-sm text-red-400">{error}</p>}
    </div>
  );
}

export function Fields({ schema, value, onChange }) {
  return schema.map(([key, label, type, hint, options]) => (
    <Field key={key} label={label} type={type} hint={hint} options={options} value={value[key] ?? ''} onChange={(v) => onChange(key, v)} />
  ));
}

export function ListEditor({ items, onChange, schema, noun }) {
  const set = (i, key, v) => onChange((list) => list.map((item, n) => (n === i ? { ...item, [key]: v } : item)));
  const move = (i, step) => onChange((list) => {
    const next = [...list];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    return next;
  });
  const blank = () => Object.fromEntries(schema.map(([key]) => [key, '']));

  return (
    <div className="space-y-4">
      <button type="button" className="btn-ghost" onClick={() => onChange((list) => [blank(), ...list])}>
        <Plus className="size-4" aria-hidden="true" />Add {noun}
      </button>
      {items.map((item, i) => (
        // The key includes the list length so upload states reset when items are added or removed.
        <fieldset key={`${items.length}-${i}`} className="card space-y-3">
          <legend className="px-2 text-sm text-muted">{noun} {i + 1}</legend>
          <Fields schema={schema} value={item} onChange={(key, v) => set(i, key, v)} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></button>
            <button type="button" className="btn-ghost" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></button>
            <button type="button" className="btn-ghost text-red-400" onClick={() => confirm(`Delete this ${noun}?`) && onChange((list) => list.filter((_, n) => n !== i))}>
              <Trash2 className="size-4" aria-hidden="true" />Delete
            </button>
          </div>
        </fieldset>
      ))}
    </div>
  );
}
