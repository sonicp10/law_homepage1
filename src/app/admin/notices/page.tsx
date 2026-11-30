'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Search, Plus, Trash2, Edit3, Eye, EyeOff, RefreshCw,
  Pin, Megaphone, Sparkles, ExternalLink, Calendar, Layers
} from 'lucide-react';

export interface NoticeItem {
  id: string;
  category: string;
  title: string;
  content: string;
  thumbnailUrl: string | null;
  popupImageUrl: string | null;
  linkUrl: string | null;
  isPinned: boolean;
  isPublished: boolean;
  showInBoard: boolean;
  showAsTopBanner: boolean;
  showAsPopup: boolean;
  startDate: string | null;
  endDate: string | null;
  viewCount: number;
  displayStatus?: 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'HIDDEN';
  createdAt: string;
  updatedAt: string;
}

const CATEGORY_TABS = [
  { value: '', label: '전체 구분' },
  { value: '공지', label: '📢 공지' },
  { value: '행사·안내', label: '🎉 행사·안내' },
  { value: '법원소식', label: '⚖️ 법원소식' },
  { value: '휴무안내', label: '🗓️ 휴무안내' },
];

const STATUS_TABS = [
  { value: '', label: '전체 상태' },
  { value: 'ACTIVE', label: '🟢 노출중' },
  { value: 'SCHEDULED', label: '🔵 예약' },
  { value: 'EXPIRED', label: '⚪ 기간종료' },
  { value: 'HIDDEN', label: '⚫ 비공개' },
];

const categoryBadgeStyle: Record<string, string> = {
  '공지': 'bg-blue-50 text-blue-700 border-blue-200',
  '행사·안내': 'bg-purple-50 text-purple-700 border-purple-200',
  '법원소식': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  '휴무안내': 'bg-rose-50 text-rose-700 border-rose-200',
};

