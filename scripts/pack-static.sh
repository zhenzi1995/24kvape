#!/usr/bin/env bash
# 打包纯静态前台（nginx 直出），依赖已有 static-dist/
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="${ROOT}/dist"
STAMP="$(date +%Y%m%d-%H%M%S)"
PKG_NAME="24kvape-static-${STAMP}"
STAGE="${OUT_DIR}/${PKG_NAME}"
ZIP_FILE="${OUT_DIR}/${PKG_NAME}.zip"
SRC="${ROOT}/static-dist"

if [[ ! -d "${SRC}" ]] || [[ ! -f "${SRC}/_build.json" ]]; then
  echo "✗ 没有可用的 static-dist/，先执行："
  echo "    COMMENTS_API_URL=... NEXT_PUBLIC_COMMENTS_API_URL=... npm run build:static -- --skip-preflight"
  exit 1
fi

mkdir -p "${OUT_DIR}"
rm -rf "${STAGE}"
mkdir -p "${STAGE}/static-dist" "${STAGE}/deploy"

echo "→ 复制静态产物（排除 Mac 垃圾文件）..."
rsync -a --delete \
  --exclude '.DS_Store' \
  --exclude '._*' \
  --exclude 'Thumbs.db' \
  --exclude '__MACOSX' \
  "${SRC}/" "${STAGE}/static-dist/"
# 根目录若仍被带入，再清一次
find "${STAGE}/static-dist" \( -name '.DS_Store' -o -name 'Thumbs.db' -o -name '._*' \) -delete 2>/dev/null || true
cp "${ROOT}/deploy/nginx.static.conf" "${STAGE}/deploy/"
cp "${ROOT}/deploy/security-headers.conf" "${STAGE}/deploy/"
cp "${ROOT}/deploy/1panel-nginx-snippet.conf" "${STAGE}/deploy/"
if [[ -f "${ROOT}/deploy/chatwoot-embed-fix.txt" ]]; then
  cp "${ROOT}/deploy/chatwoot-embed-fix.txt" "${STAGE}/deploy/"
fi

cat > "${STAGE}/README-DEPLOY.txt" <<'EOF'
24kvape 前台 — 纯静态 nginx 部署包
====================================

产物来自 scripts/build-static.mjs，没有 Node 服务。

★ 目录
  .../24kvape.com/index/24kvape-static/
      deploy/
      static-dist/             ← nginx root 只指这里

★ 管理后台：https://a.lynkadmin.com/dashboard
  （本站 /dashboard → 301；见 deploy/1panel-nginx-snippet.conf）

★ 登录：直跳 https://auth.lynkhex.com/sign-in?app_id=bxppgfiek3jsjtmadbj5k
  （不要加本站 /api/login 反代）
  部署后请清浏览器站点数据，否则旧 JS 仍会打 /api/login 并 404

1. 解压 zip，覆盖 24kvape-static/static-dist/
2. 贴 deploy/1panel-nginx-snippet.conf（/dashboard 跳转 + 静态缓存）
3. /graphql/、/plugin/、/seo/ 等反代保持原样（旧 /addon、/payment 只保留 301）
4. nginx reload → 浏览器强制刷新
EOF

(
  cd "${OUT_DIR}"
  rm -f "${PKG_NAME}.zip"
  zip -rq "${PKG_NAME}.zip" "${PKG_NAME}"
)

echo "✓ Static storefront: ${ZIP_FILE}"
du -sh "${ZIP_FILE}" | awk '{print "  大小: " $1}'
du -sh "${STAGE}/static-dist" | awk '{print "  解压后约: " $1}'
