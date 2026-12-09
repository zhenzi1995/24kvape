# 24kvape 内容引擎 + 24K Trust：完整流程

这份文档按“从后台建模型 → 写内容 → 挂到产品页 → 前台展示 → 评论/信任 → 部署排错”的顺序，把整套流程串起来。

---

## 1. 总览

```text
┌────────────────────────────────────────────────────────────┐
│ 24kvape 前台（Next.js）                                    │
│                                                            │
│  PDP 评论 ───────┐                                         │
│  PDP 内容位 ─────┼──> @24kvape/storefront-core              │
│  24K Trust 徽章 ─┤      lib/content/client.ts              │
│  /trust 页面 ────┘                                         │
└───────────────────────────┬────────────────────────────────┘
                            │ HTTPS
┌───────────────────────────▼────────────────────────────────┐
│ pl（Directus 11 + 扩展）                                   │
│                                                            │
│  /public-api/content/*                                     │
│    ├─ slots / entries / stats / submit                     │
│    └─ merchant_profile / AI draft                          │
│                                                            │
│  Directus 数据                                             │
│    ├─ sites / site_channels                                │
│    ├─ content_types / content_fields                       │
│    ├─ content_entries / content_slots                      │
│    ├─ channels / products                                  │
│    └─ comments_{channel}（评论真实数据）                   │
└────────────────────────────────────────────────────────────┘
```

核心原则：

- 内容类型、字段、条目、内容位都在 Directus 后台配置，不改前台代码。
- 评论是第一个内容类型 `product_review`，真实数据仍存在 `comments_{slug}`。
- 其它内容类型（FAQ / 规格 / 文档 / 教程 / 法规 / 测试文章）存 `content_entries.data` JSONB。
- 前台按 `site + channel + productSku + locale` 读取。
- 前台通过 `NEXT_PUBLIC_CONTENT_ENGINE=1` 切到新接口；关闭则回退旧 `/comments`。

---

## 2. 数据模型

### 2.1 表之间的关系

```text
sites
  └─ site_channels ──> channels

content_types
  ├─ content_fields
  ├─ content_entries
  └─ content_slots

content_slots
  ├─ site_key  ──> sites.key
  └─ type_id   ──> content_types.id
```

### 2.2 sites

| 字段 | 说明 |
| --- | --- |
| `key` | 站点 key，例如 `24kvape` |
| `name` | 展示名 |
| `domain` | 可选 |
| `enabled` | 是否启用 |

前台默认 site：

```ts
BRAND.slug
```

也可以用：

```env
NEXT_PUBLIC_CONTENT_SITE=24kvape
```

覆盖。

### 2.3 site_channels

站点和 Saleor 渠道的映射。

| 字段 | 说明 |
| --- | --- |
| `site_key` | 站点 |
| `channel_slug` | Saleor 渠道，例如 `jp-market` |

- 新建渠道时，扩展会自动映射到默认站点 `24kvape`。
- 默认站点如果没有映射，会回退到“所有渠道”。
- 品牌站要单独建 `sites` 行和 `site_channels` 映射。

### 2.4 content_types

| 字段 | 说明 |
| --- | --- |
| `site_key` | 所属站点；NULL 表示共享类型 |
| `key` | API 路径 key，例如 `faq` |
| `name` | 中文/展示名 |
| `scope` | `product` / `category` / `global` |
| `renderer` | 前台用哪个 renderer |
| `settings` | JSON，类型级配置 |
| `enabled` | 停用后 API 404 |

唯一约束：

```text
(site_key, key)
```

### 2.5 content_fields

| 字段 | 说明 |
| --- | --- |
| `type_id` | 属于哪个类型 |
| `key` | 字段 key |
| `label` | 字段名 |
| `field_type` | 字段类型 |
| `required` | 是否必填 |
| `position` | 排序 |
| `submit_enabled` | 允许通过 API 提交 |
| `read_enabled` | 允许通过 API 读取 |
| `login_required` | 提交该字段必须登录 |
| `ai_enabled` | 允许 AI 生成 |
| `is_system` | 系统字段，不参与公开提交 |
| `enabled` | 停用后 API 忽略 |
| `options` | JSON，例如 `{ "choices": [...] }` |
| `validation` | JSON，预留 |

