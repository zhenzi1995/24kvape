# 通用内容平台方案（按《扩展信息》整理）

> 结论先说：这份文档不是“把评论 UI 改成这样”，而是把现有评论系统升级成**可嵌入第三方站点的通用内容中台**。评论只是其中一个内容类型。

## 0. 先说清楚

《扩展信息》描述的是：

```text
内容类型 / 内容字段 / 内容列表
媒体库 / 文本库
AI 生成工作流
站点 / 用户 / 对象存储 / OIDC
嵌入 JS
Saleor 随机产品接口
JSON 数据
```

它要解决的是：

- 一个后台管理多个站点的内容
- 用户自定义字段
- 外部页面通过一段 JS 取内容
- AI 批量生成内容
- 评论只是“内容类型”之一

不是：

- 只改评论列表样式
- 只给 24kvape 一个站用

## 1. 与现有系统的关系

现有系统已经有 60% 左右的底座：

| 需求 | 现状 |
| --- | --- |
| 内容类型 | 有 `content_types` |
| 内容字段 | 有 `content_fields`，含提交/读取/登录/AI 标记 |
| JSON 存储 | 有 `content_entries.data JSONB` |
| 审核 | 有 `draft/pending/published/rejected/archived` |
| 站点 | 有 `sites` / `site_channels` |
| 评论 | 有 `product_review` + `comments_{channel}` |
| 媒体 | 有 `media_files`，但没有文件夹 |
| AI | 有单条 AI 草稿，没有任务/工作流 |
| API | 有 `/public-api/content`，但没有嵌入 JS |
| API Key | 有站点级 Key |
| 多语言 | 有 `locale` |
| 定时/预览 | 已有 |

还缺：

| 需求 | 缺口 |
| --- | --- |
| 域名为核心的 ID | 现在是 `site_key`，不是 root domain |
| 字段读取登录 | 现在只有写入登录，读取没有登录标记 |
| 审核状态枚举 | 现在是 draft/pending/published；需求是 approved/pending/rejected |
| 数据来源 | 没有 workflow/user 字段 |
| 媒体文件夹 | `media_files` 是平铺 |
| 文本库 | 没有 |
| AI 工作流 | 没有任务、提示词模板、随机账号/媒体/时间 |
| 嵌入 JS | 没有 |
| 外部站点渲染 | 现在是 24kvape 自己的 React 组件 |
| Saleor 随机产品 | 没有 |
| 评论 JSON 化 | 评论仍在关系表 |

## 2. 关键判断：不要直接改评论，先抽内容层

建议顺序：

```text
1. 通用内容层（类型/字段/JSON/审核/域名 ID）
2. 内容管理后台（按《扩展信息》的导航）
3. 公共 API + 嵌入 JS
4. AI 工作流
5. Saleor 随机产品接口
6. 评论迁移/评论组件
```

评论不要先动。  
现有评论有：

- 评分
- 图片
- 审核
- 点赞
- 购买校验
- 统计
- 反垃圾/限频
- 旧数据

如果先把它塞进通用 JSON，很容易把评论功能做坏。

## 3. 目标数据模型

### 3.1 content_types

```sql
content_types (
  id UUID PK,
  key VARCHAR(64),              -- review / faq / guide
  name VARCHAR(255),
  site_key / domain,
  status VARCHAR(16),           -- enabled/disabled
  schema_version INTEGER,
  settings JSONB,
  date_created,
  date_updated,
  UNIQUE (domain, key)
)
```

> 注意：`审核状态 / 创建时间 / 数据来源` 属于**内容条目**，不属于类型。  
> 类型是 schema，条目才是数据。

### 3.2 content_fields

```sql
content_fields (
  id UUID PK,
  type_id UUID,
  key VARCHAR(64),
  name VARCHAR(255),
  field_type VARCHAR(32),
  position INTEGER,
  required BOOLEAN,

  submit_enabled BOOLEAN,
  submit_login_required BOOLEAN,

  read_enabled BOOLEAN,
  read_login_required BOOLEAN,

  ai_enabled BOOLEAN,
  options JSONB,
  validation JSONB,
  enabled BOOLEAN,
  UNIQUE (type_id, key)
)
```

字段类型：

```text
media        媒体
time         时间
data         数据/JSON
float        浮点数
text         单行文本
textarea     多行文本（转义）
source       源文（不转义，管理员/可信来源）
account      账号（文本库引用）
```

`source` 类型必须限制：

- 只允许管理员或白名单来源
- 前端渲染必须经过 sanitizer
- 不能等同于“任意 HTML/JS”

### 3.3 content_entries

