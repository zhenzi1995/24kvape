import type { LanguageCode } from '@/config/store.config';

/** 首页盲盒横幅标题（各语言覆盖，完整 messages 未覆盖时使用） */
export const HOME_MYSTERY_I18N: Record<
  LanguageCode,
  { title: string; sub: string }
> = {
  en: {
    title: 'Vape Mystery Bundle',
    sub: 'Great Value for Money',
  },
  ja: {
    title: 'ベイプ ミステリーバンドル',
    sub: 'コスパ抜群',
  },
  de: {
    title: 'Vape Mystery Bundle',
    sub: 'Top Preis-Leistungs-Verhältnis',
  },
  fr: {
    title: 'Box Mystère Vape',
    sub: 'Excellent rapport qualité-prix',
  },
  es: {
    title: 'Pack Misterioso Vape',
    sub: 'Gran relación calidad-precio',
  },
  pt: {
    title: 'Bundle Mistério Vape',
    sub: 'Ótimo custo-benefício',
  },
  it: {
    title: 'Bundle Misterioso Vape',
    sub: 'Ottimo rapporto qualità-prezzo',
  },
  pl: {
    title: 'Vape Mystery Box',
    sub: 'Świetny stosunek jakości do ceny',
  },
  cs: {
    title: 'Vape Mystery Box',
    sub: 'Skvělý poměr ceny a kvality',
  },
  hu: {
    title: 'Vape Mystery Box',
    sub: 'Kiváló ár-érték arány',
  },
  ro: {
    title: 'Pachet Mister Vape',
    sub: 'Raport calitate-preț excelent',
  },
  bg: {
    title: 'Vape Mystery Bundle',
    sub: 'Отлично съотношение цена-качество',
  },
  sl: {
    title: 'Vape Mystery Box',
    sub: 'Odlično razmerje cene in kakovosti',
  },
  sk: {
    title: 'Vape Mystery Box',
    sub: 'Skvelý pomer ceny a kvality',
  },
  hr: {
    title: 'Vape Mystery Box',
    sub: 'Odličan omjer cijene i kvalitete',
  },
};
