import React from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { accuracy, stageOf, topicProgress } from '../services/progress.ts';
import { topicContent, topicInfo } from '../topics/registry.ts';
import { useApp } from './AppContext.tsx';
import { Example } from './Sentence.tsx';
import { BackButton, Icon, PageHeader, Screen, StageTag, Tag, card } from './ui.tsx';

/** All rules of a topic, by unit (after mockup "Sozluk"). */
export const RulesView: React.FC = () => {
  const { topicId = '' } = useParams();
  const { progress, goBack } = useApp();
  const content = topicContent(topicId);
  if (!content) return <Navigate to="/" replace />;
  const tp = topicProgress(progress, topicId);
  return (
    <Screen>
      <PageHeader kicker={topicInfo(topicId)?.name ?? ''} title="Kurallar"><BackButton onClick={goBack} /></PageHeader>
      {content.units.map(u => (
        <section key={u.n} className="flex flex-col gap-2">
          <h2 className="mt-2 text-[13px] font-extrabold tracking-wider text-muted">{u.n}. {u.title.toLocaleUpperCase('tr-TR')}</h2>
          {content.rules.filter(r => r.unit === u.n).map(r => (
            <Link key={r.id} to={`/konu/${topicId}/kural/${encodeURIComponent(r.id)}`} className={`${card} rounded-2xl p-3.5 flex gap-3 items-start`}>
              <span className="size-9 shrink-0 rounded-xl bg-green-soft text-green-ink text-sm font-extrabold flex items-center justify-center">{r.id}</span>
              <span className="flex-1 min-w-0">
                <span className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-extrabold">{r.short}</span>
                  {r.level === 'ileri' && <Tag tone="gold">İLERİ</Tag>}
                </span>
                <span className="block text-sm text-muted leading-snug line-clamp-2">{r.title}</span>
              </span>
              {!r.cardOnly && <StageTag stage={stageOf(tp.rules[r.id])} />}
            </Link>
          ))}
        </section>
      ))}
    </Screen>
  );
};

/** One rule (after mockup "Madde"): explanation, examples, the trap, the student's record. */
export const RuleView: React.FC = () => {
  const { topicId = '', ruleId = '' } = useParams();
  const { progress, startRule, goBack } = useApp();
  const content = topicContent(topicId);
  const rule = content?.rules.find(r => r.id === ruleId);
  if (!content || !rule) return <Navigate to="/" replace />;
  const rec = topicProgress(progress, topicId).rules[rule.id];
  const acc = accuracy(rec);
  const unit = content.units.find(u => u.n === rule.unit);
  return (
    <Screen>
      <header className="flex items-center gap-3">
        <BackButton onClick={goBack} />
        <p className="text-xs font-bold tracking-[0.08em] uppercase text-muted">Kural {rule.id} · {unit?.n}. {unit?.title}</p>
      </header>
      <section className={`${card} rounded-3xl p-6 flex flex-col gap-4`}>
        <div className="flex gap-2 flex-wrap">
          <Tag>{rule.short.toLocaleUpperCase('tr-TR')}</Tag>
          {rule.level === 'ileri' && <Tag tone="gold">İLERİ</Tag>}
          {!rule.cardOnly && <StageTag stage={stageOf(rec)} />}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight leading-snug">{rule.title}</h1>
        <p className="text-base leading-relaxed text-zinc-700">{rule.explanation}</p>
        <div className="pt-4 border-t border-line flex flex-col gap-2">
          <p className="text-[11px] font-extrabold tracking-wider text-muted">ÖRNEKLER</p>
          {rule.examples.map((ex, i) => <Example key={i} markup={ex} className="text-lg leading-relaxed" />)}
        </div>
        {rule.pitfall && (
          <div className="rounded-2xl bg-wrong-soft border border-orange-200 p-4 flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-wrong-ink"><Icon name="warning" className="text-[16px]!" /> DİKKAT</p>
            <p className="text-sm leading-snug text-orange-950">{rule.pitfall.text}</p>
            {rule.pitfall.examples.map((ex, i) => <Example key={i} markup={ex} className="text-base leading-relaxed" />)}
          </div>
        )}
      </section>
      {!rule.cardOnly && (
        <>
          <p className="text-sm text-muted text-center">
            {rec ? `Son ${rec.recent.length} cevabının %${Math.round((acc ?? 0) * 100)}'i doğru (toplam ${rec.attempts} cevap).` : 'Bu kuralla ilgili henüz soru çözmedin.'}
          </p>
          <button onClick={() => startRule(topicId, rule.id)} className="h-14 rounded-2xl bg-panel text-white font-extrabold text-base flex items-center justify-center gap-2">
            <Icon name="play_arrow" fill /> Bu kuralı çalış
          </button>
        </>
      )}
    </Screen>
  );
};
