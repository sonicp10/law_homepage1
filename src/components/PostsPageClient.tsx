'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Pagination from '@/components/Pagination';
import { reportGoogleAdsPhoneClick } from '@/components/analytics/GoogleAdsTag';

interface Post {
  id: string;
  title: string;
  excerpt: string | null;
  thumbnail: string | null;
  category: string;
  tags: string | null;
  author: string | null;
  readTime: number | null;
  viewCount: number;
  isPinned?: boolean;
  createdAt: string;
}

interface PostsResponse {
  posts: Post[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

const categoryLabel: Record<string, string> = {
  REHAB: '개인회생',
  BANKRUPTCY: '개인파산',
  SUCCESS_STORY: '성공사례',
  COLUMN: '법률칼럼',
};

const FILTER_CHIPS = ['전체', '신청자격', '변제금·탕감', '금지명령·압류', '서류·보정', '면책·기각'] as const;

function InlineDiagnosisBanner({
  category,
  variant = 'diagnosis',
  className = '',
}: {
  category: string;
  variant?: 'diagnosis' | 'consultation';
  className?: string;
}) {
  const isBankruptcy = category === 'BANKRUPTCY';
  const isConsultation = variant === 'consultation';

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] border border-[#C5A059]/40 p-5 sm:p-7 md:p-8 shadow-xl text-white ${className}`}>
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
                : isBankruptcy
                ? '100% 비밀보장 · 개인파산 면책 자격 1분 진단'
                : '100% 비밀보장 · 예상 탕감액 1분 진단 시뮬레이션'}
            </span>
          </div>
          <h3 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight break-keep leading-snug">
            {isConsultation ? (
              <>
                복잡한 서류·보정권고 걱정 없이 <span className="text-[#E5C158] underline decoration-[#C5A059]/50 underline-offset-4">수임료 초기 부담 없이 시작</span>할 수 있을까?
              </>
            ) : isBankruptcy ? (
              <>
                내 상황에서도 <span className="text-[#E5C158] underline decoration-[#C5A059]/50 underline-offset-4">원리금 100% 전액 면책</span>이 가능할까?
              </>
            ) : (
              <>
                내 소득과 채무 조건에서 <span className="text-[#E5C158] underline decoration-[#C5A059]/50 underline-offset-4">최대 90%~100% 탕감</span>될 수 있을까?
              </>
            )}
          </h3>
          <p className="text-xs sm:text-sm text-white/75 font-medium break-keep">
            {isConsultation
              ? '가족·직장 모르게 독촉과 압류를 즉시 중단하는 맞춤 해결책을 비공개 무료 상담으로 안내해 드립니다.'
              : isBankruptcy
              ? '복잡한 서류 없이 1분 만에 나의 개인파산 신청 자격과 면책 가능성을 무료로 진단해 보세요.'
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
            onClick={() => reportGoogleAdsPhoneClick(isConsultation ? 'column_banner_6th' : 'column_banner_2nd')}
            className="px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span>📞 비밀보장 무료 전화상담</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default function PostsPageClient({ defaultCategory }: { defaultCategory: string }) {
  const [data, setData] = useState<PostsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [selectedChip, setSelectedChip] = useState<string>('전체');
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');
  const [page, setPage] = useState(1);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        category: defaultCategory,
        page: String(page),
        limit: '6',
        sort: sortBy,
        published: 'true',
        publicView: 'true',
        ...(search && { search }),
        ...(selectedChip && selectedChip !== '전체' && { chip: selectedChip }),
      });
      const res = await fetch(`/api/posts?${params}`, { cache: 'no-store' });
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [defaultCategory, page, search, selectedChip, sortBy]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleChipSelect = (chip: string) => {
    setSelectedChip(chip);
    setPage(1);
  };

  const handleSortChange = (nextSort: 'latest' | 'popular') => {
    if (sortBy === nextSort) return;
    setSortBy(nextSort);
    setPage(1);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  };

  const pageTitle = defaultCategory === 'REHAB' ? 'About 개인회생' : 'About 개인파산';
  const pageSubtitle = defaultCategory === 'REHAB'
    ? '개인회생 성공을 위한 필수 지식과 실무 노하우를 전해드립니다.'
    : '개인파산 절차와 면책을 위한 전문 법률 정보를 제공합니다.';

