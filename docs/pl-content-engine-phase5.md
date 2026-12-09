# pl 内容引擎 · Phase 5 定制方案

> 对方文档能力清单 + 现有 `saleor/pl` 底座。  
> **硬约束（不做）**：新建独立内容服务 · 自有站全面改插 JS · 复合字符串当主键 · AI 直接 published。

---

## 0. 结论

在现有 `pl`（Directus 扩展 + `/public-api/content`）上补 **Phase 5**：素材库（文本库 / 媒体文件夹）+ 可配置 AI 工作流 + 产品抽样 API。  
自有站继续走 **Next SSR + content slots**；复合 ID 只作产品抽样接口的**响应别名**；AI 产出一律 **draft → 人工审核 → published**。

```text
对方菜单                →  落点
─────────────────────────────────────────
扩展信息/内容类型字段列表 → 已有 content_*（微调字段类型映射）
文件内容/媒体库           → media_files + 文件夹
文件内容/文本库           → 新建 content_text_assets（纯 DB）
工作流/AI生成             → 新建 content_ai_jobs（复用 ai.js）
系统配置/站点/OIDC/对象存储 → 已有 sites / Logto / MEDIA_STORAGE
Saleor 随机产品           → pl 上 /public-api/content/products/sample
页面插 JS 拉内容          → 仅外部站可选 widget；自有站不用
```

---

## 1. 硬约束怎么落地

| 不做 | 替代做法 |
| --- | --- |
| 新建独立内容服务 | 全部加在 `pl/extensions/...` + `database/migrate-*.sql` |
| 自有站全面插 JS | 24kvape / websiteNN 继续 `fetchContentSlots` + SSR 组件 |
| 复合字符串当主键 | 库内主键仍是 UUID；查询用 `site + channel + productSku + locale` |
| AI 直接 published | 工作流只写 `status=draft`（或 `pending`），发布必须人工/审核接口 |

可选兼容（不替代主路径）：

- **外部/静态页**：扩展现有 `widget.js` → 内容 widget（`data-types` / `data-product` / `data-channel`），与自有站并行，不替换 slots。
- **产品抽样响应里的 `id`**：可返回 `domain-channel-productSlug` 字符串，**仅作展示/对接别名**，不入库当 PK。

---

## 2. 字段与类型：映射，不重建

对方字段类型 → 现有 `FIELD_TYPES`（缺的才加）：

| 对方 | pl | 说明 |
| --- | --- | --- |
| 单行文本 | `text` | 已有 |
| 多行文本（转义） | `textarea` | 已有；前台默认转义 |
| 源文（不转义） | `textarea` + `options.raw=true` 或新类型 `raw` | 建议 options，少改枚举 |
| 浮点数 | `number` | 已有 |
| 时间 | `datetime` | 已有 |
| 媒体 | `media` / `media_list` | 已有 |
| 数据 | `json`（新增）或 `textarea` 存 JSON | 建议加 `json` |
| 账号 | `account`（新增） | AI 时从文本库抽样；展示当用户名 |

能力标记已对齐，不动语义：

- `submit_enabled` / `login_required`（提交）
- `read_enabled` / 读侧登录若需要可加 `read_login_required`（本期可暂缓）
- `ai_enabled`

系统字段（对方文档）→ 现有列：

| 对方 | 落点 |
| --- | --- |
| ID | `content_entries.id`（UUID） |
| 网站 | `site_key` → `sites.domain` 展示根域名 |
| 审核 | `status`：`published` / `pending` / `rejected`（+ 已有 draft/scheduled） |
| 创建/更新时间 | `date_created` / `date_updated` |
| 数据来源 | 扩展 `author_kind`：`user` \| `workflow` \| `admin` \| `api` |

内容列表后台继续用模型编辑器 / Directus：序号、UUID、审核、类型名、更新时间——已够用。

---

## 3. 素材库（对方「文件内容」）

### 3.1 媒体库：加文件夹

现状：`media_files` 扁平列表 + `/content/admin/media`。

改动：

