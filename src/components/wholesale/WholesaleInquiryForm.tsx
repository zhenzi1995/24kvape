'use client';

import { useState } from 'react';

type Status = 'idle' | 'sending' | 'sent' | 'error';

const INITIAL = {
  company: '',
  contact: '',
  email: '',
  phone: '',
  country: '',
  website: '',
  categories: '',
  volume: '',
  message: '',
  consent: false,
  trap: '',
};

export function WholesaleInquiryForm() {
  const [form, setForm] = useState(INITIAL);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  const update = (key: keyof typeof INITIAL, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (status === 'error') setStatus('idle');
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');
    setError('');
    try {
      const response = await fetch('/api/wholesale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || 'Could not send your enquiry. Please try again.');
        setStatus('error');
        return;
      }
      setStatus('sent');
      setForm(INITIAL);
    } catch {
      setError('Could not send your enquiry. Please try again.');
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <div className="wholesale-success" role="status">
        <strong>Enquiry received.</strong>
        <p>We reply within one business day. You can also reach us on WhatsApp or Telegram.</p>
        <button type="button" className="wholesale-button" onClick={() => setStatus('idle')}>
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <form className="wholesale-form" onSubmit={submit}>
      <div className="wholesale-form-grid">
        <label>
          <span>Company name *</span>
          <input required maxLength={160} value={form.company} onChange={(e) => update('company', e.target.value)} />
        </label>
        <label>
          <span>Contact name *</span>
          <input required maxLength={120} value={form.contact} onChange={(e) => update('contact', e.target.value)} />
        </label>
        <label>
          <span>Business email *</span>
          <input required type="email" maxLength={200} value={form.email} onChange={(e) => update('email', e.target.value)} />
        </label>
        <label>
          <span>Phone / WhatsApp</span>
          <input maxLength={60} value={form.phone} onChange={(e) => update('phone', e.target.value)} />
        </label>
        <label>
          <span>Country / region *</span>
          <input required maxLength={80} value={form.country} onChange={(e) => update('country', e.target.value)} />
        </label>
        <label>
          <span>Website / social</span>
          <input maxLength={200} value={form.website} onChange={(e) => update('website', e.target.value)} />
        </label>
        <label>
          <span>Interested categories / brands</span>
          <input maxLength={200} value={form.categories} onChange={(e) => update('categories', e.target.value)} />
        </label>
        <label>
          <span>Estimated monthly volume</span>
          <input maxLength={80} value={form.volume} onChange={(e) => update('volume', e.target.value)} placeholder="e.g. 5,000 units" />
        </label>
        <label className="wholesale-form-full">
          <span>Message *</span>
          <textarea required rows={5} maxLength={2000} value={form.message} onChange={(e) => update('message', e.target.value)} />
        </label>
      </div>

      <label className="wholesale-consent">
        <input type="checkbox" checked={form.consent} onChange={(e) => update('consent', e.target.checked)} />
        <span>I agree to be contacted about this enquiry and accept the privacy policy.</span>
      </label>

      <label className="wholesale-honeypot" aria-hidden="true">
        Website
        <input tabIndex={-1} autoComplete="off" value={form.trap} onChange={(e) => update('trap', e.target.value)} />
      </label>

      {error ? <p className="wholesale-error">{error}</p> : null}

      <button className="wholesale-button" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : 'Send enquiry'}
      </button>
    </form>
  );
}
