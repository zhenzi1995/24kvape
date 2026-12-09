# 24kvape 动态部署（Next.js `next start`）

目标：

1. 前台 GraphQL 走 **同域** `https://24kvape.com/graphql/`（不要 `lynkadmin.com`）
2. 页面由 **PM2 + Next** 动态渲染，不再用 `build:static` / `static-dist`

`lynkadmin.com` 只保留 **Dashboard**（`/dashboard` 301 过去即可）。

---

## 1. 服务器源码目录

准备一份可构建的前台源码（例如）：

```text
/opt/24kvape/storefront
```

同步本仓库 `website01/`（或 `24kvape/`）上去，排除 `node_modules`、`.next`、`static-dist`。

## 2. 生产环境变量

在源码目录写 `.env.production`（或 `.env.local`，以你实际加载方式为准）：

```bash
NEXT_PUBLIC_SALEOR_API_URL=https://24kvape.com/graphql/
NEXT_PUBLIC_SITE_URL=https://24kvape.com
NEXT_PUBLIC_LOGTO_REDIRECT_URI=https://24kvape.com/user
NEXT_PUBLIC_LOGTO_POST_LOGOUT_URI=https://24kvape.com

NEXT_PUBLIC_LOGTO_ENDPOINT=https://auth.lynkhex.com/
NEXT_PUBLIC_LOGTO_APP_ID=bxppgfiek3jsjtmadbj5k
NEXT_PUBLIC_CHATWOOT_BASE_URL=https://desk.lynkhex.com
NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN=（你的 token）

STOCK_APP_URL=https://a.lynkadmin.com/plugin
COD_APP_URL=https://a.lynkadmin.com/plugin
LYNK_STOCK_INTERNAL_KEY=请换成长随机串
COMMENTS_API_URL=https://review.lynkhex.com/public-api
# 动态站不要再配 NEXT_PUBLIC_COMMENTS_API_URL / NEXT_PUBLIC_CONTENT_API_URL
# 浏览器只打同域 /api/pl/*、/api/pl-file/*，由 Node 转发 pl。

# 动态站推荐：不要再配 NEXT_PUBLIC_STOCK_APP_URL / NEXT_PUBLIC_COD_APP_URL
# 浏览器只打同域 /api/sf/stock/*、/api/sf/payment/*，由 Node 带密钥转发。
# plugin 容器可设 STOCK_PUBLIC_API_OPEN=0 关掉匿名 /api/public/*
```

**关键：** 构建前确认 **没有** `NEXT_PUBLIC_SALEOR_API_URL=https://lynkadmin.com/graphql/`。  
`NEXT_PUBLIC_*` 会打进浏览器 JS，写错就要重新 `build`。

完整模板见仓库根目录 `.env.production.example`。

## 3. 构建并启动

```bash
cd /opt/24kvape/storefront
npm ci
npm run build          # 动态：next build → .next/
# 不要跑 npm run build:static

pm2 start ecosystem.config.js
# 或已有进程：
pm2 restart 24kvape-storefront
pm2 save
```

默认监听 **3030**（见 `ecosystem.config.js` / `npm start`）。

验证：

```bash
curl -sI http://127.0.0.1:3030/ | head
curl -s -X POST http://127.0.0.1:3030/   # 应是 HTML，不是静态包目录列表
```

## 4. Nginx / 1Panel

1. 打开网站 `24kvape.com` 配置。
2. **去掉** 指向 `static-dist` 的 `root` + 那套 `try_files …html`（旧静态方案，见 `nginx.static.conf`）。
3. 参考并合并 `deploy/nginx.dynamic.conf`：
   - `/graphql/` `/thumbnail/` `/media/` → Saleor（本机 8000 或你的容器）
   - `/plugin/` → 新 Saleor App Plugin；`/payment/` 保留旧支付应用兼容
   - `/dashboard` → 301 到 `https://a.lynkadmin.com/dashboard`
   - **其余** `location /` → `proxy_pass http://127.0.0.1:3030`
4. `nginx -t && nginx -s reload`（或 1Panel 重载）。

## 5. 上线后自检

浏览器 DevTools → Network：

- GraphQL 应是 `https://24kvape.com/graphql/`（同域）
- **不应再出现** `https://lynkadmin.com/graphql/`
- 首页 HTML 由 Next 返回（响应头常见 `x-powered-by` 已关，但 URL 不再是纯静态文件）

命令行：

```bash
# 同域 GraphQL 有数据
curl -s -X POST 'https://24kvape.com/graphql/' \
  -H 'content-type: application/json' \
  -d '{"query":"{ shop { name } }"}'

# 线上 JS 里不应再烤着 lynkadmin graphql
curl -sL 'https://24kvape.com/' | tr '"' '\n' | grep -E 'chunks/.*\.js' | head
# 对命中的 chunk：grep lynkadmin.com/graphql
```

## 6. 和静态方案的区别

| | 静态 `build:static` | 动态 `next start` |
|---|---|---|
| 产物 | `static-dist/` HTML | `.next/` |
| 进程 | 无 Node（仅 nginx） | PM2 + Next :3030 |
| 新品 | 要 rebuild-hook / 重打静态包 | 请求时走 GraphQL，一般不用为新品重打整站 |
| API 地址 | 构建时写入 JS | 同样构建时写入，必须设对 |

静态自动重建（`rebuild:hook`）在动态模式下**可以关掉**；改代码/依赖后再 `npm run build && pm2 restart` 即可。

## 7. 回滚

若动态有问题：把 nginx 改回 `nginx.static.conf` + 旧 `static-dist`，并 `pm2 stop 24kvape-storefront`。

## 8. 站群媒体域（media.{站点域}）

Saleor 容器里 `AWS_MEDIA_CUSTOM_DOMAIN` / 媒体 URL **只能配一个**（例如 `media.24kvape.com`）。  
站群要「abc.com → media.abc.com、cdf.com → media.cdf.com」时：

1. **对象存储 / CDN**：同一桶（或同源）绑定多个自定义域 `media.abc.com`、`media.cdf.com`…
2. **各站前台**：`NEXT_PUBLIC_SITE_URL=https://abc.com`（或 `NEXT_PUBLIC_MEDIA_HOST=media.abc.com`）
3. 前台 `normalizeSaleorMediaUrl` 会把 GraphQL 里的共享媒体主机改写成 `BRAND.mediaHost`

后端不用为每个站复制一套 Saleor；资源独立性靠「各站自己的 media 主机名」呈现。