#### 字段类型

支持：

```text
text / textarea / rich_text / number / rating / date / datetime /
boolean / select / multi_select / media / media_list / user / tags / json
```

#### 四个关键开关

| 开关 | 作用 |
| --- | --- |
| 允许提交 `submit_enabled` | 公开 POST 能不能写这个字段 |
| 允许读取 `read_enabled` | 公开 GET 能不能返回这个字段 |
| 登录提交 `login_required` | 提交这个字段是否必须带 Logto Token |
| 允许 AI `ai_enabled` | AI 草稿是否生成这个字段 |

`ai_enabled` 是显式开关：没勾的字段，AI 不会生成；必填字段没勾 AI，草稿校验会失败。

### 2.6 content_entries

通用内容条目。

| 字段 | 说明 |
| --- | --- |
| `type_id` | 内容类型 |
| `site_key` | 站点 |
| `channel_slug` | 渠道；NULL = 所有渠道 |
| `product_sku` | 产品；NULL = 所有产品 |
| `locale` | 语言；NULL = 所有语言 |
| `status` | `draft` / `pending` / `published` / `rejected` / `archived` |
| `data` | JSONB，真实字段值 |
| `author_*` | 作者信息 |

公开 API 只返回：

```text
status = published
```

并且：

```text
channel_slug = 当前渠道 或 NULL
product_sku = 当前 SKU 或 NULL
locale = 当前语言 或 NULL
```

### 2.7 content_slots

产品页内容位。

| 字段 | 说明 |
| --- | --- |
| `site_key` | 站点 |
| `scope` | `product` / `category` / `global` |
| `target_id` | 目标 SKU/ID；NULL = 全站 |
| `type_id` | 内容类型 |
| `label` | 前台标题；空则用类型名 |
| `position` | 排序，从小到大 |
| `display_mode` | `tab` / `section` / `accordion` / `sidebar` |
| `enabled` | 是否启用 |

唯一约束：

```text
(site_key, scope, COALESCE(target_id, ''), type_id)
```

所以：

- 同一类型 + 同一站点 + 同一 scope + 同一 target 只能有一条。
- position 不是唯一键，改 position 不能解决重复报错。
- 要放两个同类型，必须换 target 或新建另一个类型。

---

## 3. 后台操作流程

入口：

```text
Directus 后台 → 内容 → 内容管理 → 内容模型
```

URL：

```text
/admin/content/content_models
```

不要点 `+`；`content_models` 是承载自定义 layout 的空集合，`+` 会进空白 item 表单。

页面分区：

1. 内容类型
2. 字段
3. 内容条目
4. 产品页内容位

### 3.1 新建内容类型

以 FAQ 为例：

| 项 | 值 |
| --- | --- |
| Key | `faq` |
| 名称 | 常见问题 |
| Scope | `product` |
| Renderer | `faq_list` |
| Settings | `{}` |
| 启用 | 勾选 |

Key 规则：

```text
字母 / 数字 / 下划线 / 中划线，1–64 位
```

创建后不建议改 Key，因为 API 路径会变。

### 3.2 加字段

以 FAQ 为例：

| Key | 名称 | 类型 | 必填 | 允许提交 | 允许读取 | 登录 | AI |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `question` | 问题 | text | 是 | 是 | 是 | 否 | 是 |
| `answer` | 答案 | rich_text | 是 | 是 | 是 | 否 | 是 |

`position` 控制字段顺序。

字段停用后：

- 不返回
- 不接受提交
- AI 不生成

### 3.3 新建内容条目

「内容条目」→「新建条目」。

表单会根据字段类型自动生成：

- text → 单行输入
- textarea / rich_text → 多行
- number / rating → 数字
- date / datetime → 文本输入
- boolean → 勾选
- select → 下拉
- multi_select / tags → 逗号分隔
- media_list → 每行一个 URL
- json → JSON 文本

