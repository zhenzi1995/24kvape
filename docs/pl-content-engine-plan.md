# 在 saleor/pl 上加内容引擎 · 落地方案

> 我按「不新建服务，直接在现有 `saleor/pl` 评论系统上扩展」来整理。
> 如果你说的是把 `pl` 做成 Saleor App（带 manifest / Dashboard 页面 / webhook），是另一条路，见第 9 节。

---

## 0. 先说结论

`pl` 已经具备做内容引擎的大部分底座：

- Directus 11 + PostgreSQL + Redis
- Logto OIDC（`resolveUserFromToken`）
- 媒体上传（`/public-api/comments/upload`）
- AI 生成（`ai.js` / `ai-tasks.js`）
- Saleor 商品同步（`saleor-sync.js`）
- 自定义 Directus 扩展（hook + endpoint + Studio layout）
- 动态评论表 `comments_{slug}`

所以不新建服务，直接在扩展里加一个 **content 模块**，并把媒体切到 S3 兼容对象存储 + CDN：

```text
pl/
  database/init.sql                          +6 张表
  docker-compose*.yml / .env                 +S3 存储配置
  database/migrate-content-engine.sql        新增（生产迁移）
  scripts/setup-collections.mjs              +6 个 Collection
  scripts/seed-content-engine.mjs            新增（初始化站点/类型/字段/内容位）
  extensions/.../src/endpoints/content.js    新增（/public-api/content/*）
  extensions/.../src/lib/media.js             新增（CDN 地址解析）
  scripts/migrate-media-to-s3.mjs            新增（存量媒体迁移）
  extensions/.../src/endpoints/index.js      挂载 content 路由
  extensions/.../src/lib/content-schema.js   新增（字段校验）
  extensions/.../src/lib/content-store.js    新增（entries CRUD）
  extensions/.../src/lib/content-review.js   新增（旧评论适配器）
  extensions/.../src/lib/comment-table.js    +按渠道聚合查询
  extensions/.../src/modules/content-models/  Phase 3（模型编辑器页面）
```

**评论不迁移**：`product_review` 先用「适配器」读现有 `comments_{slug}`，新类型（问答/教程/法规）走 `content_entries`。
这样风险最低，现有评论、AI 评论、评论管理后台全部不动。

---

## 1. pl 现在有什么（我已看过的）

| 模块 | 位置 | 能复用什么 |
| --- | --- | --- |
| 公开 API | `src/endpoints/index.js` | CORS、路由、错误处理、上传、点赞、统计 |
| 评论表 | `src/lib/comment-table.js` | 每渠道动态表、建表/删表、按产品查询 |
| 用户 | `comment_users` + `src/lib/oidc.js` | Logto Token → 用户，自动建用户 |
| 产品 | `products` + `src/lib/saleor-sync.js` | Saleor 商品 slug 同步、渠道 SKU 缓存 |
| 媒体 | `media_files` + `/comments/upload` | 图片上传、5MB/类型限制 |
| AI | `src/lib/ai.js` / `ai-tasks.js` | 评论生成、摘要、定时任务 |
| 后台 | Directus Studio + `comment-manager` layout | 评论管理、批量操作 |
| 集合注册 | `scripts/setup-collections.mjs` | Collection/字段/权限注册 |
| 启动补字段 | `src/lib/studio-bootstrap.js` | 启动时 ALTER TABLE / 补 Studio 字段 |
| 文档 | `docs/public-api.md` | 现有 API 契约 |

结论：不需要重写，只需要在同一个扩展里加模块。

---

## 2. 目标结构

```text
sites                 站点：24kvape / bang / airmez …
  └─ site_channels    站点 ↔ Saleor 渠道
content_types         内容类型：product_review / faq / tutorial / regulation / spec / doc
  └─ content_fields   字段 + 能力（提交/读取/登录/AI）
content_entries       通用内容条目（data JSONB）——新类型用
content_slots         每个站的产品页挂哪些类型、顺序、标题
comments_{slug}       旧评论表 —— product_review 继续用
```

前台只认一个入口：

```http
GET /public-api/content/slots?site=24kvape&scope=product&productSku=BANG-001
GET /public-api/content/product_review?site=24kvape&channel=jp-market&productSku=BANG-001
GET /public-api/content/faq?site=24kvape&productSku=BANG-001
```

---

## 3. 数据库改动

### 3.1 新增表

