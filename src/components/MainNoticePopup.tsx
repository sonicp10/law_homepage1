'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';

interface PopupNotice {
  id: string;
  category: string;
  title: string;
  content: string;
  popupImageUrl: string | null;
  thumbnailUrl: string | null;
  linkUrl: string | null;
}

const getTodayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export default function MainNoticePopup() {
  const pathname = usePathname();
  const [popups, setPopups] = useState<PopupNotice[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // 메인 화면('/') 진입 시에만 레이어 팝업 노출
    if (pathname !== '/') {
      setVisible(false);
      return;
    }

    const todayKey = getTodayKey();
    fetch('/api/notices?mode=active_channels', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!Array.isArray(data.popups) || data.popups.length === 0) return;

        // 오늘 하루 보지 않기(localStorage)로 숨긴 팝업 제외
        const filtered = data.popups.filter((p: PopupNotice) => {
          try {
            const dismissedDate = localStorage.getItem(`notice_popup_hide_${p.id}`);
            return dismissedDate !== todayKey;
          } catch {
            return true;
          }
        });

        if (filtered.length > 0) {
          setPopups(filtered);
          setCurrentIdx(0);
          setVisible(true);
        }
      })
      .catch(() => {});
  }, [pathname]);

  if (!visible || popups.length === 0 || pathname !== '/') return null;

  const current = popups[currentIdx];
  if (!current) return null;

  const imageUrl = current.popupImageUrl || current.thumbnailUrl;
  const targetHref = current.linkUrl?.trim() ? current.linkUrl.trim() : `/notices/${current.id}`;
  const plainTextSnippet = (current.content || '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const advanceOrClose = () => {
    if (currentIdx + 1 < popups.length) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      setVisible(false);
    }
  };

  const handleHideForToday = () => {
    try {
      localStorage.setItem(`notice_popup_hide_${current.id}`, getTodayKey());
    } catch {}
    advanceOrClose();
  };

  return (
    /* z-[250]: 모바일 상단 퀵 메뉴(z-50), 하단 전화/상담 고정 바(z-[100]), 드로어(z-[200])보다 높은 최상위 레이어 */
    <div
      className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) advanceOrClose();
      }}
    >
      {/* 모바일: 화면 너비의 90% 이내(max-w-[340px]), PC: sm:max-w-[440px] 중앙 카드 */}
      <div className="relative w-[90%] max-w-[340px] sm:max-w-[440px] bg-white rounded-3xl shadow-2xl border border-[#C5A059]/40 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        {/* 상단 헤더 바 */}
        <div className="bg-[#0F172A] text-white px-5 py-3.5 flex items-center justify-between border-b border-[#C5A059]/30">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#C5A059] text-[#0F172A] text-[11px] font-black">
              {current.category}
            </span>
            {popups.length > 1 && (
              <span className="text-[11px] text-white/60 font-bold">
                ({currentIdx + 1}/{popups.length})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={advanceOrClose}
            className="text-white/70 hover:text-white p-1 rounded-lg transition-colors"
            aria-label="팝업 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 팝업 바디 (이미지 또는 텍스트 본문) */}
        <div className="max-h-[60vh] overflow-y-auto">
          {imageUrl && (
            <Link href={targetHref} onClick={() => setVisible(false)} className="block bg-gray-50">
              <img
                src={imageUrl}
                alt={current.title}
                className="w-full h-auto max-h-[300px] object-contain mx-auto"
              />
            </Link>
          )}

          <div className="p-5 sm:p-6 space-y-3">
            <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] leading-snug break-keep">
              {current.title}
            </h3>
            {plainTextSnippet && (
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed line-clamp-5 break-keep">
                {plainTextSnippet}
              </p>
            )}
            <div className="pt-2">
              <Link
                href={targetHref}
                onClick={() => setVisible(false)}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#A67C52] to-[#8B6840] hover:from-[#B5895D] hover:to-[#9A754B] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-md transition-all"
              >
                <span>자세히 보기 →</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 하단: [오늘 하루 보지 않기] & [닫기] */}
        <div className="grid grid-cols-2 divide-x divide-gray-200 border-t border-gray-200 bg-gray-50 text-xs sm:text-[13px] font-bold">
          <button
            type="button"
            onClick={handleHideForToday}
            className="py-3.5 px-3 text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            오늘 하루 보지 않기
          </button>
          <button
            type="button"
            onClick={advanceOrClose}
            className="py-3.5 px-3 text-[#0F172A] hover:bg-gray-100 font-extrabold transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
