import { fetchVariantWarehouseFree, isWarehouseOutOfStock } from '@/lib/saleor/warehouse-stock';
import { resolveScope } from '../scope';
import type { Scope } from '../types';

export interface VariantAvailability {
  free: number;
  quantity: number;
  allocated: number;
  /** 查到真实库存行；false 时前台不应提示缺货 */
  known: boolean;
  /** Stock 插件判定的「库存紧张」（随机口味等规则在插件里折算） */
  outOfStock: boolean;
}

export interface LineAvailability extends VariantAvailability {
  variantId: string;
  channel: string;
  /** 历史字段名：库存紧张但仍可下单 */
  presale: boolean;
}

export interface AvailabilityLine {
  variantId: string;
  channel?: string;
}

const UNKNOWN: VariantAvailability = {
  free: 0,
  quantity: 0,
  allocated: 0,
  known: false,
  outOfStock: false,
};

export const stock = {
  /**
   * 购物车 / 详情：按渠道仓刷新每行库存状态。
   * 每行可带自己的 channel（国际站聚合时来源渠道不同）。
   */
  async availability(
    lines: AvailabilityLine[],
    scope: Scope = {},
  ): Promise<{ byVariantId: Record<string, VariantAvailability>; byLine: LineAvailability[] }> {
    const { channel: defaultChannel } = resolveScope(scope);
    const rows = lines
      .map((line) => ({
        variantId: line.variantId?.trim(),
        channel: line.channel?.trim() || defaultChannel,
      }))
      .filter((line): line is { variantId: string; channel: string } => Boolean(line.variantId));

    const byVariantId: Record<string, VariantAvailability> = {};
    if (rows.length === 0) return { byVariantId, byLine: [] };

    const idsByChannel = new Map<string, Set<string>>();
    for (const row of rows) {
      const ids = idsByChannel.get(row.channel) ?? new Set<string>();
      ids.add(row.variantId);
      idsByChannel.set(row.channel, ids);
    }

    await Promise.all(
      [...idsByChannel].map(async ([channel, ids]) => {
        const found = await fetchVariantWarehouseFree(channel, [...ids]);
        for (const id of ids) {
          const row = found[id];
          byVariantId[id] = {
            free: row?.free ?? 0,
            quantity: row?.quantity ?? 0,
            allocated: row?.allocated ?? 0,
            known: row?.known === true,
            outOfStock: isWarehouseOutOfStock(row),
          };
        }
      }),
    );

    const byLine = rows.map((row) => {
      const info = byVariantId[row.variantId] ?? UNKNOWN;
      return { variantId: row.variantId, channel: row.channel, ...info, presale: info.outOfStock };
    });
    return { byVariantId, byLine };
  },
};
