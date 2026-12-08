import React from 'react';
import type { Rule } from '../types.ts';
import type { Stage } from '../services/progress.ts';
import { Example } from './Sentence.tsx';
import { Icon, StageTag, Tag } from './ui.tsx';

/**
 * A rule's card: tags, the rule, its explanation, examples and its trap. Shared by the session's
 * rule card (E1) and the rule reader, so the two always look the same.
 */
const RuleCard: React.FC<{ rule: Rule; stage?: Stage }> = ({ rule, stage }) => (
  <section className="bg-surface border border-line rounded-3xl p-6 flex flex-col gap-4">
    <div className="flex flex-wrap gap-2">
      <Tag>KURAL {rule.id}</Tag>
      {rule.level === 'ileri' && <Tag tone="gold">İLERİ</Tag>}
      {stage && <StageTag stage={stage} />}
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
);

export default RuleCard;
