const router = require('express').Router();
const db     = require('../db');
const auth   = require('../middleware/auth');

// الملف الشخصي للمندوب
router.get('/me', auth, async (req, res) => {
  try {
    const { rows: [driver] } = await db.query(
      `SELECT id, name, phone, platform, total_points, redeemed_points,
              total_points - redeemed_points AS available_points, rating, created_at
       FROM drivers WHERE id=$1`,
      [req.user.id]
    );
    if (!driver) return res.status(404).json({ error: 'المندوب غير موجود' });
    res.json(driver);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// إحصائيات المندوب التفصيلية
router.get('/me/stats', auth, async (req, res) => {
  try {
    const { rows: [stats] } = await db.query(
      `SELECT
         COUNT(*)                                        AS total_sessions,
         COUNT(*) FILTER (WHERE status='completed')     AS completed_sessions,
         COALESCE(SUM(wait_seconds)/60, 0)              AS total_wait_minutes,
         COALESCE(SUM(points_earned), 0)                AS points_from_waiting,
         COUNT(*) FILTER (WHERE started_at >= NOW()-INTERVAL '7 days') AS sessions_this_week
       FROM wait_sessions
       WHERE driver_id=$1`,
      [req.user.id]
    );
    const { rows: [reviews] } = await db.query(
      `SELECT COUNT(*) AS total_reviews,
              COUNT(*) FILTER (WHERE was_published) AS published_reviews,
              COALESCE(SUM(points_rewarded), 0) AS points_from_reviews
       FROM map_reviews WHERE driver_id=$1`,
      [req.user.id]
    );
    res.json({ ...stats, ...reviews });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// لوحة الصدارة
router.get('/leaderboard', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT d.name, d.total_points,
              COUNT(mr.id) FILTER (WHERE mr.was_published) AS published_reviews,
              ROW_NUMBER() OVER (ORDER BY d.total_points DESC) AS rank
       FROM drivers d
       LEFT JOIN map_reviews mr ON mr.driver_id = d.id
       WHERE d.is_active = TRUE
       GROUP BY d.id
       ORDER BY d.total_points DESC
       LIMIT 10`
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
