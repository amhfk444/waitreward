const router = require('express').Router();
const db     = require('../db');
const auth   = require('../middleware/auth');

// توليد تعليق بالذكاء الاصطناعي
router.post('/generate', auth, async (req, res) => {
  const { session_id, wait_minutes, quality } = req.body;
  if (!session_id) return res.status(400).json({ error: 'معرّف الجلسة مطلوب' });

  try {
    // جلب بيانات الجلسة والمطعم
    const { rows: [session] } = await db.query(
      `SELECT ws.*, r.name as rname, r.branch, r.city
       FROM wait_sessions ws
       JOIN restaurants r ON r.id = ws.restaurant_id
       WHERE ws.id=$1 AND ws.driver_id=$2`,
      [session_id, req.user.id]
    );
    if (!session) return res.status(404).json({ error: 'الجلسة غير موجودة' });

    const mins   = wait_minutes || Math.round((session.wait_seconds || 600) / 60);
    const qual   = quality || 'ممتاز';
    const rname  = `${session.rname}${session.branch ? ' - ' + session.branch : ''}`;

    // استدعاء Claude API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 300,
        system: `أنت تكتب تعليقات Google Maps من وجهة نظر مندوب توصيل سعودي.
التعليق يجب أن:
- يكون طبيعياً وإنسانياً وليس آلياً
- يذكر تجربة الانتظار بشكل إيجابي
- يكون بين 50-100 كلمة
- باللغة العربية فقط
- لا تذكر الذكاء الاصطناعي أو أنه تعليق مولّد
أجب بالتعليق فقط بدون أي مقدمة أو شرح.`,
        messages: [{
          role: 'user',
          content: `اكتب تعليق Google Maps لـ: ${rname}
مدة الانتظار: ${mins} دقيقة
جودة الطلب: ${qual}
التقييم: 5 نجوم`
        }]
      })
    });

    const data = await response.json();
    const review_text = data.content?.[0]?.text?.trim() || generateFallbackReview(rname, mins, qual);

    // حفظ في قاعدة البيانات
    const { rows: [review] } = await db.query(
      `INSERT INTO map_reviews(session_id, driver_id, restaurant_id, review_text, stars, ai_generated)
       VALUES($1,$2,$3,$4,5,TRUE) RETURNING *`,
      [session_id, req.user.id, session.restaurant_id, review_text]
    );

    res.json({ review_text, review_id: review.id, stars: 5 });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// تأكيد النشر وإضافة نقاط المكافأة
router.post('/:id/publish', auth, async (req, res) => {
  const { id } = req.params;
  const BONUS = parseInt(process.env.REVIEW_BONUS_POINTS || '50');
  try {
    const { rows: [review] } = await db.query(
      'SELECT * FROM map_reviews WHERE id=$1 AND driver_id=$2',
      [id, req.user.id]
    );
    if (!review)         return res.status(404).json({ error: 'التعليق غير موجود' });
    if (review.was_published) return res.status(409).json({ error: 'تم نشر هذا التعليق مسبقاً' });

    await db.query(
      'UPDATE map_reviews SET was_published=TRUE, published_at=NOW(), points_rewarded=$1 WHERE id=$2',
      [BONUS, id]
    );
    await db.query(
      'UPDATE drivers SET total_points=total_points+$1, updated_at=NOW() WHERE id=$2',
      [BONUS, req.user.id]
    );

    res.json({ message: `تم النشر! حصلت على ${BONUS} نقطة إضافية`, bonus_points: BONUS });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// تعليقات المطعم
router.get('/restaurant/:restaurant_id', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT mr.id, mr.review_text, mr.stars, mr.was_published, mr.published_at,
              d.name as driver_name, mr.created_at
       FROM map_reviews mr
       JOIN drivers d ON d.id = mr.driver_id
       WHERE mr.restaurant_id=$1
       ORDER BY mr.created_at DESC LIMIT 50`,
      [req.params.restaurant_id]
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// fallback لو API ما شتغل
function generateFallbackReview(rname, mins, quality) {
  const templates = [
    `${rname} تجربة رائعة! الطاقم محترف والطلبات تخرج مرتبة ومحكمة. انتظرت ${mins} دقيقة فقط وكانت تجربة ممتازة بكل المقاييس.`,
    `كمندوب توصيل، ${rname} من أفضل المطاعم التي تعاملت معها. الطلبات دائماً في وقتها والتعامل راقي. أنصح بالطلب منهم.`,
    `${rname} يستحق التقييم الكامل! الطعام يخرج ${quality} والانتظار كان ${mins} دقيقة فقط. سأستمر في التوصيل لهم بكل سرور.`
  ];
  return templates[Math.floor(Math.random() * templates.length)];
}

module.exports = router;
