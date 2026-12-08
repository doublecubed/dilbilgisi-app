import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router';
import type { Rule, RuleId } from './types.ts';
import type { Step } from './services/exercises.ts';
import {
  completeUnit, loadProgress, localDate, markSeen, recordAnswer, resetTopic, saveProgress, topicProgress, learnerOf, type ProgressState,
} from './services/progress.ts';
import { lgsTest, mistakesSession, mixedReview, ruleSession, unitSession } from './services/sessions.ts';
import { topicContent } from './topics/registry.ts';
import { AppContext, type AppContextValue } from './components/AppContext.tsx';
import HomeView from './components/HomeView.tsx';
import TopicView from './components/TopicView.tsx';
import RulesView from './components/RulesView.tsx';
import RuleReader from './components/RuleReader.tsx';
import ProgressView from './components/ProgressView.tsx';
import SessionView, { type SessionSummary } from './components/session/SessionView.tsx';
import ResultView from './components/ResultView.tsx';

/** The open session: its steps and where it came from. Only in memory; a fresh load goes home. */
interface Session { id: number; topicId: string; steps: Step[]; unit?: number }

const rng = () => Math.random;

const App: React.FC = () => {
  const navigate = useNavigate();
  const [progress, setProgress] = useState<ProgressState>(loadProgress);
  useEffect(() => { saveProgress(progress); }, [progress]);

  const [session, setSession] = useState<Session | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const rules = useMemo(() => {
    const content = session ? topicContent(session.topicId) : undefined;
    return new Map<string, Rule>((content?.rules ?? []).map(r => [r.id, r]));
  }, [session]);

  /** Back one screen; home when the app was opened directly on this screen. */
  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1); else navigate('/', { replace: true });
  };

  /** Opens a session, or says why there's nothing to practise (never a silent fallback). */
  const open = (topicId: string, steps: Step[] | null, empty: string, unit?: number, replace = false) => {
    if (!steps || steps.length === 0) { setNotice(empty); return; }
    setSession(s => ({ id: (s?.id ?? 0) + 1, topicId, steps, unit }));
    setSummary(null);
    navigate('/oturum', { replace });
  };

  const withContent = (topicId: string, f: (c: NonNullable<ReturnType<typeof topicContent>>) => void) => {
    const c = topicContent(topicId);
    if (c) f(c);
  };
  const learner = (topicId: string) => learnerOf(topicProgress(progress, topicId));

  const context: AppContextValue = {
    progress,
    today: localDate(Date.now()),
    startUnit: (topicId, unit) => withContent(topicId, c =>
      open(topicId, unitSession(c, unit, learner(topicId), rng()), 'Bu ünitenin soruları henüz hazır değil.', unit)),
    startRule: (topicId, rule: RuleId) => withContent(topicId, c =>
      open(topicId, ruleSession(c, rule, rng()), 'Bu kuralın soruları henüz hazır değil.')),
    startReview: topicId => withContent(topicId, c =>
      open(topicId, mixedReview(c, learner(topicId), rng()), 'Tekrar için önce birkaç soru çöz.')),
    startLgs: topicId => withContent(topicId, c =>
      open(topicId, lgsTest(c, rng()), 'LGS soruları için yeterli cümle yok.')),
    startMistakes: topicId => withContent(topicId, c =>
      open(topicId, mistakesSession(c, learner(topicId), rng()), 'Hatalarım listen boş.')),
    resetTopic: topicId => setProgress(p => resetTopic(p, topicId)),
    goBack,
  };

  const finish = (s: SessionSummary) => {
    if (session?.unit !== undefined && s.total > 0) {
      const { topicId, unit } = session;
      setProgress(p => completeUnit(p, topicId, unit!, Date.now()));
    }
    setSummary(s);
    navigate('/sonuc', { replace: true });
  };

  /** "Yanlışlarımı hemen tekrar et": the sentences missed in the session just finished. */
  const retryMissed = () => {
    if (!session || !summary) return;
    const missed = [...new Set(summary.outcomes.filter(o => !o.correct).map(o => o.sentenceId))];
    const right = new Set(summary.outcomes.filter(o => o.correct).map(o => o.sentenceId));
    withContent(session.topicId, c => open(
      session.topicId,
      mistakesSession(c, { ...learner(session.topicId), mistakes: missed.filter(id => !right.has(id)) }, rng()),
      'Tekrar edilecek cümle yok.', undefined, true,
    ));
  };

  return (
    <AppContext.Provider value={context}>
      <div className="min-h-dvh max-w-2xl mx-auto relative flex flex-col bg-background-light">
        <Routes>
          <Route index element={<HomeView />} />
          <Route path="konu/:topicId" element={<TopicView />} />
          <Route path="konu/:topicId/kurallar" element={<RulesView />} />
          <Route path="konu/:topicId/kural/:ruleId" element={<RuleReader />} />
          <Route path="konu/:topicId/ilerleme" element={<ProgressView />} />
          <Route path="oturum" element={session ? (
            <SessionView
              key={session.id}
              steps={session.steps}
              rules={rules}
              onRecord={results => setProgress(p => recordAnswer(p, session.topicId, results, Date.now()))}
              onSeen={rule => setProgress(p => markSeen(p, session.topicId, rule, Date.now()))}
              onComplete={finish}
              onQuit={goBack}
            />
          ) : <Navigate to="/" replace />} />
          <Route path="sonuc" element={session && summary ? (
            <ResultView summary={summary} rules={rules} onRetryMissed={retryMissed} onFinish={goBack} />
          ) : <Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {notice && (
          <button onClick={() => setNotice(null)} role="status"
            className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md px-5 py-4 rounded-2xl bg-zinc-900 text-white font-bold text-sm text-left shadow-xl z-50">
            {notice}
          </button>
        )}
      </div>
    </AppContext.Provider>
  );
};

export default App;
