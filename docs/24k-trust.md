# 24K Trust（自建商户档案 + 评分徽章）

每个站点各一个，数据按 `site + channel` 取。

## 前台

- 左下角浮动徽章：`24K Trust` + 当前渠道评分/评论数
- 点击打开弹窗：
  - 商户法定信息
  - 评分分布
  - 买家保障
  - 最新评论
  - 政策链接
- 独立页面：`/trust`（本地站为 `/jp/trust` 等）
- 移动端徽章在底部导航上方
- 内容引擎关闭时仍显示，但没有实时评分/评论

## 数据来源

| 数据 | 来源 |
| --- | --- |
| 评分 / 评论数 | `/public-api/content/product_review/stats?site=...&channel=...` |
| 最新评论 | `/public-api/content/product_review?site=...&channel=...` |
| 商户法定信息 | `content_types.merchant_profile` 的 published 条目 |
| 兜底法定信息 | `src/config/merchant.ts` |

`merchant_profile` 字段：

```text
legal_name / legal_address / vat_id / register_no / email / phone /
support_hours / guarantee / member_since /
terms_url / privacy_url / returns_url / shipping_url / buyer_protection_url
```

在「内容模型 → 内容管理 → 内容条目」里选 `merchant_profile`，新建一条并改成 `published` 即可覆盖兜底值。

## 启用

```bash
cd /Users/le/Desktop/saleor/pl
npm run build:ext
docker compose restart directus
npm run setup:collections
```

然后前台：

```env
NEXT_PUBLIC_CONTENT_ENGINE=1
```

重新 build/重启前台。徽章会按当前 `site + channel` 取数据；`/trust` 页面同一套数据。

## 注意

- 现在 `src/config/merchant.ts` 是占位值，注册地址/VAT 等显示为待确认；正式上线前必须填。
- 没有验证过的评论不能标 “verified”；组件现在用 “reviews”。
- 评分是商品评论的站点/渠道聚合，不是 Trusted Shops 的独立评分。
- 买家保障文案必须和实际政策一致，不要写无法兑现的金额。
