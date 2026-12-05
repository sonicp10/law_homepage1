import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminAuth, verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export type NoticeDisplayStatus = 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'HIDDEN';

// KST(UTC+9) 기준 YYYY-MM-DD 날짜 문자열 추출 헬퍼 (DB에 저장된 Date를 KST 달력 날짜로 정확히 변환)
function toKstDateStr(d: Date | string): string {
  const dateObj = typeof d === 'string' ? new Date(d) : d;
  // +09:00 오프셋을 더한 뒤 ISO 날짜(YYYY-MM-DD)를 추출하되, 오후 14:59:59Z(=익일 23:59:59 KST)와 오전 05:59:59Z 등 과거 타임존 오차까지 보정
  const kstMs = dateObj.getTime() + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().split('T')[0];
}

export function computeNoticeStatus(notice: {
  isPublished: boolean;
  startDate: Date | null;
  endDate: Date | null;
}): NoticeDisplayStatus {
  if (!notice.isPublished) return 'HIDDEN';

  // 현재 한국 시간(KST)의 YYYY-MM-DD 날짜 문자열
  const todayKst = toKstDateStr(new Date());

  if (notice.startDate) {
    const startKst = toKstDateStr(notice.startDate);
    if (startKst > todayKst) {
      return 'SCHEDULED';
    }
  }

  if (notice.endDate) {
    // endDate는 해당 날짜의 23:59:59(KST)까지 하루 종일 유효하도록 YYYY-MM-DD 단위로 비교
    const endKst = toKstDateStr(notice.endDate);
    if (endKst < todayKst) {
      return 'EXPIRED';
    }
  }

  return 'ACTIVE';
}

// GET /api/notices
// - mode=active_channels : 프론트엔드 상단 띠배너(topBanners) 및 메인 팝업(popups) 전용 경량 조회
// - mode=board (기본)    : 공지사항 게시판 또는 관리자 전체 목록 조회
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode') || 'board';
  const category = searchParams.get('category') || '';
  const statusFilter = searchParams.get('status') || ''; // '' | 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'HIDDEN'
  const search = (searchParams.get('search') || '').trim();
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const limit = Math.max(1, parseInt(searchParams.get('limit') || '10'));
  const skip = (page - 1) * limit;

  try {
    // 1. 프론트엔드 최상단 띠배너 & 메인 팝업 활성 목록 조회 (공개 전용 — cookies 미호출로 Vercel Edge CDN 캐싱 극대화)
    if (mode === 'active_channels') {
      const allPublished = await prisma.notice.findMany({
        where: {
          isPublished: true,
          OR: [{ showAsTopBanner: true }, { showAsPopup: true }],
        },
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      });

      const activeItems = allPublished.filter((n) => computeNoticeStatus(n) === 'ACTIVE');
      const topBanners = activeItems.filter((n) => n.showAsTopBanner);
      const popups = activeItems.filter((n) => n.showAsPopup);

      return NextResponse.json(
        { topBanners, popups },
        {
          headers: {
            'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
          },
        }
      );
    }

    // 2. 게시판 / 관리자 목록 조회
    const isPublicBoard = mode === 'public_board';
    let isAdmin = false;
    if (!isPublicBoard) {
      const cookieStore = await cookies();
      const token = cookieStore.get('admin_session_v1')?.value;
      if (token) {
        const payload = await verifyToken(token);
        if (payload) isAdmin = true;
      }
    }

    const where: any = {};
    if (category && category !== 'ALL' && category !== '전체') {
      where.category = category;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (!isAdmin || isPublicBoard) {
      where.isPublished = true;
      where.showInBoard = true;
    }

    const rawItems = await prisma.notice.findMany({
      where,
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    });

    const enriched = rawItems.map((item) => ({
      ...item,
      displayStatus: computeNoticeStatus(item),
    }));

    const filtered = (!isAdmin || isPublicBoard)
      ? enriched.filter((item) => item.displayStatus === 'ACTIVE')
      : statusFilter
      ? enriched.filter((item) => item.displayStatus === statusFilter)
      : enriched;

    const totalCount = filtered.length;
    const items = filtered.slice(skip, skip + limit);

    return NextResponse.json(
      {
        items,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
        currentPage: page,
      },
      {
        headers: {
          'Cache-Control':
            isPublicBoard || !isAdmin
              ? 'public, s-maxage=60, stale-while-revalidate=300'
              : 'no-store',
        },
      }
    );
  } catch (error) {
    console.error('Notices GET Error:', error);
    return NextResponse.json({ error: '공지사항을 불러오는데 실패했습니다.' }, { status: 500 });
  }
}

// POST /api/notices - 신규 공지/이벤트/팝업 등록 (관리자 전용)
export async function POST(request: Request) {
  const session = await requireAdminAuth(request, 'canManagePosts');
  if (!session) {
    return NextResponse.json({ error: '권한이 없습니다.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      category = '공지',
      title,
      content,
      thumbnailUrl,
      popupImageUrl,
      linkUrl,
      isPinned = false,
      isPublished = true,
      showInBoard = true,
      showAsTopBanner = false,
      showAsPopup = false,
      startDate,
      endDate,
    } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: '제목을 입력해주세요.' }, { status: 400 });
    }

    const parsedStart = startDate ? new Date(`${startDate.split('T')[0]}T00:00:00+09:00`) : null;
    const parsedEnd = endDate ? new Date(`${endDate.split('T')[0]}T23:59:59+09:00`) : null;

    const created = await prisma.notice.create({
      data: {
        category,
        title: title.trim(),
        content: content || '',
        thumbnailUrl: thumbnailUrl || null,
        popupImageUrl: popupImageUrl || null,
        linkUrl: linkUrl?.trim() || null,
        isPinned: Boolean(isPinned),
        isPublished: Boolean(isPublished),
        showInBoard: Boolean(showInBoard),
        showAsTopBanner: Boolean(showAsTopBanner),
        showAsPopup: Boolean(showAsPopup),
        startDate: parsedStart && !isNaN(parsedStart.getTime()) ? parsedStart : null,
        endDate: parsedEnd && !isNaN(parsedEnd.getTime()) ? parsedEnd : null,
      },
    });

    return NextResponse.json({ success: true, notice: created }, { status: 201 });
  } catch (error) {
    console.error('Notices POST Error:', error);
    return NextResponse.json({ error: '공지사항 등록에 실패했습니다.' }, { status: 500 });
  }
}
