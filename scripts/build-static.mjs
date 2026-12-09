#!/usr/bin/env node
/**
 * 前台静态打包：把每个市场预渲染成真实 HTML，交给 nginx 直接发。
 *
 *   node scripts/build-static.mjs                      # 构建全部已开市场
 *   node scripts/build-static.mjs --markets=default,jp # 只构建指定市场
 *   node scripts/build-static.mjs --keep-work          # 保留 .static-build 便于排查
 *
 * 做法：
 *  - 在 .static-build 里放一份源码副本，源码本身一行不改；
 *  - 副本里去掉必须有服务端的部分（开发用 middleware、搜索页换成客户端壳），
 *  - 一个市场构建一次（构建期没有请求头/cookie，市场与语言由 STATIC_MARKET 决定）；
 *  - 产物合并到 static-dist/：/<market>/... 页面、/_next 资源、public 文件。
 *
 * 环境变量：读取 store/.env.static（没有则用 .env.production.example，且不含任何密钥）。
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WORK = join(ROOT, '.static-build');
/** 先产出到临时目录，所有保护校验通过后才原子替换 static-dist，失败时线上那份不动 */
const FINAL = join(ROOT, 'static-dist');
const OUT = join(ROOT, 'static-dist.new');

const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const hasFlag = (name) => args.includes(`--${name}`);

function log(message) {
  console.log(`\x1b[36m[static]\x1b[0m ${message}`);
}

function parseEnvFile(file) {
  const env = {};
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !line.trim().startsWith('#')) env[match[1]] = match[2];
  }
  return env;
}

/** 构建环境：绝不带评论后台账号等服务端密钥 */
function loadBuildEnv() {
  const file = existsSync(join(ROOT, '.env.static'))
    ? join(ROOT, '.env.static')
    : join(ROOT, '.env.production.example');
  log(`环境变量来自 ${file.replace(`${ROOT}/`, '')}`);
  const env = parseEnvFile(file);
  // 白名单：前台代码只读这些变量（全是公开地址/开关），其它一律不带进构建
  const allowed = /^(NEXT_PUBLIC_|COMMENTS_CHANNEL_)|^(COD_APP_URL|COMMENTS_API_URL|COMMENTS_API_ENABLED|STOCK_APP_URL)$/;
  for (const key of Object.keys(env)) {
    if (!allowed.test(key)) delete env[key];
  }
  // 浏览器里直接调这些服务，只能读 NEXT_PUBLIC_*：服务端那份地址同步给浏览器（只是地址）
  const publicOf = { COMMENTS_API_URL: 'NEXT_PUBLIC_COMMENTS_API_URL', STOCK_APP_URL: 'NEXT_PUBLIC_STOCK_APP_URL', COD_APP_URL: 'NEXT_PUBLIC_COD_APP_URL' };
  for (const [server, browser] of Object.entries(publicOf)) {
    if (env[server] && !env[browser]) env[browser] = env[server];
  }
  return env;
}

/** 拉取一次 storefront-config（市场列表 + 首屏 Banner 快照共用） */
async function fetchStorefrontConfig(buildEnv) {
  const stockUrl = (buildEnv.STOCK_APP_URL ?? '').replace(/\/$/, '');
  if (!stockUrl) return null;
  try {
    const res = await fetch(`${stockUrl}/api/public/storefront-config`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.settings ?? null;
  } catch {
    return null;
  }
}

/** 已开的本地市场：优先问 Stock 插件的公开配置，没有就用代码默认 */
async function resolveMarkets(buildEnv) {
  const forced = flag('markets');
  if (forced) return forced.split(',').map((m) => m.trim().toLowerCase()).filter(Boolean);

  let codes = null;
  const settings = await fetchStorefrontConfig(buildEnv);
  if (settings) {
    codes = settings.localMarkets?.enabledCodes ?? null;
    if (codes) log(`已开市场来自 Stock 插件：${codes.join(',')}`);
  }
  if (!codes) {
    const source = readFileSync(join(ROOT, 'src/config/markets.enabled.ts'), 'utf8');
    codes = [...source.matchAll(/'([A-Z]{2})'/g)].map((m) => m[1]);
    log(`已开市场来自 markets.enabled.ts：${codes.join(',')}`);
  }
  return ['default', ...codes.map((c) => c.toLowerCase())];
}

/**
 * 把运营配置写进构建目录，供 SSR 把真实 Banner URL 打进 HTML（避免等客户端、也避免回退 1.7MB 内置 PNG）。
 */
async function injectOpsSnapshot(buildEnv) {
  const settings = (await fetchStorefrontConfig(buildEnv)) ?? {};
  const dir = join(WORK, 'src/data');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'storefront-ops.build.json'), `${JSON.stringify(settings)}\n`);
  const n = Array.isArray(settings.banners) ? settings.banners.length : 0;
  if (n > 0) log(`已写入运营 Banner 快照：${n} 张`);
  else log('运营 Banner 快照为空，首屏将回退内置图');
}

