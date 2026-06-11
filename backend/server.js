require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const app     = express();

app.use(cors());
app.use(express.json());

// ── Routes ──────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/drivers',       require('./routes/drivers'));
app.use('/api/restaurants',   require('./routes/restaurants'));
app.use('/api/sessions',      require('./routes/sessions'));
app.use('/api/reviews',       require('./routes/reviews'));
app.use('/api/redemptions',   require('./routes/redemptions'));
app.use('/api/admin',         require('./routes/admin'));

// ── Health check ──────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok', time: new Date() }));

// ── Error handler ─────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'خطأ في السيرفر' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✅ WaitReward API يعمل على البورت ${PORT}`));
