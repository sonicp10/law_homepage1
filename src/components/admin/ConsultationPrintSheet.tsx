'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  formatSourceLabel,
  formatStatusLabel,
  resolveJurisdictionCourt,
} from '@/lib/adminUtils';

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

// 모든 2열(4컬럼) 데이터 테이블의 세로 구분선을 문서 상단부터 하단까지 100% 일직선으로 통일하는 공통 <colgroup>
function UnifiedColGroup() {
  return (
    <colgroup>
      <col style={{ width: '18%' }} />
      <col style={{ width: '32%' }} />
      <col style={{ width: '18%' }} />
      <col style={{ width: '32%' }} />
    </colgroup>
  );
}

// 체크박스와 단어가 절대 중간에 끊기지 않고 통째로 다음 줄로 넘어가도록 감싸는 헬퍼
function Chk({ label }: { label: string }) {
  return <span className="print-chk-item">[ ] {label}</span>;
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
  const resolvedLocation = data.location || extra.location || '';

  // DB 입력값이 유효한지 검사
  const hasVal = (val: any): boolean => {
    if (val === undefined || val === null) return false;
    const str = String(val).trim();
    return Boolean(str && str !== '-');
  };

  // 자가진단 자동 생성 요약("소득유형: ... / 월소득: ...")과 의뢰인이 실제 작성한 순수 문의 메모를 구분
  const getCustomLeadMemo = (): string | null => {
    if (!data.content || !data.content.trim()) return null;
    const raw = data.content.trim();
    if (raw.startsWith('소득유형:') || raw.startsWith('사유:')) {
      return null;
    }
    return raw;
  };

  const customLeadMemo = getCustomLeadMemo();

  const renderDiagnosisSummaryBar = () => (
    <div className="print-diagnosis-check-bar">
      <span className="print-chk-item"><strong>[실무 진단 요약]</strong></span>
      <span>
        <Chk label="개인회생 유리" />
        <Chk label="개인파산 유리" />
      </span>
      <span className="print-chk-item">예상 변제기간: ( ____ )개월</span>
      <span className="print-chk-item">예상 월변제금: ( ________ )만원</span>
      <span className="print-chk-item">예상 수임료: ( ________ )만원</span>
    </div>
  );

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
              <div><strong>접수일시:</strong> {formatDateTime(data.createdAt)} {' | '} <strong>처리상태:</strong> {formatStatusLabel(data.status)}</div>
              <div><strong>출력일시:</strong> {nowStr}</div>
            </div>
          </div>
        </header>

        {/* 2. 기본 인적 사항 표 (2열 그리드 - colgroup 18% / 32% / 18% / 32% 강제 적용) */}
        <section className="print-section">
          <h2 className="print-section-title">Ⅰ. 기본 인적 및 접수 사항</h2>
          <table className="print-table">
            <UnifiedColGroup />
            <tbody>
              <tr>
                <th>의뢰인 성함</th>
                <td className="font-bold">{data.name || '-'}</td>
                <th>연락처</th>
                <td className="font-bold">{data.phone || '-'}</td>
              </tr>
              <tr>
                <th>거주 지역</th>
                <td>{hasVal(resolvedLocation) ? resolvedLocation : '(              시/도            시/군/구)'}</td>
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
                    ? '희망 제도 / 관할'
                    : '이메일 / 공개여부'}
                </th>
                <td colSpan={3}>
                  {data.kind === 'LEAD' ? (
                    <>
                      {hasVal(data.preferredType) ? (
                        <strong className="mr-2">{data.preferredType}</strong>
                      ) : (
                        <>
                          <Chk label="개인회생" />
                          <Chk label="개인파산" />
                        </>
                      )}
                      <span className="print-chk-item">/ {resolveJurisdictionCourt(resolvedLocation)}</span>
                    </>
                  ) : data.kind === 'BOARD' ? (
                    `${data.email || '이메일 미입력'} (${data.isSecret ? '비밀글' : '공개글'})  /  ${resolveJurisdictionCourt(resolvedLocation)}`
                  ) : (
                    `${getPreferredScheduleOrType()}  /  ${resolveJurisdictionCourt(resolvedLocation)}`
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 3. 세부 상담 내역 섹션 (유형별 동적 렌더링 - colgroup 18% / 32% / 18% / 32% 동일 적용) */}
        {data.kind === 'LEAD' && (
          <section className="print-section">
            <h2 className="print-section-title">Ⅱ. 자가진단 및 채무·소득 세부 내역</h2>
            <table className="print-table">
              <UnifiedColGroup />
              <tbody>
                {/* 01. 신체 및 소득 현황 (최저생계비 및 변제 여력 산정용) */}
                <tr>
                  <th colSpan={4} className="print-sub-th">01. 신체 및 소득 현황 (최저생계비 및 변제 여력 산정용)</th>
                </tr>
                <tr>
                  <th>생년월일 / 연령</th>
                  <td>
                    {hasVal(extra.birth || extra.age)
                      ? (extra.birth || extra.age)
                      : <span className="print-chk-item">19( ____ )년생 / 만 ( ____ )세</span>}
                  </td>
                  <th>직업(소득) 유형</th>
                  <td>
                    {hasVal(extra.occupation) ? (
                      <strong>{extra.occupation}</strong>
                    ) : (
                      <>
                        <Chk label="직장인" />
                        <Chk label="자영업" />
                        <Chk label="프리랜서" />
                        <Chk label="무직" />
                      </>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>월 평균 소득</th>
                  <td className="font-bold">
                    {hasVal(extra.monthlyIncome)
                      ? extra.monthlyIncome
                      : <span className="print-chk-item">월 약 ( __________ )만원</span>}
                  </td>
                  <th>부양가족 수</th>
                  <td>
                    {hasVal(extra.dependents || extra.familyCount) ? (
                      extra.dependents || extra.familyCount
                    ) : (
                      <>
                        <span className="print-chk-item">본인포함 ( __ )인</span>
                        <span className="print-chk-item">[자녀:( __ )명 / 부모:( __ )명]</span>
                      </>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>혼인 / 배우자소득</th>
                  <td>
                    {hasVal(extra.maritalStatus) ? (
                      extra.maritalStatus
                    ) : (
                      <>
                        <Chk label="미혼" />
                        <Chk label="기혼" />
                        <span className="print-chk-item">(배우자소득:</span>
                        <Chk label="유" />
                        <Chk label="무)" />
                      </>
                    )}
                  </td>
                  <th>재직기간 / 급여압류</th>
                  <td>
                    {hasVal(extra.employmentTenure) ? (
                      extra.employmentTenure
                    ) : (
                      <>
                        <span className="print-chk-item">재직 ( __ )년 ( __ )월</span>
                        <span className="print-chk-item">| 압류:</span>
                        <Chk label="유" />
                        <Chk label="무" />
                      </>
                    )}
                  </td>
                </tr>

                {/* 02. 채무 및 재산 상황 (청산가치 보장 및 비면책채권 확인용) */}
                <tr>
                  <th colSpan={4} className="print-sub-th">02. 채무 및 재산 상황 (청산가치 보장 및 비면책채권 확인용)</th>
                </tr>
                <tr>
                  <th>총 채무 규모</th>
                  <td className="font-bold">
                    {hasVal(extra.totalDebt || data.debtAmount)
                      ? (extra.totalDebt || data.debtAmount)
                      : <span className="print-chk-item">총 약 ( ____________ )만원</span>}
                  </td>
                  <th>채권자 수 / 유형</th>
                  <td>
                    {hasVal(extra.creditorCount) ? (
                      `${extra.creditorCount}곳`
                    ) : hasVal(extra.creditorType) ? (
                      extra.creditorType
                    ) : (
                      <span className="print-chk-item">약 ( ____ )곳 / 주채권:( __________ )</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>거주 유형</th>
                  <td>
                    {hasVal(extra.housingType) ? (
                      extra.housingType
                    ) : (
                      <>
                        <Chk label="월세" />
                        <Chk label="전세" />
                        <Chk label="자가" />
                        <Chk label="무상거주" />
                      </>
                    )}
                  </td>
                  <th>주요 자산 보유</th>
                  <td>
                    {hasVal(extra.hasMajorAssets) ? (
                      extra.hasMajorAssets
                    ) : (
                      <>
                        <Chk label="없음" />
                        <Chk label="부동산" />
                        <Chk label="차량" />
                        <Chk label="기타" />
                      </>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>임차보증금 / 월세</th>
                  <td>
                    {hasVal(extra.depositAndRent) ? (
                      extra.depositAndRent
                    ) : (
                      <>
                        <span className="print-chk-item">보증금:( ________ )만원</span>
                        <span className="print-chk-item">/ 월세:( ______ )만원</span>
                      </>
                    )}
                  </td>
                  <th>채무 세부 구성</th>
                  <td>
                    {hasVal(extra.debtComposition) ? (
                      extra.debtComposition
                    ) : (
                      <>
                        <Chk label="신용·카드" />
                        <Chk label="담보대출" />
                        <Chk label="개인사채" />
                        <Chk label="세금·건보료체납" />
                      </>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>배우자 명의 재산</th>
                  <td colSpan={3}>
                    {hasVal(extra.spouseAssets) ? (
                      extra.spouseAssets
                    ) : (
                      <>
                        <Chk label="없음" />
                        <Chk label="부동산" />
                        <Chk label="차량" />
                        <Chk label="예금·보험·보증금" />
                        <span className="print-chk-item">(약 ____________ 만원)</span>
                      </>
                    )}
                  </td>
                </tr>

                {/* 03. 법적 이력 및 특수 상황 (금지명령 시급성 및 면책불허가 리스크 점검용) */}
                <tr>
                  <th colSpan={4} className="print-sub-th">03. 법적 이력 및 특수 상황 (금지명령 시급성 및 면책불허가 리스크 점검용)</th>
                </tr>
                <tr>
                  <th>주된 채무 사유</th>
                  <td>
                    {hasVal(extra.debtReason) ? (
                      extra.debtReason
                    ) : (
                      <>
                        <Chk label="생활비" />
                        <Chk label="사업" />
                        <Chk label="주식·코인" />
                        <Chk label="보증·사기" />
                      </>
                    )}
                  </td>
                  <th>최근 면책 이력</th>
                  <td>
                    {hasVal(extra.reliefHistory) ? (
                      extra.reliefHistory
                    ) : (
                      <>
                        <Chk label="없음" />
                        <Chk label="있음" />
                        <span className="print-chk-item">(면책연도: 20____년경)</span>
                      </>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>연체·독촉 상태</th>
                  <td>
                    {hasVal(extra.seizureHistory) ? (
                      <strong>{extra.seizureHistory}</strong>
                    ) : (
                      <>
                        <Chk label="연체·독촉중" />
                        <Chk label="연체직전" />
                        <Chk label="해당없음" />
                      </>
                    )}
                  </td>
                  <th>소송·압류 통지</th>
                  <td>
                    {hasVal(extra.legalNoticeStatus) ? (
                      extra.legalNoticeStatus
                    ) : (
                      <>
                        <Chk label="해당없음" />
                        <Chk label="지급명령·소장" />
                        <Chk label="통장·유체동산압류" />
                      </>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>최근 1년 신규대출</th>
                  <td colSpan={3}>
                    {hasVal(extra.recentLoans) ? (
                      extra.recentLoans
                    ) : (
                      <>
                        <Chk label="없음" />
                        <Chk label="있음" />
                        <span className="print-chk-item">(약 ____________ 만원 / 주 사용처: ____________________________________ )</span>
                      </>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>최근 1~2년 처분</th>
                  <td colSpan={3}>
                    {hasVal(extra.recentAssetDisposal) ? (
                      extra.recentAssetDisposal
                    ) : (
                      <>
                        <Chk label="없음" />
                        <Chk label="부동산·차량 매도" />
                        <Chk label="보험해약" />
                        <Chk label="가족·지인 송금/증여" />
                      </>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* 하단 요약 행 정비 (좌우 외곽선 width: 100%, box-sizing: border-box 일치) */}
            <div className="print-content-box" style={{ marginTop: '8px' }}>
              {customLeadMemo && (
                <>
                  <div className="print-content-label">의뢰인 추가 문의 메모</div>
                  <div className="print-content-body">
                    {customLeadMemo}
                  </div>
                </>
              )}
              {renderDiagnosisSummaryBar()}
            </div>
          </section>
        )}

        {(data.kind === 'PHONE' || data.kind === 'VISIT') && (
          <section className="print-section">
            <h2 className="print-section-title">Ⅱ. 전화 / 방문 상담 신청 및 기초 채무·소득 체크</h2>
            <table className="print-table">
              <UnifiedColGroup />
              <tbody>
                <tr>
                  <th>상담 구분</th>
                  <td className="font-bold">{data.kind === 'VISIT' ? '방문 상담 예약' : '실시간 전화 상담'}</td>
                  <th>희망 절차 / 일시</th>
                  <td className="font-bold">{getPreferredScheduleOrType()}</td>
                </tr>
                <tr>
                  <th>직업 / 월 소득</th>
                  <td>
                    <Chk label="직장인" />
                    <Chk label="자영업" />
                    <Chk label="무직" />
                    <span className="print-chk-item">(월 ________ 만원)</span>
                  </td>
                  <th>부양가족 / 혼인</th>
                  <td>
                    <span className="print-chk-item">본인포함 ( __ )인 /</span>
                    <Chk label="미혼" />
                    <Chk label="기혼" />
                  </td>
                </tr>
                <tr>
                  <th>총 채무 / 채권자</th>
                  <td><span className="print-chk-item">약 ( __________ )만원 / ( ____ )곳</span></td>
                  <th>보증금 / 주요재산</th>
                  <td>
                    <span className="print-chk-item">보증금 ( ________ )만원 / 재산:</span>
                    <Chk label="유" />
                    <Chk label="무" />
                  </td>
                </tr>
                <tr>
                  <th>연체·압류 / 대출</th>
                  <td colSpan={3}>
                    <span className="print-chk-item">연체·압류:</span>
                    <Chk label="유" />
                    <Chk label="무" />
                    <span className="print-chk-item">| 최근 1년 대출·처분:</span>
                    <Chk label="없음" />
                    <Chk label="있음" />
                    <span className="print-chk-item">(사유: ________________________ )</span>
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="print-content-box" style={{ marginTop: '8px' }}>
              <div className="print-content-label">의뢰인 작성 문의 내용</div>
              <div className="print-content-body">
                {data.content || '별도 입력된 문의 내용이 없습니다.'}
              </div>
              {renderDiagnosisSummaryBar()}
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
            <div className="print-content-box" style={{ marginTop: '8px' }}>
              {renderDiagnosisSummaryBar()}
            </div>
          </section>
        )}

        {/* 4. 관리자 상담 기록 및 수기 메모란 (장문 메모 시 다중 페이지 자동 분할 + 7줄 넉넉한 수기 필기 박스) */}
        <section className="print-section print-section-memo">
          <h2 className="print-section-title">Ⅲ. 관리자 상담 기록 및 수기 메모</h2>
          {data.adminMemo && data.adminMemo.trim() && (
            <div className="print-content-box print-memo-flow-box" style={{ marginBottom: '8px' }}>
              <div className="print-content-label">시스템 저장 내부 메모</div>
              <div className="print-memo-flow-body">
                {data.adminMemo}
              </div>
            </div>
          )}

          <div className="print-handwriting-box">
            <div className="print-handwriting-header">
              <span>[상담 진행 및 수기 메모란]</span>
              <span className="print-handwriting-sub">
                상담자: ______________  |  상담일시: 2026. ____. ____.  |  수임여부: <Chk label="진행" /><Chk label="보류" /><Chk label="재통화" />
              </span>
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

        {/* 5. 문서 푸터 (position: fixed 없이 일반 문서 흐름 맨 끝에 자연스럽게 배치) */}
        <footer className="print-footer">
          <span>All About 회생·파산 | 법무사 김형근 사무소 (대외비 · 개인정보 보호 문서)</span>
          <span>대표전화: 02-6405-6363</span>
        </footer>
      </div>
    </div>
  );

  return createPortal(sheetElement, document.body);
}