function run(command, commandArgs, options) {
  const result = spawnSync(command, commandArgs, { stdio: 'inherit', ...options });
  if (result.status !== 0) {
    throw new Error(`${command} ${commandArgs.join(' ')} 退出码 ${result.status}`);
  }
}

function syncSource() {
  mkdirSync(WORK, { recursive: true });
  // 每个市场都从干净状态开始，避免上一个市场的 fetch 缓存串到下一个
  for (const entry of readdirSync(WORK)) {
    if (entry === 'node_modules') continue;
    rmSync(join(WORK, entry), { recursive: true, force: true });
  }
  const skip = new Set([
    'node_modules', '.next', 'out', 'dist', 'static-dist', '.static-build',
    '_legacy_static', 'docs', '.git', '.DS_Store',
  ]);
  for (const entry of readdirSync(ROOT)) {
    if (skip.has(entry) || entry.startsWith('.env') || entry.startsWith('tmp-')) continue;
    cpSync(join(ROOT, entry), join(WORK, entry), { recursive: true });
  }
  if (!existsSync(join(WORK, 'node_modules'))) {
    symlinkSync(join(ROOT, 'node_modules'), join(WORK, 'node_modules'), 'dir');
  }
}

function patchFile(file, transform) {
  const path = join(WORK, file);
  if (!existsSync(path)) throw new Error(`静态打包要改的文件不存在：${file}`);
  const before = readFileSync(path, 'utf8');
  const after = transform(before);
  if (after === before) throw new Error(`静态打包补丁没有生效：${file}`);
  writeFileSync(path, after);
}