```sql
-- 站点
CREATE TABLE IF NOT EXISTS sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(64) NOT NULL UNIQUE,        -- 24kvape / bang / airmez
  name VARCHAR(255) NOT NULL,
  domain TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  date_created TIMESTAMPTZ DEFAULT NOW(),
  date_updated TIMESTAMPTZ DEFAULT NOW()
);

-- 站点 ↔ 渠道（多对多：一个渠道可服务多个站）
CREATE TABLE IF NOT EXISTS site_channels (
  site_key VARCHAR(64) NOT NULL REFERENCES sites(key) ON DELETE CASCADE,
  channel_slug VARCHAR(128) NOT NULL REFERENCES channels(slug) ON DELETE CASCADE,
  PRIMARY KEY (site_key, channel_slug)
);

-- 内容类型
CREATE TABLE IF NOT EXISTS content_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_key VARCHAR(64) REFERENCES sites(key) ON DELETE CASCADE, -- NULL = 全站共享
  key VARCHAR(64) NOT NULL,
  name VARCHAR(255) NOT NULL,
  scope VARCHAR(16) NOT NULL DEFAULT 'product',  -- product / category / global
  renderer VARCHAR(32) NOT NULL DEFAULT 'rich_text',
  settings JSONB NOT NULL DEFAULT '{}',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  date_created TIMESTAMPTZ DEFAULT NOW(),
  date_updated TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (site_key, key)
);

-- 字段 + 能力
CREATE TABLE IF NOT EXISTS content_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type_id UUID NOT NULL REFERENCES content_types(id) ON DELETE CASCADE,
  key VARCHAR(64) NOT NULL,
  label VARCHAR(255) NOT NULL,
  field_type VARCHAR(32) NOT NULL,
  required BOOLEAN NOT NULL DEFAULT FALSE,
  position INTEGER NOT NULL DEFAULT 0,
  submit_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  read_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  login_required BOOLEAN NOT NULL DEFAULT FALSE,
  ai_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  options JSONB NOT NULL DEFAULT '{}',
  validation JSONB NOT NULL DEFAULT '{}',
  date_created TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (type_id, key)
);

-- 通用内容条目
CREATE TABLE IF NOT EXISTS content_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type_id UUID NOT NULL REFERENCES content_types(id) ON DELETE CASCADE,
  site_key VARCHAR(64) REFERENCES sites(key) ON DELETE CASCADE,
  channel_slug VARCHAR(128),
  product_sku VARCHAR(255),
  locale VARCHAR(8),
  author_id UUID REFERENCES comment_users(id) ON DELETE SET NULL,
  author_name VARCHAR(255),
  author_avatar TEXT,
  status VARCHAR(16) NOT NULL DEFAULT 'published', -- draft/pending/published/rejected
  data JSONB NOT NULL DEFAULT '{}',
  schema_version INTEGER NOT NULL DEFAULT 1,
  date_created TIMESTAMPTZ DEFAULT NOW(),
  date_updated TIMESTAMPTZ DEFAULT NOW()
);

-- 内容位
CREATE TABLE IF NOT EXISTS content_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_key VARCHAR(64) NOT NULL REFERENCES sites(key) ON DELETE CASCADE,
  scope VARCHAR(16) NOT NULL DEFAULT 'product',
  target_id VARCHAR(255),              -- NULL = 全站；产品 SKU / 分类 slug
  type_id UUID NOT NULL REFERENCES content_types(id) ON DELETE CASCADE,
  label VARCHAR(255),
  position INTEGER NOT NULL DEFAULT 0,
  display_mode VARCHAR(16) NOT NULL DEFAULT 'tab', -- tab/section/accordion
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (site_key, scope, target_id, type_id)
);

-- 可选：点赞/举报/AI 任务
CREATE TABLE IF NOT EXISTS content_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id UUID NOT NULL,
  user_id UUID,
  kind VARCHAR(16) NOT NULL,           -- like / report
  date_created TIMESTAMPTZ DEFAULT NOW()
);
```

### 3.2 索引

```sql
CREATE INDEX IF NOT EXISTS content_entries_type_site_date_idx
  ON content_entries (type_id, site_key, status, date_created DESC);
CREATE INDEX IF NOT EXISTS content_entries_type_site_product_idx
  ON content_entries (type_id, site_key, product_sku, status, date_created DESC);
CREATE INDEX IF NOT EXISTS content_entries_type_channel_idx
  ON content_entries (type_id, channel_slug, status, date_created DESC);
CREATE INDEX IF NOT EXISTS content_entries_data_gin
  ON content_entries USING GIN (data jsonb_path_ops);
CREATE INDEX IF NOT EXISTS content_slots_site_scope_idx
  ON content_slots (site_key, scope, enabled, position);
```

### 3.3 现有表小改

```sql
-- 渠道归属站点（也可以只用 site_channels，不改 channels）
ALTER TABLE channels ADD COLUMN IF NOT EXISTS site_key VARCHAR(64) DEFAULT '24kvape';

-- 产品补充展示信息（Saleor 同步时写入）
ALTER TABLE products ADD COLUMN IF NOT EXISTS name VARCHAR(255);
ALTER TABLE products ADD COLUMN IF NOT EXISTS thumbnail TEXT;
```

---

## 4. 评论怎么接（关键）

### 方案 A（推荐，Phase 1）

`product_review` 是一个**内置内容类型**，但数据源不是 `content_entries`，而是现有 `comments_{slug}`：

```json
// content_types.settings
{ "source": "comments", "ratingScale": 10 }
```

内容 API 的 `product_review` 分支：

- 按 `site` → `site_channels` → 校验渠道
- 按 `channel_slug + product_sku` 查 `comments_{slug}`
- 映射成统一响应：

