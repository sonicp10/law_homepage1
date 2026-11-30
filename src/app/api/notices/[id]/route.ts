import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminAuth, verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';
import { isBot } from '@/app/api/admin/analytics/stats/route';

// GET /api/notices/[id] - 공지사항 상세 조회 및 조회수 증가
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { searchParams } = new URL(request.url);
    const noIncrement = searchParams.get('noIncrement') === 'true';

    let shouldSkipIncrement = noIncrement;
    const cookieStore = await cookies();
    if (cookieStore.get('admin_device_excluded')?.value === 'true') {
      shouldSkipIncrement = true;
    }
    const token = cookieStore.get('admin_session_v1')?.value;
    if (token) {
      const payload = await verifyToken(token);
      if (payload) shouldSkipIncrement = true;
    }

    const rawIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';
    const clientIp = rawIp.split(',')[0].trim();
    const userAgent = request.headers.get('user-agent') || '';
    if (isBot(userAgent, clientIp)) {
      shouldSkipIncrement = true;
    }

    const viewedCookie = cookieStore.get('viewed_notices')?.value || '';
    const viewedIds = viewedCookie.split(',').filter(Boolean);
    if (viewedIds.includes(id)) {
      shouldSkipIncrement = true;
    }

    let notice;
    if (shouldSkipIncrement) {
      notice = await prisma.notice.findUnique({ where: { id } });
    } else {
      notice = await prisma.notice.update({
        where: { id },
        data: { viewCount: { increment: 1 } },
      });
    }

    if (!notice) {
      return NextResponse.json({ error: '공지사항을 찾을 수 없습니다.' }, { status: 404 });
    }

    // 이전글 / 다음글 및 게시판 활성 공지 개수 조회
    const siblings = await prisma.notice.findMany({
      where: { isPublished: true, showInBoard: true },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      select: { id: true, title: true, category: true, createdAt: true },
    });

    const boardNoticeCount = siblings.length;
    const idx = notice.showInBoard ? siblings.findIndex((s) => s.id === notice.id) : -1;
    const nextNotice = idx > 0 ? siblings[idx - 1] : null;
    const prevNotice = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;

    const response = NextResponse.json(
      {
        ...notice,
        boardNoticeCount,
        prevNotice,
        nextNotice,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );

    if (!shouldSkipIncrement) {
      const updatedViewed = [...viewedIds.filter((v) => v !== id), id].slice(-25).join(',');
      response.cookies.set('viewed_notices', updatedViewed, {
        maxAge: 30 * 60,
        path: '/',
        sameSite: 'lax',
      });
    }

    return response;
  } catch (error) {
    console.error('Notice GET Error:', error);
    return NextResponse.json({ error: '공지사항 조회에 실패했습니다.' }, { status: 500 });
  }
}

// PATCH /api/notices/[id] - 공지사항 수정 및 토글 제어 (관리자 전용)
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireAdminAuth(request, 'canManagePosts');
  if (!session) {
    return NextResponse.json({ error: '권한이 없습니다.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      category,
      title,
      content,
      thumbnailUrl,
      popupImageUrl,
      linkUrl,
      isPinned,
      isPublished,
      showInBoard,
      showAsTopBanner,
      showAsPopup,
      startDate,
      endDate,
    } = body;

    const dataToUpdate: Record<string, any> = {};
    if (category !== undefined) dataToUpdate.category = category;
    if (title !== undefined) dataToUpdate.title = title.trim();
    if (content !== undefined) dataToUpdate.content = content;
    if (thumbnailUrl !== undefined) dataToUpdate.thumbnailUrl = thumbnailUrl || null;
    if (popupImageUrl !== undefined) dataToUpdate.popupImageUrl = popupImageUrl || null;
    if (linkUrl !== undefined) dataToUpdate.linkUrl = linkUrl?.trim() || null;
    if (isPinned !== undefined) dataToUpdate.isPinned = Boolean(isPinned);
    if (isPublished !== undefined) dataToUpdate.isPublished = Boolean(isPublished);
    if (showInBoard !== undefined) dataToUpdate.showInBoard = Boolean(showInBoard);
    if (showAsTopBanner !== undefined) dataToUpdate.showAsTopBanner = Boolean(showAsTopBanner);
    if (showAsPopup !== undefined) dataToUpdate.showAsPopup = Boolean(showAsPopup);
    if (startDate !== undefined) {
      dataToUpdate.startDate = startDate
        ? new Date(`${String(startDate).split('T')[0]}T00:00:00+09:00`)
        : null;
    }
    if (endDate !== undefined) {
      dataToUpdate.endDate = endDate
        ? new Date(`${String(endDate).split('T')[0]}T23:59:59+09:00`)
        : null;
    }

    const updated = await prisma.notice.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json({ success: true, notice: updated });
  } catch (error) {
    console.error('Notice PATCH Error:', error);
    return NextResponse.json({ error: '공지사항 수정에 실패했습니다.' }, { status: 500 });
  }
}

// DELETE /api/notices/[id] - 공지사항 삭제 (관리자 전용)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireAdminAuth(request, 'canManagePosts');
  if (!session) {
    return NextResponse.json({ error: '권한이 없습니다.' }, { status: 401 });
  }

  try {
    await prisma.notice.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Notice DELETE Error:', error);
    return NextResponse.json({ error: '공지사항 삭제에 실패했습니다.' }, { status: 500 });
  }
}
