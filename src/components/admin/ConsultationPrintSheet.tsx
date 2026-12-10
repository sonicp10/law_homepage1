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
function Chk({ label, checked = false }: { label: string; checked?: boolean }) {
  return <span className="print-chk-item">{checked ? '[✓]' : '[ ]'} {label}</span>;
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
      return data.preferredType || '';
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
  const getClientInquiryContent = (): string | null => {
    if (hasVal(extra.additionalMemo)) {
      return String(extra.additionalMemo).trim();
    }
    if (!data.content || !data.content.trim()) return null;
    const raw = data.content.trim();
    if (data.kind === 'LEAD' && (raw.startsWith('소득유형:') || raw.startsWith('사유:'))) {
      return null;
    }
    return raw;
  };

  const clientInquiryContent = getClientInquiryContent();

  // DB 값 기반 체크박스 자동 매칭 헬퍼 (1~6번 상담일지 전 항목 연동)
  const occupationStr = String(extra.occupation || '');
  const isSalaried = occupationStr.includes('직장') || occupationStr.includes('급여');
  const isBusiness = occupationStr.includes('자영') || occupationStr.includes('사업');
  const isOtherJob = hasVal(occupationStr) && !isSalaried && !isBusiness;

  const maritalStr = String(extra.maritalStatus || '');
  const isMarried = maritalStr.includes('기혼');
  const isSingle = maritalStr.includes('미혼');
  const isDivorced = maritalStr.includes('이혼');

  const dependentsStr = String(extra.dependents || extra.familyCount || '');
  const hasDependents = hasVal(dependentsStr) && !dependentsStr.includes('없음') && !dependentsStr.includes('1인');
  const noDependents = hasVal(dependentsStr) && (dependentsStr.includes('없음') || dependentsStr.includes('1인'));

  const housingStr = String(extra.housingType || '');
  const isMonthlyRent = housingStr.includes('월세');
  const isJeonse = housingStr.includes('전세');
  const isOwned = housingStr.includes('자가');
  const isFreeHousing = housingStr.includes('무상');

  const assetsList: string[] = Array.isArray(extra.assets) ? extra.assets : [];
  const assetsStr = assetsList.length > 0 ? assetsList.join(', ') : String(extra.hasMajorAssets || '');
  const hasCarAsset = assetsStr.includes('차량');
  const hasInsuranceAsset = assetsStr.includes('보험');
  const hasRealEstateAsset = assetsStr.includes('부동산');
  const hasBusinessAsset = assetsStr.includes('사업설비') || assetsStr.includes('재고');

  const debtTypesList: string[] = Array.isArray(extra.debtTypes) ? extra.debtTypes : [];
  const debtTypesStr = debtTypesList.length > 0 ? debtTypesList.join(', ') : String(extra.debtComposition || extra.creditorType || '');
  const hasTaxDebt = debtTypesStr.includes('세금') || debtTypesStr.includes('조세') || debtTypesStr.includes('건보');
  const hasBankCardDebt = debtTypesStr.includes('은행') || debtTypesStr.includes('카드') || debtTypesStr.includes('신용');
  const hasFourthTierDebt = debtTypesStr.includes('4금융') || debtTypesStr.includes('저축은행') || debtTypesStr.includes('대부');
  const hasPrivateLoanDebt = debtTypesStr.includes('사채');
  const hasJointGuarantee = debtTypesStr.includes('연대보증');

  const debtReasonsText =
    Array.isArray(extra.debtReasons) && extra.debtReasons.length > 0
      ? extra.debtReasons.join(', ')
      : hasVal(extra.debtReason)
      ? String(extra.debtReason)
      : '';

  const specialList: string[] = Array.isArray(extra.specialConditions) ? extra.specialConditions : [];
  const hasLegalAidSpecial = specialList.some((c) => c.includes('60세') || c.includes('기초수급') || c.includes('차상위') || c.includes('장애인'));
  const hasShortTermSpecial = specialList.some((c) => c.includes('30세') || c.includes('한부모') || c.includes('2자녀') || c.includes('전세사기'));
  const hasRecentLoanSpecial =
    specialList.some((c) => c.includes('최근 1년 이내 신규 대출')) ||
    (hasVal(extra.recentLoans) && !String(extra.recentLoans).includes('없음'));

  const reliefStr = String(extra.reliefHistory || '');
  const hasNoReliefHistory = reliefStr === '없음' || reliefStr.includes('없음');
  const hasRehabHistory = reliefStr.includes('개인회생');
  const hasBankruptcyHistory = reliefStr.includes('파산');
  const hasCreditRecoveryHistory = reliefStr.includes('신용회복');

  const totalDebtVal = extra.totalDebt || data.debtAmount;

  const sheetElement = (
    <div id="admin-consultation-print-root" className="admin-print-sheet-only" aria-hidden="true">
      <div className="print-a4-container">
        {/* 문서 헤더 */}
        <header className="print-header">
          <div className="print-header-left">
            <div className="print-doc-label">CLIENT CONSULTATION INTAKE LOG</div>
            <h1 className="print-doc-title">의뢰인 상담 접수표 (상담일지)</h1>
          </div>
          <div className="print-header-right">
            <div className="print-type-badge">{getBadgeLabel()}</div>
            <div className="print-meta-table">
              <div><strong>접수일시:</strong> {formatDateTime(data.createdAt)} {' | '} <strong>처리상태:</strong> {formatStatusLabel(data.status)}</div>
              <div><strong>출력일시:</strong> {nowStr}</div>
            </div>
          </div>
        </header>

        {/* 기본 인적 사항 */}
        <section className="print-section">
          <table className="print-table">
            <UnifiedColGroup />
            <tbody>
              <tr>
                <th>의뢰인 성함</th>
                <td className="font-bold">{data.name || '익명'}</td>
                <th>연락처</th>
                <td className="font-bold">{data.phone || '-'}</td>
              </tr>
              <tr>
                <th>거주 지역(관할)</th>
                <td>
                  {hasVal(resolvedLocation)
                    ? `${resolvedLocation} / ${resolveJurisdictionCourt(resolvedLocation)}`
                    : `(          시/도        시/군/구) / ${resolveJurisdictionCourt('')}`}
                </td>
                <th>유입 경로</th>
                <td>{getSourceDisplay()}</td>
              </tr>
              {(data.kind === 'VISIT' || data.kind === 'PHONE' || data.kind === 'BOARD' || hasVal(data.preferredType) || hasVal(extra.seizureHistory)) && (
                <tr>
                  <th>
                    {data.kind === 'VISIT'
                      ? '희망 방문일시'
                      : data.kind === 'PHONE'
                      ? '희망 상담분야'
                      : data.kind === 'BOARD'
                      ? '게시글 / 공개여부'
                      : '희망 제도 / 연체'}
                  </th>
                  <td colSpan={3}>
                    {data.kind === 'BOARD' ? (
                      <>
                        <strong>{data.title || '-'}</strong>
                        <span className="print-chk-item"> ({data.email || '이메일 미입력'} · {data.isSecret ? '비밀글' : '공개글'})</span>
                      </>
                    ) : data.kind === 'LEAD' ? (
                      <>
                        {hasVal(data.preferredType) ? (
                          <span className="print-db-badge">{data.preferredType}</span>
                        ) : (
                          <>
                            <Chk label="개인회생" />
                            <Chk label="개인파산" />
                          </>
                        )}
                        {hasVal(extra.seizureHistory) && (
                          <span className="print-chk-item"><strong>연체·압류:</strong> {extra.seizureHistory}</span>
                        )}
                      </>
                    ) : (
                      <strong>{getPreferredScheduleOrType()}</strong>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* 의뢰인 작성 문의 내용(전화/방문/게시판/리드 추가 메모)이 있을 경우 표시 */}
          {clientInquiryContent && (
            <div className="print-content-box" style={{ marginTop: '6px' }}>
              <div className="print-content-label">의뢰인 작성 문의 내용</div>
              <div className="print-content-body">{clientInquiryContent}</div>
            </div>
          )}
          {data.kind === 'BOARD' && data.replyContent && (
            <div className="print-content-box" style={{ marginTop: '6px' }}>
              <div className="print-content-label">관리자 등록 답변 내용</div>
              <div className="print-content-body">{data.replyContent}</div>
            </div>
          )}
        </section>

        {/* 1. 직업 (나이 60세 이상 소송구조 가능) */}
        <section className="print-section">
          <h2 className="print-section-title">1. 직업 (나이 60세 이상 소송구조 가능)</h2>
          <table className="print-table">
            <UnifiedColGroup />
            <tbody>
              <tr>
                <th>
                  본인
                  <span className="print-th-sub">
                    {hasVal(extra.birth || extra.age) ? `연령: ${extra.birth || extra.age}` : '나이: 만 (   )세'}
                  </span>
                </th>
                <td colSpan={3}>
                  <div>
                    <Chk label="급여소득자" checked={isSalaried} />
                    <Chk label="사업소득자" checked={isBusiness} />
                    <Chk label="기타" checked={isOtherJob} />
                    {hasVal(occupationStr) && (
                      <span className="print-db-badge">입력: {occupationStr}</span>
                    )}
                  </div>
                  <div className="print-field-row">
                    <span className="print-chk-item">직장명: ( ________________ )</span>
                    <span className="print-chk-item">기간: {hasVal(extra.employmentTenure) ? <strong>{extra.employmentTenure}</strong> : '( ____년 ____개월 )'}</span>
                    <span className="print-chk-item">급여: {hasVal(extra.monthlyIncome) ? <strong>{extra.monthlyIncome}</strong> : '( __________만원 )'}</span>
                    <span className="print-chk-item">퇴직금: ( __________만원 )</span>
                  </div>
                </td>
              </tr>
              <tr>
                <th>배우자</th>
                <td colSpan={3}>
                  <div>
                    <Chk label="급여소득자" />
                    <Chk label="사업소득자" />
                    <Chk label="기타" />
                  </div>
                  <div className="print-field-row">
                    <span className="print-chk-item">직장명: ( ________________ )</span>
                    <span className="print-chk-item">기간: ( ____년 ____개월 )</span>
                    <span className="print-chk-item">급여: ( __________만원 )</span>
                    <span className="print-chk-item">퇴직금: ( __________만원 )</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 2. 결혼 및 가족관계 */}
        <section className="print-section">
          <h2 className="print-section-title">2. 결혼 및 가족관계</h2>
          <table className="print-table">
            <UnifiedColGroup />
            <tbody>
              <tr>
                <th>혼인 여부</th>
                <td>
                  <Chk label="기혼" checked={isMarried} />
                  <Chk label="미혼" checked={isSingle} />
                  <Chk label="이혼" checked={isDivorced} />
                  {hasVal(maritalStr) && !isMarried && !isSingle && !isDivorced && (
                    <span className="print-db-badge">{maritalStr}</span>
                  )}
                </td>
                <th>
                  자녀부양
                  <span className="print-th-sub">19세 미만 및 21세 미만 미자립 성년</span>
                </th>
                <td>
                  <Chk label={hasDependents ? `유 (${dependentsStr})` : '유 (   명)'} checked={hasDependents} />
                  <Chk label="무" checked={noDependents} />
                </td>
              </tr>
              <tr>
                <th>
                  가족관계
                  <span className="print-th-sub">부모 나이, 형제관계 등</span>
                </th>
                <td colSpan={3} className="print-blank-line">
                  <span className="print-chk-item">부( ___세 ) / 모( ___세 ) / 형제·자매( _____________________________________________ )</span>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 3. 재산사항 (본인 / 배우자 구분 기입) */}
        <section className="print-section">
          <h2 className="print-section-title">3. 재산사항 (본인 / 배우자 구분 기입)</h2>
          <table className="print-table">
            <UnifiedColGroup />
            <tbody>
              <tr>
                <th>1. 주거지 유형</th>
                <td colSpan={3}>
                  <div>
                    <Chk label="월세" checked={isMonthlyRent} />
                    <Chk label="전세" checked={isJeonse} />
                    <Chk label="자가" checked={isOwned} />
                    <Chk label="무상거주" checked={isFreeHousing} />
                    {hasVal(extra.depositAndRent) && (
                      <span className="print-db-badge">{extra.depositAndRent}</span>
                    )}
                  </div>
                  <span className="print-sub-note">
                    ※ 월임대료, 별제권부 전세자금대출, 주택담보대출, 전기·수도·가스요금 지속 지급 소명 시 추가 주거비 인정(서울회생법원)
                  </span>
                </td>
              </tr>
              <tr>
                <th>주거지 (본인)</th>
                <td className="print-blank-line">
                  {hasVal(extra.depositAndRent) ? extra.depositAndRent : '보증금: ( ________ ) / 월세: ( ______ )'}
                </td>
                <th>주거지 (배우자)</th>
                <td className="print-blank-line">보증금: ( ________ ) / 월세: ( ______ )</td>
              </tr>
              <tr>
                <th>
                  2. 차량 (본인)
                  <span className="print-th-sub">년식, 소유자, 환가예상액, 저당설정</span>
                </th>
                <td className="print-blank-line">
                  {hasCarAsset ? <span className="print-db-badge">✓ 보유 선택 (상세 확인)</span> : ''}
                </td>
                <th>
                  차량 (배우자)
                  <span className="print-th-sub">년식, 소유자, 환가예상액, 저당설정</span>
                </th>
                <td className="print-blank-line" />
              </tr>
              <tr>
                <th>
                  3. 보험 (본인)
                  <span className="print-th-sub">예상해약환급금</span>
                </th>
                <td className="print-blank-line">
                  {hasInsuranceAsset ? <span className="print-db-badge">✓ 보유 선택 (해약환급금 확인)</span> : ''}
                </td>
                <th>
                  보험 (배우자)
                  <span className="print-th-sub">예상해약환급금</span>
                </th>
                <td className="print-blank-line" />
              </tr>
              <tr>
                <th>
                  4. 부동산 (본인)
                  <span className="print-th-sub">종류[토지·건물·집합건물], 권리[소유·질·전세권], 환가액, 담보</span>
                </th>
                <td className="print-blank-line">
                  {hasRealEstateAsset ? <span className="print-db-badge">✓ 보유 선택 (시세·담보 확인)</span> : ''}
                </td>
                <th>
                  부동산 (배우자)
                  <span className="print-th-sub">종류·권리종류·환가예상액·담보설정</span>
                </th>
                <td className="print-blank-line">
                  {hasVal(extra.spouseAssets) ? extra.spouseAssets : ''}
                </td>
              </tr>
              <tr>
                <th>
                  5. 사업자산 (본인)
                  <span className="print-th-sub">사업설비, 재고, 비품, 대여금, 매출금 (사업자)</span>
                </th>
                <td className="print-blank-line">
                  {hasBusinessAsset ? <span className="print-db-badge">✓ 보유 선택 (설비·재고 확인)</span> : ''}
                </td>
                <th>
                  사업자산 (배우자)
                  <span className="print-th-sub">사업설비, 재고, 비품, 대여금, 매출금</span>
                </th>
                <td className="print-blank-line" />
              </tr>
            </tbody>
          </table>
        </section>

        {/* 4. 채무 */}
        <section className="print-section">
          <h2 className="print-section-title">4. 채무</h2>
          <table className="print-table">
            <UnifiedColGroup />
            <tbody>
              <tr>
                <th>채권사 유형</th>
                <td colSpan={3}>
                  <Chk label="조세" checked={hasTaxDebt} />
                  <Chk label="은행 및 카드" checked={hasBankCardDebt} />
                  <Chk label="4금융" checked={hasFourthTierDebt} />
                  <Chk label="사채" checked={hasPrivateLoanDebt} />
                  <Chk label="기타" />
                  {hasVal(debtTypesStr) && (
                    <span className="print-db-badge">입력: {debtTypesStr}</span>
                  )}
                </td>
              </tr>
              <tr>
                <th>총 채무액</th>
                <td className="font-bold">
                  {hasVal(totalDebtVal)
                    ? totalDebtVal
                    : <span className="print-chk-item">약 ( ____________ )만원</span>}
                </td>
                <th>연대보증</th>
                <td>
                  <Chk label="유" checked={hasJointGuarantee} />
                  <Chk label="무" />
                </td>
              </tr>
              <tr>
                <th>채권 발생원인</th>
                <td colSpan={3} className="print-blank-line">
                  {hasVal(debtReasonsText) ? <strong>{debtReasonsText}</strong> : ''}
                </td>
              </tr>
              <tr>
                <th>
                  최근 채무
                  <span className="print-th-sub">총 원금의 100분의 40 이하 여부</span>
                </th>
                <td colSpan={3}>
                  <Chk label="해당없음" />
                  <Chk label="있음" checked={hasRecentLoanSpecial} />
                  <span className="print-chk-item">(약 ________만원 / 사용처: ____________________________ )</span>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 5. 기타사항 (소송구조 및 3년 미만 변제기간 단축 대상 체크) */}
        <section className="print-section">
          <h2 className="print-section-title">5. 기타사항 (소송구조 및 3년 미만 변제기간 단축 대상 체크)</h2>
          <table className="print-table">
            <UnifiedColGroup />
            <tbody>
              <tr>
                <th>소송구조 대상</th>
                <td colSpan={3}>
                  {hasLegalAidSpecial && (
                    <span className="print-db-badge">✓ 자가진단 해당 체크 (세부 확인)</span>
                  )}
                  <Chk label="기초생활수급자" />
                  <Chk label="차상위계층" />
                  <Chk label="한부모가정" />
                  <Chk label="장애인" />
                </td>
              </tr>
              <tr>
                <th>
                  3년 미만 변제기간
                  <span className="print-th-sub">단축 가능자</span>
                </th>
                <td colSpan={3}>
                  {hasShortTermSpecial && (
                    <span className="print-db-badge">✓ 자가진단 해당 체크 (세부 확인)</span>
                  )}
                  <Chk label="65세 이상 노인" />
                  <Chk label="장애의 정도가 심한 장애인" />
                  <Chk label="30세 미만 청년" />
                  <Chk label="한부모가족 부/모" />
                  <Chk label="2명 이상 미성년 자녀 양육" />
                  <Chk label="전세사기피해자(서울회생법원)" />
                </td>
              </tr>
              <tr>
                <th>관련 증빙 확인</th>
                <td colSpan={3}>
                  <Chk label="진단서" />
                  <Chk label="소견서" />
                  <Chk label="기초수급자증명서" />
                  <Chk label="한부모가정증명서" />
                  <Chk label="장애인등록증(복지카드)" />
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 6. 과거경력 */}
        <section className="print-section">
          <h2 className="print-section-title">6. 과거경력</h2>
          <table className="print-table">
            <UnifiedColGroup />
            <tbody>
              <tr>
                <th>면책·조정 이력</th>
                <td colSpan={3}>
                  <span className="print-chk-item"><strong>개인회생:</strong></span>
                  <Chk label="유" checked={hasRehabHistory} />
                  <Chk label="무" checked={hasNoReliefHistory} />
                  <span className="print-chk-item">| <strong>파산면책:</strong></span>
                  <Chk label="유" checked={hasBankruptcyHistory} />
                  <Chk label="무" checked={hasNoReliefHistory} />
                  <span className="print-chk-item">| <strong>신용회복:</strong></span>
                  <Chk label="유" checked={hasCreditRecoveryHistory} />
                  <Chk label="무" checked={hasNoReliefHistory} />
                  {hasVal(reliefStr) && (
                    <span className="print-db-badge">입력: {reliefStr}</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 7. 실무 참고 박스 (2열 나란히 배치) */}
        <section className="print-section">
          <div className="print-ref-grid">
            <div className="print-ref-box">
              <div className="print-ref-title">[개인파산 주의할 3가지] 체크</div>
              <ul className="print-ref-list">
                <li><strong>1. 재산:</strong> 자산은닉, 잘못된 처분, 편파변제, 명의변경(보험·보증금), 이혼 재산분할, 상속재산 협의분할</li>
                <li><strong>2. 소득:</strong> 소득 허위신고, 타인명의 사업, 타인명의 소득, 최저생계비 대상</li>
                <li><strong>3. 소비:</strong> 과대한 낭비, 과대한 도박, 과대한 사행행위, 주식·가상화폐 등</li>
              </ul>
            </div>
            <div className="print-ref-box">
              <div className="print-ref-title">[※ 동사무소 발급 서류 안내]</div>
              <div className="print-ref-docs">
                주민등록등본, 주민등록초본(원초본), 혼인관계증명서(상세), 가족관계증명서(상세), 세목별과세증명서(최근 5년치), 인감증명서(채권사+3통), 인감도장, 신분증사본
              </div>
            </div>
          </div>
        </section>

        {/* 8. 관리자 상담 기록 및 수기 메모 (장문 메모 시 다중 페이지 자동 분할 + 7줄 넉넉한 수기 필기 박스) */}
        <section className="print-section print-section-memo">
          <h2 className="print-section-title">8. 관리자 상담 기록 및 수기 메모</h2>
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
              <div className="print-line" />
            </div>
          </div>
        </section>

        {/* 문서 푸터 */}
        <footer className="print-footer">
          <span>2026년 &nbsp;&nbsp;&nbsp;&nbsp;월 &nbsp;&nbsp;&nbsp;&nbsp;일</span>
          <span>법무사 김형근 사무소 (대표전화: 02-6405-6363)</span>
        </footer>
      </div>
    </div>
  );

  return createPortal(sheetElement, document.body);
}
