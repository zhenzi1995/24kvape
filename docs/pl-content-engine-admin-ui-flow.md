# Directus 后台界面操作流程（内容引擎）

对应后台：`http://localhost:8055`（评论系统管理后台）。  
左边菜单怎么点、每一步填什么、和前台怎么对上。

正式需求见：[pl-content-engine-requirements.md](./pl-content-engine-requirements.md)（Saleor 类比：类型 / 字段 / 列表，不绑站渠）。

---

## 整条页面链路（先看这个）

```text
后台建模 / 写内容
  站点列表 → 渠道表有 slug → 类型/字段 → 内容位 → 内容列表 published
                         ↓
前台 URL（例 /jp/products/bang-xxx）
  Next 解析：site=24kvape，channel=jp-market，productSku=bang-xxx
                         ↓
  SSR：Node 直连 COMMENTS_API_URL（服务端，浏览器看不见）
  交互：浏览器只打同域 /api/pl/* 、/api/pl-file/* → Node 再转发 pl
                         ↓
  pl 按 site / channel / sku 过滤返回（不做站点↔渠道白名单二次判断）
```

### 对方口径（Saleor 类比 · 以 YAML 为准）

把内容引擎想成 Saleor 目录，而不是「按站/按渠道各建一套模型」：

| Saleor | 内容引擎 | 绑不绑站/渠道 |
| --- | --- | --- |
| 产品类型（先建类型） | **内容类型**（key / name / 审核等元数据） | **不绑** |
| 产品属性（可组装字段） | **内容字段**（账号、正文、媒体…挂到类型上） | **不绑** |
| 产品列表（一条条实例） | **内容列表**（按类型 key 提交的 JSON 条目） | 类型定义不绑；条目上的站/渠只是可选过滤维，不是建模前提 |

YAML 里两层含义：

1. **类型自带必要元数据**（不必当「字段」再组装一遍）：ID、Key、name、Domain（初始空，用来收集来源域名）、审核、创建/更新时间。  
2. **再给类型组装业务字段**：  
   - 评论（key 如 `pinglun` / `product_review`）：账号、头像、昵称、正文、媒体  
   - 产品摘要：产品 slug、AI 评论摘要（提示词 + 定时 + 接口配置）

读写示意（对方原稿）：

```text
POST /api/neirong   key=pinglun   body=字段 JSON
GET  …              按类型 key（+ 可选产品等条件）取列表
```

和「评论运营」旧菜单的关系：旧菜单是历史自动评论等能力；**日常内容以内容类型 / 字段 / 列表为准**，不必再按站、按渠道复制一套类型。

---

要点：

| 点 | 做法 |
| --- | --- |
| 类型 / 字段 | 全局一份，**不绑定**网站、渠道（同 Saleor 类型/属性） |
| 内容列表 | 实例数据；站/渠若出现，只作查询过滤，不是建类型的前提 |
| 站 / 市场从哪来 | 前台 URL 解析后当查询条件带上，不是每个渠道写一套 env |
| 渠道合法吗 | **不校验**站点↔渠道白名单 |
| 浏览器与三方 | 动态站只打同域 `/api/pl`、`/api/pl-file` |
| 主键 | 条目用 UUID（或序列 ID）；复合串最多当别名 |

**不要搞反**：先在「内容列表」狂加、类型字段还没定，前台渲染会缺字段或对不上。

---

## 菜单对照

| 分组 | 菜单 | 干什么 |
| --- | --- | --- |
| 扩展信息 | **内容列表** | 实例主数据（FAQ / 评论 JSON / 摘要等） |
| 扩展信息 | 内容类型 / 内容字段 | 全局蓝图（不绑站渠）；或走「AI生成」一站式 |
| 文件内容 | 媒体库 / 文本库 | AI 抽图、账号名文本池 |
| 工作流 | **内容模型** | 只建类型 + 组装字段（条目请去内容列表） |
| 文件内容 | **媒体库** | 腾讯云 COS；默认文件夹 `Media` |
| 文件内容 | **文本库** | 纯数据库存正文；标题用人话，不露 ID |
| 系统配置 | OIDC | Logto |

