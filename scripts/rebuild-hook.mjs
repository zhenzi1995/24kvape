#!/usr/bin/env node
/**
 * 重新打包触发器：收到通知后（防抖）跑 scripts/build-static.mjs，可选同步到 nginx 目录。
 *
 *   STATIC_REBUILD_TOKEN=xxx node scripts/rebuild-hook.mjs
 *
 * 环境变量：
 *   STATIC_REBUILD_TOKEN   必填，URL ?token= 或头 X-Rebuild-Token / Authorization: Bearer
 *   PORT                   默认 9099
 *   HOST                   默认 127.0.0.1（仅本机；由 nginx 反代）
 *   DEBOUNCE_MS            默认 60000（多次上架合并成一次构建）
 *   STATIC_PUBLISH_DIR     可选；构建成功后把 static-dist/ 同步到该目录（nginx root）
 *   BUILD_SKIP_PREFLIGHT   设为 1 时构建带 --skip-preflight
 *
 * 触发（POST /rebuild?token=xxx，body 可空）：
 *   - Saleor Webhook：PRODUCT_CREATED / PRODUCT_UPDATED / …
 *   - Stock 插件 STATIC_REBUILD_HOOK_URL（保存运营配置）
 *   - cron：curl -X POST 'http://127.0.0.1:9099/rebuild?token=xxx'
 *
 *   GET /status?token=xxx → 当前状态
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TOKEN = process.env.STATIC_REBUILD_TOKEN ?? '';
const PORT = Number(process.env.PORT ?? 9099);
const HOST = process.env.HOST ?? '127.0.0.1';
const DEBOUNCE_MS = Number(process.env.DEBOUNCE_MS ?? 60_000);
const PUBLISH_DIR = (process.env.STATIC_PUBLISH_DIR ?? '').trim();
const SKIP_PREFLIGHT = process.env.BUILD_SKIP_PREFLIGHT === '1';

if (!TOKEN) {
  console.error('必须设置 STATIC_REBUILD_TOKEN');
  process.exit(1);
}

const state = {
  building: false,
  pending: false,
  lastTriggerAt: null,
  lastReason: null,
  lastResult: null,
};
let timer = null;

function readBody(req) {
  return new Promise((resolveBody) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      try {
        resolveBody(raw ? JSON.parse(raw) : null);
      } catch {
        resolveBody({ raw: raw.slice(0, 200) });
      }
    });
    req.on('error', () => resolveBody(null));
  });
}

function tokenOk(req, url) {
  const q = url.searchParams.get('token');
  if (q && q === TOKEN) return true;
  const h = req.headers['x-rebuild-token'];
  if (typeof h === 'string' && h === TOKEN) return true;
  const auth = req.headers.authorization;
  if (typeof auth === 'string') {
    const m = auth.match(/^Bearer\s+(.+)$/i);
    if (m && m[1] === TOKEN) return true;
  }
  return false;
}

function publishStaticDist() {
  if (!PUBLISH_DIR) return { skipped: true };
  const src = join(ROOT, 'static-dist');
  if (!existsSync(src) || !existsSync(join(src, '_build.json'))) {
    return { ok: false, error: 'static-dist 不可用' };
  }
  // rsync 优先；没有则 cp -a
  const rsync = spawnSync(
    'rsync',
    ['-a', '--delete', '--exclude', '.DS_Store', `${src}/`, `${PUBLISH_DIR}/`],
    { encoding: 'utf8' },
  );
  if (rsync.status === 0) return { ok: true, method: 'rsync', dir: PUBLISH_DIR };
  const cp = spawnSync('cp', ['-a', `${src}/.`, PUBLISH_DIR], { encoding: 'utf8' });
  if (cp.status === 0) return { ok: true, method: 'cp', dir: PUBLISH_DIR };
  return {
    ok: false,
    error: (rsync.stderr || cp.stderr || 'publish failed').toString().slice(0, 300),
  };
}

function runBuild() {
  if (state.building) {
    state.pending = true;
    return;
  }
  state.building = true;
  state.pending = false;
  const startedAt = Date.now();
  const reason = state.lastReason || 'unspecified';
  console.log(`[hook] 开始打包 reason=${reason} ${new Date().toISOString()}`);

  const args = [join(ROOT, 'scripts/build-static.mjs')];
  if (SKIP_PREFLIGHT) args.push('--skip-preflight');

  const child = spawn(process.execPath, args, {
    cwd: ROOT,
    stdio: 'inherit',
    env: process.env,
  });
  child.on('exit', (code) => {
    let publish = null;
    if (code === 0) {
      publish = publishStaticDist();
      if (publish && publish.ok === false) {
        console.error(`[hook] 发布失败: ${publish.error}`);
      } else if (publish && publish.ok) {
        console.log(`[hook] 已发布到 ${publish.dir} (${publish.method})`);
      }
    }
    state.building = false;
    state.lastResult = {
      ok: code === 0 && (!publish || publish.skipped || publish.ok),
      exitCode: code,
      seconds: Math.round((Date.now() - startedAt) / 1000),
      finishedAt: new Date().toISOString(),
      reason,
      publish,
    };
    console.log(`[hook] 打包结束 exit=${code}`);
    if (state.pending) schedule(state.lastReason || 'pending-retry');
  });
}

function schedule(reason) {
  state.lastTriggerAt = new Date().toISOString();
  state.lastReason = reason || state.lastReason;
  clearTimeout(timer);
  timer = setTimeout(runBuild, DEBOUNCE_MS);
  console.log(
    `[hook] 已排队 reason=${state.lastReason}，${DEBOUNCE_MS / 1000}s 后构建`,
  );
}

createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${HOST}`);
  const json = (status, body) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };

  if (!tokenOk(req, url)) return json(401, { error: 'unauthorized' });

  if (req.method === 'POST' && (url.pathname === '/rebuild' || url.pathname === '/')) {
    const body = await readBody(req);
    const reason =
      (body && (body.reason || body.type || body.event_type)) ||
      req.headers['saleor-event'] ||
      'post';
    if (state.building) state.pending = true;
    else schedule(String(reason));
    return json(202, {
      accepted: true,
      debounceMs: DEBOUNCE_MS,
      building: state.building,
      reason: String(reason),
    });
  }

  if (req.method === 'GET' && url.pathname === '/status') {
    return json(200, {
      ...state,
      publishDir: PUBLISH_DIR || null,
      debounceMs: DEBOUNCE_MS,
    });
  }

  return json(404, { error: 'not found' });
}).listen(PORT, HOST, () => {
  console.log(
    `[hook] 监听 ${HOST}:${PORT}，防抖 ${DEBOUNCE_MS / 1000}s` +
      (PUBLISH_DIR ? `，发布→ ${PUBLISH_DIR}` : '（未设 STATIC_PUBLISH_DIR）'),
  );
});
