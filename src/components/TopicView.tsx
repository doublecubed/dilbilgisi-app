import React from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { mistakeIds, topicProgress } from '../services/progress.ts';
import { topicContent, topicInfo } from '../topics/registry.ts';
import { useApp } from './AppContext.tsx';
import { nextUnit, practised, stageCounts } from './topicStats.ts';
import { BackButton, Icon, Screen, StageBar, card } from './ui.tsx';

/** A topic: the unit path and the practice modes (after mockups "LGS" and "Kesfet"). */
const TopicView: React.FC = () => {
  const { topicId = '' } = useParams();
  const { progress, startUnit, startReview, startLgs, startMistakes, goBack } = useApp();
  const info = topicInfo(topicId);
  const content = topicContent(topicId);
  if (!info || !content) return <Navigate to="/" replace />;

  const tp = topicProgress(progress, topicId);
  const rules = practised(content);
  const counts = stageCounts(rules, tp);
  const next = nextUnit(content, tp);
  const nextTitle = content.units.find(u => u.n === next)?.title;
  const mistakes = mistakeIds(tp).length;
  const answered = Object.keys(tp.rules).length;

  const tile = `${card} rounded-[18px] p-3.5 flex flex-col gap-1.5 text-left disabled:opacity-60`;

  return (
    <Screen>
      <header className="flex items-start gap-3">
        <BackButton onClick={goBack} />
        <div>
          <p className="text-xs font-bold tracking-[0.08em] uppercase text-muted">Konu</p>
          <h1 className="mt-0.5 text-[24px] font-extrabold tracking-tight leading-tight">{info.name}</h1>
        </div>
      </header>

      <section className="bg-panel rounded-3xl p-5 text-white flex flex-col gap-4">
        <div className="flex items-baseline gap-1.5">
          <span className="text-4xl font-extrabold text-primary">{counts.ogrenildi}</span>
          <span className="text-[#B9C7BE] font-bold">/ {rules.length} kural öğrenildi</span>
        </div>
        <StageBar counts={counts} />
        <div className="flex gap-4 text-xs text-[#B9C7BE]">
          <span>{counts.calisiliyor} çalışılıyor</span><span>{counts.zayif} zayıf</span><span>{counts.yeni} yeni</span>
        </div>
        <button onClick={() => startUnit(topicId, next)} className="h-[52px] rounded-2xl bg-primary text-panel font-extrabold text-base flex items-center justify-center gap-2">
          <Icon name="play_arrow" fill /> {tp.units[next] ? 'Tekrar et' : 'Devam et'}: {next}. {nextTitle}
        </button>
      </section>

      <h2 className="mt-2 text-[13px] font-extrabold tracking-wider text-muted">ÜNİTELER</h2>
      <ol className="flex flex-col">
        {content.units.map((u, i) => {
          const unitRules = content.rules.filter(r => r.unit === u.n);
          const uc = stageCounts(unitRules.filter(r => !r.cardOnly), tp);
          const done = !!tp.units[u.n];
          const isNext = u.n === next;
          return (
            <li key={u.n} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className={`size-11 rounded-full flex items-center justify-center font-extrabold shrink-0 ${done ? 'bg-green-ink text-white' : isNext ? 'bg-primary text-panel ring-4 ring-green-soft' : 'bg-surface border-2 border-line text-muted'}`}>
                  {done ? <Icon name="check" /> : u.n}
                </span>
                {i < content.units.length - 1 && <span className={`w-1 flex-1 min-h-4 ${done ? 'bg-green-ink' : 'bg-line'}`} />}
              </div>
              <button onClick={() => startUnit(topicId, u.n)} className={`${card} flex-1 rounded-[18px] p-3.5 mb-3 text-left flex flex-col gap-1.5 ${isNext ? 'border-green-ink border-2' : ''}`}>
                <span className="flex justify-between items-center gap-2">
                  <span className="font-extrabold leading-tight">{u.title}</span>
                  <span className="text-[11px] font-bold text-muted shrink-0">{unitRules.length} kural</span>
                </span>
                <span className="text-xs text-muted leading-snug">{u.subtitle}</span>
                <StageBar counts={uc} className="mt-1" />
              </button>
            </li>
          );
        })}
      </ol>

      <h2 className="mt-2 text-[13px] font-extrabold tracking-wider text-muted">PRATİK</h2>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => startReview(topicId)} disabled={answered === 0} className={tile}>
          <Icon name="replay" className="text-green-ink" />
          <span className="text-[15px] font-extrabold leading-tight">Karma tekrar</span>
          <span className="text-xs text-muted">{answered ? 'En zayıf kurallarından' : 'Önce bir ünite çalış'}</span>
        </button>
        <button onClick={() => startLgs(topicId)} className={`${tile} bg-gold-soft! border-gold-light!`}>
          <Icon name="school" className="text-gold-ink" />
          <span className="text-[15px] font-extrabold leading-tight">LGS denemesi</span>
          <span className="text-xs text-gold-ink">10 soru, sınav tarzında</span>
        </button>
        <button onClick={() => startMistakes(topicId)} disabled={mistakes === 0}
          className={mistakes ? 'rounded-[18px] p-3.5 flex flex-col gap-1.5 text-left border bg-wrong-soft border-orange-200 text-orange-900' : tile}>
          <Icon name="error" className={mistakes ? 'text-wrong' : 'text-muted'} />
          <span className="text-[15px] font-extrabold leading-tight">Hatalarım</span>
          <span className="text-xs">{mistakes ? `${mistakes} cümle` : 'Hatan yok'}</span>
        </button>
        <Link to={`/konu/${topicId}/kurallar`} className={tile}>
          <Icon name="menu_book" className="text-green-ink" />
          <span className="text-[15px] font-extrabold leading-tight">Kurallar</span>
          <span className="text-xs text-muted">{content.rules.length} kural · oku ve çalış</span>
        </Link>
        <Link to={`/konu/${topicId}/ilerleme`} className={`${tile} col-span-2`}>
          <span className="flex items-center gap-2"><Icon name="insights" className="text-green-ink" /><span className="text-[15px] font-extrabold">İlerleme</span></span>
          <span className="text-xs text-muted">Her kuraldaki başarın</span>
        </Link>
      </div>
    </Screen>
  );
};

export default TopicView;
