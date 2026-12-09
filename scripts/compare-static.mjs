#!/usr/bin/env node
/**
 * 静态包 vs 现网 SSR：逐页对比 SEO 相关输出，确认切到 nginx 不影响收录。
 *
 *   node scripts/compare-static.mjs --ssr=http://127.0.0.1:3030 \
 *        --pages=/,/shop,/jp,/jp/products/xxx
 *   node scripts/compare-static.mjs --ssr=... --auto      # 每个市场自动抽样
 *
 * 比较：<html lang>、title、description、canonical、robots、hreflang、OG/Twitter、
 *       全部 JSON-LD（逐字段深比较）、h1、站内链接集合、LCP 预加载图。
 * 不比较：Next 的内联脚本/哈希文件名（天然不同）。
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'static-dist');
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);
const SSR = String(args.ssr ?? 'http://127.0.0.1:3030').replace(/\/$/, '');
const MARKETS = readdirSync(DIST).filter((m) => /^[a-z]{2}$/.test(m) || m === 'default');

function staticFileFor(path) {
  const clean = path.split('?')[0].replace(/\/$/, '') || '/';
  const first = clean.split('/')[1];
  const isMarket = first && first !== 'default' && existsSync(join(DIST, `${first}.html`));
  const base = isMarket ? clean : clean === '/' ? '/default' : `/default${clean}`;
  const file = join(DIST, `${base}.html`);
  return existsSync(file) ? file : null;
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
const pick = (html, re) => [...html.matchAll(re)].map((m) => decode(m[1] ?? '').trim());

function extract(html) {
  const head = html.split('</head>')[0] ?? html;
  const meta = (attr, name) =>
    pick(html, new RegExp(`<meta[^>]*${attr}="${name}"[^>]*content="([^"]*)"`, 'g'))
      .concat(pick(html, new RegExp(`<meta[^>]*content="([^"]*)"[^>]*${attr}="${name}"`, 'g')));
  const jsonld = pick(html, /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)
    .map((raw) => {
      try { return JSON.parse(raw.replace(/\\u003c/g, '<')); } catch { return { __parseError: raw.slice(0, 80) }; }
    })
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const og = {};
  for (const name of ['og:title', 'og:description', 'og:url', 'og:image', 'og:locale', 'og:type', 'og:site_name']) {
    og[name] = meta('property', name);
  }
  const tw = {};
  for (const name of ['twitter:title', 'twitter:description', 'twitter:image', 'twitter:card']) {
    tw[name] = meta('name', name);
  }
  return {
    lang: pick(html, /<html[^>]*lang="([^"]*)"/g),
    titleInHead: /<title>/.test(head),
    title: pick(html, /<title>([\s\S]*?)<\/title>/g),
    description: meta('name', 'description'),
    canonical: pick(html, /<link rel="canonical" href="([^"]*)"/g),
    robots: meta('name', 'robots'),
    hreflang: pick(html, /<link rel="alternate" hrefLang="([^"]*)" href="([^"]*)"/gi)
      .length
      ? [...html.matchAll(/<link rel="alternate" hrefLang="([^"]*)" href="([^"]*)"/gi)].map((m) => `${m[1]}=${m[2]}`).sort()
      : [...html.matchAll(/<link rel="alternate" href="([^"]*)" hrefLang="([^"]*)"/gi)].map((m) => `${m[2]}=${m[1]}`).sort(),
    og,
    tw,
    jsonld,
    h1: pick(html, /<h1[^>]*>([\s\S]*?)<\/h1>/g).map((t) => t.replace(/<[^>]+>/g, '').trim()),
    links: [...new Set(pick(html, /<a [^>]*href="([^"#?][^"]*)"/g))].sort(),
    // 预加载提示的先后顺序由 React 决定，只比较集合
    preloadImages: pick(html, /<link rel="preload" as="image" href="([^"]*)"/g).sort(),
  };
}

function diff(a, b, path = '') {
  if (JSON.stringify(a) === JSON.stringify(b)) return [];
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].flatMap((k) => diff(a[k], b[k], `${path}.${k}`));
  }
  return [`${path}\n      SSR   : ${JSON.stringify(a)?.slice(0, 220)}\n      静态  : ${JSON.stringify(b)?.slice(0, 220)}`];
}

async function samplePaths() {
  const paths = [];
  for (const market of MARKETS) {
    const prefix = market === 'default' ? '' : `/${market}`;
    paths.push(prefix || '/', `${prefix}/shop`, `${prefix}/about`, `${prefix}/policies/returns`);
    const dir = join(DIST, market === 'default' ? 'default' : market, 'products');
    if (existsSync(dir)) {
      const slugs = readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => f.replace('.html', ''));
      for (const slug of slugs.slice(0, 2)) paths.push(`${prefix}/products/${slug}`);
    }
  }
  return paths;
}

const paths = args.auto ? await samplePaths() : String(args.pages ?? '/').split(',');
let failed = 0;

for (const path of paths) {
  const file = staticFileFor(path);
  if (!file) { console.log(`✗ ${path}  静态包里没有这个页面`); failed += 1; continue; }

  let ssrHtml;
  try {
    const res = await fetch(`${SSR}${path}`, { headers: { 'user-agent': 'Googlebot/2.1' } });
    ssrHtml = await res.text();
    if (!res.ok) { console.log(`✗ ${path}  SSR 返回 ${res.status}`); failed += 1; continue; }
  } catch (error) {
    console.log(`✗ ${path}  请求 SSR 失败：${error.message}`); failed += 1; continue;
  }

  const a = extract(ssrHtml);
  const b = extract(readFileSync(file, 'utf8'));
  const problems = diff(a, b);
  if (problems.length === 0) {
    console.log(`✓ ${path}  一致（JSON-LD ${b.jsonld.length} 块，链接 ${b.links.length} 条）`);
  } else {
    failed += 1;
    console.log(`✗ ${path}  有 ${problems.length} 处不同`);
    for (const p of problems.slice(0, 8)) console.log(`    ${p}`);
  }
}

console.log(failed === 0 ? '\n全部一致' : `\n${failed} 个页面有差异`);
process.exit(failed === 0 ? 0 : 1);
