import { useState } from 'react';
import { api } from '../lib/api.js';

const empty = { name: '', email: '', message: '', website: '' };

export default function ContactForm() {
  const [form, setForm] = useState(empty);
  const [state, setState] = useState({ status: 'idle', errors: {}, note: '' });

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: 'sending', errors: {}, note: '' });
    try {
      await api('/contact', { method: 'POST', body: form });
      setForm(empty);
      setState({ status: 'sent', errors: {}, note: 'Message sent. Thank you!' });
    } catch (err) {
      // Keep what the visitor typed so they can fix it and resend.
      setState({ status: 'error', errors: err.fields ?? {}, note: err.fields ? 'Please fix the fields below.' : err.message });
    }
  };

  const field = (key, label, props = {}) => {
    const Tag = props.rows ? 'textarea' : 'input';
    return (
      <div>
        <label htmlFor={key} className="mb-1 block text-sm font-medium">{label}</label>
        <Tag id={key} className="field" required value={form[key]} {...props}
          aria-invalid={Boolean(state.errors[key])} aria-describedby={state.errors[key] ? `${key}-error` : undefined}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        {state.errors[key] && <p id={`${key}-error`} className="mt-1 text-sm text-red-400">{state.errors[key]}</p>}
      </div>
    );
  };

  return (
    <form onSubmit={submit} noValidate className="card space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field('name', 'Your name', { autoComplete: 'name', maxLength: 80 })}
        {field('email', 'Your email', { type: 'email', autoComplete: 'email', maxLength: 200 })}
      </div>
      {field('message', 'Message', { rows: 5, maxLength: 3000 })}
      <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website"
        value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
      <button className="btn" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Sending…' : 'Send message'}</button>
      <p role="status" className={state.status === 'error' ? 'text-red-400' : 'text-accent'}>{state.note}</p>
    </form>
  );
}