状态：

- `draft`：草稿，公开 API 不返回
- `pending`：待审核
- `published`：公开可见
- `rejected`：拒绝
- `archived`：归档

测试内容一定要改成 `published`。

### 3.4 配置产品页内容位

「产品页内容位」→「新建内容位」。

示例：

| 项 | 值 |
| --- | --- |
| 内容类型 | FAQ |
| Scope | 产品页 |
| 目标 SKU / ID | 留空 = 全站 |
| 标题 | 常见问题 |
| position | 2 |
| 展示方式 | Tab / 区块 / 折叠 / 侧栏 |
| 启用 | 勾选 |

典型产品页顺序：

```text
position 1   product_review
position 2   faq
position 3   spec
position 4   doc
```

注意：`product_review` 在前台由评论组件单独渲染，并且固定排在内容区最前面；其它类型按 position 排序。

### 3.5 一条测试文章的完整例子

类型：

```text
key: test_article
name: 测试
scope: product
renderer: rich_text
```

字段：

```text
title  text       必填/提交/读取
body   rich_text  提交/读取
```

条目：

```text
status: published
data: {
  "title": "测试文章",
  "body": "这是 24kvape 内容引擎测试内容。"
}
```

内容位：

```text
type: 测试
scope: product
target: 空
position: 2
display_mode: tab
enabled: true
```

前台：

```text
/pl/products/qqbang-2
```

评论区后面会出现「测试内容 / 测试文章 / 正文」。

---

## 4. 公开 API

Base：

```text
https://review.lynkhex.com/public-api/content
```

本地：

```text
http://localhost:8055/public-api/content
```

### 4.1 读内容位

```http
GET /content/slots?site=24kvape&scope=product&productSku=qqbang-2
```

返回：

```json
[
  {
    "type": "product_review",
    "key": "product_review",
    "label": "评论",
    "renderer": "review_list",
    "position": 1,
    "displayMode": "tab"
  },
  {
    "type": "test_article",
    "key": "test_article",
    "label": "测试",
    "renderer": "rich_text",
    "position": 2,
    "displayMode": "tab"
  }
]
```

### 4.2 读内容

```http
GET /content/test_article?site=24kvape&channel=pl-market&productSku=qqbang-2&locale=pl
```

返回：

```json
{
  "type": { "key": "test_article", "name": "测试" },
  "fields": [
    { "key": "title", "label": "测试标题", "type": "text", "read": true }
  ],
  "entries": [
    {
      "id": "uuid",
      "status": "published",
      "data": {
        "title": "测试文章",
        "body": "这是 24kvape 内容引擎测试内容。"
      }
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20,
  "totalPages": 1
}
```

### 4.3 读评论

```http
GET /content/product_review?site=24kvape&channel=jp-market&productSku=bang-blaze-3
```

不带 `productSku` 时是站点/渠道聚合：

```http
GET /content/product_review?site=24kvape&channel=jp-market
```

### 4.4 评论统计

```http
GET /content/product_review/stats?site=24kvape&channel=jp-market&productSku=bang-blaze-3
```

返回：

```json
{
  "stats": {
    "count": 1,
    "avg_rating": 10,
    "rating_scale": 10,
    "rating_distribution": { "5": 1, "4": 0, "3": 0, "2": 0, "1": 0 },
    "first_review_at": "2026-12-06T..."
  }
}
```

### 4.5 提交评论

```http
POST /content/product_review/entries
Authorization: Bearer <Logto access token>
X-Logto-Id-Token: <可选>
Content-Type: application/json
```

```json
{
  "site": "24kvape",
  "channel": "jp-market",
  "productSku": "bang-blaze-3",
  "locale": "en",
  "data": {
    "rating": 9,
    "content": "Great",
    "media": ["https://media.lynkvape.com/media/uuid.webp"]
  }
}
```

校验：

