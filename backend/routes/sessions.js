const router = require('express').Router();
const db     = require('../db');
const auth   = require('../middleware/auth');

// بدء جلسة انتظار
router.post('/start', auth, async (req, res) => {
  const { restaurant_id, order_id } = req.body;
  if (!restaurant_id) return res.status(400).json({ error: 'معرّف المطعم مطلوب' });

  try {
    // تأكد مافي جلسة قائمة
    const active = await db.query(
      "SELECT id FROM wait_sessions WHERE driver_id=$1 AND status='waiting'",
      [req.user.id]
    );
    if (active.rows.length)
      return res.status(409).json({ error: 'لديك جلسة انتظار قائمة بالفعل', session_id: active.rows[0].id });

    const { rows } = await db.query(
      'INSERT INTO wait_sessions(driver_id,restaurant_id,order_id) VALUES($1,$2,$3) RETURNING *',
      [req.user.id, restaurant_id, order_id || null]
    );
    res.status(201).json({ message: 'بدأ الانتظار', session: rows[0] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// إنهاء جلسة الانتظار واحتساب النقاط
router.post('/:id/complete', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const { rows: [session] } = await db.query(
      "SELECT * FROM wait_sessions WHERE id=$1 AND driver_id=$2 AND status='waiting'",
      [id, req.user.id]
    );
    if (!session) return res.status(404).json({ error: 'الجلسة غير موجودة أو منتهية' });

    const { rows } = await db.query('SELECT * FROM complete_wait_session($1)', [id]);
    const points_earned = rows[0].complete_wait_session;

    // جلب بيانات المطعم للتعليق
    const { rows: [restaurant] } = await db.query(
      'SELECT name,branch FROM restaurants WHERE id=$1',
      [session.restaurant_id]
    );

    res.json({
      message: 'تم الانتهاء! نقاطك أضيفت',
      points_earned,
      session_id: id,
      restaurant_name: `${restaurant.name} - ${restaurant.branch || ''}`,
      prompt_review: points_earned >= 3,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// الجلسة الحالية للمندوب
router.get('/active', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT ws.*, r.name as restaurant_name, r.branch,
              EXTRACT(EPOCH FROM (NOW()-ws.started_at))::INTEGER as elapsed_seconds
       FROM wait_sessions ws
       JOIN restaurants r ON r.id = ws.restaurant_id
       WHERE ws.driver_id=$1 AND ws.status='waiting'`,
      [req.user.id]
    );
    res.json(rows[0] || null);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// تاريخ جلسات المندوب
router.get('/history', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT ws.id, ws.started_at, ws.ended_at, ws.wait_seconds,
              ws.points_earned, ws.status,
              r.name as restaurant_name, r.branch,
              mr.was_published as review_published
       FROM wait_sessions ws
       JOIN restaurants r ON r.id = ws.restaurant_id
       LEFT JOIN map_reviews mr ON mr.session_id = ws.id
       WHERE ws.driver_id=$1
       ORDER BY ws.started_at DESC
       LIMIT 30`,
      [req.user.id]
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// الجلسات الحالية للمطعم
router.get('/restaurant/active', auth, async (req, res) => {
  if (req.user.role !== 'restaurant')
    return res.status(403).json({ error: 'غير مصرح' });
  try {
    const { rows } = await db.query(
      `SELECT ws.id, ws.started_at,
              EXTRACT(EPOCH FROM (NOW()-ws.started_at))::INTEGER as elapsed_seconds,
              ws.points_earned,
              d.name as driver_name, d.phone as driver_phone, d.platform
       FROM wait_sessions ws
       JOIN drivers d ON d.id = ws.driver_id
       WHERE ws.restaurant_id=$1 AND ws.status='waiting'
       ORDER BY ws.started_at ASC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
