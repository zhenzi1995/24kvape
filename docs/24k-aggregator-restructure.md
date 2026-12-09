# 24K 聚合站改造整理（V1）

> 这一版先整理**定位、信息架构、首页结构、渠道调整和待补数据**，方便你直接看结构后改。
> 本轮只动了后台入口地址（`/dashboard` → `https://a.lynkadmin.com/dashboard`），生产页面还没开始改。

---

## 1. 一句话定位

**24kvape.com 是 24K 的品牌门面与聚合站，不是另一个卖货商城。**

它负责四件事：品牌叙事、品牌站导航、信誉与信任、客服与批发询盘。
真正的商品、价格、库存、结账放在各品牌站/本地站，按独立域名或本地路径分流。

---

## 2. 站群关系

| 站点 | 域名 / 路径 | 角色 | 主要内容 | 是否直接卖货 |
| --- | --- | --- | --- | --- |
| 24K 聚合站 | `24kvape.com` | 品牌门面、广告与第三方流量承接 | 海报、品牌介绍、品牌站导航、信誉、客服、批发询盘 | 否（保留账户/订单服务） |
| 品牌站 A/B/C… | 各自独立域名 | 品牌站、流量站、成交站 | 商品、活动、本地仓、结账 | 是 |
| 本地市场站 | `/jp`、`/pl`、`/hu`…（或独立域名） | 本地零售站 | 本地库存、语言、物流、支付 | 是 |

改造原则：

- 聚合站不再承担「全球渠道 / 批发渠道」的销售职能。
- 本地市场站**照旧**保留现有商品、购物车、结账、语言和物流逻辑。
- 品牌站继续按现有 `storefront-core` + 皮肤模式扩展，聚合站只负责导流和品牌背书。

---

## 3. 默认路径 / 渠道怎么改

### 现状

- 不带地域前缀的 `/` 走 `global-market`（International，USD，偏批发）。
- 本地站用 `/jp`、`/pl` 等前缀，各自有渠道、币种、库存。
- 购物车、结账、语言提示里都有「国际 / 批发」分支。

### 目标

- `/` 改成**聚合站首页**，不再绑定 `global-market` 销售渠道。
- 本地前缀路径不变，继续走本地零售渠道。
- 去掉「全球渠道 / 批发渠道」的销售概念：
  - 去掉 `global-market` 渠道及 `International` 相关入口
  - 去掉批发起订量、国际运费、批发文案、批发 FAQ
  - 去掉语言菜单里的「批发/国际站」提示
  - 购物车只保留本地零售逻辑
- 批发改成**一个菜单栏目 + 询盘表单**，不再是一个渠道。

### 技术落地建议

引入一个站点模式，避免把「聚合站」硬塞进现有渠道模型：

```ts
type SiteMode = 'hub' | 'store';
// 默认市场（无前缀）= hub
// 本地市场（/jp /pl …）= store
```

- `hub` 模式：不拉商品、不显示购物车、不做 checkout；保留账户、订单查询、客服、语言。
- `store` 模式：完全沿用现有逻辑。
- `MarketSuggestion` 在 hub 上改成「选择你的门店/品牌站」，不再提示切换国际站。
- `SiteLayout` / `Header` 根据 mode 决定是否渲染购物车、搜索、分类导航。
- 旧默认路径的 `/store` 301 到 `/shop`；`/cart`、`/checkout` 保持原路径，用户区不参与 SEO。

> ⚠️ 这是全站改动里风险最高的一块：涉及 Header、CartContext、LocaleContext、middleware、SEO 和 checkout。建议单独一个阶段做，并回归测试本地站。

---

## 4. 首页结构（默认站）

![24K 聚合站首页概念](24k-home-concept.png)

按从上到下：

### 4.1 顶部条（可选）

一句品牌/服务信息即可，例如：
`24K · THE HOUSE OF VAPE · OFFICIAL BRAND DESTINATIONS`

不建议放促销倒计时，聚合站不做紧迫感。

### 4.2 头部