```json
{
  "type": { "key": "product_review", "renderer": "review_list" },
  "fields": [
    { "key": "user_name", "type": "text", "read": true },
    { "key": "rating", "type": "rating", "read": true },
    { "key": "content", "type": "rich_text", "read": true },
    { "key": "media", "type": "media_list", "read": true }
  ],
  "entries": [
    {
      "id": "...",
      "author": { "name": "a***@gmail.com", "avatar": null },
      "created_at": "2026-12-01T10:00:00Z",
      "data": { "rating": 9, "content": "…", "media": [] },
      "likes": 3
    }
  ],
  "total": 128,
  "stats": { "avg_rating": 4.6, "count": 128 }
}
```

#### 需要补的查询

在 `src/lib/comment-table.js` 加：

```js
// 某渠道的评论（可不带 product_id，用于站点/渠道聚合）
fetchChannelComments(database, channelSlug, { productId?, lang?, page, pageSize, sort })

// 某渠道的评分统计（平均分/总数）
fetchChannelCommentStats(database, channelSlug, { productId?, lang? })

// 评论用户信息（display_name/avatar，可选）
```

> 现有 `fetchProductCommentsForChannel` 是 endpoints 里的私有函数，把它抽到 `comment-table.js`，两套接口共用。

#### 不迁移的理由

- 现有评论、AI 评论、评论管理 layout、点赞、统计全部不动。
- `/public-api/comments` 继续可用，前台可灰度。
- 新内容类型先用 `content_entries`，验证模型。
- 等稳定后再决定是否把评论迁进 entries（Phase 5，可选）。

### 方案 B（可选，后面再做）

把 `comments_{slug}` 回填到 `content_entries`，以 `product_review` 类型存储：

- 需要迁移脚本、双写/对账、回滚方案。
- 好处：所有内容类型一张表，统一审核/AI/统计。
- 建议等新引擎跑稳后再做，不要第一期上。

---

## 5. API 设计

新增 `src/endpoints/content.js`，在 `endpoints/index.js` 的 CORS 之后挂载：

```js
import createContentRouter from './content.js';

router.use('/content', createContentRouter({ database, env, logger, services, getSchema }));
```

这样对外就是：

```http
GET  /public-api/content/slots
GET  /public-api/content/:typeKey
POST /public-api/content/:typeKey/entries
GET  /public-api/content/:typeKey/stats
POST /public-api/content/:typeKey/entries/:id/like
```

### 5.1 读 slots

```http
GET /public-api/content/slots?site=24kvape&scope=product&productSku=BANG-001
```

```json
[
  { "type": "product_review", "label": "评论", "renderer": "review_list", "position": 1 },
  { "type": "spec", "label": "规格", "renderer": "spec_table", "position": 2 }
]
```

### 5.2 读内容

```http
GET /public-api/content/product_review?site=24kvape&channel=jp-market&productSku=BANG-001&lang=en&page=1&pageSize=10
```

规则：

- `status = published` 才返回
- 只返回 `read_enabled` 字段
- `productSku` 可空：空 = 站点/渠道聚合（首页评论墙）
- `product_review` 走评论适配器；其它类型走 `content_entries`
- `stats` 统一返回 `{ avg_rating, count }`

> 不带 `channel` 做站点级聚合时，适配器会按 `site_channels` 逐个渠道查询
> `comments_{slug}` 再合并分页；渠道数多时套一层短缓存（60s），避免每次请求扫全部渠道表。

### 5.3 提交

```http
POST /public-api/content/product_review/entries
Authorization: Bearer <Logto Token>
```

```json
{
  "site": "24kvape",
  "channel": "jp-market",
  "productSku": "BANG-001",
  "locale": "en",
  "data": { "rating": 9, "content": "…", "media": ["…"] }
}
```

校验顺序（`content-schema.js`）：

1. 站点/渠道/类型存在且启用
2. 未知字段拒绝
3. `submit_enabled` 才允许写
4. `required`
5. 任一字段 `login_required` → 必须有有效 Logto Token
6. 类型级 `submit_policy` / `one_per_user` / `rate_limit`
7. 媒体数量/大小、富文本 sanitize
8. 按 `moderation` 决定 `published` / `pending`

`product_review` 适配器把 `data` 写回 `comments_{slug}`，保持现有评论表结构。

### 5.4 管理 API

Phase 1 直接用 Directus Studio 管理 `content_types` / `content_fields` / `content_slots` / `content_entries`。
需要 API 时再加：

```http
POST  /public-api/admin/content/types
PATCH /public-api/admin/content/fields/:id
GET   /public-api/admin/content/entries?status=pending
PATCH /public-api/admin/content/entries/:id/status
```

---

## 6. Directus Studio 配置

### 6.1 `database/init.sql`

加第 3 节的表；`database/migrate-content-engine.sql` 给生产用（幂等 `IF NOT EXISTS`）。

### 6.2 `scripts/setup-collections.mjs`

新增 Collection：

| Collection | 图标 | 用途 |
| --- | --- | --- |
| `sites` | `public` | 站点 |
| `site_channels` | `link` | 站点 ↔ 渠道 |
| `content_types` | `schema` | 内容类型 |
| `content_fields` | `view_list` | 字段与能力 |
| `content_entries` | `article` | 通用内容 |
| `content_slots` | `dashboard` | 内容位 |

