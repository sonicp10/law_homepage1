'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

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
  const touchStartXRef = useRef<number | null>(null);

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

        // 오늘 하루 보지 않기(localStorage)로 숨긴 팝업 제외 후 전체 배열 로드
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

  const safeIdx = Math.min(currentIdx, popups.length - 1);
  const current = popups[safeIdx];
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

  const handlePrev = () => {
    setCurrentIdx((prev) => (prev - 1 + popups.length) % popups.length);
  };

  const handleNext = () => {
    setCurrentIdx((prev) => (prev + 1) % popups.length);
  };

  // 현재 표시 중인 팝업만 배열에서 닫고, 남은 팝업이 있으면 즉시 다음 팝업을 보여주며 모두 닫히면 모달 종료
  const removeCurrentPopupOrClose = () => {
    setPopups((prev) => {
      const nextList = prev.filter((_, idx) => idx !== safeIdx);
      if (nextList.length === 0) {
        setVisible(false);
        return [];
      }
      setCurrentIdx((prevIdx) => (prevIdx >= nextList.length ? 0 : prevIdx));
      return nextList;
    });
  };

  // [오늘 하루 보지 않기]: 현재 표시 중인 팝업 ID만 당일 날짜로 저장 후 다음 팝업 노출
  const handleHideCurrentForToday = () => {
    try {
      localStorage.setItem(`notice_popup_hide_${current.id}`, getTodayKey());
    } catch {}
    removeCurrentPopupOrClose();
  };

  // [모든 팝업 오늘 하루 보지 않기]: 활성화된 모든 팝업 ID를 당일 날짜로 저장 후 즉시 종료
  const handleHideAllForToday = () => {
    const todayKey = getTodayKey();
    try {
      popups.forEach((p) => {
        localStorage.setItem(`notice_popup_hide_${p.id}`, todayKey);
      });
    } catch {}
    setVisible(false);
  };

  // 모바일 터치 스와이프로 이전/다음 팝업 전환
  const handleTouchStart = (e: React.TouchEvent) => {
    if (popups.length <= 1) return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (popups.length <= 1 || touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 40) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
  };

  return (
    /* z-[250]: 모바일 상단 퀵 메뉴(z-50), 하단 전화/상담 고정 바(z-[100]), 드로어(z-[200])보다 높은 최상위 레이어 */
    <div
      className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) setVisible(false);
      }}
    >
      {/* 모바일: 화면 너비의 90% 이내(max-w-[340px]), PC: sm:max-w-[440px] 중앙 카드 */}
      <div
        className="relative w-[90%] max-w-[340px] sm:max-w-[440px] bg-white rounded-3xl shadow-2xl border border-[#C5A059]/40 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* 상단 헤더 바 (2건 이상일 때 < 1 / 2 > 캐러셀 네비게이션 표시) */}
        <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 flex items-center justify-between border-b border-[#C5A059]/30">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#C5A059] text-[#0F172A] text-[11px] font-black">
              {current.category}
            </span>
          </div>

          {popups.length > 1 && (
            <div className="flex items-center gap-1.5 bg-white/10 px-2 py-1 rounded-full border border-white/15">
              <button
                type="button"
                onClick={handlePrev}
                className="p-0.5 text-white/80 hover:text-[#E5C158] transition-colors"
                aria-label="이전 팝업"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-extrabold text-[#E5C158] px-1 tracking-tight">
                {safeIdx + 1} / {popups.length}
              </span>
              <button
                type="button"
                onClick={handleNext}
                className="p-0.5 text-white/80 hover:text-[#E5C158] transition-colors"
                aria-label="다음 팝업"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setVisible(false)}
            className="text-white/70 hover:text-white p-1 rounded-lg transition-colors"
            aria-label="팝업 모달 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 팝업 바디 (이미지 또는 텍스트 본문) */}
        <div className="max-h-[58vh] overflow-y-auto">
          {imageUrl && (
            <Link href={targetHref} onClick={() => setVisible(false)} className="block bg-gray-50">
              <img
                src={imageUrl}
                alt={current.title}
                className="w-full h-auto max-h-[280px] object-contain mx-auto"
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

        {/* 다중 팝업 인디케이터 도트 & 이전/다음 이동 바 (2건 이상일 때) */}
        {popups.length > 1 && (
          <div className="px-4 py-2 bg-amber-50/70 border-t border-amber-200/60 flex items-center justify-between text-xs font-bold text-[#2C3E50]">
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center gap-0.5 text-gray-600 hover:text-[#A67C52] transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>이전 공지</span>
            </button>

            <div className="flex items-center gap-1.5">
              {popups.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`${idx + 1}번 팝업 보기`}
                  className={`h-2 rounded-full transition-all ${
                    idx === safeIdx ? 'w-5 bg-[#A67C52]' : 'w-2 bg-gray-300 hover:bg-gray-400'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-0.5 text-gray-600 hover:text-[#A67C52] transition-colors"
            >
              <span>다음 공지</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 하단: [오늘 하루 보지 않기] & [닫기 / 다음 팝업] */}
        <div className="grid grid-cols-2 divide-x divide-gray-200 border-t border-gray-200 bg-gray-50 text-xs sm:text-[13px] font-bold">
          <button
            type="button"
            onClick={handleHideCurrentForToday}
            className="py-3.5 px-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            오늘 하루 보지 않기
          </button>
          <button
            type="button"
            onClick={removeCurrentPopupOrClose}
            className="py-3.5 px-2 text-[#0F172A] hover:bg-gray-100 font-extrabold transition-colors"
          >
            {popups.length > 1 ? `닫기 (다음 ${safeIdx + 1}/${popups.length})` : '닫기'}
          </button>
        </div>

        {popups.length > 1 && (
          <button
            type="button"
            onClick={handleHideAllForToday}
            className="w-full py-2 bg-gray-100 hover:bg-gray-200 border-t border-gray-200 text-[11px] font-bold text-gray-500 transition-colors"
          >
            모든 팝업 오늘 하루 보지 않기 ({popups.length}건 전체 닫기)
          </button>
        )}
      </div>
    </div>
  );
}
