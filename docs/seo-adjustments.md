# 24kvape SEO 调整记录

依据 `SEO基础知识.md` 的站内优化要点，做了以下调整。

## 1. URL 结构

按文档：

```text
默认站（英文/全球）：
/                  首页
/shop              商城列表
/about             关于
/support           支持
/brand             品牌列表
/brand/qq-bang     品牌详情
/products/171qqbang 产品详情

本地站：
/pl/
/pl/shop
/pl/about
/pl/support
/pl/brand
/pl/brand/qq-bang
/pl/products/171qqbang
```

已做：

- 新增 `/[market]/shop`，作为商城列表页。
- `/store` 永久跳 `/shop`（nginx 301，Next 页面兜底）。
- `/products` 永久跳 `/shop`，修复 `/pl/products` 404。
- 新增 `/[market]/categories` 分类索引页，修复 `/pl/categories` 404，并从 `/shop` 内链。
- 全站内部链接从 `/store` 改为 `/shop`：
  - 顶部导航 / 移动底部导航 / 页脚
  - 首页海报、Mystery Bundle、品牌介绍
  - PDP 返回列表、面包屑、浏览记录
  - StoreCatalog、导航默认 href
- `stores`（门店矩阵）保持 `/stores`，不要和 `/shop` 混淆。

## 2. TDK 本地化

问题：原来 metadata 用 `getServerLanguageCode()`，会跟随用户 cookie。  
结果：`/pl` 页面的 title/description 可能是中文，和地区站语言不一致。

已改：

- 新增 `getMarketLanguageCode(market)`，读 `MARKET_CATALOG.defaultLanguage`。
- `buildPageMetadata` 用市场默认语言，不用 cookie。
- 产品 `buildProductMetadata` 用市场默认语言：
  - `/pl` → pl
  - `/jp` → ja
  - `/hu` → hu
  - `/hr` → hr
  - `/sk` → sk
  - `/si` → sl
- 产品 JSON-LD 描述同步用市场语言。
- 品牌详情 title 增加本地语言版本。
- `/pl` `/hu` `/hr` `/sk` `/sl` 的商城 title/description 补了本地语言。
- 删除 root layout 里重复的 `<meta name="description">`，避免一页两个 description。
- 产品页在本地站优先本地语言模板，不再被英文渠道 SEO title 覆盖。
- 产品名里残留的旧品牌 `LynkVape` 在 TDK/JSON-LD 中统一显示为 `24kvape`。
- 默认站保持英文；不再写“Europe only”，改成全球表述。

## 3. Sitemap / robots

已做：

- 新增 `src/app/sitemap.ts`，输出：
  - 首页 / `/shop` / about / support / brand / stores / trust / wholesale / contact
  - Brand 详情
  - 重点 collection
  - 各市场产品
- `robots.txt` 指向 `/sitemap.xml`。
- 静态站生产环境的 sitemap 由 `saleor-app-plugin` 生成，已同步：
  - `/store` → `/shop`
  - 新增 `/brand`、`/stores`、`/trust`、`/wholesale`
  - 新增品牌详情
- 新 `saleor-app-plugin` 的 `matchSitemapTarget` 同时接受 `/sitemap.xml` 和旧的 `/sitemap_index.xml`，避免 robots 改地址后 404。

## 4. 内容丰富度

- `/shop` 增加可见 SEO 介绍段落，不再只有筛选器和商品卡。
- PDP 保留：
  - 标题/价格/变体
  - 规格
  - 评论星级
  - FAQ
  - 内容引擎动态区块
- 24K Trust 增加商户信息/评分/评论，属于信任内容。
- 内容引擎可以继续加 FAQ/文档/教程/法规，不需要改代码。

## 5. Canonical / hreflang

已有逻辑保留：

- 默认站 canonical 无前缀。
- 本地站 canonical 带 `/[market]`。
- `buildMarketAlternates` 输出 `x-default` + 各启用市场语言。
- 产品页 canonical 使用本地化路径。

## 6. 部署注意

### Next 动态/SSR

```bash
cd /Users/le/Desktop/saleor/24kvape
npm run build
```

### 静态 nginx

```bash
npm run build:static
```

nginx 需要应用：

```text
deploy/nginx.static.conf
```

或 1Panel：

```text
deploy/1panel-nginx-snippet.conf
```

关键 redirect：

```nginx
location = /store { return 301 /shop; }
location = /products { return 301 /shop; }
location ~ ^/(jp|pl|hu|hr|sk|si|de|at|cz|ro|bg|it|es|pt)/store/?$ {
    return 301 /$1/shop;
}
```

### stock 插件

`saleor-app-plugin/src/modules/ops/sitemap/xml.ts` 的 `STATIC_PATHS` 已改。  
需要重新部署 `saleor-app-plugin`，否则线上 sitemap 还是旧 `/store`。

## 7. 验证

```bash
curl -I https://lynkvape.com/store
# 301 → /shop

curl -I https://lynkvape.com/pl/products
# 301 → /pl/shop

curl -s https://lynkvape.com/sitemap.xml | head
# 200，不能 404

curl -s https://lynkvape.com/robots.txt
# Sitemap: https://lynkvape.com/sitemap.xml
```

Google Search Console：

- 提交 `https://lynkvape.com/sitemap.xml`
- 对 `/store`、`/products` 的旧链接观察 301 替换
- 检查 `/pl`、`/hu` 等 title 是否为当地语言

## 8. 本次未做的

- 品牌/分类描述还没有完整 6 语言翻译；目前优先保证 title/description/产品页语言正确。
- 政策页继续不参与 sitemap 竞争。
- 用户中心、购物车、checkout 继续 robots 屏蔽。
- `hub-market` 还需要在 Saleor 建渠道，否则默认 `/` 商品为空。
