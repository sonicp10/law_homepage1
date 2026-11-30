'use client';

import React, { useState, useEffect } from 'react';
import { formatPhone, formatPrice } from '@/lib/utils';
import { kakaoPixelEvent } from '@/components/analytics/KakaoPixel';
import { reportGoogleAdsConversion } from '@/components/analytics/GoogleAdsTag';
import PrivacyModal from '@/components/PrivacyModal';

type Step = 1 | 2 | 3 | 4;

export default function DiagnosisPage() {
  const [step, setStep] = useState<Step>(1);
  const [formData, setFormData] = useState({
    // Step 1: 가벼운 현황 선택 (개인정보 없음 - 원터치 버튼)
    totalDebt: '',
    occupation: '',
    debtReason: '',

    // Step 2: 세부 조건 선택 (소득·재산·연체/압류 여부)
    monthlyIncome: '',
    housingType: '',
    hasMajorAssets: '',
    seizureHistory: '',
    reliefHistory: '',

    // Step 3: 결과 확인 및 연락처 입력
    name: '',
    phone: '',
    location: '',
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

  const updateField = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePriceChange = (field: string, value: string) => {
    const prevValue = (formData as any)[field] || '';
    let newValue = value;
    if (value.length < prevValue.length && prevValue.endsWith('원') && !value.endsWith('원')) {
      newValue = value.slice(0, -1);
    }
    const formatted = formatPrice(newValue);
    setFormData((prev) => ({ ...prev, [field]: formatted }));
  };

  const scrollToFormTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const nextStep = () => {
    if (step === 1) {
      if (!formData.totalDebt || !formData.occupation) {
        alert('총 채무 규모와 현재 소득 유형을 선택해 주세요.');
        return;
      }
    }
    if (step === 2) {
      if (!formData.monthlyIncome || !formData.hasMajorAssets || !formData.seizureHistory) {
        alert('월 평균 소득, 주요 재산 보유 여부, 연체·압류 여부를 선택해 주세요.');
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
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          phone: formData.phone,
          location: formData.location,
          debtAmount: formData.totalDebt,
          content: `소득유형: ${formData.occupation} / 월소득: ${formData.monthlyIncome} / 사유: ${formData.debtReason || '미선택'} / 연체·압류: ${formData.seizureHistory}`,
          source: 'DIAGNOSIS_V2',
          extraInfo: formData,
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

  const debtPresets = ['3천만원 미만', '3천만 ~ 5천만원', '5천만 ~ 1억원', '1억 ~ 3억원', '3억원 이상'];
  const incomePresets = ['소득 없음 (무직)', '150만원 미만', '150만 ~ 250만원', '250만 ~ 350만원', '350만원 이상'];

  return (
    <div className="max-w-2xl mx-auto mobile-diagnosis-wrapper">
      {/* Progress Indicator */}
      {step < 4 && (
        <div className="mb-10 mobile-diagnosis-progress">
          <div className="flex justify-between items-center mb-2.5">
            <span className="text-xs font-bold text-[var(--primary)]/45 uppercase tracking-widest">
              {step === 1 ? 'STEP 1 · 채무 및 소득 현황' : step === 2 ? 'STEP 2 · 재산 및 연체 조건' : 'STEP 3 · 결과 안내 연락처'}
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

      {/* 1단계 (1/3 - 가벼운 현황 선택: 개인정보 입력 없이 원터치 버튼 선택) */}
      {step === 1 && (
        <div className="space-y-7 animate-in fade-in slide-in-from-bottom-4 duration-500 mobile-diagnosis-step">
          <div className="text-center mb-8 mobile-diagnosis-header">
            <span className="inline-block px-3 py-1 rounded-full bg-[#A67C52]/10 text-[#A67C52] text-xs font-extrabold mb-2">
              개인정보 없이 30초 원터치 선택
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-[var(--primary)] mb-2">자가진단 (1/3)</h2>
            <p className="text-sm md:text-base text-[var(--primary)]/60">
              현재 채무 규모와 소득 유형을 선택해 주세요.
            </p>
          </div>

          <div className="space-y-6">
            {/* 1. 총 채무 규모 선택 */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                1. 현재 총 채무 규모는 어느 정도인가요? *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {debtPresets.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateField('totalDebt', d)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.totalDebt === d
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/8 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/60 hover:border-gray-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. 현재 소득 유형 선택 */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                2. 현재 소득 유형(직업)을 선택해 주세요. *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {['직장인 (4대보험)', '자영업·개인사업자', '프리랜서·특수고용', '일용직·아르바이트', '무직·구직 중'].map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => updateField('occupation', o)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.occupation === o
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/8 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/60 hover:border-gray-300'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. 주된 채무 사유 선택 (선택사항) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                3. 주된 채무 발생 사유는 무엇인가요? (선택)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {['생활비·병원비', '사업·폐업 위기', '주식·코인·투자', '보증·사기 피해'].map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => updateField('debtReason', o)}
                    className={`py-3.5 px-2.5 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.debtReason === o
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/8 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/60 hover:border-gray-300'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={nextStep}
              className="w-full py-5 bg-[var(--primary)] text-white rounded-2xl font-bold text-base sm:text-lg shadow-lg hover:-translate-y-0.5 transition-all mt-4 mobile-diagnosis-submit-btn"
            >
              다음 단계 (2/3) →
            </button>
          </div>
        </div>
      )}

      {/* 2단계 (2/3 - 세부 조건 선택: 월 평균 소득 및 보유 재산 / 연체·압류 여부) */}
      {step === 2 && (
        <div className="space-y-7 animate-in fade-in slide-in-from-right-4 duration-500 mobile-diagnosis-step">
          <div className="text-center mb-8 mobile-diagnosis-header">
            <span className="inline-block px-3 py-1 rounded-full bg-[#A67C52]/10 text-[#A67C52] text-xs font-extrabold mb-2">
              맞춤형 원금 탕감률 계산 조건
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-[var(--primary)] mb-2">세부 조건 선택 (2/3)</h2>
            <p className="text-sm md:text-base text-[var(--primary)]/60">
              대략적인 소득과 재산·연체 여부만 선택해 주세요.
            </p>
          </div>

          <div className="space-y-6">
            {/* 1. 월 평균 소득 */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                1. 월 평균 실수령 소득은 어느 정도인가요? *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-3">
                {incomePresets.map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    onClick={() => updateField('monthlyIncome', inc)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.monthlyIncome === inc
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/8 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/60 hover:border-gray-300'
                    }`}
                  >
                    {inc}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={incomePresets.includes(formData.monthlyIncome) ? '' : formData.monthlyIncome}
                onChange={(e) => handlePriceChange('monthlyIncome', e.target.value)}
                placeholder="직접 입력도 가능합니다 (예: 2,500,000원)"
                className="w-full px-4 py-3.5 bg-white border border-[var(--border)] rounded-xl text-sm outline-none focus:border-[var(--secondary)]"
              />
            </div>

            {/* 2. 본인 명의 주요 재산 보유 여부 */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                2. 본인 명의 주요 재산(부동산·보증금·차량 등)이 있나요? *
              </label>
              <div className="grid grid-cols-2 gap-3">
                {['있음 (보증금·부동산·차량 등)', '없음'].map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => updateField('hasMajorAssets', o)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.hasMajorAssets === o
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/8 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/60 hover:border-gray-300'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. 현재 연체·독촉 또는 압류 여부 */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                3. 현재 연체·추심 독촉 또는 압류가 진행 중인가요? *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {['연체·독촉 진행 중', '연체 직전 (상환 버거움)', '해당 없음'].map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => updateField('seizureHistory', o)}
                    className={`py-3.5 px-3 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.seizureHistory === o
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/8 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/60 hover:border-gray-300'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. 거주 형태 (선택) */}
            <div>
              <label className="block text-sm font-extrabold text-[var(--primary)] mb-3">
                4. 현재 거주 형태 (선택)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {['월세', '전세', '자가', '무상거주·기타'].map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => updateField('housingType', o)}
                    className={`py-3.5 px-2.5 rounded-xl border-2 font-bold transition-all text-xs sm:text-sm ${
                      formData.housingType === o
                        ? 'border-[var(--secondary)] bg-[var(--secondary)]/8 text-[var(--primary)] shadow-sm'
                        : 'border-[var(--border)] bg-white text-[var(--primary)]/60 hover:border-gray-300'
                    }`}
                  >
                    {o}
                  </button>
                ))}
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

      {/* 3단계 (3/3 - 결과 확인 및 연락처 입력) */}
      {step === 3 && (
        <form onSubmit={handleSubmit} className="space-y-7 animate-in fade-in slide-in-from-right-4 duration-500 mobile-diagnosis-step">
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
