# 批发询盘：邮件 + Chatwoot

页面：`/wholesale`（本地站也会带前缀，如 `/jp/wholesale`）
API：`POST /api/wholesale`

## 邮件（Resend）

```env
RESEND_API_KEY=re_...
WHOLESALE_EMAIL_TO=sales@example.com,support@example.com
WHOLESALE_EMAIL_FROM=wholesale@your-domain.com
```

- 用 Resend REST API 发信
- `reply_to` 是客户填写的邮箱
- 没配 `RESEND_API_KEY` 或 `WHOLESALE_EMAIL_TO` 时跳过邮件

## Chatwoot

```env
CHATWOOT_BASE_URL=https://desk.lynkhex.com
CHATWOOT_API_TOKEN=...
CHATWOOT_ACCOUNT_ID=1
CHATWOOT_INBOX_ID=1
```

- 先创建联系人，再创建会话
- 客户备注：公司、国家、网站、品类、月量
- 没配 token/account/inbox 时跳过 Chatwoot

## 本地调试

```env
WHOLESALE_DEBUG=1
```

两个渠道都没配时，只在服务端打印询盘并返回成功，不写库。

## 防滥用

- 蜜罐字段
- 每 IP 每小时 5 次
- 必填/邮箱/consent 服务端校验
