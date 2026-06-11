import { useState, useEffect, useRef } from 'react';
import api from '../utils/api';

const POINTS_PER_MIN = 3;

export function useWaitTimer() {
  const [session,  setSession]  = useState(null);
  const [seconds,  setSeconds]  = useState(0);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);
  const interval = useRef(null);

  // حساب النقاط الحالية
  const livePoints = Math.max(Math.floor(seconds / 60) * POINTS_PER_MIN, 0);

  useEffect(() => {
    if (session) {
      const elapsed = session.elapsed_seconds || 0;
      setSeconds(elapsed);
      interval.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } else {
      clearInterval(interval.current);
    }
    return () => clearInterval(interval.current);
  }, [session]);

  // تحميل جلسة قائمة عند فتح التطبيق
  const loadActive = async () => {
    try {
      const s = await api.get('/sessions/active');
      if (s) setSession(s);
    } catch {}
  };

  const startSession = async (restaurant_id, order_id) => {
    setLoading(true); setError(null);
    try {
      const { session: s } = await api.post('/sessions/start', { restaurant_id, order_id });
      setSession(s);
      return s;
    } catch (e) { setError(e); throw e; }
    finally { setLoading(false); }
  };

  const completeSession = async () => {
    if (!session) return;
    setLoading(true);
    try {
      const result = await api.post(`/sessions/${session.id}/complete`);
      setSession(null);
      setSeconds(0);
      return result;
    } catch (e) { setError(e); throw e; }
    finally { setLoading(false); }
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60), sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  return { session, seconds, livePoints, loading, error, loadActive, startSession, completeSession, formatTime };
}
