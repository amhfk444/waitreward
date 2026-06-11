import React, { useEffect, useState } from 'react';
import api from '../utils/api';

export default function AdminDashboard({ onLogout }) {
  const [stats, setStats] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  useEffect(() => {
    api.get('/admin/stats').then(setStats).catch(() => {});
    api.get('/admin/restaurants').then(setRestaurants).catch(() => {});
  }, []);

  return (
    <div className="page" dir="rtl">
      <header className="header">
        <div><h1>لوحة الإدارة</h1></div>
        <button className="btn-ghost" onClick={onLogout}>خروج</button>
      </header>

      {stats && (
        <div className="grid2 mb">
          <div className="metric"><span className="val">{stats.total_restaurants}</span><span className="lbl">مطعم مشترك</span></div>
          <div className="metric"><span className="val">{stats.total_drivers}</span><span className="lbl">مندوب مسجل</span></div>
          <div className="metric"><span className="val" style={{color:'#1D9E75'}}>{stats.revenue_this_month} ر</span><span className="lbl">إيرادات الشهر</span></div>
          <div className="metric"><span className="val">{stats.reviews_this_month}</span><span className="lbl">تعليق نُشر</span></div>
        </div>
      )}

      <div className="card">
        <h2 className="card-title">المطاعم</h2>
        {restaurants.map(r => (
          <div key={r.id} className="list-row">
            <div>
              <p className="row-title">{r.name}</p>
              <p className="row-sub">{r.unique_drivers_today} مندوب اليوم · متوسط {r.avg_wait_minutes} د</p>
            </div>
            <div style={{textAlign:'left'}}>
              <p style={{fontWeight:600,color:'#EF9F27'}}>{r.avg_stars} ★</p>
              <p className="row-sub">{r.total_reviews} تعليق</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
