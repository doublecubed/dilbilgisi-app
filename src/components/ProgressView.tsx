import React from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { accuracy, stageOf, topicProgress } from '../services/progress.ts';
import { topicContent, topicInfo } from '../topics/registry.ts';
import { useApp } from './AppContext.tsx';
import { BackButton, PageHeader, Screen, StageTag, card } from './ui.tsx';

/** Per-rule accuracy, by unit, and a reset. */
const ProgressView: React.FC = () => {
  const { topicId = '' } = useParams();
  const { progress, goBack, resetTopic } = useApp();
  const content = topicContent(topicId);
  if (!content) return <Navigate to="/" replace />;
  const tp = topicProgress(progress, topicId);
  return (
    <Screen>
      <PageHeader kicker={topicInfo(topicId)?.name ?? ''} title="İlerleme"><BackButton onClick={goBack} /></PageHeader>
      {content.units.map(u => (
        <section key={u.n} className={`${card} rounded-2xl p-4 flex flex-col gap-3`}>
          <h2 className="font-extrabold">{u.n}. {u.title}</h2>
          {content.rules.filter(r => r.unit === u.n && !r.cardOnly).map(r => {
            const rec = tp.rules[r.id];
            const acc = accuracy(rec);
            return (
              <Link key={r.id} to={`/konu/${topicId}/kural/${encodeURIComponent(r.id)}`} className="flex flex-col gap-1">
                <span className="flex justify-between items-center gap-2 text-sm">
                  <span className="font-bold">{r.id} · {r.short}</span>
                  <StageTag stage={stageOf(rec)} />
                </span>
                <span className="flex items-center gap-2">
                  <span className="flex-1 h-2 rounded-full bg-line overflow-hidden">
                    {acc !== null && <span className={`block h-full rounded-full ${acc >= 0.8 ? 'bg-green-ink' : acc >= 0.6 ? 'bg-primary' : 'bg-wrong'}`} style={{ width: `${Math.max(4, acc * 100)}%` }} />}
                  </span>
                  <span className="w-20 text-right text-xs text-muted">{rec ? `%${Math.round(acc! * 100)} · ${rec.attempts} cvp` : '—'}</span>
                </span>
              </Link>
            );
          })}
        </section>
      ))}
      <button
        onClick={() => { if (window.confirm('Bu konudaki bütün ilerlemen silinecek. Emin misin?')) resetTopic(topicId); }}
        className="h-12 rounded-2xl border-2 border-line text-wrong-ink font-bold"
      >
        İlerlemeyi sıfırla
      </button>
    </Screen>
  );
};

export default ProgressView;