function applyStaticPatches() {
  // 1) 必须有服务端的部分不进静态包
  // （前台已没有 /api 和站点地图路由，只剩开发用的 middleware）
  // /_geo 是 Route Handler，静态导出不支持 → 线上由 nginx/1panel snippet 提供
  rmSync(join(WORK, 'src/middleware.ts'), { force: true });
  rmSync(join(WORK, 'src/app/_geo'), { recursive: true, force: true });
  // 静态站没有 Node 运行时；/api/* 由 nginx 直接 404，不能让 output: export 去收集
  rmSync(join(WORK, 'src/app/api'), { recursive: true, force: true });

  // 2) 政策页原先为了读 cookie 语言用 force-dynamic，静态包不需要
  patchFile('src/app/[market]/policies/[slug]/page.tsx', (s) =>
    s.replace(/^export const dynamic = 'force-dynamic';\n/m, ''),
  );

  // 3) 给动态路由挂上预渲染清单（插文件顶部，避免 Next 15 漏识别文末 export）
  const addParams = (file, importName, call) =>
    patchFile(file, (s) =>
      `import { ${importName} as __staticParams } from '@/lib/static-params';\n` +
      `export const dynamicParams = false;\n` +
      `export async function generateStaticParams() { return ${call}; }\n\n` +
      s,
    );
  addParams('src/app/[market]/layout.tsx', 'staticMarketParams', '__staticParams()');
  addParams('src/app/[market]/products/[slug]/page.tsx', 'staticProductParams', 'await __staticParams()');
  addParams('src/app/[market]/brand/[slug]/page.tsx', 'staticBrandParams', '__staticParams()');
  addParams('src/app/[market]/categories/[slug]/page.tsx', 'staticCategoryParams', 'await __staticParams()');
  addParams('src/app/[market]/collections/[slug]/page.tsx', 'staticCollectionParams', '__staticParams()');
  addParams('src/app/[market]/policies/[slug]/page.tsx', 'staticPolicyParams', '__staticParams()');

  // robots.txt 在静态导出里必须显式声明为静态
  patchFile('src/app/robots.ts', (s) => `${s}\nexport const dynamic = 'force-static';\n`);

  // 4) 静态导出专用 next 配置（安全头、缓存头改由 nginx 负责）
  // outputFileTracingRoot 钉死构建副本，避免上层 monorepo lockfile 让 Next 扫到未打补丁的源码
  writeFileSync(
    join(WORK, 'next.config.ts'),
    `import type { NextConfig } from 'next';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: false,
  poweredByHeader: false,
  compress: true,
  htmlLimitedBots: /.*/,
  images: { unoptimized: true },
  compiler: { removeConsole: { exclude: ['error', 'warn'] } },
  // 钉死构建副本为项目根，避免上层 monorepo lockfile 让 App Router 扫到未打补丁的源码
  outputFileTracingRoot: dir,
  turbopack: { root: dir },
  experimental: { optimizePackageImports: ['@logto/react', '@logto/browser', '@logto/client'] },
};
export default nextConfig;
`,
  );
  rmSync(join(WORK, 'next.config.js'), { force: true });
  rmSync(join(WORK, 'next.config.mjs'), { force: true });
}

function mergeOutput(market, isFirst) {
  const out = join(WORK, 'out');
  if (!existsSync(out)) throw new Error('没有找到 out/，构建可能失败');
  mkdirSync(OUT, { recursive: true });

  cpSync(join(out, market), join(OUT, market), { recursive: true });
  // 市场首页在 out 根目录：/jp → jp.html，页面间软跳转的数据 → jp.txt
  for (const ext of ['html', 'txt']) {
    const file = join(out, `${market}.${ext}`);
    if (existsSync(file)) cpSync(file, join(OUT, `${market}.${ext}`));
  }
  // 各市场构建的 _next 文件名带内容哈希，直接合并；同名同内容不会冲突
  cpSync(join(out, '_next'), join(OUT, '_next'), { recursive: true, force: false });

  if (isFirst) {
    for (const entry of readdirSync(out)) {
      if (entry === '_next' || entry === market) continue;
      // 市场目录与市场首页由 mergeOutput 上面按市场处理
      if (entry === `${market}.html` || entry === `${market}.txt`) continue;
      cpSync(join(out, entry), join(OUT, entry), { recursive: true });
    }
  }
}

/** 品牌图（/api/brand/* 的静态文件）在 public/_brand，随 public 一起导出；这里只确认没丢 */
function verifyBrandAssets() {
  for (const file of ['logo-dark', 'logo-nav', 'mark-dark', 'mark-nav']) {
    if (!existsSync(join(ROOT, 'public/_brand', `${file}.svg`))) {
      throw new Error(`缺少品牌图 public/_brand/${file}.svg`);
    }
  }
  if (!existsSync(join(ROOT, 'public/branding/login-poster.png'))) {
    throw new Error('缺少 public/branding/login-poster.png');
  }
}

function countHtml(dir) {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) count += countHtml(path);
    else if (entry.name.endsWith('.html')) count += 1;
  }
  return count;
}

