# 新品自动打包 — 服务器操作手册（1Panel）

目标：后台新建/改商品 → 约 1 分钟后前台自动出现页面，不用再手工打 zip。

---

## 准备：两件事先确认

1. 服务器上要有一份**能打包的前台源码**（不是只有 `static-dist` zip）。  
   建议目录（可改，后面命令一起改）：

   ```text
   /opt/24kvape-src
   ```

2. 线上静态目录（nginx `root`）一般是：

   ```text
   /opt/1panel/www/sites/24kvape.com/index/24kvape-static/static-dist
   ```

   若你站点配置里 `root` 不同，以实际为准。

---

## 步骤 A：上传/更新前台源码

SSH 登录服务器后：

```bash
# 若还没有目录
sudo mkdir -p /opt/24kvape-src
sudo chown -R "$USER":"$USER" /opt/24kvape-src

# 把本机 24kvape 项目同步上去（在你自己电脑执行）示例：
# rsync -az --delete --exclude node_modules --exclude .next --exclude static-dist \
#   /Users/你/Desktop/saleor/24kvape/  root@你的服务器:/opt/24kvape-src/
```

服务器上安装依赖（只需第一次或 lock 变了）：

```bash
cd /opt/24kvape-src
node -v    # 建议 Node 20+
npm ci || npm install
```

环境文件（构建要用）：

```bash
cd /opt/24kvape-src
# 若已有 .env.static 就跳过；没有则从示例拷一份再按生产改
cp -n .env.production.example .env.static
# 编辑 .env.static：Saleor / Stock / Comments 等 NEXT_PUBLIC_* 与线上一致
nano .env.static
```

**先手动打一次包**，确认这台机能构建成功：

```bash
cd /opt/24kvape-src
npm run build:static -- --skip-preflight
ls static-dist/_build.json
```

成功再继续。

---

## 步骤 B：生成 TOKEN 并写环境文件

```bash
# 生成 token（保存好，Webhook 要用）
TOKEN=$(openssl rand -hex 24)
echo "你的 TOKEN = $TOKEN"

mkdir -p /opt/24kvape-src/deploy
cat > /opt/24kvape-src/deploy/rebuild-hook.env <<EOF
STATIC_REBUILD_TOKEN=$TOKEN
STATIC_PUBLISH_DIR=/opt/1panel/www/sites/24kvape.com/index/24kvape-static/static-dist
BUILD_SKIP_PREFLIGHT=1
PORT=9099
HOST=127.0.0.1
DEBOUNCE_MS=60000
EOF

chmod 600 /opt/24kvape-src/deploy/rebuild-hook.env
```

把上面打印的 `TOKEN` 记到记事本（后面 Webhook URL 要用）。

---

## 步骤 C：用 systemd 常驻 hook（推荐）

```bash
sudo tee /etc/systemd/system/24kvape-rebuild-hook.service >/dev/null <<'EOF'
[Unit]
Description=24kvape static rebuild hook
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/24kvape-src
EnvironmentFile=/opt/24kvape-src/deploy/rebuild-hook.env
ExecStart=/usr/bin/node /opt/24kvape-src/scripts/rebuild-hook.mjs
Restart=always
RestartSec=5
# Node 路径若不是 /usr/bin/node，改成 which node 的结果

[Install]
WantedBy=multi-user.target
EOF

# 若 node 不在 /usr/bin/node：
# which node
# 然后改 ExecStart 那一行

sudo systemctl daemon-reload
sudo systemctl enable --now 24kvape-rebuild-hook
sudo systemctl status 24kvape-rebuild-hook --no-pager
```

自检：

```bash
source /opt/24kvape-src/deploy/rebuild-hook.env
curl -s "http://127.0.0.1:9099/status?token=$STATIC_REBUILD_TOKEN"
# 应返回 JSON，含 building / lastResult 等字段
```

---

## 步骤 D：nginx 加反代

1Panel → 网站 → **24kvape.com** → 配置文件，在 `server { }` 里（靠前、和其他 location 一起）粘贴：

```nginx
location = /internal/rebuild {
    proxy_pass http://127.0.0.1:9099/rebuild;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Saleor-Event $http_saleor_event;
    proxy_set_header Saleor-Domain $http_saleor_domain;
    proxy_set_header Saleor-Signature $http_saleor_signature;
    proxy_read_timeout 10s;
}
```

保存 → 重载 nginx。

外网测（把 TOKEN 换成你的）：

```bash
curl -sS -X POST "https://24kvape.com/internal/rebuild?token=你的TOKEN"
# 应返回：{"accepted":true,"debounceMs":60000,...}
```

约 1 分钟后：

```bash
curl -s "http://127.0.0.1:9099/status?token=你的TOKEN"
# lastResult.ok 应为 true
```

---

## 步骤 E：Saleor 建 Webhook（新品才会自动触发）

打开 **https://a.lynkadmin.com/dashboard**（或你们的 Dashboard）

1. 进入 **Configuration（配置）→ Webhooks**  
   （有的版本在 Settings / 开发者 附近；没有「Webhooks」菜单时：用任意已安装 App 的 Webhook，或 Configuration → Webhooks）
2. **Create webhook**
3. 填写：

| 字段 | 填什么 |
|------|--------|
| Name | `24kvape-static-rebuild` |
| Target URL | `https://24kvape.com/internal/rebuild?token=你的TOKEN` |
| 勾选事件 | `PRODUCT_CREATED`、`PRODUCT_UPDATED`、`PRODUCT_DELETED`、`PRODUCT_VARIANT_CREATED`、`PRODUCT_VARIANT_UPDATED` |

4. Save

---

## 步骤 F：验收

1. Dashboard 新建一个测试商品（或改一个已有商品名保存）
2. 等 **约 60–90 秒**（防抖 + 构建时间，商品多会更久）
3. 打开 `https://24kvape.com/products/你的-slug`  
4. 或看日志：

```bash
sudo journalctl -u 24kvape-rebuild-hook -f
```

应看到 `已排队` → `开始打包` → `已发布到 ...` → `打包结束 exit=0`。

---

## 可选：Stock 插件也触发

Stock 容器加环境变量后重启：

```text
STATIC_REBUILD_HOOK_URL=https://24kvape.com/internal/rebuild?token=你的TOKEN
```

保存运营 Banner/配置时也会重建。

---

## 常见问题

| 现象 | 处理 |
|------|------|
| `status` 连不上 | `systemctl status 24kvape-rebuild-hook`，看 Node 路径、env 文件 |
| POST 外网 404 | nginx 没贴 `/internal/rebuild` 或没 reload |
| POST 401 | token 和 Webhook URL 里不一致 |
| `lastResult.ok: false` | `journalctl -u 24kvape-rebuild-hook -n 100` 看构建报错；先在 `/opt/24kvape-src` 手动 `npm run build:static -- --skip-preflight` |
| 构建成功但线上没变 | 检查 `STATIC_PUBLISH_DIR` 是否等于站点真正的 `root` |
| 不想等 Webhook | 手动：`curl -X POST "https://24kvape.com/internal/rebuild?token=TOKEN"` |

---

## 和「手工 zip」的关系

- 配好本手册后：**新品/改商品 → 自动构建并同步到 static-dist**，一般不用再传 zip。  
- 大改前台代码（组件/样式）仍建议在本机改完，同步源码到 `/opt/24kvape-src` 后再触发一次 rebuild（或等 Webhook）。
