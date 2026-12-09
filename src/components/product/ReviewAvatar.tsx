'use client';

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * 真人照片头像：randomuser 公开人像库（男/女各 100 张 = 200）。
 * 同一 seed 稳定映射；不同评论尽量不撞脸。
 */
function avatarSrc(seed: string): string {
  const h = hashSeed(seed);
  const gender = h % 2 === 0 ? 'men' : 'women';
  const id = Math.floor(h / 2) % 100;
  return `https://randomuser.me/api/portraits/${gender}/${id}.jpg`;
}

export function ReviewAvatar({
  seed = '',
  name = '',
  className = '',
  size = 32,
}: {
  seed?: string;
  name?: string;
  className?: string;
  size?: number;
}) {
  const key = [seed, name].filter(Boolean).join('|').trim() || 'guest';

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`rv-avatar rv-avatar-photo ${className}`.trim()}
      src={avatarSrc(key)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      aria-hidden
    />
  );
}
