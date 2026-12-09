# 通用内容引擎 & 系统评论 · 设计 V1

> 目标不是「再加一个评论页」，而是做一个**万能的第三方内容管理后台**：
> 后台自己建内容模型 → 自己加字段 → 标记字段能干什么 → 挂到站点/产品的内容位 → 前台按顺序渲染。
> 评论、问答、教程、法规、规格、文档只是不同的内容类型。

![内容引擎概念图](content-engine-concept.png)

---

## 1. 他讲的 8 点 → 对应设计

| 他说的 | 设计里对应什么 |
| --- | --- |
| 用户可以自己弄模型 | `Content Type`（内容类型，后台可视化创建） |
| 创建一个问答，需要什么字段自己快速弄好 | `Field`（字段，挂在类型下，可拖拽排序） |
| 测试文章：标题/作者/发布时间/分类/标签/摘要/正文 | 字段类型：`text` / `user` / `datetime` / `select` / `tags` / `textarea` / `rich_text` |
| 第三方内容设计，主要在产品的这个位置调用 | `Slot`（内容位）：产品详情页的 tab / section |
| 就在产品详情那个位置，依次排开 | `Slot.position` + 前台按 position 渲染 |
| 换了别的站，可能只需要评论/规格/文档 | `Slot.site`：每个站单独配置启用哪些类型、顺序、标题 |
| 字段都可以标记：允许提交、允许调用 | 字段能力：`submit_enabled` / `read_enabled` |
| 登录提交限制、允许 AI 生成 | 字段能力：`login_required` / `ai_enabled` |
| 一次设计好，后期基本不改 | Meta-model：类型和字段是**数据行**，不是数据库表，新增不用迁移 |

---

## 2. 一句话架构

```text
后台：定义 Content Type（如 product_review）
  → 加 Field（用户名/头像/时间/评分/内容/媒体）
  → 标记能力（允许提交 / 允许读取 / 需登录 / 允许 AI）
  → 配 Slot（24kvape 产品页挂：评论 + 规格 + 文档）

前台：产品页拉 Slot
  → 按 position 依次渲染
  → 评论用 review_list，规格用 spec_table，文档用 doc_list
```

四个核心对象：

1. **Content Type**：内容类型，例如 `product_review`、`faq`、`tutorial`、`regulation`、`spec`、`doc`。
2. **Field**：字段，例如 用户名、评分、评论内容、媒体文件。
3. **Entry**：一条内容，数据存在 `data JSONB` 里。
4. **Slot**：内容位，决定某个站的产品页显示哪些类型、什么顺序、什么标题。

---

## 3. 为什么用 Meta-model（关键决策）

### 不推荐：一个内容类型建一张数据库表

```text
product_reviews 表、faqs 表、tutorials 表 …
```

问题：

- 后台加一个字段就要改表结构 / 做迁移，用户无法「自己弄模型」。
- 每个站字段不一样，会出现 `xxx_site_v2` 这种表。
- 权限、API、缓存都要为每张表重写。

### 推荐：固定四张表 + JSONB

```text
content_types      → 有哪些模型
content_fields     → 每个模型有哪些字段、字段能力
content_entries    → 每条内容，data 存 JSONB
content_slots      → 每个站的产品页挂哪些模型、顺序
```

好处：

- 后台建模型/加字段 = 插数据行，**不用改代码、不用迁移**。
- 同一套 API / 权限 / 渲染器服务所有内容类型。
- 多站点只是 `site` 字段不同。
- 后期新增「问答/教程/法规」不需要开发新表。

代价：

- 数据库约束变弱，必须在 API 层做 schema 校验。
- JSONB 查询需要索引设计。
- 后台模型编辑器要做得好，否则运营不会用。

> 这是整个系统的地基。地基对了，后面加内容类型基本不用改代码。

---

## 4. 数据模型