- 左：24K 新 Logo
- 中：`Brands` / `Stores` / `Wholesale` / `Support` / `About`
- 右：语言/地区、账户、`Wholesale enquiry` 主按钮
- **不显示购物车**（聚合站不结账）
- 移动端：底部导航 `Home / Stores / Wholesale / Support / Account`

### 4.3 一排海报（核心改动）

- 6 个入口，一屏内完成分流：5 个品牌/活动海报 + 1 个批发入口
- 数据驱动：图片、标题、副标题、链接、是否外链、排序、启用状态
- 桌面 6 列；平板 3 列；手机 2 列或横向滑动
- 第一屏图片要 `eager` + 合适 `sizes`，控制 LCP
- 建议海报尺寸 **1200×600（2:1）**，现有 4:1 活动图会被裁切

### 4.4 品牌介绍

海报下面直接放文字，参考 dampflager 的 SEO 文案区：

- 大标题：`One house. Every brand.`
- 一段聚合站定位说明
- 4 个数字：评分、品牌数、SKU 数、语言数
- 右侧 2 个小节 + 4 条服务承诺
- 再往下可以放 3 段长文案（品牌是谁、站点矩阵、正品与售后），用于 SEO 和首次访问者

> 概念图里的 4.9 / 70,170 / 200+ / 3,000+ / 12 都是**占位数字**，上线前必须换成真实数据，或者删掉。

### 4.5 信誉 / 评论

- 左侧标题，右侧聚合评分
- 4 张真实评论卡片（来自现有评论 API 或第三方）
- 「查看全部评论」进入 `/trust` 或评论中心
- 评论必须可验证，不能手写假评论

### 4.6 信任条

4 个固定承诺：正品保障、14 天退换、安全支付、本地仓发货。
每个都要能点到对应政策页。

### 4.7 页脚

5 栏：Brands / Stores / Service / Company / Partners
`Partners` 里放 `Seller dashboard ↗`，指向 `https://a.lynkadmin.com/dashboard`。

---

## 5. 浮动的「商户档案 + 信誉 + 评论」组件

![商户档案组件概念](24k-merchant-profile-concept.png)

这是你截图里最认可的那个组件，建议做成聚合站和品牌站共用的信任组件。

### 触发

- 桌面：左下角常驻白色评分徽章（`4.9 ★` + 评论数）
- 移动：底部导航上方的小徽章，或页脚信任区
- 点击打开右侧抽屉 / 居中弹层 / 移动端底部抽屉

### 内容（一个组件里合并）

1. **商家信息**
   - 法定主体名称
   - 注册地址
   - 注册号 / VAT
   - 客服邮箱、电话
   - 客服时间、离线门店（可选）

2. **信誉**
   - 聚合评分
   - 评论数量
   - 已验证起始时间
   - 买家保障 / 退款保障

3. **条款**
   - Terms of use
   - Privacy
   - Returns & refunds
   - Shipping
   - Buyer protection
   - Cookies

4. **评论**
   - 最新 2–3 条真实评论
   - 评分分布
   - 「查看全部评论」入口

### 交互与实现

- 桌面用 `<dialog>` 或右侧 drawer；移动端 bottom sheet
- 焦点锁定、ESC 关闭、点击遮罩关闭
- 深链：`/trust` 可独立访问（利于 SEO 和广告落地页），弹层本身不参与索引
- 数据配置：`src/config/merchant.ts`（法定信息、联系方式、条款链接、保障文案）
- 评论：复用现有评论 API；聚合评分单独缓存
- 复用：品牌站也可以通过同一份 config / core 组件复用

> 建议保留 `/trust` 独立页，既给弹层用，也给 Google 看商家资质。

---

## 6. 批发：从「渠道」改成「栏目 + 询盘」

### 页面

`/wholesale`，导航里叫 `Wholesale`。

结构：

1. Hero：`Wholesale & brand partnerships`
2. 3–4 个卖点：一手货源、区域仓、MOQ、账期/物流
3. 合作流程：提交询盘 → 24h 内回复 → 报价/样品 → 下单
4. 询盘表单
5. 常见问题
6. 直接联系：邮箱 / WhatsApp / Telegram

