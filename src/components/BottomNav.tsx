import React from 'react';
import { Home, CalendarDays, LineChart } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'dashboard' | 'calendar' | 'insights';
  onChange: (tab: 'dashboard' | 'calendar' | 'insights') => void;
}

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav className="absolute bottom-0 left-0 right-0 max-w-md mx-auto bg-[var(--color-surface)] border-t border-[var(--color-ink-secondary)]/10 px-6 py-4 pb-8 flex justify-between items-center rounded-t-3xl shadow-[0_-4px_24px_rgba(0,0,0,0.02)]">
      <NavItem 
        icon={<Home size={22} />} 
        label="Home" 
        active={activeTab === 'dashboard'} 
        onClick={() => onChange('dashboard')} 
      />
      <NavItem 
        icon={<CalendarDays size={22} />} 
        label="Calendar" 
        active={activeTab === 'calendar'} 
        onClick={() => onChange('calendar')} 
      />
      <NavItem 
        icon={<LineChart size={22} />} 
        label="Insights" 
        active={activeTab === 'insights'} 
        onClick={() => onChange('insights')} 
      />
    </nav>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1.5 transition-all ${active ? 'text-[var(--color-primary)]' : 'text-[var(--color-ink-secondary)]/60 hover:text-[var(--color-ink-secondary)]'}`}
    >
      <div className={`p-2 rounded-full transition-colors ${active ? 'bg-[var(--color-primary)]/10' : ''}`}>
        {icon}
      </div>
      <span className="text-[10px] font-medium tracking-wide uppercase">{label}</span>
    </button>
  );
}
