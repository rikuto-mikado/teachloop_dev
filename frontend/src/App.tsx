import { LazyMotion, MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { FeedbackProvider } from '@/components/ui/FeedbackProvider';
import { PageSpinner } from '@/components/PageSpinner';
import { LandingPage } from '@/features/landing/LandingPage';
import { NotFoundPage } from '@/features/landing/NotFoundPage';
import { commonCopy } from '@/lib/commonCopy';
import { useLang } from '@/lib/i18n';
import { AppBackdrop } from '@/components/AppBackdrop';
import { markBooted, releaseBootLoader } from '@/lib/boot';
import { DEV_GUIDE_PATH, GUIDE_PATH } from '@/features/guide/guideConfig';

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
// The public visual guide (`/guide`), linked from the landing footer.
const GuidePage = lazy(() =>
  import('./features/guide/GuidePage').then((m) => ({ default: m.GuidePage })),
);
// The developer & architecture guide (`/guide/dev`): its own chunk, never in the first load.
const DevGuidePage = lazy(() =>
  import('./features/guide/dev/DevGuidePage').then((m) => ({ default: m.DevGuidePage })),
);
// The animation engine is fetched in parallel with the first paint, not inside the entry
// chunk: it is ~17 KB gzipped that the landing page does not need to draw itself.
const motionFeatures = import('./lib/motionFeatures').then((m) => m.default);
const loadMotionFeatures = () => motionFeatures;

export function App() {
  // Subscribing here re-renders the whole tree when the language changes; every copy
  // object reads the active language at render time (lib/i18n.ts).
  const lang = useLang();
  // Layout effect: runs before the pages' own effects, which may refine the title.
  useLayoutEffect(() => {
    document.title = commonCopy.documentTitle;
  }, [lang]);
  // The first commit is on screen (or a route's PageSpinner has taken over the animation):
  // index.html's loader can go — at once, or after the first-visit splash (lib/boot.ts).
  // Layout effect, so it never shows for a frame on top of a page that is already there.
  useLayoutEffect(() => releaseBootLoader(window.location.pathname), []);
  // From here on, a loader is a route load of our own, not index.html's first paint.
  useEffect(markBooted, []);
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <AppBackdrop />
        <FeedbackProvider>
          <BrowserRouter>
            <Suspense fallback={<PageSpinner />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/join" element={<JoinPage />} />
                <Route path="/host/:roomCode" element={<HostPage />} />
                <Route path="/room/:roomCode" element={<StudentPage />} />
                <Route path={GUIDE_PATH} element={<GuidePage />} />
                <Route path={DEV_GUIDE_PATH} element={<DevGuidePage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </FeedbackProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
