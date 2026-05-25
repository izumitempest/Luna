export interface UserProfile {
  id: string; // from auth
  email: string;
  name: string;
  date_of_birth?: string | null;
  custom_cycle_length?: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface Cycle {
  id: string;
  userId: string;
  start_date: string; // YYYY-MM-DD
  end_date?: string | null; // YYYY-MM-DD
  cycle_length?: number | null;
  notes?: string | null;
  createdAt: number;
  updatedAt: number;
}

export type FlowIntensity = 'light' | 'medium' | 'heavy' | 'spotting' | null;

export interface DailyLog {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  flow_intensity?: FlowIntensity;
  symptoms: string[];
  mood: string[];
  cramp_scale?: number | null;
  stress_scale?: number | null;
  sleep_quality?: number | null;
  notes?: string | null;
  createdAt: number;
  updatedAt: number;
}
