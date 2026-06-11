const router = require('express').Router();
const db     = require('../db');
const auth   = require('../middleware/auth');

// طلب صرف النقاط
router.post('/', auth, async (req, res) => {
  const { points_used, reward_type } = req.body;
  if (!points_used || !reward_type)
    return res.status(400).json({ error: 'النقاط ونوع المكافأة مطلوبان' });

  const RATES = { cash: 0.05, voucher: 0.07, fuel: 0.06, mobile_credit: 0.06 };
  if (!RATES[reward_type]) return res.status(400).json({ error: 'نوع مكافأة غير صالح' });

  try {
    const { rows: [d] } = await db.query(
      'SELECT total_points - redeemed_points AS available FROM drivers WHERE id=$1',
      [req.user.id]
    );
    if (d.available < points_used)
      return res.status(400).json({ error: `نقاطك غير كافية. متاح: ${d.available}` });

    const reward_value = +(points_used * RATES[reward_type]).toFixed(2);
    const { rows: [redemption] } = await db.query(
      `INSERT INTO point_redemptions(driver_id,points_used,reward_type,reward_value)
       VALUES($1,$2,$3,$4) RETURNING *`,
      [req.user.id, points_used, reward_type, reward_value]
    );

    await db.query(
      'UPDATE drivers SET redeemed_points=redeemed_points+$1, updated_at=NOW() WHERE id=$2',
      [points_used, req.user.id]
    );

    res.status(201).json({
      message: `تم طلب الصرف! ستحصل على ${reward_value} ريال`,
      redemption
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// تاريخ صرف النقاط
router.get('/my', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM point_redemptions WHERE driver_id=$1 ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
