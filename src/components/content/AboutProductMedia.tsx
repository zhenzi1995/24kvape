/** About 图文带：只用站内真实商品图，不用占位/生成图 */

type ProductShot = {
  url: string;
  name: string;
};

type Tone = 'warm' | 'cream' | 'ink';

const TONE_CLASS: Record<Tone, string> = {
  warm: 'about-shot--warm',
  cream: 'about-shot--cream',
  ink: 'about-shot--ink',
};

export function AboutProductMedia({
  products,
  tone = 'warm',
  layout = 'hero',
}: {
  products: ProductShot[];
  tone?: Tone;
  /** hero=大主图+侧小图；stack=三件叠放；single=单品居中 */
  layout?: 'hero' | 'stack' | 'single';
}) {
  const shots = products.filter((p) => p.url).slice(0, layout === 'single' ? 1 : 3);
  if (shots.length === 0) {
    return <div className={`about-shot ${TONE_CLASS[tone]} about-shot--empty`} aria-hidden />;
  }

  if (layout === 'single' || shots.length === 1) {
    const one = shots[0];
    return (
      <div className={`about-shot ${TONE_CLASS[tone]} about-shot--single`}>
        <img src={one.url} alt={one.name} loading="lazy" decoding="async" />
        <span className="about-shot-caption">{one.name}</span>
      </div>
    );
  }

  if (layout === 'stack') {
    return (
      <div className={`about-shot ${TONE_CLASS[tone]} about-shot--stack`}>
        {shots.map((shot, i) => (
          <div key={`${shot.url}-${i}`} className="about-shot-stack-item" style={{ zIndex: i + 1 }}>
            <img src={shot.url} alt={shot.name} loading="lazy" decoding="async" />
          </div>
        ))}
      </div>
    );
  }

  const [main, ...rest] = shots;
  return (
    <div className={`about-shot ${TONE_CLASS[tone]} about-shot--hero`}>
      <div className="about-shot-main">
        <img src={main.url} alt={main.name} loading="lazy" decoding="async" />
        <span className="about-shot-caption">{main.name}</span>
      </div>
      {rest.length > 0 ? (
        <div className="about-shot-side">
          {rest.map((shot, i) => (
            <div key={`${shot.url}-${i}`} className="about-shot-side-item">
              <img src={shot.url} alt={shot.name} loading="lazy" decoding="async" />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
