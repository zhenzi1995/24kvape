import Link from 'next/link';
import { HOME_POSTERS, type HomePoster } from '@/config/home-posters';

function PlaceholderContent({ poster, index }: { poster: HomePoster; index: number }) {
  return (
    <>
      <span className="home-poster-index" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>
      <span className="home-poster-plus" aria-hidden="true">
        +
      </span>
      <span className="home-poster-size" aria-hidden="true">
        1200 × 600
      </span>
    </>
  );
}

function ImageContent({ poster, eager }: { poster: HomePoster; eager: boolean }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="home-poster-img"
        src={poster.image}
        alt={poster.label}
        width={1200}
        height={600}
        sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 200px"
        loading={eager ? 'eager' : 'lazy'}
        decoding={eager ? 'sync' : 'async'}
      />
      {poster.kicker || poster.label ? (
        <span className="home-poster-caption">
          {poster.kicker ? (
            <span className="home-poster-kicker">{poster.kicker}</span>
          ) : null}
          <span className="home-poster-label">{poster.label}</span>
        </span>
      ) : null}
    </>
  );
}

function PosterItem({ poster, index }: { poster: HomePoster; index: number }) {
  const hasImage = Boolean(poster.image);
  const className = `home-poster ${hasImage ? 'home-poster--image' : 'home-poster--empty'}`;
  const content = hasImage ? (
    <ImageContent poster={poster} eager={index === 0} />
  ) : (
    <PlaceholderContent poster={poster} index={index} />
  );

  if (!poster.href) {
    return (
      <div
        className={className}
        role={hasImage ? undefined : 'group'}
        aria-label={hasImage ? undefined : `${poster.label} — image slot 1200 × 600`}
      >
        {content}
      </div>
    );
  }

  if (poster.external) {
    return (
      <a
        className={className}
        href={poster.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={poster.label}
      >
        {content}
      </a>
    );
  }

  return (
    <Link className={className} href={poster.href} aria-label={poster.label}>
      {content}
    </Link>
  );
}

/**
 * 聚合站首页海报位：6 个品牌站入口。
 * 当前只放图片展位，设计图/目标域名就位后改 `src/config/home-posters.ts`。
 */
export function HomePosterRow() {
  const posters = HOME_POSTERS.filter((p) => p.enabled);
  if (posters.length === 0) return null;

  return (
    <section className="home-posters" aria-label="Brand destinations">
      <div className="home-posters-grid">
        {posters.map((poster, i) => (
          <PosterItem key={poster.id} poster={poster} index={i} />
        ))}
      </div>
    </section>
  );
}
