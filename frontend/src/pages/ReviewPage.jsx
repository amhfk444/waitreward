import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';

export default function ReviewPage() {
  const { session_id } = useParams();
  const nav = useNavigate();
  const [waitMins, setWaitMins]     = useState('10');
  const [quality,  setQuality]      = useState('ممتاز');
  const [review,   setReview]       = useState(null);
  const [loading,  setLoading]      = useState(false);
  const [published, setPublished]   = useState(false);
  const [reviewId, setReviewId]     = useState(null);

  const generate = async () => {
    setLoading(true);
    try {
      const r = await api.post('/reviews/generate', {
        session_id, wait_minutes: +waitMins, quality
      });
      setReview(r.review_text);
      setReviewId(r.review_id);
    } catch (e) { alert(e); }
    finally { setLoading(false); }
  };

  const publish = async () => {
    try {
      await api.post(`/reviews/${reviewId}/publish`);
      setPublished(true);
    } catch (e) { alert(e); }
  };

  return (
    <div className="page" dir="rtl">
      <header className="header">
        <h1>توليد تعليق Maps</h1>
        <button className="btn-ghost" onClick={() => nav('/driver')}>رجوع</button>
      </header>

      {!review ? (
        <div className="card">
          <p style={{color:'#666',marginBottom:'1rem'}}>
            أجب على سؤالين وسيكتب الذكاء الاصطناعي تعليقاً احترافياً لك
          </p>
          <div className="form-group">
            <label>كم انتظرت؟</label>
            <select value={waitMins} onChange={e => setWaitMins(e.target.value)}>
              <option value="5">أقل من 5 دقائق</option>
              <option value="10">10 دقائق</option>
              <option value="15">15 دقيقة</option>
              <option value="20">أكثر من 20 دقيقة</option>
            </select>
          </div>
          <div className="form-group">
            <label>كيف كانت جودة الطلب؟</label>
            <select value={quality} onChange={e => setQuality(e.target.value)}>
              <option value="ممتاز">ممتاز — مرتب ومحكم</option>
              <option value="جيد">جيد — طبيعي</option>
              <option value="مقبول">مقبول</option>
            </select>
          </div>
          <button className="btn-primary full" onClick={generate} disabled={loading}>
            {loading ? 'جاري التوليد بالذكاء الاصطناعي...' : '✨ ولّد التعليق'}
          </button>
        </div>
      ) : published ? (
        <div className="card center">
          <div style={{fontSize:48}}>🎉</div>
          <h2>تم النشر!</h2>
          <p style={{color:'#666'}}>حصلت على 50 نقطة إضافية</p>
          <button className="btn-primary mt" onClick={() => nav('/driver')}>العودة للرئيسية</button>
        </div>
      ) : (
        <div className="card">
          <h2 className="card-title">التعليق المقترح</h2>
          <div style={{fontSize:20,color:'#EF9F27',marginBottom:8}}>★★★★★</div>
          <div className="review-box">{review}</div>
          <p style={{fontSize:13,color:'#888',margin:'12px 0 4px',textAlign:'center'}}>
            بعد النشر ستحصل على <strong>50 نقطة إضافية</strong>
          </p>
          <div style={{display:'flex',gap:8,marginTop:8}}>
            <button className="btn-success" style={{flex:1}} onClick={publish}>
              🗺 نشر على Google Maps
            </button>
            <button className="btn-outline" style={{flex:1}} onClick={generate}>
              🔄 توليد آخر
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
