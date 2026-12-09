# 24kvape 内容 CMS：1–6 实施方案

> 目标：把现在的「内容模型 v1」补成可日常运营的通用内容后台。
> 状态：1–6 已按本方案实施，详见 `content-cms-implementation.md`。

## 0. 现状与目标

现在已有：

- `content_types` / `content_fields` / `content_entries` / `content_slots`
- 四个字段开关：允许提交、允许读取、登录提交、允许 AI
- 产品页内容位 + `product_review` / `faq_list` / `spec_table` / `doc_list` / `tutorial_list` / `regulation_list`
- 后台「内容模型」页面
- 评论适配器 + 24K Trust

本次要补：

1. 作者 / 发布时间自动
2. 媒体库选择器
3. 分类树 + 标签库
4. 定时发布 + 预览
5. 首页 / 分类页内容位
6. 第三方 API Key

---

## 1. 作者 / 发布时间自动

### 数据

`content_entries` 增加：

```sql
author_kind      VARCHAR(16) NOT NULL DEFAULT 'admin'  -- admin / user / api
author_admin_id  UUID                                  -- Directus 管理员
published_at     TIMESTAMPTZ                           -- 首次发布时间
publish_at       TIMESTAMPTZ                           -- 定时发布时间
```

现有 `author_id` 继续只表示 `comment_users`（前台 Logto 用户），不要拿它存 Directus 管理员，否则会违反现有外键。

### 自动规则

| 场景 | 行为 |
| --- | --- |
| 后台新建条目 | 取当前 Directus 用户，写 `author_kind=admin`、`author_admin_id`、`author_name`、头像 |
| 前台 Logto 提交 | 写 `author_kind=user`、`author_id/author_name/author_avatar` |
| API Key 提交 | 写 `author_kind=api`、`author_name=Key 名称` |
| 状态变为 `published` 且 `published_at` 为空 | 自动写当前时间 |
| 取消发布后再次发布 | 不覆盖首次 `published_at`；如需刷新，后台提供「重新发布」按钮 |
| 定时发布到点 | 由任务写 `published_at` |

### 后台

- 条目表格增加「作者」「发布时间」列。
- 新建条目时作者自动带出，不可手填；管理员可改为「匿名」。
- `published_at` 只读展示；`publish_at` 可编辑（见第 4 项）。

### API

`content-store` 返回：

```json
{
  "author": {
    "kind": "admin",
    "id": "uuid",
    "name": "运营",
    "avatar": "..."
  },
  "published_at": "2026-12-07T..."
}
```

---

## 2. 媒体库选择器

### 存储

优先复用现有评论媒体的 `media_files` 表 + COS/CDN：

- 已有字段：`id`、文件名、`url`、`key`、mime、大小等
- 评论上传已经写入这里
- 内容字段只存最终 URL，不存临时文件

如果 Directus 文件库更完整，可同时列 `directus_files`，但**默认只做一个来源**，避免两套 URL。

### 后台

`media` / `media_list` 字段输入框改为：

```text
[ URL 输入框 ] [ 选择媒体 ] [ 上传 ]
```

「选择媒体」弹窗：

- 网格缩略图
- 搜索文件名
- 分页
- 单选 / 多选
- 选中后写 URL

「上传」：

- 管理员直接上传到 `media_files`
- 新接口：`POST /public-api/content/admin/media`
- 使用 Directus 管理员权限，不能复用评论的 Logto 上传
- 返回 `{ url, key, id }`

### 兼容

- 手动粘贴 URL 继续保留
- `media_list` 每行一个 URL
- 前台仍只读 URL，不需要改渲染器

---

## 3. 分类树 + 标签库

### 数据

新增：

```sql
content_categories (
  id UUID PK,
  site_key VARCHAR(64) REFERENCES sites(key),
  parent_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
  slug VARCHAR(128) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  position INTEGER DEFAULT 0,
  enabled BOOLEAN DEFAULT TRUE,
  date_created TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (site_key, slug)
)

content_tags (
  id UUID PK,
  site_key VARCHAR(64) REFERENCES sites(key),
  slug VARCHAR(128) NOT NULL,
  name VARCHAR(255) NOT NULL,
  enabled BOOLEAN DEFAULT TRUE,
  date_created TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (site_key, slug)
)
```

规则：

- 分类按 `site_key` 隔离；同一站点内树形。
- `parent_id` 不能指向自己或自己的后代，保存时校验防环。
- 标签按站点隔离，扁平。
- 删除分类时子分类 `parent_id` 置空，不级联删内容。

### 字段类型

`content_fields.field_type` 增加：

```text
category     单选分类（存 slug）
tags         标签多选（存 slug 数组）
```

同时保留现有 `select` / `multi_select` / `tags` 文本兼容。

字段 options：

```json
{ "taxonomy": "category", "multiple": false }
{ "taxonomy": "tag", "multiple": true }
```