归到现有 `comment_system` 分组，或新开 `content_system` 分组。
字段界面：

- `content_types.settings` → `input-code` JSON
- `content_fields.options` / `validation` → `input-code` JSON
- `content_entries.data` → `input-code` JSON（Phase 4 换成按类型动态表单）
- `content_slots` → 普通字段 + `position`

### 6.3 `scripts/seed-content-engine.mjs`

初始化：

```text
sites: 24kvape, bang, airmez
site_channels: 24kvape → jp-market, pl-market, eu-market …
content_types: product_review (source=comments)
content_fields:
  user_name   text        read
  avatar      media       read
  created_at  datetime    read (system)
  rating      rating      submit/read/login
  content     rich_text   submit/read/login
  media       media_list  submit/read/login
content_slots: 24kvape 产品页 → product_review(position 1)
```

脚本幂等，可重复执行。

### 6.4 `studio-bootstrap.js`

- 启动时确保新表存在（或依赖 setup 脚本）
- 模块栏加「内容模型」入口（Phase 3）
- 隐藏原始表，只显示业务入口（和现在隐藏 Directus 设置一样）

---

## 7. 后台模型编辑器（Phase 3）

Phase 1 用 Directus Collection 管理就够跑通；要变成「万能后台」，再加自定义页面：

```text
src/modules/content-models/index.js     module 入口
src/modules/content-models/page.vue     模型编辑器 UI
```

`package.json` 的 `directus:extension.entries` 加：

```json
{ "type": "module", "name": "content-models", "source": "src/modules/content-models/index.js" }
```

页面能力：

- 左侧内容类型列表（按站点筛选）
- 中间字段表：字段名 / 类型 / 提交 / 读取 / 登录 / AI 开关
- 右侧产品页预览 + Slot 配置
- 新建类型、加字段、拖拽排序
- 直接调 `/items/content_types`、`/items/content_fields`、`/items/content_slots`

> 这一页就是概念图里的界面，Phase 1 不做也能上线，只是运营要用 Directus 原生表单。

---

## 8. 前台（24kvape）怎么接

### 8.1 客户端

在 `packages/storefront-core` 或皮肤加：

```ts
// src/lib/content/client.ts
const BASE = process.env.NEXT_PUBLIC_CONTENT_API_URL
  ?? 'https://review.lynkhex.com/public-api/content';

fetchContentSlots({ site, scope, productSku })
fetchContent({ typeKey, site, channel, productSku, locale, page })
submitContent({ typeKey, site, channel, productSku, data, token })
```

`site` 用 `BRAND.slug`（`24kvape`）。

### 8.2 产品页

现有 PDP 的评论是 `PdpReviewsSection` + `useProductReviews`。
Phase 1 改成：

```tsx
const slots = await fetchContentSlots({ site, scope: 'product', productSku });
...
{slots.map((slot) => <ContentSlot key={slot.type} slot={slot} ... />)}
```

`ContentSlot` 按 `renderer` 分发：

- `review_list` → 复用现有评论 UI，数据换成 `/content/product_review`
- `rich_text` → 现有富文本渲染
- `spec_table` → 现有规格
- `faq` / `doc_list` → 新组件（Phase 4）

### 8.3 首页评论墙 / 商户档案

```http
GET /content/product_review?site=24kvape&channel=          ← 不带 productSku
GET /content/product_review/stats?site=24kvape&channel=
```

直接解决之前「必须传 productSku」的问题。

### 8.4 灰度

- `NEXT_PUBLIC_CONTENT_ENGINE=1` 开新接口
- 失败回退现有 `/comments`
- 新接口稳定后删旧调用

---

## 9. 和 Saleor 的关系

`pl` 已经有 `saleor-sync.js`，现在只同步 **商品 slug**。建议补三件事：

1. **产品名/缩略图**
   - GraphQL 多取 `name`、`thumbnail { url }`
   - 写入 `products.name` / `products.thumbnail`
   - 后台内容列表、评论管理能显示产品名，不用只看到 SKU

2. **渠道 → 站点映射**
   - `site_channels` 表
   - `site=24kvape` 能解析到 `jp-market` / `pl-market`
   - 品牌站只解析自己的渠道

3. **已购买校验（可选，Phase 2）**
   - 现在「已购买才能评」是前台用用户 Saleor token 查 `me.orders` 做的
   - 要挪到 `pl` 服务端，需要：
     - 转发 Logto/Saleor token，调 Saleor `me.orders`
     - 或配一个 Saleor App Token，按邮箱查订单
   - 服务端校验更安全，但需要确认 Saleor 的 token 受众/权限

### 是不是要做成 Saleor App？

我的建议：**Phase 1 不做**。

- 现在 `pl` 是独立 Directus 服务，通过 GraphQL 同步 Saleor，已经够用。
- 做成 Saleor App 需要 manifest、安装流程、Dashboard 页面、webhook 签名，工作量大。
- 等需要在 Saleor Dashboard 里直接管理评论/内容时，再加 app 壳，内部还是这套 Directus API。

如果你说的「加 saleor/pl」是指**必须变成 Saleor App**，告诉我，我单独出 app 方案。

