import { openChatwootWidget } from '@/lib/chatwoot-loader';

/** 打开客服：先出带标题的面板，SDK 就绪且真窗口可见后再切换；失败则引导联系页 */
export function openChatwoot(contactHref = '/contact'): void {
  if (typeof window === 'undefined') return;
  void openChatwootWidget(contactHref);
}
