/**
 * PM2：动态前台（不要用 build:static）。
 *   cd 本目录 && npm ci && npm run build && pm2 start ecosystem.config.js
 * Next 用 fork 单进程；cluster 会反复崩溃。
 * GraphQL 必须同域：构建前设 NEXT_PUBLIC_SALEOR_API_URL=https://24kvape.com/graphql/
 * Nginx：deploy/nginx.dynamic.conf → 反代 :3030，/graphql/ 仍反代 Saleor。
 */
module.exports = {
  apps: [
    {
      name: '24kvape-storefront',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3030',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '768M',
      env: {
        NODE_ENV: 'production',
        PORT: '3030',
      },
    },
  ],
};