- 字段必须在 `content_fields` 里存在且 `submit_enabled`
- 必填
- 登录限制
- 评分范围
- 媒体数量/格式
- 限频
- 可选已购买校验
- 可选审核（写 `pending`）

### 4.6 AI 草稿

```http
POST /content/admin/ai-draft
Authorization: <Directus 管理员 Token>
```

```json
{
  "site": "24kvape",
  "typeKey": "faq",
  "productSku": "bang-blaze-3",
  "locale": "en",
  "prompt": "语气简洁"
}
```

规则：

- 只生成 `submit_enabled && ai_enabled` 字段
- 校验所有 `submit_enabled` 字段
- 只写 `status = draft`
- 不发布

---

## 5. 前台流程

### 5.1 环境变量

本地：

```env
COMMENTS_API_URL=http://localhost:8055/public-api
NEXT_PUBLIC_COMMENTS_API_URL=http://localhost:8055/public-api

NEXT_PUBLIC_CONTENT_ENGINE=1
NEXT_PUBLIC_CONTENT_API_URL=http://localhost:8055/public-api/content
NEXT_PUBLIC_CONTENT_SITE=24kvape
```

线上（pl 部署后）：

```env
COMMENTS_API_URL=https://review.lynkhex.com/public-api
NEXT_PUBLIC_COMMENTS_API_URL=https://review.lynkhex.com/public-api

NEXT_PUBLIC_CONTENT_ENGINE=1
NEXT_PUBLIC_CONTENT_API_URL=https://review.lynkhex.com/public-api/content
NEXT_PUBLIC_CONTENT_SITE=24kvape
```

注意：

- `NEXT_PUBLIC_*` 是构建期变量，改完要重启 dev / 重新 build。
- 不要留重复的 `COMMENTS_API_URL` / `NEXT_PUBLIC_COMMENTS_API_URL`，否则可能读到旧域名。

### 5.2 评论

开关打开后：

- `reviews.list` → `GET /content/product_review`
- `reviews.submit` → `POST /content/product_review/entries`
- `reviews.uploadImage` → 仍 `POST /comments/upload`

以下仍走旧接口：

- `reviews.stats` → `/comments/stats`
- `reviews.like` → `/comments/like`
- `reviews.mine` → `/comments/mine`
- `reviews.summaries` → `/comments/ai-summaries`

原因：评论数据仍在 `comments_{slug}`，旧接口兼容。

### 5.3 PDP 内容位

`ProductContentSections`：

1. 读 `GET /content/slots`
2. 过滤 `product_review` / `review_list`
3. 按 slot 逐个读 `GET /content/:typeKey`
4. 按 `position` 排序
5. 按 `displayMode` 渲染
6. 没有数据/报错就隐藏该区块

Renderer：

| renderer | 字段约定 | 展示 |
| --- | --- | --- |
| `faq_list` | `question` / `answer` | 折叠 FAQ |
| `spec_table` | `key` / `value` 或字段 | 规格表 |
| `doc_list` | `title` / `url` / `content` | 文档列表 |
| `tutorial_list` | `title` / `content` | 有序教程 |
| `regulation_list` | `title` / `content` | 法规列表 |
| `rich_text` | `content` / `body` / `text` / `title` | 段落 |
| 其它 | 全部字段 | 通用 key/value |

`display_mode`：

- `tab`：多个 tab 类型合并成 Tab
- `section`：普通区块
- `accordion`：折叠块
- `sidebar`：卡片样式

### 5.4 静态 FAQ

内容引擎开启时，PDP 原来的静态 FAQ 会隐藏，由动态 FAQ 接管。

如果开关打开但没有配置 FAQ slot，PDP 就没有 FAQ。

### 5.5 24K Trust

全局左下角徽章：

- 打开页面 1.8 秒后拉数据
- 数据：评论 stats + 最新评论 + `merchant_profile`
- 点击打开弹窗
- `/trust` 是独立页面

数据来源：

```text
/content/product_review/stats
/content/product_review?pageSize=3
/content/merchant_profile
```

