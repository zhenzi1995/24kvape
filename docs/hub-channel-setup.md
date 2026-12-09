# 默认 Store 渠道：`hub-market` 配置

默认路径 `/` 不再使用 `global-market`，改用新的零售渠道 **`hub-market`**（前端显示为 `24K Store`）。

Saleor 里必须先建好这个渠道，否则默认站会没有商品 / 结账失败。

## 1. Saleor 创建渠道

在 Saleor Dashboard 或 GraphQL 执行（按实际后台版本调整字段）：

```graphql
mutation CreateHubChannel {
  channelCreate(
    input: {
      name: "24K Store"
      slug: "hub-market"
      currencyCode: "USD"
      defaultCountry: { code: "US" }
      isActive: true
    }
  ) {
    channel {
      id
      slug
      currencyCode
    }
    errors {
      field
      message
      code
    }
  }
}
```

建议：

- slug 必须是 `hub-market`，前台代码写死了这个值
- 币种：USD
- 默认国家：US（地址/运费按 Saleor 渠道配置）
- 仓库：绑定你实际发货仓
- 配送区域：至少覆盖前端可选的 US / GB / CA / AU / NZ / CH / NO / AE / SG / HK；其它国家走本地站
- 商品：把要在默认站卖的商品发布到 `hub-market`

## 2. 评论系统（pl）

`.env` 里把渠道加进去：

```env
SALEOR_CHANNELS=eu-market,jp-market,hub-market
```

并在 Directus 的 `channels` 集合加一行：

```text
name: 24K Store
slug: hub-market
website: https://lynkvape.com
```

`site_channels` 会由扩展启动时自动映射到 `24kvape` 站点；评论表 `comments_hub_market` 在首次请求时自动创建。

## 3. 前台

`.env` 至少确认：

```env
NEXT_PUBLIC_SALEOR_API_URL=https://lynkvape.com/graphql/
NEXT_PUBLIC_MEDIA_HOST=media.lynkvape.com
NEXT_PUBLIC_SITE_URL=https://lynkvape.com
```

域名买好后，再统一换成 `24kvape.com` / `media.24kvape.com`。

## 4. 验收

- `/` 显示 `hub-market` 商品
- 加购、checkout 走 `hub-market`
- `/jp` `/pl` 仍走各自本地渠道
- 评论接口 `channel=hub-market` 能返回数据
- 语言菜单不再出现 International/wholesale
