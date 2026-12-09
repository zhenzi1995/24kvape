# Phase 5 代码复查与修复记录

## 已修

### 1. AI 空草稿

- 内容类型没有任何 `ai_enabled` 字段时，运行直接返回 400
- 生成后 `data` 为空时，不写库，返回 422
- 避免「created: 1, data: {}」

### 2. 产品抽样 domain

- 站点 `sites.domain` 为空时，使用 `SITE_DOMAIN`
- 两处都没有时返回 409，不再生成 `xxx.local`
- `ensureContentSchema` 时会把 `SITE_DOMAIN` 回填到空 domain
- 抽样响应支持 `seed`，同 seed 结果可复现

### 3. 产品抽样去重/过滤

- 只使用 `saleor_skus_by_channel` 的渠道 SKU
- 不再用全量 products 给每个渠道兜底
- 按 `channel + sku` 去重
- 只返回 `products` 表里真实存在的 SKU

### 4. cron

- 支持完整五段：`分 时 日 月 周`
- 支持 `*`、列表、range、步长
- 日/周同时受限按标准 cron OR 语义
- 保留旧的两段配置兼容

### 5. AI 日限额 + 运行记录

- `content_ai_jobs.daily_limit`，默认 50
- 新建 `content_ai_runs`
  - running / done / partial / failed
  - created / failed / error / started_at / finished_at
- 超过当日上限返回 429
- 运行失败写 run 记录
- 后台任务表单增加「每日上限」

### 6. 自有站 SSR

- 新增 `fetchServerContentSections`
- PDP：
  - `ProductDetailLoader` 服务端预取 slots + entries
  - 通过 `ProductDetailClient` → `ProductDetailView` → `ProductContentSections`
  - `ContentSections` 支持 `initialSections`，不再首屏客户端拉取
- 首页：服务端预取 global slots
- 分类页：服务端预取 category slots
- 预览页：服务端预取 token 内容
- 客户端保留 fallback：没有 initialSections 才自己 fetch

实测：

```text
PDP HTML 包含「测试内容 / 测试文章」
首页 HTML 包含「Home CMS / CMS automatic author」
```

## 验证

```text
Directus extension build   ✅
24kvape tsc                ✅
24kvape next build         ✅
seeded sample 两次一致      ✅
无 AI 字段 job 运行 400      ✅
PDP/首页 HTML 有内容         ✅
```

## 仍未完成

这些是客户文档的核心项，不在本次修复范围：

- 评论完全 JSON 化，评论作为普通内容类型
- 类型/字段全局共享（当前仍带 site_key 作用域）
- `read_login_required` / 登录获取 / 已购买状态
- AI 每字段提示词 UI（当前仍是字段配置 JSON）
- AI 凭据 job 级隔离（当前用系统 AI 配置）
- `parseProductAliasId` 对带 `-` 域名的解析
- 产品抽样按上架/库存过滤（当前只能依赖 saleor-sync 的 SKU 缓存）
- 外部 content widget

## 结论

Phase 5 的 P0 问题已修，SSR 已补。

但客户《扩展信息》中的「评论 JSON 化 / 全局字段 / 读取登录 / JS 嵌入」仍需 Phase 6。
