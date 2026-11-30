'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  Search, ExternalLink, Plus, Trash2, Edit3, 
  Eye, EyeOff, RefreshCw, BookOpen, Trophy, Scale, DollarSign, Pin
} from 'lucide-react';

const catOptions = [
  { value: 'REHAB', label: 'About 개인회생', icon: '⚖️' },
  { value: 'BANKRUPTCY', label: 'About 개인파산', icon: '💸' },
  { value: 'SUCCESS_STORY', label: '성공사례 관리', icon: '🏆' },
];

interface Post {
  id: string;
  title: string;
  excerpt: string | null;
  category: string;
  author: string | null;
  viewCount: number;
  listExposureCount?: number;
  published: boolean;
  isPinned?: boolean;
  createdAt: string;
  tags: string | null;
}

export default function AdminColumnsPage() {
  const searchParams = useSearchParams();
  const defaultCat = searchParams.get('cat') || 'REHAB';
  const [cat, setCat] = useState(defaultCat);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [publishedFilter, setPublishedFilter] = useState(''); // '' | 'true' | 'false'
  const [subFilter, setSubFilter] = useState<'ALL' | 'REHAB' | 'BANKRUPTCY'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [total, setTotal] = useState(0);
  const [totalDetailViews, setTotalDetailViews] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [listPageViews, setListPageViews] = useState<{
    rehabListViews: number;
    bankruptcyListViews: number;
    totalListViews: number;
    totalDetailViews?: number;
  } | null>(null);

  const fetchPosts = async (silent = false, overrideSearch?: string) => {
    if (!silent) {
      if (posts.length > 0) setIsRefreshing(true);
      else setLoading(true);
    }
    try {
      const q = overrideSearch !== undefined ? overrideSearch : searchTerm;
      const params = new URLSearchParams({
        category: cat,
        page: String(page),
        limit: '10',
        ...(publishedFilter && { published: publishedFilter }),
        ...(cat === 'SUCCESS_STORY' && subFilter !== 'ALL' && { subType: subFilter }),
        ...(q.trim() && { search: q.trim() }),
      });
      const res = await fetch(`/api/posts?${params}`, { cache: 'no-store' });
      const data = await res.json();
      const fetchedPosts: Post[] = data.posts || [];

      setPosts(fetchedPosts);
      setTotal(data.totalCount || 0);
      setTotalDetailViews(data.totalDetailViews ?? fetchedPosts.reduce((acc, p) => acc + (p.viewCount || 0), 0));
      setTotalPages(data.totalPages || 1);
      setListPageViews(data.listPageViews || null);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const newCat = searchParams.get('cat');
    if (newCat) setCat(newCat);
  }, [searchParams]);

  useEffect(() => {
    fetchPosts();
  }, [cat, page, publishedFilter, subFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchPosts();
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`"${title}" 글을 완전히 삭제하시겠습니까?`)) return;
    setDeleting(id);
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error();
      fetchPosts();
    } catch {
      alert('삭제에 실패했습니다.');
    } finally {
      setDeleting(null);
    }
  };

  const togglePublish = async (id: string, currentPublished: boolean) => {
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: !currentPublished }),
      });
      if (!res.ok) throw new Error();
      fetchPosts(true);
    } catch {
      alert('상태 변경에 실패했습니다.');
    }
  };

  const togglePinned = async (id: string, currentPinned: boolean) => {
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned: !currentPinned }),
      });
      if (!res.ok) throw new Error();
      fetchPosts(true);
    } catch {
      alert('필독(상단 고정) 상태 변경에 실패했습니다.');
    }
  };

  const formatDate = (s: string) => {
    const d = new Date(s);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  };

  // 성공사례 세부 분류 판별 헬퍼 (첫 태그가 '파산'이거나, '회생' 없이 제목/태그에 '파산'이 있으면 개인파산 성공사례)
  const isBankruptcySuccessStory = (item: Post) => {
    const firstTag = (item.tags || '').split(',')[0]?.trim() || '';
    if (firstTag.includes('파산') && !firstTag.includes('회생')) return true;
    if (firstTag.includes('회생')) return false;
    if (item.title.includes('파산') && !item.title.includes('회생')) return true;
    if (item.title.includes('회생')) return false;
    if (item.tags?.includes('파산') && !item.tags?.includes('회생')) return true;
    return false;
  };

  // 사용자 웹사이트 실제 URL 매핑
  const getPublicPostUrl = (item: Post) => {
    if (item.category === 'REHAB') return `/rehab/posts/${item.id}`;
    if (item.category === 'BANKRUPTCY') return `/bankruptcy/posts/${item.id}`;
    if (item.category === 'SUCCESS_STORY') {
      return isBankruptcySuccessStory(item)
        ? `/s_story/bankruptcy/${item.id}`
        : `/s_story/rehab/${item.id}`;
    }
    return `/rehab/posts/${item.id}`;
  };

  return (
    <div className="space-y-6">
      {/* 상단 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-[var(--border)] shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[var(--primary)] flex items-center gap-2">
            <span>📝</span> 법률 칼럼 & 성공사례 관리
          </h1>
          <p className="text-sm text-[var(--primary)]/60 mt-1">
            선택된 카테고리에 총 <span className="font-bold text-[#A67C52]">{total}건</span>의 글이 등록되어 있습니다.
          </p>
          {listPageViews && (
            <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 px-3 py-1.5 bg-amber-50/80 border border-amber-200/80 rounded-xl text-xs text-amber-950">
              <span className="font-bold text-[#A67C52]">📊 카테고리 목록 유입 vs 개별 글 상세 클릭 안내:</span>
              {cat === 'SUCCESS_STORY' ? (
                <span>
                  성공사례 목록 페이지 유입 총 <strong>{listPageViews.totalListViews.toLocaleString()}회</strong>
                  (개인회생 목록 <strong>{listPageViews.rehabListViews.toLocaleString()}회</strong> · 개인파산 목록 <strong>{listPageViews.bankruptcyListViews.toLocaleString()}회</strong>)
                  {' '}/ 전체 사례 상세 클릭 합계 <strong>{totalDetailViews.toLocaleString()}회</strong>
                </span>
              ) : (
                <span>
                  칼럼 목록 페이지 유입 <strong>{listPageViews.totalListViews.toLocaleString()}회</strong>
                  {' '}/ 전체 개별 글 상세 열람 합계 <strong>{totalDetailViews.toLocaleString()}회</strong>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchPosts()}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 border rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#A67C52]' : ''}`} />
            <span>새로고침</span>
          </button>
          <Link
            href={
              cat === 'SUCCESS_STORY'
                ? `/admin/columns/write?cat=SUCCESS_STORY&sub=${subFilter === 'BANKRUPTCY' ? 'BANKRUPTCY' : 'REHAB'}`
                : `/admin/columns/write?cat=${cat}`
            }
            className="flex items-center gap-1.5 px-4 py-2 bg-[#A67C52] text-white rounded-xl text-xs font-bold hover:bg-[#8B6840] transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>새 글 작성</span>
          </Link>
        </div>
      </div>

      {/* 카테고리 탭 & 검색/필터 바 */}
      <div className="bg-white p-5 rounded-2xl border border-[var(--border)] shadow-sm space-y-4">
        
        {/* 카테고리 탭 */}
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-4">
          {catOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => { setCat(opt.value); setPage(1); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                cat === opt.value
                  ? 'bg-[#A67C52] text-white border-[#A67C52] shadow-sm'
                  : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
              }`}
            >
              <span>{opt.icon}</span>
              <span>{opt.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* 성공사례 선택 시 세부 구분 필터 */}
            {cat === 'SUCCESS_STORY' && (
              <div className="flex items-center gap-1.5 pr-3 border-r border-gray-200">
                <span className="text-xs text-gray-400 font-bold mr-1">사례 구분:</span>
                {[
                  { value: 'ALL', label: '전체 사례' },
                  { value: 'REHAB', label: '개인회생 성공사례' },
                  { value: 'BANKRUPTCY', label: '개인파산 성공사례' },
                ].map((sb) => (
                  <button
                    key={sb.value}
                    onClick={() => { setSubFilter(sb.value as 'ALL' | 'REHAB' | 'BANKRUPTCY'); setPage(1); }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      subFilter === sb.value
                        ? 'bg-[#A67C52] text-white font-bold'
                        : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    {sb.label}
                  </button>
                ))}
              </div>
            )}

            {/* 공개 여부 필터 */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400 font-bold mr-1">공개 상태:</span>
              {[
                { value: '', label: '전체' },
                { value: 'true', label: '공개글' },
                { value: 'false', label: '비공개글' },
              ].map((st) => (
                <button
                  key={st.value}
                  onClick={() => { setPublishedFilter(st.value); setPage(1); }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    publishedFilter === st.value
                      ? 'bg-gray-900 text-white font-bold'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* 검색창 */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="제목, 태그, 요약 검색"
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
                  fetchPosts(false, '');
                }}
                className="text-xs text-gray-400 hover:text-gray-600 underline"
              >
                초기화
              </button>
            )}
          </form>
        </div>

      </div>

      {/* 테이블 영역 */}
      <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-400 text-sm">칼럼 목록을 불러오는 중입니다...</div>
        ) : posts.length === 0 ? (
          <div className="p-16 text-center text-gray-400 font-medium space-y-1">
            <p className="text-base font-bold text-gray-500">등록된 게시글이 없습니다.</p>
            <p className="text-xs">상단의 &apos;새 글 작성&apos; 버튼을 눌러 첫 번째 칼럼을 발행해보세요.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50/80">
                  {['제목 / 요약', '작성자', '조회수', '필독(상단고정)', '공개 여부', '작성일', '관리'].map((h) => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-bold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {posts.map((item) => (
                  <tr key={item.id} className="hover:bg-amber-50/20 transition-colors">
                    <td className="px-5 py-4 max-w-md">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {item.category === 'SUCCESS_STORY' && (
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                                isBankruptcySuccessStory(item)
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                            >
                              {isBankruptcySuccessStory(item) ? '개인파산 사례' : '개인회생 사례'}
                            </span>
                          )}
                          <Link 
                            href={`/admin/columns/edit/${item.id}`}
                            className="font-bold text-gray-900 text-sm hover:text-[#A67C52] transition-colors line-clamp-1"
                          >
                            {item.title}
                          </Link>
                          {/* 의뢰인 공개 페이지 새 창 열기 버튼 */}
                          <a
                            href={getPublicPostUrl(item)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-400 hover:text-blue-600 transition-colors shrink-0 p-0.5 rounded"
                            title="의뢰인 화면에서 미리보기"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                        {item.excerpt && (
                          <p className="text-xs text-gray-500 line-clamp-1">{item.excerpt}</p>
                        )}
                        {item.tags && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {item.tags.split(',').filter(Boolean).slice(0, 3).map((tag, idx) => (
                              <span key={idx} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                                #{tag.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-xs font-medium text-gray-600 whitespace-nowrap">
                      {item.author || '법무사 김형근'}
                    </td>

                    <td className="px-5 py-4 text-xs font-bold text-gray-700 whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span title="개별 게시글 본문을 클릭하여 상세 열람한 횟수">
                          👁️ 상세 {item.viewCount.toLocaleString()}
                        </span>
                        {typeof item.listExposureCount === 'number' && item.listExposureCount > 0 && (
                          <span
                            className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200/70 px-1.5 py-0.5 rounded w-fit"
                            title="목록 페이지(/s_story/rehab 등) 및 메인 화면에서 의뢰인에게 카드가 노출된 횟수"
                          >
                            목록노출 {item.listExposureCount.toLocaleString()}회
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <button
                        onClick={() => togglePinned(item.id, Boolean(item.isPinned))}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all border ${
                          item.isPinned
                            ? 'bg-[#0F172A] text-[#E5C158] border-[#C5A059] shadow-xs'
                            : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200'
                        }`}
                        title="클릭하여 필독(1페이지 최상단 고정) 상태를 전환합니다."
                      >
                        <Pin className="w-3 h-3" />
                        <span>{item.isPinned ? '📌 필독 고정중' : '일반'}</span>
                      </button>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <button
                        onClick={() => togglePublish(item.id, item.published)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                          item.published
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-gray-150 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {item.published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{item.published ? '공개 중' : '비공개'}</span>
                      </button>
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-400 whitespace-nowrap">
                      {formatDate(item.createdAt)}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/columns/edit/${item.id}`}
                          className="px-2.5 py-1 text-xs font-bold text-[#A67C52] bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors border border-amber-200 flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>수정</span>
                        </Link>
                        <button
                          onClick={() => handleDelete(item.id, item.title)}
                          disabled={deleting === item.id}
                          className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                          title="삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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
