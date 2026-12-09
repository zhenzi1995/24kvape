import type { Money } from '@/lib/saleor/types';

export function formatPrice(money?: Money | null, fallback = '—', locale = 'en') {
  if (!money) return fallback;
  const { amount, currency } = money;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function stripHtml(html?: string | null) {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '').trim();
}