/** 构建期依赖的服务必须都可达，否则会把「空配置、没有评论」的页面固化进静态包 */
async function preflight(buildEnv) {
  // 进程环境变量优先于 env 文件（与 Next 的规则一致）
  const env = { ...buildEnv };
  for (const key of ['STOCK_APP_URL', 'COMMENTS_API_URL', 'NEXT_PUBLIC_SALEOR_API_URL']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  const problems = [];
  const probe = async (label, task) => {
    try {
      const message = await task();
      if (message) problems.push(`${label}：${message}`);
      else log(`预检通过：${label}`);
    } catch (error) {
      problems.push(`${label}：${error.message}`);
    }
  };

  await probe('Saleor GraphQL', async () => {
    const res = await fetch(env.NEXT_PUBLIC_SALEOR_API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: '{ shop { name } }' }),
      signal: AbortSignal.timeout(10_000),
    });
    const json = await res.json();
    return json?.data?.shop ? '' : `返回异常（HTTP ${res.status}）`;
  });

  await probe('Stock 插件运营配置（横幅/导航/联系方式/GA）', async () => {
    const base = (env.STOCK_APP_URL ?? '').replace(/\/$/, '');
    if (!base) return '没有配置 STOCK_APP_URL';
    try {
      const res = await fetch(`${base}/api/public/storefront-config`, { signal: AbortSignal.timeout(10_000) });
      if (res.ok && (await res.json())?.settings) return '';
      return `不可达（HTTP ${res.status}）`;
    } catch (error) {
      return `不可达（${error.message}）`;
    }
  });

  await probe('评论系统（评论结构化数据来源）', async () => {
    const base = (env.COMMENTS_API_URL ?? '').replace(/\/$/, '');
    if (!base) return '没有配置 COMMENTS_API_URL';
    const res = await fetch(`${base}/comments?channelSlug=global-market&productSku=healthcheck&page=1&pageSize=1`, {
      signal: AbortSignal.timeout(10_000),
    });
    return res.status >= 500 ? `HTTP ${res.status}` : '';
  });

  if (problems.length === 0) return;
  console.error('\n\x1b[31m[static] 预检失败，已停止（不会产生也不会替换任何静态包）：\x1b[0m');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error('  这些服务恢复后再构建；确实要用默认值构建时加 --skip-preflight\n');
  process.exit(2);
}

function walkHtml(dir, visit) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(path, visit);
    else if (entry.name.endsWith('.html')) visit(path);
  }
}

/** 统计商品页数量与带评论结构化数据的页数 */
function countProductPages(dir) {
  const stats = { products: 0, withReviews: 0 };
  const productsDir = join(dir, 'products');
  if (!existsSync(productsDir)) return stats;
  walkHtml(productsDir, (file) => {
    stats.products += 1;
    if (readFileSync(file, 'utf8').includes('"aggregateRating"')) stats.withReviews += 1;
  });
  return stats;
}

/**
 * 国际站首页软跳转请求 /index.txt，本地市场请求 /jp/index.txt。
 * 构建产物是 default.txt / jp.txt，这里再写一份别名，避免线上 nginx 没配 rewrite 时 404。
 */
function aliasRscIndexFiles(dir, markets) {
  const rootTxt = join(dir, 'default.txt');
  if (existsSync(rootTxt)) {
    cpSync(rootTxt, join(dir, 'index.txt'));
    log('已生成 index.txt（← default.txt）');
  }
  for (const market of markets) {
    if (market === 'default') continue;
    const src = join(dir, `${market}.txt`);
    if (!existsSync(src)) continue;
    const destDir = join(dir, market);
    mkdirSync(destDir, { recursive: true });
    cpSync(src, join(destDir, 'index.txt'));
  }
}

