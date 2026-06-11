import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage       from './pages/LoginPage';
import DriverDashboard from './pages/DriverDashboard';
import RestaurantDashboard from './pages/RestaurantDashboard';
import ReviewPage      from './pages/ReviewPage';
import LeaderboardPage from './pages/LeaderboardPage';
import AdminDashboard  from './pages/AdminDashboard';
import './App.css';

export default function App() {
  const [user, setUser] = useState(() => {
    const t = localStorage.getItem('wr_token');
    const r = localStorage.getItem('wr_role');
    return t ? { token: t, role: r } : null;
  });

  const login = (token, role, data) => {
    localStorage.setItem('wr_token', token);
    localStorage.setItem('wr_role', role);
    setUser({ token, role, data });
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  if (!user) return <LoginPage onLogin={login} />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={
          user.role === 'driver'     ? <Navigate to="/driver" /> :
          user.role === 'restaurant' ? <Navigate to="/restaurant" /> :
          user.role === 'admin'      ? <Navigate to="/admin" /> :
          <Navigate to="/login" />
        }/>
        <Route path="/driver"     element={<DriverDashboard onLogout={logout} />} />
        <Route path="/restaurant" element={<RestaurantDashboard onLogout={logout} />} />
        <Route path="/review/:session_id" element={<ReviewPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/admin"      element={<AdminDashboard onLogout={logout} />} />
        <Route path="*"           element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
