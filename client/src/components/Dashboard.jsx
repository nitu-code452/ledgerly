import { useCallback, useEffect, useState } from 'react';
import { api, money } from '../api';
import TransactionForm from './TransactionForm.jsx';
import TransactionList from './TransactionList.jsx';

export default function Dashboard({ user, setUser }) {
  const [summary, setSummary] = useState(null);
  const [insights, setInsights] = useState([]);
  const [categories, setCategories] = useState({ income: [], expense: [] });
  const [version, setVersion] = useState(0); // bump to refresh everything after a change
  const [budget, setBudget] = useState(user.monthlyBudget || '');

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    api('/transactions/categories').then(setCategories);
  }, []);

  useEffect(() => {
    api('/analytics/summary').then(setSummary);
    api('/analytics/insights').then(setInsights);
  }, [version]);

  const saveBudget = async () => {
    const { user: u } = await api('/auth/me', { method: 'PATCH', body: { monthlyBudget: Number(budget) } });
    setUser(u);
    refresh();
  };

  if (!summary) return <p>Loading…</p>;
  const cur = summary.currency;
  const maxMonth = Math.max(1, ...summary.monthly.flatMap((m) => [m.income, m.expense]));
  const totalSpend = summary.categories.reduce((s, c) => s + c.total, 0) || 1;
  const budgetUsed = summary.monthlyBudget ? Math.min(100, (summary.thisMonth.expense / summary.monthlyBudget) * 100) : 0;

  return (
    <div className="grid">
      <div className="cards wide">
        <div className="stat"><span>Balance</span><b>{money(summary.balance, cur)}</b></div>
        <div className="stat income"><span>Income this month</span><b>{money(summary.thisMonth.income, cur)}</b></div>
        <div className="stat expense"><span>Spent this month</span><b>{money(summary.thisMonth.expense, cur)}</b></div>
        <div className="stat">
          <span>Monthly budget</span>
          <div className="row">
            <input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Set budget" />
            <button className="ghost" onClick={saveBudget}>Save</button>
          </div>
          {summary.monthlyBudget > 0 && (
            <div className="meter"><div style={{ width: `${budgetUsed}%` }} className={budgetUsed >= 100 ? 'over' : ''} /></div>
          )}
        </div>
      </div>

      <TransactionForm categories={categories} onSaved={refresh} />

      <div className="card">
        <h3>Insights</h3>
        <ul className="insights">
          {insights.map((i, idx) => (
            <li key={idx} className={i.type}>{i.text}</li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h3>Where your money goes (this month)</h3>
        {summary.categories.length === 0 && <p className="muted">No expenses yet this month.</p>}
        {summary.categories.map((c) => (
          <div key={c.category} className="catrow">
            <span>{c.category}</span>
            <div className="meter"><div style={{ width: `${(c.total / totalSpend) * 100}%` }} /></div>
            <b>{money(c.total, cur)}</b>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Last 6 months</h3>
        <div className="chart">
          {summary.monthly.map((m) => (
            <div key={m.month} className="col" title={`Income ${money(m.income, cur)} / Expense ${money(m.expense, cur)}`}>
              <div className="pair">
                <div className="inc" style={{ height: `${(m.income / maxMonth) * 100}%` }} />
                <div className="exp" style={{ height: `${(m.expense / maxMonth) * 100}%` }} />
              </div>
              <small>{m.month.slice(5)}/{m.month.slice(2, 4)}</small>
            </div>
          ))}
        </div>
        <p className="muted legend"><i className="inc" /> income <i className="exp" /> expense</p>
      </div>

      <TransactionList categories={categories} version={version} onChanged={refresh} currency={cur} />
    </div>
  );
}
