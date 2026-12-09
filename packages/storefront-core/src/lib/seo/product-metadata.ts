import type { Metadata } from 'next';
import type { Product } from '@/lib/saleor/types';
import { parseProductDescription } from '@/lib/saleor/product-description';
import { localizePath } from '@/lib/market/market-path';
import { buildMarketAlternates, getMarketLanguageCode } from '@/lib/seo';
import type { ProductReviewSeed } from '@/lib/comments/product-review-seed';
import { ratingToStars } from '@/lib/comments/format';
import { maskEmailForPublic } from '@/lib/mask-email';
import { MARKET_CATALOG } from '@/config/markets.catalog';
import {
  absoluteUrl,
  MARKET_SEO,
  resolveSeoMarket,
  SITE_NAME,
  SITE_URL,
} from '@/lib/seo/constants';
import {
  buildLocalizedProductDescription,
  buildLocalizedProductTitle,
} from '@/lib/seo/product-title';
import {
  enrichProductSeoName,
  extractMlFromDescription,
  parseProductSeoName,
} from '@/lib/seo/product-name-formula';
import { readChannelSeoFromProduct } from '@/lib/seo/product-channel-seo';
import { isVariantOutOfStock } from '@/lib/saleor/stock';

const JSON_LD_REVIEW_LIMIT = 10;

/** Saleor 里仍有旧品牌名；SEO/结构化数据统一显示当前品牌 */
function normalizeBrandName(value: string): string {
  return value.replace(/\bLynkVape\b/gi, SITE_NAME);
}

/** 市场段 → ISO 国家码（商家信息 shipping / return 用） */
function offerCountryForMarket(market: string): string {
  const segment = market.toLowerCase();
  const entry = Object.values(MARKET_CATALOG).find(
    (item) => item.urlSegment === segment,
  );
  return entry?.freeShippingProbe.country ?? 'US';
}

