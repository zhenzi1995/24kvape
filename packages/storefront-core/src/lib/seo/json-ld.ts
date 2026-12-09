import { absoluteUrl, SITE_NAME, SITE_URL, SITE_LOGO_PATH } from '@/lib/seo/constants';
import { BRAND } from '@/config/brand';

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

export function buildOrganizationJsonLd() {
  const returnsUrl = absoluteUrl('/policies/returns');
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE_NAME,
    alternateName: [...BRAND.alternateNames],
    url: SITE_URL,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl(SITE_LOGO_PATH),
    },
    sameAs: [] as string[],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      availableLanguage: ['English', 'Japanese', 'German', 'French'],
    },
    /** 全站退货政策（GSC 推荐挂在 Organization，商品 Offer 也可引用） */
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy',
      '@id': `${returnsUrl}#policy`,
      applicableCountry: ['US', 'AT', 'DE', 'PL', 'HU', 'HR', 'SI', 'SK', 'JP'],
      returnPolicyCategory:
        'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 14,
      returnMethod: 'https://schema.org/ReturnByMail',
      returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
      refundType: 'https://schema.org/FullRefund',
      url: returnsUrl,
      merchantReturnLink: returnsUrl,
    },
  };
}

/** Google 站点名称：WebSite.name + alternateName（见 Search Central Site name） */
export function buildWebSiteJsonLd(_marketPath: string, searchPath: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE_NAME,
    alternateName: [...BRAND.alternateNames],
    // 站点名识别用根域，不要绑到某一市场路径
    url: SITE_URL,
    inLanguage: ['en', 'ja', 'pl', 'hu'],
    publisher: { '@id': ORG_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${absoluteUrl(searchPath)}?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/** 站内链接候选：清晰导航结构，供 Google 生成 Sitelinks（算法决定，非强制） */
export function buildSiteNavigationJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((item, index) => ({
      '@type': 'SiteNavigationElement',
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.path),
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildCollectionJsonLd(opts: {
  name: string;
  description?: string;
  url: string;
  products: Array<{ name: string; url: string; image?: string | null }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: opts.url,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.products.length,
      itemListElement: opts.products.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: p.url,
        name: p.name,
        ...(p.image ? { image: p.image } : {}),
      })),
    },
  };
}

/** FAQPage — 对标 Vape UK 首页 FAQ 抓取结构 */
export function buildFaqPageJsonLd(
  items: Array<{ question: string; answer: string }>,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
