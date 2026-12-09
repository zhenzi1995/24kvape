import { fetchStockReadonly } from '@/lib/stock-public';
import type { StorefrontOpsSettings } from '@/lib/storefront-ops';
import { resolveScope } from '../scope';
import type { Scope } from '../types';

export interface FreeShippingOffer {
  amount: number;
  currency: string;
}

/** 店铺运营配置：浏览器直接读 Stock 插件的公开只读接口（无密钥，带 CORS） */
export const shop = {
  /** 横幅 / 导航 / 联系方式 / 起订量 / 本地市场开关等；插件不可用返回 null */
  async opsConfig(): Promise<StorefrontOpsSettings | null> {
    const res = await fetchStockReadonly('storefront-config', {}, { cache: 'no-store' });
    if (!res?.ok) return null;
    const json = (await res.json().catch(() => null)) as { settings?: StorefrontOpsSettings } | null;
    return json?.settings ?? null;
  },

  /** 满额包邮门槛；没有配置返回 null */
  async freeShipping(scope: Scope = {}): Promise<FreeShippingOffer | null> {
    const { channel } = resolveScope(scope);
    const res = await fetchStockReadonly('free-shipping-threshold', { channel });
    if (!res?.ok) return null;
    const json = (await res.json().catch(() => null)) as {
      amount?: number | null;
      currency?: string | null;
    } | null;
    if (typeof json?.amount !== 'number' || json.amount <= 0 || !json.currency) return null;
    return { amount: json.amount, currency: json.currency };
  },
};
