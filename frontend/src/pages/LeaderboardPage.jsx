import React, { useEffect, useState } from 'react';
import api from '../utils/api';

export function LeaderboardPage() {
  const [board, setBoard] = useState([]);
  useEffect(() => { api.get('/drivers/leaderboard').then(setBoard).catch(() => {}); }, []);
  return (
    <div className="page" dir="rtl">
      <header className="header"><h1>🏆 لوحة الصدارة</h1></header>
      <div className="card">
        {board.map(d => (
          <div key={d.rank} className="list-row">
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <span style={{fontSize:20}}>{d.rank===1?'🥇':d.rank===2?'🥈':d.rank===3?'🥉':'#'+d.rank}</span>
              <p className="row-title">{d.name}</p>
            </div>
            <div style={{textAlign:'left'}}>
              <span className="badge-green">{d.total_points} نقطة</span>
              <p className="row-sub">{d.published_reviews} تعليق</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export default LeaderboardPage;
