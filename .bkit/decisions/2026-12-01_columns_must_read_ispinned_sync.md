# 2026-12-01 의사결정 및 작업 기록: About 개인회생·개인파산 '필독' 배지 및 상단 고정 로직 정밀 동기화

## 1. 문제 현상
- 관리자 페이지(`/admin/columns`)에서 `About 개인회생` 및 `About 개인파산` 칼럼의 `필독(상단고정)` 설정이 모두 `일반`(`isPinned: false`)으로 되어 있음에도 불구하고, 프론트엔드 PC(`📌 필독`) 및 모바일(`필독`) 화면에서 1페이지 첫 번째 글에 `필독` 배지가 강제 노출되는 버그 발생.

## 2. 원인 분석 및 수정 내역 (`52bfd06`)
1. **프론트엔드 강제 `필독` 폴백 제거 ([src/components/PostsPageClient.tsx](file:///d:/Vibe_Coding/law_homepage1/src/components/PostsPageClient.tsx))**
   - 기존 `Boolean(post.isPinned) || (page === 1 && idx === 0 && !search && selectedChip === '전체')` 조건을 제거하고, 오직 DB의 `Boolean(post.isPinned)`가 `true`인 경우에만 `필독` 배지를 렌더링하도록 수정.
   - `GET /api/posts` 요청 시 `published=true`, `publicView=true` 및 `{ cache: 'no-store' }`를 명시하여 관리자 토글 직후에도 브라우저 캐시 없이 즉시 최신 상태를 반영.
2. **API 키워드 기반 `필독` 오판 제거 및 `publicView` 정렬 일원화 ([src/app/api/posts/route.ts](file:///d:/Vibe_Coding/law_homepage1/src/app/api/posts/route.ts))**
   - 제목이나 태그에 `'필독'`, `'대표'`, `'고정'` 단어가 포함되면 DB `isPinned` 값과 무관하게 `isPinned: true`로 덮어씌우던 구 `checkIsPinned` 헬퍼를 완전 제거.
   - `publicView=true` 또는 비관리자 조회 시 동일하게 `isPinned` 상단 고정 정렬을 적용하고, 프론트엔드 조회 시 관리자용 Analytics 통계 풀스캔(`if (isAdmin && !publicView)`)을 생략하여 응답 속도 개선.
   - `POST /api/posts` 글 작성 API에서도 `isPinned: Boolean(isPinned)` 저장을 지원하도록 보강.

## 3. 검증 및 배포 상태
- `npx tsc --noEmit` 타입스크립트 무결성 검증 통과 (에러 0건).
- GitHub `origin/main` 브랜치 커밋 및 푸시 완료.
