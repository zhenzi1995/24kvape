import type {
  AddressInput,
  AddressValidationRules,
  CountryAreaChoice,
} from '@/lib/saleor/account';

/** Saleor GraphQL 字段名 → 表单 camelCase */
export const SALEOR_TO_FORM_FIELD: Record<string, string> = {
  first_name: 'firstName',
  last_name: 'lastName',
  company_name: 'companyName',
  street_address_1: 'streetAddress1',
  street_address_2: 'streetAddress2',
  city: 'city',
  postal_code: 'postalCode',
  country: 'country',
  country_area: 'countryArea',
  phone: 'phone',
};

const DEFAULT_REQUIRED = [
  'firstName',
  'lastName',
  'streetAddress1',
  'city',
  'postalCode',
  'country',
  'phone',
];

export function isAddressFieldRequired(
  rules: AddressValidationRules | null,
  formField: string,
): boolean {
  if (!rules) {
    return DEFAULT_REQUIRED.includes(formField);
  }
  if (rules.requiredFields.includes(formField)) return true;
  const saleorKey = Object.entries(SALEOR_TO_FORM_FIELD).find(
    ([, v]) => v === formField,
  )?.[0];
  if (saleorKey && rules.requiredFields.includes(saleorKey)) return true;
  // Saleor addressValidationRules 有时直接返回 camelCase
  const camelFromSnake = saleorKey
    ? SALEOR_TO_FORM_FIELD[saleorKey]
    : undefined;
  if (camelFromSnake && rules.requiredFields.includes(camelFromSnake)) {
    return true;
  }
  return false;
}

export function shouldShowCountryArea(
  rules: AddressValidationRules | null,
): boolean {
  if (!rules) return false;
  const keys = [...rules.requiredFields, ...rules.allowedFields];
  // Saleor 可能返回 snake_case 或 camelCase
  return (
    keys.includes('country_area') ||
    keys.includes('countryArea')
  );
}

/** 同一 raw 只保留一条。展示和提交都用 Saleor 的 raw，不要拼英文。 */
export function countryAreaOptions(
  choices: CountryAreaChoice[] | null | undefined,
): { value: string; label: string }[] {
  const seen = new Set<string>();
  const options: { value: string; label: string }[] = [];
  for (const choice of choices ?? []) {
    const value = choice.raw?.trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    options.push({ value, label: value });
  }
  return options;
}

/** 规则还没返回时，日本也要能选出都道府县。值必须是 Saleor 的 raw。 */
const JP_PREFECTURE_CHOICES: CountryAreaChoice[] = [
  { raw: '北海道', verbose: 'Hokkaido' },
  { raw: '青森県', verbose: 'Aomori' },
  { raw: '岩手県', verbose: 'Iwate' },
  { raw: '宮城県', verbose: 'Miyagi' },
  { raw: '秋田県', verbose: 'Akita' },
  { raw: '山形県', verbose: 'Yamagata' },
  { raw: '福島県', verbose: 'Fukushima' },
  { raw: '茨城県', verbose: 'Ibaraki' },
  { raw: '栃木県', verbose: 'Tochigi' },
  { raw: '群馬県', verbose: 'Gunma' },
  { raw: '埼玉県', verbose: 'Saitama' },
  { raw: '千葉県', verbose: 'Chiba' },
  { raw: '東京都', verbose: 'Tokyo' },
  { raw: '神奈川県', verbose: 'Kanagawa' },
  { raw: '新潟県', verbose: 'Niigata' },
  { raw: '富山県', verbose: 'Toyama' },
  { raw: '石川県', verbose: 'Ishikawa' },
  { raw: '福井県', verbose: 'Fukui' },
  { raw: '山梨県', verbose: 'Yamanashi' },
  { raw: '長野県', verbose: 'Nagano' },
  { raw: '岐阜県', verbose: 'Gifu' },
  { raw: '静岡県', verbose: 'Shizuoka' },
  { raw: '愛知県', verbose: 'Aichi' },
  { raw: '三重県', verbose: 'Mie' },
  { raw: '滋賀県', verbose: 'Shiga' },
  { raw: '京都府', verbose: 'Kyoto' },
  { raw: '大阪府', verbose: 'Osaka' },
  { raw: '兵庫県', verbose: 'Hyogo' },
  { raw: '奈良県', verbose: 'Nara' },
  { raw: '和歌山県', verbose: 'Wakayama' },
  { raw: '鳥取県', verbose: 'Tottori' },
  { raw: '島根県', verbose: 'Shimane' },
  { raw: '岡山県', verbose: 'Okayama' },
  { raw: '広島県', verbose: 'Hiroshima' },
  { raw: '山口県', verbose: 'Yamaguchi' },
  { raw: '徳島県', verbose: 'Tokushima' },
  { raw: '香川県', verbose: 'Kagawa' },
  { raw: '愛媛県', verbose: 'Ehime' },
  { raw: '高知県', verbose: 'Kochi' },
  { raw: '福岡県', verbose: 'Fukuoka' },
  { raw: '佐賀県', verbose: 'Saga' },
  { raw: '長崎県', verbose: 'Nagasaki' },
  { raw: '熊本県', verbose: 'Kumamoto' },
  { raw: '大分県', verbose: 'Oita' },
  { raw: '宮崎県', verbose: 'Miyazaki' },
  { raw: '鹿児島県', verbose: 'Kagoshima' },
  { raw: '沖縄県', verbose: 'Okinawa' },
];

