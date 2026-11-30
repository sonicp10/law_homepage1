'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Pagination from '@/components/Pagination';
import { Search, Pin, Calendar, Eye, ChevronRight } from 'lucide-react';

interface NoticeItem {
  id: string;
  category: string;
  title: string;
  content: string;
  thumbnailUrl: string | null;
  isPinned: boolean;
  viewCount: number;
  createdAt: string;
}

const CATEGORIES = ['전체', '공지', '행사·안내', '법원소식', '휴무안내'] as const;

const categoryBadgeStyle: Record<string, string> = {
  '공지': 'bg-blue-50 text-blue-700 border-blue-200',
  '행사·안내': 'bg-purple-50 text-purple-700 border-purple-200',
  '법원소식': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  '휴무안내': 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function NoticesBoardPage() {
  const [items, setItems] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState<string>('전체');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchNotices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        mode: 'public_board',
        page: String(page),
        limit: '10',
        ...(selectedCat !== '전체' && { category: selectedCat }),
        ...(search && { search }),
      });
      const res = await fetch(`/api/notices?${params}`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
      setTotalPages(data.totalPages || 1);
      setTotalCount(data.totalCount || 0);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, selectedCat, search]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const formatDate = (s: string) => {
    const d = new Date(s);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  };

  return (
    <div id="post-list-top" className="max-w-5xl mx-auto">
      {/* 헤더 */}
      <div className="text-center mb-8 md:mb-12">
        <h2 className="text-2xl md:text-4xl font-bold text-[var(--primary)] mb-3">공지사항</h2>
        <div className="w-12 h-1 bg-[#A67C52] mx-auto mb-4" />
        <p className="text-sm md:text-base text-[var(--primary)]/60 font-medium break-keep">
          사무소 휴무 안내, 법원 주요 일정 및 새로운 소식을 확인하실 수 있습니다.
        </p>
      </div>

      {/* 검색창 */}
      <form onSubmit={handleSearch} className="mb-5 flex gap-2.5 max-w-xl mx-auto">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="공지사항 제목 또는 내용 검색"
            className="w-full pl-10 pr-4 py-3 bg-white border border-[var(--border)] rounded-xl focus:outline-none focus:border-[#A67C52] text-sm font-medium shadow-xs"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-3 bg-[#A67C52] text-white rounded-xl font-bold text-sm hover:bg-[#8B6840] transition-all shadow-xs shrink-0"
        >
          검색
        </button>
      </form>

      {/* 카테고리 탭 칩 */}
      <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto scrollbar-hide mb-8 pb-1">
        {CATEGORIES.map((cat) => {
          const active = selectedCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCat(cat);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all border shrink-0 ${
                active
                  ? 'bg-[#0F172A] text-[#E5C158] border-[#C5A059] shadow-xs'
                  : 'bg-white text-[var(--primary)]/65 border-[var(--border)] hover:border-[#A67C52] hover:text-[#A67C52]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* 목록 */}
      <div className="bg-white rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-gray-50/80 border-b border-[var(--border)] flex items-center justify-between text-xs font-bold text-gray-500">
          <span>총 <strong className="text-[#A67C52]">{totalCount}</strong>건의 공지사항</span>
          <span>구분 / 제목 / 등록일</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-400 text-sm">공지사항을 불러오는 중입니다...</div>
        ) : items.length === 0 ? (
          <div className="p-16 text-center text-gray-400 space-y-2">
            <p className="text-base font-bold text-gray-500">등록된 공지사항이 없습니다.</p>
            {(search || selectedCat !== '전체') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSearchInput('');
                  setSelectedCat('전체');
                  setPage(1);
                }}
                className="text-xs font-bold text-[#A67C52] underline"
              >
                전체 공지 보기
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {items.map((item) => (
              <Link
                key={item.id}
                href={`/notices/${item.id}`}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 px-5 py-4 hover:bg-amber-50/30 transition-colors group ${
                  item.isPinned ? 'bg-amber-50/20' : ''
                }`}
              >
                <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                  {item.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0F172A] text-[#E5C158] text-[11px] font-extrabold shrink-0">
                      <Pin className="w-3 h-3" /> 고정
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-extrabold border shrink-0 ${
                      categoryBadgeStyle[item.category] || 'bg-gray-100 text-gray-700 border-gray-200'
                    }`}
                  >
                    {item.category}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-[var(--primary)] group-hover:text-[#A67C52] transition-colors line-clamp-1">
                    {item.title}
                  </h3>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 text-xs text-gray-400 font-medium shrink-0">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    {item.viewCount.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(item.createdAt)}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#A67C52] transition-colors hidden sm:block" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={(p) => setPage(p)} />
    </div>
  );
}
