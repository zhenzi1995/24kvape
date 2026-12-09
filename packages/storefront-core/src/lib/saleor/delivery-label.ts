import type { LanguageCode } from '@/config/store.config';
import { translate } from '@/i18n/translate';

/** Temu 风格：各语言「最快约 3 天送达」，避免直译「3日达」 */
const FAST_DELIVERY_LABELS: Partial<Record<LanguageCode, string>> = {
  en: 'Delivery in as fast as 3 days',
  // de: '3 Tage',
  // fr: 'Livraison en 3 jours environ',
  // es: 'Entrega en 3 días',
  // pt: 'Entrega em 3 dias',
  // it: 'Consegna in 3 giorni',
  pl: 'Dostawa nawet w 3 dni',
  // cs: 'Doručení do 3 dnů',
  hu: 'Szállítás akár 3 nap alatt',
  // ro: 'Livrare în circa 3 zile',
  // bg: 'Доставка за около 3 дни',
  // sl: 'Dostava v približno 3 dneh',
  // sk: 'Doručenie do 3 dní',
  // hr: 'Dostava za oko 3 dana',
  ja: '最短3日でお届け',
};

const FAST_DELIVERY_TOKEN =
  /^(3日达|3天达|fastdelivery|fast_delivery|fast-delivery|3day|3-day)$/i;

function fastDeliveryLabel(languageCode: LanguageCode): string {
  return (
    FAST_DELIVERY_LABELS[languageCode] ??
    translate(languageCode, 'productDetail.fastDelivery')
  );
}

/**
 * 将 Saleor metadata 中的配送标签转为当前语言文案。
 * 后台可继续填「3日达」等 token，前台按站点语言展示 Temu 风格短语。
 */
export function resolveDeliveryLabel(
  raw: string | null | undefined,
  languageCode: LanguageCode,
): string | null {
  if (!raw?.trim()) return null;
  const token = raw.trim();

  if (FAST_DELIVERY_TOKEN.test(token) || /日达|天达/.test(token)) {
    return fastDeliveryLabel(languageCode);
  }

  if (/^local|本地仓|lokales?\s*lager/i.test(token)) {
    return translate(languageCode, 'productDetail.localWarehouse');
  }

  if (languageCode !== 'ja' && /[\u4e00-\u9fff]/.test(token)) {
    return fastDeliveryLabel(languageCode);
  }

  return token;
}
