'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { kakaoPixelEvent } from '@/components/analytics/KakaoPixel';
import { reportGoogleAdsPhoneClick } from '@/components/analytics/GoogleAdsTag';

const KAKAO_CHAT_URL = process.env.NEXT_PUBLIC_KAKAO_CHAT_URL || 'https://pf.kakao.com/_kRxdGX/chat';

export default function FloatingMenu() {
  const [isMobileInputFocused, setIsMobileInputFocused] = useState(false);
  const [isMobileScrolling, setIsMobileScrolling] = useState(false);

  // 모바일(max-width: 768px)에서 input / textarea / select 포커스 시 우측 플로팅 버튼을 일시 숨기고, 스크롤 중에는 시각적 방해를 최소화
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 768px)');
    let scrollTimer: ReturnType<typeof setTimeout> | null = null;

    const isFormField = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (mq.matches && isFormField(e.target)) {
        setIsMobileInputFocused(true);
      }
    };

    const handleFocusOut = () => {
      setTimeout(() => {
        if (!mq.matches || !isFormField(document.activeElement)) {
          setIsMobileInputFocused(false);
        }
      }, 100);
    };

    const handleScroll = () => {
      if (!mq.matches) return;
      setIsMobileScrolling(true);
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        setIsMobileScrolling(false);
      }, 350);
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimer) clearTimeout(scrollTimer);
    };
  }, []);

  const menus = [
    { icon: '📊', label: '1분 자가진단', color: 'var(--primary)', textColor: '#fff', pulse: true, href: '/qna/diagnosis' },
    { icon: '💬', label: '카톡상담', color: '#FEE500', textColor: '#000', href: KAKAO_CHAT_URL, isExternal: true },
    { icon: '📞', label: '전화상담', color: 'var(--secondary)', textColor: '#fff', href: '/qna/phone' },
    { icon: '📅', label: '방문예약', color: 'var(--success)', textColor: '#fff', href: '/qna/visit' },
    { icon: '📝', label: '게시판 상담', color: 'var(--accent)', textColor: 'var(--primary)', href: '/qna/board' },
  ];

  const handleKakaoClick = () => {
    try {
      kakaoPixelEvent.participation('KakaoChat');
    } catch {
      // ignore
    }
  };

  const handleCallClick = () => {
    try {
      kakaoPixelEvent.participation('PhoneCall');
      reportGoogleAdsPhoneClick('mobile_sticky_bottom_bar');
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* Desktop Floating Menu (Hidden on Mobile) */}
      <div className="hidden md:flex fixed right-6 bottom-32 z-50 flex-col gap-3">
        {menus.map((menu, idx) => {
          const itemClasses = `group relative flex items-center justify-center w-14 h-14 rounded-2xl shadow-xl transition-all hover:scale-110 hover:-translate-x-1 ${menu.pulse ? 'animate-bounce' : ''}`;
          const content = (
            <>
              <span className="text-2xl">{menu.icon}</span>
              <span className="absolute right-full mr-4 px-4 py-2 bg-white text-[var(--primary)] text-sm font-bold rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap border border-[var(--border)]">
                {menu.label}
              </span>
              {menu.pulse && (
                <span className="absolute inset-0 rounded-2xl bg-[var(--primary)] animate-ping opacity-20"></span>
              )}
            </>
          );

          if (menu.isExternal || menu.href.startsWith('http')) {
            return (
              <a 
                key={idx}
                href={menu.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleKakaoClick}
                className={itemClasses}
                style={{ backgroundColor: menu.color, color: menu.textColor }}
                aria-label={menu.label}
              >
                {content}
              </a>
            );
          }

          return (
            <Link 
              key={idx}
              href={menu.href}
              prefetch={false}
              className={itemClasses}
              style={{ backgroundColor: menu.color, color: menu.textColor }}
              aria-label={menu.label}
            >
              {content}
            </Link>
          );
        })}
        <button 
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="w-14 h-14 bg-white border border-[var(--border)] rounded-2xl shadow-lg flex items-center justify-center text-[var(--primary)] hover:bg-[var(--background)] transition-colors"
          aria-label="맨 위로 가기"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
          </svg>
        </button>
      </div>

      {/* Floating Actions - Mobile (Right side, 40x40px, right: 10px, bottom: 84px, hides on input focus, dims while scrolling) */}
      <div
        className={`md:hidden fixed right-[10px] bottom-[84px] z-30 flex flex-col items-center gap-2 transition-all duration-200 mobile-right-floating ${
          isMobileInputFocused
            ? 'opacity-0 pointer-events-none invisible'
            : isMobileScrolling
            ? 'opacity-40 scale-95'
            : 'opacity-95 visible'
        }`}
      >
        <a
          href={KAKAO_CHAT_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleKakaoClick}
          className="flex items-center justify-center w-[40px] h-[40px] rounded-full shadow-md active:scale-95 transition-transform border border-yellow-400/60"
          style={{ backgroundColor: '#FEE500', color: '#000' }}
          aria-label="카카오톡 1:1 상담하기"
        >
          <span className="text-lg leading-none">💬</span>
        </a>
        <button 
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="w-[40px] h-[40px] bg-white/95 backdrop-blur-sm border border-[var(--border)] rounded-full shadow-md flex items-center justify-center text-[var(--primary)] active:bg-gray-100"
          aria-label="맨 위로 가기"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
          </svg>
        </button>
      </div>

      {/* Mobile Bottom Full-Width Sticky Bar: [전화 상담 (02-6405-6363)] + [1분 자가진단 / 빠른 상담] 명확한 2분할 동선 */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white/98 backdrop-blur-md border-t border-gray-200 px-2.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.12)] mobile-bottom-sticky-bar">
        <div className="grid grid-cols-12 gap-2 items-stretch">
          {/* 1) 전화 상담 (02-6405-6363) */}
          <a
            href="tel:02-6405-6363"
            onClick={handleCallClick}
            className="col-span-7 relative flex items-center justify-center gap-2 py-2.5 px-2.5 bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] text-white rounded-xl shadow-md shadow-blue-600/20 active:scale-[0.98] transition-all overflow-hidden"
            aria-label="전화 상담 02-6405-6363"
          >
            <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white/20 text-white shrink-0 animate-pulse">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                <path fillRule="evenodd" d="M1.5 4.5a3 3 0 013-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 01-.694 1.955l-1.293.97c-.135.101-.164.249-.126.352a11.285 11.285 0 006.697 6.697c.103.038.25.009.352-.126l.97-1.293a1.875 1.875 0 011.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 01-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5z" clipRule="evenodd" />
              </svg>
            </span>
            <div className="flex flex-col items-start leading-tight min-w-0">
              <span className="text-[13px] font-black tracking-tight text-white truncate">
                전화 상담 연결
              </span>
              <span className="text-[11px] font-extrabold text-blue-100 tracking-tight truncate">
                02-6405-6363
              </span>
            </div>
          </a>

          {/* 2) 1분 자가진단 / 빠른 상담 */}
          <Link
            href="/qna/diagnosis"
            prefetch={false}
            className="col-span-5 flex flex-col items-center justify-center py-2.5 px-2 bg-gradient-to-r from-[#A67C52] to-[#8B6840] text-white rounded-xl shadow-md shadow-[#A67C52]/20 active:scale-[0.98] transition-all leading-tight text-center"
            aria-label="1분 자가진단 및 빠른 상담"
          >
            <span className="text-[13px] font-black tracking-tight text-white whitespace-nowrap">
              📊 1분 자가진단
            </span>
            <span className="text-[10px] font-bold text-amber-100 mt-0.5 whitespace-nowrap">
              빠른 자격·탕감 진단
            </span>
          </Link>
        </div>
      </div>
    </>
  );
}
