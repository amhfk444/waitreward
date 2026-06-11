import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWaitTimer } from '../hooks/useWaitTimer';
import api from '../utils/api';

export default function DriverDashboard({ onLogout }) {
  const nav = useNavigate();
  const { session, seconds, livePoints, loading, error,
          loadActive, startSession, completeSession, formatTime } = useWaitTimer();

  const [restaurants, setRestaurants] = useState([]);
  const [selectedRest, setSelectedRest] = useState('');
  const [orderId, setOrderId] = useState('');
  const [stats, setStats] = useState(null);
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState('wait'); // wait | history | redeem

  useEffect(() => {
    loadActive();
    api.get('/restaurants').then(setRestaurants).catch(() => {});
    api.get('/drivers/me/stats').then(setStats).catch(() => {});
  }, []);

  const handleStart = async () => {
    if (!selectedRest) return alert('اختر المطعم أولاً');
    try { await startSession(selectedRest, orderId); }
    catch (e) { alert(e); }
  };

  const handleComplete = async () => {
    try {
      const r = await completeSession();
      setResult(r);
      if (r.prompt_review) setTimeout(() => nav(`/review/${r.session_id}`), 2000);
    } catch (e) { alert(e); }
  };

  const progress = Math.min((seconds / 1200) * 100, 100);
  const radius = 54, circumference = 2 * Math.PI * radius;
  const dash = circumference - (progress / 100) * circumference;

  return (
    <div className="page" dir="rtl">
      <header className="header">
        <div>
          <h1>WaitReward</h1>
          <p className="sub">مرحباً بك، مندوب</p>
        </div>
        <button className="btn-ghost" onClick={onLogout}>خروج</button>
      </header>

      {stats && (
        <div className="grid3 gap-sm mb">
          <div className="metric"><span className="val">{stats.total_points || 0}</span><span className="lbl">إجمالي النقاط</span></div>
          <div className="metric"><span className="val">{stats.completed_sessions || 0}</span><span className="lbl">طلب مكتمل</span></div>
          <div className="metric"><span className="val">{stats.published_reviews || 0}</span><span className="lbl">تعليق نُشر</span></div>
        </div>
      )}

      <div className="tabs mb">
        {[['wait','⏱ الانتظار'],['history','📋 السجل'],['redeem','🎁 الصرف']].map(([k,v]) => (
          <button key={k} className={`tab ${tab===k?'active':''}`} onClick={() => setTab(k)}>{v}</button>
        ))}
      </div>

      {tab === 'wait' && (
        <div>
          {!session && !result && (
            <div className="card">
              <h2 className="card-title">ابدأ تسجيل الانتظار</h2>
              <div className="form-group">
                <label>المطعم</label>
                <select value={selectedRest} onChange={e => setSelectedRest(e.target.value)}>
                  <option value="">اختر المطعم...</option>
                  {restaurants.map(r => (
                    <option key={r.id} value={r.id}>{r.name} {r.branch ? `- ${r.branch}` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>رقم الطلب (اختياري)</label>
                <input value={orderId} onChange={e => setOrderId(e.target.value)} placeholder="مثال: #12345" />
              </div>
              <button className="btn-primary full" onClick={handleStart} disabled={loading}>
                {loading ? 'جاري التسجيل...' : '▶ ابدأ الانتظار'}
              </button>
            </div>
          )}

          {session && (
            <div className="card center">
              <p className="badge-waiting">⏳ جاري الانتظار في {session.restaurant_name}</p>
              <svg width="140" height="140" viewBox="0 0 140 140" style={{margin:'1.5rem auto',display:'block'}}>
                <circle cx="70" cy="70" r={radius} fill="none" stroke="#e8e8e8" strokeWidth="10"/>
                <circle cx="70" cy="70" r={radius} fill="none" stroke="#1D9E75" strokeWidth="10"
                  strokeDasharray={circumference} strokeDashoffset={dash}
                  strokeLinecap="round" transform="rotate(-90 70 70)"
                  style={{transition:'stroke-dashoffset 1s linear'}}/>
                <text x="70" y="62" textAnchor="middle" fontSize="26" fontWeight="500" fill="currentColor">{formatTime(seconds)}</text>
                <text x="70" y="82" textAnchor="middle" fontSize="11" fill="#888">دقيقة : ثانية</text>
              </svg>
              <div className="points-live">+{livePoints} نقطة حتى الآن</div>
              <p className="hint">كل دقيقة = 3 نقاط</p>
              <button className="btn-success full mt" onClick={handleComplete} disabled={loading}>
                {loading ? 'جاري المعالجة...' : '✅ استلمت الطلب — احصل على نقاطك'}
              </button>
            </div>
          )}

          {result && (
            <div className="card center">
              <div style={{fontSize:48}}>🏆</div>
              <h2>أحسنت!</h2>
              <p style={{color:'#666'}}>انتظرت وكسبت</p>
              <div className="big-points">{result.points_earned} نقطة</div>
              {result.prompt_review && (
                <div className="review-prompt">
                  <p>اكسب 50 نقطة إضافية بنشر تعليق على Google Maps</p>
                  <button className="btn-outline" onClick={() => nav(`/review/${result.session_id}`)}>
                    🗺 توليد تعليق تلقائي
                  </button>
                </div>
              )}
              <button className="btn-ghost mt" onClick={() => setResult(null)}>طلب جديد</button>
            </div>
          )}
        </div>
      )}

      {tab === 'history' && <HistoryTab />}
      {tab === 'redeem'  && <RedeemTab stats={stats} />}
    </div>
  );
}

function HistoryTab() {
  const [history, setHistory] = useState([]);
  useEffect(() => { api.get('/sessions/history').then(setHistory).catch(() => {}); }, []);
  return (
    <div className="card">
      <h2 className="card-title">آخر الجلسات</h2>
      {history.length === 0 && <p style={{color:'#888',textAlign:'center'}}>لا توجد جلسات بعد</p>}
      {history.map(s => (
        <div key={s.id} className="list-row">
          <div>
            <p className="row-title">{s.restaurant_name}</p>
            <p className="row-sub">{new Date(s.started_at).toLocaleDateString('ar-SA')}</p>
          </div>
          <div style={{textAlign:'left'}}>
            <span className="badge-green">+{s.points_earned} نقطة</span>
            <p className="row-sub">{Math.round((s.wait_seconds||0)/60)} دقيقة</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function RedeemTab({ stats }) {
  const [points, setPoints] = useState(100);
  const [type, setType]     = useState('cash');
  const [msg, setMsg]       = useState('');
  const RATES = { cash: 0.05, voucher: 0.07, fuel: 0.06, mobile_credit: 0.06 };
  const value = (points * RATES[type]).toFixed(2);
  const available = (stats?.total_points || 0) - (stats?.redeemed_points || 0);

  const redeem = async () => {
    if (points > available) return setMsg('نقاطك غير كافية');
    try {
      const r = await api.post('/redemptions', { points_used: points, reward_type: type });
      setMsg(r.message);
    } catch (e) { setMsg(e); }
  };

  return (
    <div className="card">
      <h2 className="card-title">صرف النقاط</h2>
      <div className="metric mb"><span className="val">{available}</span><span className="lbl">نقطة متاحة</span></div>
      <div className="form-group">
        <label>عدد النقاط للصرف</label>
        <input type="number" value={points} min={50} max={available}
          onChange={e => setPoints(+e.target.value)} />
      </div>
      <div className="form-group">
        <label>نوع المكافأة</label>
        <select value={type} onChange={e => setType(e.target.value)}>
          <option value="cash">نقدي (0.05 ريال/نقطة)</option>
          <option value="voucher">كوبون (0.07 ريال/نقطة)</option>
          <option value="fuel">وقود (0.06 ريال/نقطة)</option>
          <option value="mobile_credit">رصيد موبايل (0.06 ريال/نقطة)</option>
        </select>
      </div>
      <div className="value-display">القيمة المتوقعة: <strong>{value} ريال</strong></div>
      {msg && <p className="msg">{msg}</p>}
      <button className="btn-primary full mt" onClick={redeem}>اطلب الصرف</button>
    </div>
  );
}