/** 发布前的保护：商品页不能没了，评论结构化数据也不能比上一版明显少 */
function verifyBeforePublish(summary, markets) {
  const previous = existsSync(join(FINAL, '_build.json'))
    ? JSON.parse(readFileSync(join(FINAL, '_build.json'), 'utf8'))
    : null;
  const problems = [];

  for (const market of markets) {
    const now = summary[market];
    if (now.products === 0) problems.push(`${market}：没有任何商品页`);
    const before = previous?.pages?.[market];
    if (before?.withReviews > 0 && now.withReviews < before.withReviews * 0.8) {
      problems.push(
        `${market}：带评论结构化数据的商品页从 ${before.withReviews} 降到 ${now.withReviews}（评论系统可能没取全）`,
      );
    }
    if (before?.products > 0 && now.products < before.products * 0.8) {
      problems.push(`${market}：商品页从 ${before.products} 降到 ${now.products}`);
    }
  }
  if (problems.length === 0) return;
  console.error('\n\x1b[31m[static] 发布前校验失败，线上静态包保持不变：\x1b[0m');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(`  临时产物留在 ${OUT.replace(`${ROOT}/`, '')}，排查后可删除；确认无误可加 --force 发布\n`);
  if (!hasFlag('force')) process.exit(3);
}

async function main() {
  const startedAt = Date.now();
  const buildEnv = loadBuildEnv();
  const markets = await resolveMarkets(buildEnv);
  log(`要构建的市场：${markets.join(', ')}`);
  if (!hasFlag('skip-preflight')) await preflight(buildEnv);

  rmSync(OUT, { recursive: true, force: true });
  const summary = {};

  for (const [index, market] of markets.entries()) {
    log(`—— 构建市场 ${market}（${index + 1}/${markets.length}）——`);
    syncSource();
    applyStaticPatches();
    await injectOpsSnapshot(buildEnv);
    writeFileSync(
      join(WORK, '.env.production.local'),
      Object.entries(buildEnv).map(([k, v]) => `${k}=${v}`).join('\n') + '\n',
    );

    // 上层 /saleor/package-lock.json 会让 Next 15 把 workspace root 推到 monorepo，
    // 从而读到未打 generateStaticParams 补丁的源码。构建期间临时挪开。
    const parentLock = resolve(ROOT, '../package-lock.json');
    const parentLockBak = `${parentLock}.static-build-bak`;
    let movedParentLock = false;
    if (existsSync(parentLock) && !existsSync(parentLockBak)) {
      renameSync(parentLock, parentLockBak);
      movedParentLock = true;
    }
    try {
      run(process.execPath, [join(WORK, 'node_modules/next/dist/bin/next'), 'build'], {
        cwd: WORK,
        env: {
          ...process.env,
          NODE_ENV: 'production',
          STATIC_EXPORT: '1',
          STATIC_MARKET: market,
          NEXT_PUBLIC_STATIC_EXPORT: '1',
          NEXT_TELEMETRY_DISABLED: '1',
        },
      });
    } finally {
      if (movedParentLock && existsSync(parentLockBak)) {
        renameSync(parentLockBak, parentLock);
      }
    }

    mergeOutput(market, index === 0);
    if (index === 0) verifyBrandAssets();
    summary[market] = {
      pages: countHtml(join(OUT, market)),
      ...countProductPages(join(OUT, market)),
    };
    const s = summary[market];
    log(`市场 ${market}：${s.pages} 个页面，商品页 ${s.products}（带评论结构化数据 ${s.withReviews}）`);
  }

  verifyBeforePublish(summary, markets);

  // Next 软跳转会请求 /index.txt、/jp/index.txt；打包产物实际是 default.txt、jp.txt
  aliasRscIndexFiles(OUT, markets);

  writeFileSync(
    join(OUT, '_build.json'),
    JSON.stringify({ builtAt: new Date().toISOString(), pages: summary }, null, 2),
  );

  // 原子替换：旧包改名保留一份，新包换上；失败时线上那份不动
  const backup = `${FINAL}.prev`;
  rmSync(backup, { recursive: true, force: true });
  if (existsSync(FINAL)) renameSync(FINAL, backup);
  renameSync(OUT, FINAL);
  if (!hasFlag('keep-work')) rmSync(WORK, { recursive: true, force: true });
  log(`完成，用时 ${Math.round((Date.now() - startedAt) / 1000)}s，产物在 static-dist/（上一版在 static-dist.prev/ 可秒回滚）`);
}

main().catch((error) => {
  console.error(`\x1b[31m[static] 失败：${error.message}\x1b[0m`);
  process.exit(1);
});
