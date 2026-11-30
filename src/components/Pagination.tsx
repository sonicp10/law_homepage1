'use client';

import React from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  // 최대 5개 페이지 번호(< 1 2 3 4 5 >) 윈도우 슬라이싱
  const maxVisible = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let endPage = startPage + maxVisible - 1;
  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(1, endPage - maxVisible + 1);
  }
  const pages = Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i);

  const handlePageSelect = (targetPage: number) => {
    if (targetPage < 1 || targetPage > totalPages || targetPage === currentPage) return;
    onPageChange(targetPage);
    if (typeof window !== 'undefined') {
      const listTopEl = document.getElementById('post-list-top');
      if (listTopEl) {
        const y = listTopEl.getBoundingClientRect().top + window.scrollY - 120;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  return (
    <div className="flex justify-center items-center gap-1.5 sm:gap-2 mt-12 md:mt-20">
      <button
        disabled={currentPage === 1}
        onClick={() => handlePageSelect(currentPage - 1)}
        aria-label="이전 페이지"
        className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-xl bg-white border border-[var(--border)] text-[var(--primary)] hover:border-[#A67C52] hover:text-[#A67C52] transition-all disabled:opacity-30 disabled:hover:border-[var(--border)] disabled:hover:text-[var(--primary)]"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 sm:w-5 sm:h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
      </button>

      {pages.map((page) => (
        <button
          key={page}
          onClick={() => handlePageSelect(page)}
          className={`w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-xl font-bold text-sm sm:text-base transition-all ${
            currentPage === page
              ? 'bg-[#A67C52] text-white shadow-lg shadow-[#A67C52]/20'
              : 'bg-white border border-[var(--border)] text-[var(--primary)]/60 hover:border-[#A67C52] hover:text-[#A67C52]'
          }`}
        >
          {page}
        </button>
      ))}

      <button
        disabled={currentPage === totalPages}
        onClick={() => handlePageSelect(currentPage + 1)}
        aria-label="다음 페이지"
        className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-xl bg-white border border-[var(--border)] text-[var(--primary)] hover:border-[#A67C52] hover:text-[#A67C52] transition-all disabled:opacity-30 disabled:hover:border-[var(--border)] disabled:hover:text-[var(--primary)]"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 sm:w-5 sm:h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </button>
    </div>
  );
}
