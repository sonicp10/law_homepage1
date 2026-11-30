'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, ChevronRight } from 'lucide-react';

interface TopBannerNotice {
  id: string;
  category: string;
  title: string;
  linkUrl: string | null;
}

export default function TopNoticeBar() {
  const [banners, setBanners] = useState<TopBannerNotice[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('top_notice_bar_closed') === 'true') {
      setDismissed(true);
      return;
    }

    fetch('/api/notices?mode=active_channels', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.topBanners)) {
          setBanners(data.topBanners);
        }
      })
      .catch(() => {});
  }, []);

  // 다수 띠배너가 활성화된 경우 4초 간격 부드러운 롤링
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (dismissed || banners.length === 0) return null;

  const current = banners[currentIndex] || banners[0];
  const targetHref = current.linkUrl?.trim() ? current.linkUrl.trim() : `/notices/${current.id}`;

  const handleClose = () => {
    setDismissed(true);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('top_notice_bar_closed', 'true');
    }
  };

  return (
    <div className="bg-[#0F172A] text-white border-b border-[#C5A059]/30 relative z-40 h-[34px] flex items-center">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 w-full flex items-center justify-between gap-2">
        <Link
          href={targetHref}
          className="flex-1 min-w-0 flex items-center justify-center sm:justify-start gap-2 text-xs sm:text-[13px] font-bold hover:text-[#E5C158] transition-colors truncate"
        >
          <span className="px-1.5 py-0.5 rounded bg-[#C5A059] text-[#0F172A] text-[10px] font-black shrink-0 leading-none">
            {current.category}
          </span>
          <span className="truncate">{current.title}</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#E5C158] shrink-0" />
        </Link>

        {banners.length > 1 && (
          <span className="hidden sm:inline-block text-[10px] text-white/50 font-bold shrink-0">
            {currentIndex + 1} / {banners.length}
          </span>
        )}

        <button
          type="button"
          onClick={handleClose}
          className="p-1 text-white/60 hover:text-white transition-colors shrink-0"
          aria-label="상단 공지 배너 닫기"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