```sql
content_entries (
  id UUID PK,
  type_id UUID,
  domain VARCHAR(255),
  channel_slug VARCHAR(128),
  product_slug VARCHAR(255),
  country_code VARCHAR(8),
  locale VARCHAR(8),

  content_key VARCHAR(512),    -- domain-channel-product-country
  status VARCHAR(16),          -- approved/pending/rejected
  source VARCHAR(16),          -- workflow/user

  data JSONB NOT NULL DEFAULT '{}',
  author_*,
  date_created,
  date_updated,
  published_at,
  UNIQUE (type_id, content_key)
)
```

ID 规范按文档：

```text
domain-channelSlug-productSlug-countryCode
```

例如：

```text
24kvape.com-pl-market-qqbang-2-pl
```

没有产品的内容：

```text
24kvape.com--guides--pl
```

需要明确：

- 文档前面写 `domain-channel-product`，后面写 `domain-channel-product-country`
- 建议统一为四段，国家码始终存在
- 空值用固定占位，不要用随机拼接

### 3.4 审核/来源

```text
status = approved / pending / rejected
source = workflow / user
```

保留现有：

```text
published / draft / archived
```

映射：

```text
published → approved
pending   → pending
rejected  → rejected
draft     → pending（或 draft，看后台筛选）
```

### 3.5 媒体库

```sql
content_media_folders (
  id UUID,
  domain,
  parent_id,
  name,
  key,
  position,
  enabled
)

content_media (
  id UUID,
  folder_id UUID,
  domain,
  url,
  storage_key,
  type,
  title,
  width,
  height,
  size,
  created_by,
  date_created
)
```

- 管理员可以建文件夹
- 文件夹用于固定素材、AI 随机媒体池
- 前台只读 URL，不暴露存储 key

### 3.6 文本库

```sql
content_texts (
  id UUID,
  domain,
  key VARCHAR(64),
  name,
  content TEXT,
  enabled,
  date_created
)
```

- 不入对象存储
- 不开放普通用户
- 管理员上传素材文本
- 用于 AI 的随机账号/随机短语

### 3.7 站点

```sql
content_sites (
  id UUID,
  domain VARCHAR(255) UNIQUE,
  name,
  status,
  settings JSONB,
  date_created
)
```

现有 `sites.key` 可继续保留，但新逻辑以 `domain` 为主键语义。

### 3.8 API Key

```sql
content_api_keys (
  id,
  domain,
  name,
  key_prefix,
  key_hash,
  scopes,
  type_keys,
  enabled,
  last_used_at
)
```

外部站点用：

```http
X-API-Key
```

浏览器内嵌不能放 API Key；浏览器走 OIDC token。

## 4. 公共 API

### 4.1 读

```http
GET /public-api/content/entries
  ?domain=24kvape.com
  &channel=pl-market
  &product=qqbang-2
  &country=pl
  &types=review,faq
  &lang=pl
```

返回：

```json
{
  "review": {
    "fields": [],
    "entries": []
  },
  "faq": {
    "fields": [],
    "entries": []
  }
}
```

字段返回规则：

- `read_enabled = false` 不返回
- `read_login_required = true` 时，未登录只返回字段定义，不返回值
- 不返回内部字段

### 4.2 写

```http
POST /public-api/content/entries/:type
Authorization: Bearer <OIDC token>
X-API-Key: <server-to-server key>
```

规则：

- `submit_enabled = false` 拒绝
- `submit_login_required = true` 必须有 OIDC
- 未知字段拒绝
- 类型/站点必须匹配
- 审核决定最终状态

### 4.3 嵌入 JS

```html
<script
  src="https://content.example.com/embed.js"
  data-domain="24kvape.com"
  data-channel="pl-market"
  data-product="qqbang-2"
  data-country="pl"
  data-language="pl"
  data-types="review,faq"
></script>
```

SDK 做：

1. 读 data 属性
2. 确认当前页面域名
3. 组装 content_key
4. 调 API
5. 渲染对应组件
6. 评论登录走 OIDC；未登录显示登录按钮

需要定：

- iframe 还是 Web Component
- 评论样式隔离
- 缓存策略
- SEO（JS 内容不被抓；重要内容应服务端输出 JSON-LD）

## 5. 后台结构

按《扩展信息》：

```text
内容管理
  内容列表
  内容类型
  内容字段

文件内容
  媒体库
  文本库

工作流
  AI 生成

系统配置
  用户信息
  站点列表
  对象储存
  OIDC
```

### 内容列表

列：

```text
序号
UUID
审核状态
类型名称
站点/域名
渠道
产品
语言
更新时间
来源
```

