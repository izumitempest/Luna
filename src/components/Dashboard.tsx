import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLunaData } from '../hooks/useLunaData';
import { calculateCycleData, DEFAULT_PERIOD_DURATION } from '../lib/cycles';
import { differenceInDays, isSameDay, addDays, parseISO } from 'date-fns';
import { formatDateYMD } from '../lib/utils';
import { LogModal } from './LogModal';
import { Droplets, LogOut } from 'lucide-react';
import { collection, query, where, getDocs, setDoc, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export function Dashboard() {
  const { user, profile, logout } = useAuth();
  const { cycles, logs, loading } = useLunaData();
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  
  const todayDate = new Date();
  const todayStr = formatDateYMD(todayDate);
  const todayLog = logs.find(l => l.date === todayStr);

  const calculations = calculateCycleData(cycles, todayDate);
  
  const daysUntil = differenceInDays(calculations.nextPeriodStart, todayDate);

  let phaseName = 'Follicular Phase';
  let phaseDesc = 'Time to build energy and focus on yourself.';
  let phaseColor = 'text-[var(--color-phase-foll)]';
  
  if (calculations.currentPhase === 'menstruation') {
    phaseName = 'Menstruation';
    phaseDesc = 'Time to rest, reflect, and be gentle with your body.';
    phaseColor = 'text-[var(--color-phase-mens)]';
  } else if (calculations.currentPhase === 'ovulation') {
    phaseName = 'Fertile Window';
    phaseDesc = 'You might feel more social, energetic, and communicative.';
    phaseColor = 'text-[var(--color-phase-fert)]';
  } else if (calculations.currentPhase === 'luteal') {
    phaseName = 'Luteal Phase';
    phaseDesc = 'Time to nest, organize, and wrap up projects.';
    phaseColor = 'text-[var(--color-phase-lute)]';
  }

  const isPeriodActive = cycles.some(c => {
    const s = parseISO(c.start_date);
    const e = c.end_date ? parseISO(c.end_date) : addDays(s, DEFAULT_PERIOD_DURATION - 1);
    const today = new Date();
    today.setHours(0,0,0,0);
    return today >= s && today <= e;
  });

  const togglePeriod = async () => {
    if (!user) return;
    
    // Simplistic approach for MVP:
    // If we're not active, start a new cycle today.
    // If active, end the current cycle today.
    
    const sortedCycles = [...cycles].sort((a,b) => parseISO(b.start_date).getTime() - parseISO(a.start_date).getTime());
    const activeCycle = sortedCycles[0];

    if (isPeriodActive && activeCycle) {
      if (!activeCycle.end_date) {
        await setDoc(doc(db, 'users', user.uid, 'cycles', activeCycle.id), {
          ...activeCycle,
          end_date: todayStr,
          cycle_length: differenceInDays(todayDate, parseISO(activeCycle.start_date)) + 1,
          updatedAt: Date.now()
        });
      }
    } else {
      const newCycleId = `${user.uid}_${todayStr}`;
      await setDoc(doc(db, 'users', user.uid, 'cycles', newCycleId), {
        id: newCycleId,
        userId: user.uid,
        start_date: todayStr,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      // also log period flow for today
      const newLogId = `${user.uid}_${todayStr}`;
      await setDoc(doc(db, 'users', user.uid, 'logs', newLogId), {
        id: newLogId,
        userId: user.uid,
        date: todayStr,
        flow_intensity: 'medium',
        symptoms: [],
        mood: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      }, { merge: true });
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-8 pt-4">
        <h1 className="font-serif text-3xl text-[var(--color-ink-primary)] tracking-tight">Today</h1>
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)] font-serif text-lg font-medium">
            {profile?.name?.charAt(0) || 'L'}
          </div>
          <button onClick={logout} className="text-[var(--color-ink-secondary)] hover:bg-[var(--color-ink-secondary)]/10 p-2 rounded-full transition-colors">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      <div className="bg-[var(--color-surface)] rounded-[32px] p-8 pb-10 flex flex-col items-center justify-center shadow-sm border border-[var(--color-ink-secondary)]/5 mb-6 text-center">
        {cycles.length === 0 ? (
          <div className="py-6">
            <p className="font-sans text-[var(--color-ink-secondary)] mb-6">Log your first period to get started — we'll handle the predictions from there.</p>
          </div>
        ) : (
          <>
            <span className={`font-sans text-sm tracking-wide uppercase font-medium mb-3 ${phaseColor}`}>
              {phaseName}
            </span>
            {isPeriodActive ? (
              <h2 className="font-serif text-6xl text-[var(--color-phase-mens)] mb-2 mt-2">Active</h2>
            ) : (
              <h2 className="font-serif text-8xl text-[var(--color-primary)] mb-0">{daysUntil > 0 ? daysUntil : 0}</h2>
            )}
            <span className="font-mono text-[var(--color-ink-secondary)] lowercase mt-4">{isPeriodActive ? 'Period logged today' : 'Days until period'}</span>
          </>
        )}
      </div>

      <button 
        onClick={togglePeriod}
        className={`w-full py-5 rounded-2xl flex items-center justify-center gap-3 font-medium transition-all shadow-sm active:scale-[0.98] mb-6 ${
          isPeriodActive 
            ? 'bg-[var(--color-paper)] text-[var(--color-ink-secondary)] border border-[var(--color-phase-mens)]/20 hover:bg-[var(--color-phase-mens)] hover:text-white'
            : 'bg-[var(--color-phase-mens)] text-white hover:opacity-90'
        }`}
      >
        <Droplets size={20} />
        {isPeriodActive ? 'End Period' : 'Start Period'}
      </button>

      <div className="bg-[var(--color-surface)] rounded-[24px] p-6 shadow-sm border border-[var(--color-ink-secondary)]/5 flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <h3 className="font-serif text-lg tracking-tight">How are you feeling?</h3>
          <button 
            onClick={() => setIsLogModalOpen(true)}
            className="text-[var(--color-primary)] text-sm font-medium hover:underline px-2 py-1"
          >
            {todayLog && (todayLog.symptoms?.length > 0 || todayLog.mood?.length > 0 || todayLog.flow_intensity) ? 'Edit log' : 'Log symptoms'}
          </button>
        </div>
        
        {todayLog && (todayLog.mood?.length > 0 || todayLog.symptoms?.length > 0 || todayLog.flow_intensity) ? (
          <div className="flex flex-wrap gap-2 mt-2">
            {todayLog.flow_intensity && (
              <div className="px-3 py-1.5 rounded-full bg-[var(--color-phase-mens)]/10 text-[var(--color-phase-mens)] text-xs font-medium capitalize flex items-center gap-1.5">
                <Droplets size={12} /> {todayLog.flow_intensity}
              </div>
            )}
            {todayLog.mood?.map(m => (
              <div key={m} className="px-3 py-1.5 rounded-full bg-[var(--color-phase-foll)]/10 text-[var(--color-phase-foll)] text-xs font-medium capitalize">
                {m}
              </div>
            ))}
            {todayLog.symptoms?.map(s => (
              <div key={s} className="px-3 py-1.5 rounded-full bg-[var(--color-phase-lute)]/10 text-[var(--color-phase-lute)] text-xs font-medium">
                {s}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[var(--color-ink-secondary)] text-sm">Nothing logged today yet. Take a moment to check in.</p>
        )}
      </div>

      <LogModal 
        isOpen={isLogModalOpen} 
        onClose={() => setIsLogModalOpen(false)} 
        date={todayDate} 
        existingLog={todayLog}
      />
    </div>
  );
}
