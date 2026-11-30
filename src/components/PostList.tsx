import React from 'react';
import Link from 'next/link';
import PostCard from './PostCard';
import { reportGoogleAdsPhoneClick } from '@/components/analytics/GoogleAdsTag';

interface Post {
  id: string;
  title: string;
  excerpt: string;
  thumbnail?: string;
  date: string;
  category: string;
  href: string;
}

interface PostListProps {
  posts: Post[];
}

function InlineDiagnosisBanner({
  variant = 'diagnosis',
  className = '',
}: {
  variant?: 'diagnosis' | 'consultation';
  className?: string;
}) {
  const isConsultation = variant === 'consultation';

  return (
    <div className={`relative overflow-hidden rounded-[var(--radius-card)] bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] border border-[#C5A059]/40 p-5 sm:p-7 md:p-8 shadow-xl text-white ${className}`}>
      {/* 장식용 배경 광원 */}
      <div className="absolute -right-10 -top-10 w-40 h-40 bg-[#C5A059]/15 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-[#C5A059]/10 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-5">
        <div className="text-center lg:text-left space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C5A059]/20 border border-[#C5A059]/40 text-[#E5C158] text-xs font-extrabold">
            <span>{isConsultation ? '🔒' : '⚖️'}</span>
            <span>
              {isConsultation
                ? '100% 비밀보장 · 법무사 김형근 1:1 무료 맞춤 상담'
                : '100% 비밀보장 · 예상 탕감액 1분 진단 시뮬레이션'}
            </span>
          </div>
          <h3 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight break-keep leading-snug">
            {isConsultation ? (
              <>
                가족·직장 모르게 <span className="text-[#E5C158] underline decoration-[#C5A059]/50 underline-offset-4">독촉·압류 즉시 중단하고 새 출발</span>할 수 있을까?
              </>
            ) : (
              <>
                위 성공사례처럼 <span className="text-[#E5C158] underline decoration-[#C5A059]/50 underline-offset-4">내 빚도 최대 90%~100% 탕감</span>될 수 있을까?
              </>
            )}
          </h3>
          <p className="text-xs sm:text-sm text-white/75 font-medium break-keep">
            {isConsultation
              ? '초기 수임료 부담 없이 신청 준비부터 시작하는 방법을 비공개 무료 상담으로 안내해 드립니다.'
              : '복잡한 서류 없이 1분 만에 나의 예상 원금 탕감률과 월 변제금을 무료로 진단해 보세요.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
          <Link
            href="/qna/diagnosis"
            className="px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#C5A059] to-[#A67C52] hover:from-[#D4AF6A] hover:to-[#B5895D] text-[#0F172A] font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#C5A059]/20 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span>{isConsultation ? '📊 내 조건 1분 무료 진단하기' : '📊 예상 탕감액 1분 진단 시작하기'}</span>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </Link>
          <a
            href="tel:02-6405-6363"
            onClick={() => reportGoogleAdsPhoneClick(isConsultation ? 'story_banner_6th' : 'story_banner_2nd')}
            className="px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span>📞 비밀보장 무료 전화상담</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default function PostList({ posts }: PostListProps) {
  // 후킹 배너 노출 빈도 제어:
  // - 현재 페이지의 글이 2개 미만(1개)일 때: 마지막 글(idx === 0) 아래 1회만 노출
  // - 2개 이상일 때: 2번째 글 아래(idx === 1, 1회: 예상 탕감액 1분 진단 배너) + 6번째 글 아래(idx === 5, 1회: 비밀보장 무료 상담 배너) 총 최대 2회만 노출
  // - 데스크톱(lg: 3열 그리드)에서는 1번째 줄(3번째 카드, idx === 2) 아래 및 2번째 줄(6번째 카드, idx === 5) 아래에 정렬 깨짐 없이 노출
  const count = posts.length;
  const mobileFirstBannerIdx = count < 2 ? count - 1 : 1;
  const mobileSecondBannerIdx = count >= 6 ? 5 : -1;
  const desktopFirstBannerIdx = count < 3 ? count - 1 : 2;
  const desktopSecondBannerIdx = count >= 6 ? 5 : -1;

  return (
    <div id="post-list-top" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10 py-3 md:py-10">
      {posts.map((post, idx) => (
        <React.Fragment key={post.id}>
          <PostCard {...post} />

          {/* 모바일/태블릿: 2번째 글 아래 (또는 2개 미만 시 마지막 글 아래) 1회: 예상 탕감액 1분 진단 배너 */}
          {idx === mobileFirstBannerIdx && (
            <InlineDiagnosisBanner variant="diagnosis" className="lg:hidden md:col-span-2" />
          )}
          {/* 모바일/태블릿: 6번째 글 아래 1회: 비밀보장 무료 상담 배너 */}
          {idx === mobileSecondBannerIdx && (
            <InlineDiagnosisBanner variant="consultation" className="lg:hidden md:col-span-2" />
          )}

          {/* 데스크톱(3열): 첫 줄(3번째 글) 아래 1회 + 두 번째 줄(6번째 글) 아래 1회 */}
          {idx === desktopFirstBannerIdx && (
            <InlineDiagnosisBanner variant="diagnosis" className="hidden lg:block lg:col-span-3" />
          )}
          {idx === desktopSecondBannerIdx && (
            <InlineDiagnosisBanner variant="consultation" className="hidden lg:block lg:col-span-3" />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