### 内容类型

```text
名称
标识
站点/域名
字段列表
```

字段列表从「内容字段」复用，不重复定义。

### 内容字段

按文档的三种标记：

```text
允许提交
  登录验证
允许获取
  登录验证
AI 生成
```

再加上：

```text
必填
排序
启用
选项
校验
```

## 6. AI 工作流

数据结构：

```sql
content_ai_tasks (
  id,
  domain,
  type_id,
  name,
  prompt_template,
  field_prompts JSONB,
  account_text_ids JSONB,
  media_folder_id UUID,
  time_random_min_seconds,
  time_random_max_seconds,
  api_url,
  api_key_encrypted,
  schedule,
  enabled,
  last_run_at,
  created_by
)
```

流程：

```text
选择内容类型
→ 找出 ai_enabled 字段
→ 为每个字段生成提示词输入框
→ 账号字段从文本库随机
→ 媒体字段从指定文件夹随机
→ 时间字段随机减 N 时 N 分 N 秒
→ 替换 {{title}} {{des}} {{language}}
→ 调 AI
→ 写 pending 条目
```

注意：

- API 密码加密存储
- 任务要支持 dry-run
- 失败重试/日志
- 批量生成要限速
- 生成内容必须 `pending` 审核

## 7. Saleor 随机产品接口

```http
POST /api/public/random-products
X-Internal-Key: ...
{
  "count": 10,
  "domain": "24kvape.com"
}
```

返回：

```json
[
  {
    "id": "24kvape.com-pl-market-qqbang-2",
    "domain": "24kvape.com",
    "channel": "pl-market",
    "product": "qqbang-2",
    "specifications": {},
    "language": "pl"
  }
]
```

规则：

- 随机渠道 + 随机产品
- N 有上限
- 只返回上架/可见产品
- 内部接口要鉴权，不能公开
- 结果缓存

## 8. JSON 存储建议

你说得对：**通用内容用 JSONB**。

但评论建议混合：

```text
通用内容（FAQ/指南/规格/文章）→ data JSONB
评论 → 继续 comments_{channel}，通过 review 类型适配
```

原因：

- 评论有评分统计、点赞、审核、购买校验
- 关系表查询/索引更直接
- 迁移风险高

如果一定要全部 JSON：

```text
data JSONB
  + GIN 索引
  + 生成列 rating
  + 生成列 product_id
  + 生成列 status
```

分两步：

1. 新评论写 JSONB
2. 旧评论后台迁移 + 双读

## 9. 实施阶段

### Phase 1：数据模型（2–3 天）

- domain / content_key
- read_login_required
- status/source
- media folders
- text library
- AI tasks 表
- JSONB 索引

### Phase 2：后台（3–4 天）

- 导航重构
- 内容列表/类型/字段
- 媒体库文件夹
- 文本库
- 用户/站点/存储/OIDC

### Phase 3：API + 嵌入 JS（3–5 天）

- `/content/entries`
- CORS/域名校验
- API Key / OIDC
- embed.js
- 评论组件/登录

### Phase 4：AI 工作流（2–3 天）

- 任务 CRUD
- 随机账号/媒体/时间
- 提示词模板
- 定时执行
- dry-run

### Phase 5：Saleor 随机产品（1–2 天）

- 内部接口
- 随机渠道/产品
- 鉴权/缓存

### Phase 6：评论迁移（可选，2–4 天）

- 旧评论 → JSON
- 兼容双读
- 回滚方案

整体约 **2–3 周**，不含视觉和完整权限系统。

## 10. 必须先确认的 10 个问题

1. 评论还是独立 UI，还是完全变成内容类型？
2. 读取登录：用 OIDC token，还是 API Key？
3. 外部站点嵌入：iframe / Web Component / 纯 JS？
4. ID 是否统一为 `domain-channel-product-country`？
5. 类型是每个域名独立，还是全站共享？
6. `data` 字段类型到底指 JSON 还是日期？
7. `源文（代码不转义）` 是否只允许管理员？
8. 审核状态是否替换现有 published/draft？
9. 评论是否必须 JSON 化，还是混合？
10. AI 任务 API 密码存哪里、谁能看？

## 11. 建议

不要一次性重写。

先做：

```text
通用内容模型
+ 后台导航
+ 公共 API
+ 嵌入 JS
```

评论先保留现有实现，通过 `review` 类型对外暴露。  
等内容层稳定后，再决定评论是否迁移 JSON。

这样：

- 现有评论不坏
- 新通用内容能上线
- 外部站点能嵌入
- AI/工作流后补