  const posts = data?.posts || [];
  const count = posts.length;
  // 후킹 배너 노출 빈도 제어:
  // 각 페이지의 2번째 글 아래(idx === 1, 1회: 예상 탕감액 1분 진단 배너)와 6번째 글 아래(idx === 5, 1회: 비밀보장 무료 상담 배너) 최대 2회만 노출
  // (현재 페이지의 글이 2개 미만일 때는 마지막 글 아래 1회만 노출)
  const mobileFirstBannerIdx = count > 0 ? (count < 2 ? count - 1 : 1) : -1;
  const mobileSecondBannerIdx = count >= 6 ? 5 : -1;
  const desktopFirstBannerIdx = count > 0 ? (count < 3 ? count - 1 : 2) : -1;
  const desktopSecondBannerIdx = count >= 6 ? 5 : -1;

  return (
    <div id="post-list-top" className="max-w-7xl mx-auto">
      {/* 헤더 */}
      <div className="text-center mb-8 md:mb-12">
        <h2 className="text-2xl md:text-4xl font-bold text-[var(--primary)] mb-3 md:mb-4">{pageTitle}</h2>
        <div className="w-12 h-1 bg-[#A67C52] mx-auto mb-4 md:mb-6" />
        <p className="text-sm md:text-lg text-[var(--primary)]/60 font-medium break-keep">{pageSubtitle}</p>
      </div>

      {/* 검색 바 */}
      <form onSubmit={handleSearch} className="mb-4 flex gap-2.5 sm:gap-3 max-w-xl mx-auto mobile-search-form relative z-20">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="키워드로 검색하세요 (예: 신청자격, 채무조정...)"
          className="flex-1 min-w-0 px-4 sm:px-5 py-3.5 bg-white border border-[var(--border)] rounded-xl focus:outline-none focus:border-[#A67C52] text-[var(--primary)] text-sm font-medium shadow-sm"
        />
        <button
          type="submit"
          className="px-4 sm:px-6 py-3.5 bg-[#A67C52] text-white rounded-xl font-bold text-sm hover:bg-[#8B6840] transition-all shadow-sm flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap flex-shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          검색
        </button>
      </form>

      {/* 상황별 카테고리 필터 칩(Chip) — 1줄 가로 스크롤(스크롤바 숨김) */}
      <div className="max-w-2xl mx-auto mb-8">
        <div className="flex items-center justify-start md:justify-center gap-2 overflow-x-auto scrollbar-hide py-1 px-1">
          {FILTER_CHIPS.map((chip) => {
            const active = selectedChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => handleChipSelect(chip)}
                className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 transition-all border ${
                  active
                    ? 'bg-[#0F172A] text-[#E5C158] border-[#C5A059] shadow-sm'
                    : 'bg-white text-[var(--primary)]/65 border-[var(--border)] hover:border-[#A67C52] hover:text-[#A67C52]'
                }`}
              >
                {chip === '전체' ? '전체 칼럼' : `#${chip}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* 로딩 */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-[var(--border)] animate-pulse">
              <div className="h-52 bg-gray-200" />
              <div className="p-6 space-y-3">
                <div className="h-4 bg-gray-200 rounded w-1/4" />
                <div className="h-5 bg-gray-200 rounded w-full" />
                <div className="h-4 bg-gray-200 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 글 목록 */}
      {!loading && data && (
        <>
          {posts.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 bg-[#A67C52]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-[#A67C52]/50">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
              </div>
              <p className="text-[var(--primary)]/40 font-semibold text-base sm:text-lg">
                {search || selectedChip !== '전체'
                  ? '선택하신 검색어·카테고리 조건에 해당하는 칼럼이 없습니다.'
                  : '아직 등록된 글이 없습니다.'}
              </p>
              {(search || selectedChip !== '전체') && (
                <button
                  onClick={() => {
                    setSearch('');
                    setSearchInput('');
                    setSelectedChip('전체');
                    setPage(1);
                  }}
                  className="mt-4 text-[#A67C52] underline text-sm font-bold"
                >
                  전체 목록 보기
                </button>
              )}
            </div>
          ) : (
            <>
              {/* 상단 카운트 & [최신순] / [인기순(조회수순)] 정렬 토글 */}
              <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
                <p className="text-xs sm:text-sm text-[var(--primary)]/60 font-medium">
                  총 <span className="text-[#A67C52] font-extrabold">{data.totalCount}</span>개의 글
                  {selectedChip !== '전체' && <span className="ml-1 font-bold text-[var(--primary)]">· #{selectedChip}</span>}
                  {search && <span> — &ldquo;{search}&rdquo; 검색 결과</span>}
                </p>

                <div className="inline-flex items-center rounded-xl bg-white border border-[var(--border)] p-1 shadow-xs">
                  <button
                    type="button"
                    onClick={() => handleSortChange('latest')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                      sortBy === 'latest'
                        ? 'bg-[#0F172A] text-white shadow-xs'
                        : 'text-[var(--primary)]/55 hover:text-[var(--primary)]'
                    }`}
                  >
                    최신순
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSortChange('popular')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                      sortBy === 'popular'
                        ? 'bg-[#0F172A] text-white shadow-xs'
                        : 'text-[var(--primary)]/55 hover:text-[var(--primary)]'
                    }`}
                  >
                    인기순(조회수순)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mobile-column-list-grid">
                {posts.map((post, idx) => {
                  const postHref = `${defaultCategory === 'REHAB' ? '/rehab' : '/bankruptcy'}/posts/${post.id}`;
                  const tagList = post.tags ? post.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
                  // 관리자 페이지에서 '필독(상단고정)'으로 설정된 글(isPinned === true)에만 '필독' 배지 부여
                  const isMustRead = Boolean(post.isPinned);

                  return (
                    <React.Fragment key={post.id}>
                      {/* (A) 데스크톱/태블릿 카드 (min-width: 769px 기존 레이아웃 100% 고정) */}
                      <div className="desktop-column-card group bg-white rounded-2xl overflow-hidden shadow-sm border border-[var(--border)] hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
                        <Link href={postHref} className="block flex-1">
                          {/* 썸네일 */}
                          <div className="relative h-52 overflow-hidden bg-gray-100">
                            {post.thumbnail ? (
                              <img
                                src={post.thumbnail}
                                alt={post.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#A67C52]/10 to-[#A67C52]/5">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-[#A67C52]/30">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c1.052 0 2.062.18 3 .512v-14.25A8.987 8.987 0 0112 6.042m0 12.084a8.967 8.967 0 006-3.75c1.052 0 2.062.18 3 .512v-14.25A8.987 8.987 0 0018 3.75c-1.052 0-2.062.18-3 .512v14.25z" />
                                </svg>
                              </div>
                            )}
                            <div className="absolute top-4 left-4 flex items-center gap-1.5">
                              {isMustRead && (
                                <span className="px-2.5 py-1 bg-[#0F172A] text-[#E5C158] text-xs font-extrabold rounded-full border border-[#C5A059]/50 shadow-sm">
                                  📌 필독
                                </span>
                              )}
                              <span className="px-3 py-1 bg-white/90 backdrop-blur-sm text-[#A67C52] text-xs font-bold rounded-full border border-[#A67C52]/20">
                                {categoryLabel[post.category] || post.category}
                              </span>
                            </div>
                          </div>

                          {/* 콘텐츠 */}
                          <div className="p-6 pb-4">
                            <h3 className="font-bold text-[var(--primary)] text-[16px] leading-snug mb-3 group-hover:text-[#A67C52] transition-colors line-clamp-2">
                              {post.title}
                            </h3>
                            {post.excerpt && (
                              <p className="text-sm text-[var(--primary)]/55 leading-relaxed mb-4 line-clamp-2">
                                {post.excerpt}
                              </p>
                            )}

                            {/* 태그 */}
                            {tagList.length > 0 && (
                              <div className="flex flex-wrap gap-2 mb-4">
                                {tagList.slice(0, 3).map((tag) => (
                                  <span key={tag} className="px-2.5 py-1 bg-[#A67C52]/8 text-[#A67C52] text-xs font-semibold rounded-lg">
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* 메타 정보 */}
                            <div className="flex items-center justify-between text-xs text-[var(--primary)]/40 font-medium border-t border-[var(--border)] pt-4">
                              <span>{post.author || '법무사 김형근'}</span>
                              <div className="flex items-center gap-3">
                                <span className="flex items-center gap-1">
                                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  {post.readTime || 5}분
                                </span>
                                <span className="flex items-center gap-1">
                                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  </svg>
                                  {post.viewCount.toLocaleString()}
                                </span>
                                <span>{formatDate(post.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                        </Link>

                        {/* 카드 하단 전환 CTA 버튼: 칼럼 읽기 + 30초 자가진단 */}
                        <div className="px-6 pb-6 pt-1 grid grid-cols-2 gap-2">
                          <Link
                            href={postHref}
                            className="py-2.5 px-3 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] active:scale-[0.98] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all whitespace-nowrap"
                          >
                            <span>📖 칼럼 읽어보기</span>
                          </Link>
                          <Link
                            href="/qna/diagnosis"
                            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#A67C52] to-[#8B6840] hover:from-[#B5895D] hover:to-[#9A754B] active:scale-[0.98] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all whitespace-nowrap"
                          >
                            <span>📊 1분 자격진단</span>
                          </Link>
                        </div>
                      </div>

                      {/* (B) 모바일(max-width: 768px) 전용 컴팩트 리스트 카드 (84x84 정사각형 썸네일 + 우측 2줄 제목 + 핵심 태그 2개 + 작성일/조회수) */}
                      <Link
                        href={postHref}
                        className="mobile-compact-column-card"
                      >
                        <div className="mobile-compact-thumb">
                          {post.thumbnail ? (
                            <img src={post.thumbnail} alt={post.title} />
                          ) : (
                            <div className="mobile-compact-thumb-fallback">⚖️</div>
                          )}
                          {isMustRead && (
                            <span className="mobile-compact-pin-badge">필독</span>
                          )}
                        </div>

                        <div className="mobile-compact-body">
                          <div className="mobile-compact-title-row">
                            {isMustRead && (
                              <span className="mobile-compact-inline-pin">필독</span>
                            )}
                            <h3 className="mobile-compact-title">{post.title}</h3>
                          </div>

                          {tagList.length > 0 && (
                            <div className="mobile-compact-tags">
                              {tagList.slice(0, 2).map((tag) => (
                                <span key={tag} className="mobile-compact-tag">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mobile-compact-meta">
                            <span>{formatDate(post.createdAt)}</span>
                            <span className="mobile-compact-meta-dot">·</span>
                            <span>조회 {post.viewCount.toLocaleString()}</span>
                            <span className="mobile-compact-meta-dot">·</span>
                            <span className="text-[#A67C52] font-bold">전문 보기 ›</span>
                          </div>
                        </div>
                      </Link>

                      {/* 모바일/태블릿: 2번째 글 아래 1회(예상 탕감액 1분 진단 배너) + 6번째 글 아래 1회(비밀보장 무료 상담 배너) */}
                      {idx === mobileFirstBannerIdx && (
                        <InlineDiagnosisBanner category={defaultCategory} variant="diagnosis" className="lg:hidden md:col-span-2" />
                      )}
                      {idx === mobileSecondBannerIdx && (
                        <InlineDiagnosisBanner category={defaultCategory} variant="consultation" className="lg:hidden md:col-span-2" />
                      )}

                      {/* 데스크톱(3열): 3번째 글(첫 줄) 아래 1회 + 6번째 글(둘째 줄) 아래 1회 */}
                      {idx === desktopFirstBannerIdx && (
                        <InlineDiagnosisBanner category={defaultCategory} variant="diagnosis" className="hidden lg:block lg:col-span-3" />
                      )}
                      {idx === desktopSecondBannerIdx && (
                        <InlineDiagnosisBanner category={defaultCategory} variant="consultation" className="hidden lg:block lg:col-span-3" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* 공통 페이지네이션 (< 1 2 3 4 5 > + 상단 부드러운 스크롤 이동) */}
              <Pagination
                currentPage={page}
                totalPages={data.totalPages}
                onPageChange={(nextPage) => setPage(nextPage)}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
