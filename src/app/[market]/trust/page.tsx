import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { getServerChannelSlug, getServerLanguageCode, getServerMarketSegment } from '@/lib/market/server-locale';
import { buildPageMetadata } from '@/lib/seo';
import { translate } from '@/i18n/translate';
import {
  fetchContentPage,
  fetchContentStats,
  isContentEngineEnabled,
  type ContentStats,
} from '@/lib/content/client';
import {
  MERCHANT_PROFILE,
  merchantProfileFromData,
  type MerchantProfile,
} from '@/config/merchant';
import { MerchantTrustCard, type TrustReview } from '@/components/trust/MerchantTrustCard';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: `24K Trust | ${BRAND.name}`,
    description: `Merchant profile, buyer protection and verified customer reviews for ${BRAND.name}.`,
    pathSuffix: '/trust',
  });
}

function toReview(entry: {
  id: string;
  data: Record<string, unknown>;
  author?: { name?: string | null } | null;
  productSku?: string | null;
}): TrustReview {
  return {
    id: entry.id,
    name: entry.author?.name || 'Customer',
    stars: Math.min(5, Math.max(0, (Number(entry.data.rating) || 0) / 2)),
    text: String(entry.data.content ?? ''),
    productName: entry.productSku || undefined,
  };
}

export default async function TrustPage() {
  const [channel, lang, market] = await Promise.all([
    getServerChannelSlug(),
    getServerLanguageCode(),
    getServerMarketSegment(),
  ]);

  let stats: ContentStats | null = null;
  let reviews: TrustReview[] = [];
  let profile: MerchantProfile = MERCHANT_PROFILE;

  if (isContentEngineEnabled()) {
    try {
      const [statsResult, reviewPage, profilePage] = await Promise.all([
        fetchContentStats('product_review', { channel }),
        fetchContentPage('product_review', { channel, pageSize: 6 }),
        fetchContentPage('merchant_profile', { pageSize: 1 }),
      ]);
      stats = statsResult?.stats ?? null;
      reviews = reviewPage?.entries?.map(toReview) ?? [];
      const data = profilePage?.entries?.[0]?.data;
      if (data) profile = merchantProfileFromData(data);
    } catch {
      // 静默降级
    }
  }

  return (
    <main className="trust-page">
      <header className="trust-hero">
        <p className="trust-eyebrow">24K Trust</p>
        <h1>{translate(lang, 'trust.title')}</h1>
        <p>{translate(lang, 'trust.lead')}</p>
      </header>
      <MerchantTrustCard
        profile={profile}
        stats={stats}
        reviews={reviews}
        market={market}
        showTrustLink={false}
        hideTrustLink
      />
    </main>
  );
}
