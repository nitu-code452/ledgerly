import { useState } from 'react';
import { api } from '../api';

const today = () => new Date().toISOString().slice(0, 10);

export default function TransactionForm({ categories, onSaved }) {
  const [form, setForm] = useState({ type: 'expense', amount: '', category: '', note: '', date: today() });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value, ...(k === 'type' ? { category: '' } : {}) });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api('/transactions', { method: 'POST', body: { ...form, amount: Number(form.amount) } });
      setForm({ ...form, amount: '', note: '' });
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="card" onSubmit={submit}>
      <h3>Add transaction</h3>
      <div className="toggle">
        {['expense', 'income'].map((t) => (
          <button type="button" key={t} className={form.type === t ? `on ${t}` : ''} onClick={() => set('type')({ target: { value: t } })}>
            {t}
          </button>
        ))}
      </div>
      <input type="number" step="0.01" min="0.01" placeholder="Amount" value={form.amount} onChange={set('amount')} required />
      <select value={form.category} onChange={set('category')} required>
        <option value="">Category…</option>
        {(categories[form.type] || []).map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <input placeholder="Note (optional)" value={form.note} onChange={set('note')} />
      <input type="date" value={form.date} onChange={set('date')} required />
      {error && <p className="error">{error}</p>}
      <button type="submit">Add</button>
    </form>
  );
}
