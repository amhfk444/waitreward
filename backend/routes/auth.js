const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const db      = require('../db');

// تسجيل مندوب جديد
router.post('/driver/register', async (req, res) => {
  const { name, phone, platform } = req.body;
  if (!name || !phone) return res.status(400).json({ error: 'الاسم والهاتف مطلوبان' });
  try {
    const exists = await db.query('SELECT id FROM drivers WHERE phone=$1', [phone]);
    if (exists.rows.length) return res.status(409).json({ error: 'رقم الهاتف مسجل مسبقاً' });

    const { rows } = await db.query(
      'INSERT INTO drivers(name,phone,platform) VALUES($1,$2,$3) RETURNING id,name,phone,total_points',
      [name, phone, platform || 'other']
    );
    const token = jwt.sign({ id: rows[0].id, role: 'driver' }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.status(201).json({ token, driver: rows[0] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// دخول مندوب برقم الهاتف
router.post('/driver/login', async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: 'رقم الهاتف مطلوب' });
  try {
    const { rows } = await db.query(
      'SELECT id,name,phone,total_points,redeemed_points,rating FROM drivers WHERE phone=$1 AND is_active=TRUE',
      [phone]
    );
    if (!rows.length) return res.status(404).json({ error: 'المندوب غير موجود' });
    const token = jwt.sign({ id: rows[0].id, role: 'driver' }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.json({ token, driver: rows[0] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// دخول مطعم
router.post('/restaurant/login', async (req, res) => {
  const { phone } = req.body;
  try {
    const { rows } = await db.query(
      'SELECT id,name,branch,plan,points_balance FROM restaurants WHERE phone=$1 AND is_active=TRUE',
      [phone]
    );
    if (!rows.length) return res.status(404).json({ error: 'المطعم غير موجود' });
    const token = jwt.sign({ id: rows[0].id, role: 'restaurant' }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.json({ token, restaurant: rows[0] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
