export const GOOGLE_ADS_ID = 'AW-18530312690';
export const GOOGLE_ADS_CONVERSION_SEND_TO =
  process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_SEND_TO || 'AW-18530312690/tHP2CO_lvqUdEPLD-INF';
/**
 * [전화 통화 클릭 전환 라벨 안내]
 * Google Ads에서 웹사이트 전화번호 클릭 전환 액션을 별도 생성한 경우,
 * .env 파일에 NEXT_PUBLIC_GOOGLE_ADS_PHONE_SEND_TO="AW-18530312690/<전화전환라벨>" 을 입력하면 해당 라벨로도 전환 핑이 발송됩니다.
 */
export const GOOGLE_ADS_PHONE_CONVERSION_SEND_TO =
  process.env.NEXT_PUBLIC_GOOGLE_ADS_PHONE_SEND_TO || '';

export interface EnhancedConversionUserData {
  name?: string;
  phone?: string;
  email?: string;
  location?: string;
}

/**
 * 한국 휴대전화번호(010-1234-5678 등)를 Google Ads 향상된 전환(Enhanced Conversions) 표준인 E.164 포맷(+821012345678)으로 정규화
 */
function normalizeKoreanPhoneToE164(phone?: string): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/[^0-9]/g, '');
  if (!digits) return undefined;
  if (digits.startsWith('82') && digits.length >= 11) {
    return `+${digits}`;
  }
  if (digits.startsWith('0')) {
    return `+82${digits.slice(1)}`;
  }
  return `+82${digits}`;
}

/**
 * Google Ads 전환 추적 이벤트 트리거 (리드 양식 제출 완료 시 호출)
 * - 향상된 전환(Enhanced Conversions): user_data(E.164 전화번호, 이메일, 이름 등)를 gtag('set', 'user_data', ...)로 먼저 전달하여
 *   "향상된 전환: 설정 문제가 감지되었습니다" 경고를 해결합니다.
 * - 퍼스트 파티 쿠키(Conversion Linker) 및 dataLayer 큐 폴백 보장
 */
export const reportGoogleAdsConversion = (userData?: EnhancedConversionUserData) => {
  if (typeof window === 'undefined') return;

  // gtag 함수가 아직 초기화되지 않은 경우에도 dataLayer 큐에 안전하게 적재되도록 보장
  const dataLayer = (window.dataLayer = window.dataLayer || []);
  const gtagFn: (...args: unknown[]) => void =
    typeof window.gtag === 'function'
      ? window.gtag
      : function () {
          // eslint-disable-next-line prefer-rest-params
          dataLayer.push(arguments);
        };

  // 1. 향상된 전환(Enhanced Conversions) 사용자 데이터 구성 및 전송
  if (userData) {
    const enhancedPayload: Record<string, unknown> = {};
    const e164Phone = normalizeKoreanPhoneToE164(userData.phone);
    if (e164Phone) {
      enhancedPayload.phone_number = e164Phone;
    }
    if (userData.email && userData.email.includes('@')) {
      enhancedPayload.email = userData.email.trim().toLowerCase();
    }
    if (userData.name || userData.location) {
      const cleanName = (userData.name || '').trim();
      enhancedPayload.address = {
        ...(cleanName ? { first_name: cleanName } : {}),
        ...(userData.location ? { region: userData.location.trim() } : {}),
        country: 'KR',
      };
    }

    if (Object.keys(enhancedPayload).length > 0) {
      gtagFn('set', 'user_data', enhancedPayload);
    }
  }

  // 2. 전환 이벤트(Conversion Ping) 전송
  // (A) 명시적 전환 라벨(send_to) 기반 conversion 이벤트 발송
  gtagFn('event', 'conversion', {
    send_to: GOOGLE_ADS_CONVERSION_SEND_TO,
    value: 1.0,
    currency: 'KRW',
    event_callback: () => {},
  });

  // (B) Google 태그(GT-5NRXB69M) 자동 이벤트/리드 양식 측정 규칙 호환을 위한 표준 generate_lead & form_submit 이벤트 동시 발송
  gtagFn('event', 'generate_lead', {
    send_to: GOOGLE_ADS_ID,
    value: 1.0,
    currency: 'KRW',
  });
};

/**
 * Google Ads 전화 상담 클릭(tel:02-6405-6363) 추적 이벤트 트리거
 * - 기기(PC/모바일)와 무관하게 전화 링크 클릭 시 호출됩니다.
 */
export const reportGoogleAdsPhoneClick = (source = 'phone_link') => {
  if (typeof window === 'undefined') return;

  const dataLayer = (window.dataLayer = window.dataLayer || []);
  const gtagFn: (...args: unknown[]) => void =
    typeof window.gtag === 'function'
      ? window.gtag
      : function () {
          // eslint-disable-next-line prefer-rest-params
          dataLayer.push(arguments);
        };

  if (GOOGLE_ADS_PHONE_CONVERSION_SEND_TO) {
    gtagFn('event', 'conversion', {
      send_to: GOOGLE_ADS_PHONE_CONVERSION_SEND_TO,
      value: 1.0,
      currency: 'KRW',
    });
  }

  gtagFn('event', 'phone_call_click', {
    send_to: GOOGLE_ADS_ID,
    event_category: 'engagement',
    event_label: source,
    value: 1.0,
    currency: 'KRW',
  });
};

export default function GoogleAdsTag() {
  return (
    <>
      {/* Google tag (gtag.js) - SSR <head> 설치, 퍼스트 파티 쿠키(Conversion Linker) 및 향상된 전환(allow_enhanced_conversions) 활성화 */}
      <script
        async
        src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: `
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('set', 'linker', {
    'domains': ['wooriro.co.kr', 'www.wooriro.co.kr'],
    'accept_incoming': true
  });
  gtag('config', '${GOOGLE_ADS_ID}', {
    'allow_enhanced_conversions': true,
    'conversion_cookie_prefix': '_gcl'
  });
`,
        }}
      />
    </>
  );
}
