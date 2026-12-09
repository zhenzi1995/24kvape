import { formatFiveStarDisplay } from '@/lib/comments/format';

type StarRatingProps = {
  count: number;
  className?: string;
  /** full: ★+☆；compact: 仅实心星 */
  variant?: 'full' | 'compact';
};

/** 统一的星级展示 */
export function StarRating({
  count,
  className,
  variant = 'full',
}: StarRatingProps) {
  const stars =
    variant === 'compact'
      ? '★'.repeat(Math.min(5, Math.max(0, Math.round(count))))
      : formatFiveStarDisplay(count);

  return <span className={className}>{stars}</span>;
}
