/**
 * 多语言产品 SEO 标题/描述
 * 对标 Vape Club：品名简洁 + USP（Fast Delivery），描述列品类/利益不堆完整长标题
 */
import type { LanguageCode } from '@/config/store.config';
import { SITE_NAME } from '@/lib/seo/constants';
import {
  buildCompetitorStyleSeoHeadline,
  parseProductSeoName,
} from '@/lib/seo/product-name-formula';

type TitleBuilder = (productName: string) => string;
type DescBuilder = (productName: string, snippet: string) => string;

const TITLE: Partial<Record<LanguageCode, TitleBuilder>> & { default: TitleBuilder } = {
  // 对标 Vape Club：… Online Shop - FREE NEXT DAY DELIVERY → 品名 - Fast Delivery | 品牌
  default: (n) => `${n} - Fast Delivery | ${SITE_NAME}`,
  en: (n) => `${n} - Fast Delivery | ${SITE_NAME}`,
  ja: (n) => `${n} | 迅速配送 | ${SITE_NAME}`,
  // de: (n) => `${n} - Schneller Versand | ${SITE_NAME}`,
  // fr: (n) => `${n} - Livraison rapide | ${SITE_NAME}`,
  // es: (n) => `${n} - Envío rápido | ${SITE_NAME}`,
  // pt: (n) => `${n} - Envio rápido | ${SITE_NAME}`,
  // it: (n) => `${n} - Spedizione veloce | ${SITE_NAME}`,
  pl: (n) => `${n} - Szybka dostawa | ${SITE_NAME}`,
  // cs: (n) => `${n} - Rychlé doručení | ${SITE_NAME}`,
  hu: (n) => `${n} - Gyors szállítás | ${SITE_NAME}`,
  // ro: (n) => `${n} - Livrare rapidă | ${SITE_NAME}`,
  // bg: (n) => `${n} - Бърза доставка | ${SITE_NAME}`,
  sl: (n) => `${n} - Hitra dostava | ${SITE_NAME}`,
  sk: (n) => `${n} - Rýchle doručenie | ${SITE_NAME}`,
  hr: (n) => `${n} - Brza dostava | ${SITE_NAME}`,
};

function shortLabel(productName: string): string {
  const parsed = parseProductSeoName(productName);
  if (parsed.core) {
    const bits = [parsed.core];
    if (parsed.multi) bits.push(parsed.multi);
    if (parsed.shortK) bits.push(parsed.shortK);
    return bits.join(' ');
  }
  return productName.trim().slice(0, 48);
}

/** 在句子边界截断正文再补 USP 尾巴；避免硬切半句（“technology Fast delivery”类语法问题） */
function finishDesc(body: string, tail: string): string {
  const hard = body.slice(0, 125);
  const lastDot = hard.lastIndexOf('. ');
  const cut = lastDot > 60 ? hard.slice(0, lastDot + 1) : hard;
  const clean = cut.trim().replace(/[,.]+$/, '');
  return (clean + '. ' + tail).slice(0, 160);
}

