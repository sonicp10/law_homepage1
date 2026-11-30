# 2026-11-30 의사결정 및 작업 기록: 모바일 UI/CRO 최적화, 칼럼 본문 양쪽 정렬, 관리자 A4 의뢰인 상담표 인쇄 시스템, 공지·상단띠배너·다중팝업 통합 관리 구현

## 1. 작업 배경 및 목표
1. **Google Ads 전환 추적 복구**: Google Ads 전환 액션의 `"잘못된 구성"` 경고를 해소하고, 1분 자가진단·상담신청·게시판 문의·전화 클릭 전환 및 향상된 전환(Enhanced Conversions)을 정밀하게 추적.
2. **모바일 UI/CRO 고도화 및 칼럼 탐색 시스템**: 모바일 화면의 플로팅 UI 겹침을 해소하고, `1분 자가진단`의 초기 개인정보 입력 허들을 마지막 3단계로 이동하며, 수백 개의 칼럼/성공사례를 빠르게 탐색할 수 있는 페이지네이션·정렬·카테고리 필터·컴팩트 리스트를 구현.
3. **PC·모바일 공통 칼럼 본문(HTML 삽입 글) 양쪽 정렬 통일**: 외부 HTML 인라인 스타일(`text-align: left`, `word-break: keep-all`)로 인해 우측 끝선이 들쭉날쭉하던 현상을 `.column-html-content` 전용 래퍼 CSS로 정규화.
4. **관리자 통합 A4 의뢰인 상담 접수표 인쇄 및 실무 기능 강화**: 전화·방문·게시판·빠른상담(리드) 4개 관리 페이지 모두에서 실무 체크리스트가 포함된 A4 규격 의뢰인 상담 접수표를 출력하고, 내부 메모·관할법원 자동 추천·CSV 다운로드·원클릭 전화번호 복사 기능을 탑재.
5. **공지·이벤트·상단 띠배너·다중 팝업 통합 관리 시스템**: 관리자 페이지에서 공지사항과 상단 띠배너, 메인 다중 팝업을 통합 관리하고 프론트엔드(PC·모바일)에 연동.

---

## 2. 주요 구현 및 의사결정 내역

### ① Google Ads 전환 추적 및 향상된 전환(Enhanced Conversions) (`502b900`, `1c83766`, `e671145`)
- `src/components/GoogleAdsTag.tsx`:
  - `gtag('set', 'linker', { accept_incoming: true })` 및 `allow_enhanced_conversions: true` 활성화.
  - 한국 전화번호(`010-xxxx-xxxx`)를 E.164 포맷(`+8210xxxxxxxx`)으로 정규화하여 `gtag('set', 'user_data', { phone_number })`로 전달.
  - 폼 제출 완료 시 `conversion` 이벤트와 `generate_lead` 이벤트를 이중 발화하고, 전화 연결 클릭용 `reportGoogleAdsPhoneClick()` 헬퍼를 추가.
- `src/app/qna/board/write/page.tsx`: 게시판 상담 작성 완료 시에도 Google Ads 전환(`value: 25000`)이 누락 없이 발화되도록 연동.

### ② 모바일 UI/CRO 최적화, 히어로 문구 통일, 칼럼 페이지네이션 (`138fad7`, `6418da8`, `0b9b446`)
- **모바일 상단 고정 4열 Quick-Nav (`src/components/Header.tsx`)**:
  - 모바일 헤더 하단에 `개인회생 | 개인파산 | 성공사례 | 1분 진단` 1줄 4열 바를 고정하고, 모바일 드로어 메뉴에 `z-[200]` 및 하단 여백(`pb-[100px]`) 적용.
- **플로팅 UI 충돌 제거 및 하단 2열 스티키 바 (`src/components/QuickBar.tsx`, `src/components/Footer.tsx`)**:
  - 모바일(`@media (max-width: 768px)`)에서 좌측 다크 폴더 버튼 숨김, 우측 카톡/TOP 버튼을 `40x40px` (`right: 10px, bottom: 84px`)로 축소 및 입력창 포커스 시 자동 숨김.
  - 모바일 하단 고정 바를 `[📞 전화 상담 연결 02-6405-6363]` + `[📊 1분 자가진단]` 2열 구조로 개편하고 푸터 하단 여백(`110px`) 확보.
- **`1분 자가진단` 단계 순서 역전 (`src/app/qna/diagnosis/page.tsx`)**:
  - `1단계 (가벼운 채무·직업 원터치 선택)` -> `2단계 (소득·재산·연체 현황)` -> `3단계 (성함·연락처·거주지역·개인정보 동의 + "🔒 100% 비밀보장 · 상담 외 영업 연락 절대 없음" 안심 배지)` 순서로 개편하여 초기 이탈률 최소화.
- **PC·모바일 히어로 3대 핵심 문구 통일 (`src/app/page.tsx`)**:
  - `✔ 수임료 초기 부담 없이 신청 가능.`, `✔ 독촉·압류 중단 절차 신속 진행.`, `✔ 가족·직장 비밀보장 비대면 상담` 문구를 PC와 모바일 모두 동일하게 노출.
