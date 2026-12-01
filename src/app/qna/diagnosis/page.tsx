'use client';

import React, { useState, useEffect } from 'react';
import { formatPhone, formatPrice } from '@/lib/utils';
import { kakaoPixelEvent } from '@/components/analytics/KakaoPixel';
import { reportGoogleAdsConversion } from '@/components/analytics/GoogleAdsTag';
import PrivacyModal from '@/components/PrivacyModal';

type Step = 1 | 2 | 3 | 4;

interface DiagnosisFormState {
  // 1단계 (1/3) — 직업·소득 및 가족 현황
  occupation: string;
  monthlyIncome: string;
  maritalStatus: string;
  dependents: string;

  // 2단계 (2/3) — 재산·채무 및 특이사항
  housingType: string;
  assets: string[];
  totalDebt: string;
  debtTypes: string[];
  debtReasons: string[];
  reliefHistory: string;
  specialConditions: string[];

  // 3단계 (3/3) — 결과 확인 및 연락처 입력
  name: string;
  phone: string;
  location: string;
  additionalMemo: string;
  privacyAgreed: boolean;
}

const OCCUPATION_OPTIONS = [
  '급여소득자(직장인)',
  '사업소득자(자영업)',
  '프리랜서·일용직',
  '무직·기타',
] as const;

const INCOME_PRESETS = [
  '소득 없음 (무직)',
  '150만원 미만',
  '150만 ~ 250만원',
  '250만 ~ 350만원',
  '350만원 이상',
] as const;

const MARITAL_OPTIONS = ['미혼', '기혼', '이혼'] as const;
const DEPENDENT_OPTIONS = ['없음(본인 1인)', '1명', '2명 이상'] as const;

const HOUSING_OPTIONS = ['월세', '전세', '자가', '무상거주(가족집 등)'] as const;
const ASSET_OPTIONS = ['없음', '부동산', '차량', '보험(해약환급금)', '사업설비·재고'] as const;
const DEBT_PRESETS = ['3천만원 미만', '3천만 ~ 5천만원', '5천만 ~ 1억원', '1억 ~ 3억원', '3억원 이상'] as const;
const DEBT_TYPE_OPTIONS = [
  '은행·카드',
  '저축은행·대부(4금융)',
  '개인사채',
  '세금·건보료 체납',
  '연대보증',
] as const;
const DEBT_REASON_OPTIONS = [
  '생활비·병원비',
  '사업 실패',
  '투자(주식·코인)',
  '사기·보증 피해',
  '기타',
] as const;
const RELIEF_HISTORY_OPTIONS = [
  '없음',
  '개인회생 이력 있음',
  '파산면책 이력 있음',
  '신용회복 이력 있음',
] as const;
const SPECIAL_CONDITION_OPTIONS = [
  {
    value: '60세 이상 / 기초수급·차상위·장애인',
    label: '60세 이상 / 기초수급·차상위·장애인',
    badge: '소송구조 가능',
  },
  {
    value: '30세 미만 청년 / 한부모 / 2자녀 이상 / 전세사기 피해',
    label: '30세 미만 청년 / 한부모 / 2자녀 이상 / 전세사기 피해',
    badge: '변제기간 단축 검토',
  },
  {
    value: '최근 1년 이내 신규 대출 있음',
    label: '최근 1년 이내 신규 대출 있음',
    badge: '사전 소명 검토',
  },
] as const;

