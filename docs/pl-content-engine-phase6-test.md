# 内容引擎 Phase 6 · 详细测试流程

适用环境：本机 `pl`（Directus `:8055`）+ `24kvape` 前台（`:3000`）。  
目标：按步骤验证「后台建模 → API → 前台 SSR/登录补拉/评论」整条链路。

**不做**：往页面插固定 JS 拼复合 ID（客户图一方案）。

---

## 0. 测试前准备

### 0.1 服务

| 服务 | 地址 | 检查 |
| --- | --- | --- |
| pl Directus | http://localhost:8055 | `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8055/server/health` → `200` |
| 内容 API | http://localhost:8055/public-api/content | 见 0.3 |
| 24kvape | http://localhost:3000 | 浏览器能开首页 |
| Saleor | `.env.local` 里的 GraphQL | 产品页能出商品 |
| Logto | auth.lynkhex.com | 能登录前台 |

启动：

```bash
# 终端 1
cd pl && docker compose up -d

# 终端 2
cd 24kvape && npm run dev
```

### 0.2 前台环境变量（`.env.local`）

必须一致：

```env
NEXT_PUBLIC_CONTENT_ENGINE=1
NEXT_PUBLIC_CONTENT_SITE=24kvape
COMMENTS_API_URL=http://localhost:8055/public-api
NEXT_PUBLIC_REVIEW_TEST_MODE=true
# 默认市场即可；实际 channel 由 URL /jp → jp-market 解析
NEXT_PUBLIC_SALEOR_CHANNEL=jp-market
# 动态站不必再配 NEXT_PUBLIC_CONTENT_API_URL / NEXT_PUBLIC_COMMENTS_API_URL
```

改完 env 后**重启** `npm run dev`。  
DevTools Network：评论/内容应是同域 `/api/pl/...`，不应出现 `8055` / `review.*`。  
测多市场时换 URL（`/eu/...`）即可，**不要**指望改 `site_channels` 白名单才能读通。

### 0.3 一键烟测（pl）

```bash
cd pl && npm run verify:phase6
```

期望：全部 `[PASS]`。  
失败则先修 pl，不要测前台。

### 0.4 准备测试素材

记下这些值（后面步骤会用）：

| 变量 | 怎么拿 | 示例 |
| --- | --- | --- |
| `SITE` | 固定 | `24kvape` |
| `CHANNEL` | 与前台渠道一致 | `jp-market` |
| `SKU` | 打开一个真实产品页，URL 里的 slug（评论/内容位用 slug，不是 variant SKU） | 如产品 `/jp/products/bang-xxx` → `bang-xxx` |
| `ADMIN` | Directus 登录 | 默认常为 `admin@example.com` / `admin123456`（以你环境为准） |

取一个能打开的产品页 URL，例如：

`http://localhost:3000/jp/products/<SKU>`

---

## 1. 架构自检（先懂再测）

整条链路：

```text
Directus 内容模型
  ├─ content_types / content_fields   ← 全局一份
  ├─ content_slots                    ← 按站：产品页挂哪些类型
  ├─ content_entries                  ← 按站：真正内容 JSON
  └─ AI 工作流 → draft → 人工 published

24kvape Next.js
  ├─ SSR：fetchServerContentSections → FAQ/规格等（不含评论 UI）
  ├─ 评论：PdpReviewsSection → /content/product_review
  └─ 登录后：带 Logto Token 再拉一次（补 read_login_required）
```

验收口诀：

1. **类型全局**，改模型全站字段定义一致  
2. **数据按站**，`?site=` 隔离开  
3. **自有站 SSR**，首屏 HTML 里就有公开内容  
4. **评论也是 entries**，不是另一套特殊存法（过渡期可双写旧表）

---

## 2. pl API 层测试

以下命令可直接复制。先登录拿管理员 Token（部分步骤需要）：

```bash
TOKEN=$(curl -s http://localhost:8055/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"admin123456"}' \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["access_token"])')
echo "token ok: ${#TOKEN}"
```

### 2.1 内容位 slots

```bash
curl -s "http://localhost:8055/public-api/content/slots?site=24kvape&scope=product&productSku=<SKU>" | python3 -m json.tool
```

**通过标准**

- [ ] HTTP 200  
- [ ] 数组里至少有 `product_review`（种子数据）  
- [ ] 若后台挂了 FAQ/测试类型，也会出现在列表里，带 `position` / `renderer`

### 2.2 读评论（可为空）

```bash
curl -s "http://localhost:8055/public-api/content/product_review?site=24kvape&channel=jp-market&productSku=<SKU>&page=1&pageSize=5" \
  | python3 -m json.tool | head -80
```

**通过标准**

- [ ] 有 `type` / `fields` / `entries` / `stats` / `total`  
- [ ] `type.settings.source` 为 `entries`（Phase 6）  
- [ ] `fields` 里能看到 `rating` / `content` 等  

### 2.3 全局类型（无重复、site_key 空）

