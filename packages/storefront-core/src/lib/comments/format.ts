import type { LanguageCode } from '@/config/store.config';
import type { CommentItem } from '@/lib/comments/types';
import { maskEmailForPublic } from '@/lib/mask-email';

/** pl 评分 1～10 → 前台 5 星（整数） */
export function ratingToStars(rating: number): number {
  return Math.min(5, Math.max(1, Math.round(rating / 2)));
}

/** pl 评分 1～10 → 前台 5 星制小数（如 4.8） */
export function ratingToScore(rating: number): number {
  return Math.round((rating / 2) * 10) / 10;
}

/** 5 分制评分 → ★/☆ 字符串 */
export function formatFiveStarDisplay(score: number): string {
  const filled = Math.min(5, Math.max(0, Math.round(score)));
  return `${'★'.repeat(filled)}${'☆'.repeat(5 - filled)}`;
}

export function maskUserId(userId: string): string {
  if (userId.length <= 8) return 'u***';
  return `${userId.slice(0, 4)}***`;
}

export function formatReviewDate(iso: string, languageCode: LanguageCode): string {
  try {
    return new Intl.DateTimeFormat(languageCode === 'ja' ? 'ja-JP' : 'en', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function mapCommentToDisplay(
  item: CommentItem,
  languageCode: LanguageCode,
) {
  const stars = ratingToStars(item.rating);
  return {
    id: item.id != null ? String(item.id) : '',
    name: item.user_email
      ? maskEmailForPublic(item.user_email)
      : maskUserId(item.user_id),
    meta: formatReviewDate(item.date_created, languageCode),
    stars,
    text: item.content,
    images: item.media_links?.length ? item.media_links : undefined,
    likes: item.likes ?? 0,
    productSku: item.product_sku,
  };
}
