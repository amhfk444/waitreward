import React, { useState } from 'react';
import api from '../utils/api';

export default function LoginPage({ onLogin }) {
  const [role, setRole]   = useState('driver');
  const [phone, setPhone] = useState('');
  const [name, setName]   = useState('');
  const [platform, setPlatform] = useState('hungerstation');
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(''); setLoading(true);
    try {
      if (role === 'driver') {
        if (isNew) {
          const r = await api.post('/auth/driver/register', { name, phone, platform });
          onLogin(r.token, 'driver', r.driver);
        } else {
          const r = await api.post('/auth/driver/login', { phone });
          onLogin(r.token, 'driver', r.driver);
        }
      } else {
        const r = await api.post('/auth/restaurant/login', { phone });
        onLogin(r.token, 'restaurant', r.restaurant);
      }
    } catch (e) { setError(e); }
    finally { setLoading(false); }
  };

  return (
    <div className="login-page" dir="rtl">
      <div className="login-card">
        <div className="login-logo">⏱ WaitReward</div>
        <p className="login-sub">حوّل وقت الانتظار إلى مكافآت</p>

        <div className="role-tabs">
          <button className={`role-tab ${role==='driver'?'active':''}`} onClick={() => setRole('driver')}>
            🛵 مندوب توصيل
          </button>
          <button className={`role-tab ${role==='restaurant'?'active':''}`} onClick={() => setRole('restaurant')}>
            🏪 مطعم
          </button>
        </div>

        {role === 'driver' && (
          <div style={{marginBottom:'1rem',display:'flex',gap:8}}>
            <button className={`role-tab ${!isNew?'active':''}`} onClick={() => setIsNew(false)}>دخول</button>
            <button className={`role-tab ${isNew?'active':''}`}  onClick={() => setIsNew(true)}>تسجيل جديد</button>
          </div>
        )}

        {isNew && role === 'driver' && (
          <div className="form-group">
            <label>الاسم الكامل</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="مثال: أحمد الغامدي" />
          </div>
        )}

        <div className="form-group">
          <label>رقم الهاتف</label>
          <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="05XXXXXXXX" />
        </div>

        {isNew && role === 'driver' && (
          <div className="form-group">
            <label>منصة التوصيل</label>
            <select value={platform} onChange={e => setPlatform(e.target.value)}>
              <option value="hungerstation">HungerStation</option>
              <option value="jahez">Jahez</option>
              <option value="marsool">مرسول</option>
              <option value="careem">كريم</option>
              <option value="other">أخرى</option>
            </select>
          </div>
        )}

        {error && <p style={{color:'#e24b4a',fontSize:13,marginBottom:8}}>{error}</p>}

        <button className="btn-primary full" onClick={submit} disabled={loading}>
          {loading ? 'جاري الدخول...' : role==='driver' && isNew ? 'إنشاء حساب' : 'دخول'}
        </button>

        <p style={{fontSize:12,color:'#aaa',textAlign:'center',marginTop:12}}>
          للتجربة: هاتف المندوب 0501111111 · هاتف المطعم 0122345678
        </p>
      </div>
    </div>
  );
}