```bash
curl -s "http://localhost:8055/items/content_types?fields=id,key,site_key&limit=-1" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

**通过标准**

- [ ] 每个 `key` 只有一行  
- [ ] 所有行 `site_key` 为 `null`

### 2.4 匿名脱敏（读取需登录）

1. Directus → 内容模型 → `product_review` → 字段 `content` → 勾选 **读取需登录** → 保存  
2. 匿名读：

```bash
curl -s "http://localhost:8055/public-api/content/product_review?site=24kvape&channel=jp-market&productSku=<SKU>&page=1&pageSize=1" \
  | python3 -c 'import sys,json; d=json.load(sys.stdin); print([f["key"] for f in d.get("fields",[])])'
```

**通过标准**

- [ ] 输出的 key 列表里**没有** `content`  
- [ ] 测完把「读取需登录」勾掉，避免影响后面评论展示（或保留专门测前台登录补拉）

还原：

```bash
# 在 Directus UI 取消勾选即可；或 items API PATCH 对应 field id
```

### 2.5 未知站点

```bash
curl -s -o /dev/null -w '%{http_code}\n' \
  "http://localhost:8055/public-api/content/product_review?site=__no_such_site__"
```

**通过标准**：`404`（或业务约定的 400）。

### 2.6 评论回填脚本（可空库）

```bash
cd pl
DRY_RUN=1 npm run migrate:reviews
npm run migrate:reviews
```

**通过标准**

- [ ] dry-run / 正式都成功打印 `插入` / `跳过`  
- [ ] 当前若 comments 表为空，插入 0 也算通过  

---

## 3. 后台运营路径测试

登录 Directus：http://localhost:8055  
进入 **内容模型**（layout `content-models`）。

### 3.1 全局类型 / 字段

1. 站点选择器切到 `24kvape`（只影响条目/内容位，**不是**类型隔离）  
2. 打开类型 `test_article`（或新建类型，key 如 `faq`）  
3. 增加/修改一个字段标签，保存  

**通过标准**

- [ ] 类型列表不随站点消失  
- [ ] 新建类型时不应再绑死某个 `site_key`（库中为 `null`）

### 3.2 挂内容位

1. 内容位：scope=`product`，选刚改的类型，label 随意，position 例如 `2`  
2. 保存  

再用 2.1 的 slots 接口确认出现。

### 3.3 发布一条内容条目

1. 内容列表 → 新建 / 编辑  
2. `type` = 上面类型  
3. `site_key` = `24kvape`  
4. `product_sku` = `<SKU>`（与产品页 slug 一致）  
5. `channel_slug` = `jp-market`（可选）  
6. `status` = **published**  
7. `data` JSON 按字段填，例如：

```json
{ "title": "Phase6 测试标题", "body": "这是一条 SSR 可见的测试内容" }
```

（字段 key 以你模型为准。）

**通过标准**

- [ ] 保存成功  
- [ ] API：

```bash
curl -s "http://localhost:8055/public-api/content/<类型key>?site=24kvape&channel=jp-market&productSku=<SKU>" \
  | python3 -c 'import sys,json; d=json.load(sys.stdin); print(d["total"], d["entries"][0]["data"] if d["entries"] else None)'
```

能看到刚写的文案。

### 3.4 AI 工作流（可选）

1. 工作流 → AI生成 → 新建任务  
2. 选内容类型（可含 `product_review`）  
3. 按字段填提示词 / 文本库 / 媒体夹（不要手写 JSON 也能保存）  
4. 运行  

**通过标准**

- [ ] 内容列表出现 `status=draft`、`author_kind` 为 workflow  
- [ ] 前台暂时看不到  
- [ ] 改成 `published` 后前台可见  

---

## 4. 前台 · 内容位 SSR

### 4.1 打开产品页

浏览器：`http://localhost:3000/jp/products/<SKU>`

**通过标准**

- [ ] 页面正常渲染商品  
- [ ] 在评论区附近或 Tab 区域看到 3.3 发布的内容（`test_article` / FAQ 等）  
- [ ] **查看网页源代码**（不是 DevTools Elements）：能搜到「Phase6 测试标题」或正文片段 → 证明 SSR，不是空壳再灌 JS  

### 4.2 网络请求（可选）

DevTools → Network：

- [ ] 文档请求的 HTML 已含内容；或服务端已预取  
- [ ] 客户端可能仍有 `/public-api/content/...`（登录补拉/回退），但**不应**依赖「先空白再整页拼装」  

### 4.3 首页 / 分类（若挂了 global / category 内容位）

- 首页：`scope=global` 的条目应出现  
- 分类页：对应 `target` 的条目应出现  

无挂位则可跳过。

---

## 5. 前台 · 评论全流程

前提：`NEXT_PUBLIC_REVIEW_TEST_MODE=true`（本地可跳过「已收货才能评」）。

### 5.1 未登录

1. 退出登录  
2. 打开产品页评论区  

**通过标准**

- [ ] 能看到已 published 的评论列表（若有）  
- [ ] 提交入口提示登录 / 无法匿名提交  

