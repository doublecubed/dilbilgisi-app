import { createContext, useContext } from 'react';
import type { RuleId } from '../types.ts';
import type { ProgressState } from '../services/progress.ts';

/** What the screens share (App.tsx provides it). */
export interface AppContextValue {
  progress: ProgressState;
  today: string;
  startUnit: (topicId: string, unit: number) => void;
  startRule: (topicId: string, rule: RuleId) => void;
  startReview: (topicId: string) => void;
  startLgs: (topicId: string) => void;
  startMistakes: (topicId: string) => void;
  resetTopic: (topicId: string) => void;
  goBack: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export const useApp = (): AppContextValue => {
  const v = useContext(AppContext);
  if (!v) throw new Error('useApp outside AppContext');
  return v;
};
