'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, ChevronRight, Megaphone } from 'lucide-react';
import { useNoticeChannels } from './NoticeChannelsContext';

export default function TopNoticeBar() {
  const { topBanners: banners } = useNoticeChannels();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissedKey, setDismissedKey] = useState<string>('');

  // 닫기 상태는 '현재 활성 배너 ID 조합(comboKey)' 기준으로 비교하여 새 배너가 켜지면 즉시 다시 노출되도록 처리
  useEffect(() => {
    if (banners.length === 0) return;
    setCurrentIndex((prev) => (banners.length > 0 ? prev % banners.length : 0));
    if (typeof window !== 'undefined') {
      const savedKey = sessionStorage.getItem('top_notice_closed_combo') || '';
      setDismissedKey(savedKey);
    }
  }, [banners]);

  // 다수 띠배너(2건 이상)가 활성화된 경우 4초 간격으로 부드럽게 다음 공지로 롤링
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (banners.length === 0) return null;

  const currentComboKey = banners.map((b) => b.id).sort().join(',');
  if (dismissedKey && dismissedKey === currentComboKey) return null;

  const safeIdx = currentIndex % banners.length;
  const current = banners[safeIdx] || banners[0];
  const targetHref = current.linkUrl?.trim() ? current.linkUrl.trim() : `/notices/${current.id}`;

  const handleClose = () => {
    setDismissedKey(currentComboKey);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('top_notice_closed_combo', currentComboKey);
    }
  };

  return (
    <div className="bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white border-b border-[#C5A059]/40 relative z-[55] h-[36px] flex items-center shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 w-full flex items-center justify-between gap-2">
        <Link
          href={targetHref}
          className="flex-1 min-w-0 flex items-center justify-start gap-2 text-xs sm:text-[13px] font-bold hover:text-[#E5C158] transition-colors overflow-hidden"
        >
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C5A059] text-[#0F172A] text-[10px] sm:text-[11px] font-black shrink-0 leading-none">
            <Megaphone className="w-2.5 h-2.5" />
            <span>{current.category}</span>
          </span>
          <span
            key={current.id}
            className="truncate whitespace-nowrap overflow-hidden text-ellipsis animate-in fade-in duration-300"
          >
            {current.title}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-[#E5C158] shrink-0" />
        </Link>

        <div className="flex items-center gap-2 shrink-0">
          {banners.length > 1 && (
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => (prev + 1) % banners.length)}
              className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] text-[#E5C158] font-extrabold transition-colors"
              title="클릭하여 다음 공지 보기"
            >
              {safeIdx + 1} / {banners.length}
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label="상단 공지 배너 닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