### 表单字段（建议）

- Company name
- Contact name
- Business email
- Phone / WhatsApp
- Country / region
- Website / social
- Interested categories / brands
- Estimated monthly volume
- Message
- Consent checkbox（隐私政策）

### 提交方式

三选一，需要你定：

1. **邮件**：新 API route 发到指定邮箱（Resend / SMTP）
2. **Chatwoot**：创建会话/线索，客服直接跟进
3. **Saleor**：写进 draft order 的 metadata 或客户备注（你提到 Saleor 支持）

建议：**邮件 + Chatwoot 双写**，邮件保底，Chatwoot 方便客服跟进。

### 非功能

- 蜜罐字段 + 频率限制
- 提交成功页/自动回复
- 记录来源 UTM，方便判断广告流量
- 不把邮箱明文放在前端

---

## 7. 导航与页脚调整

### 头部（聚合站）

| 位置 | 项目 | 去向 |
| --- | --- | --- |
| 左 | Logo | `/` |
| 中 | Brands | `/brands`（品牌站矩阵）或 `/brand`（商品品牌） |
| 中 | Stores | `/stores`（按国家/语言选站） |
| 中 | Wholesale | `/wholesale` |
| 中 | Support | `/support` |
| 中 | About | `/about` |
| 右 | 语言/地区 | 语言菜单 |
| 右 | Account | `/user` |
| 右 | Wholesale enquiry | `/wholesale` |

需要确认：`Brands` 到底指「品牌站」还是「商品品牌（Bang/Airmez/QQ Bang）」。
建议：

- `Brands` → 商品品牌（现有 `/brand`）
- `Stores` → 品牌站矩阵（新 `/stores`）
- 海报主要指向 `Stores`

### 页脚

- Brands：Bang / Airmez / QQ Bang / All destinations
- Stores：按地区/语言列品牌站
- Service：Support / Shipping / Returns / FAQ
- Company：About / Wholesale / Careers / Contact
- Partners：Seller dashboard ↗ / Brand partnership / Affiliate / Trust center

### 移动端底部导航

`Home / Stores / Wholesale / Support / Account`

---

## 8. 后台对接

已改：

- `deploy/1panel-nginx-snippet.conf`
- `deploy/nginx.dynamic.conf`
- `deploy/nginx.static.conf`
- `deploy/DYNAMIC.md`
- `deploy/REBUILD-HOOK.md`
- `scripts/pack-static.sh`
- `scripts/pack-deploy.sh`

统一为：

```nginx
location ^~ /dashboard {
    return 301 https://a.lynkadmin.com/dashboard$request_uri;
}
```

建议再加：

- `src/config/brand.ts` 增加 `adminUrl: 'https://a.lynkadmin.com/dashboard'`
- 页脚 `Seller dashboard ↗` 直接指向它
- 如果不用 nginx，Next 里加一个 `/dashboard` 的 redirect route

---

## 9. 需要你补的数据 / 素材

| # | 需要什么 | 用途 | 备注 |
| --- | --- | --- | --- |
| 1 | 品牌站清单：名称、域名、覆盖国家、语言、Logo | 海报 + `/stores` + 页脚 | 现在只有 website01–05 的示例名 |
| 2 | 6 张首页海报（2:1）+ 标题/副标题/链接 | 首页第一屏 | 现有活动图是 4:1，裁切会掉字 |
| 3 | 品牌介绍文案（EN，最好 3 段） | 首页 SEO 区 | 现在的 4.9/200+/3000+ 是占位 |
| 4 | 真实评分、评论数、评价来源 | 信誉区 + 商户档案 | 不能写假数据 |
| 5 | 商家法定信息：主体、地址、注册号/VAT、电话、邮箱 | 商户档案 + 条款 | 欧洲合规需要 |
| 6 | 批发询盘收件邮箱 / Chatwoot / CRM | 表单提交 | 需要确定一个主渠道 |
| 7 | 是否保留聚合站的账户/订单 | Header | 建议保留，隐藏购物车 |
| 8 | 聚合站语言范围 | 翻译 | 建议 EN 先上，其他语言后补 |
| 9 | 本地站是否继续用 /jp /pl 前缀 | 路由 | 还是也迁到独立域名 |
| 10 | 后台入口是否公开放页脚 | 导航 | 现在 nginx 已 301 到 a.lynkadmin.com |

