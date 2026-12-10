# 2026-12-10 오후 의사결정 및 작업 기록: 3중 봇(Bot) 선별 탐지·통계 정제·악성 스크래퍼 차단 아키텍처 구현

## 1. 작업 배경
- 2026-12-10 17:00에 모바일 Android/Chrome 위장 부정클릭 봇으로 추정되는 305건(95.9%, 전환율 0%)이 집중 유입되어 통계 왜곡 및 무료 플랜(Supabase Free 500MB / Vercel Hobby) 리소스 소진 위험 확인.
- **2-Tier 분리 전략**:
  1. `AdsBot-Google`, `Googlebot`, `Yeti`, `Bingbot` 등 공식 검색·광고 심사 봇은 절대 차단(403/429)하지 않고 200 OK 허용하되, 통계 및 DB 저장에서만 100% 무시.
  2. 위장 헤드리스 봇·0초 무상호작용 접속·반복 폭주 IP는 통계에서 제외하고, 명백한 비브라우저 악성 스크래퍼만 선별 403 차단 + 구글 애즈 'IP 제외' 등록용 `/24` 대역 채증 요약 제공.

## 2. 구현 내역
- `src/lib/bot-detector.ts` (신규): 2-Tier 트래픽 분류기(`isAllowedSearchOrAdBot`, `isMaliciousScraper`, `classifyTraffic`), `/24` 서브넷 추출(`toSubnet24`), 경량 인메모리 슬라이딩 윈도우 Rate-Limiter.
- `src/proxy.ts` (신규): Next.js 16 공식 Edge Proxy. 공식 검색·광고 봇 200 OK 최우선 허용, 악성 스크래퍼 403 선별 차단, `/api/analytics/track` 1분 20회 초과 429 제한.
- `src/components/analytics/AnalyticsTracker.tsx`: 1차 관문 — `webdriver`/헤드리스 탐지 시 API 호출 생략, `visible` + 1.8초 체류·미세 상호작용(또는 3.5초 정독) 지연 전송.
- `src/app/api/analytics/track/route.ts`: 2차 관문 — 공식 봇·헤드리스·0초 무상호작용·1분 15회 초과 IP를 DB 저장 없이 `{ ok: true, ignored: true }`로 즉시 무시.
- `src/app/api/admin/analytics/stats/route.ts` & `src/app/admin/statistics/page.tsx`: 3차 관문 — `정상 방문자만 보기 / 봇·의심 포함 보기` 토글, 1시간 50건↑ 급증 경보(`spikeAlerts`), 구글 애즈 IP 제외용 `/24` 대역 원클릭 복사 패널 추가.

## 3. 검증 상태
- `npx tsc --noEmit` 통과 (에러 0건)
- `npm run build` 통과 (Next.js 16.2.1 Turbopack, `ƒ Proxy (Middleware)` 포함 62/62 라우트 성공)
- `AdsBot-Google` / `AdsBot-Google-Mobile` / `Googlebot` / `Yeti` / `python-requests` / `HeadlessChrome` / 일반 Android 사용자 7종 시뮬레이션 테스트 통과.
