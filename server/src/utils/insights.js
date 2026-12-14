// Pure functions that turn aggregated numbers into readable insights.
// Kept separate from the route so they are easy to unit test.

const pct = (a, b) => (b === 0 ? null : Math.round(((a - b) / b) * 100));

function buildInsights({ thisMonth, lastMonth, byCategoryThis, byCategoryLast, unusual, budget, currency }) {
  const insights = [];
  const money = (n) => `${currency} ${Math.round(n).toLocaleString('en-IN')}`;

  // 1. Spending vs last month
  const change = pct(thisMonth.expense, lastMonth.expense);
  if (change !== null) {
    insights.push({
      type: change > 0 ? 'warning' : 'good',
      text: `You have spent ${money(thisMonth.expense)} this month, ${Math.abs(change)}% ${change > 0 ? 'more' : 'less'} than last month.`,
    });
  }

  // 2. Biggest category
  const top = byCategoryThis[0];
  if (top && thisMonth.expense > 0) {
    insights.push({
      type: 'info',
      text: `${top.category} is your biggest expense this month (${money(top.total)}, ${Math.round((top.total / thisMonth.expense) * 100)}% of spending).`,
    });
  }

  // 3. Fastest-growing category
  const lastMap = Object.fromEntries(byCategoryLast.map((c) => [c.category, c.total]));
  const growth = byCategoryThis
    .filter((c) => lastMap[c.category] > 0)
    .map((c) => ({ ...c, change: pct(c.total, lastMap[c.category]) }))
    .sort((a, b) => b.change - a.change)[0];
  if (growth && growth.change >= 25) {
    insights.push({ type: 'warning', text: `${growth.category} spending is up ${growth.change}% compared with last month.` });
  }

  // 4. Savings rate
  if (thisMonth.income > 0) {
    const rate = Math.round(((thisMonth.income - thisMonth.expense) / thisMonth.income) * 100);
    insights.push({
      type: rate >= 20 ? 'good' : 'warning',
      text: `Your savings rate this month is ${rate}%${rate < 20 ? ' — aim for at least 20%.' : '. Nice work!'}`,
    });
  }

  // 5. Budget
  if (budget > 0) {
    const used = Math.round((thisMonth.expense / budget) * 100);
    insights.push({
      type: used > 100 ? 'warning' : used > 80 ? 'info' : 'good',
      text: `You have used ${used}% of your monthly budget of ${money(budget)}.`,
    });
  }

  // 6. Unusual transactions (more than 2x that category's average)
  unusual.slice(0, 3).forEach((t) => {
    insights.push({
      type: 'info',
      text: `Unusual spend: ${money(t.amount)} on ${t.category}${t.note ? ` (${t.note})` : ''} is over twice your usual ${t.category} expense.`,
    });
  });

  if (insights.length === 0) insights.push({ type: 'info', text: 'Add a few transactions to start seeing insights.' });
  return insights;
}

module.exports = { buildInsights, pct };
