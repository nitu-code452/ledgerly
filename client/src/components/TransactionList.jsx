import { useEffect, useState } from 'react';
import { api, money } from '../api';

export default function TransactionList({ categories, version, onChanged, currency }) {
  const [filters, setFilters] = useState({ type: '', category: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], pages: 1, total: 0 });
  const set = (k) => (e) => {
    setFilters({ ...filters, [k]: e.target.value });
    setPage(1);
  };

  useEffect(() => {
    const qs = new URLSearchParams({ ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), page }).toString();
    api(`/transactions?${qs}`).then(setData);
  }, [filters, page, version]);

  const remove = async (id) => {
    await api(`/transactions/${id}`, { method: 'DELETE' });
    onChanged();
  };

  const allCats = [...(categories.income || []), ...(categories.expense || [])];

  return (
    <div className="card wide">
      <h3>Transactions <small className="muted">({data.total})</small></h3>
      <div className="row">
        <select value={filters.type} onChange={set('type')}>
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {allCats.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="date" value={filters.from} onChange={set('from')} />
        <input type="date" value={filters.to} onChange={set('to')} />
      </div>
      <table>
        <thead><tr><th>Date</th><th>Category</th><th>Note</th><th className="num">Amount</th><th></th></tr></thead>
        <tbody>
          {data.items.map((t) => (
            <tr key={t._id}>
              <td>{new Date(t.date).toLocaleDateString()}</td>
              <td>{t.category}</td>
              <td>{t.note}</td>
              <td className={`num ${t.type}`}>{t.type === 'expense' ? '−' : '+'}{money(t.amount, currency)}</td>
              <td><button className="ghost" onClick={() => remove(t._id)}>Delete</button></td>
            </tr>
          ))}
          {data.items.length === 0 && <tr><td colSpan="5" className="muted">No transactions found.</td></tr>}
        </tbody>
      </table>
      {data.pages > 1 && (
        <div className="row pager">
          <button className="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span>Page {page} of {data.pages}</span>
          <button className="ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
