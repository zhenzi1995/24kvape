import { stripHtml } from '@/lib/format';

interface EditorJsBlock {
  type: string;
  data?: {
    text?: string;
    items?: Array<string | { content?: string; text?: string; checked?: boolean }>;
    level?: number;
    content?: string[][] | Array<Array<string | { content?: string }>>;
    withHeadings?: boolean;
    stretched?: boolean;
    file?: { url?: string };
    caption?: string;
    url?: string;
    style?: string;
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 解码 HTML 实体（Dashboard 粘贴源码时常多层 &amp;lt;） */
function decodeHtmlEntities(input: string): string {
  let s = input;
  for (let i = 0; i < 4; i += 1) {
    const next = s
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_, h) =>
        String.fromCharCode(parseInt(h, 16)),
      );
    if (next === s) break;
    s = next;
  }
  return s;
}

function decodePlainText(text: string): string {
  return decodeHtmlEntities(text).replace(/\s+/g, ' ').trim();
}

function cellText(cell: string | { content?: string } | null | undefined): string {
  if (cell == null) return '';
  if (typeof cell === 'string') return cell;
  return String(cell.content ?? '');
}

function listItemText(
  item: string | { content?: string; text?: string },
): string {
  if (typeof item === 'string') return item;
  return String(item.content ?? item.text ?? '');
}

function tableToHtml(
  rows: NonNullable<EditorJsBlock['data']>['content'],
  withHeadings?: boolean,
): string {
  if (!rows?.length) return '';
  const body = rows
    .map((row, rowIndex) => {
      const cells = (row ?? []).map((cell) => {
        const raw = cellText(cell);
        // 单元格多为纯文本；若已含标签则原样保留
        const inner = raw.includes('<') ? raw : escapeHtml(raw);
        const tag = withHeadings && rowIndex === 0 ? 'th' : 'td';
        return `<${tag}>${inner}</${tag}>`;
      });
      return `<tr>${cells.join('')}</tr>`;
    })
    .join('');
  return `<table><tbody>${body}</tbody></table>`;
}

/**
 * Dashboard 把整段 HTML 源码粘进 RICH_TEXT 时，会变成多个 paragraph，
 * text 里是 &lt;p&gt;... 这种转义串。拼起来解码后按 HTML 渲染。
 */
function tryRecoverEscapedHtmlDocument(
  blocks: EditorJsBlock[],
): { html: string; plain: string } | null {
  const texts = blocks
    .filter((b) => b.type === 'paragraph' || b.type === 'header')
    .map((b) => b.data?.text ?? '')
    .filter(Boolean);
  if (texts.length < 2) return null;
  const joined = texts.join('\n');
  if (!/&lt;\/?[a-z]/i.test(joined)) return null;
  const html = decodeHtmlEntities(joined).trim();
  if (!/<\/?[a-z][\s\S]*>/i.test(html)) return null;
  return { html, plain: decodePlainText(stripHtml(html)) };
}

function editorJsToHtml(blocks: EditorJsBlock[]): { html: string; plain: string } {
  const recovered = tryRecoverEscapedHtmlDocument(blocks);
  if (recovered) return recovered;

  const htmlParts: string[] = [];
  const plainParts: string[] = [];

  for (const block of blocks) {
    const type = block.type;
    const data = block.data ?? {};

    if ((type === 'paragraph' || type === 'header') && data.text) {
      const tag =
        type === 'header' ? `h${Math.min(Math.max(data.level ?? 2, 2), 4)}` : 'p';
      // EditorJS 行内已可能带 <b>/<a>，不再二次 escape
      htmlParts.push(`<${tag}>${data.text}</${tag}>`);
      plainParts.push(decodePlainText(stripHtml(data.text)));
      continue;
    }

    if ((type === 'list' || type === 'checklist') && data.items?.length) {
      const listTag = data.style === 'ordered' ? 'ol' : 'ul';
      const items = data.items
        .map((item) => {
          const text = listItemText(item);
          plainParts.push(decodePlainText(stripHtml(text)));
          return `<li>${text.includes('<') ? text : escapeHtml(text)}</li>`;
        })
        .join('');
      htmlParts.push(`<${listTag}>${items}</${listTag}>`);
      continue;
    }

    if (type === 'quote' && data.text) {
      htmlParts.push(`<blockquote><p>${data.text}</p></blockquote>`);
      plainParts.push(decodePlainText(stripHtml(data.text)));
      continue;
    }

    if (type === 'table' && data.content?.length) {
      htmlParts.push(tableToHtml(data.content, data.withHeadings));
      for (const row of data.content) {
        for (const cell of row ?? []) {
          const t = decodePlainText(stripHtml(cellText(cell)));
          if (t) plainParts.push(t);
        }
      }
      continue;
    }

    if (type === 'image') {
      const url = data.file?.url || data.url;
      if (url) {
        const alt = escapeHtml(data.caption ?? '');
        htmlParts.push(
          `<p><img src="${escapeHtml(url)}" alt="${alt}" style="max-width:100%;height:auto;border-radius:8px;" /></p>`,
        );
        if (data.caption) plainParts.push(decodePlainText(data.caption));
      }
      continue;
    }
  }

  return {
    html: htmlParts.join(''),
    plain: plainParts.filter(Boolean).join('\n'),
  };
}

/** 将 Saleor 商品描述 / 富文本属性（EditorJS JSON / HTML / 纯文本）转为可展示内容 */
export function parseProductDescription(raw?: string | null): {
  html: string;
  plain: string;
} {
  if (!raw?.trim()) return { html: '', plain: '' };

  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const doc = JSON.parse(trimmed) as { blocks?: EditorJsBlock[] };
      if (Array.isArray(doc.blocks)) {
        return editorJsToHtml(doc.blocks);
      }
    } catch {
      // fall through
    }
  }

  if (trimmed.includes('<')) {
    return { html: trimmed, plain: decodePlainText(stripHtml(trimmed)) };
  }

  return { html: `<p>${escapeHtml(trimmed)}</p>`, plain: decodePlainText(trimmed) };
}
