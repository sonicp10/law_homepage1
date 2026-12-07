'use client';

import React, { useState, useEffect } from 'react';
import { 
  Search, MessageSquare, Trash2, Send, 
  RefreshCw, CheckCircle2, Clock, Lock, X, Printer, Copy, Check, Save, Download
} from 'lucide-react';
import ConsultationPrintSheet, { ConsultationPrintData, triggerConsultationPrint } from '@/components/admin/ConsultationPrintSheet';

interface BoardQna {
  id: string;
  author: string;
  phone: string;
  email: string | null;
  location: string | null;
  title: string;
  content: string;
  replyContent: string | null;
  adminMemo?: string | null;
  status: string;
  isSecret: boolean;
  createdAt: string;
}

export default function AdminBoardPage() {
  const [items, setItems] = useState<BoardQna[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [total, setTotal] = useState(0);
  const [totalPendingCount, setTotalPendingCount] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<BoardQna | null>(null);
  const [reply, setReply] = useState('');
  const [memoInput, setMemoInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [savingMemo, setSavingMemo] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedToast, setCopiedToast] = useState(false);
  const [printData, setPrintData] = useState<ConsultationPrintData | null>(null);

  const fetchData = async (silent = false, overrideSearch?: string) => {
    if (!silent) {
      if (items.length > 0) setIsRefreshing(true);
      else setLoading(true);
    }
    try {
      const q = overrideSearch !== undefined ? overrideSearch : searchTerm;
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        ...(statusFilter && { status: statusFilter }),
        ...(q.trim() && { search: q.trim() }),
      });
      const res = await fetch(`/api/board-qna?${params}`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
      setTotal(data.totalCount || 0);
      setTotalPendingCount(typeof data.pendingCount === 'number' ? data.pendingCount : null);
      setTotalPages(data.totalPages || 1);

      if (selected) {
        const updated = (data.items || []).find((it: BoardQna) => it.id === selected.id);
        if (updated) setSelected(updated);
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchData(true);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [statusFilter, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchData();
  };

  const openDetail = (item: BoardQna) => {
    setSelected(item);
    setReply(item.replyContent || '');
    setMemoInput(item.adminMemo || '');
  };

  const handleCopyPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    } catch {
      alert('연락처 복사에 실패했습니다.');
    }
  };

  const handleSaveMemo = async () => {
    if (!selected) return;
    setSavingMemo(true);
    try {
      const res = await fetch(`/api/admin/board/${selected.id}/reply`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminMemo: memoInput }),
      });
      if (!res.ok) throw new Error();
      setSelected((prev) => (prev ? { ...prev, adminMemo: memoInput } : prev));
      fetchData(true);
      alert('관리자 내부 메모가 저장되었습니다.');
    } catch {
      alert('메모 저장에 실패했습니다.');
    } finally {
      setSavingMemo(false);
    }
  };

  const buildPrintPayload = (item: BoardQna, overrideReply?: string, overrideMemo?: string): ConsultationPrintData => ({
    kind: 'BOARD',
    id: item.id,
    name: item.author,
    phone: item.phone,
    email: item.email,
    location: item.location,
    title: item.title,
    content: item.content,
    replyContent: overrideReply !== undefined ? overrideReply : item.replyContent,
    adminMemo: overrideMemo !== undefined ? overrideMemo : item.adminMemo,
    isSecret: item.isSecret,
    status: item.status,
    createdAt: item.createdAt,
  });

  const exportToCsv = () => {
    if (items.length === 0) {
      alert('내보낼 데이터가 없습니다.');
      return;
    }
    const headers = ['작성자,연락처,이메일,지역,제목,공개여부,상태,작성일,문의내용,답변내용,관리자메모'];
    const rows = items.map((it) => {
      const secretStr = it.isSecret ? '비공개' : '공개';
      const statusStr = it.status === 'ANSWERED' ? '답변완료' : '미답변';
      const contentStr = `"${(it.content || '').replace(/"/g, '""')}"`;
      const replyStr = `"${(it.replyContent || '').replace(/"/g, '""')}"`;
      const memoStr = `"${(it.adminMemo || '').replace(/"/g, '""')}"`;
      return `"${it.author}","${it.phone || ''}","${it.email || ''}","${it.location || ''}","${(it.title || '').replace(/"/g, '""')}","${secretStr}","${statusStr}","${formatDate(it.createdAt)}",${contentStr},${replyStr},${memoStr}`;
    });
    const csvContent = '\uFEFF' + [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `게시판상담_목록_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const saveReply = async () => {
    if (!selected || !reply.trim()) {
      alert('답변 내용을 입력하세요.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/board/${selected.id}/reply`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ replyContent: reply }),
      });
      if (!res.ok) throw new Error();
      alert('답변이 성공적으로 등록되었습니다.');
      setSelected(null);
      fetchData();
    } catch {
      alert('답변 저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, author: string) => {
    if (!confirm(`정말로 "${author}" 의뢰인의 게시글을 영구 삭제하시겠습니까?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/board/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error();
      alert('게시글이 삭제되었습니다.');
      if (selected && selected.id === id) setSelected(null);
      fetchData();
    } catch {
      alert('삭제 처리에 실패했습니다.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (s: string) => {
    const d = new Date(s);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  };

  const pendingCount = totalPendingCount ?? items.filter(it => it.status !== 'ANSWERED').length;

  return (
    <div className="space-y-6">
      {/* 상단 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-[var(--border)] shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[var(--primary)] flex items-center gap-2">
            <span>💬</span> 게시판 상담 관리
          </h1>
          <p className="text-sm text-[var(--primary)]/60 mt-1">
            총 <span className="font-bold text-[#A67C52]">{total}건</span>의 1:1 상담 문의 (전체 미답변: <span className="font-bold text-amber-700">{pendingCount}건</span>)
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => fetchData()}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-gray-50 border rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#A67C52]' : ''}`} />
            <span>새로고침</span>
          </button>
          <button
            onClick={exportToCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#A67C52] text-white rounded-xl text-xs font-bold hover:bg-[#8B6840] transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV 다운로드</span>
          </button>
        </div>
      </div>

      {/* 필터 및 검색 바 */}
      <div className="bg-white p-5 rounded-2xl border border-[var(--border)] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          
          {/* 상태 필터 탭 */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { value: '', label: '전체 보기' },
              { value: 'PENDING', label: '⏳ 미답변' },
              { value: 'ANSWERED', label: '✅ 답변완료' },
            ].map((st) => (
              <button
                key={st.value}
                onClick={() => { setStatusFilter(st.value); setPage(1); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  statusFilter === st.value
                    ? 'bg-[#A67C52] text-white border-[#A67C52] font-bold shadow-sm'
                    : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* 검색창 */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="제목, 작성자, 내용 검색"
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
                  fetchData(false, '');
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
          <div className="p-12 text-center text-gray-400 text-sm">목록을 불러오는 중입니다...</div>
        ) : items.length === 0 ? (
          <div className="p-16 text-center text-gray-400 font-medium space-y-1">
            <p className="text-base font-bold text-gray-500">게시판 상담 문의가 없습니다.</p>
            <p className="text-xs">필터 조건을 변경하거나 검색어를 초기화해보세요.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50/80">
                  {['작성자', '제목', '공개 여부', '상태', '작성일', '관리'].map((h) => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-bold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((item) => (
                  <tr 
                    key={item.id} 
                    onClick={() => openDetail(item)}
                    className="hover:bg-amber-50/30 transition-colors cursor-pointer group"
                  >
                    <td className="px-5 py-3.5 font-bold text-[var(--primary)] text-sm whitespace-nowrap group-hover:text-[#A67C52] transition-colors">
                      {item.author}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-[var(--primary)]/80 max-w-sm truncate">
                      <p className="font-semibold">{item.title}</p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {item.isSecret ? (
                        <span className="inline-flex items-center gap-1 text-[11px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-200 font-medium">
                          <Lock className="w-3 h-3" /> 비공개
                        </span>
                      ) : (
                        <span className="text-[11px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-medium">
                          공개글
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        item.status === 'ANSWERED' 
                          ? 'bg-green-100 text-green-700 border border-green-200' 
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}>
                        {item.status === 'ANSWERED' ? '답변완료' : '미답변'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-400 whitespace-nowrap">{formatDate(item.createdAt)}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openDetail(item)}
                          className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all ${
                            item.status === 'ANSWERED' 
                              ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' 
                              : 'bg-[#A67C52] text-white hover:bg-[#8B6840]'
                          }`}
                        >
                          {item.status === 'ANSWERED' ? '답변 수정' : '답변 작성'}
                        </button>
                        <button
                          onClick={() => triggerConsultationPrint(setPrintData, buildPrintPayload(item))}
                          className="p-1.5 text-gray-500 hover:text-[#A67C52] hover:bg-amber-50 rounded-lg transition-colors border border-gray-200"
                          title="상담표 인쇄"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id, item.author)}
                          disabled={deletingId === item.id}
                          className="text-xs px-2 py-1 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg font-medium transition-colors border border-red-100"
                          title="게시글 삭제"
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

      {/* 답변 작성 및 상세 모달 */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-gray-100 overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-[#0F172A] text-white px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#C5A059]/10 border border-[#C5A059]/30 flex items-center justify-center text-[#C5A059]">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">1:1 게시판 상담 답변</h3>
                  <p className="text-xs text-gray-400">작성자: {selected.author} ({formatDate(selected.createdAt)})</p>
                </div>
              </div>
              <button 
                onClick={() => setSelected(null)}
                className="text-gray-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto bg-gray-50/50">
              {/* 고객 질문 영역 */}
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-400 uppercase">의뢰인 문의</span>
                  {selected.isSecret && (
                    <span className="text-[11px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-200 font-medium flex items-center gap-1">
                      <Lock className="w-3 h-3" /> 비밀글
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-gray-900 text-base">{selected.title}</h4>
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 text-sm text-gray-800 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                  {selected.content}
                </div>
                {selected.phone && (
                  <div className="text-xs text-gray-400 pt-1 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      연락처: <strong className="text-gray-700">{selected.phone}</strong>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(selected.phone)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-gray-100 hover:bg-amber-50 text-gray-600 hover:text-[#A67C52] text-[11px] font-bold transition-colors border border-gray-200"
                        title="연락처 복사"
                      >
                        {copiedToast ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedToast ? '복사됨' : '복사'}</span>
                      </button>
                    </span>
                    {selected.email && <span>| 이메일: {selected.email}</span>}
                    {selected.location && <span>| 지역: {selected.location}</span>}
                  </div>
                )}
              </div>

              {/* 답변 작성 영역 */}
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <span>✍️</span> 관리자 답변 입력
                  </label>
                  <span className="text-[11px] text-emerald-600 font-medium">
                    저장 시 자동으로 &apos;답변완료&apos; 상태로 전환됩니다.
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="의뢰인에게 전달할 법률 상담 답변 내용을 정성껏 작성해주세요."
                  className="w-full p-3.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#A67C52] focus:bg-white transition-all leading-relaxed"
                />
              </div>

              {/* 관리자 내부 메모 */}
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <span>📝</span> 관리자 내부 메모 (비공개 · 인쇄 시 자동 반영)
                  </label>
                  <button
                    type="button"
                    onClick={handleSaveMemo}
                    disabled={savingMemo}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    <Save className="w-3 h-3" />
                    <span>{savingMemo ? '저장 중...' : '메모 저장'}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={memoInput}
                  onChange={(e) => setMemoInput(e.target.value)}
                  placeholder="의뢰인에게는 보이지 않는 내부 상담 메모를 기록하세요."
                  className="w-full p-3 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#A67C52] focus:bg-white transition-all leading-relaxed"
                />
              </div>
            </div>

            <div className="bg-gray-100 px-6 py-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200">
              <button
                type="button"
                onClick={() => handleDelete(selected.id, selected.author)}
                className="text-xs text-red-600 hover:text-red-700 font-bold flex items-center gap-1 px-2 py-1 rounded hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>게시글 삭제</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerConsultationPrint(setPrintData, buildPrintPayload(selected, reply, memoInput))}
                  className="px-3.5 py-2 bg-white text-[#0F172A] hover:bg-amber-50 hover:text-[#A67C52] rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 border border-gray-300 shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" /> 상담표 인쇄
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={saveReply}
                  disabled={saving}
                  className="px-5 py-2 bg-[#A67C52] text-white hover:bg-[#8B6840] rounded-xl text-xs font-bold transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{saving ? '저장 중...' : '답변 저장하기'}</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 연락처 복사 토스트 알림 */}
      {copiedToast && (
        <div className="fixed bottom-6 right-6 z-[300] px-4 py-2.5 bg-[#0F172A] text-white text-xs font-bold rounded-xl shadow-xl border border-[#C5A059]/40 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-[#E5C158]" />
          <span>연락처가 복사되었습니다.</span>
        </div>
      )}

      {/* A4 상담 접수표 인쇄 전용 컴포넌트 */}
      <ConsultationPrintSheet data={printData} />
    </div>
  );
}