### 4.1 content_types

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| key | text | 唯一标识，如 `product_review` |
| name | text | 后台显示名，如「产品评论」 |
| scope | enum | `product` / `category` / `global` |
| renderer | text | 前台渲染器：`review_list` / `rich_text` / `faq` / `spec_table` / `doc_list` / `tutorial` |
| settings | jsonb | 评分统计、是否需购买、每用户限制等 |
| created_at | timestamptz | |

### 4.2 content_fields

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| type_id | uuid | 所属内容类型 |
| key | text | 字段 key，如 `rating` |
| label | text | 后台/前台显示名 |
| field_type | text | `text` / `textarea` / `rich_text` / `number` / `rating` / `date` / `datetime` / `boolean` / `select` / `multi_select` / `media` / `media_list` / `user` / `tags` |
| required | boolean | 是否必填 |
| position | int | 排序 |
| submit_enabled | boolean | 允许前台提交 |
| read_enabled | boolean | 允许公开 API 读取 |
| login_required | boolean | 该字段提交必须登录 |
| ai_enabled | boolean | 允许 AI 生成 |
| options | jsonb | 选项、最大长度、评分范围等 |
| validation | jsonb | 正则、min/max、文件类型 |
| is_system | boolean | 系统字段（作者、时间、状态），运营不可删 |

### 4.3 content_entries

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| type_id | uuid | 内容类型 |
| site | text | 站点 key：`24kvape` / `bang` / … |
| channel | text | Saleor 渠道（可空，表示全站） |
| product_sku | text | 产品 SKU（可空，表示全局内容） |
| locale | text | `en` / `de` / `ja` … |
| author_id | text | Logto 用户 id（可空） |
| author_name | text | 冗余显示名 |
| author_avatar | text | 冗余头像 |
| status | enum | `draft` / `pending` / `published` / `rejected` / `archived` |
| data | jsonb | 字段值 |
| created_at / updated_at | timestamptz | |

索引建议：

```sql
create index on content_entries (type_id, site, status, created_at desc);
create index on content_entries (type_id, site, product_sku, status, created_at desc);
create index on content_entries (type_id, site, channel, status, created_at desc);
create index on content_entries using gin (data jsonb_path_ops);
```

### 4.4 content_slots

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| site | text | 站点 key |
| scope | enum | `product` / `category` / `global` |
| target_id | text | 产品 SKU / 分类 slug / 空（全站） |
| type_id | uuid | 内容类型 |
| label | text | 前台 tab 标题，可覆盖类型名 |
| position | int | 顺序 |
| display_mode | enum | `tab` / `section` / `accordion` / `sidebar` |
| enabled | boolean | |

### 4.5 辅助表

- `content_reactions`：点赞/收藏（评论点赞用）。
- `content_reports`：举报/审核。
- `content_ai_jobs`：AI 生成任务、prompt、输出、状态。
- `content_media`：媒体与 entry/field 的关联（也可以直接用 Directus files）。

---

## 5. 字段类型与能力

### 5.1 字段类型

| 类型 | 用途 | 前台控件 |
| --- | --- | --- |
| `text` | 用户名、标题、短文本 | input |
| `textarea` | 摘要、短描述 | textarea |
| `rich_text` | 正文、法规、教程 | 富文本编辑器（前台 sanitize 后渲染） |
| `number` | 数量、价格、参数 | input[number] |
| `rating` | 评分 1–5 | 星星 |
| `date` / `datetime` | 发布时间、评论时间 | date picker |
| `boolean` | 是否推荐、是否置顶 | switch |
| `select` / `multi_select` | 分类、标签、适用人群 | select |
| `media` / `media_list` | 头像、评论图、教程封面 | 上传/裁剪 |
| `user` | 作者 | 登录用户自动填充 |
| `tags` | 标签 | tag input |

### 5.2 字段能力（他重点讲的）