没有 `merchant_profile` 条目时，用 `src/config/merchant.ts` 兜底占位。

### 5.6 首页

- 默认站 `/`：海报 + 品牌介绍 + 信任块 + 商品
- 信任块在内容引擎开启时读评论 stats
- 首页评论墙仍走旧 `/comments`
- `/stores`、`/wholesale` 已存在

---

## 6. 评论/审核/购买校验

### 6.1 评论存储

评论不在 `content_entries`，在：

```text
comments_{channel_slug}
```

例如：

```text
comments_jp_market
comments_pl_market
comments_hub_market
```

`product_review` 只是适配器，把评论表映射成统一内容结构。

### 6.2 审核

评论表有：

```text
status = published / pending / rejected
```

内容类型 settings：

```json
{ "moderation": true }
```

- 提交写 `pending`
- 公开接口只返回 `published`
- 后台「评论管理」可按状态筛选、改状态

### 6.3 已购买校验

内容类型 settings：

```json
{ "verifiedPurchaseOnly": true }
```

- 服务端用 Logto token 换 Saleor token
- 查 `me.orders`
- 按产品 slug 匹配已支付且未取消订单
- 失败 403/503
- 只对 `/content/product_review/entries` 生效
- 需要 `SALEOR_API_URL` + `SALEOR_OIDC_PLUGIN_ID`

### 6.4 限频

```env
CONTENT_RATE_LIMIT=12
CONTENT_RATE_WINDOW_MS=600000
```

覆盖：

- `/content/:typeKey/entries`
- `/comments`
- `/comments/upload`

进程内固定窗口；多实例不共享。

---

## 7. 媒体

上传：

```http
POST /comments/upload
Authorization: Bearer <Logto Token>
```

返回：

```json
{
  "id": "uuid",
  "url": "https://media.lynkvape.com/media/uuid.webp",
  "key": "media/uuid.webp",
  "storage": "s3"
}
```

- 没配 COS 时 `url` 是 `/assets/{id}`
- 配了 COS/CDN 时返回 CDN URL
- 评论图 public-read
- 旧 `/assets/{id}` 兼容
- 媒体在内容数据里存 URL

---

## 8. 渠道 / 站点 / Saleor

### 8.1 默认站

默认 `/` 使用：

```text
hub-market
```

前端显示 `24K Store`。

Saleor 里需要创建 `hub-market` 渠道；否则默认站没有商品。

### 8.2 本地站

```text
/jp  → jp-market
/pl  → pl-market
/hu  → hu-market
...
```

本地站逻辑不变。

### 8.3 评论渠道

`pl` 的 `channels` 表必须有对应 slug：

```text
jp-market
pl-market
hub-market
eu-market
```

扩展启动时会按：

```env
SALEOR_CHANNELS=eu-market,jp-market,hub-market
```

自动补缺失渠道。

### 8.4 产品

`saleor-sync` 会拉 Saleor 商品 slug，写入 `products.sku`。

评论接口要求产品存在：

```text
products.sku = 前台商品 SKU/slug
```

如果评论接口 404，先检查 `products` 表。

---

## 9. 测试流程

### 9.1 后台

1. 内容模型 → 新建类型
2. 加字段
3. 新建条目 → 填数据 → `published`
4. 新建内容位 → 选类型 → scope product → target 空 → position
5. 保存

### 9.2 API

```bash
curl "http://localhost:8055/public-api/content/slots?site=24kvape&scope=product&productSku=qqbang-2"
curl "http://localhost:8055/public-api/content/test_article?site=24kvape&productSku=qqbang-2"
```

评论：

```bash
curl "http://localhost:8055/public-api/content/product_review?site=24kvape&channel=pl-market&productSku=qqbang-2"
curl "http://localhost:8055/public-api/content/product_review/stats?site=24kvape&channel=pl-market&productSku=qqbang-2"
```

造评论（本地测试 key）：

