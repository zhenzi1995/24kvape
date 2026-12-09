import { brandify } from '@/config/brand';
/** 首页 SEO — 对标 Vape Club：品牌 + Online Shop + 配送 USP；描述列品类不堆虚词 */

import type { SeoMarket } from '@/lib/seo/constants';

/**
 * Vape Club 首页结构参考：
 * title: "Vape Club UK Online Shop - FREE NEXT DAY DELIVERY"
 * description: 品类清单 + 规模/配送利益
 *
 * 各地区站首页 title/description 必须互不相同（SEO：/hr、/pl 等视为地区首页）。
 */
const HOME_SEO_BY_MARKET_RAW: Record<
  SeoMarket,
  {
    title: string;
    titleTemplate: string;
    description: string;
    keywords: string[];
    h1: string;
    intro: string;
  }
> = {
  default: {
    title: '{brand} Online Vape Shop - Fast Delivery',
    titleTemplate: '%s | {brand}',
    description:
      '{brand} offers disposable vapes, vape kits, pods and e-liquids online. Wide range for adult shoppers worldwide with fast delivery, verified reviews and secure checkout.',
    keywords: [
      '{brand}',
      'online vape shop',
      'disposable vapes',
      'vape kits',
      'e-liquid',
      'buy vapes online',
      'fast delivery vape',
    ],
    h1: '{brand} Online Vape Shop',
    intro:
      'Shop disposable vapes, kits and e-liquids at {brand}. Fast delivery, verified reviews and secure checkout — browse best sellers and new arrivals worldwide.',
  },
  jp: {
    title: '{brand} 日本 オンラインベイプショップ - 迅速配送',
    titleTemplate: '%s | {brand} 日本',
    description:
      '{brand}は使い捨て電子タバコ・ベイプキット・リキッドの通販。国内倉庫発送・迅速配送・認証レビュー・安心決済。',
    keywords: [
      '{brand}',
      'オンラインベイプショップ',
      '電子タバコ 通販',
      '使い捨て電子タバコ',
      'ベイプ',
      '迅速配送',
    ],
    h1: '{brand} 日本 オンラインベイプショップ',
    intro:
      '{brand}で正規品の使い捨て電子タバコ・キット・リキッドを通販。国内倉庫発送、認証レビュー、安心決済。',
  },
  pl: {
    title: '{brand} Polska Sklep Vape Online - Szybka dostawa',
    titleTemplate: '%s | {brand} Polska',
    description:
      '{brand} Polska: jednorazowe e-papierosy, zestawy vape i liquidy online. Szybka dostawa, zweryfikowane opinie i bezpieczne płatności.',
    keywords: [
      '{brand}',
      'sklep vape Polska',
      'e-papierosy jednorazowe',
      'vape online',
      'szybka dostawa vape',
      'liquid',
    ],
    h1: '{brand} Polska – Sklep Vape Online',
    intro:
      'Kupuj jednorazowe e-papierosy, zestawy i liquidy w {brand} Polska. Szybka dostawa, zweryfikowane opinie i bezpieczne płatności.',
  },
  hu: {
    title: '{brand} Magyarország Online Vape Bolt - Gyors szállítás',
    titleTemplate: '%s | {brand} Magyarország',
    description:
      '{brand} Magyarország: eldobható e-cigaretta, vape készletek és e-liquidek online. Gyors szállítás, ellenőrzött értékelések és biztonságos fizetés.',
    keywords: [
      '{brand}',
      'online vape bolt Magyarország',
      'eldobható e-cigaretta',
      'vape online',
      'gyors szállítás vape',
      'e-liquid',
    ],
    h1: '{brand} Magyarország – Online Vape Bolt',
    intro:
      'Vásárolj eldobható e-cigarettát, készleteket és e-liquidet a {brand} Magyarország oldalon. Gyors szállítás, ellenőrzött értékelések és biztonságos fizetés.',
  },
  hr: {
    title: '{brand} Hrvatska Online Vape Shop - Brza dostava',
    titleTemplate: '%s | {brand} Hrvatska',
    description:
      '{brand} Hrvatska: jednokratni e-cigareti, vape setovi i e-tekućine online. Brza dostava, potvrđene recenzije i sigurno plaćanje.',
    keywords: [
      '{brand}',
      'online vape shop Hrvatska',
      'jednokratni e-cigareti',
      'vape online',
      'brza dostava vape',
      'e-tekućina',
    ],
    h1: '{brand} Hrvatska – Online Vape Shop',
    intro:
      'Kupujte jednokratne e-cigarete, setove i e-tekućine na {brand} Hrvatska. Brza dostava, potvrđene recenzije i sigurno plaćanje.',
  },
  sk: {
    title: '{brand} Slovensko Online Vape Shop - Rýchle doručenie',
    titleTemplate: '%s | {brand} Slovensko',
    description:
      '{brand} Slovensko: jednorazové e-cigarety, vape sety a e-liquidy online. Rýchle doručenie, overené recenzie a bezpečná platba.',
    keywords: [
      '{brand}',
      'online vape shop Slovensko',
      'jednorazové e-cigarety',
      'vape online',
      'rýchle doručenie vape',
      'e-liquid',
    ],
    h1: '{brand} Slovensko – Online Vape Shop',
    intro:
      'Nakupujte jednorazové e-cigarety, sety a e-liquidy na {brand} Slovensko. Rýchle doručenie, overené recenzie a bezpečná platba.',
  },
  si: {
    title: '{brand} Slovenija Spletna Vape Trgovina - Hitra dostava',
    titleTemplate: '%s | {brand} Slovenija',
    description:
      '{brand} Slovenija: enkratni e-cigareti, vape kompleti in e-tekočine online. Hitra dostava, preverjene ocene in varno plačilo.',
    keywords: [
      '{brand}',
      'spletna vape trgovina Slovenija',
      'enkratni e-cigareti',
      'vape online',
      'hitra dostava vape',
      'e-tekočina',
    ],
    h1: '{brand} Slovenija – Spletna Vape Trgovina',
    intro:
      'Kupujte enkratne e-cigarete, komplete in e-tekočine na {brand} Slovenija. Hitra dostava, preverjene ocene in varno plačilo.',
  },
};
export const HOME_SEO_BY_MARKET = brandify(HOME_SEO_BY_MARKET_RAW);
