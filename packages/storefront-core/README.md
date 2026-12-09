# @24kvape/storefront-core

母版业务层：各站皮肤可共用。封装目标——**填参数拿数据、换皮不改逻辑**。

## 归属（图一原则）

| 放进 core（可一直复用） | 留在各站皮肤（随时换脸） |
|-------------------------|--------------------------|
| `lib/` Saleor / cart / catalog / seo | `components/` Header、列表卡、首页构图 |
| `sdk/` `api.catalog.*` 等请求 | `styles/`、`app/` |
| `hooks/` 秒杀、运营配置、库存 | `config/` brand、markets |
| `contexts/` 业务状态 | `i18n/`、`public/` |

## 写前台怎么用

```ts
// 1) 运营配置（SSR 可先 fetchStorefrontOpsSettings 再注入）
import { useStorefrontOps } from '@/hooks/catalog';
const ops = useStorefrontOps(initialOps);

// 2) 秒杀品（首页 / 商城 / 优惠页同一套）
import { useFlashDealProducts } from '@/hooks/catalog';
const { dealProducts, regularProducts } = useFlashDealProducts({
  deals: ops.deals,
  channel,
  products,
  lang,
  limit: 4,
});

// 3) 纯函数（SSR 也能用）
import { resolveFlashDealProducts, resolveHomeBanners } from '@/lib/catalog';
import { api } from '@/sdk';
await api.catalog.product(slug);
```

皮肤只负责：标题文案、栅格、卡片样式、是否 SSR 注入 `initialOps`。

## 换皮

1. 复制皮肤目录（如 `website01`）
2. `npm run sync:core`（或 file: 指向母版 `packages/storefront-core`）
3. 改 `config/brand`、样式、首页/PDP 构图——**不要**再复制一份 `lib/`

## 本地

```bash
cd 24kvape && npm run dev
cd website01 && npm run sync:core && npm run dev
```
