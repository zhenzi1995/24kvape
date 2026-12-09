#!/usr/bin/env bash
# 打包 Next.js 前台部署包（不含 node_modules / .next / .env.local）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="${ROOT}/dist"
STAMP="$(date +%Y%m%d-%H%M%S)"
PKG_NAME="24kvape-storefront-${STAMP}"
STAGE="${OUT_DIR}/${PKG_NAME}"
ZIP_FILE="${OUT_DIR}/${PKG_NAME}.zip"

echo "→ 清理旧打包目录..."
rm -rf "${STAGE}"
# 只保留最近 2 个 zip，去掉历史解压目录，避免 dist 膨胀
find "${OUT_DIR}" -maxdepth 1 -type d -name '24kvape-storefront-*' -exec rm -rf {} + 2>/dev/null || true
if [ -d "${OUT_DIR}" ]; then
  ls -t "${OUT_DIR}"/24kvape-storefront-*.zip 2>/dev/null | tail -n +3 | while read -r old; do
    rm -f "${old}"
  done || true
fi
mkdir -p "${STAGE}"

echo "→ 复制项目文件（剔除无关物）..."
rsync -a \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude 'out' \
  --exclude 'dist' \
  --exclude 'static-dist' \
  --exclude 'static-dist.new' \
  --exclude 'static-dist.prev' \
  --exclude '.static-build' \
  --exclude '.ssr-compare' \
  --exclude '.git' \
  --exclude '.venv-banner' \
  --exclude '_legacy_static' \
  --exclude 'docs' \
  --exclude 'logto' \
  --exclude '.env.local' \
  --exclude '.env.production' \
  --exclude '.env*.local' \
  --exclude '.DS_Store' \
  --exclude '._*' \
  --exclude 'Thumbs.db' \
  --exclude '__MACOSX' \
  --exclude 'tsconfig.tsbuildinfo' \
  --exclude 'npm-debug.log*' \
  --exclude '*.log' \
  --exclude 'tmp-*' \
  --exclude 'scripts/build-static.mjs' \
  --exclude 'scripts/serve-static.mjs' \
  --exclude 'scripts/compare-static.mjs' \
  --exclude 'scripts/rebuild-hook.mjs' \
  --exclude 'scripts/pack-static.sh' \
  "${ROOT}/" "${STAGE}/"

mkdir -p "${STAGE}/deploy"
cp -f "${ROOT}/.env.production.example" "${STAGE}/.env.production.example"
cp -f "${ROOT}/deploy/nginx.dynamic.conf" "${STAGE}/deploy/" 2>/dev/null || true
cp -f "${ROOT}/deploy/DYNAMIC.md" "${STAGE}/deploy/" 2>/dev/null || true
cp -f "${ROOT}/deploy/security-headers.conf" "${STAGE}/deploy/" 2>/dev/null || true

find "${STAGE}" \( -name '.DS_Store' -o -name 'Thumbs.db' -o -name '._*' \) -delete 2>/dev/null || true

cat > "${STAGE}/README-DEPLOY.txt" <<'EOF'
24kvape 前台 — 动态 Next 部署包（24kvape 项目）
================================================

本包是源码，不含 node_modules / .next / static-dist。

★ GraphQL 必须同域（构建前写进 .env）：
  NEXT_PUBLIC_SALEOR_API_URL=https://24kvape.com/graphql/
  禁止写成 https://lynkadmin.com/graphql/
  lynkadmin.com 只保留 Dashboard。

1. 解压到服务器，例如 /opt/24kvape
2. cp .env.production.example .env.production
   （或 .env.local；NEXT_PUBLIC_* 必须在 build 前生效）
3. cd /opt/24kvape
   npm ci    # 若 lock 报错则 npm install
   npm run build
4. 启动：
   pm2 start ecosystem.config.js
   # 或 1Panel Node：启动命令 npm start，端口 3030
5. Nginx：
   - 去掉 static-dist 的 root / try_files
   - 参考 deploy/nginx.dynamic.conf：
       /graphql/ /thumbnail/ /media/ → Saleor
       /stock/ /payment/ → 插件
       其余 → http://127.0.0.1:3030
   - /dashboard → 301 https://a.lynkadmin.com/dashboard
6. 自检：Network 里应为 24kvape.com/graphql/，不应再有 lynkadmin.com/graphql/

详见 deploy/DYNAMIC.md
EOF

echo "→ 压缩 zip..."
mkdir -p "${OUT_DIR}"
rm -f "${ZIP_FILE}"
(
  cd "${OUT_DIR}"
  # -y 保留 src/lib 等指向 packages/ 的符号链接
  zip -ryq "${PKG_NAME}.zip" "${PKG_NAME}"
)

echo ""
echo "✓ 打包完成"
echo "  目录: ${STAGE}"
echo "  压缩: ${ZIP_FILE}"
du -sh "${ZIP_FILE}" | awk '{print "  大小: " $1}'
echo ""
echo "上传示例:"
echo "  scp ${ZIP_FILE} debian@188.165.254.15:/opt/"