### 后台

「内容模型」增加两个区块：

- 分类树：新增/改名/改 slug/换父级/排序/停用
- 标签库：新增/改名/改 slug/停用

条目表单：

- `category`：树形下拉
- `tags`：多选 + 搜索 + 新建标签

### API

新增只读：

```http
GET /public-api/content/taxonomy?site=24kvape&kind=category
GET /public-api/content/taxonomy?site=24kvape&kind=tag
```

写入校验：

- category 必须是当前站点启用分类
- tags 必须是当前站点启用标签
- 返回数据仍存 slug，避免 ID 泄漏和迁移问题

### 后续可选

内容归档页：

```text
/[market]/content/category/[slug]
/[market]/content/tag/[slug]
```

本次先做后台和字段，不默认做前台归档页。

---

## 4. 定时发布 + 预览

### 状态

条目状态增加：

```text
scheduled
```

规则：

```text
publish_at > NOW() 且 status=scheduled  → 到点发布
publish_at <= NOW() 且 status=scheduled → 立即转为 published
```

### 数据流

```text
后台保存
  → status=scheduled, publish_at=未来时间
  → 每分钟任务扫描
  → 到点：status=published, published_at=NOW()
  → 公开 API 可见
```

任务：

- Directus 扩展启动时注册每分钟任务
- 状态落库，避免多实例重复执行；用 `UPDATE ... WHERE status='scheduled' AND publish_at <= NOW()` 原子更新
- 失败记录日志，不阻塞其它任务

### 后台

条目表单增加：

- `publish_at` 日期时间
- 状态选项 `scheduled`
- 表格显示「计划发布时间」
- 到点后自动变 `published`

### 预览

用签名 token，不暴露 Directus 管理员权限。

后台「预览」按钮：

```http
POST /public-api/content/admin/preview-link
Authorization: <Directus 管理员>
Body: { entryId }
```

返回：

```json
{ "url": "https://lynkvape.com/pl/preview/content?token=..." }
```

Token：

```text
payload = { entryId, typeId, siteKey, exp }
signature = HMAC-SHA256(CONTENT_PREVIEW_SECRET, payload)
有效期 1 小时
```

公开预览接口：

```http
GET /public-api/content/preview?token=...
```

只返回该条 entry，不返回其它草稿，不写库。

前台：

```text
/[market]/preview/content?token=...
```

渲染器复用普通内容 renderer，页面加：

```text
<meta name="robots" content="noindex,nofollow">
```

第一版先做独立预览页；确认后再考虑嵌入 PDP `?content_preview=`。

---

## 5. 首页 / 分类页内容位

### 数据

不需要新表。`content_slots.scope` 已支持：

```text
product / category / global
```

补充语义：

| scope | target_id |
| --- | --- |
| `global` | 空 |
| `category` | 分类 slug |
| `product` | 产品 SKU |

后台内容位表单增加说明：

```text
global  → 首页
category → 分类页（target 填分类 slug）
product  → 产品页（target 填 SKU，空=全部）
```

### 后端

`listContentSlots` 从只支持 product 改成通用：

```text
scope + targetId
```

`GET /content/slots?scope=global`
`GET /content/slots?scope=category&target=xxx`

产品页保持兼容。

### 前端

抽一个通用组件：

```tsx
<ContentSections
  scope="global"
  target=""
  productSku={null}
  previewToken={null}
/>
```

复用现有 `ProductContentSections` 的：

- renderer 分发
- tab / section / accordion / sidebar
- position 排序
- 错误隐藏

接入：

- 首页：品牌介绍后 / 商品区前，读 `global` slots
- 分类页：商品网格后，读 `category` slot（target=slug）
- PDP：继续现有 `product` slot

注意：

- `product_review` 仍只用于 PDP，首页/分类页会过滤掉
- 首页内容位新增后，首屏 CLS 要控制，默认 `section`，不要自动播放
- 预览 token 也要能传给这些位置

---

## 6. 第三方 API Key

### 数据

新增：

```sql
content_api_keys (
  id UUID PK,
  site_key VARCHAR(64) REFERENCES sites(key),
  name VARCHAR(255) NOT NULL,
  key_prefix VARCHAR(16) NOT NULL,
  key_hash CHAR(64) NOT NULL UNIQUE,
  scopes JSONB NOT NULL DEFAULT '["content:write"]',
  type_keys JSONB NOT NULL DEFAULT '[]',
  enabled BOOLEAN DEFAULT TRUE,
  last_used_at TIMESTAMPTZ,
  date_created TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID
)
```

Key 格式：

```text
ck_live_<32 bytes base64url>
```

数据库只存：

```text
key_prefix  前 12 位，用于展示
key_hash    SHA-256(完整 key)
```

创建时只显示一次完整 key，之后无法查看。

### 权限

建议 scope：

```text
content:read     读公开内容（未来可选）
content:write    提交内容
content:review   提交产品评论（受独立开关控制）
```

