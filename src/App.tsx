import React, { useState } from 'react';
import { useAuth } from './contexts/AuthContext';
import { LogIn } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { CalendarView } from './components/CalendarView';
import { Insights } from './components/Insights';
import { BottomNav } from './components/BottomNav';
import { useLunaData } from './hooks/useLunaData';

export default function App() {
  const { user, loading, signInWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'calendar' | 'insights'>('dashboard');

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--color-paper)]">
        <div className="text-[var(--color-ink-secondary)] animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-paper)] px-4">
        <div className="w-full max-w-sm rounded-[32px] bg-[var(--color-surface)] p-8 text-center shadow-sm border border-[var(--color-ink-secondary)]/10">
          <h1 className="font-serif text-5xl mb-2 text-[var(--color-primary)]">Luna</h1>
          <p className="font-sans text-[var(--color-ink-secondary)] mb-10 text-sm">
            Tune in to your body's rhythm.
          </p>
          <button
            onClick={signInWithGoogle}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--color-primary)] px-4 py-4 text-white hover:bg-opacity-90 active:scale-95 transition-all font-medium"
          >
            <LogIn size={20} />
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto bg-[var(--color-paper)] border-x border-[var(--color-ink-secondary)]/5 overflow-hidden">
      <main className="flex-1 overflow-y-auto pb-24 relative">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'calendar' && <CalendarView />}
        {activeTab === 'insights' && <Insights />}
      </main>
      <BottomNav activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
}
