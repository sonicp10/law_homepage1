/**
 * 관리자 페이지 공통 유틸리티
 * - 유입 경로 영문 코드 -> 한글 라벨 변환
 * - 상태값 한글 변환
 */

const SOURCE_LABEL_MAP: Record<string, string> = {
  DIAGNOSIS_V3: '1분 자가진단',
  DIAGNOSIS_V2: '1분 자가진단',
  DIAGNOSIS_V1: '1분 자가진단',
  DIAGNOSIS: '1분 자가진단',
  LANDING_SECTION_FORM: '메인 빠른상담',
  LANDING_BOTTOM_FORM: '하단 빠른상담',
  HERO_QUICK_FORM: '메인 히어로 빠른상담',
  DRAGGABLE_PREMIUM_WIDGET_STEP: '플로팅 실시간상담',
  FLOATING_WIDGET: '플로팅 실시간상담',
  PHONE_CONSULT: '실시간 전화상담',
  VISIT_CONSULT: '방문 상담 예약',
  BOARD_QNA: '1:1 게시판 상담',
  UNKNOWN: '일반 온라인 접수',
};

export function formatSourceLabel(code?: string | null): string {
  if (!code) return '일반 온라인 접수';
  const trimmed = code.trim();
  if (!trimmed) return '일반 온라인 접수';
  const upper = trimmed.toUpperCase();
  if (SOURCE_LABEL_MAP[upper]) {
    return SOURCE_LABEL_MAP[upper];
  }
  return trimmed;
}

export const ADMIN_STATUS_LABEL: Record<string, string> = {
  PENDING: '대기중',
  CONTACTED: '연락완료',
  IN_PROGRESS: '진행중',
  COMPLETED: '완료',
  CANCELLED: '취소',
  ANSWERED: '답변완료',
};

export function formatStatusLabel(status?: string | null): string {
  if (!status) return '대기중';
  return ADMIN_STATUS_LABEL[status] || status;
}

const COURT_JURISDICTION_MAP: Record<string, string> = {
  '서울': '서울(서울회생법원)',
  '경기': '경기(수원회생법원·의정부지방법원)',
  '인천': '인천(인천지방법원)',
  '부산': '부산(부산회생법원)',
  '대구': '대구(대구지방법원)',
  '대전': '대전(대전지방법원)',
  '광주': '광주(광주지방법원)',
  '울산': '울산(부산회생법원/울산지방법원)',
  '세종': '세종(대전지방법원)',
  '강원': '강원(춘천지방법원)',
  '충북': '충북(청주지방법원)',
  '충남': '충남(대전지방법원)',
  '전북': '전북(전주지방법원)',
  '전남': '전남(광주지방법원)',
  '경북': '경북(대구지방법원)',
  '경남': '경남(부산회생법원/창원지방법원)',
  '제주': '제주(제주지방법원)',
};

export function resolveJurisdictionCourt(location?: string | null): string {
  if (!location || !location.trim()) {
    return '관할: (                    법원)';
  }
  const clean = location.trim();
  for (const [key, court] of Object.entries(COURT_JURISDICTION_MAP)) {
    if (clean.includes(key)) {
      return `관할: ${court}`;
    }
  }
  return `관할: ${clean} (              법원)`;
}
