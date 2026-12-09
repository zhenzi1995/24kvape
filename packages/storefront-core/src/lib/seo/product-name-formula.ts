/**
 * 商品名公式（对标 Vape Club：短、准、少堆词）
 *
 * 原则：
 * - 品类词只出现一次（Disposable），不写 Disposable Vape Kit
 * - 口数用短形式 140K，不写 (140K Puffs) 再叠一层
 * - ml 用于区分同系列，规格细节留给描述
 *
 * 例：Airmez FOX 6-in-1 Disposable 15ml 140K
 */

const MULTI_RE = /\b(\d+)\s*-\s*in\s*-\s*(\d+)\b/i;
const MULTI_SPACE_RE = /\b(\d+)\s+in\s+(\d+)\b/i;
const BARE_PUFF_RE = /\b(\d{4,7})\b/g;
const SHORT_K_RE = /\b(\d{1,4})K\b/i;
const SHORT_M_RE = /\b(\d+(?:\.\d+)?)M\b/i;
const PAREN_PUFFS_RE =
  /\(\s*((?:\d{1,4}K)|(?:\d{1,2}M)|(?:[\d,]+))\s*puffs?\s*\)/i;
const ML_RE = /\b(\d+\s*x\s*\d+\s*ml|\d+(?:\.\d+)?\s*ml)\b/i;
const DISPOSABLE_BLOCK_RE =
  /\bdisposable(?:\s+shisha)?(?:\s+vape)?(?:\s+kit)?\b/gi;
const PUFFS_WORD_RE = /\bpuffs?\b/i;
const JUNK_PREFIX_RE = /^\(\d+\)\s*/;

export function toShortPuffLabel(puffs: number): string {
  if (!Number.isFinite(puffs) || puffs <= 0) return '';
  if (puffs >= 1_000_000 && puffs % 1_000_000 === 0) {
    return `${puffs / 1_000_000}M`;
  }
  if (puffs >= 1000 && puffs % 1000 === 0) return `${puffs / 1000}K`;
  if (puffs >= 1000) return `${Math.round(puffs / 1000)}K`;
  return String(puffs);
}

function normalizeMultiToken(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/(\d)\s*-\s*in\s*-\s*(\d)/gi, '$1-in-$2')
    .replace(/(\d)\s+in\s+(\d)/gi, '$1-in-$2')
    .trim();
}

function normalizeMl(raw: string): string {
  return raw.replace(/\s+/g, '').toLowerCase().replace(/ml$/i, 'ml');
}

function parsePuffToken(token: string): number | null {
  const t = token.replace(/,/g, '').trim();
  const k = t.match(/^(\d{1,4})K$/i);
  if (k) return Number(k[1]) * 1000;
  const m = t.match(/^(\d+(?:\.\d+)?)M$/i);
  if (m) return Math.round(Number(m[1]) * 1_000_000);
  const n = Number(t);
  if (Number.isFinite(n) && n >= 1000) return n;
  return null;
}

export interface ParsedProductSeoName {
  core: string;
  puffs: number | null;
  shortK: string | null;
  multi: string | null;
  ml: string | null;
  hadDisposable: boolean;
  isShisha: boolean;
  isLimitedOrSpecial: boolean;
}

