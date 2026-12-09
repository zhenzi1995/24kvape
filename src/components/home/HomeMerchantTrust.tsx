import { StarRating } from '@/components/ui/StarRating';
import { BRAND } from '@/config/brand';
import { fetchContentStats, isContentEngineEnabled } from '@/lib/content/client';
import { translate } from '@/i18n/translate';
import type { ChannelSlug, LanguageCode } from '@/config/store.config';

const STATS_TIMEOUT_MS = 2500;

async function loadTrustStats(channel: ChannelSlug) {
  if (!isContentEngineEnabled()) return null;
  try {
    const result = await Promise.race([
      fetchContentStats('product_review', { channel }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), STATS_TIMEOUT_MS)),
    ]);
    if (!result || !result.stats || result.stats.count <= 0) return null;
    const avg10 = Number(result.stats.avg_rating ?? 0);
    return {
      count: result.stats.count,
      stars: Math.min(5, Math.max(0, avg10 / 2)),
      avg: avg10 / 2,
    };
  } catch {
    return null;
  }
}

/** 首页信任块：有评论数据时显示评分/数量，没有时显示服务承诺。 */
export async function HomeMerchantTrust({
  channel,
  lang,
}: {
  channel: ChannelSlug;
  lang: LanguageCode;
}) {
  const stats = await loadTrustStats(channel);
  const title = translate(lang, 'home.trustTitle', { brand: BRAND.name });
  const reviewsLabel = stats
    ? translate(lang, 'home.trustReviews', { count: stats.count })
    : translate(lang, 'home.trustReviewsEmpty');

  return (
    <section className="home-trust" aria-label={title}>
      <div className="home-trust-score">
        {stats ? (
          <>
            <strong>{stats.avg.toFixed(1)}</strong>
            <StarRating count={stats.stars} variant="compact" />
            <span>{reviewsLabel}</span>
          </>
        ) : (
          <span>{reviewsLabel}</span>
        )}
      </div>
      <div className="home-trust-items">
        <div className="home-trust-item">
          <strong>{translate(lang, 'home.trustShippingTitle')}</strong>
          <span>{translate(lang, 'home.trustShippingBody')}</span>
        </div>
        <div className="home-trust-item">
          <strong>{translate(lang, 'home.trustSupportTitle')}</strong>
          <span>{translate(lang, 'home.trustSupportBody')}</span>
        </div>
        <div className="home-trust-item">
          <strong>{translate(lang, 'home.trustSecureTitle')}</strong>
          <span>{translate(lang, 'home.trustSecureBody')}</span>
        </div>
      </div>
    </section>
  );
}
