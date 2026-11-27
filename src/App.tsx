// @ai-factory:wiring-first — 스캐폴드가 설계(SPEC 화면 표·패킷 목록)로부터 결정론으로 깐 라우트 골격이다.
// 진입점(App.tsx) 패킷: 처음부터 다시 쓰지 마라 — SPEC과 경로를 대조·보완하고, 전역 Provider(광고/결제 SDK·앱 상태)를
//   <Routes>를 감싸는 자리에 끼워라. 라우트 경로는 지우지 말고 고쳐라(화면 파일은 이 경로로 navigate한다).
// 화면 패킷: 이 파일을 건드리지 마라 — 자기 페이지 파일(자리 페이지)만 통째로 교체한다.
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Result from './pages/Result';
import Calendar from './pages/Calendar';
import { PlansProvider } from './state/PlansContext';
import { CalendarDays, Home as HomeIcon } from 'lucide-react';
import { FloatingTabBar, type TabItem } from './components/FloatingTabBar';

// Dev-only TDS Gallery route — `import.meta.env.DEV` is statically replaced
// (true in dev, false in prod) so the entire import + Route is tree-shaken
// from production builds. Verify with: `grep -r "TdsGallery" dist/` → empty.
const DevTdsGallery = import.meta.env.DEV
  ? lazy(() => import('./pages/__TdsGallery'))
  : null;

const CALENDAR_PATH = '/calendar';

/** 하단 탭 높이(FloatingTabBar: 위아래 6px + 버튼 44px + 테두리 1px) + 기기 safe area */
const TAB_BAR_HEIGHT = 'calc(68px + var(--toss-safe-area-bottom, 0px))';

/**
 * @AI:NOTE 활성 탭 판정 — '/calendar'만 '계획', 그 외('/'·'/result')는 '홈'.
 * FloatingTabBar는 pathname === item.path로 활성을 고르므로, 결과 화면에서는 홈 탭의
 * path를 현재 경로로 맞춰 '홈'이 활성으로 보이게 한다(활성 탭을 다시 누르면 이동하지 않는다).
 */
function tabItems(pathname: string): TabItem[] {
  const onCalendar = pathname === CALENDAR_PATH;
  const homePath = !onCalendar && pathname === '/result' ? '/result' : '/';
  return [
    { label: '홈', path: homePath, icon: <HomeIcon size={22} aria-hidden /> },
    { label: '계획', path: CALENDAR_PATH, icon: <CalendarDays size={22} aria-hidden /> },
  ];
}

export default function App() {
  const { pathname } = useLocation();

  return (
    // @ai-factory:providers — 전역 Provider는 <Routes>를 감싸는 이 자리에 둔다(main.tsx는 @AI:ANCHOR, 수정 금지).
    <PlansProvider>
      {/*
        @AI:NOTE 화면의 SubmitFooter(position: fixed; bottom: 0)가 하단 탭에 가리지 않도록,
        라우트 영역을 탭 높이만큼 줄인 상자 안에 두고 transform으로 fixed 요소의 기준을 이 상자로 바꾼다.
        스크롤은 안쪽 상자가 맡는다 → 하단 CTA는 탭 바로 위에 고정된다.
      */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: TAB_BAR_HEIGHT,
          transform: 'translateZ(0)',
          backgroundColor: 'var(--adaptiveBackground)',
        }}
      >
        <div style={{ height: '100%', overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/result" element={<Result />} />
            <Route path={CALENDAR_PATH} element={<Calendar />} />
            {DevTdsGallery && (
              <Route
                path="/__tds-gallery"
                element={
                  <Suspense fallback={null}>
                    <DevTdsGallery />
                  </Suspense>
                }
              />
            )}
            {/* 미정의 경로 → 홈. NotFound 화면이 설계에 생기면 이 줄을 그 화면으로 바꿔라. */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
      <FloatingTabBar items={tabItems(pathname)} />
    </PlansProvider>
  );
}
