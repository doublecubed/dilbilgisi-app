import React from 'react';
import type { Rule } from '../../types.ts';
import RuleCard from '../RuleCard.tsx';

/** E1, a rule card in a session (mockup "Ogren"): read it, then on to the questions. */
const LearnCard: React.FC<{ rule: Rule; last: boolean; onNext: () => void }> = ({ rule, last, onNext }) => (
  <>
    <main className="flex-1 overflow-y-auto px-5 py-6 flex flex-col gap-4">
      <p className="text-xs font-extrabold tracking-widest text-green-ink">YENİ KURAL · ÖNCE TANI</p>
      <RuleCard rule={rule} />
    </main>
    <div className="px-5 pb-8 pt-2">
      <button onClick={onNext} className="w-full h-14 rounded-2xl bg-panel text-white font-extrabold text-base">
        {last ? 'Sorulara geç' : 'Anladım'}
      </button>
    </div>
  </>
);

export default LearnCard;
