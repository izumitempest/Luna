import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, orderBy, doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Cycle, DailyLog } from '../types';

export function useLunaData() {
  const { user } = useAuth();
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setCycles([]);
      setLogs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    
    // Cycles
    let unsubscribeCycles = () => {};
    let unsubscribeLogs = () => {};

    try {
      const cyclesRef = collection(db, 'users', user.uid, 'cycles');
      const qCycles = query(cyclesRef, orderBy('start_date', 'desc'));
      
      unsubscribeCycles = onSnapshot(qCycles, (snapshot) => {
        const c = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Cycle));
        setCycles(c);
      });

      const logsRef = collection(db, 'users', user.uid, 'logs');
      const qLogs = query(logsRef, orderBy('date', 'desc'));
      
      unsubscribeLogs = onSnapshot(qLogs, (snapshot) => {
        const l = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as DailyLog));
        setLogs(l);
        setLoading(false);
      });
      
    } catch (e) {
      console.error(e);
      setLoading(false);
    }

    return () => {
      unsubscribeCycles();
      unsubscribeLogs();
    };
  }, [user]);

  return { cycles, logs, loading };
}