---

## 10. 分阶段实施

### Phase 0（本轮）

- 结构整理 + 首页概念 + 商户档案概念
- 后台 `/dashboard` 地址切到 `a.lynkadmin.com`

### Phase 1：聚合站首页骨架

- 新增 `hub` 模式 / 默认路由
- 海报栏（数据配置 + 占位图）
- 品牌介绍区
- 导航、页脚、隐藏购物车
- 验收：`/` 不再请求商品/渠道；本地 `/jp` 不受影响

### Phase 2：信任组件

- 商户档案 drawer + `/trust` 页
- 评论聚合 + 评分缓存
- 浮层客服列表（现有 FixedSideDock 改造）
- 验收：桌面/移动可打开、可关闭、键盘可用

### Phase 3：批发询盘

- `/wholesale` 页面 + 表单
- API route + 邮件/Chatwoot
- 验收：提交成功、防刷、可追踪

### Phase 4：渠道清理

- 移除 `global-market` / 批发起订量 / 国际运费 / 批发文案
- 清理 i18n、support FAQ、language hint、cart 分支
- 301 旧路径
- 验收：本地站购物车/结账全回归；全站无 “International / wholesale channel” 残留

---

## 11. 风险与注意

1. **渠道清理影响交易**：`global-market` 同时被 cart、checkout、pricing、shipping、language 使用，必须分阶段并回归本地站。
2. **SEO**：聚合站和本地站不要抢同一组关键词；聚合站主打品牌词 + 品牌站导航，本地站继续打本地成交词。
3. **评论与数字合规**：概念图的 70,170 条评论、4.9 分是占位；没有真实数据就不要展示。
4. **第三方信任组件**：如果接 Trusted Shops 之类，需要 Cookie 同意和脚本授权；自建组件更可控。
5. **海报 LCP**：6 张首屏图会抢带宽，建议压缩 WebP/AVIF + 明确 `sizes`，首张 `eager`，其余 `lazy`。
6. **移动端浮层**：左下徽章 + 右下客服 + 底部导航容易打架，移动端建议合并进一个「服务」入口。

---

## 12. 需要你拍板的 6 个问题

1. 6 张海报分别指向哪些品牌站？域名/名称给我，我才能做真实跳转。
2. 聚合站还要不要账户和订单查询？还是纯品牌页？
3. 批发询盘收到哪里：邮箱、Chatwoot、还是 Saleor？
4. `Brands` 导航指商品品牌还是品牌站？
5. 本地站继续 `/jp` `/pl` 前缀，还是也迁独立域名？
6. 真实评分/评论数和商家法定信息什么时候能给？

---

确认这版结构后，我按 Phase 1 开始改代码；你圈哪块，我先动哪块。

---

## 13. 底层封装（storefront-core）改动清单

**结论：要动，但只动「移除 global-market / 批发」相关的那一层。**
聚合站的首页、海报位、品牌介绍、账户/订单可以先在皮肤层完成，不阻塞。

### 必须改的 core 文件

