'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

const RichEditor = dynamic(() => import('@/components/RichEditor'), {
  ssr: false,
  loading: () => (
    <div className="border border-[var(--border)] rounded-2xl h-[420px] flex items-center justify-center bg-gray-50 text-[#2C3E50]/30 text-sm">
      에디터 로딩 중...
    </div>
  ),
});

const CATEGORY_OPTIONS = [
  { value: '공지', label: '📢 공지' },
  { value: '행사·안내', label: '🎉 행사·안내' },
  { value: '법원소식', label: '⚖️ 법원소식' },
  { value: '휴무안내', label: '🗓️ 휴무안내' },
];

export interface NoticeFormState {
  category: string;
  title: string;
  content: string;
  thumbnailUrl: string;
  popupImageUrl: string;
  linkUrl: string;
  isPinned: boolean;
  isPublished: boolean;
  showInBoard: boolean;
  showAsTopBanner: boolean;
  showAsPopup: boolean;
  startDate: string;
  endDate: string;
}

export default function NoticeForm({
  mode,
  noticeId,
  initialData,
}: {
  mode: 'create' | 'edit';
  noticeId?: string;
  initialData?: Partial<NoticeFormState>;
}) {
  const router = useRouter();
  const [form, setForm] = useState<NoticeFormState>({
    category: initialData?.category || '공지',
    title: initialData?.title || '',
    content: initialData?.content || '',
    thumbnailUrl: initialData?.thumbnailUrl || '',
    popupImageUrl: initialData?.popupImageUrl || '',
    linkUrl: initialData?.linkUrl || '',
    isPinned: initialData?.isPinned ?? false,
    isPublished: initialData?.isPublished ?? true,
    showInBoard: initialData?.showInBoard ?? true,
    showAsTopBanner: initialData?.showAsTopBanner ?? false,
    showAsPopup: initialData?.showAsPopup ?? false,
    startDate: initialData?.startDate || '',
    endDate: initialData?.endDate || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [uploadingField, setUploadingField] = useState<'thumbnailUrl' | 'popupImageUrl' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setForm((prev) => ({
        ...prev,
        ...initialData,
      }));
    }
  }, [initialData]);

  const handleImageUpload = async (
    field: 'thumbnailUrl' | 'popupImageUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok && data.success) {
        setForm((prev) => ({ ...prev, [field]: data.url }));
      } else {
        setError(data.error || '이미지 업로드에 실패했습니다.');
      }
    } catch {
      setError('이미지 업로드 중 서버 오류가 발생했습니다.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('제목을 입력해주세요.');
      return;
    }
    if (!form.showInBoard && !form.showAsTopBanner && !form.showAsPopup) {
      setError('노출 채널(게시판 / 상단 띠배너 / 메인 팝업) 중 최소 1개 이상을 선택해주세요.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const url = mode === 'edit' && noticeId ? `/api/notices/${noticeId}` : '/api/notices';
      const method = mode === 'edit' ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        router.push('/admin/notices');
      } else {
        setError(data.error || '저장에 실패했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="text-[var(--primary)]/40 hover:text-[var(--primary)] transition-colors"
          >
            ← 뒤로
          </button>
          <h1 className="text-2xl font-bold text-[var(--primary)]">
            {mode === 'edit' ? '공지·이벤트·팝업 수정' : '새 공지·이벤트·팝업 등록'}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. 기본 설정 및 노출 채널 카드 */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-[var(--border)] space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-[var(--primary)]/70 mb-2">구분 *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-4 py-3 border border-[var(--border)] rounded-xl focus:outline-none focus:border-[#A67C52] font-bold text-[var(--primary)] bg-white"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-[var(--primary)]/70 mb-2">제목 *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="예: [휴무안내] 추석 연휴 기간 전화 및 방문 상담 운영 안내"
                required
                className="w-full px-4 py-3 border border-[var(--border)] rounded-xl focus:outline-none focus:border-[#A67C52] font-bold text-[var(--primary)]"
              />
            </div>
          </div>

          {/* 노출 채널 다중 선택 체크박스 */}
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-[#2C3E50]">
                📡 노출 채널 선택 (다중 선택 가능 · 기본값: 게시판 노출 ON) *
              </span>
              <span className="text-xs text-amber-800 font-medium">
                ※ 메인 팝업은 홈페이지 메인(/) 진입 시 노출되며, 공지사항 목록에는 &apos;게시판 노출(ON)&apos; 상태인 글만 표시됩니다.
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                form.showInBoard ? 'bg-white border-[#0F172A] shadow-xs' : 'bg-white/60 border-gray-200'
              }`}>
                <input
                  type="checkbox"
                  checked={form.showInBoard}
                  onChange={(e) => setForm({ ...form, showInBoard: e.target.checked })}
                  className="w-4 h-4 accent-[#0F172A]"
                />
                <div>
                  <div className="text-xs font-extrabold text-gray-900">📋 공지사항 게시판</div>
                  <div className="text-[11px] text-gray-500">/notices 목록에 게시</div>
                </div>
              </label>

              <label className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                form.showAsTopBanner ? 'bg-white border-amber-600 shadow-xs' : 'bg-white/60 border-gray-200'
              }`}>
                <input
                  type="checkbox"
                  checked={form.showAsTopBanner}
                  onChange={(e) => setForm({ ...form, showAsTopBanner: e.target.checked })}
                  className="w-4 h-4 accent-amber-600"
                />
                <div>
                  <div className="text-xs font-extrabold text-amber-900">📣 최상단 1줄 띠배너</div>
                  <div className="text-[11px] text-gray-500">헤더 최상단 긴급 띠배너</div>
                </div>
              </label>

              <label className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                form.showAsPopup ? 'bg-white border-indigo-600 shadow-xs' : 'bg-white/60 border-gray-200'
              }`}>
                <input
                  type="checkbox"
                  checked={form.showAsPopup}
                  onChange={(e) => setForm({ ...form, showAsPopup: e.target.checked })}
                  className="w-4 h-4 accent-indigo-600"
                />
                <div>
                  <div className="text-xs font-extrabold text-indigo-900">🪟 메인 레이어 팝업</div>
                  <div className="text-[11px] text-gray-500">메인 접속 시 모달 팝업</div>
                </div>
              </label>
            </div>
          </div>

          {/* 노출 기간 설정 & 클릭 링크 & 고정/공개 옵션 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[var(--primary)]/70 mb-2">
                노출 시작일 (미설정 시 즉시 노출)
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-4 py-2.5 border border-[var(--border)] rounded-xl focus:outline-none focus:border-[#A67C52] text-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[var(--primary)]/70 mb-2">
                노출 종료일 (미설정 시 무기한 상시 노출)
              </label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-4 py-2.5 border border-[var(--border)] rounded-xl focus:outline-none focus:border-[#A67C52] text-sm font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-sm font-bold text-[var(--primary)]/70 mb-2">
                배너/팝업 클릭 시 이동할 링크 URL (선택, 미입력 시 본 공지 상세글로 이동)
              </label>
              <input
                type="text"
                value={form.linkUrl}
                onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                placeholder="예: /qna/diagnosis 또는 /qna/visit"
                className="w-full px-4 py-2.5 border border-[var(--border)] rounded-xl focus:outline-none focus:border-[#A67C52] text-sm font-medium"
              />
            </div>

            <div className="flex flex-wrap items-center gap-5 pb-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPinned}
                  onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                  className="w-4 h-4 accent-[#A67C52]"
                />
                <span className="text-sm font-bold text-gray-800">📌 상단 고정 (최우선 노출)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span className="text-sm font-bold text-gray-800">👁️ 즉시 공개</span>
              </label>
            </div>
          </div>

          {/* 팝업 / 썸네일 이미지 업로드 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-xs font-bold text-[var(--primary)]/70 mb-2">
                🪟 팝업 전용 포스터/배너 이미지 (선택 — 있으면 팝업 상단에 크게 표시)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.popupImageUrl}
                  onChange={(e) => setForm({ ...form, popupImageUrl: e.target.value })}
                  placeholder="이미지 URL 또는 우측 파일 업로드"
                  className="flex-1 px-3 py-2 border border-[var(--border)] rounded-xl text-xs"
                />
                <label className="px-3.5 py-2 bg-[#A67C52]/10 text-[#A67C52] rounded-xl font-bold text-xs hover:bg-[#A67C52]/20 cursor-pointer whitespace-nowrap flex items-center">
                  {uploadingField === 'popupImageUrl' ? '업로드 중...' : '파일 선택'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload('popupImageUrl', e)}
                    className="hidden"
                  />
                </label>
              </div>
              {form.popupImageUrl && (
                <img src={form.popupImageUrl} alt="팝업 미리보기" className="mt-2 h-24 rounded-xl object-cover border" />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--primary)]/70 mb-2">
                🖼️ 게시판 목록 썸네일 이미지 (선택)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.thumbnailUrl}
                  onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                  placeholder="이미지 URL 또는 우측 파일 업로드"
                  className="flex-1 px-3 py-2 border border-[var(--border)] rounded-xl text-xs"
                />
                <label className="px-3.5 py-2 bg-[#A67C52]/10 text-[#A67C52] rounded-xl font-bold text-xs hover:bg-[#A67C52]/20 cursor-pointer whitespace-nowrap flex items-center">
                  {uploadingField === 'thumbnailUrl' ? '업로드 중...' : '파일 선택'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload('thumbnailUrl', e)}
                    className="hidden"
                  />
                </label>
              </div>
              {form.thumbnailUrl && (
                <img src={form.thumbnailUrl} alt="썸네일 미리보기" className="mt-2 h-24 rounded-xl object-cover border" />
              )}
            </div>
          </div>
        </div>

        {/* 2. 본문 에디터 */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-[var(--border)]">
          <label className="block text-sm font-bold text-[var(--primary)]/70 mb-3">
            본문 내용 (공지 상세 페이지 및 텍스트형 팝업에 표시됩니다)
          </label>
          <RichEditor
            value={form.content}
            onChange={(html) => setForm((prev) => ({ ...prev, content: html }))}
            placeholder="공지사항, 휴무 일정, 법원 소식 또는 팝업 안내 문구를 작성하세요."
          />
        </div>

        {error && (
          <p className="text-red-500 text-sm font-medium bg-red-50 px-4 py-3 rounded-xl border border-red-200">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-3.5 border border-[var(--border)] rounded-xl font-bold text-sm text-[var(--primary)]/60 hover:bg-gray-50 transition-all"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 py-3.5 bg-[#A67C52] text-white rounded-xl font-bold text-base hover:bg-[#8B6840] transition-all shadow-lg disabled:opacity-50"
          >
            {submitting ? '저장 중...' : mode === 'edit' ? '💾 수정 내용 저장하기' : '📢 공지·팝업 발행하기'}
          </button>
        </div>
      </form>
    </div>
  );
}