| 能力 | 含义 | 例子 |
| --- | --- | --- |
| `submit_enabled` | 前台可以通过接口提交这个字段 | 评论内容、评分、媒体 |
| `read_enabled` | 公开 API 可以返回这个字段 | 用户名、头像、内容、时间 |
| `login_required` | 提交这个字段必须登录 | 评论内容、评分、媒体 |
| `ai_enabled` | 后台可以让 AI 生成这个字段 | 富文本正文、摘要 |
| `required` | 必填 | 评分、评论内容 |
| `translatable` | 多语言字段 | 教程标题、法规正文 |
| `searchable` | 进入搜索索引 | 标题、正文 |
| `private` | 仅后台/作者可见 | 邮箱、IP |

> 注意：`submit_enabled` 和 `read_enabled` 是**两个独立开关**。
> 用户名可以是「只读、不可提交」（系统字段）；评分是「可提交、可读、需登录」；AI 只开在正文/摘要这类字段上。

### 5.3 类型级策略

字段能力之外，内容类型还需要：

- `submit_policy`：`guest` / `logged_in` / `role`
- `moderation`：`none` / `always` / `ai_then_human`
- `one_per_user`：同一产品每人只能一条
- `verified_purchase_only`：评论必须已购买（现有逻辑）
- `rate_limit`：每 IP / 用户 / 类型的提交频率
- `max_media` / `max_media_size`
- `allow_ai_generate`：类型级总开关

---

## 6. API 设计

### 6.1 公开读取

```http
GET /public-api/content/slots?site=24kvape&scope=product&productSku=BANG-001&locale=en
```

```json
[
  { "type": "product_review", "label": "评论", "renderer": "review_list", "position": 1 },
  { "type": "spec", "label": "规格", "renderer": "spec_table", "position": 2 },
  { "type": "doc", "label": "文档", "renderer": "doc_list", "position": 3 }
]
```

```http
GET /public-api/content/product_review?site=24kvape&channel=jp-market&productSku=BANG-001&locale=en&page=1&pageSize=10
```

返回：

```json
{
  "type": { "key": "product_review", "name": "产品评论", "renderer": "review_list" },
  "fields": [
    { "key": "user_name", "label": "用户名", "type": "text", "read": true },
    { "key": "rating", "label": "评分", "type": "rating", "read": true },
    { "key": "content", "label": "评论内容", "type": "rich_text", "read": true }
  ],
  "entries": [
    {
      "id": "ent_123",
      "author": { "name": "A***", "avatar": null },
      "created_at": "2026-12-01T10:00:00Z",
      "data": { "rating": 5, "content": "Flavour is great…", "media": [] },
      "likes": 12
    }
  ],
  "total": 128,
  "stats": { "avg_rating": 4.7, "count": 128 }
}
```

关键点：

- 只返回 `read_enabled` 字段。
- 只返回 `published` 条目。
- `stats` 由 `rating` 字段聚合，不要求前台自己算。
- **不传 productSku 时返回站点/渠道级聚合**，直接解决之前首页评论墙「必须带 SKU」的问题。

### 6.2 公开提交

```http
POST /public-api/content/product_review/entries
Authorization: Bearer <logto_token>
Content-Type: application/json
```

```json
{
  "site": "24kvape",
  "channel": "jp-market",
  "productSku": "BANG-001",
  "locale": "en",
  "data": {
    "rating": 5,
    "content": "Flavour is great…",
    "media": ["file_abc"]
  }
}
```

服务端校验：

1. 类型是否存在、是否允许提交。
2. 字段是否 `submit_enabled`；未知字段直接拒绝。
3. `required` 字段。
4. `login_required` 字段 → 必须有有效 Logto token。
5. 类型级 `submit_policy` / `verified_purchase_only` / `one_per_user` / `rate_limit`。
6. `rich_text` sanitize；`media` MIME/大小。
7. 按 `moderation` 决定 `status = published` 还是 `pending`。

### 6.3 统计 / 点赞 / 举报

```http
GET  /public-api/content/product_review/stats?site=24kvape&channel=jp-market&productSku=BANG-001
POST /public-api/content/product_review/entries/{id}/like
POST /public-api/content/product_review/entries/{id}/report
```

