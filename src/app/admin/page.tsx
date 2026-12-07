'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import LiveVisitorsCard from '@/components/admin/LiveVisitorsCard';

interface StatsData {
  posts: { total: number; rehab: number; bankruptcy: number; successStory?: number };
  leads: { total: number; pending: number; today?: number };
  consultations: { total: number; pending: number; today?: number };
  boardQna: { total: number; pending: number; today?: number };
  reviews: { total: number };
  analytics?: { todayVisits?: number; todayUniqueVisitors?: number; todayPageViews?: number };
  summary?: { totalPending?: number; todayTotalInquiries?: number };
  recent: {
    leads: any[];
    consultations: any[];
    boardQna: any[];
  };
}

interface ToastMessage {
  id: string;
  title: string;
  desc: string;
  time: string;
  type: 'LEAD' | 'CONSULTATION';
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800 border border-amber-200',
  CONTACTED: 'bg-blue-100 text-blue-800 border border-blue-200',
  IN_PROGRESS: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
  COMPLETED: 'bg-green-100 text-green-800 border border-green-200',
  CANCELLED: 'bg-gray-100 text-gray-500 border border-gray-200',
  ANSWERED: 'bg-green-100 text-green-800 border border-green-200',
};

const statusLabel: Record<string, string> = {
  PENDING: '대기중',
  CONTACTED: '연락완료',
  IN_PROGRESS: '진행중',
  COMPLETED: '완료',
  CANCELLED: '취소',
  ANSWERED: '답변완료',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [err, setErr] = useState('');
  
  // 알림 사운드 및 토스트 설정
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  
  // 모달 상태
  const [selectedItem, setSelectedItem] = useState<{
    item: any;
    itemType: 'LEAD' | 'CONSULTATION' | 'BOARD_QNA';
  } | null>(null);
  const [modalUpdating, setModalUpdating] = useState(false);
  const [qnaReplyInput, setQnaReplyInput] = useState('');
  const [qnaReplySaving, setQnaReplySaving] = useState(false);

  // 이전 데이터 캐싱용 Ref (신규 유입 감지)
  const prevLeadsRef = useRef<any[]>([]);
  const prevConsultsRef = useRef<any[]>([]);

  // 사운드 알림음 톤 생성 (Web Audio API 활용 - 리소스 완전 무결)
  const playAlertChime = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, ctx.currentTime);
      gain1.gain.setValueAtTime(0.12, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.45);
      osc1.start();
      osc1.stop(ctx.currentTime + 0.45);
      
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(659.25, ctx.currentTime);
        gain2.gain.setValueAtTime(0.12, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.55);
        osc2.start();
        osc2.stop(ctx.currentTime + 0.55);
      }, 140);
    } catch (e) {
      console.warn('Audio play failed:', e);
    }
  };

  const fetchStats = async (isSilent = false, force = false) => {
    if (!isSilent) {
      if (stats) setIsRefreshing(true);
      else setLoading(true);
    }
    try {
      const url = force ? '/api/admin/stats?force=true' : '/api/admin/stats';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      
      // 신규 유입 감지 로직 (ID 비교)
      if (stats !== null) {
        const newLeads = data.recent.leads.filter((nl: any) => 
          prevLeadsRef.current.length > 0 && 
          !prevLeadsRef.current.some((ol: any) => ol.id === nl.id)
        );
        const newConsults = data.recent.consultations.filter((nc: any) => 
          prevConsultsRef.current.length > 0 && 
          !prevConsultsRef.current.some((oc: any) => oc.id === nc.id)
        );

        if (newLeads.length > 0 || newConsults.length > 0) {
          playAlertChime();
          
          const newToasts: ToastMessage[] = [];
          newLeads.forEach((nl: any) => {
            newToasts.push({
              id: Math.random().toString(),
              title: '🆕 신규 빠른 상담(리드) 접수!',
              desc: `${nl.name}님 (${nl.preferredType || '미분류'})의 리드가 도착했습니다.`,
              time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
              type: 'LEAD',
            });
          });
          newConsults.forEach((nc: any) => {
            newToasts.push({
              id: Math.random().toString(),
              title: `🆕 신규 ${nc.type === 'VISIT' ? '방문' : '전화'} 상담 신청!`,
              desc: `${nc.name}님 (${nc.type === 'VISIT' ? '방문예약' : nc.category || '미분류'})의 신청이 접수되었습니다.`,
              time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
              type: 'CONSULTATION',
            });
          });
          
          setToasts(prev => [...newToasts, ...prev].slice(0, 5));
        }
      }

      prevLeadsRef.current = data.recent.leads;
      prevConsultsRef.current = data.recent.consultations;

      setStats(data);
      // 세션 스토리지에 캐시하여 다음 대시보드 탭 진입 시 0초 즉시 렌더링(SWR)
      try {
        sessionStorage.setItem('admin_stats_cache', JSON.stringify(data));
      } catch {}

      setLastUpdated(new Date().toLocaleTimeString('ko-KR'));
      setErr('');
    } catch {
      setErr('통계를 불러오지 못했습니다. DB 연결 또는 세션 상태를 확인하세요.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const savedSound = localStorage.getItem('admin_sound_alert');
    if (savedSound !== null) {
      setSoundEnabled(savedSound === 'true');
    }

    // SWR 캐시 즉각 복원: 대시보드 클릭 시 로딩 스켈레톤 없이 0초 만에 기존 데이터를 즉시 표출
    try {
      const cached = sessionStorage.getItem('admin_stats_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        setStats(parsed);
        setLoading(false);
        prevLeadsRef.current = parsed.recent?.leads || [];
        prevConsultsRef.current = parsed.recent?.consultations || [];
        // 백그라운드에서 최신 데이터 무음 갱신
        fetchStats(true);
      } else {
        fetchStats(false);
      }
    } catch {
      fetchStats(false);
    }
    
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchStats(true);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const toggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    localStorage.setItem('admin_sound_alert', String(nextVal));
    if (nextVal) {
      playAlertChime();
    }
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleUpdateStatusInModal = async (newStatus: string) => {
    if (!selectedItem) return;
    setModalUpdating(true);
    const { item, itemType } = selectedItem;
    
    try {
      const endpoint = itemType === 'LEAD' 
        ? `/api/admin/leads/${item.id}` 
        : `/api/admin/consultations/${item.id}`;
        
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      
      if (!res.ok) throw new Error('Update failed');
      
      await fetchStats(true);
      setSelectedItem(null);
    } catch {
      alert('상태 변경에 실패했습니다. 관리자 권한을 체크하십시오.');
    } finally {
      setModalUpdating(false);
    }
  };

  const handleSaveQnaReplyInModal = async () => {
    if (!selectedItem || selectedItem.itemType !== 'BOARD_QNA') return;
    if (!qnaReplyInput.trim()) {
      alert('답변 내용을 입력해주세요.');
      return;
    }
    setQnaReplySaving(true);
    try {
      const res = await fetch(`/api/admin/board/${selectedItem.item.id}/reply`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ replyContent: qnaReplyInput.trim() }),
      });
      if (!res.ok) throw new Error('Reply failed');
      alert('답변이 성공적으로 등록되었습니다.');
      await fetchStats(true);
      setSelectedItem(null);
    } catch {
      alert('답변 저장에 실패했습니다.');
    } finally {
      setQnaReplySaving(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const getKoreaTodayStr = () => {
    const offset = 9 * 60 * 60 * 1000; 
    const krDate = new Date(Date.now() + offset);
    return krDate.toISOString().split('T')[0];
  };

  const getTodayVisitors = () => {
    if (!stats) return [];
    if (Array.isArray((stats.recent as any)?.todayVisitors)) {
      return (stats.recent as any).todayVisitors;
    }
    const todayStr = getKoreaTodayStr();
    return stats.recent.consultations.filter((item: any) => 
      item.type === 'VISIT' && 
      item.visitDate && 
      item.visitDate.startsWith(todayStr)
    );
  };

  const todayVisitors = getTodayVisitors();
  const totalPending = stats?.summary?.totalPending ?? (
    (stats?.leads.pending || 0) + (stats?.consultations.pending || 0) + (stats?.boardQna.pending || 0)
  );

  const statCards = stats ? [
    { 
      label: 'About 개인회생 글', 
      value: stats.posts.rehab, 
      sub: `발행 칼럼 ${stats.posts.rehab}건`, 
      color: 'from-blue-600 to-indigo-700', 
      icon: '⚖️', 
      link: '/admin/columns?cat=REHAB',
      badge: null
    },
    { 
      label: 'About 개인파산 글', 
      value: stats.posts.bankruptcy, 
      sub: `발행 칼럼 ${stats.posts.bankruptcy}건`, 
      color: 'from-emerald-600 to-teal-700', 
      icon: '💸', 
      link: '/admin/columns?cat=BANKRUPTCY',
      badge: null
    },
    { 
      label: '성공사례 관리', 
      value: stats.posts.successStory || 0, 
      sub: '의뢰인 승소·탕감 사례', 
      color: 'from-purple-600 to-violet-700', 
      icon: '🏆', 
      link: '/admin/columns?cat=SUCCESS_STORY',
      badge: '핵심 전환'
    },
    { 
      label: '상담 신청 (전화/방문)', 
      value: stats.consultations.total, 
      sub: `대기 ${stats.consultations.pending}건`, 
      color: 'from-[#A67C52] to-[#8B6840]', 
      icon: '📞', 
      link: '/admin/consultations',
      badge: stats.consultations.today ? `오늘 +${stats.consultations.today}` : null
    },
    { 
      label: '빠른 상담 (리드)', 
      value: stats.leads.total, 
      sub: `대기 ${stats.leads.pending}건`, 
      color: 'from-orange-500 to-amber-600', 
      icon: '📌', 
      link: '/admin/leads',
      badge: stats.leads.today ? `오늘 +${stats.leads.today}` : null
    },
    { 
      label: '게시판 문의', 
      value: stats.boardQna.total, 
      sub: `미답변 ${stats.boardQna.pending}건`, 
      color: 'from-green-600 to-emerald-700', 
      icon: '💬', 
      link: '/admin/board',
      badge: stats.boardQna.today ? `오늘 +${stats.boardQna.today}` : null
    },
    { 
      label: '오늘 홈페이지 방문', 
      value: stats.analytics?.todayUniqueVisitors ?? stats.analytics?.todayVisits ?? 0, 
      sub: `순 방문자(UV) · 조회수 ${(stats.analytics?.todayPageViews ?? stats.analytics?.todayVisits ?? 0).toLocaleString()}회`, 
      color: 'from-cyan-600 to-blue-700', 
      icon: '📈', 
      link: '/admin/statistics',
      badge: '실시간'
    },
    { 
      label: '의뢰인 후기', 
      value: stats.reviews.total, 
      sub: '누적 공개 후기 관리', 
      color: 'from-pink-500 to-rose-600', 
      icon: '⭐', 
      link: '/admin/reviews',
      badge: null
    },
  ] : [];

  if (loading) return (
    <div className="space-y-8 animate-pulse">
      <div>
        <h1 className="text-2xl font-bold text-[var(--primary)]">관리자 대시보드</h1>
        <p className="text-[var(--primary)]/50 text-sm mt-1">실시간 통계 및 관제 엔진 활성화 중...</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-32 bg-gray-200 rounded-2xl" />
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-7 relative">
      {/* 헤더 및 알림 컨트롤러 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-[var(--border)] shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[var(--primary)] flex items-center gap-2">
            <span>💻</span> 관리자 통합 관제 센터
          </h1>
          <p className="text-[var(--primary)]/60 text-sm mt-1 font-medium">법무사 김형근 사무소 실시간 통합 현황 브리핑</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* 수동 새로고침 버튼 */}
          <button
            onClick={() => fetchStats(false, true)}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all border border-gray-200 disabled:opacity-50"
            title="데이터 즉시 새로고침"
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              fill="none" 
              viewBox="0 0 24 24" 
              strokeWidth={2} 
              stroke="currentColor" 
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#A67C52]' : ''}`}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            <span>{isRefreshing ? '갱신 중...' : '지금 새로고침'}</span>
          </button>

          {/* 사운드 활성 토글 */}
          <button 
            onClick={toggleSound}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border shadow-sm ${
              soundEnabled 
                ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' 
                : 'bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100'
            }`}
          >
            <span>{soundEnabled ? '🔔 알림음 On' : '🔕 알림음 Off'}</span>
            <div className={`w-2 h-2 rounded-full ${soundEnabled ? 'bg-amber-500 animate-ping' : 'bg-gray-300'}`} />
          </button>

          <div className="text-right pl-2 border-l border-gray-200">
            <p className="text-[10px] text-gray-400 font-medium">마지막 동기화</p>
            <p className="font-bold text-gray-800 text-xs">{lastUpdated || new Date().toLocaleTimeString('ko-KR')}</p>
          </div>
        </div>
      </div>

      {err && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium flex items-center gap-2">
          <span>⚠️</span>
          <span>{err}</span>
        </div>
      )}

      {/* 긴급 관제 배너: 미처리 업무가 있을 때 즉각 조치 유도 */}
      {totalPending > 0 && (
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white rounded-2xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-white/20 rounded-xl flex items-center justify-center shrink-0 backdrop-blur-sm">
              <span className="text-2xl animate-pulse">🚨</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-white/25 px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wide">Action Required</span>
                <span className="text-xs text-amber-100 font-medium">실시간 미처리 상담 관제</span>
              </div>
              <h2 className="text-base font-bold mt-0.5">
                신속한 의뢰인 연락이 필요한 미처리 업무가 총 <span className="underline decoration-white/60 decoration-2 font-black">{totalPending}건</span> 있습니다.
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stats?.leads.pending ? (
              <Link 
                href="/admin/leads" 
                className="px-3 py-1.5 bg-white text-orange-700 text-xs font-bold rounded-xl hover:bg-orange-50 transition-colors shadow-sm"
              >
                리드 대기 ({stats.leads.pending}건)
              </Link>
            ) : null}
            {stats?.consultations.pending ? (
              <Link 
                href="/admin/consultations" 
                className="px-3 py-1.5 bg-white text-amber-800 text-xs font-bold rounded-xl hover:bg-amber-50 transition-colors shadow-sm"
              >
                상담 대기 ({stats.consultations.pending}건)
              </Link>
            ) : null}
            {stats?.boardQna.pending ? (
              <Link 
                href="/admin/board" 
                className="px-3 py-1.5 bg-white text-emerald-800 text-xs font-bold rounded-xl hover:bg-emerald-50 transition-colors shadow-sm"
              >
                게시판 미답변 ({stats.boardQna.pending}건)
              </Link>
            ) : null}
          </div>
        </div>
      )}

      {/* 실시간 홈페이지 접속자 관제 카드 (Supabase Realtime Presence — DB 쓰기 0건) */}
      <LiveVisitorsCard />

      {/* 오늘(Today) 실시간 접수 펄스 바 */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100/80">
            <div className="flex items-center justify-between text-xs text-blue-700 font-semibold mb-1">
              <span>오늘 순 방문자 (UV)</span>
              <span>📈</span>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-blue-950">{(stats.analytics?.todayUniqueVisitors ?? stats.analytics?.todayVisits ?? 0).toLocaleString()} <span className="text-xs font-normal text-blue-600">명</span></p>
              <span className="text-[11px] font-bold text-blue-600/80">(조회 {(stats.analytics?.todayPageViews ?? stats.analytics?.todayVisits ?? 0).toLocaleString()}회)</span>
            </div>
          </div>

          <div className="p-3 bg-orange-50/60 rounded-xl border border-orange-100/80">
            <div className="flex items-center justify-between text-xs text-orange-700 font-semibold mb-1">
              <span>오늘 빠른 상담(리드)</span>
              <span>📌</span>
            </div>
            <p className="text-2xl font-black text-orange-950">{stats.leads.today || 0} <span className="text-xs font-normal text-orange-600">건</span></p>
          </div>

          <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100/80">
            <div className="flex items-center justify-between text-xs text-amber-700 font-semibold mb-1">
              <span>오늘 전화/방문 상담</span>
              <span>📞</span>
            </div>
            <p className="text-2xl font-black text-amber-950">{stats.consultations.today || 0} <span className="text-xs font-normal text-amber-600">건</span></p>
          </div>

          <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100/80">
            <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold mb-1">
              <span>오늘 게시판 문의</span>
              <span>💬</span>
            </div>
            <p className="text-2xl font-black text-emerald-950">{stats.boardQna.today || 0} <span className="text-xs font-normal text-emerald-600">건</span></p>
          </div>
        </div>
      )}

      {/* 강화 기능 1: 오늘의 방문 상담 현황 브리핑 */}
      {todayVisitors.length > 0 && (
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="flex h-3.5 w-3.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-purple-600"></span>
              </span>
              <h2 className="text-base font-bold text-purple-900">📅 오늘 예정된 방문 상담 일정 ({todayVisitors.length}건)</h2>
            </div>
            <span className="text-xs font-semibold text-purple-700 bg-purple-100 px-3 py-1 rounded-lg">
              오늘: {getKoreaTodayStr()}
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {todayVisitors.map((visitor: any) => (
              <div 
                key={visitor.id} 
                onClick={() => setSelectedItem({ item: visitor, itemType: 'CONSULTATION' })}
                className="bg-white p-4 rounded-xl border border-purple-200 hover:border-purple-400 hover:shadow-md cursor-pointer transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-purple-950 text-sm">{visitor.name} 의뢰인</span>
                  <span className="text-xs font-extrabold text-purple-800 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-md">
                    {visitor.visitTime || '시간 미지정'}
                  </span>
                </div>
                <div className="text-xs text-purple-900/60 font-medium space-y-1">
                  <p>📞 {visitor.phone}</p>
                  <p>📍 지역: {visitor.location || '미입력'}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-purple-600/70 mt-3 font-semibold">💡 방문 30분 전 의뢰인에게 전화를 드려 방문 안내를 도와주시면 더욱 신뢰를 드립니다.</p>
        </div>
      )}

      {/* 통계 카드 (8개 그리드) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link key={card.label} href={card.link} className="group relative overflow-hidden rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
            <div className={`absolute inset-0 bg-gradient-to-br ${card.color} opacity-95`} />
            <div className="relative p-5 text-white flex flex-col justify-between h-full">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <span className="text-2xl">{card.icon}</span>
                  {card.badge && (
                    <span className="text-[10px] bg-white/20 backdrop-blur-sm text-white px-2 py-0.5 rounded-full font-bold">
                      {card.badge}
                    </span>
                  )}
                </div>
                <p className="text-3xl font-black mb-1">{card.value.toLocaleString()}</p>
                <p className="text-white/90 text-xs font-bold leading-tight">{card.label}</p>
              </div>
              <p className="text-white/70 text-[11px] mt-2.5 font-medium pt-2 border-t border-white/10">{card.sub}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* 최근 활동 목록 (각 목록 행 클릭 시 상세 모달 오픈 기능 장착) */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* 최근 빠른 상담 (리드) */}
          <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-[var(--border)] bg-amber-50/20">
              <h3 className="font-bold text-[var(--primary)] text-sm flex items-center gap-1.5">
                <span>📌</span> 최근 빠른 상담 신청
              </h3>
              <Link href="/admin/leads" className="text-[#A67C52] text-xs font-bold hover:underline">전체보기</Link>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {stats.recent.leads.length === 0 ? (
                <p className="text-center py-8 text-[var(--primary)]/30 text-sm">데이터 없음</p>
              ) : stats.recent.leads.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => setSelectedItem({ item, itemType: 'LEAD' })}
                  className="p-4 hover:bg-amber-50/30 active:bg-amber-50/50 cursor-pointer transition-colors duration-200 group animate-fade-in"
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-bold text-[var(--primary)] text-sm group-hover:text-[#A67C52] transition-colors">{item.name}</p>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusColors[item.status] || 'bg-gray-100 text-gray-500'}`}>
                      {statusLabel[item.status] || item.status}
                    </span>
                  </div>
                  <p className="text-[var(--primary)]/50 text-xs font-semibold">{item.phone} · {item.preferredType || '미분류'} · {formatDate(item.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 최근 전화/방문 상담 */}
          <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-[var(--border)] bg-blue-50/10">
              <h3 className="font-bold text-[var(--primary)] text-sm flex items-center gap-1.5">
                <span>📞</span> 최근 전화/방문 상담 신청
              </h3>
              <Link href="/admin/consultations" className="text-[#A67C52] text-xs font-bold hover:underline">전체보기</Link>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {stats.recent.consultations.length === 0 ? (
                <p className="text-center py-8 text-[var(--primary)]/30 text-sm">데이터 없음</p>
              ) : stats.recent.consultations.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => setSelectedItem({ item, itemType: 'CONSULTATION' })}
                  className="p-4 hover:bg-blue-50/20 active:bg-blue-50/30 cursor-pointer transition-colors duration-200 group animate-fade-in"
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-bold text-[var(--primary)] text-sm group-hover:text-[#A67C52] transition-colors">{item.name}</p>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      item.type === 'PHONE' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                    }`}>
                      {item.type === 'PHONE' ? '전화' : '방문'}
                    </span>
                  </div>
                  <p className="text-[var(--primary)]/50 text-xs font-semibold">
                    {item.phone} · {item.type === 'VISIT' ? (item.visitDate ? `📅 ${item.visitDate.split('T')[0]} ${item.visitTime || ''}` : '방문 예약') : (item.category || '미분류')} · {formatDate(item.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 최근 게시판 Q&A 문의 */}
          <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-[var(--border)] bg-green-50/10">
              <h3 className="font-bold text-[var(--primary)] text-sm flex items-center gap-1.5">
                <span>💬</span> 최근 게시판 문의
              </h3>
              <Link href="/admin/board" className="text-[#A67C52] text-xs font-bold hover:underline">전체보기</Link>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {stats.recent.boardQna.length === 0 ? (
                <p className="text-center py-8 text-[var(--primary)]/30 text-sm">데이터 없음</p>
              ) : stats.recent.boardQna.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => {
                    setQnaReplyInput(item.replyContent || '');
                    setSelectedItem({ item, itemType: 'BOARD_QNA' });
                  }}
                  className="p-4 hover:bg-green-50/20 active:bg-green-50/30 cursor-pointer transition-colors duration-200 group animate-fade-in"
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-bold text-[var(--primary)] text-sm line-clamp-1 group-hover:text-[#A67C52] transition-colors">{item.title}</p>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusColors[item.status] || 'bg-gray-100 text-gray-500'}`}>
                      {statusLabel[item.status] || item.status}
                    </span>
                  </div>
                  <p className="text-[var(--primary)]/50 text-xs font-semibold">{item.author} · {formatDate(item.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* 기능 빠른 접근 */}
      <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] p-6">
        <h3 className="font-bold text-[var(--primary)] mb-4 flex items-center gap-2">
          <span>⚡</span> 관제 센터 퀵 메뉴
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Link href="/admin/columns/write" className="flex flex-col items-center gap-2 p-4 bg-[#A67C52]/5 border border-[#A67C52]/20 rounded-xl hover:bg-[#A67C52]/10 transition-all text-center">
            <span className="text-2xl">✍️</span>
            <span className="text-xs font-bold text-[var(--primary)]">새 칼럼 작성</span>
          </Link>
          <Link href="/admin/columns?cat=SUCCESS_STORY" className="flex flex-col items-center gap-2 p-4 bg-purple-50 border border-purple-100 rounded-xl hover:bg-purple-100 transition-all text-center">
            <span className="text-2xl">🏆</span>
            <span className="text-xs font-bold text-purple-900">성공사례 관리</span>
          </Link>
          <Link href="/admin/statistics" className="flex flex-col items-center gap-2 p-4 bg-cyan-50 border border-cyan-100 rounded-xl hover:bg-cyan-100 transition-all text-center">
            <span className="text-2xl">📈</span>
            <span className="text-xs font-bold text-cyan-900">방문 통계 분석</span>
          </Link>
          <Link href="/admin/consultations" className="flex flex-col items-center gap-2 p-4 bg-blue-50 border border-blue-100 rounded-xl hover:bg-blue-100 transition-all text-center">
            <span className="text-2xl">📞</span>
            <span className="text-xs font-bold text-blue-900">상담 내역 관리</span>
          </Link>
          <Link href="/admin/board" className="flex flex-col items-center gap-2 p-4 bg-green-50 border border-green-100 rounded-xl hover:bg-green-100 transition-all text-center">
            <span className="text-2xl">💬</span>
            <span className="text-xs font-bold text-green-900">게시판 답변</span>
          </Link>
          <Link href="/admin/leads" className="flex flex-col items-center gap-2 p-4 bg-orange-50 border border-orange-100 rounded-xl hover:bg-orange-100 transition-all text-center">
            <span className="text-2xl">📌</span>
            <span className="text-xs font-bold text-orange-900">빠른 리드 관리</span>
          </Link>
        </div>
      </div>

      {/* 우측 하단 신규 알림 토스트 레이아웃 */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 w-80 sm:w-96 pointer-events-none">
        {toasts.map((toast) => (
          <div 
            key={toast.id} 
            className={`p-4 rounded-xl shadow-2xl border flex flex-col gap-1.5 animate-bounce bg-white pointer-events-auto transition-all ${
              toast.type === 'LEAD' ? 'border-orange-200 shadow-orange-100/50' : 'border-blue-200 shadow-blue-100/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-gray-800">{toast.title}</span>
              <button 
                onClick={() => removeToast(toast.id)}
                className="text-gray-400 hover:text-gray-600 transition-colors text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-gray-600 font-semibold">{toast.desc}</p>
            <span className="text-[10px] text-gray-400 font-medium text-right mt-1">{toast.time}</span>
          </div>
        ))}
      </div>

      {/* 강화 기능 2: 대시보드 퀵 액션 상세 모달 시스템 */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100 max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
            
            {/* 모달 헤더 (Deep Navy & Gold 테마로 통일) */}
            <div className="bg-[#0F172A] text-white px-6 py-5 flex items-center justify-between border-b border-[#C5A059]/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#C5A059]/10 border border-[#C5A059]/30 flex items-center justify-center">
                  <span className="text-xl">
                    {selectedItem.itemType === 'LEAD' ? '📌' : selectedItem.itemType === 'CONSULTATION' ? '📞' : '💬'}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    {selectedItem.itemType === 'BOARD_QNA' ? selectedItem.item.author : selectedItem.item.name} 의뢰인 상세 정보
                  </h3>
                  <p className="text-xs text-gray-400">
                    신청일시: {new Date(selectedItem.item.createdAt).toLocaleString('ko-KR')}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedItem(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors text-white"
              >
                ✕
              </button>
            </div>

            {/* 모달 바디 (스크롤 가능) */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-gray-50/50">
              
              {/* 기본 연락 정보 (LEAD 및 CONSULTATION 공통) */}
              {selectedItem.itemType !== 'BOARD_QNA' && (
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                  <h4 className="text-sm font-bold text-[#0F172A] border-b pb-2 flex items-center gap-2">
                    <span>📞</span> 기본 신청 정보
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400 block text-xs">연락처</span>
                      <strong className="text-[#0F172A] text-base">{selectedItem.item.phone}</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-xs">유입 경로</span>
                      <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#0F172A]/5 text-[#0F172A] border border-[#0F172A]/10">
                        {selectedItem.item.source || (selectedItem.itemType === 'LEAD' ? '일반 접수' : '전화/방문 상담')}
                      </span>
                    </div>
                    {selectedItem.item.location && (
                      <div>
                        <span className="text-gray-400 block text-xs">지역</span>
                        <strong className="text-gray-800">{selectedItem.item.location}</strong>
                      </div>
                    )}
                    {selectedItem.itemType === 'CONSULTATION' && selectedItem.item.category && (
                      <div>
                        <span className="text-gray-400 block text-xs">상담 희망 분야</span>
                        <strong className="text-gray-800">{selectedItem.item.category}</strong>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 리드(LEAD) 데이터 노출 - 자가진단 항목 포함 */}
              {selectedItem.itemType === 'LEAD' && (
                <>
                  {selectedItem.item.extraInfo ? (
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-[#0F172A] flex items-center gap-2 px-1">
                        <span>⚖️</span> 1분 자가진단 작성 내역
                      </h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* 카테고리 1: 기초 자격 */}
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
                          <div className="text-xs font-bold text-[#C5A059] flex items-center gap-1.5 uppercase tracking-wider">
                            <span>💼</span> 01. 인적 및 소득 자격
                          </div>
                          <table className="w-full text-sm divide-y divide-gray-100">
                            <tbody>
                              <tr className="py-2 flex justify-between">
                                <td className="text-gray-400">생년월일</td>
                                <td className="font-semibold text-gray-800">{selectedItem.item.extraInfo.birth ? `${selectedItem.item.extraInfo.birth}` : '-'}</td>
                              </tr>
                              <tr className="py-2 flex justify-between">
                                <td className="text-gray-400">현재 직업</td>
                                <td className="font-semibold text-gray-800">{selectedItem.item.extraInfo.occupation || '-'}</td>
                              </tr>
                              <tr className="py-2 flex justify-between">
                                <td className="text-gray-400">월 평균 소득</td>
                                <td className="font-semibold text-[#C5A059]">{selectedItem.item.extraInfo.monthlyIncome || '-'}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* 카테고리 2: 재산 및 채무 */}
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
                          <div className="text-xs font-bold text-[#C5A059] flex items-center gap-1.5 uppercase tracking-wider">
                            <span>💳</span> 02. 재산 및 채무 상황
                          </div>
                          <table className="w-full text-sm divide-y divide-gray-100">
                            <tbody>
                              <tr className="py-2 flex justify-between">
                                <td className="text-gray-400">총 채무 원금</td>
                                <td className="font-bold text-[#e74c3c]">{selectedItem.item.extraInfo.totalDebt || selectedItem.item.debtAmount || '-'}</td>
                              </tr>
                              <tr className="py-2 flex justify-between">
                                <td className="text-gray-400">채권자 수</td>
                                <td className="font-semibold text-gray-800">{selectedItem.item.extraInfo.creditorCount ? `${selectedItem.item.extraInfo.creditorCount}곳` : '-'}</td>
                              </tr>
                              <tr className="py-2 flex justify-between">
                                <td className="text-gray-400">거주 형태</td>
                                <td className="font-semibold text-gray-800">{selectedItem.item.extraInfo.housingType || '-'}</td>
                              </tr>
                              <tr className="py-2 flex justify-between">
                                <td className="text-gray-400">주요 자산 보유</td>
                                <td className="font-semibold text-gray-800">{selectedItem.item.extraInfo.hasMajorAssets || '-'}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* 카테고리 3: 심층 상황 */}
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3 md:col-span-2">
                          <div className="text-xs font-bold text-[#C5A059] flex items-center gap-1.5 uppercase tracking-wider">
                            <span>🚨</span> 03. 면책 이력 및 강제집행 상황
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                            <div className="flex justify-between border-b pb-2 md:border-none md:pb-0">
                              <span className="text-gray-400">주된 채무 사유</span>
                              <strong className="text-gray-800">{selectedItem.item.extraInfo.debtReason || '-'}</strong>
                            </div>
                            <div className="flex justify-between border-b pb-2 md:border-none md:pb-0">
                              <span className="text-gray-400">최근 면책 이력</span>
                              <strong className="text-gray-800">{selectedItem.item.extraInfo.reliefHistory || '-'}</strong>
                            </div>
                            <div className="flex justify-between md:col-span-2 mt-1">
                              <span className="text-gray-400 font-semibold">현재 압류 / 독촉 여부</span>
                              <span className={`px-2 py-0.5 rounded font-bold text-xs ${selectedItem.item.extraInfo.seizureHistory === '진행 중' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>
                                {selectedItem.item.extraInfo.seizureHistory || '-'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* 자가진단 내역이 없는 리드 (퀵상담 등) */
                    <div className="bg-[#FFF8EE] p-5 rounded-2xl border-l-4 border-[#C5A059] flex items-start gap-3">
                      <span className="text-lg">❓</span>
                      <div>
                        <h5 className="font-bold text-sm text-[#7a6040]">자가진단 데이터 없음</h5>
                        <p className="text-xs text-[#7a6040]/80 mt-1">
                          이 신청은 메인 화면의 실시간 퀵 상담위젯 등을 통해 인적 사항과 간단한 상담 내용만을 남긴 리드입니다.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 상세 상담 희망 내용 */}
                  <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-2">
                    <h4 className="text-sm font-bold text-[#0F172A] flex items-center gap-2 border-b pb-2">
                      <span>📝</span> 상세 상담 희망 내용
                    </h4>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed py-2">
                      {selectedItem.item.content || '상세 입력된 상담 내용이 없습니다.'}
                    </p>
                  </div>
                </>
              )}

              {/* 방문/전화상담(CONSULTATION) 데이터 노출 */}
              {selectedItem.itemType === 'CONSULTATION' && (
                <>
                  {selectedItem.item.type === 'VISIT' && (
                    <div className="bg-purple-50 border border-purple-100 p-5 rounded-2xl shadow-sm space-y-3">
                      <h5 className="font-bold text-sm text-purple-950 flex items-center gap-1.5">
                        <span>📅</span> 방문 예약 일정 정보
                      </h5>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-purple-700/60 block text-xs font-semibold">예약 일자</span>
                          <strong className="text-purple-950 font-black">
                            {selectedItem.item.visitDate ? selectedItem.item.visitDate.split('T')[0] : '미정'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-purple-700/60 block text-xs font-semibold">예약 시간</span>
                          <strong className="text-purple-950 font-black">{selectedItem.item.visitTime || '미정'}</strong>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-2">
                    <h4 className="text-sm font-bold text-[#0F172A] flex items-center gap-2 border-b pb-2">
                      <span>📝</span> 상담 문의 및 메모
                    </h4>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed py-2">
                      {selectedItem.item.content || '입력된 상담 내용이 없습니다.'}
                    </p>
                  </div>
                </>
              )}

              {/* 게시판 문의(BOARD_QNA) 데이터 노출 */}
              {selectedItem.itemType === 'BOARD_QNA' && (
                <div className="space-y-4">
                  <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h4 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                        <span>📝</span> 문의 내용
                      </h4>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusColors[selectedItem.item.status] || 'bg-gray-100 text-gray-600'}`}>
                        {statusLabel[selectedItem.item.status] || selectedItem.item.status}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-400">작성자: <span className="font-bold text-gray-700">{selectedItem.item.author}</span></p>
                        {selectedItem.item.isSecret && (
                          <span className="text-[11px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-md font-medium">🔒 비공개 비밀글</span>
                        )}
                      </div>
                      <h5 className="font-bold text-[#0F172A] text-base">{selectedItem.item.title}</h5>
                      <p className="text-xs text-gray-400 mt-3">문의 본문</p>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-100 max-h-48 overflow-y-auto">
                        {selectedItem.item.content}
                      </p>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                          <span>✍️</span> 관리자 답변 직접 작성 / 수정
                        </span>
                        <span className="text-[11px] text-emerald-600 font-semibold">
                          저장 즉시 &apos;답변완료&apos;로 전환됩니다
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        value={qnaReplyInput}
                        onChange={(e) => setQnaReplyInput(e.target.value)}
                        placeholder="대시보드에서 바로 의뢰인 문의에 대한 답변을 입력하실 수 있습니다."
                        className="w-full p-3.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#A67C52] focus:bg-white transition-all leading-relaxed"
                      />
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* 모달 푸터 (상태 변경 및 닫기) */}
            <div className="bg-gray-100 px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200">
              <div className="flex items-center gap-3">
                {selectedItem.itemType !== 'BOARD_QNA' ? (
                  <>
                    <span className="text-sm font-semibold text-[#0F172A]">처리 상태 변경</span>
                    {modalUpdating ? (
                      <span className="text-xs font-bold text-[#A67C52] animate-pulse">처리 중...</span>
                    ) : (
                      <select
                        value={selectedItem.item.status}
                        onChange={(e) => handleUpdateStatusInModal(e.target.value)}
                        className="text-sm border border-gray-300 rounded-xl px-3 py-2 bg-white focus:outline-none focus:border-[#C5A059] font-medium"
                      >
                        {Object.entries(statusLabel)
                          .filter(([k]) => k !== 'ANSWERED') // QNA 전용 제외
                          .map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveQnaReplyInModal}
                      disabled={qnaReplySaving}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 bg-[#A67C52] hover:bg-[#8B6840] text-white rounded-xl transition-colors shadow-sm disabled:opacity-50"
                    >
                      <span>✅</span>
                      <span>{qnaReplySaving ? '답변 저장 중...' : '답변 바로 저장하기'}</span>
                    </button>
                    <Link
                      href="/admin/board"
                      onClick={() => setSelectedItem(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-xl transition-colors"
                    >
                      <span>게시판 관리로 이동</span>
                    </Link>
                  </div>
                )}
              </div>
              <button 
                onClick={() => setSelectedItem(null)}
                className="px-5 py-2.5 bg-[#0F172A] text-white hover:bg-[#1E293B] rounded-xl text-sm font-bold transition-colors"
              >
                닫기
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
