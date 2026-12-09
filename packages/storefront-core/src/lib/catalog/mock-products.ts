import type { ProductListItem } from '@/lib/saleor/types';
import { PRODUCT_CARD_ATTR, PRODUCT_CARD_META } from '@/config/store.config';

function mockMeta(
  entries: Partial<Record<keyof typeof PRODUCT_CARD_META, string>>,
): ProductListItem['metadata'] {
  return Object.entries(entries).map(([key, value]) => ({
    key: PRODUCT_CARD_META[key as keyof typeof PRODUCT_CARD_META],
    value: value!,
  }));
}

function mockHighlights(text: string): ProductListItem['attributes'] {
  return [
    {
      attribute: { slug: PRODUCT_CARD_ATTR.highlights, name: '亮点' },
      values: [{ name: text, plainText: text }],
    },
  ];
}

/** Saleor 暂无商品时的展示数据，与 MB 原页面一致 */
export const MOCK_PRODUCTS: ProductListItem[] = [
  {
    id: 'mock-1',
    slug: 'disposable-8000-mango',
    name: '一次性电子烟 8000口 大雾量 芒果冰 便携正品',
    thumbnail: null,
    pricing: {
      priceRange: { start: { gross: { amount: 12.99, currency: 'USD' } } },
      priceRangeUndiscounted: { start: { gross: { amount: 25.99, currency: 'USD' } } },
    },
    category: { name: '一次性电子烟', slug: 'disposable' },
    metadata: mockMeta({
      deliveryTag: '3日达',
      soldCount: '12000',
      reviewCount: '12000',
      reviewSummary: '92%回购',
    }),
    attributes: mockHighlights('8000口,芒果冰,5% 尼古丁'),
  },
  {
    id: 'mock-2',
    slug: 'pod-kit-mint',
    name: '换弹式雾化套装 含2颗烟弹 可充电 烟杆套装',
    thumbnail: null,
    pricing: {
      priceRange: { start: { gross: { amount: 19.99, currency: 'USD' } } },
      priceRangeUndiscounted: { start: { gross: { amount: 39.99, currency: 'USD' } } },
    },
    category: { name: '换弹式', slug: 'pod' },
    metadata: mockMeta({
      deliveryTag: '3日达',
      soldCount: '8653',
      reviewCount: '8653',
      reviewSummary: '89%好评',
    }),
    attributes: mockHighlights('可充电,薄荷,2ml × 2'),
  },
  {
    id: 'mock-3',
    slug: 'nic-salt-watermelon',
    name: '尼古丁盐烟油 30ml 西瓜冰 多口味可选',
    thumbnail: null,
    pricing: {
      priceRange: { start: { gross: { amount: 8.49, currency: 'USD' } } },
      priceRangeUndiscounted: { start: { gross: { amount: 15.99, currency: 'USD' } } },
    },
    category: { name: '烟油烟盐', slug: 'e-liquid' },
    metadata: mockMeta({
      deliveryTag: '3日达',
      soldCount: '5210',
      reviewCount: '5210',
      reviewSummary: '95%口味赞',
    }),
    attributes: mockHighlights('30ml,35mg,西瓜冰'),
  },
  {
    id: 'mock-4',
    slug: 'mod-80w',
    name: '大功率雾化器 80W 可调温 Type-C 快充',
    thumbnail: null,
    pricing: {
      priceRange: { start: { gross: { amount: 24.99, currency: 'USD' } } },
      priceRangeUndiscounted: { start: { gross: { amount: 45.0, currency: 'USD' } } },
    },
    category: { name: '雾化设备', slug: 'mod' },
    metadata: mockMeta({
      deliveryTag: '3日达',
      soldCount: '3402',
      reviewCount: '3402',
      reviewSummary: '88%烟雾大',
    }),
    attributes: mockHighlights('80W,0.15Ω,Type-C'),
  },
  {
    id: 'mock-5',
    slug: 'disposable-12000-blueberry',
    name: '一次性电子烟 12000口 蓝莓覆盆子 超长续航',
    thumbnail: null,
    pricing: {
      priceRange: { start: { gross: { amount: 15.99, currency: 'USD' } } },
      priceRangeUndiscounted: { start: { gross: { amount: 29.99, currency: 'USD' } } },
    },
    category: { name: '一次性电子烟', slug: 'disposable' },
    metadata: mockMeta({
      deliveryTag: '3日达',
      soldCount: '9100',
      reviewCount: '9100',
      reviewSummary: '90%续航久',
    }),
    attributes: mockHighlights('12000口,蓝莓覆盆子,5% 尼古丁'),
  },
  {
    id: 'mock-6',
    slug: 'charging-case-1500',
    name: '便携充电盒 适配主流烟杆 1500mAh 随身充',
    thumbnail: null,
    pricing: {
      priceRange: { start: { gross: { amount: 9.99, currency: 'USD' } } },
      priceRangeUndiscounted: { start: { gross: { amount: 18.99, currency: 'USD' } } },
    },
    category: { name: '充电配件', slug: 'accessories' },
    metadata: mockMeta({
      deliveryTag: '3日达',
      soldCount: '2840',
      reviewCount: '2840',
      reviewSummary: '87%便携',
    }),
    attributes: mockHighlights('1500mAh,Type-C,便携'),
  },
  {
    id: 'mock-7',
    slug: 'pods-4pack-watermelon',
    name: '烟弹替换装 4颗装 西瓜薄荷 通用型烟弹',
    thumbnail: null,
    pricing: {
      priceRange: { start: { gross: { amount: 13.49, currency: 'USD' } } },
      priceRangeUndiscounted: { start: { gross: { amount: 22.99, currency: 'USD' } } },
    },
    category: { name: '换弹式', slug: 'pod' },
    metadata: mockMeta({
      deliveryTag: '3日达',
      soldCount: '6778',
      reviewCount: '6778',
      reviewSummary: '91%味道正',
    }),
    attributes: mockHighlights('4颗装,2ml/颗,3% 尼古丁'),
  },
  {
    id: 'mock-8',
    slug: 'coil-kit',
    name: '雾化器配件套装 线圈+硅胶圈 通用维修包',
    thumbnail: null,
    pricing: {
      priceRange: { start: { gross: { amount: 6.99, currency: 'USD' } } },
      priceRangeUndiscounted: { start: { gross: { amount: 12.99, currency: 'USD' } } },
    },
    category: { name: '雾化设备', slug: 'mod' },
    metadata: mockMeta({
      deliveryTag: '3日达',
      soldCount: '1560',
      reviewCount: '1560',
      reviewSummary: '85%耐用',
    }),
    attributes: mockHighlights('5件套,通用,易更换'),
  },
];

const EMOJI_MAP: Record<string, string> = {
  'mock-1': '💨',
  'mock-2': '🚬',
  'mock-3': '🫧',
  'mock-4': '🔋',
  'mock-5': '💨',
  'mock-6': '🔌',
  'mock-7': '🍉',
  'mock-8': '🧰',
};

const BG_MAP: Record<string, string> = {
  'mock-1': '#eaf4ff',
  'mock-2': '#fff0f0',
  'mock-3': '#eafaf0',
  'mock-4': '#f3eaff',
  'mock-5': '#fff6e5',
  'mock-6': '#eaf4ff',
  'mock-7': '#fff0f5',
  'mock-8': '#eafaf0',
};

export function getProductEmoji(id: string) {
  return EMOJI_MAP[id] ?? '💨';
}

export function getProductBg(id: string) {
  return BG_MAP[id] ?? '#eaf4ff';
}
