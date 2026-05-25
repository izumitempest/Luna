import React, { useMemo } from 'react';
import { useLunaData } from '../hooks/useLunaData';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { calculateCycleData, DEFAULT_CYCLE_LENGTH } from '../lib/cycles';
import { differenceInDays, parseISO, format } from 'date-fns';

export function Insights() {
  const { cycles, logs } = useLunaData();
  
  const calc = calculateCycleData(cycles);
  
  const chartData = useMemo(() => {
    const closedCycles = cycles.filter(c => c.cycle_length && c.end_date)
      .sort((a,b) => parseISO(a.start_date).getTime() - parseISO(b.start_date).getTime())
      .map(c => ({
        name: format(parseISO(c.start_date), 'MMM yy'),
        length: c.cycle_length
      }));
    return closedCycles;
  }, [cycles]);

  const activeDaysAvg = useMemo(() => {
    const closedCycles = cycles.filter(c => c.end_date);
    if (closedCycles.length === 0) return 5; // default
    const sum = closedCycles.reduce((acc, c) => acc + (differenceInDays(parseISO(c.end_date!), parseISO(c.start_date)) + 1), 0);
    return Math.round(sum / closedCycles.length);
  }, [cycles]);

  return (
    <div className="p-6 pt-10">
      <h1 className="font-serif text-3xl text-[var(--color-ink-primary)] tracking-tight mb-8">Insights</h1>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-[var(--color-surface)] rounded-[24px] p-5 shadow-sm border border-[var(--color-ink-secondary)]/5 flex flex-col justify-between">
          <span className="font-sans text-xs uppercase tracking-wider text-[var(--color-ink-secondary)] font-medium mb-2">Avg Cycle</span>
          <div className="flex items-baseline gap-1">
            <span className="font-serif text-4xl text-[var(--color-primary)]">{calc.avgCycleLength}</span>
            <span className="font-mono text-xs text-[var(--color-ink-secondary)]">days</span>
          </div>
        </div>
        <div className="bg-[var(--color-surface)] rounded-[24px] p-5 shadow-sm border border-[var(--color-ink-secondary)]/5 flex flex-col justify-between">
          <span className="font-sans text-xs uppercase tracking-wider text-[var(--color-ink-secondary)] font-medium mb-2">Avg Period</span>
          <div className="flex items-baseline gap-1">
            <span className="font-serif text-4xl text-[var(--color-phase-mens)]">{activeDaysAvg}</span>
            <span className="font-mono text-xs text-[var(--color-ink-secondary)]">days</span>
          </div>
        </div>
      </div>

      <div className="bg-[var(--color-surface)] rounded-[24px] p-6 shadow-sm border border-[var(--color-ink-secondary)]/5 mb-6">
        <h3 className="font-sans font-medium text-sm text-[var(--color-ink-primary)] mb-6">Cycle Length History</h3>
        {chartData.length >= 2 ? (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontFamily: 'var(--font-mono)', fill: 'var(--color-ink-secondary)' }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontFamily: 'var(--font-mono)', fill: 'var(--color-ink-secondary)' }}
                  domain={['dataMin - 5', 'dataMax + 5']}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
                  itemStyle={{ color: 'var(--color-primary)', fontFamily: 'var(--font-sans)', fontWeight: 500 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="length" 
                  stroke="var(--color-primary)" 
                  strokeWidth={3} 
                  dot={{ r: 4, strokeWidth: 2, fill: 'var(--color-surface)' }} 
                  activeDot={{ r: 6, fill: 'var(--color-primary)', stroke: 'none' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-32 flex items-center justify-center text-center">
            <p className="text-[var(--color-ink-secondary)] text-sm">Log at least two completed cycles to see your trends.</p>
          </div>
        )}
      </div>
      
      {/* Most frequent symptoms */}
      <div className="bg-[var(--color-surface)] rounded-[24px] p-6 shadow-sm border border-[var(--color-ink-secondary)]/5 mb-6">
        <h3 className="font-sans font-medium text-sm text-[var(--color-ink-primary)] mb-4">Common Symptoms</h3>
        {logs.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {Object.entries(
              logs.flatMap(l => l.symptoms || []).reduce((acc, s) => ({ ...acc, [s]: (acc[s] || 0) + 1 }), {} as Record<string, number>)
            ).sort((a,b) => b[1] - a[1]).slice(0, 5).map(([sym, count]) => (
              <div key={sym} className="px-3 py-1.5 rounded-full bg-[var(--color-paper)] text-[var(--color-ink-secondary)] text-xs font-medium border border-[var(--color-ink-secondary)]/10">
                {sym} <span className="opacity-50 ml-1">{count}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[var(--color-ink-secondary)] text-sm">Log some symptoms to discover your patterns.</p>
        )}
      </div>
    </div>
  );
}
