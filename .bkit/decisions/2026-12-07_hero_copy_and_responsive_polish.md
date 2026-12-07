# 2026-12-07 의사결정 및 작업 기록: 메인 히어로 섹션 문구 개편 및 PC·모바일 반응형 타이포그래피 최적화

## 1. 작업 배경 및 목표
- 메인 히어로 섹션의 1번(메인 헤드라인) 및 2번(3개 안내 카드) 문구를 초기 상담의 심리적 부담을 낮추는 새 카피로 교체.
- 새 문구가 기존보다 길어진 점을 고려해 PC(1280px~1440px+)와 모바일(360px~430px) 모두에서 줄바꿈·여백·체크 아이콘 정렬·첫 화면(Above the Fold) 버튼 배치가 깨지지 않도록 반응형 최적화.

## 2. 주요 변경 내역
- `src/app/page.tsx`:
  - 1번 메인 헤드라인 4줄 원문 적용 (`'숨'`, `막히는 빚의 굴레,`, `All About 회생파산에서,`, `편안하게 진단부터 마무리까지...`) 및 반응형 폰트 크기(`text-[19px] min-[400px]:text-[22px] sm:text-3xl md:text-4xl lg:text-[2.65rem] xl:text-[2.95rem]`), `break-keep` 적용.
  - 2번 체크 아이콘 카드 3개 원문 적용 (`개인 회생·파산 전화, 방문 무료상담 가능.`, `전화, 방문 어려우시다면 카톡·문자·mail로 시작하세요.`, `연체 전·후 비용 부담 없이 까다롭게 자격 따져드립니다.`) 및 PC `max-w-[700px]`, `min-h-[56px]`, `items-start sm:items-center`, `shrink-0` 적용.
- `src/app/globals.css`:
  - 모바일(`max-width: 768px`) 전용 `.mobile-hero-trust-card`에 `align-items: flex-start`, `min-height: 44px`, `font-size: 13.5px`, `line-height: 1.42`, `word-break: keep-all` 적용 및 `.mobile-hero-check-icon` 상단 미세 정렬(`margin-top: 1px`, `flex-shrink: 0`).

## 3. 검증 상태
- `npx tsc --noEmit` 통과 (에러 0건)
- `npm run build` 통과 (Next.js 16.2.1 Turbopack, 62/62 라우트 빌드 성공)
