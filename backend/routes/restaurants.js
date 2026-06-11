const router = require('express').Router();
const db     = require('../db');
const auth   = require('../middleware/auth');

// قائمة المطاعم (للمناديب)
router.get('/', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, name, branch, city FROM restaurants WHERE is_active=TRUE ORDER BY name`
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// بيانات مطعم واحد
router.get('/:id', auth, async (req, res) => {
  try {
    const { rows: [r] } = await db.query(
      'SELECT id,name,branch,city,plan,points_balance FROM restaurants WHERE id=$1 AND is_active=TRUE',
      [req.params.id]
    );
    if (!r) return res.status(404).json({ error: 'المطعم غير موجود' });
    res.json(r);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ملخص المطعم (dashboard)
router.get('/:id/dashboard', auth, async (req, res) => {
  if (req.user.role !== 'restaurant' || req.user.id !== req.params.id)
    return res.status(403).json({ error: 'غير مصرح' });
  try {
    const { rows: [summary] } = await db.query(
      'SELECT * FROM restaurant_summary WHERE id=$1',
      [req.params.id]
    );
    res.json(summary);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
