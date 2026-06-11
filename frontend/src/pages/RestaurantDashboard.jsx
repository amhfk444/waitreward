import React, { useState, useEffect } from 'react';
import api from '../utils/api';

export default function RestaurantDashboard({ onLogout }) {
  const [data, setData] = useState(null);
  const [waiting, setWaiting] = useState([]);

  useEffect(() => {
    api.get('/sessions/restaurant/active').then(setWaiting).catch(() => {});
  }, []);

  return (
    <div className="page" dir="rtl">
      <header className="header">
        <div><h1>لوحة المطعم</h1><p className="sub">WaitReward</p></div>
        <button className="btn-ghost" onClick={onLogout}>خروج</button>
      </header>

      <div className="card">
        <h2 className="card-title">المناديب المنتظرون الآن ({waiting.length})</h2>
        {waiting.length === 0 && <p style={{color:'#888',textAlign:'center'}}>لا يوجد مناديب ينتظرون حالياً</p>}
        {waiting.map(w => (
          <div key={w.id} className="list-row">
            <div>
              <p className="row-title">{w.driver_name}</p>
              <p className="row-sub">{w.platform} · {w.driver_phone}</p>
            </div>
            <div style={{textAlign:'left'}}>
              <p style={{fontWeight:600,color:'#854F0B'}}>{Math.floor(w.elapsed_seconds/60)} دقيقة</p>
              <span className="badge-green">+{Math.floor(w.elapsed_seconds/60)*3} نقطة</span>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="card-title">كيف يعمل النظام</h2>
        {[
          ['1','تسجيل الانتظار','المندوب يسجل دخوله عند وصوله للمطعم'],
          ['2','نقاط تلقائية','كل دقيقة انتظار = 3 نقاط تُخصم من رصيدك'],
          ['3','تعليق Maps','المندوب ينشر تعليقاً إيجابياً بالذكاء الاصطناعي'],
        ].map(([n,t,d]) => (
          <div key={n} style={{display:'flex',gap:12,padding:'10px 0',borderBottom:'0.5px solid #f0f0f0'}}>
            <div style={{width:26,height:26,borderRadius:'50%',background:'#1a1a1a',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:600,flexShrink:0}}>{n}</div>
            <div><p style={{fontWeight:500,fontSize:14}}>{t}</p><p style={{fontSize:13,color:'#888',marginTop:3}}>{d}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}
