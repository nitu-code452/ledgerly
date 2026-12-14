const router = require('express').Router();
const Transaction = require('../models/Transaction');
const { CATEGORIES } = require('../models/Transaction');
const protect = require('../middleware/auth');

router.use(protect);

router.get('/categories', (req, res) => res.json(CATEGORIES));

// GET /api/transactions?type=expense&category=Food&from=2026-01-01&to=2026-01-31&page=1&limit=20
router.get('/', async (req, res) => {
  const { type, category, from, to, page = 1, limit = 20 } = req.query;
  const filter = { user: req.user._id };
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(`${to}T23:59:59.999`);
  }
  const lim = Math.min(Number(limit) || 20, 100);
  const [items, total] = await Promise.all([
    Transaction.find(filter).sort({ date: -1, createdAt: -1 }).skip((Number(page) - 1) * lim).limit(lim),
    Transaction.countDocuments(filter),
  ]);
  res.json({ items, total, page: Number(page), pages: Math.ceil(total / lim) || 1 });
});

router.post('/', async (req, res) => {
  try {
    const { type, amount, category, note, date } = req.body;
    if (!CATEGORIES[type]?.includes(category)) return res.status(400).json({ message: 'Invalid category for this type' });
    const tx = await Transaction.create({ user: req.user._id, type, amount, category, note, date });
    res.status(201).json(tx);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  const { type, amount, category, note, date } = req.body;
  const tx = await Transaction.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { type, amount, category, note, date },
    { new: true, runValidators: true }
  );
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });
  res.json(tx);
});

router.delete('/:id', async (req, res) => {
  const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });
  res.json({ message: 'Deleted' });
});

module.exports = router;