| 文件 | 现在 | 需要改成 | 影响 |
| --- | --- | --- | --- |
| `packages/storefront-core/src/lib/cart/quantity.ts` | `retail / wholesale` 两档起订量，`global-market` 用 wholesale | 只保留 retail；或保留字段但不再参与判断 | 购物车数量校验、结账 |
| `packages/storefront-core/src/lib/saleor/channel-delivery.ts` | `global-market` 15–20 天，且默认回落到 global | 删掉 global 项；fallback 改成必传或第一个本地渠道 | 商品页配送时效 |
| `packages/storefront-core/src/contexts/LocaleContext.tsx` | 两处 `global-market` 分支（URL 渠道、国家切换） | 增加 hub 模式；默认站不再映射到销售渠道 | 语言/地区切换、cookie |
| `packages/storefront-core/src/sdk/modules/checkout.ts` | `channel === 'global-market'` 才走某段地址/COD 逻辑 | 删掉 global 分支，按本地渠道处理 | 结账、COD |
| `packages/storefront-core/src/lib/catalog/home-banners.ts` | banner 主题类型含 `'wholesale'` | 删除或改名；首页不用 carousel 后可整块删 | 首页 banner |
| `packages/storefront-core/src/lib/storefront-ops.ts` | `orderMin.wholesale`；默认导航含 Vape Store | 去掉 wholesale 字段；导航由皮肤层覆盖 | 运营配置、导航 |
| `packages/storefront-core/src/lib/saleor/queries.ts`、`cached-queries.ts`、`all-products-cache.ts` | 默认 channel = `DEFAULT_CHANNEL_SLUG`（global） | 保留一个有效默认（本地渠道）或改成必传 | 所有商品查询的兜底 |
| `packages/storefront-core/src/lib/market/server-locale.ts`、`sdk/scope.ts` | 默认市场 → global 渠道 | hub 模式返回非销售渠道 / 本地默认渠道 | SSR 与客户端渠道解析 |
| `packages/storefront-core/src/lib/saleor/global-products.ts` | 跨渠道聚合（已废弃，但仍有 product fallback / search 调用） | 先拆清调用，再决定删或保留 | 商品详情、搜索兜底 |
| `packages/storefront-core/src/lib/comments/config.ts` | channel → 评论系统渠道 | hub 没有 channel，聚合评论需单独方案 | 首页评论墙 |

### 不需要动 core 的

- 首页海报位、品牌介绍、信任条、商户档案 UI、客服浮层
- Header / Footer / MobileBottomNav 的 hub 显示逻辑（传 prop 即可）
- 导航项（hub 用皮肤层覆盖，不动 core 默认值）
- `/wholesale` 页面（如果保留入口）
- SEO metadata / H1
- **账户 / 订单**：`fetchMyOrders` 走 `me.orders`，不带 channel，聚合站可以直接保留

### 评论系统对接（需要你选方案）

实测当前接口：

```text
GET https://review.lynkhex.com/public-api/comments
  ?channelSlug=...&productSku=...   ← 两个都必填
```

所以：

- 不能直接拉「站点 / 渠道全部评论」；
- 现有首页评论墙的 `fetchChannelComments` 会失败，然后回退到按首页商品 SKU 拉；
- 聚合站没有商品，需要一个新方案。

三个选项：

| 方案 | 做法 | 需要谁改 |
| --- | --- | --- |
| A（推荐） | 评论系统加一个 `site=24kvape` 或允许 `channelSlug` 为空的聚合接口 | 你的评论系统 |
| B | 给一份「精选 SKU 列表」（跨品牌/渠道），前台按 SKU 聚合 | 你提供 SKU |
| C | 只展示后台人工挑选的精选评论 | 运营配置 |

在方案确定前，商户档案里的 4.9 / 70,170 只能占位或隐藏，不能上线。

---

## 14. 评论 / 内容系统的新方案

评论不再单独做一套接口，改成「通用内容引擎」的第一个内容类型 `product_review`。
详细设计见 [`content-engine-design.md`](./content-engine-design.md)。

要点：

- 后台可视化建内容类型和字段（评论 / 问答 / 教程 / 法规 / 规格 / 文档）
- 字段级能力：允许提交、允许读取、登录提交、允许 AI 生成
- 内容位（Slot）按站点配置，产品页按顺序渲染 tab
- 新 API 原生支持站点/渠道级聚合，不再要求 `productSku`
- 第一期先跑 `product_review`，同时解决首页评论墙和商户档案的评分来源
