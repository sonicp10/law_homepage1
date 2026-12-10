import { NextResponse, after } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import {
  classifyTraffic,
  normalizeCleanPath,
  checkSlidingWindowRateLimit,
} from '@/lib/bot-detector';

const analyticsSchema = z.object({
  path: z.string().min(1),
  referrer: z.string().nullable().optional(),
  userAgent: z.string().nullable().optional(),
  interaction: z.boolean().optional(),
  dwellMs: z.number().nonnegative().optional(),
});

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();

    // 1. 관리자 기기 제외 쿠키 체크
    const isExcludedDevice = cookieStore.get('admin_device_excluded')?.value === 'true';
    if (isExcludedDevice) {
      return NextResponse.json({ ok: true, success: true, ignored: true, reason: 'admin_device' });
    }

    // 2. 관리자 세션 JWT 검증
    const token = cookieStore.get('admin_session_v1')?.value;
    if (token) {
      const payload = await verifyToken(token);
      if (payload) {
        return NextResponse.json({ ok: true, success: true, ignored: true, reason: 'admin_session' });
      }
    }

    // 3. 최근 관리자 로그인 IP와 일치 여부 체크
    const adminLastIp = cookieStore.get('admin_last_ip')?.value;
    const rawIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const clientIp = rawIp.split(',')[0].trim();

    if (adminLastIp && clientIp === adminLastIp) {
      return NextResponse.json({ ok: true, success: true, ignored: true, reason: 'admin_ip' });
    }

    const body = await request.json();
    const validation = analyticsSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ success: false, error: '유효하지 않은 요청입니다.' }, { status: 400 });
    }

    const { path, referrer, userAgent: bodyUserAgent, interaction, dwellMs } = validation.data;
    // 서버 헤더 User-Agent를 우선 신뢰 (위조 클라이언트 바디 보완)
    const headerUserAgent = request.headers.get('user-agent') || '';
    const effectiveUa = headerUserAgent || bodyUserAgent || '';
    const cleanPath = normalizeCleanPath(path);

    // 4. 2차 관문: 공식 검색·광고 봇(AdsBot-Google 등) 및 헤드리스/악성 봇·스캐너 경로 100% DB 무시
    if (cleanPath.startsWith('/admin')) {
      return NextResponse.json({ ok: true, success: true, ignored: true, reason: 'admin_route' });
    }

    const trafficType = classifyTraffic(effectiveUa, clientIp, path);
    if (trafficType !== 'HUMAN') {
      return NextResponse.json({
        ok: true,
        success: true,
        ignored: true,
        reason: trafficType.toLowerCase(),
      });
    }

    // 5. 0초 무상호작용 자동화 호출 의심 필터링 (체류 1초 미만 & 상호작용 없음 -> DB 적재 차단)
    if (typeof dwellMs === 'number' && dwellMs < 1000 && interaction === false) {
      return NextResponse.json({
        ok: true,
        success: true,
        ignored: true,
        reason: 'zero_interaction_bot_suspect',
      });
    }

    // 6. 동일 IP 단시간 폭주 Rate-Limit (1분 내 15회 초과 시 DB 저장 차단)
    if (clientIp && clientIp !== 'unknown') {
      const rate = checkSlidingWindowRateLimit(`api_track:${clientIp}`, 15, 60 * 1000);
      if (!rate.allowed) {
        return NextResponse.json({
          ok: true,
          success: true,
          ignored: true,
          reason: 'ip_rate_limited',
        });
      }

      // 7. 동일 IP에서 5분 이내 동일 페이지 연속 새로고침/중복 호출 방지
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      const recentLogs = await prisma.analytics.findMany({
        where: {
          ip: clientIp,
          createdAt: { gte: fiveMinutesAgo },
        },
        select: { path: true },
        take: 10,
      });
      const isDuplicate = recentLogs.some((log) => normalizeCleanPath(log.path) === cleanPath);
      if (isDuplicate) {
        return NextResponse.json({ ok: true, success: true, ignored: true, reason: 'duplicate_rapid_visit' });
      }
    }

    await prisma.analytics.create({
      data: {
        path,
        referrer: referrer || null,
        userAgent: effectiveUa || null,
        ip: clientIp !== 'unknown' ? clientIp : null,
      },
    });

    // 성공사례/칼럼 상세 페이지 방문 시 Post.viewCount와의 데이터 파이프라인 동기화 (after() 비동기 처리)
    const detailMatch = cleanPath.match(/^\/(?:s_story\/(?:rehab|bankruptcy)|(?:rehab|bankruptcy)\/posts)\/([^/?#]+)$/);
    if (detailMatch && detailMatch[1]) {
      const postId = detailMatch[1];
      after(async () => {
        try {
          const [postRecord, loggedCount] = await Promise.all([
            prisma.post.findUnique({ where: { id: postId }, select: { id: true, viewCount: true } }),
            prisma.analytics.count({ where: { path: { startsWith: cleanPath } } }),
          ]);
          if (postRecord && loggedCount > postRecord.viewCount) {
            await prisma.post.update({
              where: { id: postId },
              data: { viewCount: loggedCount },
            });
          }
        } catch (syncErr) {
          console.error('[Analytics -> Post.viewCount sync error]:', syncErr);
        }
      });
    }

    return NextResponse.json({ ok: true, success: true, ignored: false });
  } catch (error: any) {
    console.error('Analytics tracking error:', error);
    return NextResponse.json(
      { success: false, error: '방문 기록 저장 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
