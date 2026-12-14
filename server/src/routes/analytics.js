const router = require('express').Router();
const Transaction = require('../models/Transaction');
const protect = require('../middleware/auth');
const { buildInsights } = require('../utils/insights');

router.use(protect);

const monthStart = (offset = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + offset, 1);
};

async function totals(userId, from, to) {
  const rows = await Transaction.aggregate([
    { $match: { user: userId, date: { $gte: from, $lt: to } } },
    { $group: { _id: '$type', total: { $sum: '$amount' } } },
  ]);
  const out = { income: 0, expense: 0 };
  rows.forEach((r) => (out[r._id] = r.total));
  return out;
}

async function byCategory(userId, from, to) {
  const rows = await Transaction.aggregate([
    { $match: { user: userId, type: 'expense', date: { $gte: from, $lt: to } } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);
  return rows.map((r) => ({ category: r._id, total: r.total, count: r.count }));
}

// GET /api/analytics/summary - numbers for the dashboard
router.get('/summary', async (req, res) => {
  const uid = req.user._id;
  const [allTime, thisMonth, categories, monthly] = await Promise.all([
    totals(uid, new Date(0), new Date(8640000000000000)),
    totals(uid, monthStart(0), monthStart(1)),
    byCategory(uid, monthStart(0), monthStart(1)),
    Transaction.aggregate([
      { $match: { user: uid, date: { $gte: monthStart(-5) } } },
      {
        $group: {
          _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, type: '$type' },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.month': 1 } },
    ]),
  ]);

  // reshape monthly into [{ month, income, expense }]
  const months = {};
  for (let i = -5; i <= 0; i++) {
    const d = monthStart(i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months[key] = { month: key, income: 0, expense: 0 };
  }
  monthly.forEach((m) => {
    if (months[m._id.month]) months[m._id.month][m._id.type] = m.total;
  });

  res.json({
    balance: allTime.income - allTime.expense,
    thisMonth,
    categories,
    monthly: Object.values(months),
    currency: req.user.currency,
    monthlyBudget: req.user.monthlyBudget,
  });
});

// GET /api/analytics/insights - personalised, plain-language insights
router.get('/insights', async (req, res) => {
  const uid = req.user._id;
  const [thisMonth, lastMonth, byCategoryThis, byCategoryLast, avgByCat, recent] = await Promise.all([
    totals(uid, monthStart(0), monthStart(1)),
    totals(uid, monthStart(-1), monthStart(0)),
    byCategory(uid, monthStart(0), monthStart(1)),
    byCategory(uid, monthStart(-1), monthStart(0)),
    Transaction.aggregate([
      { $match: { user: uid, type: 'expense' } },
      { $group: { _id: '$category', avg: { $avg: '$amount' }, count: { $sum: 1 } } },
    ]),
    Transaction.find({ user: uid, type: 'expense', date: { $gte: monthStart(0) } }).lean(),
  ]);

  const avg = Object.fromEntries(avgByCat.filter((a) => a.count >= 3).map((a) => [a._id, a.avg]));
  const unusual = recent.filter((t) => avg[t.category] && t.amount > 2 * avg[t.category]).sort((a, b) => b.amount - a.amount);

  res.json(
    buildInsights({
      thisMonth,
      lastMonth,
      byCategoryThis,
      byCategoryLast,
      unusual,
      budget: req.user.monthlyBudget,
      currency: req.user.currency,
    })
  );
});

module.exports = router;
