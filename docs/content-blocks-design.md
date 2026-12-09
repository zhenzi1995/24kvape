# 内容管理重新设计：Block + Attribute

> 上一版把 SKE 页面拆成 7 个内容类型（intro/specs/flavors/usage/faq/clp/gpsr），这是把结构限死了。
> 重新设计：**少量固定模块 + 用户自定义属性 + 数据驱动渲染**。

## 1. 核心原则

```text
模块少
字段由用户定义
页面由 block 组合
前端只认 renderer
```

不预先定义：

```text
product_intro
product_specs
product_flavors
product_usage
product_faq
product_clp
product_gpsr
```

这些只是 SKE 一个页面的结构，不应该变成系统模型。

## 2. 两层结构

### 第一层：Block（页面内容块）

固定 6 种 block kind：

```text
text      富文本 / 标题 + 正文
table     键值表 / 多列表格
faq       问答列表
steps     步骤列表
media     图片 / 视频
cta       按钮 / 链接块
```

这 6 种覆盖：

- 产品介绍
- 规格表
- 口味表
- 使用步骤
- FAQ
- CLP 法规
- GPSR
- 活动说明
- 文档/教程

不需要为每种用途建一个新类型。

### 第二层：Attribute（可选自定义属性）

像 Saleor 的产品属性：

```text
定义一次：author / category / tags / brand / published_at / custom_x
分配给 block 或内容
填值
```

- 属性是全局定义，可复用
- 不是每个类型重新定义一遍
- 前端通用渲染；有特殊样式再加 renderer

## 3. 数据模型

### 3.1 content_blocks

```sql
content_blocks (
  id UUID PK,
  site_key VARCHAR(64),
  kind VARCHAR(32) NOT NULL,       -- text/table/faq/steps/media/cta
  title VARCHAR(255),
  data JSONB NOT NULL DEFAULT '{}',
  status VARCHAR(16) DEFAULT 'draft',
  author_kind VARCHAR(16),
  author_admin_id UUID,
  author_id UUID,
  author_name VARCHAR(255),
  published_at TIMESTAMPTZ,
  publish_at TIMESTAMPTZ,
  shared BOOLEAN DEFAULT FALSE,    -- 可作为全局块复用
  date_created TIMESTAMPTZ,
  date_updated TIMESTAMPTZ
)
```

`data` 示例：

```json
// text
{ "html": "<p>...</p>" }

// table
{
  "columns": [
    { "key": "label", "label": "Spec" },
    { "key": "value", "label": "Details" }
  ],
  "rows": [
    { "label": "Inhalt", "value": "10 ml" },
    { "label": "Nikotin", "value": "20 mg/ml" }
  ]
}

// faq
{
  "items": [
    { "question": "Wie viele Züge?", "answer": "Bis zu 10.000." }
  ]
}

// steps
{
  "items": [
    { "title": "Auspacken", "body": "..." }
  ]
}

// media
{
  "items": [
    { "url": "/media/a.jpg", "alt": "..." }
  ]
}

// cta
{
  "label": "Zum Set",
  "href": "/products/...",
  "style": "primary"
}
```

### 3.2 content_block_placements

```sql
content_block_placements (
  id UUID PK,
  block_id UUID REFERENCES content_blocks(id) ON DELETE CASCADE,
  site_key VARCHAR(64),
  scope VARCHAR(16),       -- product/category/global
  target_id VARCHAR(255),  -- SKU / category slug / null
  position INTEGER,
  enabled BOOLEAN,
  UNIQUE (site_key, scope, COALESCE(target_id,''), block_id)
)
```

一个 block 可以放在多个位置：

```text
同一个“Shipping policy” block
  → 所有产品 PDP
  → 首页 global
```

不复制内容。

### 3.3 content_attributes（可选）

```sql
content_attributes (
  id UUID PK,
  site_key VARCHAR(64),
  key VARCHAR(64),
  label VARCHAR(255),
  type VARCHAR(32),       -- text/rich_text/number/select/media/boolean/tags/json
  options JSONB,
  enabled BOOLEAN,
  UNIQUE (site_key, key)
)
```

block 需要额外字段时：

```json
{
  "attributes": {
    "author": "Redaktion",
    "category": "guides",
    "tags": ["beginner"],
    "published_at": "2026-12-07"
  }
}
```

前端通用 key/value 或 schema renderer。

## 4. 后台 UX

产品页编辑器：

```text
[+ 添加内容块]
  Text
  Table
  FAQ
  Steps
  Media
  CTA
```

添加后：

