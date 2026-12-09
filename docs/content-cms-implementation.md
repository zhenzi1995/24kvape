# 内容 CMS 1–6 实施记录

## 已完成

### 1. 作者 / 发布时间自动

- `content_entries` 新增 `author_kind`、`author_admin_id`、`published_at`、`publish_at`
- Directus `content_entries.items.create` / `.update` action 自动补作者
- 状态变 `published` 自动写 `published_at`
- 后台表格显示作者、发布时间、计划发布时间
- API 返回 `author.kind`、`published_at`、`publish_at`

### 2. 媒体库

- `GET /public-api/content/admin/media` 列出现有 `media_files`
- `POST /public-api/content/admin/media` 管理员上传图片
- 后台 `media` / `media_list` 字段支持：
  - 手填 URL
  - 打开媒体库选择
  - 上传后选择
- 仍复用现有 `media_files` + COS/CDN

### 3. 分类树 + 标签库

- 新表 `content_categories`、`content_tags`（按 site 隔离）
- 后台内容模型页增加分类树/标签库管理
- 新字段类型：
  - `category`：单选分类，存 slug
  - `tags`：多选标签，存 slug 数组
- API 提交时校验分类/标签必须存在且启用
- 防分类环（后台保存校验）
- `GET /public-api/content/taxonomy?site=&kind=category|tag`

### 4. 定时发布 + 预览

- 状态增加 `scheduled`
- 每分钟任务把到点内容改成 `published`，写 `published_at`
- 公开 API 兜底：到点的 scheduled 也可读
- 后台条目表单可填计划发布时间
- HMAC 预览 token，1 小时过期
- 预览页：`/[market]/preview/content?token=...`，`noindex,nofollow`
- 后台条目行预览按钮

### 5. 首页 / 分类页内容位

- `content_slots` 支持 `global` / `category` / `product`
- 前端抽出通用 `<ContentSections>`
- 首页接 global slots
- 分类页接 category slots（target=分类 slug）
- 通用内容读接口支持 `siteWide=1`，首页/分类页只取站点级内容

### 6. 第三方 API Key

- 新表 `content_api_keys`
- `ck_live_...` 只存 SHA-256 + 前缀
- 后台内容模型页「第三方 API Keys」创建/停用/删除
- 请求头 `X-API-Key`
- 校验：
  - site
  - scope `content:write`
  - type_keys 白名单（空=不允许写）
  - 含 `login_required` 字段的类型不能用 Key
- 作者写 `author.kind=api`，`author_name=Key 名称`
- 更新 `last_used_at`
- API Key 提交内容已实测 201

## 新增环境变量（pl）

```env
# 预览页前台地址
CONTENT_PREVIEW_BASE_URL=http://localhost:3000
# 可选；不填用 Directus SECRET
# CONTENT_PREVIEW_SECRET=
```

`docker-compose.yml` 已透传这两个变量。

## 验证

```bash
# 自动作者/发布时间
curl -s http://localhost:8055/items/content_entries/<id> \
  -H "Authorization: Bearer <admin-token>"

# 分类
curl 'http://localhost:8055/public-api/content/taxonomy?site=24kvape&kind=category'

# 首页/分类 slots
curl 'http://localhost:8055/public-api/content/slots?site=24kvape&scope=global'
curl 'http://localhost:8055/public-api/content/slots?site=24kvape&scope=category&target=guides'

# 预览
curl -X POST http://localhost:8055/public-api/content/admin/preview-link \
  -H "Authorization: Bearer <admin-token>" \
  -H 'Content-Type: application/json' \
  -d '{"entryId":"<id>"}'

# API Key 提交
curl -X POST http://localhost:8055/public-api/content/test_cms/entries \
  -H 'Content-Type: application/json' \
  -H 'X-API-Key: ck_live_...' \
  -d '{"site":"24kvape","data":{"title":"from key"}}'
```

实测：

- 作者自动 = `Admin User`
- `published_at` 自动写入
- 分类/标签校验生效
- 预览 token 可读
- API Key 提交 201
- 首页/分类 slots 200
- 媒体上传写入 `media_files`
- 定时任务日志：`已定时发布 1 条内容`

## 本次验证结果

```text
global_slots          200
category_slots        200
taxonomy              200
siteWide content      200
admin media           200
admin api keys        200
preview token         200
API Key submit        201
```

`npm run build`（24kvape）与 Directus extension build 均通过。

## 仍需注意

- 媒体选择器上传按钮依赖 Directus `useApi` 对 `FormData` 的处理；如果后台上传失败，可先用「媒体文件」集合上传再选择。
- `content:read` scope 目前没有额外读接口；公开 GET 仍匿名。
- 预览 URL 的域名由 `CONTENT_PREVIEW_BASE_URL` 决定，生产必须配置。
- 定时任务每分钟执行；公开 API 有兜底，最多延迟一分钟。
- 分类树只做父级选择，没有拖拽排序。
