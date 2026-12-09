import { headers } from 'next/headers';
import { IS_STATIC_EXPORT } from '@/lib/static-export';

/**
 * 服务端按 UA / Client Hints 判断是否手机，用于首屏直接出对应布局，
 * 避免「先桌面结构、挂载后再切手机」的跳动。平板按桌面处理，挂载后以真实视口为准。
 */
export async function getServerIsMobile(): Promise<boolean> {
  // 静态打包：没有 UA，首屏按桌面，挂载后以真实视口为准
  if (IS_STATIC_EXPORT) return false;
  const h = await headers();
  const hint = h.get('sec-ch-ua-mobile');
  if (hint) return hint.includes('1');
  const ua = h.get('user-agent') ?? '';
  return /Mobi|Android|iPhone|iPod/i.test(ua);
}