const DESC: Partial<Record<LanguageCode, DescBuilder>> & { default: DescBuilder } = {
  default: (n, s) => {
    const label = shortLabel(n);
    const body = s
      ? `${label} disposable at ${SITE_NAME}. ${s}`
      : `Shop ${label} disposables at ${SITE_NAME}. Wide range, verified reviews.`;
    return finishDesc(body, 'Fast delivery & secure checkout.');
  },
  en: (n, s) => {
    const label = shortLabel(n);
    const body = s
      ? `${label} disposable at ${SITE_NAME}. ${s}`
      : `Shop ${label} disposables at ${SITE_NAME}. Wide range, verified reviews.`;
    return finishDesc(body, 'Fast delivery & secure checkout.');
  },
  ja: (n, s) => {
    const label = shortLabel(n);
    return (
      (s ? `${label}。${s}` : `${label} – ${SITE_NAME}で正規品通販。`).slice(0, 120) +
      ' 迅速配送・安心決済。'
    ).slice(0, 160);
  },
  // de: (n, s) => {
  //   const label = shortLabel(n);
  //   return (
  //     (s ? `${label} online bei ${SITE_NAME}. ${s}` : `${label} online bei ${SITE_NAME}.`).slice(
  //       0,
  //       125,
  //     ) + ' Schneller Versand.'
  //   ).slice(0, 160);
  // },
  // fr: (n, s) => {
  //   const label = shortLabel(n);
  //   return (
  //     (s
  //       ? `${label} sur ${SITE_NAME}. ${s}`
  //       : `${label} en ligne sur ${SITE_NAME}.`
  //     ).slice(0, 125) + ' Livraison rapide.'
  //   ).slice(0, 160);
  // },
  // es: (n, s) => {
  //   const label = shortLabel(n);
  //   return (
  //     (s
  //       ? `${label} en ${SITE_NAME}. ${s}`
  //       : `${label} online en ${SITE_NAME}.`
  //     ).slice(0, 125) + ' Envío rápido.'
  //   ).slice(0, 160);
  // },
  // it: (n, s) => {
  //   const label = shortLabel(n);
  //   return (
  //     (s
  //       ? `${label} su ${SITE_NAME}. ${s}`
  //       : `${label} online su ${SITE_NAME}.`
  //     ).slice(0, 125) + ' Spedizione veloce.'
  //   ).slice(0, 160);
  // },
  // pt: (n, s) => {
  //   const label = shortLabel(n);
  //   return (
  //     (s
  //       ? `${label} na ${SITE_NAME}. ${s}`
  //       : `${label} online na ${SITE_NAME}.`
  //     ).slice(0, 125) + ' Envio rápido.'
  //   ).slice(0, 160);
  // },
  pl: (n, s) => {
    const label = shortLabel(n);
    const body = s
      ? `${label} w ${SITE_NAME}. ${s}`
      : `${label} online w ${SITE_NAME}.`;
    return finishDesc(body, 'Szybka dostawa.');
  },
  hu: (n, s) => {
    const label = shortLabel(n);
    const body = s
      ? `${label} a ${SITE_NAME} oldalon. ${s}`
      : `${label} online a ${SITE_NAME} oldalon.`;
    return finishDesc(body, 'Gyors szállítás.');
  },
  sl: (n, s) => {
    const label = shortLabel(n);
    const body = s
      ? `${label} pri ${SITE_NAME}. ${s}`
      : `${label} na spletu pri ${SITE_NAME}.`;
    return finishDesc(body, 'Hitra dostava.');
  },
  sk: (n, s) => {
    const label = shortLabel(n);
    const body = s
      ? `${label} na ${SITE_NAME}. ${s}`
      : `${label} online na ${SITE_NAME}.`;
    return finishDesc(body, 'Rýchle doručenie.');
  },
  hr: (n, s) => {
    const label = shortLabel(n);
    const body = s
      ? `${label} na ${SITE_NAME}. ${s}`
      : `${label} online na ${SITE_NAME}.`;
    return finishDesc(body, 'Brza dostava.');
  },
};

export function buildLocalizedProductTitle(
  productName: string,
  languageCode: LanguageCode,
): string {
  const headline = buildCompetitorStyleSeoHeadline(productName);
  const builder = TITLE[languageCode] ?? TITLE.default;
  return builder(headline);
}

export function buildLocalizedProductDescription(
  productName: string,
  plainDescription: string,
  languageCode: LanguageCode,
): string {
  const headline = buildCompetitorStyleSeoHeadline(productName);
  const snippet = plainDescription.trim().replace(/\s+/g, ' ').slice(0, 70);
  const builder = DESC[languageCode] ?? DESC.default;
  return builder(headline, snippet).slice(0, 160);
}