---

## 10. 媒体存储：S3/COS + CDN

### 10.1 现状（问题）

- 上传走 `services.FilesService.uploadOne()`，`storage` 取 `STORAGE_LOCATIONS` 的第一个值。
- 目前默认是 `local`，文件落在 Docker 卷 `comment_system_uploads` / `uploads/`。
- 前台拿 `${directus}/assets/{id}`，图片请求全部打到 Directus 进程，再由它读本地盘。
- 评论多、图片多时，带宽和磁盘 IO 都压在应用服务器上，这就是「请求多会很慢」的根因。

### 10.2 目标

```text
读图：浏览器 → CDN（Cloudflare / COS CDN / CloudFront）→ S3/COS 源站
上传：浏览器 → 预签名直传 S3（Phase 2）；或 Directus → S3（Phase 1）
后台：Directus → S3
```

- 应用服务器不再存媒体文件，也不在高峰期转发图片。
- CDN 长缓存，UUID 文件名天然 immutable。
- `/assets/{id}` 保留为兼容入口；新接口返回 CDN 地址。

### 10.3 Directus 配置

`.env` / compose 里加：

```bash
# 保留 local 一段时间，旧文件迁移期间还能读
STORAGE_LOCATIONS=local,s3

# 腾讯云 COS（S3 兼容）
STORAGE_S3_DRIVER=s3
STORAGE_S3_KEY=你的 SecretId
STORAGE_S3_SECRET=你的 SecretKey
STORAGE_S3_BUCKET=24kvape-media-1250000000   # COS 桶名带 APPID 后缀
STORAGE_S3_REGION=ap-guangzhou                # 按实际地域：ap-singapore / eu-frankfurt …
STORAGE_S3_ENDPOINT=https://cos.ap-guangzhou.myqcloud.com
STORAGE_S3_FORCE_PATH_STYLE=true              # COS 用 path-style 更稳
STORAGE_S3_ROOT=media
STORAGE_S3_ACL=public-read                    # 评论图公开读；见 10.7 的取舍

# 自定义：上传默认走哪个 storage（不要让代码再取 STORAGE_LOCATIONS 第一个）
MEDIA_STORAGE=s3
MEDIA_CDN_BASE=https://media.24kvape.com

FILES_MAX_UPLOAD_SIZE=5mb
FILES_MIME_TYPE_ALLOW_LIST=image/jpeg,image/png,image/webp,image/gif
```

> 注意：当前上传接口写的是
> `String(env.STORAGE_LOCATIONS || 'local').split(',')[0]`。
> 一旦配置成 `local,s3`，它仍然会选 `local`。必须改成优先读 `MEDIA_STORAGE`。

### 10.4 代码改动

| 文件 | 改什么 |
| --- | --- |
| `src/endpoints/index.js` | 上传接口 storage 改为 `env.MEDIA_STORAGE`；返回 `{ id, url, key }` |
| `src/lib/media.js` | 新增：`resolveMediaUrl(fileId)` → CDN URL；`normalizeMediaLinks()` |
| `src/endpoints/content.js` | 返回的 `media` 字段统一转 CDN URL |
| `src/endpoints/index.js`（comments） | 评论 `media_links` 返回前做同样 normalize |
| `src/components/comment-manager-panel.vue` | 后台预览用 CDN 地址 |
| `src/lib/ai-tasks.js` | AI 评论的 `media_links` 保持空数组，不生成图片 |
| `scripts/migrate-media-to-s3.mjs` | 新增：存量文件迁移 |

上传接口返回示例：

```json
{
  "id": "75459b1d-...",
  "url": "https://media.24kvape.com/media/75459b1d-....png",
  "key": "media/75459b1d-....png"
}
```

兼容策略：

- 旧客户端还会拼 `/assets/{id}`，继续可用。
- 新客户端优先用 `url`。
- 读取时如果 `media_links` 里是 `/assets/{id}`，`normalizeMediaLinks` 查 `directus_files` 转 CDN URL；查不到则原样返回。

### 10.5 存量迁移

`scripts/migrate-media-to-s3.mjs`：

1. 查 `directus_files` 里 `storage = 'local'` 的记录。
2. 读 `uploads/{filename_disk}`。
3. 上传到 S3：key = `${STORAGE_S3_ROOT}/${filename_disk}`，带 `Content-Type` / `Cache-Control: public, max-age=31536000, immutable`。
4. 校验 HEAD/GET 成功。
5. 更新 `directus_files.storage = 's3'`（`filename_disk` 不变）。
6. 本地文件保留 7 天，确认无回滚再删。

注意：

- `comments_{slug}.media_links` 里存的是 `/assets/{id}` 或完整 URL，不一定要改库；读取时 normalize 即可。
- `media_files` 表是独立媒体库，如果里面存的是外链 URL，不动；如果是 `/uploads/...`，一并迁移。
- 回滚：`MEDIA_STORAGE=local`，本地卷还在，旧 `/assets` 仍能读。

开发环境当前 `uploads/` 只有 11 个文件 / 16MB，迁移很快；生产按实际数量跑。

### 10.6 图片优化

