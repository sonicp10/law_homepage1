'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Pin, Calendar, Eye, ExternalLink } from 'lucide-react';

interface AdjacentNotice {
  id: string;
  title: string;
  category: string;
  createdAt: string;
}

interface NoticeDetail {
  id: string;
  category: string;
  title: string;
  content: string;
  thumbnailUrl: string | null;
  popupImageUrl: string | null;
  linkUrl: string | null;
  isPinned: boolean;
  showInBoard?: boolean;
  boardNoticeCount?: number;
  viewCount: number;
  createdAt: string;
  prevNotice?: AdjacentNotice | null;
  nextNotice?: AdjacentNotice | null;
}

export default function NoticeDetailPage() {
  const params = useParams();
  const [notice, setNotice] = useState<NoticeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    fetch(`/api/notices/${params.id}`, { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then((data) => setNotice(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [params?.id]);

  // 본문 내 <script> 활성화
  useEffect(() => {
    if (!notice?.content || !contentRef.current) return;
    const container = contentRef.current;
    const scripts = container.querySelectorAll('script');
    scripts.forEach((oldScript) => {
      const newScript = document.createElement('script');
      Array.from(oldScript.attributes).forEach((attr) => newScript.setAttribute(attr.name, attr.value));
      newScript.textContent = oldScript.textContent;
      oldScript.parentNode?.replaceChild(newScript, oldScript);
    });
  }, [notice?.content]);

  const formatDate = (s: string) => {
    const d = new Date(s);
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto animate-pulse space-y-4 py-8">
        <div className="h-8 bg-gray-200 rounded w-2/3" />
        <div className="h-4 bg-gray-200 rounded w-1/3" />
        <div className="h-64 bg-gray-200 rounded-2xl" />
      </div>
    );
  }

  if (error || !notice) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <p className="text-[var(--primary)]/40 text-lg font-bold">공지사항을 찾을 수 없습니다.</p>
        <Link href="/notices" className="mt-4 inline-block text-[#A67C52] underline font-bold text-sm">
          공지사항 목록으로 돌아가기
        </Link>
      </div>
    );
  }

  const displayImage = notice.popupImageUrl || notice.thumbnailUrl;
  // 게시판 OFF(팝업/배너 전용 공지)이거나 게시판에 공개된 글이 없는 경우 빈 목록 대신 홈(/)으로 안내하고 이전/다음 영역을 숨김
  const isPopupOnlyNotice = notice.showInBoard === false || (notice.boardNoticeCount ?? 0) === 0;

  return (
    <div className="max-w-4xl mx-auto">
      <Link
        href={isPopupOnlyNotice ? '/' : '/notices'}
        className="inline-flex items-center gap-2 text-[var(--primary)]/50 hover:text-[#A67C52] transition-colors text-sm font-semibold mb-6"
      >
        {isPopupOnlyNotice ? '← 홈으로 돌아가기' : '← 공지사항 목록으로 돌아가기'}
      </Link>

      <div className="bg-white rounded-3xl border border-[var(--border)] shadow-sm p-6 sm:p-10">
        <div className="border-b border-[var(--border)] pb-6 mb-8">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {notice.isPinned && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0F172A] text-[#E5C158] text-xs font-extrabold">
                <Pin className="w-3 h-3" /> 중요 공지
              </span>
            )}
            <span className="px-3 py-0.5 rounded-full bg-[#A67C52]/10 text-[#A67C52] text-xs font-extrabold">
              {notice.category}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[var(--primary)] leading-snug mb-4 break-keep">
            {notice.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-gray-400 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              {formatDate(notice.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-4 h-4" />
              조회 {notice.viewCount.toLocaleString()}
            </span>
          </div>
        </div>

        {displayImage && (
          <div className="mb-8 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center">
            <img src={displayImage} alt={notice.title} className="max-w-full h-auto max-h-[600px] object-contain" />
          </div>
        )}

        <div
          ref={contentRef}
          className="prose-content column-html-content"
          dangerouslySetInnerHTML={{
            __html: (notice.content || '').replace(/<p(\s[^>]*)?><\/p>/gi, '<p$1><br /></p>'),
          }}
        />

        {notice.linkUrl && (
          <div className="mt-8 pt-6 border-t border-gray-100 flex justify-center">
            <Link
              href={notice.linkUrl}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-sm shadow-md transition-all"
            >
              <span>관련 안내 페이지 바로가기</span>
              <ExternalLink className="w-4 h-4 text-[#E5C158]" />
            </Link>
          </div>
        )}
      </div>

      {/* 이전글 / 다음글 (게시판 ON 상태인 공지일 때만 표시, 팝업 전용 공지는 홈 이동 버튼 표시) */}
      {!isPopupOnlyNotice ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
          {notice.prevNotice ? (
            <Link
              href={`/notices/${notice.prevNotice.id}`}
              className="p-4 rounded-2xl bg-white border border-[var(--border)] hover:border-[#A67C52] transition-all"
            >
              <span className="text-xs font-bold text-[#A67C52] block mb-1">이전 공지</span>
              <p className="text-sm font-bold text-[var(--primary)] truncate">{notice.prevNotice.title}</p>
            </Link>
          ) : (
            <div className="p-4 rounded-2xl bg-gray-50 border border-dashed border-[var(--border)] opacity-60">
              <span className="text-xs font-bold text-gray-400 block mb-1">이전 공지</span>
              <p className="text-sm text-gray-400">이전 공지사항이 없습니다.</p>
            </div>
          )}

          {notice.nextNotice ? (
            <Link
              href={`/notices/${notice.nextNotice.id}`}
              className="p-4 rounded-2xl bg-white border border-[var(--border)] hover:border-[#A67C52] transition-all sm:text-right"
            >
              <span className="text-xs font-bold text-[#A67C52] block mb-1">다음 공지</span>
              <p className="text-sm font-bold text-[var(--primary)] truncate">{notice.nextNotice.title}</p>
            </Link>
          ) : (
            <div className="p-4 rounded-2xl bg-gray-50 border border-dashed border-[var(--border)] opacity-60 sm:text-right">
              <span className="text-xs font-bold text-gray-400 block mb-1">다음 공지</span>
              <p className="text-sm text-gray-400">다음 공지사항이 없습니다.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-8 flex justify-center">
          <Link
            href="/"
            className="px-6 py-3 rounded-xl bg-white border border-[var(--border)] hover:border-[#A67C52] text-[var(--primary)] font-bold text-sm transition-all shadow-xs"
          >
            ← 홈으로 돌아가기
          </Link>
        </div>
      )}
    </div>
  );
}