```sql
ALTER TABLE media_files
  ADD COLUMN IF NOT EXISTS folder VARCHAR(255) NOT NULL DEFAULT '/',
  ADD COLUMN IF NOT EXISTS site_key VARCHAR(64);

CREATE INDEX IF NOT EXISTS media_files_folder_idx
  ON media_files (site_key, folder, date_created DESC);
```

- 管理端：建文件夹、上传到指定 folder、按 folder 浏览。
- AI 工作流：`media` 字段配置 `options.ai.folder = '/avatars/jp'` → 从该文件夹随机抽 URL。
- 文件仍走现有对象存储（`MEDIA_STORAGE` / CDN），文件夹只是逻辑分组。

### 3.2 文本库：新建（纯 DB）

```sql
CREATE TABLE IF NOT EXISTS content_text_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_key VARCHAR(64) REFERENCES sites(key) ON DELETE CASCADE,
  folder VARCHAR(255) NOT NULL DEFAULT '/',  -- 如 /accounts/en
  title VARCHAR(255),
  body TEXT NOT NULL,                        -- 可多行；一行一个账号名也可
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  date_created TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

规则：

- **不进对象存储**；不进公开 `/content/*` 读接口。
- 仅 Directus 管理员 + 内部 AI 工作流可读。
- 「账号」字段抽样：指定 folder → 随机取一行 / 一段 `body`。

---

## 4. AI 工作流（对方「工作流 / AI生成」）

### 4.1 模型

```sql
CREATE TABLE IF NOT EXISTS content_ai_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_key VARCHAR(64) NOT NULL REFERENCES sites(key) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type_id UUID NOT NULL REFERENCES content_types(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  -- 每字段提示词 / 抽样规则
  -- { "title": { "prompt": "..." }, "author": { "textFolder": "/accounts/en" },
  --   "cover": { "mediaFolder": "/covers" },
  --   "published_at": { "jitter": { "minSec": 3600, "maxSec": 86400 } } }
  field_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- 产品数据来源
  product_source JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- { "mode": "sample_api", "count": 5, "apiKeyId": "..." }
  -- 或 { "mode": "fixed", "skus": ["..."] }
  schedule_cron VARCHAR(64),                 -- 可选；空 = 仅手工跑
  last_run_at TIMESTAMPTZ,
  last_error TEXT,
  date_created TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

后台「AI 生成」页：

1. 选站点 + 内容类型 + 任务名  
2. 列出该类型所有 `ai_enabled` 字段 → 各给一个提示词框  
3. 特殊字段 UI：  
   - `account` → 选文本库 folder  
   - `media` / `media_list` → 选媒体 folder  
   - `datetime` → 抖动区间（当前时间减去 `[minSec, maxSec]` 随机）  
4. 配置产品抽样：条数 N、渠道范围（启用渠道）、接口密钥（复用 `content_api_keys`）  
5. 可选 cron；保存后启用  

### 4.2 执行流水线（单次跑一个产品上下文）

```text
1. 取产品上下文（见 §5 sample）
2. 对每个 ai_enabled 字段：
   - account/media/datetime：按规则本地填好，不调 AI
   - 文本类：用 field_config.prompt，先替换标签再调 AI
3. 组装 data → validateSubmission
4. INSERT content_entries status='draft', author_kind='workflow'
5. 绝不自动 published
```

提示词标签（先替换再请求 AI）：

| 标签 | 来源 |
| --- | --- |
| `{{title}}` / `{{name}}` | 产品名 |
| `{{des}}` / `{{description}}` | 产品描述（同步字段，缺则空） |
| `{{language}}` / `{{lang}}` | 任务/渠道语言 |
| `{{sku}}` | SKU |
| `{{channel}}` | 渠道 slug |
| `{{domain}}` | `sites.domain` |
| `{{specs}}` | Specifications JSON 字符串 |

复用：`ai.js` 的 HTTP 调用、`ai-content.js` 的 JSON 解析与字段校验、评论侧 `ai-tasks` 的定时调度模式。

### 4.3 与现有「AI 草稿」关系

| | 现有 `POST /content/admin/ai-draft` | Phase 5 工作流 |
| --- | --- | --- |
| 触发 | 管理员点一次 | 手工跑 / cron / 调 sample |
| 范围 | 单条、当前上下文 | 批量 N 条产品 |
| 字段提示词 | 共用一段 extra prompt | **每字段独立** |
| 账号/图/时间 | 无 | 文本库 / 媒体夹 / 抖动 |
| 写入 | 可选；倾向返回草稿 JSON | 固定写入 draft 条目 |

两者并存：点按钮仍方便运营试一条；工作流负责批量。

---

## 5. 产品抽样 API（对方「Saleor 开放接口」）

**放在 pl，不改 Saleor Core。** 数据来自已有 `saleor-sync` 的 `channels` + `products`（需补规格等字段见下）。

```http
GET /public-api/content/products/sample?site=24kvape&n=5
Authorization: Bearer <content_api_key>   # 或 X-Api-Key
```

逻辑：

1. `site` → `site_channels` 得到启用渠道  
2. 随机选渠道（可加权 / 均匀）  
3. 该渠道已同步产品中随机抽，凑满 N（跨渠道也行，按配置）  
4. 返回：

```json
[
  {
    "id": "24kvape.com-jp-market-bang-001",
    "entryKey": {
      "site": "24kvape",
      "channel": "jp-market",
      "productSku": "bang-001",
      "locale": "ja"
    },
    "domain": "24kvape.com",
    "Specifications": { },
    "language": "Japanese"
  }
]
```

说明：

- `id`：**别名字符串**，满足对方「ID 规范」对接；入库与查询仍用 `entryKey`。  
- `language`：由渠道 → `channel-lang` / 市场语言表映射，不要写死「英文」。  
- `Specifications`：同步时写入 `products.specs JSONB`（Saleor attributes 摘要）；没有则 `{}`。

同步补强（`saleor-sync.js`）：

- 已有：`name` / `thumbnail`  
- 新增：`description`（短）、`specs`（规格 JSON）、可选 `slug`（若目前只用 sku）

鉴权：复用 `content_api_keys`，scope 加 `products:sample`。对方文档的「数据接口 + 接口密码」= 此 API + key，**不必另造一套密码字段**（可在 job 的 `product_source` 里引用 key id）。

---

## 6. 读内容 / 前台接入（替代「插 JS 主路径」）

### 6.1 自有站（唯一推荐）

保持现状并小幅增强：

```http
GET /content/slots?site=…&scope=product&productSku=…
GET /content/:typeKey?site=…&channel=…&productSku=…&locale=…
```

Next 服务端拉数 → HTML 带正文（SEO）。  
**不**为了对齐文档改成客户端插脚本。

若对方坚持「信息 ID」调试：服务端可把 `entryKey` 编成别名做日志，但请求参数仍是拆开的字段。

### 6.2 外部站（可选，Phase 5b）

扩展 `widget.js`（或 `content-widget.js`）：

```html
<script
  src="https://review.example.com/public-api/content-widget.js"
  data-site="24kvape"
  data-channel="jp-market"
  data-product="bang-001"
  data-locale="ja"
  data-types="faq,spec,tutorial"
></script>
<div data-content-root></div>
```

- 只服务「管不了 SSR 的页面」  
- 与自有站 slots **并行**，不互相替换  
- 内部仍调同一套 `/content/*`，不引入复合主键

---

## 7. 后台信息架构（对齐对方菜单）

在现有 Directus 模块栏收敛分组（名称可中英）：

```text
内容
  ├─ 内容模型      （已有：类型 / 字段 / 内容位）
  ├─ 内容条目      （已有：列表 + 审核）
  ├─ 媒体库        （增强：文件夹）
  ├─ 文本库        （新建）
  └─ AI 工作流     （新建：任务配置 + 运行日志）
系统
  ├─ 站点 / 渠道映射 （已有 sites）
  ├─ 对象存储 / CDN  （env，文档化即可）
  └─ OIDC / API Keys （已有）
```

不必按对方文档再拆一个「扩展信息」顶层——那就是内容模型。

---

## 8. 分阶段与验收

### Phase 5a — 素材 + 字段（约 3–5 人日）

- [ ] `media_files.folder` + 管理 UI  
- [ ] `content_text_assets` + 管理 UI（仅管理员）  
- [ ] 字段映射：`account`、`json`、`options.raw`；`author_kind` 含 `workflow`  
- [ ] 验收：文件夹上传图；文本库录入账号行；条目来源可筛 workflow

### Phase 5b — 产品抽样（约 2–3 人日）

- [ ] products 补 `specs` / `description` 同步  
- [ ] `GET /content/products/sample` + API key scope  
- [ ] 响应含别名 `id` + 结构化 `entryKey`  
- [ ] 验收：连续请求渠道/SKU 有随机性；无 key 403

### Phase 5c — AI 工作流（约 5–8 人日）

- [ ] `content_ai_jobs` + 后台配置页（每字段提示词 / 抽样 / cron）  
- [ ] 执行器：标签替换 → 特殊字段本地填 → AI → 校验 → **只写 draft**  
- [ ] 手工「立即运行」+ 可选 cron（复用现有定时钩子风格）  
- [ ] 验收：批量 5 条均为 draft；账号来自文本库；时间有抖动；提示词标签被替换；无自动上架

### Phase 5d — 外部 widget（可选，约 2–3 人日）

- [ ] `content-widget.js`  
- [ ] 验收：静态 HTML 可渲染 faq；自有站行为不变

---

## 9. 风险

| 风险 | 处理 |
| --- | --- |
| 工作流刷爆 AI / 写出垃圾内容 | 默认 `enabled=false`；日限额；只 draft |
| 文本库被公开 API 读走 | 无公开路由；仅 admin + job 进程内读 |
| 产品抽样把未上架 SKU 抽出 | 同步范围 = 已发布渠道 listing；或 job 内过滤 |
| 对方仍要复合 ID 查内容 | 提供可选解析：`parseAlias(id) → entryKey`，再走原查询；**别名不落库** |
| 与评论 AI 抢配置 | 评论继续用 `app_settings`；内容工作流用 job 级配置 + 共用 `ai_api_*` |

---

## 10. 需要对方/业务确认的点

1. 第一批要跑的内容类型（faq / 教程 / 假评论文案？）和语言。  
2. 文本库按站隔离还是全局共享 folder。  
3. 产品抽样 N 的上限、是否允许跨渠道混抽。  
4. Specifications 需要哪些 Saleor attribute 名。  
5. 外部 widget 要不要做；若所有消费方都是自有 Next 站，**5d 可砍**。

---

## 11. 一句话对齐对方文档

> 你要的「类型/字段/审核/媒体/文本/按字段 AI/定时/产品随机 JSON」都做；  
> 底座用现成 pl；自有站继续 SSR slots；  
> `域名-渠道-产品` 只出现在抽样 API 的别名里；  
> AI 永远先 draft 再人工发布。

---

## 12. 实施进度（已落代码）

### 已完成

- `content-schema`：`account` / `json` 字段类型；`AUTHOR_KINDS` 含 `workflow`
- `content-bootstrap` + `migrate-content-engine.sql` + `init.sql`：媒体 `folder`/`site_key`、`content_text_assets`、`content_ai_jobs`、products.`description`/`specs`
- `content-assets.js`：文本库 CRUD、媒体文件夹、账号/媒体随机、时间抖动
- `content-products.js`：`GET /content/products/sample`（别名 id + entryKey）
- `content-ai-jobs.js`：任务 CRUD、标签替换、特殊字段、批量写 draft、简易 cron
- `saleor-sync.js`：同步 description + attributes→specs
- `content.js`：admin texts / ai-jobs / media folder；products/sample；API Key scope `products:sample`
- `hooks`：每分钟跑 due AI jobs
- 内容模型页：媒体库文件夹、文本库、AI 工作流配置/立即运行
- 扩展 `npm run build` 通过；纯函数冒烟测试通过

### 部署后建议验收

1. 重启 pl / 跑一遍 bootstrap（或执行 migrate SQL）
2. 内容模型 → 文本库建 `/accounts` → 媒体库建 `/covers` 上传图
3. 新建 AI 工作流（非 product_review）→ 立即运行 → 内容条目里应出现 draft
4. 建 API Key（scope=`products:sample`）调 `/public-api/content/products/sample?site=24kvape&n=3`
5. 自有站 slots / SSR 路径不变
