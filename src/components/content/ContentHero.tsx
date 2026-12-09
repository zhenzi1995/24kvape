import type { ReactNode } from 'react';

/** 内容页顶部横幅（支持 / 关于共用）：左文案 + 右产品图拼底 */
export function ContentHero({
  variant,
  eyebrow,
  title,
  lead,
  actions,
  image,
}: {
  /** 支持页用橙底图，关于页用深底图 */
  variant: 'support' | 'about';
  eyebrow: string;
  title: string;
  lead: string;
  actions?: ReactNode;
  /** 背景产品图：只露右侧，左侧实色渐变保证文字可读 */
  image: { src: string };
}) {
  return (
    <header className={`content-hero content-hero--${variant} content-hero--photo`}>
      <img
        className="content-hero-bg"
        src={image.src}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        fetchPriority="high"
      />
      <span className="content-hero-shade" aria-hidden="true" />
      <div className="content-hero-copy">
        <p className="content-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="content-lead">{lead}</p>
        {actions ? <div className="content-hero-actions">{actions}</div> : null}
      </div>
    </header>
  );
}
