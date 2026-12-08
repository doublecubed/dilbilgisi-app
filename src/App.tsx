import React from 'react';
import { Routes, Route, Navigate, useNavigate, useParams } from 'react-router';
import { PageHeader, Screen, BackButton } from './components/ui';

/** Back one screen; home when the app was opened directly on this screen. */
export const useGoBack = () => {
  const navigate = useNavigate();
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate('/', { replace: true });
  };
};

const Placeholder: React.FC<{ title: string }> = ({ title }) => {
  const goBack = useGoBack();
  const params = useParams();
  return (
    <Screen>
      <PageHeader kicker={Object.values(params).join(' · ') || 'Dilbilgisi'} title={title}>
        <BackButton onClick={goBack} />
      </PageHeader>
      <p className="text-muted">Yapım aşamasında.</p>
    </Screen>
  );
};

const App: React.FC = () => (
  <div className="min-h-dvh max-w-2xl mx-auto relative flex flex-col bg-background-light">
    <Routes>
      <Route index element={<Placeholder title="Konular" />} />
      <Route path="konu/:topicId" element={<Placeholder title="Konu" />} />
      <Route path="konu/:topicId/kurallar" element={<Placeholder title="Kurallar" />} />
      <Route path="konu/:topicId/kural/:ruleId" element={<Placeholder title="Kural" />} />
      <Route path="konu/:topicId/ilerleme" element={<Placeholder title="İlerleme" />} />
      <Route path="oturum" element={<Navigate to="/" replace />} />
      <Route path="sonuc" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </div>
);

export default App;