export default function DiagnosisPage() {
  const [step, setStep] = useState<Step>(1);
  const [formData, setFormData] = useState<DiagnosisFormState>({
    occupation: '',
    monthlyIncome: '',
    maritalStatus: '',
    dependents: '',

    housingType: '',
    assets: [],
    totalDebt: '',
    debtTypes: [],
    debtReasons: [],
    reliefHistory: '',
    specialConditions: [],

    name: '',
    phone: '',
    location: '',
    additionalMemo: '',
    privacyAgreed: true,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  // 전화번호 실시간 포맷팅
  useEffect(() => {
    if (formData.phone) {
      const formatted = formatPhone(formData.phone);
      if (formatted !== formData.phone) {
        setFormData((prev) => ({ ...prev, phone: formatted }));
      }
    }
  }, [formData.phone]);

  // 카카오 픽셀: 자가진단 페이지 진입 시 잠재고객 이벤트 전송 (1회)
  useEffect(() => {
    kakaoPixelEvent.participation('Consulting');
  }, []);

  const updateField = <K extends keyof DiagnosisFormState>(field: K, value: DiagnosisFormState[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // 다중 선택 칩 토글 (자산 항목의 경우 '없음'과 배타적 처리)
  const toggleMultiField = (
    field: 'assets' | 'debtTypes' | 'debtReasons' | 'specialConditions',
    value: string,
    exclusiveNone = false
  ) => {
    setFormData((prev) => {
      const current = prev[field];
      if (exclusiveNone && value === '없음') {
        return { ...prev, [field]: current.includes('없음') ? [] : ['없음'] };
      }
      const withoutNone = exclusiveNone ? current.filter((v) => v !== '없음') : current;
      const exists = withoutNone.includes(value);
      const next = exists ? withoutNone.filter((v) => v !== value) : [...withoutNone, value];
      return { ...prev, [field]: next };
    });
  };

  const handlePriceChange = (value: string) => {
    const prevValue = formData.monthlyIncome || '';
    let newValue = value;
    if (value.length < prevValue.length && prevValue.endsWith('원') && !value.endsWith('원')) {
      newValue = value.slice(0, -1);
    }
    const formatted = formatPrice(newValue);
    setFormData((prev) => ({ ...prev, monthlyIncome: formatted }));
  };

  const scrollToFormTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const nextStep = () => {
    if (step === 1) {
      if (!formData.occupation || !formData.monthlyIncome) {
        alert('직업(소득) 유형과 월 평균 소득을 선택해 주세요.');
        return;
      }
    }
    if (step === 2) {
      if (!formData.housingType || !formData.totalDebt || formData.debtReasons.length === 0) {
        alert('거주 형태, 총 채무 규모, 주된 채무 사유를 선택해 주세요.');
        return;
      }
    }
    setStep((prev) => (prev + 1) as Step);
    scrollToFormTop();
  };

  const prevStep = () => {
    setStep((prev) => (prev - 1) as Step);
    scrollToFormTop();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || formData.name.trim().length < 2) {
      alert('성함을 2자 이상 입력해 주세요.');
      return;
    }
    if (!/^010-\d{3,4}-\d{4}$/.test(formData.phone)) {
      alert('010으로 시작하는 정확한 연락처를 입력해 주세요.');
      return;
    }
    if (!formData.location) {
      alert('거주지역을 선택해 주세요.');
      return;
    }
    if (!formData.privacyAgreed) {
      alert('개인정보 수집 및 이용에 동의해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const assetsText = formData.assets.length > 0 ? formData.assets.join(', ') : '미선택';
      const debtTypesText = formData.debtTypes.length > 0 ? formData.debtTypes.join(', ') : '미선택';
      const debtReasonsText = formData.debtReasons.length > 0 ? formData.debtReasons.join(', ') : '미선택';
      const hasRecentLoan = formData.specialConditions.some((c) => c.includes('최근 1년 이내 신규 대출'));

      const summaryContent = formData.additionalMemo.trim()
        ? formData.additionalMemo.trim()
        : `소득유형: ${formData.occupation} / 월소득: ${formData.monthlyIncome} / 혼인: ${formData.maritalStatus || '미선택'} / 부양: ${formData.dependents || '미선택'} / 거주: ${formData.housingType} / 채무유형: ${debtTypesText} / 사유: ${debtReasonsText}`;

      const extraPayload = {
        ...formData,
        // 기존 리드/인쇄 하위 호환 필드 병행 저장
        hasMajorAssets: assetsText,
        debtReason: debtReasonsText,
        debtComposition: debtTypesText,
        recentLoans: hasRecentLoan ? '최근 1년 이내 신규 대출 있음' : '',
      };

      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          phone: formData.phone,
          location: formData.location,
          debtAmount: formData.totalDebt,
          content: summaryContent,
          source: 'DIAGNOSIS_V3',
          extraInfo: extraPayload,
        }),
      });

      if (!response.ok) throw new Error('Submission failed');

      // 카카오 픽셀: 자가진단 제출 완료
      kakaoPixelEvent.signUp('SignUp');
      // Google Ads: 3단계 최종 제출 완료 콜백에서 리드 양식 제출 전환 이벤트(향상된 전환 user_data 포함) 호출
      reportGoogleAdsConversion({
        name: formData.name.trim(),
        phone: formData.phone,
        location: formData.location,
      });

      setStep(4);
      scrollToFormTop();
    } catch (error) {
      console.error('Error:', error);
      alert('제출 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto mobile-diagnosis-wrapper">
      {/* Progress Indicator */}
      {step < 4 && (
        <div className="mb-8 sm:mb-10 mobile-diagnosis-progress">
          <div className="flex justify-between items-center mb-2.5">
            <span className="text-xs font-bold text-[var(--primary)]/45 uppercase tracking-widest">
              {step === 1
                ? 'STEP 1 · 직업·소득 및 가족 현황'
                : step === 2
                ? 'STEP 2 · 재산·채무 및 특이사항'
                : 'STEP 3 · 결과 안내 연락처'}
            </span>
            <span className="text-sm font-extrabold text-[var(--secondary)]">자가진단 ({step} / 3)</span>
          </div>
          <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--secondary)] transition-all duration-500 ease-out"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* 1단계 (1/3) — 직업·소득 및 가족 현황 */}
      {step === 1 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 mobile-diagnosis-step">
          <div className="text-center mb-6 sm:mb-8 mobile-diagnosis-header">
            <span className="inline-block px-3 py-1 rounded-full bg-[#A67C52]/10 text-[#A67C52] text-xs font-extrabold mb-2">
              개인정보 없이 30초 원터치 선택
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-[var(--primary)] mb-2">직업·소득 및 가족 현황 (1/3)</h2>
            <p className="text-sm md:text-base text-[var(--primary)]/60 break-keep">
              현재 소득과 가족 조건을 가볍게 터치해 선택해 주세요.
            </p>
          </div>

          <div className="space-y-6">
            {/* 1. 직업(소득) 유형 (필수, 단일 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                1. 현재 직업(소득) 유형은 무엇인가요? *
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {OCCUPATION_OPTIONS.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => updateField('occupation', o)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.occupation === o
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. 월 평균 소득 (필수, 단일 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                2. 월 평균 실수령 소득은 어느 정도인가요? *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-2.5">
                {INCOME_PRESETS.map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    onClick={() => updateField('monthlyIncome', inc)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.monthlyIncome === inc
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                    }`}
                  >
                    {inc}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={(INCOME_PRESETS as readonly string[]).includes(formData.monthlyIncome) ? '' : formData.monthlyIncome}
                onChange={(e) => handlePriceChange(e.target.value)}
                placeholder="직접 입력도 가능합니다 (예: 2,500,000원)"
                className="w-full px-4 py-3 bg-white border border-[var(--border)] rounded-xl text-sm outline-none focus:border-[var(--secondary)]"
              />
            </div>

            {/* 3. 혼인 여부 (신규, 단일 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                3. 혼인 여부를 선택해 주세요.
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {MARITAL_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => updateField('maritalStatus', m)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.maritalStatus === m
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. 부양가족(미성년 자녀 등) (신규, 단일 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                4. 부양가족(미성년 자녀 등)이 있나요?
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {DEPENDENT_OPTIONS.map((dep) => (
                  <button
                    key={dep}
                    type="button"
                    onClick={() => updateField('dependents', dep)}
                    className={`py-3.5 px-2.5 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.dependents === dep
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                    }`}
                  >
                    {dep}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={nextStep}
              className="w-full py-4 sm:py-5 bg-[var(--primary)] text-white rounded-2xl font-bold text-base sm:text-lg shadow-lg hover:-translate-y-0.5 transition-all mt-2 mobile-diagnosis-submit-btn"
            >
              다음 단계 (2/3) →
            </button>
          </div>
        </div>
      )}

      {/* 2단계 (2/3) — 재산·채무 및 특이사항 */}
      {step === 2 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500 mobile-diagnosis-step">
          <div className="text-center mb-6 sm:mb-8 mobile-diagnosis-header">
            <span className="inline-block px-3 py-1 rounded-full bg-[#A67C52]/10 text-[#A67C52] text-xs font-extrabold mb-2">
              맞춤형 원금 탕감률·변제기간 계산 조건
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-[var(--primary)] mb-2">재산·채무 및 특이사항 (2/3)</h2>
            <p className="text-sm md:text-base text-[var(--primary)]/60 break-keep">
              해당하는 항목을 모두 터치해 선택해 주세요.
            </p>
          </div>

          <div className="space-y-6">
            {/* 1. 거주 형태 (필수, 단일 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                1. 현재 거주 형태는 무엇인가요? *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {HOUSING_OPTIONS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => updateField('housingType', h)}
                    className={`py-3.5 px-2.5 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.housingType === h
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. 보유 자산 여부 (신규, 다중 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-1.5">
                2. 본인·배우자 명의 보유 자산이 있나요? <span className="text-xs font-semibold text-[#A67C52]">(복수 선택 가능)</span>
              </label>
              <div className="flex flex-wrap gap-2 mt-2.5">
                {ASSET_OPTIONS.map((asset) => {
                  const active = formData.assets.includes(asset);
                  return (
                    <button
                      key={asset}
                      type="button"
                      onClick={() => toggleMultiField('assets', asset, true)}
                      className={`px-3.5 py-2.5 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                        active
                          ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                          : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                      }`}
                    >
                      {active ? '✓ ' : ''}{asset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. 총 채무 규모 (필수, 단일 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                3. 현재 총 채무 규모는 어느 정도인가요? *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {DEBT_PRESETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateField('totalDebt', d)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.totalDebt === d
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. 채무 유형 (신규, 다중 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-1.5">
                4. 채무 유형(채권사)을 선택해 주세요. <span className="text-xs font-semibold text-[#A67C52]">(복수 선택 가능)</span>
              </label>
              <div className="flex flex-wrap gap-2 mt-2.5">
                {DEBT_TYPE_OPTIONS.map((dt) => {
                  const active = formData.debtTypes.includes(dt);
                  return (
                    <button
                      key={dt}
                      type="button"
                      onClick={() => toggleMultiField('debtTypes', dt)}
                      className={`px-3.5 py-2.5 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                        active
                          ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                          : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                      }`}
                    >
                      {active ? '✓ ' : ''}{dt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. 주된 채무 사유 (필수, 다중 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-1.5">
                5. 주된 채무 발생 사유는 무엇인가요? * <span className="text-xs font-semibold text-[#A67C52]">(복수 선택 가능)</span>
              </label>
              <div className="flex flex-wrap gap-2 mt-2.5">
                {DEBT_REASON_OPTIONS.map((reason) => {
                  const active = formData.debtReasons.includes(reason);
                  return (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => toggleMultiField('debtReasons', reason)}
                      className={`px-3.5 py-2.5 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                        active
                          ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                          : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                      }`}
                    >
                      {active ? '✓ ' : ''}{reason}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. 과거 회생·파산·신용회복 이력 (신규, 단일 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                6. 과거 회생·파산·신용회복 이력이 있나요?
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {RELIEF_HISTORY_OPTIONS.map((hist) => (
                  <button
                    key={hist}
                    type="button"
                    onClick={() => updateField('reliefHistory', hist)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.reliefHistory === hist
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/65 hover:border-gray-300'
                    }`}
                  >
                    {hist}
                  </button>
                ))}
              </div>
            </div>

            {/* 7. 특수 해당 사항 (선택, 다중 선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-1.5">
                7. 특수 해당 사항이 있다면 체크해 주세요. <span className="text-xs font-semibold text-gray-400">(선택 · 복수 가능)</span>
              </label>
              <div className="space-y-2.5 mt-2.5">
                {SPECIAL_CONDITION_OPTIONS.map((opt) => {
                  const active = formData.specialConditions.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleMultiField('specialConditions', opt.value)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm flex items-center justify-between gap-2 ${
                        active
                          ? 'border-[var(--secondary)] bg-[var(--secondary)]/10 text-[var(--primary)] shadow-sm'
                          : 'border-[var(--border)] bg-white text-[var(--primary)]/70 hover:border-gray-300'
                      }`}
                    >
                      <span className="leading-snug break-keep">
                        {active ? '☑ ' : '☐ '}
                        {opt.label}
                      </span>
                      <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#A67C52]/10 text-[#A67C52]">
                        {opt.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={prevStep}
                className="flex-1 py-4 bg-gray-100 text-[var(--primary)]/70 rounded-2xl font-bold text-sm sm:text-base"
              >
                이전
              </button>
              <button
                type="button"
                onClick={nextStep}
                className="flex-[2] py-4 bg-[var(--primary)] text-white rounded-2xl font-bold text-base sm:text-lg shadow-lg hover:-translate-y-0.5 transition-all"
              >
                다음 단계 (3/3) →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3단계 (3/3) — 진단 결과 안내 및 연락처 입력 */}
      {step === 3 && (
        <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500 mobile-diagnosis-step">
          <div className="text-center mb-6 mobile-diagnosis-header">
            <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold mb-2">
              ✔ 조건 분석 완료 ({formData.totalDebt} · {formData.occupation})
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-[var(--primary)] mb-2">결과 안내 연락처 입력 (3/3)</h2>
            <p className="text-sm md:text-base text-[var(--primary)]/70 leading-relaxed break-keep">
              진단 준비가 완료되었습니다. 예상 탕감률과 진행 가능 여부를 안내받을 연락처를 입력해 주세요.
            </p>
          </div>

          <div className="space-y-5 bg-white p-5 sm:p-7 rounded-2xl border border-[var(--border)] shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[var(--primary)] mb-2">성함 *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="성함을 입력해 주세요"
                  className="w-full px-4 py-3.5 bg-gray-50/70 border border-[var(--border)] rounded-xl focus:bg-white focus:ring-2 focus:ring-[var(--secondary)]/20 outline-none transition-all font-bold"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[var(--primary)] mb-2">연락처 *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  maxLength={13}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="010-0000-0000"
                  className="w-full px-4 py-3.5 bg-gray-50/70 border border-[var(--border)] rounded-xl focus:bg-white focus:ring-2 focus:ring-[var(--secondary)]/20 outline-none transition-all font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[var(--primary)] mb-2">거주지역 *</label>
              <div className="relative">
                <select
                  required
                  value={formData.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  className="w-full px-4 py-3.5 bg-gray-50/70 border border-[var(--border)] rounded-xl outline-none appearance-none font-bold text-gray-900 focus:bg-white"
                >
                  <option value="">거주지역 선택</option>
                  {['서울', '경기', '인천', '부산', '대구', '대전', '광주', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'].map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-50 text-[var(--primary)]">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                  </svg>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[var(--primary)] mb-2">간단한 추가 문의 (선택)</label>
              <textarea
                rows={2}
                value={formData.additionalMemo}
                onChange={(e) => updateField('additionalMemo', e.target.value)}
                placeholder="통화 가능 시간이나 궁금한 점을 편하게 남겨주세요 (생략 가능)"
                className="w-full px-4 py-3 bg-gray-50/70 border border-[var(--border)] rounded-xl focus:bg-white focus:ring-2 focus:ring-[var(--secondary)]/20 outline-none transition-all text-sm"
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <input
                type="checkbox"
                required
                checked={formData.privacyAgreed}
                onChange={(e) => updateField('privacyAgreed', e.target.checked)}
                className="w-5 h-5 accent-[#A67C52]"
                id="privacy-diag"
              />
              <label htmlFor="privacy-diag" className="text-sm font-medium text-gray-500">
                개인정보 수집 및 이용동의 (필수)
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(true)}
                  className="text-[#A67C52] ml-2 font-bold cursor-pointer hover:underline"
                >
                  전문보기
                </button>
              </label>
            </div>
          </div>

          <div className="px-4 py-3.5 rounded-xl bg-amber-50/90 border border-[#A67C52]/35 text-center text-xs sm:text-sm font-extrabold text-[#2C3E50] flex items-center justify-center gap-1.5 shadow-sm">
            <span>🔒</span>
            <span>100% 비밀보장 · 상담 외 영업 연락 절대 없음</span>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={prevStep}
              className="flex-1 py-4 bg-gray-100 text-[var(--primary)]/70 rounded-2xl font-bold text-sm sm:text-base"
            >
              이전
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-[2] py-4 bg-[var(--secondary)] text-white rounded-2xl font-extrabold text-base sm:text-lg shadow-lg shadow-[var(--secondary)]/25 hover:-translate-y-0.5 transition-all disabled:opacity-50"
            >
              {isSubmitting ? '진단 결과 접수 중...' : '무료 진단 결과 받기 →'}
            </button>
          </div>
        </form>
      )}

      {step === 4 && (
        <div className="text-center py-16 animate-in zoom-in-95 duration-500">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-10 h-10 text-green-600">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-[var(--primary)] mb-3">제출이 완료되었습니다!</h2>
          <p className="text-[var(--primary)]/60 mb-8 leading-relaxed">
            선택하신 채무·소득 조건을 바탕으로 예상 탕감률 분석 후<br />
            빠른 시일 내에 담당 법무사가 직접 안내드리겠습니다.
          </p>
          <button
            type="button"
            onClick={() => (window.location.href = '/')}
            className="px-8 py-3.5 bg-[var(--primary)] text-white rounded-full font-bold shadow-lg"
          >
            홈으로 돌아가기
          </button>
        </div>
      )}

      <PrivacyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />
    </div>
  );
}
