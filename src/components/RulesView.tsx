import React from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { stageOf, topicProgress } from '../services/progress.ts';
import { topicContent, topicInfo } from '../topics/registry.ts';
import { useApp } from './AppContext.tsx';
import { readingPlace } from './readingPlace.ts';
import { BackButton, Icon, PageHeader, Screen, StageTag, Tag, card } from './ui.tsx';

/** All rules of a topic, by unit (after mockup "Sozluk"), with the way into the reader on top. */
/** "Kuralları oku": the reader from the first rule, or from where the student stopped. */
const ReadCard: React.FC<{ topicId: string }> = ({ topicId }) => {
  const content = topicContent(topicId)!;
  const placeId = readingPlace(topicId);
  const place = content.rules.find(r => r.id === placeId);
  const first = content.rules[0];
  const placeIndex = place ? content.rules.indexOf(place) : -1;
  const url = (id: string) => `/konu/${topicId}/kural/${encodeURIComponent(id)}`;
  return (
    <section className="bg-panel rounded-3xl p-5 text-white flex flex-col gap-3">
      <p className="text-[11px] font-extrabold tracking-[0.1em] text-primary">KURALLARI OKU</p>
      <h2 className="text-[20px] font-extrabold tracking-tight leading-tight">{content.rules.length} kural, sırayla, soru olmadan</h2>
      {place && placeIndex > 0 ? (
        <p className="text-[13px] text-[#B9C7BE]">Kaldığın yer: <b className="text-white">{placeIndex + 1}/{content.rules.length} · {place.short}</b></p>
      ) : (
        <p className="text-[13px] text-[#B9C7BE]">Oklarla ya da kaydırarak ilerle. Bir kuralı çalışmak istersen kartın altındaki düğmeye dokun.</p>
      )}
      {place && placeIndex > 0 ? (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Link to={url(place.id)} className="h-[52px] rounded-2xl bg-primary text-panel font-extrabold text-[15px] flex items-center justify-center gap-2 px-3">
            <Icon name="play_arrow" fill /> Devam et
          </Link>
          <Link to={url(first.id)} aria-label="Baştan başla" className="h-[52px] px-4 rounded-2xl bg-white/10 font-bold text-[15px] flex items-center justify-center gap-1.5">
            <Icon name="restart_alt" className="text-[20px]!" /> Baştan
          </Link>
        </div>
      ) : (
        <Link to={url(first.id)} className="h-[52px] rounded-2xl bg-primary text-panel font-extrabold text-base flex items-center justify-center gap-2">
          <Icon name="play_arrow" fill /> Okumaya başla
        </Link>
      )}
    </section>
  );
};

const RulesView: React.FC = () => {
  const { topicId = '' } = useParams();
  const { progress, goBack } = useApp();
  const content = topicContent(topicId);
  if (!content) return <Navigate to="/" replace />;
  const tp = topicProgress(progress, topicId);
  return (
    <Screen>
      <PageHeader kicker={topicInfo(topicId)?.name ?? ''} title="Kurallar"><BackButton onClick={goBack} /></PageHeader>
      <ReadCard topicId={topicId} />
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

export default RulesView;