`type_keys` 白名单限制能写的类型，空数组表示不允许写（安全默认）。

### 后台

「内容模型」增加「API Keys」区块：

- 名称
- 站点
- scopes
- type_keys
- 状态
- 最后使用时间
- 创建 / 复制一次 / 停用

### 认证

请求头：

```http
X-API-Key: ck_live_...
```

逻辑：

1. hash 查 key
2. 检查 enabled / site / scope / type
3. `last_used_at` 异步更新
4. 按 key 限频
5. 作者写 `author_kind=api`，`author_name=key.name`

约束：

- API Key 不能提交 `login_required=true` 的字段
- API Key 不能管理模型/分类/Key 本身
- 评论类型是否开放由 `content:review` + 独立设置控制
- CORS 增加 `X-API-Key`

### 文档

`docs/public-api.md` 增加：

- 创建 Key
- 请求示例
- 错误码
- 轮换/撤销

---

## 7. 共同改动清单

### 后端

- `content-bootstrap.js` 建新表 + 新列
- `content-store.js` 通用 slot / 作者 / published_at / scheduled
- `content.js` 新端点：
  - taxonomy
  - preview-link
  - preview
  - admin/media
  - admin/api-keys
- `content-schema.js` 新字段类型/校验
- `hooks/index.js` 作者/发布自动、每分钟定时任务
- `setup-collections.mjs` 注册：
  - content_categories
  - content_tags
  - content_api_keys
- `database/init.sql` + `database/migrate-content-engine.sql`
- `docs/public-api.md`

### 后台

`modules/content-models/page.vue`：

- 作者/发布时间列
- 媒体选择器
- 分类树
- 标签库
- 定时发布时间
- 预览按钮
- API Keys 区块

拆分组件建议：

```text
components/content/MediaPicker.vue
components/content/CategoryTree.vue
components/content/TagLibrary.vue
components/content/ApiKeyPanel.vue
components/content/PreviewButton.vue
```

### 前台

- `ContentSections.tsx` 通用化
- 首页接 global slots
- 分类页接 category slots
- 预览页 `/[market]/preview/content`
- API client 支持 preview token / API key（服务端）

---

## 8. 实施顺序

### 第 1 批：数据层 + 作者/时间（1）

- 加列、建表、注册 Directus
- hook 自动作者/发布时间
- API 返回字段
- 后台列

### 第 2 批：分类/标签 + 媒体（2、3）

- 分类树/标签库表和管理
- 字段类型 + 条目表单
- 媒体选择器/上传

### 第 3 批：定时 + 预览（4）

- scheduled 状态
- 每分钟任务
- 签名 token
- 预览页

### 第 4 批：首页/分类内容位 + API Key（5、6）

- 通用 slots
- 首页/分类页接入
- Key 表/管理/认证
- 文档

---

## 9. 风险与注意事项

| 风险 | 处理 |
| --- | --- |
| `author_id` 外键冲突 | 新增 `author_admin_id`，不复用旧列 |
| Directus schema cache | 每次新增集合/字段后 restart + setup |
| 分类树环 | 保存时校验 parent 不是自己/后代 |
| 媒体两套存储 | 默认统一走 `media_files`，不混用 |
| 定时任务多实例 | 原子 UPDATE + 状态判断 |
| 预览 token 泄漏 | 1 小时过期、只返回单条、noindex |
| API Key 泄漏 | 只存 hash、只显示一次、可停用、按 key 限频 |
| 首页 CLS | 内容位默认 section，不自动轮播 |
| 老数据兼容 | 新列有默认值；旧条目 author/published_at 可回填 |

---

## 10. 需要确认的默认决策

如果没有特别要求，我按这些默认做：

1. 分类/标签**按站点隔离**，不跨站共享。
2. 媒体库统一用现有 `media_files` + COS/CDN，不用 Directus files 双轨。
3. 定时状态用 `scheduled`，每分钟任务 + 公开 API 兜底。
4. 预览先做独立预览页，不直接嵌 PDP。
5. API Key 默认 scope=`content:write`，必须显式选类型白名单。
6. 首页/分类页第一版只接 `section` / `accordion`，tab 仍主要用于 PDP。
7. 作者显示名优先 `author_name`，不公开管理员邮箱。

## 11. 工作量

按当前代码量，粗略：

```text
1 作者/时间        小
2 媒体库           中
3 分类/标签        大
4 定时/预览        中
5 首页/分类 slot   中
6 API Key          中
```

整体约 **4–6 个工作日**，不含视觉细节、权限系统扩展和前台归档页。

---

## 12. 本次不做

- 完整角色/权限系统（按站点分管理员）
- 内容版本历史/回滚
- 多语言内容并排编辑
- 嵌套 block 编辑器
- 可视化页面搭建器
- 第三方 OAuth
- 前端分类/标签归档页（可下一期）