### 5.2 登录提交

1. 前台 Logto 登录  
2. 打分 + 文案（可附图）→ 提交  

**通过标准**

- [ ] 接口成功（或 UI 提示成功）  
- [ ] Directus 内容列表新增一条 `product_review`：  
  - `site_key=24kvape`  
  - `product_sku=<SKU>`  
  - `channel_slug=jp-market`  
  - `data.rating` / `data.content` 有值  
  - `author_kind=user`  
- [ ] 若类型 `moderation=true`：`status=pending`，前台列表暂无；改 `published` 后出现  
- [ ] 若 `moderation=false`：直接 `published`，刷新可见  

### 5.3 库表核对（双写）

```bash
cd pl
docker compose exec -T postgres psql -U postgres -d comment_system -c "
SELECT id, status, product_sku, channel_slug, data->>'rating' AS rating, left(data->>'content',40) AS content
FROM content_entries e
JOIN content_types t ON t.id=e.type_id
WHERE t.key='product_review'
ORDER BY e.date_created DESC
LIMIT 5;
"
```

若 `writeComments=true`，对应 `comments_jp_market` 也可能有一行（过渡期双写）。

**通过标准**

- [ ] `content_entries` 必有新行  
- [ ] 双写开启时旧表可有对应行（非必须长期保留）  

### 5.4 统计

```bash
curl -s "http://localhost:8055/public-api/content/product_review/stats?site=24kvape&channel=jp-market&productSku=<SKU>" \
  | python3 -m json.tool
```

**通过标准**：`stats.count` ≥ 已发布条数；有评分时有 `avg_rating`。

产品列表卡片上的星级（若该页拉了 stats）应能反映 count>0 的商品。

---

## 6. 前台 · 登录读补拉

1. 后台给**非评论**内容类型某字段勾上 **读取需登录**（例如 `test_article` 的 `body`）  
2. 确保该条目 `published` 且绑了当前 `<SKU>`  
3. **退出登录**打开产品页  

**通过标准**

- [ ] 公开字段仍可见  
- [ ] 勾了「读取需登录」的字段不可见  

4. **登录**同一页（或刷新）  

**通过标准**

- [ ] 私有字段出现（ContentSections 会带 Token 再拉）  
- [ ] 不要用 API Key 测「登录读」——Key 不能解锁  

测完建议取消勾选，避免影响演示。

---

## 7. 回归清单（发版前扫一遍）

| # | 项 | 结果 |
| --- | --- | --- |
| 1 | `npm run verify:phase6` 全 PASS | ☐ |
| 2 | slots 含预期类型 | ☐ |
| 3 | 全局类型无重复 / site_key null | ☐ |
| 4 | 发布一条非评论内容 → 产品页 SSR 可见 | ☐ |
| 5 | 登录发评论 → entries 有数据 → published 后前台可见 | ☐ |
| 6 | 匿名脱敏字段；登录后补全 | ☐ |
| 7 | 未知 site 404 | ☐ |
| 8 | AI 任务只出 draft | ☐ |
| 9 | 关闭 `CONTENT_ENGINE` 可回退旧评论（可选回归） | ☐ |
| 10 | **未**接入页面插 JS widget | ☐（确认不做） |

---

## 8. 常见失败排查

| 现象 | 排查 |
| --- | --- |
| 前台完全没有内容位 | `CONTENT_ENGINE` 是否为 `1`；是否重启 dev；slots 是否挂了类型；条目是否 `published` 且 sku 对 |
| 有 slots 无正文 | `product_sku` 是否等于 URL slug；`site` 是否 `24kvape`；status 是否 draft/pending |
| 评论提交 401 | 未登录 / Token 失效；重新登录 |
| 评论提交成功但列表没有 | moderation 待审核；或读的 channel/sku 不一致 |
| 登录后仍无私有字段 | 字段是否 `read_enabled`；浏览器是否带 `Authorization`；请求是否走同域 `/api/pl`（不是直连 8055） |
| Network 里仍有 review.*/8055 | 动态站去掉 `NEXT_PUBLIC_COMMENTS_API_URL` / `NEXT_PUBLIC_CONTENT_API_URL`，只留服务端 `COMMENTS_API_URL` 后重启 |
| `verify:phase6` migrate 失败 | 看 Directus 日志；旧评论表缺列已修过，需最新扩展 build + restart |
| 星级一直是空 | stats 走 content；entries 无 published；或列表页 SKU 对不上 slug |

日志：

```bash
cd pl && docker compose logs directus --tail 100
```

---

## 9. 建议一次完整实操顺序（约 30–45 分钟）

1. `verify:phase6`  
2. 后台发一条 `test_article` published 绑 SKU  
3. 产品页看 SSR 文案 + 源码搜索  
4. 登录发评论 → DB/列表核对 → published 展示  
5. 勾「读取需登录」→ 登出/登录对比  
6. （可选）跑一个 AI 任务看 draft  
7. 勾选第 7 节回归表  

全部勾完即可认为 Phase 6 本机验收通过。