```bash
curl -X POST http://localhost:8055/public-api/comments/store \
  -H 'Content-Type: application/json' \
  -H 'X-Store-Key: sk-b2b-local-store-key' \
  -d '{
    "channelSlug": "pl-market",
    "productSku": "qqbang-2",
    "rating": 5,
    "content": "Test review from local",
    "email": "review-test@example.com",
    "lang": "en"
  }'
```

### 9.3 前台

```bash
cd /Users/le/Desktop/saleor/24kvape
npm run dev
```

打开：

```text
http://localhost:3000/pl/products/qqbang-2
```

检查 Network：

```text
/public-api/content/slots
/public-api/content/test_article
/public-api/content/product_review
```

### 9.4 24K Trust

```text
http://localhost:3000/pl/trust
```

左下角徽章也应显示评分。

---

## 10. 常见问题

### 内容模型页面空白 / 暂无数据

原因：`content_models` 的默认 layout 没生效。

检查：

```bash
cd /Users/le/Desktop/saleor/pl
npm run build:ext
docker compose restart directus
npm run setup:collections
```

然后 Ctrl+F5。

不要进 `/content/content_models/+`。

### 新建内容位报 unique

同站点 + 同 scope + 同 target + 同类型只能一条。

- 编辑已有
- 或换 target
- 或新建另一个类型

position 不参与唯一键。

### 前台没有内容位

检查：

- `NEXT_PUBLIC_CONTENT_ENGINE=1`
- Network 有 slots 请求
- slot enabled
- slot type_id 对
- entry published
- entry data 不是 `{}`
- 在正确的本地站路径（`/pl` `/jp`）

### 内容条目 data 是 {}

动态表单没填值，或旧条目在加字段前创建。编辑条目重新填。

### `rich_text` 不显示

`rich_text` 优先读：

```text
content / body / text / description / answer / title
```

至少给一个。

### 评论为空

检查：

- channel 存在
- product 存在
- `comments_{channel}` 有数据
- status published

### 线上 404 `/public-api/content/...`

pl 还没部署新版。先部署，再验证：

```bash
curl https://review.lynkhex.com/public-api/content/slots?site=24kvape
```

### 同步报 `saleor_skus_by_channel` 不存在

已修；`init.sql` / `studio-bootstrap` 会补列。旧库可手工：

```sql
ALTER TABLE app_settings
ADD COLUMN IF NOT EXISTS saleor_skus_by_channel JSONB NOT NULL DEFAULT '{}'::jsonb;
```

### 渠道为空

`SALEOR_CHANNELS` 没配，或没重启。扩展启动/`bootstrap` 会补。

### 24K Trust 没评分

没有评论数据。造一条评论或把 `NEXT_PUBLIC_CONTENT_ENGINE` 打开。

---

## 11. 部署顺序

```bash
cd /Users/le/Desktop/saleor/pl

npm run build:ext
docker compose up -d --build
npm run setup:collections
```

验证：

```bash
curl "https://review.lynkhex.com/public-api/content/slots?site=24kvape"
```

前台：

```bash
cd /Users/le/Desktop/saleor/24kvape
# .env.local / .env.production 设置上面那组变量
npm run build
```

顺序很重要：

1. 先部署 pl
2. 验证 content API 不是 404
3. 再开 `NEXT_PUBLIC_CONTENT_ENGINE=1`
4. 最后 rebuild 前台

如果先开前台开关，pl 还是旧版，评论会空、提交会失败。

---

## 12. 当前已知边界

- 评论 `product_review` 固定排在内容区最前，不能插到 FAQ 后面。
- `stats` / `like` / `mine` / AI 摘要仍是旧接口。
- 首页评论墙仍是旧接口。
- 首页只接 trust stats，不渲染通用内容位。
- 24K Trust 法定信息目前是占位，需要在 `merchant_profile` 填。
- “verified reviews” 没有 verified 标记，不冒充。
- 独立商户档案页 `/trust` 有，但没有 `/merchant` 品牌站页面。
- 品牌独立域名、`hub-market` Saleor 渠道、COS、AI 真实接口都还没完成。