图片请求要真正快，光换 S3 还不够：

- **CDN 缩放/转码**：Cloudflare Images / 腾讯 COS 图片处理 / imgproxy，按 `?w=320&f=webp` 出图。
- 或在**上传时预生成** 320 / 640 / 1280 三档 WebP，存三个 key，前台用 `srcset`。
- 评论列表用 320，放大查看用 1280，不要列表直接拉原图。
- 避免用 Directus `?width=` 做实时缩放（sharp 吃 CPU，还是打应用服务器）。
- 设置长缓存：UUID 文件名不变，`Cache-Control: public, max-age=31536000, immutable`。

### 10.7 安全：评论图全部 public-read

先澄清一下：**`pl` 现在只有评论图，没有发票、订单附件、退货凭证、身份资料。**
那些只是「私有桶 + 签名 URL」的通用例子，不属于这一期的范围，也不该混进计划。

这一期只有一个方案：

| 内容 | 方案 |
| --- | --- |
| 评论图（当前唯一上传） | **public-read + CDN** |

为什么不走私有桶：

- 评论图本来就是公开展示的内容；
- 私有桶的签名 URL 每次都不一样，CDN 命中率会变低；
- 链接会过期，分享、邮件、Google 收录都会失效；
- 前台、后台、CDN 都要处理签名，代码和排查都更复杂。

public-read 的防护（够用）：

- UUID 文件名（不可猜），关闭 bucket listing
- 单独的 CDN 域名（`media.24kvape.com`），不要直接用 COS 默认域名
- CDN 防盗链：referer 白名单（`*.24kvape.com`、各品牌站）
- 上传必须 Logto 登录（现有 `/comments/upload` 已校验）
- 5MB + jpeg/png/webp/gif 限制
- 服务端重编码，去掉 EXIF/GPS
- 每用户每天上传数量限制
- 删除评论时删除 COS 对象，或用生命周期清理孤儿文件

> 以后如果内容引擎真的加了「发票 / 退货凭证 / 身份资料」这类敏感附件，再单独开私有桶 + 签名 URL。
> **本期不需要，也不要提前为它增加复杂度。**

### 10.7.1 腾讯云 COS 具体配置

| 项 | 建议 |
| --- | --- |
| 桶权限 | **公有读私有写**（本期只建这一个公开桶） |
| 地域 | 靠近用户：欧洲 `eu-frankfurt`、日本/东南亚 `ap-tokyo` / `ap-singapore`、国内 `ap-guangzhou` |
| S3 端点 | `https://cos.<region>.myqcloud.com`，`FORCE_PATH_STYLE=true` |
| CDN | 腾讯云 CDN 加速域名 `media.24kvape.com`，CNAME 到 COS；HTTPS；缓存 30 天 |
| 图片处理 | 开数据万象（CI），用 `imageMogr2/thumbnail/!320x/format/webp` 出缩略图/WebP |
| 防盗链 | CDN 开 Referer 白名单；允许空 Referer 视分享场景定 |
| CORS | 预签名直传时给 CDN/COS 配 CORS，允许前台域名 PUT |
| 生命周期 | 未引用文件 30 天后转低频/删除；版本控制按需 |
| 回源 | CDN 回源到 COS；不要把 Directus 作为图片源 |

COS 桶名格式是 `bucket-appid`（例如 `24kvape-media-1250000000`），别填错。
如果 CDN 域名还没备案/没配好，可以先用 COS 默认域名过渡，但正式环境一定走 CDN。

### 10.8 多站点

两种隔离方式：

1. **单桶 + 前缀**（推荐先做）
   `media/{site}/{channel}/{yyyy}/{mm}/{uuid}.webp`
   成本低，权限靠前缀；CDN 一个域名。
2. **每站一个桶 / storage location**
   `s3_24kvape`、`s3_bang`，`MEDIA_STORAGE` 按站点切换；隔离更彻底，配置更多。

内容 API 的 `site` 决定用哪个 CDN 域名 / 前缀；`content_entries` 的图片 URL 存 key 或完整 URL 都可以，读取时按站点 normalize。

### 10.9 验收

- 新上传文件只出现在 S3，`uploads/` 不再增长。
- `/assets/{id}` 和 CDN 地址都能打开；存量图片不裂。
- CDN 缓存命中时，图片请求不经过 Directus（看 Directus access log / CDN 命中率）。
- 100 个并发图片请求，应用服务器 CPU/带宽无明显上升。
- 删除评论后对应媒体对象被清理（或进入生命周期）。
- 断网/CDN 故障时，`/assets/{id}` 作为 fallback 仍可用。

### 10.10 成本 / 运维

- 存储费 + CDN 流量费；图片压缩后成本明显下降。
- 开 bucket 版本控制 + 生命周期；评论图保留策略和 GDPR 删除。
- 监控：CDN 命中率、S3 4xx/5xx、上传失败率、单用户上传量。

---

## 11. 分阶段

### Phase 0：媒体先上 S3 + CDN（建议最先做）

- Directus 加 S3 storage（local,s3）
- 上传接口改用 `MEDIA_STORAGE=s3`
- `resolveMediaUrl` / `normalizeMediaLinks` 返回 CDN 地址
- 存量 `directus_files` 迁移到 S3
- 验收：新图只进 S3；旧图不裂；CDN 命中后不经过 Directus