### 6.4 后台 API

```http
POST   /admin/content/types
PATCH  /admin/content/types/{id}
POST   /admin/content/types/{id}/fields
PATCH  /admin/content/fields/{id}
DELETE /admin/content/fields/{id}

GET    /admin/content/entries?type=product_review&status=pending
PATCH  /admin/content/entries/{id}            # 编辑/审核
PATCH  /admin/content/entries/{id}/status     # publish/reject
POST   /admin/content/entries/{id}/ai-generate

GET    /admin/content/slots?site=24kvape
POST   /admin/content/slots
PATCH  /admin/content/slots/{id}
```

### 6.5 Webhook

```http
POST {storefront}/api/revalidate/content
```

内容发布/更新后触发，前台按 tag 失效缓存：

```text
content:24kvape:product_review:BANG-001
content:24kvape:product_review:*
```

---

## 7. 前台怎么调用

### 7.1 产品详情页

沿用现有 PDP 结构，把「写死的区块」换成「按 slots 渲染」：

```tsx
const slots = await loadContentSlots({ site, scope: 'product', productSku, locale });

return (
  <>
    <ProductHero ... />
    {slots.map((slot) => (
      <ContentSlot
        key={slot.type}
        slot={slot}
        productSku={productSku}
        channel={channel}
        locale={locale}
      />
    ))}
  </>
);
```

`ContentSlot` 按 renderer 分发：

| renderer | 用途 | 复用 |
| --- | --- | --- |
| `review_list` | 评论 + 评分 + 提交 | 现有 `PdpReviewsSection` / `ReviewComposer` |
| `rich_text` | 描述、GPSR、CLP 法规 | 现有富文本渲染 |
| `spec_table` | 规格参数 | 现有 `attributeSpecs` |
| `faq` | 问答 | 新组件 |
| `doc_list` | 文档/证书下载 | 新组件 |
| `tutorial` | 教程卡片 | 新组件 |

### 7.2 不同站不同内容位

```json
// 24kvape
[
  { "type": "product_review", "label": "评论", "position": 1 },
  { "type": "spec", "label": "规格", "position": 2 },
  { "type": "doc", "label": "文档", "position": 3 }
]
```

```json
// 品牌站 A
[
  { "type": "product_review", "label": "评论", "position": 1 },
  { "type": "faq", "label": "问答", "position": 2 },
  { "type": "tutorial", "label": "教程", "position": 3 },
  { "type": "regulation", "label": "法规", "position": 4 }
]
```

前台不需要为每个站写分支，读 slots 即可。

### 7.3 首页评论墙 / 商户档案

- 首页评论墙：`GET /content/product_review?site=24kvape&channel=`（不传 productSku，拿站点级最新评论）。
- 商户档案：`GET /content/product_review/stats?site=24kvape`（聚合评分 + 总数）。
- 之前「必须传 productSku」的限制自然消失。

### 7.4 缓存

- 服务端 `fetch` 带 `next: { revalidate: 60, tags: [...] }`。
- 发布/审核通过后 webhook 精准失效。
- 评论列表首屏 SSR，提交后客户端局部刷新。

---

## 8. 后台长什么样

见顶部概念图：

1. **左侧**：内容类型列表（产品评论 / 问答 / 教程 / 法规 / 规格 / 文档），可切换站点。
2. **中间**：当前模型的字段表，每行一个字段，右侧四个开关：提交 / 读取 / 登录 / AI。
3. **右侧**：产品页预览 + 内容位配置（不同站点挂不同 tab）。
4. **底部流程**：定义模型 → 标记能力 → 挂内容位 → 前台按序渲染。

后台还需要：