```text
┌ Text ───────────────────────────┐
│ 标题 [ Produktbeschreibung ]   │
│ 富文本 [ ... ]                 │
└────────────────────────────────┘
┌ Table ──────────────────────────┐
│ 标题 [ Spezifikation ]          │
│ 列：Label / Value               │
│ [+ 添加一行]                    │
└────────────────────────────────┘
┌ FAQ ────────────────────────────┐
│ [+ 添加问答]                    │
└────────────────────────────────┘
```

支持：

- 上移/下移
- 启用/停用
- 定时发布
- 预览
- 复制到其它产品
- 保存为全局块
- 多语言
- 按站点

用户不需要：

- 新建内容类型
- 新建字段
- 配 slot
- 理解 renderer

## 5. 前端

只有一个：

```tsx
<ContentBlocks scope="product" target={sku} />
```

内部：

```text
GET /content/blocks?scope=product&target=sku
  → 按 placement.position 排序
  → 按 block.kind 分发 renderer
```

renderer registry：

```ts
const renderers = {
  text: RichTextBlock,
  table: TableBlock,
  faq: FaqBlock,
  steps: StepsBlock,
  media: MediaBlock,
  cta: CtaBlock,
};
```

新增一种 block：

```text
1 个 React 组件
1 个后台编辑组件
0 个内容类型
0 个数据库迁移（data JSONB）
```

## 6. API

### 读

```http
GET /content/blocks?site=24kvape&scope=product&target=PA31221
```

```json
[
  {
    "id": "uuid",
    "kind": "table",
    "title": "Spezifikation",
    "data": { "columns": [], "rows": [] },
    "position": 2
  }
]
```

### 写

```http
POST /content/admin/blocks
Authorization: <Directus Admin>
```

```json
{
  "site": "24kvape",
  "kind": "faq",
  "title": "Häufige Fragen",
  "data": { "items": [] },
  "status": "draft"
}
```

### 放置

```http
POST /content/admin/blocks/:id/placements
```

```json
{
  "scope": "product",
  "target": "PA31221",
  "position": 3
}
```

## 7. SKE 页面怎么建

不建 7 个类型，只建 6 个 block：

```text
1 Text    Produktbeschreibung
2 Table   Spezifikation
3 Table   Sorten / Geschmack
4 Steps   So nutzt du den Pod
5 FAQ     Häufige Fragen
6 Text    CLP-Verordnung
7 Text    GPSR / Hersteller
```

每一步都是：

```text
添加块 → 填内容 → 排序
```

不是：

```text
建类型 → 建字段 → 建条目 → 建内容位
```

## 8. 与当前系统关系

当前已有：

```text
content_types / content_fields / content_entries / content_slots
```

可以保留：

- `product_review` 评论
- `merchant_profile`
- 旧数据

新增：

```text
content_blocks
content_block_placements
content_attributes（可选）
```

前台逐步从：

```text
content_slots + content_types
```

切到：

```text
content_block_placements + content_blocks
```

过渡期两套并存，不破坏现有内容。

## 9. 为什么这个更“全能”

| 维度 | 7 个固定类型 | Block + Attribute |
| --- | --- | --- |
| 加新产品页内容 | 建类型/字段 | 加 block |
| 加口味表 | 建类型 | 加 table block |
| 改布局 | 改类型/字段 | 拖 block |
| 多页复用 | 复制内容 | placement 复用 |
| 新展示方式 | 写 renderer | 写 renderer |
| 用户学习成本 | 理解模型 | 加块/填表 |
| 字段限制 | 类型固定 | attribute 库 |
| 扩展 | 每类一次 | 只加 block kind |

## 10. 最小 MVP

第一版只做：

```text
text
table
faq
steps
media
cta
```

加：

```text
placement
status
author
published_at
publish_at
preview
```

先不做：

- 复杂 attribute 库
- 嵌套 block
- 自由布局
- 自定义 CSS
- 第三方 widget

## 11. 取舍

### 好处

- 简单
- 可复用
- 不锁死
- 新内容不用建模型
- 前端只有几个 renderer

### 代价

- block 种类是固定的；新种类要写代码
- 表格/FAQ 用 JSON 数据，后台要写行编辑器
- 富文本要清洗，不能直接贴 script
- 需要迁移现有 slot 逻辑

## 12. 结论

你的判断是对的：

> 全能不是“预先定义所有字段”，而是“少量原语 + 用户自由组合”。

推荐最终形态：

```text
6 个 block
1 个 placement
可选 attribute 库
```

而不是：

```text
7 个业务类型
每个类型一套字段
每个字段一套 flags
```
