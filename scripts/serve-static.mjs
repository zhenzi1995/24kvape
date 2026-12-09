#!/usr/bin/env node
/**
 * 本地预览静态包：路由规则与 deploy/nginx.static.conf 保持一致，
 * 用来在上 nginx 之前先在浏览器里验证（水合、软跳转、浏览器内接口）。
 * 没有任何 Node 业务服务：不在静态包里的路径就是 404。
 *
 *   node scripts/serve-static.mjs                  # 8080
 *   PORT=8081 COUNTRY=JP node scripts/serve-static.mjs   # 模拟 Cloudflare 的访客国家
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'static-dist');
const PORT = Number(process.env.PORT ?? 8080);
const COUNTRY = (process.env.COUNTRY ?? '').toUpperCase();
const PLUGIN = (process.env.STOCK_APP_URL ?? 'https://a.lynkadmin.com/plugin').replace(/\/$/, '');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml',
};
const MARKET = /^\/(jp|pl|hu|hr|sk|si|de|at|cz|ro|bg|it|es|pt)(\/|$)/;

function fileIfExists(rel) {
  const path = normalize(join(DIST, rel));
  if (!path.startsWith(DIST)) return null;
  return existsSync(path) && statSync(path).isFile() ? path : null;
}

/** 与 nginx try_files 同序：命中静态文件就发，否则返回 null 交给上游 */
function resolveStatic(pathname) {
  if (pathname === '/') return fileIfExists('/default.html');
  // 软跳转回首页的数据请求：/index.txt、/jp/index.txt
  if (pathname === '/index.txt') return fileIfExists('/default.txt');
  const indexTxt = pathname.match(/^\/([a-z]{2})\/index\.txt$/);
  if (indexTxt) return fileIfExists(`/${indexTxt[1]}.txt`);
  if (MARKET.test(pathname)) return fileIfExists(`${pathname}.html`) ?? fileIfExists(pathname);
  return (
    fileIfExists(pathname) ?? fileIfExists(`/default${pathname}.html`) ?? fileIfExists(`/default${pathname}`)
  );
}

/** 与 nginx 里的 proxy_pass 对应：只转发到插件 / Logto，不转发到任何前台 Node */
async function proxyTo(base, path, req, res, reason) {
  try {
    const upstream = await fetch(`${base}${path}`, {
      method: req.method,
      headers: { ...req.headers, host: new URL(base).host },
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : req,
      duplex: 'half',
      redirect: 'manual',
    });
    const headers = Object.fromEntries(upstream.headers);
    delete headers['content-encoding'];
    delete headers['content-length'];
    headers['x-served-by'] = `proxy (${reason})`;
    res.writeHead(upstream.status, headers);
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    res.writeHead(502, { 'content-type': 'text/plain' });
    res.end(`upstream unreachable: ${error.message}`);
  }
}

function notFound(res) {
  const page = fileIfExists('/404.html');
  res.writeHead(404, { 'content-type': 'text/html; charset=utf-8', 'x-served-by': 'static-dist (404)' });
  res.end(page ? readFileSync(page) : 'Not found');
}

function sendFile(res, file, headers = {}) {
  res.writeHead(200, {
    'content-type': MIME[extname(file)] ?? 'application/octet-stream',
    'x-served-by': 'static-dist',
    ...headers,
  });
  createReadStream(file).pipe(res);
}

createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const pathname = decodeURIComponent(url.pathname);

  if (/^\/eu(\/|$)/.test(pathname)) {
    res.writeHead(301, { location: pathname.replace(/^\/eu/, '/de') + url.search });
    return res.end();
  }
  if (pathname === '/_geo') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'private, no-store' });
    return res.end(JSON.stringify({ detected: COUNTRY }));
  }
  const brand = pathname.match(/^\/api\/brand\/(logo|logo-mark|login-poster)$/);
  if (brand) {
    const nav = url.searchParams.get('theme') === 'nav';
    const file =
      brand[1] === 'login-poster'
        ? fileIfExists('/branding/login-poster.png')
        : fileIfExists(`/_brand/${brand[1] === 'logo' ? 'logo' : 'mark'}-${nav ? 'nav' : 'dark'}.svg`);
    return file ? sendFile(res, file, { 'access-control-allow-origin': '*' }) : notFound(res);
  }
  if (/^\/(sitemap_index\.xml|sitemap\.xml|[a-z]{2}\/sitemap\.xml)$/.test(pathname)) {
    const target = `http://${req.headers.host}${pathname}`;
    return proxyTo(PLUGIN, `/api/public/sitemap?target=${encodeURIComponent(target)}`, req, res, 'plugin');
  }
  if (pathname.startsWith('/api/') || pathname.startsWith('/_next/image')) return notFound(res);

  const file = resolveStatic(pathname);
  if (!file) return notFound(res);

  const headers = {
    'cache-control': pathname.startsWith('/_next/static/')
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=0, must-revalidate',
  };
  if (req.method === 'HEAD') {
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', ...headers });
    return res.end();
  }
  sendFile(res, file, headers);
}).listen(PORT, () => console.log(`static preview on http://localhost:${PORT}（纯静态，无 Node 后端）`));