- **字段编辑器**：类型、必填、选项、校验、默认值、多语言。
- **条目管理**：列表、筛选、审核、批量发布。
- **AI 面板**：选字段、填 prompt、生成草稿、人工确认。
- **媒体库**：上传、裁剪、复用到不同字段。
- **角色权限**：超管 / 站点管理员 / 编辑 / 审核员。
- **审计日志**：谁改了模型、谁审核了内容、AI 生成了什么。

---

## 9. 多站点 / 多语言

- `site` 是租户 key：`24kvape`、`bang`、`airmez` …，前台用 `BRAND.slug` 传。
- 内容类型可以：
  - **共享**：所有站用同一模型（`site_scope = null`）；
  - **站点私有**：某站专属字段。
- `content_slots` 按站配置，决定「这个站显示哪些类型、什么顺序、什么标题」。
- `locale` 存在 entry 上；字段级 `translatable` 决定是否要按语言拆 entry。
- 聚合查询：`?sites=24kvape,bang` 或 `?aggregate=true`，用于聚合站首页/商户档案。

---

## 10. AI 生成

字段级 `ai_enabled` + 类型级 `allow_ai_generate`。

可做的模式：

1. **从产品资料生成**：给定 Saleor 产品名/属性/卖点，生成评论摘要、教程正文、FAQ。
2. **翻译**：把英文内容生成目标语言草稿。
3. **改写/扩写**：运营给要点，AI 补成完整段落。
4. **回复评论**：客服回复草稿。

约束：

- AI 只生成 **draft**，必须人工审核后发布。
- 只允许写 `ai_enabled` 字段。
- 记录 prompt / model / 输出 / 操作人，方便追责。
- 前台对 AI 生成内容做标识（如「AI 辅助生成」）。
- 成本控制：按类型/站点限额，失败重试上限。

---

## 11. 和现有评论系统的关系

现状：

- 评论在 Directus（`review.lynkhex.com/public-api`）。
- `GET /comments` 必须同时传 `channelSlug` + `productSku`。
- 首页评论墙的 `fetchChannelComments` 实际会失败，回退到按商品 SKU 拉。
- 点赞、Stats、AI 摘要都是评论专用接口。

迁移方案：

1. 新建 `product_review` 内容类型，字段映射：
   - `user_name` ← 现有用户名
   - `avatar` ← 头像
   - `created_at` ← `date_created`
   - `rating` ← `rating`
   - `content` ← `content`
   - `media` ← `media_links`
2. 写迁移脚本把 `comments` 回填到 `content_entries`。
3. 保留 `/comments` 适配层（读旧表/新表），旧前台不动。
4. 新前台切到 `/content/product_review`。
5. 稳定后下线旧接口。

好处：

- 站点级/渠道级聚合评论成为原生能力。
- 评论、问答、教程共用审核、媒体、AI、权限。
- 以后加内容类型不用再写一套 API。

---

## 12. 技术选型

### 方案 A：Directus 做底座 + 自定义 API/后台页

- 固定集合：`content_types` / `content_fields` / `content_entries` / `content_slots`。
- Directus 提供：数据库、Auth、文件、管理后台、权限。
- 自定义：公开 API（校验/字段过滤/聚合）、模型编辑器页面、AI 任务。
- 优点：复用现有评论系统；上线快。
- 缺点：Directus 原生后台不是「模型编辑器」，要自己写一层；JSONB 字段级权限要自己控。

### 方案 B：独立 Content Engine 服务

- Postgres + API（NestJS / Fastify / Next route）+ 自定义管理后台。
- 优点：模型编辑器、字段能力、API、AI 都是自己的，产品化更干净。
- 缺点：多一个服务、更多开发和运维。

### 建议

- **第一期用方案 A**：先复用 Directus，把 `product_review` 跑通，验证模型和字段能力。
- **第二期如果要做成对外产品**，再抽成方案 B，API 契约不变。
- 无论 A/B，前台只依赖 `/public-api/content/*`，后端可替换。

---

### 12.1 媒体存储：S3 兼容对象存储 + CDN

