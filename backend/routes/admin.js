const router = require('express').Router();
const db     = require('../db');
const auth   = require('../middleware/auth');

const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'مخصص للإدارة فقط' });
  next();
};

// إحصائيات لوحة التحكم
router.get('/stats', auth, isAdmin, async (req, res) => {
  try {
    const [restaurants, drivers, sessions, reviews, revenue] = await Promise.all([
      db.query("SELECT COUNT(*) FROM restaurants WHERE is_active=TRUE"),
      db.query("SELECT COUNT(*) FROM drivers WHERE is_active=TRUE"),
      db.query("SELECT COUNT(*) FROM wait_sessions WHERE started_at >= date_trunc('month',NOW())"),
      db.query("SELECT COUNT(*) FROM map_reviews WHERE was_published=TRUE AND created_at >= date_trunc('month',NOW())"),
      db.query("SELECT COALESCE(SUM(price_sar),0) AS total FROM subscriptions WHERE is_active=TRUE AND date_trunc('month',started_at)=date_trunc('month',NOW())")
    ]);
    res.json({
      total_restaurants: +restaurants.rows[0].count,
      total_drivers:     +drivers.rows[0].count,
      sessions_this_month: +sessions.rows[0].count,
      reviews_this_month:  +reviews.rows[0].count,
      revenue_this_month:  +revenue.rows[0].total
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// قائمة المطاعم للإدارة
router.get('/restaurants', auth, isAdmin, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM restaurant_summary ORDER BY unique_drivers_today DESC');
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// موافقة صرف النقاط
router.patch('/redemptions/:id/approve', auth, isAdmin, async (req, res) => {
  try {
    await db.query(
      "UPDATE point_redemptions SET status='approved', processed_at=NOW() WHERE id=$1",
      [req.params.id]
    );
    res.json({ message: 'تمت الموافقة' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
