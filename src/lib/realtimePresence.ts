export const LIVE_VISITORS_CHANNEL = 'wooriro_live_visitors_v1';

export interface VisitorPresencePayload {
  role: 'visitor';
  path: string;
  updatedAt: number;
}

export interface LivePageBreakdown {
  label: string;
  count: number;
}

export interface LiveVisitorsSummary {
  totalVisitors: number;
  pageBreakdown: LivePageBreakdown[];
}

/**
 * 방문자 경로를 관리자 대시보드용 친절한 한글 페이지명으로 변환
 */
export function getPresencePageLabel(rawPath?: string | null): string {
  const path = (rawPath || '/').split('?')[0].replace(/\/+$/, '') || '/';

  if (path === '/') return '메인 홈';
  if (path.startsWith('/qna/diagnosis')) return '1분 자가진단';
  if (path.startsWith('/qna/phone')) return '전화 상담';
  if (path.startsWith('/qna/visit')) return '방문 상담';
  if (path.startsWith('/qna/board')) return '게시판 상담';
  if (path.startsWith('/rehab/posts')) return 'About 개인회생';
  if (path.startsWith('/rehab/step')) return '개인회생 절차';
  if (path.startsWith('/rehab/ask')) return '개인회생 FAQ';
  if (path.startsWith('/rehab')) return '개인회생';
  if (path.startsWith('/bankruptcy/posts')) return 'About 개인파산';
  if (path.startsWith('/bankruptcy/step')) return '개인파산 절차';
  if (path.startsWith('/bankruptcy/ask')) return '개인파산 FAQ';
  if (path.startsWith('/bankruptcy')) return '개인파산';
  if (path.startsWith('/s_story/review')) return '의뢰인 후기';
  if (path.startsWith('/s_story')) return '성공사례';
  if (path.startsWith('/notices')) return '공지사항';
  if (path.startsWith('/intro')) return '사무소 소개';
  return '기타 페이지';
}

/**
 * 브라우저 탭별 익명 세션 키 생성/재사용 (페이지 이동 시 중복 집계 방지)
 */
export function getOrCreateVisitorSessionKey(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const key = 'wooriro_live_presence_key';
    let existing = sessionStorage.getItem(key);
    if (!existing) {
      existing = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

/**
 * Supabase Presence state 객체를 파싱하여 관리자 제외 실시간 접속자 수 및 페이지별 인원 집계
 */
export function summarizePresenceState(
  presenceState: Record<string, Array<Record<string, any>>>
): LiveVisitorsSummary {
  const pageCountMap = new Map<string, number>();
  let totalVisitors = 0;

  for (const key of Object.keys(presenceState)) {
    const metas = presenceState[key];
    if (!Array.isArray(metas) || metas.length === 0) continue;

    // 동일 세션 키의 가장 최신 메타데이터 사용
    const latest = metas[metas.length - 1];
    if (!latest || latest.role !== 'visitor') continue;
    if (typeof latest.path === 'string' && latest.path.startsWith('/admin')) continue;

    totalVisitors += 1;
    const label = getPresencePageLabel(latest.path);
    pageCountMap.set(label, (pageCountMap.get(label) || 0) + 1);
  }

  const pageBreakdown: LivePageBreakdown[] = Array.from(pageCountMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ko'));

  return { totalVisitors, pageBreakdown };
}
