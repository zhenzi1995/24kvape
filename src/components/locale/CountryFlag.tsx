import type { RegionOption } from '@/lib/locale';

interface CountryFlagProps {
  region: Pick<RegionOption, 'flagColors' | 'isCircle' | 'flagStripes'>;
  className?: string;
}

export function CountryFlag({ region, className }: CountryFlagProps) {
  if (region.isCircle && region.flagColors.length === 2) {
    return (
      <svg className={className} viewBox="0 0 22 16" aria-hidden="true">
        <rect width="22" height="16" rx="2" fill={region.flagColors[0]} />
        <circle cx="11" cy="8" r="4.5" fill={region.flagColors[1]} />
      </svg>
    );
  }

  // 三色：默认横条（匈/克/斯洛伐克/斯洛文尼亚等）；意/罗等竖条用 flagStripes: 'vertical'
  if (region.flagColors.length >= 3) {
    const [a, b, c] = region.flagColors;
    if (region.flagStripes === 'vertical') {
      return (
        <svg className={className} viewBox="0 0 22 16" aria-hidden="true">
          <rect width="22" height="16" rx="2" fill={b} />
          <rect width="7.3" height="16" fill={a} />
          <rect x="14.7" width="7.3" height="16" fill={c!} />
        </svg>
      );
    }
    return (
      <svg className={className} viewBox="0 0 22 16" aria-hidden="true">
        <rect width="22" height="16" rx="2" fill={a} />
        <rect y="5.33" width="22" height="5.34" fill={b} />
        <rect y="10.67" width="22" height="5.33" fill={c!} />
      </svg>
    );
  }

  return (
    <svg className={className} viewBox="0 0 22 16" aria-hidden="true">
      <rect width="22" height="16" rx="2" fill={region.flagColors[0]} />
      <rect y="5" width="22" height="6" fill={region.flagColors[1]} />
    </svg>
  );
}
