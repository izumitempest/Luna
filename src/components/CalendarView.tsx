import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Droplets } from 'lucide-react';
import { 
  addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, 
  eachDayOfInterval, format, isSameMonth, isSameDay, isToday
} from 'date-fns';
import { useLunaData } from '../hooks/useLunaData';
import { calculateCycleData, getColorsForDate } from '../lib/cycles';
import { LogModal } from './LogModal';

export function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const { cycles, logs } = useLunaData();
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const dateFormat = "MMMM yyyy";
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  const calculations = cycles.length > 0 ? calculateCycleData(cycles, currentDate) : null;

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const getDayClass = (day: Date) => {
    let classes = "w-full aspect-square flex flex-col items-center justify-center rounded-2xl relative transition-all ";
    
    if (!isSameMonth(day, monthStart)) {
      classes += "text-[var(--color-ink-secondary)]/30 ";
      return classes; // Don't color days outside the month
    }
    
    const phase = getColorsForDate(day, calculations, cycles);
    
    if (phase === 'menstruation') {
      classes += "bg-[var(--color-phase-mens)] text-white shadow-sm ";
    } else if (phase === 'predicted_menstruation') {
      classes += "bg-[var(--color-phase-mens)]/10 text-[var(--color-phase-mens)] border border-[var(--color-phase-mens)]/30 border-dashed ";
    } else if (phase === 'ovulation_day') {
      classes += "bg-[var(--color-phase-fert)] text-white shadow-sm ";
    } else if (phase === 'fertile') {
      classes += "bg-[var(--color-phase-fert)]/15 text-[var(--color-phase-fert)] font-medium ";
    } else if (phase === 'luteal') {
      // Just a soft hint
      classes += "hover:bg-[var(--color-phase-lute)]/10 text-[var(--color-ink-primary)] ";
    } else {
      // Follicular or unknown
      classes += "hover:bg-[var(--color-paper)] text-[var(--color-ink-primary)] ";
    }
    
    if (isToday(day)) {
      classes += phase === 'menstruation' || phase === 'ovulation_day' 
        ? "ring-2 ring-offset-2 ring-offset-[var(--color-paper)] ring-[var(--color-ink-primary)] " 
        : "ring-2 ring-[var(--color-primary)]/50 ring-inset ";
    }

    return classes;
  };

  return (
    <div className="p-6 h-full flex flex-col pt-10">
      
      <div className="flex justify-between items-center mb-8">
        <button onClick={prevMonth} className="p-3 rounded-full hover:bg-[var(--color-surface)] text-[var(--color-ink-secondary)] transition-colors">
          <ChevronLeft size={20} />
        </button>
        <h2 className="font-serif text-2xl tracking-tight">{format(currentDate, dateFormat)}</h2>
        <button onClick={nextMonth} className="p-3 rounded-full hover:bg-[var(--color-surface)] text-[var(--color-ink-secondary)] transition-colors">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="bg-[var(--color-surface)] rounded-[32px] p-6 shadow-sm border border-[var(--color-ink-secondary)]/5 mb-6">
        <div className="grid grid-cols-7 mb-4">
          {weekDays.map(day => (
            <div key={day} className="text-center font-mono text-[10px] uppercase text-[var(--color-ink-secondary)]/60 font-medium tracking-wider">
              {day}
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((day, i) => {
            const hasLog = logs.some(l => isSameDay(parseISO(l.date), day) && (l.symptoms?.length > 0 || l.mood?.length > 0));
            return (
              <button
                key={i}
                onClick={() => setSelectedDate(day)}
                className={getDayClass(day)}
              >
                <span className="font-sans font-medium text-sm z-10">{format(day, 'd')}</span>
                {hasLog && (
                  <div className="absolute bottom-1.5 w-1 h-1 rounded-full bg-current opacity-70"></div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-[var(--color-surface)] rounded-3xl p-5 shadow-sm border border-[var(--color-ink-secondary)]/5">
        <h3 className="font-sans font-medium text-xs uppercase tracking-wider text-[var(--color-ink-secondary)] mb-4">Cycle Phasing</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[var(--color-phase-mens)]"></div> <span className="text-[var(--color-ink-primary)]">Period</span></div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full border border-dashed border-[var(--color-phase-mens)] bg-[var(--color-phase-mens)]/10"></div> <span className="text-[var(--color-ink-primary)]">Predicted</span></div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[var(--color-phase-fert)]"></div> <span className="text-[var(--color-ink-primary)]">Ovulation</span></div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[var(--color-phase-fert)]/20"></div> <span className="text-[var(--color-ink-primary)]">Fertile Window</span></div>
        </div>
      </div>

      {selectedDate && (
        <LogModal 
          isOpen={true} 
          onClose={() => setSelectedDate(null)} 
          date={selectedDate} 
          existingLog={logs.find(l => isSameDay(parseISO(l.date), selectedDate))}
        />
      )}
    </div>
  );
}