> 先做这一步的原因：评论图现在就在上传，越晚迁移存量越多；内容引擎上线后图片只会更多。

### Phase 1：读通 + 评论适配（优先）

- 6 张表 + 生产迁移 SQL
- `setup-collections` + seed 脚本
- `content.js` 读接口（slots + product_review + stats）
- `product_review` 评论适配器（含站点级聚合）
- 24kvape PDP 评论 tab 接新接口（灰度 + 回退）
- 验收：评论数/评分和旧接口一致；首页评论墙能按 site/channel 取

### Phase 2：提交 + 审核

- 提交接口、字段级校验、登录
- 媒体上传复用
- 审核状态、后台队列
- 已购买校验（可选）
- 验收：登录用户能提交；未登录不能提交需登录字段；审核后可见

> 本轮已完成：提交限频（进程内）、评论 `pending/published/rejected`、评论管理页状态筛选与改状态、Saleor `me.orders` 已购买校验（类型设置开关）。

### Phase 3：模型编辑器 + Slot

- 自定义 Directus 页面（类型/字段/开关/排序）
- 按站点配 Slot
- 条目管理
- 验收：运营不改代码新增「问答」并挂到某站产品页

> 本轮已完成基础版：类型 / 字段 / 内容位 CRUD、按站点筛选、字段能力开关、数字排序。
> 未做：拖拽排序、右侧产品页预览、条目管理（条目仍用 Directus 原生 `content_entries`）。

### Phase 4：新类型 + AI

- FAQ / 教程 / 法规 / 规格 / 文档 renderer
- AI 生成草稿（复用 `ai.js`）
- 首页/商户档案接 stats
- 验收：AI 只出草稿；新类型不改前台代码

> 本轮已完成：PDP 内容位渲染组件（faq/spec/doc/tutorial/regulation/rich_text + 通用回退）、tab/accordion/sidebar 展示、静态 FAQ 在内容引擎开启时让位、AI 草稿接口与模型编辑器按钮、内容条目管理、首页品牌介绍 + 评论 stats 信任块。
> 未做：把新类型 stats 接到独立商户档案页（目前没有该页面）；批发/International 文案尚未清理。

> 粗估：Phase 0 约 1–2 人日，Phase 1 约 5–7 人日，Phase 2 约 5–7 人日，Phase 3 约 8–12 人日，Phase 4 约 5–8 人日（含联调/迁移）。

---

## 12. 风险 / 回滚

| 风险 | 处理 |
| --- | --- |
| 改 pl 生产库 | 先备份；迁移 SQL 全部幂等；先在测试库跑 |
| 评论适配不一致 | 新旧接口并行，逐字段对比；前台灰度开关 |
| 动态字段脏数据 | API 严格校验；`content_entries.data` 加 `schema_version` |
| 多站点串数据 | 所有查询强制 `site_key`；`site_channels` 校验 |
| Directus 缓存 | 内容发布后清缓存/短 TTL；必要时 webhook |
| AI 假评论 | AI 只生成 draft，人工审核；前台标识，不伪装真实用户 |
| S3 配置/权限错 | 先在测试桶跑通直传与 CDN；`local` 保留兜底，失败可切回 |
| 存量媒体迁移漏文件 | 脚本逐条 HEAD 校验；本地文件保留 7 天；失败清单可重跑 |
| CDN 缓存旧图 | UUID 文件名天然 immutable；换图就换 key；必要时按 URL purge |
| 图片隐私（EXIF/GPS） | 上传时服务端重编码，去掉 metadata |
| 改扩展要重启 | Docker 重建扩展；低峰发布 |
| 回滚 | `/comments` 与旧前台保持可用；新接口 feature flag；`MEDIA_STORAGE=local` 可回退 |

---

## 13. 需要你确认

1. 确认前提：是在现有 `saleor/pl` 上加，不新建服务，也不做成 Saleor App？
2. 站点清单：`24kvape` + 哪些品牌站？各自对应哪些 Saleor 渠道？
3. 评论是先用适配器（推荐），还是这期就要迁进 `content_entries`？
4. 后台先直接用 Directus 原生表单，还是 Phase 1 就要模型编辑器页面？
5. 已购买校验要不要挪到 `pl` 服务端？Saleor token 怎么给？
6. 腾讯 COS：桶名（含 APPID）、地域、CDN 域名给我；有没有备案好的 `media.24kvape.com`？
7. 评论图全部按 **public-read + CDN 防盗链** 做，可以吗？（本期不建私有桶）
8. 上传要不要这期就做「浏览器预签名直传 COS」（更省服务器），还是先 Directus 中转？
9. `pl` 不在当前工作区，动手需要切到 `/Users/le/Desktop/saleor/pl` 或给我写权限。

---

我的建议：**先做 Phase 0（媒体上 S3 + CDN）再做 Phase 1**。评论图现在就在上传，先把存储和带宽问题解决，后面内容引擎上线不会再被图片拖慢；然后接 `product_review` 读接口 + 站点级聚合 + 24kvape PDP，验证模型和字段能力。模型编辑器、AI、新内容类型放后面。

