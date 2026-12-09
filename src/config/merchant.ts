import { BRAND } from '@/config/brand';

/**
 * 24K Trust 商户档案的兜底值。
 *
 * 正式法定信息可以在内容引擎的 `merchant_profile` 里填；
 * 这里只保证组件没有数据时也能展示，不写死真实注册地址。
 */
export type MerchantProfile = {
  legalName: string;
  legalAddress: string;
  vatId: string;
  registerNo: string;
  email: string;
  phone: string;
  supportHours: string;
  guarantee: string;
  memberSince: string;
  termsUrl: string;
  privacyUrl: string;
  returnsUrl: string;
  shippingUrl: string;
  buyerProtectionUrl: string;
  isPlaceholder?: boolean;
};

export const MERCHANT_PROFILE: MerchantProfile = {
  legalName: `${BRAND.name} Store`,
  legalAddress: 'Registered office address to be confirmed',
  vatId: 'Pending',
  registerNo: 'Pending',
  email: BRAND.contact.email,
  phone: 'Available on request',
  supportHours: 'Mon–Fri, 09:00–18:00 (CET)',
  guarantee: 'Returns and buyer protection follow our published policies.',
  memberSince: '2024-01-01',
  termsUrl: '/policies/terms',
  privacyUrl: '/policies/privacy',
  returnsUrl: '/policies/returns',
  shippingUrl: '/policies/shipping',
  buyerProtectionUrl: '/policies/buyer-protection',
  isPlaceholder: true,
};

export function merchantProfileFromData(data: Record<string, unknown>): MerchantProfile {
  const text = (key: string, fallback: string) => {
    const value = data[key];
    return typeof value === 'string' && value.trim() ? value.trim() : fallback;
  };
  const hasLegalDetails =
    typeof data.legal_name === 'string' &&
    Boolean(data.legal_name.trim()) &&
    typeof data.legal_address === 'string' &&
    Boolean(data.legal_address.trim());
  return {
    legalName: text('legal_name', MERCHANT_PROFILE.legalName),
    legalAddress: text('legal_address', MERCHANT_PROFILE.legalAddress),
    vatId: text('vat_id', MERCHANT_PROFILE.vatId),
    registerNo: text('register_no', MERCHANT_PROFILE.registerNo),
    email: text('email', MERCHANT_PROFILE.email),
    phone: text('phone', MERCHANT_PROFILE.phone),
    supportHours: text('support_hours', MERCHANT_PROFILE.supportHours),
    guarantee: text('guarantee', MERCHANT_PROFILE.guarantee),
    memberSince: text('member_since', MERCHANT_PROFILE.memberSince),
    termsUrl: text('terms_url', MERCHANT_PROFILE.termsUrl),
    privacyUrl: text('privacy_url', MERCHANT_PROFILE.privacyUrl),
    returnsUrl: text('returns_url', MERCHANT_PROFILE.returnsUrl),
    shippingUrl: text('shipping_url', MERCHANT_PROFILE.shippingUrl),
    buyerProtectionUrl: text('buyer_protection_url', MERCHANT_PROFILE.buyerProtectionUrl),
    isPlaceholder: !hasLegalDetails,
  };
}
