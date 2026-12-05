'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export interface TopBannerNotice {
  id: string;
  category: string;
  title: string;
  linkUrl: string | null;
}

export interface PopupNotice {
  id: string;
  category: string;
  title: string;
  content: string;
  popupImageUrl: string | null;
  thumbnailUrl: string | null;
  linkUrl: string | null;
}

interface NoticeChannelsContextValue {
  topBanners: TopBannerNotice[];
  popups: PopupNotice[];
  loaded: boolean;
}

const NoticeChannelsContext = createContext<NoticeChannelsContextValue>({
  topBanners: [],
  popups: [],
  loaded: false,
});

/**
 * TopNoticeBar와 MainNoticePopup이 동일한 /api/notices?mode=active_channels를
 * 중복 호출하던 구조를 단일 fetch로 통합하는 공유 Provider
 */
export function NoticeChannelsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<NoticeChannelsContextValue>({
    topBanners: [],
    popups: [],
    loaded: false,
  });

  useEffect(() => {
    let cancelled = false;

    fetch('/api/notices?mode=active_channels')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setState({
          topBanners: Array.isArray(data.topBanners) ? data.topBanners : [],
          popups: Array.isArray(data.popups) ? data.popups : [],
          loaded: true,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setState((prev) => ({ ...prev, loaded: true }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <NoticeChannelsContext.Provider value={state}>
      {children}
    </NoticeChannelsContext.Provider>
  );
}

export function useNoticeChannels() {
  return useContext(NoticeChannelsContext);
}