export function parseProductSeoName(raw: string): ParsedProductSeoName {
  let name = raw.trim().replace(/\s+/g, ' ');
  name = name.replace(JUNK_PREFIX_RE, '');

  const isShisha = /\bshisha\b/i.test(name);
  const isLimitedOrSpecial =
    /limited\s+edition|\bchampagne\b|don\s*leon/i.test(name);

  let ml: string | null = null;
  const mlMatch = name.match(ML_RE);
  if (mlMatch) {
    ml = normalizeMl(mlMatch[1]);
    name = name.replace(mlMatch[0], ' ').replace(/\s+/g, ' ').trim();
  }

  let puffs: number | null = null;
  let shortK: string | null = null;
  const paren = name.match(PAREN_PUFFS_RE);
  if (paren) {
    const parsed = parsePuffToken(paren[1]);
    if (parsed) {
      puffs = parsed;
      shortK = toShortPuffLabel(parsed);
    }
    name = name.replace(paren[0], ' ').replace(/\s+/g, ' ').trim();
  }

  const hadDisposable = DISPOSABLE_BLOCK_RE.test(name);
  DISPOSABLE_BLOCK_RE.lastIndex = 0;
  name = name.replace(DISPOSABLE_BLOCK_RE, ' ').replace(/\s+/g, ' ').trim();

  let multi: string | null = null;
  const multiMatch = name.match(MULTI_RE) || name.match(MULTI_SPACE_RE);
  if (multiMatch) {
    multi = normalizeMultiToken(`${multiMatch[1]}-in-${multiMatch[2]}`);
    name = name.replace(multiMatch[0], ' ').replace(/\s+/g, ' ').trim();
  }

  if (!shortK) {
    const shortM = name.match(SHORT_M_RE);
    if (shortM) {
      puffs = Math.round(Number(shortM[1]) * 1_000_000);
      shortK = toShortPuffLabel(puffs);
      name = name.replace(shortM[0], ' ').replace(/\s+/g, ' ').trim();
    }
  }

  if (!shortK) {
    const shortMatch = name.match(SHORT_K_RE);
    if (shortMatch) {
      shortK = `${shortMatch[1]}K`;
      puffs = Number(shortMatch[1]) * 1000;
      name = name.replace(shortMatch[0], ' ').replace(/\s+/g, ' ').trim();
    }
  }

  if (!puffs) {
    const bareMatches = [...name.matchAll(BARE_PUFF_RE)].map((x) => Number(x[1]));
    if (bareMatches.length > 0) {
      const candidate = Math.max(...bareMatches);
      if (candidate >= 1000) {
        puffs = candidate;
        shortK = toShortPuffLabel(candidate);
        name = name
          .replace(new RegExp(`\\b${candidate}\\b`), ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }
    }
  }

  name = name.replace(/\b[\d,]{5,}\b/g, ' ').replace(/\s+/g, ' ').trim();
  name = name
    .replace(PUFFS_WORD_RE, ' ')
    .replace(/\bkit\b/gi, ' ')
    .replace(/^[\s\-–—|]+|[\s\-–—|]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    core: name,
    puffs,
    shortK,
    multi,
    ml,
    hadDisposable,
    isShisha,
    isLimitedOrSpecial,
  };
}

export function extractMlFromDescription(desc: string): string | null {
  if (!desc) return null;
  const nx = desc.match(/\b(\d+)\s*x\s*(\d+)\s*ml\b/i);
  if (nx) return normalizeMl(`${nx[1]}x${nx[2]}ml`);
  const mlx = desc.match(/\b(\d+(?:\.\d+)?)\s*ml\s*x\s*(\d+)\b/i);
  if (mlx) return normalizeMl(`${mlx[2]}x${mlx[1]}ml`);
  const pre = desc.match(/pre-filled\s+(\d+(?:\.\d+)?)\s*ml\b/i);
  if (pre) return normalizeMl(`${pre[1]}ml`);
  const skipTotal = desc.replace(/\btotal[^.]{0,40}\d+\s*ml\b/gi, ' ');
  const single = skipTotal.match(/\b(\d+(?:\.\d+)?)\s*ml\b/i);
  if (single) return normalizeMl(`${single[1]}ml`);
  const total = desc.match(/\btotal\s+(\d+(?:\.\d+)?)\s*ml\b/i);
  if (total) return normalizeMl(`${total[1]}ml`);
  return null;
}

export interface EnrichNameOptions {
  ml?: string | null;
}

/**
 * Saleor Name / H1 / 列表锚文本
 * Vape Club 风格：品牌型号 + 卖点 + Disposable + 区分规格，不堆 Kit/Puffs 括号
 */
export function enrichProductSeoName(
  raw: string,
  opts: EnrichNameOptions = {},
): string {
  const parsed = parseProductSeoName(raw);
  const ml = (opts.ml ? normalizeMl(opts.ml) : null) || parsed.ml;
  const { core, shortK, multi, isShisha, isLimitedOrSpecial } = parsed;

  if (!core) {
    return raw.trim().replace(/\s+/g, ' ');
  }

  const parts: string[] = [core];

  if (multi) parts.push(multi);

  // 品类词只出现一次
  if (isShisha) {
    if (!/\bshisha\b/i.test(core)) parts.push('Shisha');
    parts.push('Disposable');
  } else {
    parts.push('Disposable');
  }

  if (ml) parts.push(ml);
  if (shortK) parts.push(shortK);

  // 限定款不再额外加括号口数（shortK 已在末尾）
  void isLimitedOrSpecial;

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function buildCompetitorStyleSeoHeadline(
  raw: string,
  opts: EnrichNameOptions = {},
): string {
  return enrichProductSeoName(raw, opts);
}
