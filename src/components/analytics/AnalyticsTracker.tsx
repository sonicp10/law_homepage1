'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * 클라이언트 측 자동화(헤드리스) 브라우저 시그니처 탐지
 * - navigator.webdriver, PhantomJS, Playwright, Puppeteer, 화면 크기 0 등 감지
 */
function isAutomatedBrowser(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
  try {
    const nav = navigator as any;
    const win = window as any;
    if (nav.webdriver === true) return true;
    if (
      win.callPhantom ||
      win._phantom ||
      win.__nightmare ||
      win.__playwright ||
      win.__pw_manual ||
      win.__puppeteer_evaluation_script__ ||
      win.domAutomation ||
      win.domAutomationController
    ) {
      return true;
    }
    const ua = navigator.userAgent || '';
    if (/HeadlessChrome|PhantomJS|Playwright|Puppeteer|Selenium|AdsBot-Google|Googlebot|Yeti|Bingbot/i.test(ua)) {
      return true;
    }
    if (window.screen && (window.screen.width === 0 || window.screen.height === 0)) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export default function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // 1. 관리자 전용 페이지(/admin)는 통계에서 제외
    if (pathname.startsWith('/admin')) return;

    // 2. 자동화/헤드리스 브라우저 시그니처 감지 시 트래킹 호출 자체 생략 (무료 플랜 보호)
    if (isAutomatedBrowser()) return;

    if (typeof window !== 'undefined') {
      // 3. 로컬 스토리지의 관리자 플래그 체크
      if (
        localStorage.getItem('is_admin_session') === 'true' ||
        localStorage.getItem('exclude_from_analytics') === 'true'
      ) {
        return;
      }

      // 4. 브라우저 쿠키의 관리자 기기 제외 플래그 체크
      const cookies = document.cookie || '';
      if (
        cookies.includes('admin_device_excluded=true') ||
        cookies.includes('admin_session_v1')
      ) {
        return;
      }
    }

    const cleanPathname =
      (typeof window !== 'undefined' ? window.location.pathname : pathname)
        .trim()
        .replace(/\/+$/, '') || '/';

    // 5. 동일 세션(탭)에서 5분 이내 동일 페이지 중복 새로고침/재진입 시 중복 집계 방지
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const storageKey = `analytics_last_view_${cleanPathname}`;
        const lastViewedAt = Number(sessionStorage.getItem(storageKey) || '0');
        if (lastViewedAt && Date.now() - lastViewedAt < 5 * 60 * 1000) {
          return;
        }
      }
    } catch {}

    // 6. 1차 관문 — 인간 상호작용 지연 추적 (0ms 무상호작용 봇 원천 차단)
    //    - 최소 1.8초 체류 + 가시 상태(visible) + 1회 이상 미세 상호작용(스크롤·터치·마우스·키보드)
    //    - 또는 3.5초 이상 실제 화면을 보고 있는 정독 방문자만 트래킹 전송
    const mountedAt = Date.now();
    let hasInteracted = false;
    let sent = false;
    let minDwellReached = false;

    const sendTracking = async () => {
      if (sent) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      sent = true;

      try {
        if (typeof window !== 'undefined' && window.sessionStorage) {
          sessionStorage.setItem(`analytics_last_view_${cleanPathname}`, String(Date.now()));
        }

        const fullPath =
          typeof window !== 'undefined'
            ? window.location.pathname + window.location.search
            : pathname;

        await fetch('/api/analytics/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            path: fullPath,
            referrer: document.referrer || null,
            userAgent: navigator.userAgent,
            interaction: hasInteracted,
            dwellMs: Date.now() - mountedAt,
          }),
        });
      } catch (error) {
        console.error('Analytics tracking failed:', error);
      }
    };

    const onUserInteract = () => {
      hasInteracted = true;
      if (minDwellReached && !sent) {
        sendTracking();
      }
    };

    const interactEvents: Array<keyof WindowEventMap> = [
      'scroll',
      'pointermove',
      'touchstart',
      'keydown',
      'click',
    ];
    interactEvents.forEach((ev) =>
      window.addEventListener(ev, onUserInteract, { passive: true, once: true })
    );

    // 1.8초 경과 시 이미 상호작용이 있었다면 즉시 전송
    const minDwellTimer = setTimeout(() => {
      minDwellReached = true;
      if (hasInteracted && !sent) {
        sendTracking();
      }
    }, 1800);

    // 3.5초 경과 시 화면이 여전히 visible 상태인 정독 방문자 전송 (0~1초 이탈 봇은 자동 차단)
    const fallbackTimer = setTimeout(() => {
      if (!sent && document.visibilityState === 'visible') {
        sendTracking();
      }
    }, 3500);

    return () => {
      clearTimeout(minDwellTimer);
      clearTimeout(fallbackTimer);
      interactEvents.forEach((ev) => window.removeEventListener(ev, onUserInteract));
    };
  }, [pathname]);

  return null;
}
