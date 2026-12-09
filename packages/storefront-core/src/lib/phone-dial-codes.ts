
/** ISO 国家码 → 国际电话区号 */
export const COUNTRY_DIAL_CODE: Record<string, string> = {
  AT: '+43',
  BG: '+359',
  PL: '+48',
  DE: '+49',
  CZ: '+420',
  HR: '+385',
  RO: '+40',
  SK: '+421',
  SI: '+386',
  HU: '+36',
  IT: '+39',
  ES: '+34',
  PT: '+351',
  JP: '+81',
  EU: '+43',
};

const DIAL_CODES_SORTED = [...new Set(Object.values(COUNTRY_DIAL_CODE))].sort(
  (a, b) => b.length - a.length,
);

export function getDialCodeForCountry(countryCode: string): string {
  return COUNTRY_DIAL_CODE[countryCode] ?? '+43';
}

export function formatPhoneForCountry(countryCode: string, local: string): string {
  return formatFullPhone(getDialCodeForCountry(countryCode), local);
}

export interface DialCodeOption {
  countryCode: string;
  dial: string;
}

/** 每个国家一条（含国旗），区号下拉独立展示 */
export function getDialCodeOptions(countryCodes: string[]): DialCodeOption[] {
  return countryCodes
    .map((countryCode) => ({
      countryCode,
      dial: getDialCodeForCountry(countryCode),
    }))
    .sort(
      (a, b) =>
        a.dial.localeCompare(b.dial) || a.countryCode.localeCompare(b.countryCode),
    );
}

export function isSaleorPhoneValidationError(message: string): boolean {
  return /not a valid phone number|invalid phone/i.test(message);
}

export function parsePhoneNumber(
  full: string,
  hintCountryCode?: string,
): { dialCode: string; local: string } {
  const fallback = getDialCodeForCountry(hintCountryCode ?? 'AT');
  const trimmed = full.trim();
  if (!trimmed) {
    return { dialCode: fallback, local: '' };
  }

  const compact = trimmed.replace(/[\s-]/g, '');
  if (compact.startsWith('+')) {
    for (const dial of DIAL_CODES_SORTED) {
      if (compact.startsWith(dial)) {
        return {
          dialCode: dial,
          local: compact.slice(dial.length).replace(/\D/g, ''),
        };
      }
    }
  }

  const digits = compact.replace(/\D/g, '');
  const dialDigits = fallback.replace('+', '');
  if (digits.startsWith(dialDigits)) {
    return { dialCode: fallback, local: digits.slice(dialDigits.length) };
  }

  return { dialCode: fallback, local: digits.replace(/^0+/, '') };
}

export function formatFullPhone(dialCode: string, local: string): string {
  const localDigits = local.replace(/\D/g, '');
  if (!localDigits) return '';
  return `${dialCode}${localDigits}`;
}

/** 各国手机号本地段格式（与 Saleor / libphonenumber 大致一致） */
const LOCAL_PHONE_RULES: Record<string, RegExp> = {
  // 奥地利：手机一般以 6 开头，7～11 位
  AT: /^6\d{7,11}$/,
  DE: /^1[5-7]\d{8,10}$|^[2-9]\d{6,11}$/,
  PL: /^[4-8]\d{8}$/,
  CZ: /^[6-7]\d{8}$/,
  SK: /^9\d{8}$/,
  HU: /^[2-9]\d{7,8}$/,
  RO: /^7\d{8}$/,
  BG: /^[89]\d{7,8}$/,
  HR: /^9\d{7,8}$/,
  SI: /^[3-7]\d{6,7}$/,
  IT: /^3\d{8,9}$/,
  ES: /^[6-7]\d{8}$/,
  PT: /^9\d{8}$/,
  JP: /^[7-9]0\d{8}$/,
};

const PHONE_EXAMPLES: Record<string, string> = {
  AT: '6641234567',
  DE: '15123456789',
  PL: '512345678',
  CZ: '601234567',
  SK: '912345678',
  HU: '201234567',
  RO: '712345678',
  BG: '881234567',
  HR: '912345678',
  SI: '31234567',
  IT: '3123456789',
  ES: '612345678',
  PT: '912345678',
  JP: '9012345678',
};

export function getPhoneExampleForCountry(countryCode: string): string {
  return PHONE_EXAMPLES[countryCode] ?? '123456789';
}

/** 提交前本地校验，减少 Saleor 往返 */
export function validateLocalPhoneForCountry(
  countryCode: string,
  local: string,
): boolean {
  const digits = local.replace(/\D/g, '');
  if (!digits) return false;
  const rule = LOCAL_PHONE_RULES[countryCode];
  if (rule) return rule.test(digits);
  return /^[1-9]\d{6,12}$/.test(digits);
}