const statusBadgeInfo: Record<string, { label: string; style: string }> = {
  ACTIVE: { label: '노출중', style: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  SCHEDULED: { label: '예약됨', style: 'bg-blue-100 text-blue-800 border-blue-200' },
  EXPIRED: { label: '기간종료', style: 'bg-gray-100 text-gray-500 border-gray-200' },
  HIDDEN: { label: '비공개', style: 'bg-gray-200 text-gray-600 border-gray-300' },
};

export default function AdminNoticesPage() {
  const [items, setItems] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchNotices = useCallback(async (silent = false, overrideSearch?: string) => {
    if (!silent) {
      if (items.length > 0) setIsRefreshing(true);
      else setLoading(true);
    }
    try {
      const q = overrideSearch !== undefined ? overrideSearch : searchTerm;
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        ...(catFilter && { category: catFilter }),
        ...(statusFilter && { status: statusFilter }),
        ...(q.trim() && { search: q.trim() }),
      });
      const res = await fetch(`/api/notices?${params}`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
      setTotal(data.totalCount || 0);
      setTotalPages(data.totalPages || 1);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [catFilter, statusFilter, page, searchTerm]);

  useEffect(() => {
    fetchNotices();
  }, [catFilter, statusFilter, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchNotices();
  };

  const patchNoticeField = async (id: string, payload: Record<string, any>) => {
    try {
      const res = await fetch(`/api/notices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      fetchNotices(true);
    } catch {
      alert('설정 변경에 실패했습니다.');
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`"${title}" 공지사항을 완전히 삭제하시겠습니까?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/notices/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      fetchNotices();
    } catch {
      alert('삭제에 실패했습니다.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (s?: string | null) => {
    if (!s) return '';
    const d = new Date(s);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  };

  const formatPeriod = (start?: string | null, end?: string | null) => {
    if (!start && !end) return '상시 노출';
    const s = start ? formatDate(start) : '등록일';
    const e = end ? formatDate(end) : '무기한';
    return `${s} ~ ${e}`;
  };

  return (
    <div className="space-y-6">
      {/* 상단 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-[var(--border)] shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[var(--primary)] flex items-center gap-2">
            <span>📢</span> 공지·이벤트·팝업 통합 관리
          </h1>
          <p className="text-sm text-[var(--primary)]/60 mt-1">
            총 <span className="font-bold text-[#A67C52]">{total}건</span>의 공지가 등록되어 있습니다. 목록의 스위치로 <strong>게시판 · 상단 띠배너 · 메인 팝업</strong> 노출을 즉시 ON/OFF 할 수 있습니다.
          </p>
          <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200/80 px-3 py-1.5 rounded-xl mt-2 inline-block">
            ※ 메인 팝업은 홈페이지 메인(/) 진입 시 노출되며, 공지사항 목록에는 &apos;게시판 ON&apos; 상태인 글만 표시됩니다.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchNotices()}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 border rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#A67C52]' : ''}`} />
            <span>새로고침</span>
          </button>
          <Link
            href="/admin/notices/write"
            className="flex items-center gap-1.5 px-4 py-2 bg-[#A67C52] text-white rounded-xl text-xs font-bold hover:bg-[#8B6840] transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>새 공지/팝업 등록</span>
          </Link>
        </div>
      </div>

      {/* 구분 탭 & 상태 필터 & 검색 바 */}
      <div className="bg-white p-5 rounded-2xl border border-[var(--border)] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-4">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => { setCatFilter(tab.value); setPage(1); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                catFilter === tab.value
                  ? 'bg-[#A67C52] text-white border-[#A67C52] shadow-sm'
                  : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-gray-400 font-bold mr-1">노출 상태:</span>
            {STATUS_TABS.map((st) => (
              <button
                key={st.value}
                onClick={() => { setStatusFilter(st.value); setPage(1); }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === st.value
                    ? 'bg-gray-900 text-white font-bold'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="공지 제목, 본문 키워드 검색"
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#A67C52] focus:bg-white transition-all font-medium"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-gray-800 text-white rounded-xl text-xs font-bold hover:bg-gray-700 transition-colors shrink-0"
            >
              검색
            </button>
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setPage(1);
                  fetchNotices(false, '');
                }}
                className="text-xs text-gray-400 hover:text-gray-600 underline"
              >
                초기화
              </button>
            )}
          </form>
        </div>
      </div>

      {/* 목록 테이블 */}
      <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-400 text-sm">공지·팝업 목록을 불러오는 중입니다...</div>
        ) : items.length === 0 ? (
          <div className="p-16 text-center text-gray-400 font-medium space-y-1">
            <p className="text-base font-bold text-gray-500">등록된 공지사항 또는 팝업이 없습니다.</p>
            <p className="text-xs">우측 상단의 &lsquo;새 공지/팝업 등록&rsquo; 버튼을 눌러 공지나 팝업을 추가해 보세요.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1020px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50/80">
                  {['구분', '제목', '노출 채널 ON/OFF (클릭 토글)', '노출 기간', '상단고정', '노출상태', '조회수', '작성일', '관리'].map((h) => (
                    <th key={h} className="text-left px-4 py-3.5 text-xs font-bold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((item) => {
                  const statusInfo = statusBadgeInfo[item.displayStatus || 'ACTIVE'] || statusBadgeInfo.ACTIVE;

                  return (
                    <tr key={item.id} className="hover:bg-amber-50/20 transition-colors">
                      {/* 1. 구분 배지 */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${categoryBadgeStyle[item.category] || 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                          {item.category}
                        </span>
                      </td>

                      {/* 2. 제목 */}
                      <td className="px-4 py-4 max-w-sm">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/admin/notices/edit/${item.id}`}
                            className="font-bold text-gray-900 text-sm hover:text-[#A67C52] transition-colors line-clamp-1"
                          >
                            {item.title}
                          </Link>
                          <a
                            href={`/notices/${item.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-400 hover:text-blue-600 transition-colors shrink-0 p-0.5 rounded"
                            title="사용자 화면에서 미리보기"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                        {item.linkUrl && (
                          <p className="text-[11px] text-gray-400 mt-0.5 truncate">🔗 이동링크: {item.linkUrl}</p>
                        )}
                      </td>

                      {/* 3. 노출 채널 ON/OFF 토글 스위치 3종 */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => patchNoticeField(item.id, { showInBoard: !item.showInBoard })}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all ${
                              item.showInBoard
                                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                : 'bg-gray-100 text-gray-400 border-gray-200 hover:bg-gray-200'
                            }`}
                            title="공지사항 게시판 노출 ON/OFF"
                          >
                            📋 게시판 {item.showInBoard ? 'ON' : 'OFF'}
                          </button>

                          <button
                            type="button"
                            onClick={() => patchNoticeField(item.id, { showAsTopBanner: !item.showAsTopBanner })}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all ${
                              item.showAsTopBanner
                                ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                                : 'bg-gray-100 text-gray-400 border-gray-200 hover:bg-gray-200'
                            }`}
                            title="최상단 1줄 공지 띠배너 노출 ON/OFF"
                          >
                            📣 상단배너 {item.showAsTopBanner ? 'ON' : 'OFF'}
                          </button>

                          <button
                            type="button"
                            onClick={() => patchNoticeField(item.id, { showAsPopup: !item.showAsPopup })}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all ${
                              item.showAsPopup
                                ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                                : 'bg-gray-100 text-gray-400 border-gray-200 hover:bg-gray-200'
                            }`}
                            title="메인 화면 레이어 팝업 노출 ON/OFF"
                          >
                            🪟 팝업 {item.showAsPopup ? 'ON' : 'OFF'}
                          </button>
                        </div>
                      </td>

                      {/* 4. 노출 기간 */}
                      <td className="px-4 py-4 text-xs font-medium text-gray-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          <span>{formatPeriod(item.startDate, item.endDate)}</span>
                        </span>
                      </td>

                      {/* 5. 상단고정 토글 */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => patchNoticeField(item.id, { isPinned: !item.isPinned })}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border transition-all ${
                            item.isPinned
                              ? 'bg-[#0F172A] text-[#E5C158] border-[#C5A059]'
                              : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200'
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                          <span>{item.isPinned ? '고정중' : '일반'}</span>
                        </button>
                      </td>

                      {/* 6. 노출상태 토글 */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => patchNoticeField(item.id, { isPublished: !item.isPublished })}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition-all ${statusInfo.style}`}
                            title="클릭하여 공개/비공개 상태를 전환합니다"
                          >
                            {item.isPublished ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            <span>{statusInfo.label}</span>
                          </button>
                        </div>
                      </td>

                      {/* 7. 조회수 */}
                      <td className="px-4 py-4 text-xs font-bold text-gray-700 whitespace-nowrap">
                        👁️ {item.viewCount.toLocaleString()}
                      </td>

                      {/* 8. 작성일 */}
                      <td className="px-4 py-4 text-xs text-gray-400 whitespace-nowrap">
                        {formatDate(item.createdAt)}
                      </td>

                      {/* 9. 수정/삭제 */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/admin/notices/edit/${item.id}`}
                            className="px-2.5 py-1 text-xs font-bold text-[#A67C52] bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors border border-amber-200 flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>수정</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id, item.title)}
                            disabled={deletingId === item.id}
                            className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                            title="삭제"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[var(--border)] flex justify-center gap-1.5">
            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i}
                onClick={() => setPage(i + 1)}
                className={`w-8 h-8 rounded-lg border text-xs font-bold transition-all ${
                  page === i + 1
                    ? 'bg-[#A67C52] text-white border-[#A67C52]'
                    : 'border-gray-200 text-gray-600 hover:border-[#A67C52]'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
