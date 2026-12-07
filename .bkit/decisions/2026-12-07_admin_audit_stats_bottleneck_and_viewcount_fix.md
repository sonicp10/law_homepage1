# 2026-12-07 의사결정 및 작업 기록: 관리자 11개 전 메뉴 정밀 감사, 방문 통계 500 타임아웃 해소, 성공사례 조회수 동기화 및 무료 티어 폴링 최적화

## 1. 장애 및 병목 원인
1. **방문 통계 30일/다기간 조회 간헐적 500 오류**: `pg.Pool({ max: 2, connectionTimeoutMillis: 2000 })` 환경에서 `GET /api/admin/analytics/stats`가 `Promise.all`로 8개 쿼리(무제한 `Analytics` 전체 스캔 2건 포함)를 동시 발사해 커넥션 2초 타임아웃 발생.
2. **NULL IP 방문자 통계 누락**: `ip: { notIn: excludedIps }` 조건이 PostgreSQL 3-value logic에서 `ip IS NULL` 행을 제외.
3. **성공사례 관리 조회수 `0` 불일치**: `POST /api/analytics/track`이 방문 로그만 저장하고 `Post.viewCount`를 동기화하지 않음.
4. **무료 티어 백그라운드 폴링 낭비**: 대시보드·리드·전화/방문·게시판 4개 페이지가 비활성 탭에서도 10초마다 계속 폴링.

## 2. 적용된 패치 내역
- `src/lib/prisma.ts`: `max: 5`, `connectionTimeoutMillis: 10000`으로 커넥션 풀 안정화.
- `src/app/api/admin/analytics/stats/route.ts`: 30초 인메모리 캐시(`?force=true` 무효화), `OR: [{ ip: null }, { ip: { notIn: excludedIps } }]`, `take: 15000` 상한, `Promise.allSettled` 부분 성공 격리(`partialWarning`), `Cache-Control: private, max-age=15, stale-while-revalidate=45`.
- `src/app/api/admin/stats/route.ts`: 캐시 15초 상향 및 `ip IS NULL` 누락 보정.
- `src/app/api/analytics/track/route.ts`: 상세 게시글 방문 시 Next.js 16 `after()`로 `Post.viewCount` 자동 동기화.
- `src/app/api/posts/route.ts`: 관리자 조회 `Analytics` 스캔 `take: 5000` 안전 상한 추가.
- `src/app/admin/statistics/page.tsx`: 2회 지수 백오프(1s→2s) 자동 재시도, `401/403` 세션 만료 vs `500` 지연 에러 분리, `partialWarning` 배너.
- `src/app/admin/page.tsx`, `leads/page.tsx`, `consultations/page.tsx`, `board/page.tsx`: `document.visibilityState === 'visible'` 활성 탭 한정 30초 폴링으로 전환.
- `prisma/schema.prisma` 및 운영 Supabase DB: `Analytics(ip, createdAt)`, `Lead`, `Consultation`, `BoardQna` 복합 인덱스 7종 무중단 생성 완료.

## 3. 검증 상태
- `npx tsc --noEmit` 통과 (에러 0건)
- `npm run build` 통과 (Next.js 16.2.1 Turbopack, 62/62 라우트 빌드 성공)