媒体文件不进应用服务器磁盘，统一放 S3 兼容对象存储（AWS S3 / Cloudflare R2 / 腾讯 COS / MinIO）：

- Directus 配 `STORAGE_S3_*`，保留 `local` 作为旧文件兜底
- 上传接口走 `MEDIA_STORAGE=s3`；后续可升级为浏览器预签名直传
- 读图走 CDN（长缓存 + UUID 文件名），避免图片请求打到应用服务器
- 上传时重编码、去 EXIF、限制 5MB；列表用缩略图，详情用大图
- 删除评论/内容时同步删除对象，或用生命周期清理孤儿文件
- 多站点用单桶 + 前缀（`media/{site}/{channel}/...`）或每站一个桶

详细落地步骤见 [`pl-content-engine-plan.md`](./pl-content-engine-plan.md) 第 10 节。

---

## 13. 分阶段实施

### Phase 1：评论跑通（优先）

- 四张表 + `product_review` 类型 + 字段
- 公开读 API（带 stats）
- PDP 评论 tab 改为读新 API
- 迁移现有评论
- 验收：评论数/评分和旧系统一致；首页评论墙可站点级聚合

### Phase 2：提交 + 审核

- 提交 API、登录校验、字段级 submit/read
- 媒体上传
- 审核队列、发布/拒绝
- 防刷、限频、举报
- 验收：登录用户可提交；未登录不能提交需登录字段；审核后可见

### Phase 3：模型编辑器 + 内容位

- 后台可视化建类型/字段/能力
- 拖拽排序
- 按站点配置 slots
- 条目管理
- 验收：运营不改代码就能新增「问答」并挂到某站产品页

### Phase 4：AI + 扩展类型

- AI 生成草稿、翻译、回复
- 问答/教程/法规/规格/文档 renderer
- 聚合站首页评论墙 + 商户档案接新 API
- 验收：AI 只出草稿；新类型上线不改前台代码

> 工作量粗估：Phase 1 约 5–8 人日，Phase 2 约 5–7 人日，Phase 3 约 8–12 人日，Phase 4 约 5–8 人日（含联调/迁移，取决于现有 Directus 结构）。

---

## 14. 风险

1. **动态字段校验**：JSONB 没有数据库约束，API 必须严格校验；否则脏数据很难修。
2. **富文本 XSS**：`rich_text` 必须服务端 sanitize，白名单标签。
3. **字段级权限**：`read_enabled` 控制不当会泄露邮箱/IP 等隐私。
4. **多租户隔离**：所有查询必须带 `site`，防止 A 站读 B 站内容。
5. **审核与合规**：评论、AI 内容、GDPR 删除权、未成年人保护。
6. **性能**：JSONB 列表查询需要复合索引；评论量大时做统计缓存。
7. **模型变更**：字段删除/改类型要保留旧数据；entry 里存 `schema_version`，读取时兼容。
8. **AI 成本/滥用**：限频、限额、人工审核、生成标识。
9. **SEO**：UGC 内容质量参差；评论结构化数据要真实；AI 内容避免批量灌水。

---

## 15. 需要你确认

1. 底座选 **Directus（快）** 还是 **独立 Content Engine（干净）**？
2. 第一期只做 `product_review`，还是同时要 `faq` / `spec` / `doc`？
3. 评论提交是否必须登录？是否必须「已购买」才能评？
4. 审核策略：先发后审、先审后发，还是 AI 预审 + 人工？
5. AI 用哪家模型？谁有权限触发？生成内容是否要前台标识？
6. 多站点清单：24kvape + 哪几个品牌站？每个站的内容位怎么配？
7. 现有评论数据由谁提供导出/数据库权限？
8. 这个后台是内部用，还是要做成对外产品（决定 Phase 3 的投入）？

---

确认这版后，我建议先从 **Phase 1** 开始：把 `product_review` 的数据模型、公开读 API、PDP 评论 tab 和现有评论迁移跑通。模型编辑器和 AI 放后面，不影响第一期上线。