---

## 14. 实施进度（本轮已落代码）

### 已完成

**内容引擎（pl）**

- `database/init.sql` + `database/migrate-content-engine.sql`：6 张内容表
- `content-bootstrap.js`：启动时幂等建表 + 默认站点/类型/字段/内容位
- `content-store.js` / `content-schema.js`：字段能力、校验、条目读写
- `content-review.js`：旧 `comments_{slug}` 适配器 + 站点/渠道聚合
- `endpoints/content.js`：`/public-api/content/*` 读接口、统计、提交、手工 bootstrap
- `scripts/seed-content-engine.mjs`：手工补跑默认数据
- `setup-collections.mjs`：注册 6 个 Collection
- `hooks/index.js`：启动 bootstrap + 新渠道自动映射到默认站点
- `saleor-sync.js`：商品同步补 `name` / `thumbnail`
- `docs/public-api.md`：内容 API 文档

**媒体（腾讯 COS）**

- `lib/media.js`：上传 storage 选择、CDN URL、`/assets/{id}` 兼容
- 上传接口返回 `{ id, url, key }`；评论/内容响应统一 normalize 媒体地址
- `scripts/migrate-media-to-s3.mjs`：存量 `directus_files` 迁移（dry-run / limit）
- 3 个 compose 文件 + env 示例：`STORAGE_S3_*`、`MEDIA_STORAGE`、`MEDIA_CDN_BASE`
- `README.md`：配置与迁移说明

**后台模型编辑器（Phase 3 基础版）**

- `src/modules/content-models/index.js`：Directus 模块入口
- `src/modules/content-models/page.vue`：按站点管理内容类型 / 字段 / 内容位
- 字段能力开关、JSON options/validation、renderer、display_mode
- `product_review` 内置类型禁止删除

**Phase 4 内容类型 / AI / 首页信任块**

- `src/components/product/ProductContentSections.tsx`：PDP 读 slots 并渲染（tab/accordion/sidebar）
- `src/styles/index.css`：内容位样式
- `lib/ai-content.js`：按字段生成 AI 草稿
- `endpoints/content.js`：`POST /content/admin/ai-draft`（管理员，只写 draft）
- 内容模型页：「AI 草稿」按钮 + 内容条目列表/编辑/状态/删除
- renderer 约定：faq_list / spec_table / doc_list / tutorial_list / regulation_list / rich_text
- `src/components/home/HomeBrandIntro.tsx` / `HomeMerchantTrust.tsx`：默认站海报下的品牌介绍 + 评论 stats
- 前台 wholesale 文案/FAQ/合作卡片已移除；默认渠道已从 `global-market` 改为 `hub-market`，需在 Saleor 里创建（见 `docs/hub-channel-setup.md`）；旧 `global-market` 仍做兼容归一

**Phase 2 风控 / 审核**

- `lib/rate-limit.js`：提交/上传限流；`CONTENT_RATE_LIMIT` / `CONTENT_RATE_WINDOW_MS`
- `comment-table.js`：评论表补 `status` 列 + 索引
- `content-review.js`：公开评论只读 `published`
- `content.js`：评论审核状态、已购买校验、限流
- `lib/saleor-purchase.js`：Logto → Saleor token → `me.orders`，按 slug 校验
- 评论管理页：状态筛选、状态列、编辑状态
- 旧 `/comments`、`/comments/stats`、`/comments/like` 也按 `published` 过滤

**24kvape 前台**

- `packages/storefront-core/src/lib/content/client.ts`：内容 API 客户端
- `sdk/modules/reviews.ts`：`NEXT_PUBLIC_CONTENT_ENGINE=1` 时评论读写走新接口，失败/关闭时走旧 `/comments`
- `.env*.example`：新增内容引擎开关

### 已做的验证

- Directus 扩展构建通过（含新 content 路由）
- 24kvape `tsc` + `next build` 通过
- 用 PGlite（Postgres WASM）跑通：
  - 6 张内容表建表 + 幂等重复执行
  - 默认站点/类型/6 字段/内容位/渠道映射 seed + 幂等
  - `product_review` 单渠道 / 站点多渠聚合 SQL（total / avg / 分页）
- AI 草稿生成用 mock AI 返回 JSON 验证通过（字段校验 / 代码块解析）
- PDP 内容位组件通过 `tsc` + `next build`
- 未跑完整 Directus HTTP 联调：本机 Docker Hub 拉取 postgres 镜像超时
- 内容模型页面只过了扩展构建，没有在真实 Directus 里点过；部署后先走一遍「新建类型 → 加字段 → 配内容位」

### 待部署验证

- 需要在有 COS + Postgres 的环境跑：
  1. `node scripts/seed-content-engine.mjs`
  2. 打开 `NEXT_PUBLIC_CONTENT_ENGINE=1` 验证评论列表/提交/首页聚合
  3. `node scripts/migrate-media-to-s3.mjs --dry-run` 再正式迁移
- 腾讯 COS 桶名/地域/CDN 域名仍未提供，代码已按环境变量接好
