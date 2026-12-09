import {
  fetchContentPreview,
  isContentEngineEnabled,
  type ContentPage,
  type ContentSectionData,
} from './client';
import { loadContentSections } from './engine';

interface ServerSectionsInput {
  scope?: 'product' | 'category' | 'global';
  productSku?: string | null;
  target?: string | null;
  channel?: string | null;
  locale?: string | null;
  /** 默认 false：产品页评论走独立组件 */
  includeReviews?: boolean;
}

/** 服务端预取内容位；只给 RSC/SSR 用，浏览器不要 import */
export async function fetchServerContentSections({
  scope = 'product',
  productSku = null,
  target = null,
  channel = null,
  locale = null,
  includeReviews = false,
}: ServerSectionsInput): Promise<ContentSectionData[]> {
  if (!isContentEngineEnabled()) return [];
  try {
    return await loadContentSections({
      scope,
      productSku,
      target,
      channel,
      locale,
      includeReviews,
    });
  } catch {
    return [];
  }
}

/** 服务端预取预览条目 */
export async function fetchServerPreviewSection(
  token: string | null | undefined,
): Promise<ContentSectionData[] | undefined> {
  if (!token) return undefined;
  try {
    const page: ContentPage = await fetchContentPreview(token);
    if (!page.entries.length) return [];
    return [
      {
        slot: {
          type: page.type.key,
          key: page.type.key,
          label: page.type.name,
          renderer: page.type.renderer || 'rich_text',
          position: 1,
          displayMode: 'section',
        },
        page,
      },
    ];
  } catch {
    return [];
  }
}
