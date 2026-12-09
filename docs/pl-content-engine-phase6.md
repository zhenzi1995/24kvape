# pl 内容引擎 · Phase 6

> 评论当普通内容类型 / 类型字段全局共享 / 登录提交·登录获取·已购买 / 审核 draft-published / AI 密钥系统配置。  
> **明确不做（客户图一）**：往页面插固定 JS，拼 `根域名-渠道-产品-国家` 再拉内容。自有站继续 Next.js SSR。  
> **需求正文**：[pl-content-engine-requirements.md](./pl-content-engine-requirements.md)

### 链路口径（与评论系统约定）

| 点 | 结论 |
| --- | --- |
| 站 / 市场从哪来 | Next.js 从 URL 解析，不是每个渠道硬编码一套 env |
| 调内容/评论 API | 只把解析出的 `site` / `channel` / `productSku` 当查询条件带上 |
| 渠道是否「合法」 | **不做**站点↔渠道白名单二次判断（和不维护白名单是同一回事） |
| 主键 | 条目仍用 UUID；复合 ID 最多当别名，不当 PK |
| 读路径 | Request 带条件过滤；写路径 JSON body 带同样维度 |
| 浏览器与三方 | 动态站浏览器只打同域 `/api/pl`、`/api/pl-file`；上游域名留在 Node |

---

## 前台对接（已接全）

开关：`NEXT_PUBLIC_CONTENT_ENGINE=1`（见 `.env.local`）。

| 能力 | 封装位置 | 行为 |
| --- | --- | --- |
| 内容位 SSR | `lib/content/engine.ts` → `loadContentSections` / `sections-server.ts` | 首页 / 分类 / PDP 非评论内容 |
| 登录补拉私有字段 | `hooks/useContentAccessToken` + `refetchSectionsWithAuth` | 匿名 SSR → 登录后带 Token 再拉 |
| 评论列表 / 提交 | `sdk/modules/reviews.ts` | 走 `/content/product_review` |
| 评论 SSR seed | `lib/comments/product-review-seed.ts` | 内容引擎开时用 content stats+list |
| 列表评分 / 首页墙 | `collection-products` / `channel-reviews` | 同上 |
| 评论 UI | 仍用 `PdpReviewsSection` | **不**塞进 ContentSections（防双渲染） |

封装入口：

```ts
import {
  loadContentSections,
  refetchSectionsWithAuth,
  fetchProductReviewPage,
  fetchProductReviewStatsBatch,
  contentEntryToComment,
} from '@/lib/content/engine';
```

---

## 运维 / 验收

```bash
cd pl
npm run verify:phase6          # pl API 烟测
# 前台：CONTENT_ENGINE=1 起 24kvape，打开产品页看评论 + FAQ 内容位
```

| pl 侧 | 前台侧 |
| --- | --- |
| 全局类型 / 脱敏 / migrate | ✅ verify:phase6 |
| 评论 entries 读写 | ✅ reviews SDK + seed |
| read_login_required | ✅ 登录后补拉 |
| 外部 JS embed | ❌ 不做 |

---

## 本地开关

```env
NEXT_PUBLIC_CONTENT_ENGINE=1
NEXT_PUBLIC_CONTENT_SITE=24kvape
# 上游只放服务端；浏览器走同域 /api/pl、/api/pl-file
COMMENTS_API_URL=http://localhost:8055/public-api
# 可选；不配则用 COMMENTS_API_URL/content
# CONTENT_API_URL=http://localhost:8055/public-api/content
```

浏览器不直连 pl 域名；SSR 服务端仍可直连上游。