**已隐藏**：站点列表、渠道、评论运营整组、站点渠道、内容位等。  
内容列表 / 类型 / 字段表单不露 UUID、不绑站渠；类型只填 Key+名称；字段用下拉选「内容类型」名称。

---

## 总流程（后台六步）

```text
① 站点列表          建站点 key = 前台站（24kvape）
       ↓
② 渠道表有 slug     Saleor 同步即可；不必维护站点↔渠道白名单
       ↓
③ 内容类型 + 字段   全局一份（FAQ / product_review …）
       ↓
④ 内容位            某站产品页挂哪些类型、顺序
       ↓
⑤ 内容列表          写条目：站点 + 渠道 + 产品 + data + published
       ↓
⑥ 前台验看          URL 打开产品页；Network 确认走 /api/pl
```

---

## 步骤 ① 系统配置 → 站点列表

1. 打开 **站点列表**
2. 确认有一行：
   - `key` = `24kvape`（= 前台 `BRAND.slug` / `NEXT_PUBLIC_CONTENT_SITE`）
   - `name`、可选 `domain`
   - `enabled` = 开
3. **新开一个前台站** → 这里**再加一行**新 key，不是改渠道

和 env 的关系：

- 前台一个站 → 这里一个 `key`
- **不是**每个渠道建一个站点

---

## 步骤 ② 渠道（不再强制挂站点）

1. **评论运营 → 渠道**：建/同步一条渠道时，**Slug 必填**（图一红框，如 `hub-market` / `jp-market`）——这是渠道表主键业务标识，不能空  
2. **`site_channels` 可选**：bootstrap 可能仍会映射；**内容 API 不再校验**「渠道是否属于该站点」  

**加新渠道**：Saleor 有渠道 → pl **渠道**表有必填 slug → 前台 markets / URL 能进该市场即可。

注意别和 **内容列表** 搞混：

| 在哪 | 「渠道」字段 | 能否空 |
| --- | --- | --- |
| **渠道** 菜单（图一） | 渠道自己的 `slug` | **不能空**（必填） |
| **内容列表** 一行 | 条目上的 `channel_slug` | **可以空** = 这条内容不限市场，各 channel 都能匹配到 |

---

## 步骤 ③ 定类型 / 字段（推荐「AI生成」）

1. **工作流 → AI生成**
2. 顶部选站点 `24kvape`（只影响内容位/条目预览；**类型本身全局**）
3. **内容类型**：`product_review`、`test_article`、自建 `faq`…
4. **内容字段**：`title` / `body` / `rating`…  
   - 允许提交 / 允许读取  
   - 提交需登录 / **读取需登录**  
   - 允许 AI 生成  

注意：类型/字段全站共用；`product_review` 内置不要删。

---

## 步骤 ④ 内容位（产品页挂什么）

在 **AI生成** 里配：

| 字段 | 填法 |
| --- | --- |
| 站点 | `24kvape` |
| scope | `product` / `category` / `global` |
| 类型 | `test_article` / `faq` 等 |
| label | 前台标题，如「测试内容」 |
| position | 越小越靠前 |

`product_review` 常已挂好；前台评论区用独立组件，**不**靠这个 Tab 渲染评论列表。

---

## 步骤 ⑤ 扩展信息 → 内容列表

点右上角 **+** 新建，或点开已有行。

| 列 | 怎么填 | 例子 |
| --- | --- | --- |
| 站点 Key | 前台站 | `24kvape` |
| 渠道 Slug | 只给某市场看就填（须是渠道表里已有 slug）；**整站共用可留空** | `jp-market` 或空 |
| 产品 SKU | **产品 URL slug** | `bang-blaze-starry` |
| 内容类型 ID | 选类型 | UUID / key |
| 状态 | 前台只吃 `published` | `published` / `draft` / `pending` |
| 语言 | 可选 | `ja` / `en` |
| 内容 JSON (`data`) | 按字段 key | `{"title":"…","body":"…"}` |

