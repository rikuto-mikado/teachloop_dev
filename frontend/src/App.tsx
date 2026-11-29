import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { FeedbackProvider } from '@/components/ui/FeedbackProvider';
import { PageSpinner } from '@/components/PageSpinner';
import { LandingPage } from '@/features/landing/LandingPage';
import { NotFoundPage } from '@/features/landing/NotFoundPage';

// Route-level code splitting keeps the first load small (CLAUDE.md §8.6).
const JoinPage = lazy(() =>
  import('./features/join/JoinPage').then((m) => ({ default: m.JoinPage })),
);
const HostPage = lazy(() =>
  import('./features/host/HostPage').then((m) => ({ default: m.HostPage })),
);
const StudentPage = lazy(() =>
  import('./features/student/StudentPage').then((m) => ({ default: m.StudentPage })),
);

export function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <FeedbackProvider>
          <BrowserRouter>
            <Suspense fallback={<PageSpinner />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/join" element={<JoinPage />} />
                <Route path="/host/:roomCode" element={<HostPage />} />
                <Route path="/room/:roomCode" element={<StudentPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </FeedbackProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
