import React from 'react';
import Link from 'next/link';
import TrustStatsBar from '@/components/TrustStatsBar';
import RequestSection from '@/components/RequestSection';
import LandingPostSection from '@/components/LandingPostSection';

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center pt-0 pb-32 overflow-hidden">
        {/* Full Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat -z-30 opacity-50 transition-opacity duration-1000"
          style={{ backgroundImage: "url('/hero-pastel.png')" }}
        ></div>
        
        {/* Soft Overlays for Text Readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--background)] via-[var(--background)]/60 to-transparent -z-20"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)]/80 via-transparent to-transparent -z-20"></div>
        
        {/* Background Decorative Elements */}
        <div className="absolute top-0 right-0 w-2/3 h-full bg-[var(--secondary)]/5 -skew-x-12 translate-x-1/4 -z-10"></div>
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-[var(--accent)]/10 rounded-full blur-[120px] -z-10 animate-pulse"></div>
        
        <div className="max-w-7xl mx-auto px-4 md:px-6 w-full text-center lg:text-left grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center relative z-10">
          <div className="animate-slide-up lg:col-span-8">
            
            <h1 className="font-black text-[var(--primary)] mb-6 md:mb-8 tracking-tight leading-none drop-shadow-sm">
              <span className="inline-block text-5xl md:text-8xl lg:text-[7rem] italic transform rotate-3 origin-left mb-4 text-[var(--primary)]">
                &ldquo;숨&rdquo;
              </span>
              <div className="text-xl md:text-4xl lg:text-[3rem] font-bold leading-[1.4] md:leading-[1.3] text-[var(--primary)]/90" style={{wordBreak: 'keep-all', overflowWrap: 'break-word'}}>
                <span className="block">막히는 <span className="text-[#A67C52]">무거운 빚</span>의 굴레,</span>
                <span className="block">법무사 김형근 사무소가</span>
                <span className="block">끊어 드리겠습니다.</span>
              </div>
            </h1>

            {/* 데스크톱(PC) & 모바일 공통 3줄 핵심 안심 포인트 배너 */}
            <div className="desktop-only-hero-cards mb-8 md:mb-10 flex flex-col gap-3 sm:gap-3.5 max-w-2xl mx-auto lg:mx-0 px-2 sm:px-0">
              <div className="flex items-center gap-3.5 sm:gap-4 px-5 sm:px-6 py-3.5 sm:py-4 bg-white/95 backdrop-blur-md rounded-2xl border-2 border-[#A67C52]/30 shadow-lg shadow-[var(--primary)]/5 hover:border-[#A67C52] transition-all text-left">
                <span className="flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#A67C52] text-white flex items-center justify-center shadow-md">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 sm:w-5.5 sm:h-5.5">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                </span>
                <div className="text-[17px] sm:text-[20px] md:text-[22px] font-extrabold text-[var(--primary)] tracking-tight leading-snug break-keep">
                  <span className="text-[#A67C52] font-black">수임료 초기 부담 없이</span> 신청 가능.
                </div>
              </div>

              <div className="flex items-center gap-3.5 sm:gap-4 px-5 sm:px-6 py-3.5 sm:py-4 bg-white/95 backdrop-blur-md rounded-2xl border-2 border-[#A67C52]/30 shadow-lg shadow-[var(--primary)]/5 hover:border-[#A67C52] transition-all text-left">
                <span className="flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#A67C52] text-white flex items-center justify-center shadow-md">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 sm:w-5.5 sm:h-5.5">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                </span>
                <div className="text-[17px] sm:text-[20px] md:text-[22px] font-extrabold text-[var(--primary)] tracking-tight leading-snug break-keep">
                  <span className="text-[#A67C52] font-black">독촉·압류 중단 절차</span> 신속 진행.
                </div>
              </div>

              <div className="flex items-center gap-3.5 sm:gap-4 px-5 sm:px-6 py-3.5 sm:py-4 bg-white/95 backdrop-blur-md rounded-2xl border-2 border-[#A67C52]/30 shadow-lg shadow-[var(--primary)]/5 hover:border-[#A67C52] transition-all text-left">
                <span className="flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#A67C52] text-white flex items-center justify-center shadow-md">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 sm:w-5.5 sm:h-5.5">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                </span>
                <div className="text-[17px] sm:text-[20px] md:text-[22px] font-extrabold text-[var(--primary)] tracking-tight leading-snug break-keep">
                  <span className="text-[#A67C52] font-black">가족·직장 비밀보장</span> 비대면 상담
                </div>
              </div>
            </div>

            {/* 모바일(max-width: 768px) 전용 3줄 핵심 안심 포인트 카드 */}
            <div className="mobile-only-hero-cards">
              <div className="mobile-hero-trust-card">
                <span className="mobile-hero-check-icon">✔</span>
                <span><strong className="text-[#A67C52]">수임료 초기 부담 없이</strong> 신청 가능.</span>
              </div>
              <div className="mobile-hero-trust-card">
                <span className="mobile-hero-check-icon">✔</span>
                <span><strong className="text-[#A67C52]">독촉·압류 중단 절차</strong> 신속 진행.</span>
              </div>
              <div className="mobile-hero-trust-card">
                <span className="mobile-hero-check-icon">✔</span>
                <span><strong className="text-[#A67C52]">가족·직장 비밀보장</strong> 비대면 상담</span>
              </div>
            </div>
            
            {/* 데스크톱 CTA (기존 디자인 100% 고정) */}
            <div className="desktop-only-hero-ctas flex flex-col sm:flex-row gap-4 md:gap-5 justify-center lg:justify-start px-4 sm:px-0">
              <Link href="/qna/diagnosis" className="px-6 md:px-10 py-4 md:py-5 bg-[var(--primary)] text-white rounded-2xl font-bold text-base md:text-lg shadow-2xl shadow-[var(--primary)]/20 hover:-translate-y-1.5 transition-all text-center">
                <span>1분 자가진단 바로가기 ➔</span>
              </Link>
              <Link href="#Request" className="px-6 md:px-10 py-4 md:py-5 bg-white/80 backdrop-blur-sm border-2 border-[var(--primary)] text-[var(--primary)] rounded-2xl font-bold text-base md:text-lg hover:bg-[var(--primary)] hover:text-white transition-all text-center">
                빠른 상담 신청
              </Link>
            </div>

            {/* 모바일(max-width: 768px) 전용 CTA 계층 구조 */}
            <div className="mobile-only-hero-ctas">
              <Link href="/qna/diagnosis" className="mobile-hero-primary-cta">
                <span>내 예상 탕감액 · 월 변제금 1분 진단하기 →</span>
              </Link>
              <Link href="#Request" className="mobile-hero-secondary-cta">
                <span>빠른 상담 신청</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Stats Bar (Replaced CaseTicker) */}
      <TrustStatsBar />

      {/* Advanced Request Section (Integrated Layout) */}
      <RequestSection />

      {/* About Section: Personal Rehabilitation */}
      <LandingPostSection 
        category="REHAB" 
        title="About 개인회생" 
        subtitle="개인회생 성공을 위한 필수 지식과 실무 노하우를 전해드립니다."
        href="/rehab/posts"
      />

      {/* About Section: Personal Bankruptcy */}
      <LandingPostSection 
        category="BANKRUPTCY" 
        title="About 개인파산" 
        subtitle="개인파산 절차와 면책을 위한 전문 법률 정보를 제공합니다."
        href="/bankruptcy/posts"
      />

      {/* Success Stories Section */}
      <LandingPostSection 
        category="SUCCESS_STORY" 
        title="성공사례" 
        subtitle="All About 회생파산이 함께 이뤄낸 소중한 재기 성공 사례들입니다."
        href="/s_story"
        limit={6}
      />

    </div>
  );
}