### 三种常见条目

**A. 普通内容（FAQ / 测试文）**  
类型 + 站点 + 产品 + 渠道（或空）+ `published` + data  
→ `http://localhost:3000/jp/products/bang-blaze-starry`

**B. 评论**  
类型 `product_review`，data 如 `{"rating":9,"content":"…","media":[]}`；`pending` 或 `published`  
→ 前台评论区；用户提交也进**内容列表**（不是只进旧「评论」菜单）

**C. AI 草稿**  
AI生成跑任务 → 列表出现 `draft` → 改成 `published` 才上前台

---

## 步骤 ⑥ 和前台怎么对上号

```text
内容列表一行
  site_key      →  BRAND.slug / NEXT_PUBLIC_CONTENT_SITE
  channel_slug  →  URL 市场 /jp → jp-market（查询条件，非 env 硬编码）
  product_sku   →  /products/<这一段>
  status        →  必须 published
  data          →  按类型字段渲染
```

前台请求形态（动态站）：

```text
浏览器  →  https://本站/api/pl/content/...
        →  https://本站/api/pl/comments/...
        →  https://本站/api/pl-file/assets/...   （Directus 图）
Node    →  COMMENTS_API_URL（如 http://localhost:8055/public-api）
```

DevTools **不应**出现 `8055` / `review.*`（除非静态站仍配了 `NEXT_PUBLIC_*` 回退）。

多渠道：同站多行不同 `channel_slug`，或渠道留空共用。  
**不要**为每个渠道建站点；**不要**靠 `site_channels` 拦请求。

---

## 日常最小路径

### 只上一条产品说明/FAQ

1. **AI生成** → 类型字段 + 内容位  
2. **内容列表** → + → 站点/渠道/产品/data → **published**  
3. 打开对应产品页；Network 看 `/api/pl/content/...`

### 只测评论

1. 前台登录（OIDC）  
2. 产品页发评论（请求应是 `/api/pl/content/product_review/entries`）  
3. **内容列表** 筛 `product_review`  
4. `pending` → `published`

### 新开一个国家渠道

1. Saleor + **渠道** 表有新 slug  
2. 前台 markets / URL 能解析到 channel  
3. 内容列表写新 `channel_slug`（或旧条目渠道留空）  
4. **不必**改 `site_channels` / 渠道 env 白名单  

### 新开一个网站

1. **站点列表** 加新 `key`  
2. 新前台 `brand.ts` / `CONTENT_SITE` 对齐  
3. 类型字段不用重建；内容位/条目按新站再挂  
4. 该站同样走同域 `/api/pl`；只配服务端 `COMMENTS_API_URL`  

---

## 别和这些菜单搞混

| 菜单 | 别当成 |
| --- | --- |
| 评论运营 → 评论 | Phase 6 主数据在 **内容列表**；旧表是过渡/双写 |
| 内容类型 ID（UUID） | 记类型用 key（`product_review`） |
| 站点 Key vs 渠道Slug | 站=网站；渠道=市场 |
| 渠道表 Slug vs 内容列表渠道 | 前者建渠道时**必填**；后者条目上可空=不限市场 |
| `站点渠道` | 可选映射，**不是**接口准入白名单 |

---

## 建议点一遍

1. 内容列表任意一行 `24kvape` + 产品 slug → 看 `data` / `status`  
2. 浏览器开该产品页 → 内容/评论对得上  
3. Network：同域 `/api/pl/...`，无三方 pl 域名  
4. **AI生成** → 内容位是否挂好  
5. **站点列表** → 只有站维度；渠道在「渠道」表，不必再绑白名单  

整条界面流程：**站点 → 类型字段 → 内容位 → 内容列表 published → 前台 URL 解析 site/channel → 同域 `/api/pl` 读（无白名单二次判断、不暴露三方域名）。**
