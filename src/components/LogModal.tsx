import React, { useState, useEffect } from 'react';
import { X, Droplets, Smile, Frown, Coffee, Zap, Moon, CloudRain, Activity, Info } from 'lucide-react';
import { DailyLog, FlowIntensity } from '../types';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { formatDateYMD } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface LogModalProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date;
  existingLog?: DailyLog;
}

const MOODS = [
  { id: 'happy', icon: Smile, label: 'Happy' },
  { id: 'sad', icon: Frown, label: 'Sad' },
  { id: 'calm', icon: Coffee, label: 'Calm' },
  { id: 'sensitive', icon: CloudRain, label: 'Sensitive' },
  { id: 'irritable', icon: Activity, label: 'Irritable' },
  { id: 'energetic', icon: Zap, label: 'Energetic' }
];

const SYMPTOMS = [
  'Cramps', 'Bloating', 'Headache', 'Breast tenderness', 'Fatigue', 'Back pain', 'Nausea', 'Acne', 'Spotting'
];

export function LogModal({ isOpen, onClose, date, existingLog }: LogModalProps) {
  const { user } = useAuth();
  const [flow, setFlow] = useState<FlowIntensity>(null);
  const [moods, setMoods] = useState<string[]>([]);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  
  useEffect(() => {
    if (existingLog) {
      setFlow(existingLog.flow_intensity || null);
      setMoods(existingLog.mood || []);
      setSymptoms(existingLog.symptoms || []);
    } else {
      setFlow(null);
      setMoods([]);
      setSymptoms([]);
    }
  }, [existingLog, isOpen]);

  const toggleMood = (id: string) => setMoods(prev => prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]);
  const toggleSymptom = (id: string) => setSymptoms(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);

  const handleSave = async () => {
    if (!user) return;
    const dateStr = formatDateYMD(date);
    const logId = `${user.uid}_${dateStr}`;
    
    // Only save if there's actual data
    if (!flow && moods.length === 0 && symptoms.length === 0) {
      onClose();
      return;
    }

    const payload: DailyLog = {
      id: logId,
      userId: user.uid,
      date: dateStr,
      flow_intensity: flow,
      symptoms,
      mood: moods,
      createdAt: existingLog?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    try {
      await setDoc(doc(db, 'users', user.uid, 'logs', logId), payload);
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[var(--color-ink-primary)]/20 backdrop-blur-sm">
        <motion.div 
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className="w-full max-w-md bg-[var(--color-surface)] rounded-t-[32px] sm:rounded-[32px] h-[85vh] sm:h-auto sm:max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
        >
          <div className="flex justify-between items-center p-6 border-b border-[var(--color-ink-secondary)]/10">
            <h2 className="font-serif text-2xl">Log for {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</h2>
            <button onClick={onClose} className="p-2 rounded-full bg-[var(--color-paper)] text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-ink-secondary)]/10">
              <X size={20} />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-10">
            
            {/* Flow */}
            <section>
              <h3 className="font-sans font-medium text-[var(--color-ink-secondary)] mb-4 uppercase tracking-wider text-xs">Flow Intensity</h3>
              <div className="flex justify-between items-center rounded-2xl bg-[var(--color-paper)] p-2">
                {[null, 'spotting', 'light', 'medium', 'heavy'].map((level) => {
                  const isSelected = flow === level;
                  return (
                    <button
                      key={level || 'none'}
                      onClick={() => setFlow(level as FlowIntensity)}
                      className={`flex-1 py-3 flex flex-col items-center justify-center gap-2 rounded-xl transition-all ${isSelected ? 'bg-[var(--color-phase-mens)] text-white shadow-md' : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface)]'}`}
                    >
                      {level === null ? (
                        <div className="w-5 h-5 rounded-full border-2 border-current border-dotted opacity-50" />
                      ) : (
                        <Droplets size={20} className={isSelected ? 'text-white' : 'text-[var(--color-phase-mens)]/70'} />
                      )}
                      <span className="text-[10px] font-medium capitalize">{level || 'None'}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Symptoms */}
            <section>
              <h3 className="font-sans font-medium text-[var(--color-ink-secondary)] mb-4 uppercase tracking-wider text-xs">Symptoms</h3>
              <div className="flex flex-wrap gap-2">
                {SYMPTOMS.map(sym => (
                  <button
                    key={sym}
                    onClick={() => toggleSymptom(sym)}
                    className={`px-4 py-2.5 rounded-full text-sm font-medium transition-colors ${
                      symptoms.includes(sym) 
                        ? 'bg-[var(--color-phase-lute)] text-white' 
                        : 'bg-[var(--color-paper)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-phase-lute)]/10 hover:text-[var(--color-phase-lute)]'
                      }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </section>

            {/* Mood */}
            <section>
              <h3 className="font-sans font-medium text-[var(--color-ink-secondary)] mb-4 uppercase tracking-wider text-xs">Mood</h3>
              <div className="grid grid-cols-3 gap-3">
                {MOODS.map(m => {
                  const Icon = m.icon;
                  const isSelected = moods.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => toggleMood(m.id)}
                      className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl transition-all ${
                        isSelected 
                          ? 'bg-[var(--color-phase-foll)] text-white shadow-md' 
                          : 'bg-[var(--color-paper)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-phase-foll)]/10'
                      }`}
                    >
                      <Icon size={24} strokeWidth={isSelected ? 2.5 : 2} />
                      <span className="text-xs font-medium">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

          </div>
          
          <div className="p-6 bg-[var(--color-surface)] border-t border-[var(--color-ink-secondary)]/10">
            <button
              onClick={handleSave}
              className="w-full bg-[var(--color-primary)] text-white py-4 rounded-2xl font-medium text-lg hover:opacity-90 active:scale-[0.98] transition-all shadow-sm"
            >
              Save Log
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