- **칼럼/성공사례 페이지네이션 및 정렬·필터 (`src/components/PostsPageClient.tsx`, `src/components/PostList.tsx`, `src/components/Pagination.tsx`)**:
  - 페이지당 6개 노출 + `< 1 2 3 4 5 >` 페이지네이션 및 `#post-list-top` 스무스 스크롤 이동.
  - 인라인 후킹 배너를 페이지당 최대 2회(2번째 글 하단, 6번째 글 하단)로 제한.
  - `📌 필독` 상단 고정 우선 노출, `[최신순] / [인기순(조회수순)]` 정렬 토글, 6개 핵심 해시태그 필터 칩, 모바일 `84x84px` 정사각형 썸네일 컴팩트 카드 적용.

### ③ PC·모바일 공통 칼럼 본문 양쪽 정렬 정규화 (`7bac63b`)
- `src/components/PostDetailClient.tsx` 및 `src/app/globals.css`:
  - 칼럼 상세 본문을 `.column-html-content`로 감싸고, 미디어 쿼리 바깥(PC·모바일 공통)에서 `text-align: justify !important; text-justify: inter-character; word-break: break-all !important; line-height: 1.8 !important;`를 강제 적용.
  - 우측/중앙 정렬 서명(`text-align: right/center`) 및 표 헤더(`th`)는 예외 규칙으로 보존하고, 모바일 가로 스크롤 방지(`max-width: 100%; overflow-x: auto`) 처리.

### ④ 관리자 통합 A4 의뢰인 상담 접수표 인쇄 및 실무 편의 기능 (`8621161`, `9f19e22`, `17fe13d`)
- **DB 스키마 확장 (`prisma/schema.prisma`)**:
  - `Lead`, `Consultation`, `BoardQna` 모델에 `adminMemo` 컬럼 추가, `Post` 모델에 `isPinned` 컬럼 추가.
- **관할법원 자동 매핑 및 유틸 (`src/lib/adminUtils.ts`)**:
  - 의뢰인 거주지역 기준 회생법원/지방법원 자동 매핑(`resolveJurisdictionCourt`), 접수경로·상태 한글 표준화(`formatSourceLabel`, `formatStatusLabel`).
- **A4 의뢰인 상담 접수표 (`src/components/admin/ConsultationPrintSheet.tsx`)**:
  - 전화/방문(`/admin/consultations`), 게시판(`/admin/board`), 빠른상담(`/admin/leads`) 4개 영역 모두에서 목록 프린터 아이콘 및 상세 모달 `[상담표 인쇄]` 버튼 지원.
  - `[Ⅰ. 기본 인적 및 접수 사항]` 및 `[Ⅱ. 자가진단 및 채무·소득 세부 내역]`의 `01`, `02`, `03` 모든 테이블에 `<colgroup>` (`18% / 32% / 18% / 32%`)을 강제 적용해 세로 구분선을 100% 일직선 정렬.
  - 미입력 항목은 수기 체크용 `.print-chk-item`(`display: inline-block; white-space: nowrap`) 및 밑줄 기입란으로 렌더링하여 체크박스와 텍스트 분리를 방지.
  - `[Ⅲ. 관리자 상담 기록 및 실무 검토 의견]` 수기 메모 줄을 6줄(`height: 24px`)로 확장하고, 긴 내부 메모도 잘리지 않도록 다중 페이지 자동 분할(`height: auto; overflow: visible; break-inside: auto/avoid`) 지원.

### ⑤ 공지·이벤트·상단 띠배너·다중 팝업 통합 관리 시스템 (`c48ff27`, `f239109`, `78113eb`, `bf661be`)
- **DB 및 API (`Notice` 모델, `/api/notices`, `/api/notices/[id]`)**:
  - 카테고리(`공지`, `행사·안내`, `법원소식`, `휴무안내`), 상단 고정(`isPinned`), 상단 띠배너(`showAsTopBanner`, `topBannerText`, `topBannerLink`), 메인 팝업(`showAsPopup`, `popupImageUrl`, `popupButtonText`, `popupTargetUrl`), 노출 기간(`startDate`, `endDate`), 공개 상태(`isPublished`) 지원.
  - KST(한국 표준시) 기준 날짜(`YYYY-MM-DD`) 전체 비교를 통해 당일(`startDate === endDate`) 설정된 공지도 `23:59:59 KST`까지 정상 노출되도록 보정.
- **프론트엔드 노출 컴포넌트**:
  - `src/components/TopNoticeBar.tsx`: 최상단 1줄 슬림 바(PC `40px`, 모바일 `36px`, 골드 포인트, 4초 롤링, 활성 배너 ID 조합별 `sessionStorage` 닫기 관리).
  - `src/components/MainNoticePopup.tsx`: 메인(`/`) 접속 시 활성 팝업 전체 배열을 `< 1 / N >` 캐러셀 및 모바일 터치 스와이프로 탐색 가능하며, 개별/전체 `[오늘 하루 보지 않기]`(`localStorage` 24시간) 지원.
  - `/notices` 및 `/notices/[id]`: 사용자용 공지·소식 게시판 및 상세 페이지 구현 (`팝업 전용` 공지가 `/notices/[id]`로 잘못 연결된 경우 `/`로 스마트 폴백).

---

## 3. 검증 및 배포 상태
- `npx tsc --noEmit` 타입스크립트 무결성 검증 통과 (에러 0건).
- 모든 변경 사항 GitHub `origin/main` 브랜치 커밋 및 푸시 완료.
