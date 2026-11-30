'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatSourceLabel, formatStatusLabel } from '@/lib/adminUtils';

export type PrintSheetKind = 'PHONE' | 'VISIT' | 'BOARD' | 'LEAD';

export interface ConsultationPrintData {
  kind: PrintSheetKind;
  id: string;
  name: string;
  phone: string;
  location?: string | null;
  email?: string | null;
  createdAt: string;
  status: string;
  source?: string | null;
  // 전화/방문 상담 전용
  category?: string | null;
  visitDate?: string | null;
  visitTime?: string | null;
  // 리드/자가진단 전용
  debtAmount?: string | null;
  preferredType?: string | null;
  extraInfo?: Record<string, any> | null;
  // 게시판 상담 전용
  title?: string | null;
  isSecret?: boolean;
  replyContent?: string | null;
  // 공통 본문 및 관리자 메모
  content?: string | null;
  adminMemo?: string | null;
}

export function triggerConsultationPrint(
  setPrintData: (data: ConsultationPrintData) => void,
  data: ConsultationPrintData
) {
  setPrintData(data);
  setTimeout(() => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }, 120);
}

export default function ConsultationPrintSheet({ data }: { data: ConsultationPrintData | null }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !data || typeof document === 'undefined') return null;

  const formatDateTime = (s?: string | null) => {
    if (!s) return '-';
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const nowStr = formatDateTime(new Date().toISOString());

  const getBadgeLabel = (): string => {
    if (data.kind === 'PHONE') return '실시간 전화 상담';
    if (data.kind === 'VISIT') return '방문 상담 예약';
    if (data.kind === 'BOARD') return '1:1 게시판 상담';
    if (data.source?.toUpperCase().includes('DIAGNOSIS') || data.extraInfo) {
      return '1분 자가진단 (리드)';
    }
    return '빠른 상담 (리드)';
  };

  const getSourceDisplay = (): string => {
    if (data.kind === 'PHONE') return '전화 상담 페이지 (/qna/phone)';
    if (data.kind === 'VISIT') return '방문 예약 페이지 (/qna/visit)';
    if (data.kind === 'BOARD') return '게시판 상담 (/qna/board)';
    return formatSourceLabel(data.source);
  };

  const getPreferredScheduleOrType = (): string => {
    if (data.kind === 'VISIT') {
      const datePart = data.visitDate ? data.visitDate.split('T')[0] : '날짜 미지정';
      return `${datePart} ${data.visitTime || ''}`.trim();
    }
    if (data.kind === 'PHONE') {
      return data.category ? `희망분야: ${data.category}` : '즉시 통화 희망';
    }
    if (data.kind === 'LEAD') {
      return data.preferredType || '개인회생 / 개인파산 검토';
    }
    return data.isSecret ? '비공개 문의' : '공개 문의';
  };

  const extra = data.extraInfo || {};

  const sheetElement = (
    <div id="admin-consultation-print-root" className="admin-print-sheet-only" aria-hidden="true">
      <div className="print-a4-container">
        {/* 1. 문서 헤더 */}
        <header className="print-header">
          <div className="print-header-left">
            <div className="print-doc-label">CLIENT CONSULTATION INTAKE FORM</div>
            <h1 className="print-doc-title">의뢰인 상담 접수표</h1>
          </div>
          <div className="print-header-right">
            <div className="print-type-badge">{getBadgeLabel()}</div>
            <div className="print-meta-table">
              <div><strong>접수일시:</strong> {formatDateTime(data.createdAt)}</div>
              <div><strong>처리상태:</strong> {formatStatusLabel(data.status)}</div>
              <div><strong>출력일시:</strong> {nowStr}</div>
            </div>
          </div>
        </header>

        {/* 2. 기본 인적 사항 표 (2열 그리드) */}
        <section className="print-section">
          <h2 className="print-section-title">Ⅰ. 기본 인적 및 접수 사항</h2>
          <table className="print-table">
            <tbody>
              <tr>
                <th>의뢰인 성함</th>
                <td className="font-bold">{data.name || '-'}</td>
                <th>연락처</th>
                <td className="font-bold">{data.phone || '-'}</td>
              </tr>
              <tr>
                <th>거주 지역</th>
                <td>{data.location || extra.location || '-'}</td>
                <th>유입 경로</th>
                <td>{getSourceDisplay()}</td>
              </tr>
              <tr>
                <th>
                  {data.kind === 'VISIT'
                    ? '희망 방문일시'
                    : data.kind === 'PHONE'
                    ? '희망 상담분야'
                    : data.kind === 'LEAD'
                    ? '희망 제도 / 총 채무'
                    : '이메일 / 공개여부'}
                </th>
                <td colSpan={3}>
                  {data.kind === 'LEAD'
                    ? `${data.preferredType || '미지정'} / 총 채무액: ${extra.totalDebt || data.debtAmount || '-'}`
                    : data.kind === 'BOARD'
                    ? `${data.email || '이메일 미입력'} (${data.isSecret ? '비밀글' : '공개글'})`
                    : getPreferredScheduleOrType()}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 3. 세부 상담 내역 섹션 (유형별 동적 렌더링) */}
        {data.kind === 'LEAD' && (
          <section className="print-section">
            <h2 className="print-section-title">Ⅱ. 자가진단 및 채무·소득 세부 내역</h2>
            <table className="print-table">
              <tbody>
                <tr>
                  <th colSpan={4} className="print-sub-th">01. 신체 및 소득 현황</th>
                </tr>
                <tr>
                  <th>생년월일 / 연령</th>
                  <td>{extra.birth || '-'}</td>
                  <th>직업(소득) 유형</th>
                  <td>{extra.occupation || '-'}</td>
                </tr>
                <tr>
                  <th>월 평균 소득</th>
                  <td colSpan={3} className="font-bold">{extra.monthlyIncome || '-'}</td>
                </tr>

                <tr>
                  <th colSpan={4} className="print-sub-th">02. 채무 및 재산 상황</th>
                </tr>
                <tr>
                  <th>총 채무 규모</th>
                  <td className="font-bold">{extra.totalDebt || data.debtAmount || '-'}</td>
                  <th>채권자 수 / 유형</th>
                  <td>{extra.creditorCount ? `${extra.creditorCount}곳` : (data.preferredType || '-')}</td>
                </tr>
                <tr>
                  <th>거주 유형</th>
                  <td>{extra.housingType || '-'}</td>
                  <th>주요 자산 보유</th>
                  <td>{extra.hasMajorAssets || '-'}</td>
                </tr>

                <tr>
                  <th colSpan={4} className="print-sub-th">03. 법적 이력 및 특수 상황</th>
                </tr>
                <tr>
                  <th>주된 채무 사유</th>
                  <td>{extra.debtReason || '-'}</td>
                  <th>최근 면책 이력</th>
                  <td>{extra.reliefHistory || '-'}</td>
                </tr>
                <tr>
                  <th>연체·독촉·압류 상태</th>
                  <td colSpan={3} className="font-bold">{extra.seizureHistory || '-'}</td>
                </tr>
              </tbody>
            </table>

            <div className="print-content-box" style={{ marginTop: '8px' }}>
              <div className="print-content-label">상담 문의 및 접수 요약</div>
              <div className="print-content-body">
                {data.content || '별도 입력된 문의 메모가 없습니다.'}
              </div>
            </div>
          </section>
        )}

        {(data.kind === 'PHONE' || data.kind === 'VISIT') && (
          <section className="print-section">
            <h2 className="print-section-title">Ⅱ. 전화 / 방문 상담 신청 세부 내역</h2>
            <table className="print-table">
              <tbody>
                <tr>
                  <th>상담 구분</th>
                  <td className="font-bold">{data.kind === 'VISIT' ? '방문 상담 예약' : '실시간 전화 상담'}</td>
                  <th>희망 절차 / 일시</th>
                  <td className="font-bold">{getPreferredScheduleOrType()}</td>
                </tr>
              </tbody>
            </table>
            <div className="print-content-box" style={{ marginTop: '8px' }}>
              <div className="print-content-label">의뢰인 작성 문의 내용</div>
              <div className="print-content-body print-content-body-tall">
                {data.content || '별도 입력된 문의 내용이 없습니다.'}
              </div>
            </div>
          </section>
        )}

        {data.kind === 'BOARD' && (
          <section className="print-section">
            <h2 className="print-section-title">Ⅱ. 1:1 게시판 상담 문의 및 답변 내역</h2>
            <div className="print-content-box">
              <div className="print-content-label">게시글 제목: {data.title || '-'}</div>
              <div className="print-content-body">
                {data.content || '작성된 본문이 없습니다.'}
              </div>
            </div>
            {data.replyContent && (
              <div className="print-content-box" style={{ marginTop: '8px' }}>
                <div className="print-content-label">관리자 등록 답변 내용</div>
                <div className="print-content-body">
                  {data.replyContent}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 4. 관리자 상담 기록 및 수기 메모란 (실무 핵심) */}
        <section className="print-section">
          <h2 className="print-section-title">Ⅲ. 관리자 상담 기록 및 수기 메모</h2>
          {data.adminMemo && data.adminMemo.trim() && (
            <div className="print-content-box" style={{ marginBottom: '8px' }}>
              <div className="print-content-label">시스템 저장 내부 메모</div>
              <div className="print-content-body">
                {data.adminMemo}
              </div>
            </div>
          )}

          <div className="print-handwriting-box">
            <div className="print-handwriting-header">
              <span>[상담 진행 및 수기 메모란]</span>
              <span className="print-handwriting-sub">상담자: ________________  |  상담일시: 2026. ____. ____.  |  수임여부: [  ] 진행  [  ] 보류  [  ] 재통화</span>
            </div>
            <div className="print-handwriting-lines">
              <div className="print-line" />
              <div className="print-line" />
              <div className="print-line" />
              <div className="print-line" />
              <div className="print-line" />
              <div className="print-line" />
            </div>
          </div>
        </section>

        {/* 5. 문서 푸터 */}
        <footer className="print-footer">
          <span>All About 회생·파산 | 법무사 김형근 사무소 (대외비 · 개인정보 보호 문서)</span>
          <span>대표전화: 02-6405-6363</span>
        </footer>
      </div>
    </div>
  );

  return createPortal(sheetElement, document.body);
}
