import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  isAllowedSearchOrAdBot,
  isMaliciousScraper,
  checkSlidingWindowRateLimit,
} from '@/lib/bot-detector';

/**
 * Next.js 16 공식 Edge Proxy (2차 관문: 2-Tier 봇 선별 필터링)
 *
 * - 공식 검색·광고 심사 봇(AdsBot-Google, Googlebot, Yeti, Bingbot 등)은
 *   최우선 화이트리스트로 무조건 200 OK 통과 (절대 403/429 반환 금지).
 * - 명백한 비브라우저 악성 스크래퍼/공격 툴만 선별적으로 403 차단.
 * - /api/analytics/track에 대한 비정상 반복 폭주만 429 Rate-Limit 적용.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const userAgent = request.headers.get('user-agent') || '';
  const rawIp =
    request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    '';
  const clientIp = rawIp.split(',')[0].trim();

  // 1. 공식 검색·광고 심사 봇은 어떤 경로에서도 절대 차단 금지 (무조건 정상 통과)
  if (isAllowedSearchOrAdBot(userAgent, clientIp)) {
    return NextResponse.next();
  }

  // 2. 헬스체크 및 관리자 인증 경로는 프록시 스크래퍼 차단에서 제외
  if (pathname === '/api/health' || pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    return NextResponse.next();
  }

  // 3. 명백한 비브라우저 악성 스크래퍼·스캐너 툴 선별 차단 (403)
  if (isMaliciousScraper(userAgent, clientIp)) {
    return new NextResponse('Forbidden', {
      status: 403,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Bot-Policy': 'blocked-malicious-scraper',
      },
    });
  }

  // 4. 방문 추적 API(/api/analytics/track) 단시간 폭주 방어 (1분 20회 초과 시 429)
  if (pathname === '/api/analytics/track' && clientIp) {
    const rate = checkSlidingWindowRateLimit(`proxy_track:${clientIp}`, 20, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, ignored: true, reason: 'rate_limit_exceeded' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rate.retryAfterSec),
            'X-Bot-Policy': 'rate-limited',
          },
        }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * 정적 에셋(_next/static, _next/image, 이미지/폰트/아이콘)을 제외한 페이지 및 추적 API에 적용
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$).*)',
  ],
};