export function countryAreaOptionsFor(
  countryCode: string,
  rules: AddressValidationRules | null,
): { value: string; label: string }[] {
  const fromRules = countryAreaOptions(rules?.countryAreaChoices);
  if (fromRules.length) return fromRules;
  if (countryCode === 'JP') return countryAreaOptions(JP_PREFECTURE_CHOICES);
  return [];
}

/**
 * 下拉展示是「Tokyo (東京都)」，Saleor 只接受括号里的 raw。
 * 若状态里存进了整句文案，提交前剥成 raw。
 */
export function normalizeCountryArea(value: string): string {
  const trimmed = value.trim();
  const wrapped = trimmed.match(/\(([^()]+)\)\s*$/);
  if (wrapped?.[1]) return wrapped[1].trim();
  return trimmed;
}

/** 全角数字 / 各类横线 → ASCII，避免日文输入法邮编校验失败 */
function toAsciiDigitsAndDashes(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/[\u2212\u2010\u2011\u2012\u2013\u2014\u2015\u30fc\uff0d]/g, '-');
}

export function normalizePostalCode(value: string, countryCode?: string): string {
  let next = toAsciiDigitsAndDashes(value).trim().replace(/\s+/g, '');
  if ((countryCode || '').toUpperCase() === 'JP') {
    const digits = next.replace(/\D/g, '');
    if (digits.length === 7) {
      next = `${digits.slice(0, 3)}-${digits.slice(3)}`;
    }
  }
  return next;
}

export function sanitizeCheckoutAddress(address: AddressInput): AddressInput {
  const country = (address.country || '').trim().toUpperCase();
  return {
    ...address,
    country: country || address.country,
    countryArea: address.countryArea
      ? normalizeCountryArea(toAsciiDigitsAndDashes(address.countryArea))
      : address.countryArea,
    city: address.city ? toAsciiDigitsAndDashes(address.city).trim() : address.city,
    postalCode: address.postalCode
      ? normalizePostalCode(address.postalCode, country)
      : address.postalCode,
    streetAddress1: address.streetAddress1
      ? toAsciiDigitsAndDashes(address.streetAddress1).trim()
      : address.streetAddress1,
    streetAddress2: address.streetAddress2
      ? toAsciiDigitsAndDashes(address.streetAddress2).trim()
      : address.streetAddress2,
    phone: address.phone ? toAsciiDigitsAndDashes(address.phone).trim() : address.phone,
    firstName: address.firstName.trim(),
    lastName: address.lastName.trim(),
  };
}
