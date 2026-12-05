'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import {
  LIVE_VISITORS_CHANNEL,
  LiveVisitorsSummary,
  summarizePresenceState,
} from '@/lib/realtimePresence';

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'unavailable';

/**
 * 관리자 대시보드 전용 '실시간 접속자' 관제 카드
 * - Supabase Realtime Presence 구독 전용(관리자 본인은 track하지 않아 집계에서 100% 제외)
 * - DB 쓰기 및 Vercel API 폴링이 전혀 발생하지 않는 초경량 실시간 모니터링
 */
export default function LiveVisitorsCard() {
  const [summary, setSummary] = useState<LiveVisitorsSummary>({
    totalVisitors: 0,
    pageBreakdown: [],
  });
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [isManualSyncing, setIsManualSyncing] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const syncFromChannel = useCallback((channel: RealtimeChannel | null) => {
    if (!channel) return;
    const state = channel.presenceState() as Record<string, Array<Record<string, any>>>;
    setSummary(summarizePresenceState(state));
    setLastSyncedAt(
      new Date().toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
  }, []);

  const connectChannel = useCallback(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setStatus('unavailable');
      return null;
    }

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    setStatus('connecting');
    const channel = supabase.channel(LIVE_VISITORS_CHANNEL);
    channelRef.current = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        syncFromChannel(channel);
      })
      .on('presence', { event: 'join' }, () => {
        syncFromChannel(channel);
      })
      .on('presence', { event: 'leave' }, () => {
        syncFromChannel(channel);
      })
      .subscribe((subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          setStatus('connected');
          syncFromChannel(channel);
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT' || subStatus === 'CLOSED') {
          setStatus('disconnected');
        }
      });

    return channel;
  }, [syncFromChannel]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const channel = connectChannel();

    return () => {
      if (supabase && channel) {
        supabase.removeChannel(channel);
      }
      channelRef.current = null;
    };
  }, [connectChannel]);

  const handleManualRefresh = () => {
    setIsManualSyncing(true);
    if (status !== 'connected' || !channelRef.current) {
      connectChannel();
    } else {
      syncFromChannel(channelRef.current);
    }
    setTimeout(() => setIsManualSyncing(false), 350);
  };

  return (
    <div className="bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white rounded-2xl p-5 border border-[#C5A059]/35 shadow-md">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* 좌측: LIVE 표시등 + 실시간 접속자 수 */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex flex-col items-center justify-center shrink-0">
            <span className="flex h-3 w-3 relative mb-0.5">
              {status === 'connected' && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-3 w-3 ${
                  status === 'connected'
                    ? 'bg-emerald-400'
                    : status === 'connecting'
                    ? 'bg-amber-400'
                    : 'bg-gray-400'
                }`}
              />
            </span>
            <span className="text-[9px] font-black tracking-wider text-emerald-300">LIVE</span>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#E5C158]">실시간 홈페이지 접속자</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/75 font-semibold">
                {status === 'connected'
                  ? '실시간 연결됨 · DB 쓰기 0건'
                  : status === 'connecting'
                  ? '실시간 채널 연결 중...'
                  : status === 'unavailable'
                  ? 'Realtime 설정 확인 필요'
                  : '재연결 필요'}
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-3xl font-black text-white tracking-tight">
                {summary.totalVisitors.toLocaleString()}
                <span className="text-sm font-bold text-white/70 ml-1">명</span>
              </p>
              <span className="text-xs text-white/50 font-medium">
                (관리자 제외 · 현재 페이지 열람 중)
              </span>
            </div>
          </div>
        </div>

        {/* 중앙: 현재 보고 있는 페이지별 인원 요약 */}
        <div className="flex-1 lg:px-4 lg:border-x lg:border-white/10">
          <p className="text-[11px] font-bold text-white/60 mb-2">현재 열람 중인 페이지별 인원</p>
          {summary.pageBreakdown.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {summary.pageBreakdown.slice(0, 6).map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/10 text-xs font-semibold text-white"
                >
                  <span className="text-white/85">{item.label}</span>
                  <strong className="text-[#E5C158] font-black">{item.count}명</strong>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-white/45 font-medium">
              현재 홈페이지에 접속 중인 일반 방문자가 없습니다.
            </p>
          )}
        </div>

        {/* 우측: 마지막 갱신 시각 + 수동 새로고침 버튼 */}
        <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
          <div className="text-left lg:text-right">
            <p className="text-[10px] text-white/45 font-medium">마지막 갱신</p>
            <p className="text-xs font-bold text-white/90">{lastSyncedAt || '-'}</p>
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isManualSyncing}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 transition-all disabled:opacity-50"
            title="실시간 접속자 상태 수동 갱신"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className={`w-3.5 h-3.5 ${isManualSyncing ? 'animate-spin text-[#E5C158]' : ''}`}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
              />
            </svg>
            <span>새로고침</span>
          </button>
        </div>
      </div>
    </div>
  );
}
