'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import {
  LIVE_VISITORS_CHANNEL,
  getOrCreateVisitorSessionKey,
} from '@/lib/realtimePresence';

/**
 * 일반 방문자 실시간 접속 상태 추적기 (Supabase Realtime Presence)
 * - DB 쓰기(INSERT) 0건, Vercel API 호출 0건으로 무료 플랜에 부담을 주지 않습니다.
 * - 관리자(/admin 경로, 관리자 쿠키/로컬스토리지 보유 기기)는 집계에서 자동 제외합니다.
 */
export default function RealtimePresenceTracker() {
  const pathname = usePathname();
  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscribedRef = useRef(false);
  const latestPathRef = useRef(pathname || '/');

  latestPathRef.current = pathname || '/';

  const isExcludedAdmin = () => {
    if (typeof window === 'undefined') return true;
    if (latestPathRef.current.startsWith('/admin')) return true;
    try {
      if (
        localStorage.getItem('is_admin_session') === 'true' ||
        localStorage.getItem('exclude_from_analytics') === 'true'
      ) {
        return true;
      }
      const cookies = document.cookie || '';
      if (
        cookies.includes('admin_device_excluded=true') ||
        cookies.includes('admin_session_v1')
      ) {
        return true;
      }
    } catch {
      return false;
    }
    return false;
  };

  // 최초 1회 Presence 채널 연결 (관리자 제외)
  useEffect(() => {
    if (isExcludedAdmin()) return;

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const sessionKey = getOrCreateVisitorSessionKey();
    const channel = supabase.channel(LIVE_VISITORS_CHANNEL, {
      config: {
        presence: { key: sessionKey },
      },
    });

    channelRef.current = channel;

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        subscribedRef.current = true;
        if (!isExcludedAdmin()) {
          await channel.track({
            role: 'visitor',
            path: latestPathRef.current,
            updatedAt: Date.now(),
          });
        }
      }
    });

    return () => {
      subscribedRef.current = false;
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, []);

  // 페이지 이동 시 기존 채널에 현재 경로만 경량 갱신 (/admin 진입 시 즉시 untrack)
  useEffect(() => {
    const channel = channelRef.current;
    if (!channel || !subscribedRef.current) return;

    if (isExcludedAdmin()) {
      channel.untrack().catch(() => {});
      return;
    }

    channel
      .track({
        role: 'visitor',
        path: pathname || '/',
        updatedAt: Date.now(),
      })
      .catch(() => {});
  }, [pathname]);

  return null;
}
