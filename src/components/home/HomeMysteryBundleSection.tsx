import { HomeHeroLive } from '@/components/home/HomeHeroLive';
import { resolveHomeBanners } from '@/lib/catalog/home-banners';
import { HOME_BANNER_FALLBACK } from '@/config/home-banner-fallback';
import { DEFAULT_CHANNEL_SLUG, type ChannelSlug } from '@/config/store.config';
import { fetchStorefrontOpsSettings } from '@/lib/storefront-ops';

/**
 * 首页头图：全球站 Banner / 本地站盲盒。
 * 构建/SSR 先注入运营配置，Banner 图进首屏 HTML（砍 LCP 发现延迟）；
 * 客户端仍会刷新配置，改 Banner 不必立刻重打包也能更新。
 */
export async function HomeMysteryBundleSection({
  channel,
}: {
  channel: ChannelSlug;
}) {
  const initialOps =
    channel === DEFAULT_CHANNEL_SLUG ? await fetchStorefrontOpsSettings() : null;
  const first = initialOps
    ? resolveHomeBanners(initialOps, HOME_BANNER_FALLBACK)[0]
    : null;
  const hasMobile = Boolean(first && first.mobileImage !== first.desktopImage);

  return (
    <>
      {/* 按视口 preload，手机不抢 PC 大图（react-dom preload 类型无 media） */}
      {first && hasMobile ? (
        <>
          <link
            rel="preload"
            as="image"
            href={first.mobileImage}
            media="(max-width: 768px)"
            fetchPriority="high"
          />
          <link
            rel="preload"
            as="image"
            href={first.desktopImage}
            media="(min-width: 769px)"
            fetchPriority="high"
          />
        </>
      ) : null}
      {first && !hasMobile ? (
        <link rel="preload" as="image" href={first.desktopImage} fetchPriority="high" />
      ) : null}
      <HomeHeroLive channel={channel} initialOps={initialOps} />
    </>
  );
}
