const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const protect = require('../middleware/auth');

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, currency: u.currency, monthlyBudget: u.monthlyBudget });

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (await User.findOne({ email })) return res.status(409).json({ message: 'Email already registered' });
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(user), user: pub(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password || '', user.password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  res.json({ token: sign(user), user: pub(user) });
});

router.get('/me', protect, (req, res) => res.json({ user: pub(req.user) }));

// PATCH /api/auth/me - update currency / monthly budget
router.patch('/me', protect, async (req, res) => {
  const { currency, monthlyBudget } = req.body;
  if (currency) req.user.currency = currency;
  if (monthlyBudget != null) req.user.monthlyBudget = Math.max(0, Number(monthlyBudget));
  await req.user.save();
  res.json({ user: pub(req.user) });
});

module.exports = router;
