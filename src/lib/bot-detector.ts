/**
 * 2-Tier 봇 선별 탐지 및 경량 Rate-Limit 유틸리티
 *
 * [절대 원칙]
 * 1. 공식 검색·광고 심사 봇 (AdsBot-Google, Googlebot, Yeti, Bingbot 등)은
 *    절대 페이지 접근을 차단(403/429)하지 않고 200 OK로 통과시키며,
 *    오직 통계 집계(/api/analytics/track) 및 DB 저장에서만 100% 무시한다.
 * 2. 명백한 악성 스크래퍼/공격 툴(scrapy, python-requests, sqlmap 등)만
 *    선별적으로 403 차단한다.
 * 3. 위장 헤드리스 브라우저 및 단시간 반복 폭주 트래픽은 통계에서 제외하고
 *    Rate-Limit 및 관리자 의심 IP 채증 요약에 반영한다.
 */

// 1) 공식 검색·광고 심사·미리보기 봇 (절대 페이지 차단 금지, 통계만 무시)
const ALLOWED_GOOD_BOT_REGEX =
  /adsbot-google|adsbot-google-mobile|mediapartners-google|googlebot|googleother|google-inspectiontool|google-safety|apis-google|storebot-google|ads-naver|yeti|naverbot|daumoa|daum|bingbot|applebot|kakaotalk-scrap|facebookexternalhit|facebot|slackbot|telegrambot|discordbot|twitterbot|linkedinbot/i;

// 공식 구글 크롤러 IP 대역 (절대 차단 금지)
const ALLOWED_GOOGLE_BOT_IP_REGEX = /^(66\.249\.|192\.178\.|64\.233\.173\.)/;

// 2) 명백한 악성 스크래퍼 / 비브라우저 자동화 공격 툴 (프록시에서 선별 403 차단 대상)
const MALICIOUS_SCRAPER_REGEX =
  /scrapy|python-requests|python-urllib|aiohttp|httpx|go-http-client|apache-httpclient|sqlmap|nikto|nmap|masscan|zgrab|nuclei|semrushbot|ahrefsbot|mj12bot|dotbot|bytespider|petalbot|wget\//i;

// 3) 헤드리스 / 자동화 브라우저 및 일반 봇 시그니처 (통계 무시 대상)
const HEADLESS_OR_GENERIC_BOT_REGEX =
  /headlesschrome|headless|phantomjs|puppeteer|playwright|selenium|webdriver|lighthouse|dataprovider|curl|axios|bot|crawler|spider|yandex/i;

// 레거시 스캐너/404 탐색 경로
export const LEGACY_SCANNER_PATHS = new Set([
  '/index',
  '/admln',
  '/frequently',
  '/inquiry',
  '/successful_case',
  '/intro-2',
  '/bank-advan',
  '/rivive-docu',
  '/queanw',
  '/about',
  '/robots.txt',
  '/wp-login.php',
  '/wp-admin',
  '/.env',
]);

export type TrafficCategory =
  | 'HUMAN'
  | 'ALLOWED_BOT'
  | 'MALICIOUS_SCRAPER'
  | 'HEADLESS_BOT'
  | 'SCANNER_PATH';

export function normalizeCleanPath(rawPath?: string | null): string {
  if (!rawPath) return '/';
  const [pathname] = rawPath.split('?');
  const cleaned = (pathname || '/').trim().replace(/\/+$/, '');
  return cleaned || '/';
}

/**
 * 공식 검색·광고 심사 봇 여부 (true이면 절대 403/429 차단 금지)
 */
export function isAllowedSearchOrAdBot(
  userAgent?: string | null,
  ip?: string | null
): boolean {
  if (userAgent && ALLOWED_GOOD_BOT_REGEX.test(userAgent)) return true;
  if (ip && ALLOWED_GOOGLE_BOT_IP_REGEX.test(ip)) return true;
  return false;
}

/**
 * 명백한 악성 스크래퍼/공격 툴 여부 (공식 봇 화이트리스트 최우선 제외)
 */
export function isMaliciousScraper(
  userAgent?: string | null,
  ip?: string | null
): boolean {
  if (isAllowedSearchOrAdBot(userAgent, ip)) return false;
  if (!userAgent) return false;
  return MALICIOUS_SCRAPER_REGEX.test(userAgent);
}

/**
 * 종합 트래픽 분류기
 */
export function classifyTraffic(
  userAgent?: string | null,
  ip?: string | null,
  rawPath?: string | null
): TrafficCategory {
  if (isAllowedSearchOrAdBot(userAgent, ip)) {
    return 'ALLOWED_BOT';
  }
  if (rawPath) {
    const clean = normalizeCleanPath(rawPath);
    if (LEGACY_SCANNER_PATHS.has(clean)) {
      return 'SCANNER_PATH';
    }
  }
  if (userAgent && MALICIOUS_SCRAPER_REGEX.test(userAgent)) {
    return 'MALICIOUS_SCRAPER';
  }
  if (userAgent && HEADLESS_OR_GENERIC_BOT_REGEX.test(userAgent)) {
    return 'HEADLESS_BOT';
  }
  return 'HUMAN';
}

/**
 * 통계에서 제외(무시)해야 하는 봇/스캐너 여부
 */
export function shouldIgnoreForAnalytics(
  userAgent?: string | null,
  ip?: string | null,
  rawPath?: string | null
): boolean {
  return classifyTraffic(userAgent, ip, rawPath) !== 'HUMAN';
}

/**
 * IPv4 주소를 /24 서브넷 문자열(예: 123.45.67.*)로 변환 (구글 애즈 IP 제외 및 군집 탐지용)
 */
export function toSubnet24(ip?: string | null): string | null {
  if (!ip) return null;
  const clean = ip.trim();
  const v4 = clean.match(/^(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}$/);
  if (v4) return `${v4[1]}.*`;
  return clean;
}

/**
 * 경량 인메모리 슬라이딩 윈도우 Rate-Limiter (외부 Redis 불필요, 무료 플랜 최적화)
 * - 동일 IP가 windowMs(기본 60초) 동안 maxRequests(기본 15회)를 초과하면 차단
 */
const rateLimitStore = new Map<string, number[]>();
const MAX_STORE_KEYS = 2000;

export function checkSlidingWindowRateLimit(
  key: string,
  maxRequests = 15,
  windowMs = 60 * 1000
): { allowed: boolean; count: number; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - windowMs;

  const existing = rateLimitStore.get(key) || [];
  const recent = existing.filter((ts) => ts > windowStart);

  if (recent.length >= maxRequests) {
    const oldest = recent[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitStore.set(key, recent);
    return { allowed: false, count: recent.length, retryAfterSec };
  }

  recent.push(now);
  if (rateLimitStore.size >= MAX_STORE_KEYS && !rateLimitStore.has(key)) {
    const firstKey = rateLimitStore.keys().next().value;
    if (firstKey) rateLimitStore.delete(firstKey);
  }
  rateLimitStore.set(key, recent);

  return { allowed: true, count: recent.length, retryAfterSec: 0 };
}
