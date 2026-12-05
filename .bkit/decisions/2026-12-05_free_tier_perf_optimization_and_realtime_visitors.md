# 2026-12-05 의사결정 및 작업 기록: 무료 플랜 유지 3대 성능 최적화 및 관리자 실시간 접속자 관제(Supabase Realtime Presence) 구축

## 1. 작업 배경 및 목표
- **Vercel Hobby(무료) + Supabase Free(무료)** 환경에서 동시 접속 수용력을 대폭 확장(일반 동시 접속 150~300명 → 1,000~2,000명+, 순간 1초 클릭 20~35명 → 200~500명+, 상담 동시 제출 5~10명 → 30~50명)하고,
- 무료 플랜 DB 용량(500MB) 및 Vercel 함수 호출 한도에 전혀 부담을 주지 않는 **관리자 실시간 접속자 관제 기능**을 구축.

## 2. 주요 구현 내역

### 작업 A: 무료 플랜 유지 3대 코드 최적화
1. **API 중복 호출 제거 · Vercel Edge CDN 캐시 · DB 레벨 정렬/페이징**:
   - `src/components/NoticeChannelsContext.tsx` 신설 및 `PublicLayoutWrapper`, `TopNoticeBar`, `MainNoticePopup` 연동으로 `/api/notices?mode=active_channels` 중복 호출(2회 → 1회) 제거.
   - `src/app/api/notices/route.ts` 및 `src/app/api/posts/route.ts` 공개 조회 경로에서 `cookies()` 호출을 분리하고 `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` 헤더 적용 (관리자 조회는 `no-store` 유지).
   - `src/app/api/posts/route.ts` 공개 일반 목록에 Prisma DB 레벨 `orderBy`, `skip`, `take` + `count` Fast-Path 적용.
   - `src/components/LandingPostSection.tsx`, `src/components/PostsPageClient.tsx` 공개 캐시 호환 파라미터(`published=true&publicView=true`) 통일.
2. **상담·자가진단 Gmail SMTP 비동기 처리 (`after()`)**:
   - `src/app/api/leads/route.ts`, `src/app/api/consultations/route.ts`, `src/app/api/board-qna/route.ts`에 Next.js 16 `after()` 적용.
   - DB 저장 즉시 사용자에게 0.2초대 성공 응답을 반환하고, 응답 이후 서버리스 백그라운드에서 `sendAdminNotification`을 `try-catch`로 안전하게 완료.
3. **DB 복합 인덱스 6종 추가 및 운영 DB 반영**:
   - `prisma/schema.prisma`의 `Post`(2종), `Notice`(2종), `Analytics`(2종)에 복합 인덱스 추가 및 Supabase PostgreSQL 운영 DB에 `CREATE INDEX IF NOT EXISTS`로 무중단 생성 완료.

### 작업 B: 관리자 대시보드 실시간 접속자 확인 (Supabase Realtime Presence)
- `src/lib/supabaseClient.ts`: 브라우저 전용 경량 싱글톤 Supabase 클라이언트.
- `src/lib/realtimePresence.ts`: 채널 상수(`wooriro_live_visitors_v1`), 한글 페이지명 매핑, 관리자 제외 인원 집계 유틸.
- `src/components/analytics/RealtimePresenceTracker.tsx` & `src/app/layout.tsx`: 일반 방문자 전용 Presence 추적기 탑재 (`/admin` 경로 및 관리자 쿠키·스토리지 자동 제외, DB 쓰기 0건·Vercel API 호출 0건).
- `src/components/admin/LiveVisitorsCard.tsx` & `src/app/admin/page.tsx`: 관리자 대시보드 상단에 `LIVE` 실시간 접속자 수, 페이지별 열람 인원 요약, 마지막 갱신 시각 및 수동 새로고침 버튼이 포함된 관제 카드 배치.

## 3. 검증 상태
- `npx prisma validate`: 통과
- `npx tsc --noEmit`: 통과 (에러 0건)
- `npm run build`: 통과 (Next.js 16.2.1 Turbopack, 62/62 라우트 빌드 성공)
- Supabase 운영 DB 6개 복합 인덱스 생성 완료.