function priceValidUntilDate(days = 180): string {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

/** Offer.validFrom：价格生效日起点（GSC「offers 未填 validFrom」） */
function offerValidFromDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function buildProductMetadata(
  product: Product,
  market: string,
  slug: string,
): Promise<Metadata> {
  const lang = getMarketLanguageCode(market);
  const { plain } = parseProductDescription(product.description);
  const ml = extractMlFromDescription(plain);
  const seoName = normalizeBrandName(enrichProductSeoName(product.name, { ml }));
  const parsed = parseProductSeoName(seoName);
  const channelSeo = readChannelSeoFromProduct(product, market);
  // 默认站优先渠道 SEO；本地站优先本地语言模板，避免 /pl、/jp 出现英文 TDK
  const preferChannelSeo = resolveSeoMarket(market) === 'default';
  const title = normalizeBrandName(
    preferChannelSeo
      ? channelSeo.title?.trim() ||
          product.seoTitle?.trim() ||
          buildLocalizedProductTitle(seoName, lang)
      : buildLocalizedProductTitle(seoName, lang),
  );
  const description = normalizeBrandName(
    preferChannelSeo
      ? channelSeo.description?.trim() ||
          product.seoDescription?.trim() ||
          buildLocalizedProductDescription(seoName, plain, lang)
      : buildLocalizedProductDescription(seoName, plain, lang),
  );
  const pathSuffix = `/products/${slug}`;
  const publicPath = localizePath(pathSuffix, market);
  const { languages } = await buildMarketAlternates(pathSuffix);
  const price = product.pricing?.priceRange?.start?.gross;
  const imageUrl = product.thumbnail?.url ?? product.media?.[0]?.url;
  const seoMarket = resolveSeoMarket(market);
  const copy = MARKET_SEO[seoMarket];
  const stock = product.variants?.[0]?.quantityAvailable;
  const inStock = !isVariantOutOfStock(stock);

  return {
    // absolute：标题模板已含品牌名，避免根 layout 的 title.template 再拼一次品牌名
    title: { absolute: title },
    description,
    keywords: [
      seoName,
      normalizeBrandName(product.name),
      parsed.core,
      parsed.shortK,
      parsed.multi,
      parsed.ml,
      parsed.puffs ? `${parsed.puffs} puffs` : null,
      parsed.shortK ? `${parsed.shortK} disposable vape` : null,
      parsed.multi ? `${parsed.multi} disposable vape kit` : null,
      ...copy.keywords,
      product.category?.name,
      'disposable vape',
      'disposable vapes',
      'buy disposable vape online',
      'multi flavor disposable vape',
      'disposable vape kit',
    ].filter(Boolean) as string[],
    authors: [{ name: SITE_NAME }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    alternates: {
      canonical: `${SITE_URL}${publicPath}`,
      languages,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}${publicPath}`,
      siteName: SITE_NAME,
      locale: copy.ogLocale,
      type: 'website',
      images: imageUrl
        ? [
            {
              url: imageUrl,
              width: 1200,
              height: 1200,
              alt: product.thumbnail?.alt || `${seoName} – ${SITE_NAME}`,
            },
          ]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
    other: {
      ...(price
        ? {
            'product:price:amount': String(price.amount),
            'product:price:currency': price.currency,
            'product:availability': inStock ? 'in stock' : 'out of stock',
            'product:brand': SITE_NAME,
            'product:condition': 'new',
          }
        : {}),
      'geo.region': copy.geoRegion,
      'geo.placename': copy.geoPlacename,
    },
  };
}

export function buildProductJsonLd(
  product: Product,
  market: string,
  reviewSeed?: ProductReviewSeed | null,
  delivery?: { minDays: number; maxDays: number } | null,
) {
  const { plain } = parseProductDescription(product.description);
  const lang = getMarketLanguageCode(market);
  const ml = extractMlFromDescription(plain);
  const seoName = normalizeBrandName(enrichProductSeoName(product.name, { ml }));
  const fallbackDesc = buildLocalizedProductDescription(seoName, '', lang);
  const price = product.pricing?.priceRange?.start?.gross;
  const images = [
    ...(product.media?.map((m) => m.url) ?? []),
    ...(product.thumbnail?.url ? [product.thumbnail.url] : []),
  ].filter((url, i, arr) => arr.indexOf(url) === i);

  const publicPath = localizePath(`/products/${product.slug}`, market);
  const returnsPath = localizePath('/policies/returns', market);
  const shippingPath = localizePath('/policies/shipping', market);
  const reviewCount = reviewSeed?.total ?? 0;
  const avgScore = reviewSeed?.avgScore ?? null;
  const stock = product.variants?.some((v) => (v.quantityAvailable ?? 0) > 0);
  const availability = stock
    ? 'https://schema.org/InStock'
    : 'https://schema.org/OutOfStock';
  const country = offerCountryForMarket(market);
  const transitMin = Math.max(1, delivery?.minDays ?? 3);
  const transitMax = Math.max(transitMin, delivery?.maxDays ?? 7);

  // 评论结构化数据勿改（已大量收录）
  const aggregateRating =
    reviewCount > 0 && avgScore != null
      ? {
          '@type': 'AggregateRating',
          ratingValue: avgScore,
          bestRating: 5,
          worstRating: 1,
          reviewCount,
        }
      : undefined;

  const review = (reviewSeed?.firstPage.items ?? [])
    .slice(0, JSON_LD_REVIEW_LIMIT)
    .map((item) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: item.user_email
          ? maskEmailForPublic(item.user_email)
          : 'Verified Customer',
      },
      datePublished: item.date_created,
      reviewBody: item.content,
      reviewRating: {
        '@type': 'Rating',
        ratingValue: ratingToStars(item.rating),
        bestRating: 5,
        worstRating: 1,
      },
      ...(item.media_links?.length ? { image: item.media_links } : {}),
    }));

  const brandName = normalizeBrandName(
    product.attributes
      ?.find((a) => /brand|ブランド/i.test(a.attribute.slug ?? a.attribute.name ?? ''))
      ?.values?.[0]?.name ?? SITE_NAME,
  );

  // 商家信息：退货政策（GSC Merchant Listings 推荐字段）
  // 买家自行承担寄回运费 → ReturnFeesCustomerResponsibility
  const returnsUrl = absoluteUrl(returnsPath);
  const hasMerchantReturnPolicy = {
    '@type': 'MerchantReturnPolicy',
    '@id': `${returnsUrl}#policy`,
    applicableCountry: country,
    returnPolicyCountry: country,
    returnPolicyCategory:
      'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 14,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
    refundType: 'https://schema.org/FullRefund',
    url: returnsUrl,
    merchantReturnLink: returnsUrl,
  };

  // shippingDetails：包邮示意 + 送达窗口（GSC 未填 shippingDetails）
  const shippingDetails = price
    ? {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: 0,
          currency: price.currency,
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: country,
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 0,
            maxValue: 1,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: transitMin,
            maxValue: transitMax,
            unitCode: 'DAY',
          },
        },
        shippingSettingsLink: absoluteUrl(shippingPath),
      }
    : undefined;

  const validFrom = offerValidFromDate();
  const priceValidUntil = priceValidUntilDate(180);

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: seoName,
    description: plain.trim() || fallbackDesc,
    image: images.length ? images : undefined,
    sku: product.variants?.[0]?.sku ?? product.slug,
    mpn: product.variants?.[0]?.sku ?? undefined,
    category: product.category?.name ?? undefined,
    url: absoluteUrl(publicPath),
    brand: {
      '@type': 'Brand',
      name: brandName,
    },
    ...(aggregateRating ? { aggregateRating } : {}),
    ...(review.length ? { review } : {}),
    offers: price
      ? {
          '@type': 'Offer',
          price: Number(price.amount),
          priceCurrency: price.currency,
          validFrom,
          priceValidUntil,
          availability,
          itemCondition: 'https://schema.org/NewCondition',
          url: absoluteUrl(publicPath),
          seller: {
            '@type': 'Organization',
            name: SITE_NAME,
            url: SITE_URL,
          },
          hasMerchantReturnPolicy,
          // Google 商家信息常读数组形态
          ...(shippingDetails ? { shippingDetails: [shippingDetails] } : {}),
        }
      : undefined,
  };
}
