import React from 'react';
import { Link } from 'react-router';
import { addDays, dayStreak, topicProgress } from '../services/progress.ts';
import { TOPICS, topicContent } from '../topics/registry.ts';
import { useApp } from './AppContext.tsx';
import { practised, stageCounts } from './topicStats.ts';
import { Icon, Screen, StageBar, Tag, card } from './ui.tsx';

const WEEKDAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

const weekOf = (today: string): string[] => {
  const [y, m, d] = today.split('-').map(Number);
  const offset = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(today, i - offset));
};

/** The home screen (after mockup "Main"): the week, then the topics. */
const HomeView: React.FC = () => {
  const { progress, today } = useApp();
  const week = weekOf(today);
  const streak = dayStreak(progress, today);
  const now = new Date();
  const dateLabel = `${now.toLocaleDateString('tr-TR', { weekday: 'long' })} · ${now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`;

  return (
    <Screen>
      <header>
        <p className="text-xs font-bold tracking-[0.08em] uppercase text-muted">{dateLabel}</p>
        <h1 className="mt-0.5 text-[28px] font-extrabold tracking-tight">Dilbilgisi</h1>
        <p className="text-sm text-muted">8. sınıf · LGS Türkçe</p>
      </header>

      <section className={`${card} rounded-[20px] px-4 py-3.5 flex flex-col gap-2.5`}>
        <p className="text-[13px] font-bold">{streak > 0 ? `${streak} gündür çalışıyorsun` : 'Bugün henüz çalışmadın'}</p>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {week.map((d, i) => {
            const done = !!progress.days[d]?.answers;
            const isToday = d === today;
            return (
              <div key={d} className="flex flex-col items-center gap-1">
                <span aria-label={`${WEEKDAYS[i]}: ${done ? 'çalıştın' : 'çalışmadın'}`}
                  className={`size-[30px] rounded-full flex items-center justify-center ${done ? 'bg-primary text-panel' : isToday ? 'border-2 border-ink' : 'bg-zinc-100'}`}>
                  {done && <Icon name="check" className="!text-base" />}
                </span>
                <span className={`text-[11px] ${isToday ? 'font-extrabold' : 'font-bold text-muted'}`}>{WEEKDAYS[i]}</span>
              </div>
            );
          })}
        </div>
      </section>

      <h2 className="mt-2 text-[13px] font-extrabold tracking-wider text-muted">KONULAR</h2>
      {TOPICS.map(t => {
        const content = topicContent(t.id);
        if (t.status !== 'active' || !content) {
          return (
            <div key={t.id} className={`${card} rounded-[20px] p-4 flex items-center justify-between gap-3 opacity-60`}>
              <div>
                <p className="font-extrabold">{t.name}</p>
                <p className="text-sm text-muted">{t.blurb}</p>
              </div>
              <Tag>YAKINDA</Tag>
            </div>
          );
        }
        const rules = practised(content);
        const counts = stageCounts(rules, topicProgress(progress, t.id));
        return (
          <Link key={t.id} to={`/konu/${t.id}`} className="bg-panel text-white rounded-3xl p-5 flex flex-col gap-3">
            <p className="text-[11px] font-extrabold tracking-[0.1em] text-primary">KONU</p>
            <h3 className="text-[22px] font-extrabold tracking-tight leading-tight">{t.name}</h3>
            <p className="text-[13px] text-[#B9C7BE]">{t.blurb}</p>
            <StageBar counts={counts} />
            <p className="text-xs text-[#B9C7BE]">{counts.ogrenildi} / {rules.length} kural öğrenildi</p>
            <span className="h-[52px] rounded-2xl bg-primary text-panel font-extrabold text-base flex items-center justify-center gap-2">
              <Icon name="play_arrow" fill /> Çalış
            </span>
          </Link>
        );
      })}
    </Screen>
  );
};

export default HomeView;
