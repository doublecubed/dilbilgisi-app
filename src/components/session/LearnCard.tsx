import React from 'react';
import type { Rule } from '../../types.ts';
import { Example } from '../Sentence.tsx';
import { Icon, Tag } from '../ui.tsx';

/** E1, a rule card (mockup "Ogren"): the rule, its examples and its trap, before the questions. */
const LearnCard: React.FC<{ rule: Rule; last: boolean; onNext: () => void }> = ({ rule, last, onNext }) => (
  <>
    <main className="flex-1 overflow-y-auto px-5 py-6 flex flex-col gap-4">
      <p className="text-xs font-extrabold tracking-widest text-green-ink">YENİ KURAL · ÖNCE TANI</p>
      <section className="bg-surface border border-line rounded-3xl p-6 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Tag>KURAL {rule.id}</Tag>
          {rule.level === 'ileri' && <Tag tone="gold">İLERİ</Tag>}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight leading-snug">{rule.title}</h1>
        <p className="text-base leading-relaxed text-zinc-700">{rule.explanation}</p>
        <div className="pt-4 border-t border-line flex flex-col gap-2">
          <p className="text-[11px] font-extrabold tracking-wider text-muted">ÖRNEKLER</p>
          {rule.examples.map((ex, i) => <Example key={i} markup={ex} className="text-lg leading-relaxed" />)}
        </div>
        {rule.pitfall && (
          <div className="rounded-2xl bg-wrong-soft border border-orange-200 p-4 flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-wrong-ink">
              <Icon name="warning" className="text-[16px]!" /> DİKKAT
            </p>
            <p className="text-sm leading-snug text-orange-950">{rule.pitfall.text}</p>
            {rule.pitfall.examples.map((ex, i) => <Example key={i} markup={ex} className="text-base leading-relaxed" />)}
          </div>
        )}
      </section>
    </main>
    <div className="px-5 pb-8 pt-2">
      <button onClick={onNext} className="w-full h-14 rounded-2xl bg-panel text-white font-extrabold text-base">
        {last ? 'Sorulara geç' : 'Anladım'}
      </button>
    </div>
  </>
);

export default LearnCard;
