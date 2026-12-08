import React, { useState } from 'react';
import { outcomes, type Question, type Step, type Target } from '../../services/exercises.ts';
import { answerCount } from '../../services/sessions.ts';
import { ruleOf } from '../../services/exercises.ts';
import type { Rule } from '../../types.ts';
import { Icon } from '../ui.tsx';
import LearnCard from './LearnCard.tsx';
import MatchBoard from './MatchBoard.tsx';
import QuestionStep from './QuestionStep.tsx';

export type Outcome = { rule: string; sentenceId: string; correct: boolean };

export interface SessionSummary {
  score: number;
  total: number;
  outcomes: Outcome[];
}

/** A session (ported from the deyimler app's GameView): rule cards, questions, a board, then the result. */
const SessionView: React.FC<{
  steps: Step[];
  rules: Map<string, Rule>;
  /** Every answer, as progress should record it. */
  onRecord: (results: Outcome[]) => void;
  onSeen: (rule: string) => void;
  onComplete: (summary: SessionSummary) => void;
  onQuit: () => void;
}> = ({ steps, rules, onRecord, onSeen, onComplete, onQuit }) => {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [log, setLog] = useState<Outcome[]>([]);
  const step = steps[index];
  const last = index === steps.length - 1;

  const record = (results: Outcome[], right: boolean) => {
    if (right) setScore(s => s + 1);
    setLog(l => [...l, ...results]);
    onRecord(results);
  };

  const next = () => {
    if (!last) { setIndex(i => i + 1); return; }
    onComplete({ score, total: answerCount(steps), outcomes: log });
  };

  // The bar counts steps done; a rule card counts when it's read.
  const progress = (index / steps.length) * 100;

  return (
    <div className="h-dvh flex flex-col bg-inherit">
      <div className="px-5 pt-4 flex items-center gap-3">
        <button onClick={onQuit} aria-label="Kapat" className="size-11 flex items-center justify-center text-muted">
          <Icon name="close" />
        </button>
        <div className="flex-1 h-2 rounded-full bg-line overflow-hidden">
          <div className="h-full bg-green-ink rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-[13px] font-extrabold text-muted">{index + 1}/{steps.length}</span>
      </div>

      {step.type === 'LEARN' ? (
        <LearnCard
          key={index}
          rule={rules.get(step.rule)!}
          last={last || steps[index + 1]?.type !== 'LEARN'}
          onNext={() => { onSeen(step.rule); next(); }}
        />
      ) : step.type === 'MATCH' ? (
        <MatchBoard
          key={index}
          question={step}
          rules={rules}
          last={last}
          onAnswer={(t: Target, correct) => record([{ rule: ruleOf(t), sentenceId: t.sentence.id, correct }], correct)}
          onDone={next}
        />
      ) : (
        <QuestionStep
          key={index}
          question={step as Exclude<Question, { type: 'MATCH' }>}
          rules={rules}
          last={last}
          onAnswer={(correct, picked) => record(outcomes(step, correct, picked), correct)}
          onNext={next}
        />
      )}
    </div>
  );
};

export default SessionView;
