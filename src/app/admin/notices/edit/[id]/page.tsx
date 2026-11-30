'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import NoticeForm, { NoticeFormState } from '@/components/admin/NoticeForm';

export default function EditNoticePage() {
  const params = useParams();
  const id = String(params?.id || '');
  const [initialData, setInitialData] = useState<Partial<NoticeFormState> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/notices/${id}?noIncrement=true`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        setInitialData({
          category: data.category || '공지',
          title: data.title || '',
          content: data.content || '',
          thumbnailUrl: data.thumbnailUrl || '',
          popupImageUrl: data.popupImageUrl || '',
          linkUrl: data.linkUrl || '',
          isPinned: Boolean(data.isPinned),
          isPublished: Boolean(data.isPublished),
          showInBoard: Boolean(data.showInBoard),
          showAsTopBanner: Boolean(data.showAsTopBanner),
          showAsPopup: Boolean(data.showAsPopup),
          startDate: data.startDate ? String(data.startDate).split('T')[0] : '',
          endDate: data.endDate ? String(data.endDate).split('T')[0] : '',
        });
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="p-12 text-center text-gray-400 text-sm">공지 정보를 불러오는 중입니다...</div>;
  }

  return <NoticeForm mode="edit" noticeId={id} initialData={initialData || undefined} />;
}
