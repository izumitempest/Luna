import { addDays, subDays, differenceInDays, parseISO, isWithinInterval, isSameDay } from 'date-fns';
import { Cycle } from '../types';

export const DEFAULT_CYCLE_LENGTH = 28;
export const DEFAULT_PERIOD_DURATION = 5;

export interface CycleCalculations {
  avgCycleLength: number;
  nextPeriodStart: Date;
  ovulationDate: Date;
  fertileStart: Date;
  fertileEnd: Date;
  currentPhase: 'menstruation' | 'follicular' | 'ovulation' | 'luteal';
}

export function calculateCycleData(cycles: Cycle[], referenceDate: Date = new Date()): CycleCalculations {
  let avgCycleLength = DEFAULT_CYCLE_LENGTH;
  
  if (cycles.length >= 2) {
    const closedCycles = cycles.filter(c => c.cycle_length != null && c.cycle_length > 0);
    if (closedCycles.length > 0) {
      const sum = closedCycles.reduce((acc, c) => acc + (c.cycle_length || 0), 0);
      avgCycleLength = Math.round(sum / closedCycles.length);
    }
  } else if (cycles.length === 1 && cycles[0].cycle_length) {
    avgCycleLength = cycles[0].cycle_length;
  }

  const sortedCycles = [...cycles].sort((a, b) => parseISO(b.start_date).getTime() - parseISO(a.start_date).getTime());
  
  let lastPeriodStart = new Date();
  if (sortedCycles.length > 0) {
    lastPeriodStart = parseISO(sortedCycles[0].start_date);
  }

  const nextPeriodStart = addDays(lastPeriodStart, avgCycleLength);
  const ovulationDate = subDays(nextPeriodStart, 14);
  const fertileStart = subDays(ovulationDate, 5);
  const fertileEnd = addDays(ovulationDate, 1);

  let currentPhase: 'menstruation' | 'follicular' | 'ovulation' | 'luteal' = 'follicular';
  
  // Find current active cycle
  let activeCycle = sortedCycles[0];
  let periodEnd = activeCycle?.end_date ? parseISO(activeCycle.end_date) : addDays(lastPeriodStart, DEFAULT_PERIOD_DURATION - 1);
  
  // If we've passed nextPeriodStart, maybe they just haven't logged it, so we can just project forward 
  // or calculate based on relative day. To be accurate, let's normalize the reference date to a cycle position.
  let cycleDay = differenceInDays(referenceDate, lastPeriodStart) + 1;
  while (cycleDay > avgCycleLength) {
    cycleDay -= avgCycleLength;
  }
  
  // Predict using normalized days.
  const isMens = cycleDay <= differenceInDays(periodEnd, lastPeriodStart) + 1;
  const isLuteal = cycleDay > differenceInDays(ovulationDate, lastPeriodStart) + 1;
  const isFertile = cycleDay >= differenceInDays(fertileStart, lastPeriodStart) + 1 && cycleDay <= differenceInDays(fertileEnd, lastPeriodStart) + 1;

  if (isMens) {
    currentPhase = 'menstruation';
  } else if (isFertile) {
    currentPhase = 'ovulation';
  } else if (isLuteal) {
    currentPhase = 'luteal';
  } else {
    currentPhase = 'follicular';
  }

  return {
    avgCycleLength,
    nextPeriodStart,
    ovulationDate,
    fertileStart,
    fertileEnd,
    currentPhase
  };
}

export function getColorsForDate(date: Date, calculations: CycleCalculations | null, cycles: Cycle[]) {
  if (!calculations) return null;
  
  // Check if date is in an explicit logged menstrual period
  const loggedCycle = cycles.find(c => {
    const start = parseISO(c.start_date);
    const end = c.end_date ? parseISO(c.end_date) : addDays(start, DEFAULT_PERIOD_DURATION - 1);
    return isWithinInterval(date, { start, end }) || isSameDay(date, start) || isSameDay(date, end);
  });
  
  if (loggedCycle) return 'menstruation';
  
  // Predict forward for future dates based on the most recent cycle
  let lastStart = new Date();
  if (cycles.length > 0) {
    lastStart = parseISO([...cycles].sort((a,b) => parseISO(b.start_date).getTime() - parseISO(a.start_date).getTime())[0].start_date);
  }
  
  let daysDiff = differenceInDays(date, lastStart);
  if (daysDiff < 0) return null; // past dates not logged don't get decorated as much, maybe just clean?
  
  // project cycles
  while (daysDiff >= calculations.avgCycleLength) {
    daysDiff -= calculations.avgCycleLength;
  }
  
  const projectedStart = subDays(date, daysDiff);
  const projectedPredEnd = addDays(projectedStart, DEFAULT_PERIOD_DURATION - 1);
  const predictedNextPeriod = addDays(projectedStart, calculations.avgCycleLength);
  const ovul = subDays(predictedNextPeriod, 14);
  const fertS = subDays(ovul, 5);
  const fertE = addDays(ovul, 1);

  if (daysDiff <= differenceInDays(projectedPredEnd, projectedStart)) {
    return 'predicted_menstruation';
  } else if (isWithinInterval(date, { start: fertS, end: fertE }) || isSameDay(date, fertS) || isSameDay(date, fertE)) {
    // If it's the exact ovulation day
    if (isSameDay(date, ovul)) return 'ovulation_day';
    return 'fertile';
  } else if (daysDiff > differenceInDays(ovul, projectedStart)) {
    return 'luteal';
  } else {
    return 'follicular';
  }
}
