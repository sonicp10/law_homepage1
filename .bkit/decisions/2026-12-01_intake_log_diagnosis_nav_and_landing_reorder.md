# 2026-12-01 오후 의사결정 및 작업 기록: 실무 상담일지 인쇄 전면 개편, 1분 자가진단 확장 연동, About 우선 네비게이션 및 메인 섹션 순서 조정

## 1. 작업 배경 및 목표
1. **인쇄용 의뢰인 상담 접수표 개편 (`fbf6f3e`)**: 사무소 실무 `상담일지` 순서(1. 직업 → 2. 결혼 → 3. 재산사항 → 4. 채무 → 5. 기타사항 → 6. 과거경력 → 7. 개인파산 주의할 3가지 / 동사무소 발급 서류 안내 → 8. 관리자 상담 기록 및 수기 메모)에 맞춰 전면 재구성.
2. **1분 자가진단 세부 항목 확장 및 DB 자동 연동 (`190eb8f`)**: 3단계 원터치 UX와 Google Ads 전환 이벤트(`reportGoogleAdsConversion`)를 유지하면서 혼인 여부·부양가족·보유 자산·채무 유형·과거 이력·특수 해당 사항·추가 문의를 수집해 `Lead.extraInfo` JSON 컬럼에 저장하고, 관리자 상세 모달 및 A4 상담표 1~6번 체크박스에 자동 연동.
3. **개인회생·개인파산 카테고리 우선 페이지 변경 (`69dbfcf`)**: PC·모바일 모든 경로에서 `개인회생` / `개인파산` 클릭 시 `About 개인회생`(`/rehab/posts`) / `About 개인파산`(`/bankruptcy/posts`)이 최우선 노출되도록 통일.
4. **메인 랜딩 페이지 섹션 순서 최종 조정 (`60a669f`)**: PC·모바일 동일한 DOM 순서로 `히어로 → About 개인회생 → About 개인파산 → 성공사례 → 실시간 상담신청 → 빠른 상담 신청 → 군청색 실적 띠 → 푸터` 배치 완료.

## 2. 주요 변경 파일
- `src/components/admin/ConsultationPrintSheet.tsx`, `src/app/globals.css`: 사무소 상담일지 1~8번 A4 인쇄 양식 및 `.print-ref-grid`, `.print-chk-item`, 다중 페이지 메모 분할 적용.
- `src/app/qna/diagnosis/page.tsx`, `src/app/api/leads/route.ts`, `src/app/admin/leads/page.tsx`, `src/lib/adminUtils.ts`: 1분 자가진단 3단계 항목 확장(`DIAGNOSIS_V3`), Zod `extraInfoSchema` 검증, 관리자 상세 모달 및 인쇄 시트 자동 체크(`[✓]`) 연동.
- `src/components/Header.tsx`, `src/app/rehab/page.tsx`, `src/app/rehab/layout.tsx`, `src/app/bankruptcy/page.tsx`, `src/app/bankruptcy/layout.tsx`: `About 개인회생` / `About 개인파산` 기본 랜딩 및 탭 1순위 정렬.
- `src/app/page.tsx`, `src/components/RequestSection.tsx`, `src/components/TrustStatsBar.tsx`: 군청색 실적 띠 푸터 바로 위 배치 및 `#Request` 스크롤 마진(`scroll-mt-24`) 보정.

## 3. 검증 상태
- `npx tsc --noEmit` 타입 검증 통과 (에러 0건).
- 4개 기능 커밋(`fbf6f3e`, `190eb8f`, `69dbfcf`, `60a669f`) 로컬 및 `origin/main` 반영 완료.
