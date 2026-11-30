import { decodeHtmlEntities, getAttr, stripHtml } from '../analyzers/html.js';

function tableToPipeMarkdown(tableHtml = '') {
  const rows = [];
  const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let trMatch;
  while ((trMatch = trRe.exec(tableHtml)) !== null) {
    const cells = [];
    const cellRe = /<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let cMatch;
    while ((cMatch = cellRe.exec(trMatch[1])) !== null) {
      cells.push(stripHtml(cMatch[2]).replace(/\|/g, '\\|'));
    }
    if (cells.length > 0) rows.push(cells);
  }
  if (rows.length === 0) return '';

  const width = Math.max(...rows.map((r) => r.length));
  const formatRow = (row) => {
    const padded = [...row];
    while (padded.length < width) padded.push('');
    return `| ${padded.join(' | ')} |`;
  };

  return `\n\n${[
    formatRow(rows[0]),
    `| ${Array(width).fill('---').join(' | ')} |`,
    ...rows.slice(1).map(formatRow)
  ].join('\n')}\n\n`;
}

function renderBlocks(regionHtml = '') {
  let text = regionHtml
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|svg|template|nav|footer|aside|form)\b[^>]*>[\s\S]*?<\/\1>/gi, '');

  text = text.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_, inner) => tableToPipeMarkdown(inner));
  text = text.replace(/<pre\b[^>]*>\s*<code\b[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_, code) => {
    const rawCode = decodeHtmlEntities(code.replace(/<[^>]+>/g, ''));
    return `\n\n\`\`\`\n${rawCode}\n\`\`\`\n\n`;
  });
  text = text.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, lvl, inner) => {
    return `\n\n${'#'.repeat(Number(lvl))} ${stripHtml(inner)}\n\n`;
  });
  text = text.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner) => {
    return `\n\n> ${stripHtml(inner)}\n\n`;
  });
  text = text.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (_, attrs, inner) => {
    const href = getAttr(`<a ${attrs}>`, 'href');
    const label = stripHtml(inner);
    if (!href) return label;
    return label ? `[${label}](${href})` : href;
  });
  text = text.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = getAttr(tag, 'src');
    const alt = getAttr(tag, 'alt');
    return src && alt ? `\n\n![${alt}](${src})\n\n` : '';
  });
  text = text.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => `\n- ${stripHtml(inner)}`);
  text = text.replace(/<\/?(ul|ol)\b[^>]*>/gi, '\n\n');
  text = text.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_, inner) => `\n\n${stripHtml(inner)}\n\n`);
  text = text.replace(/<br\s*\/?>/gi, '\n');

  return text
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function toAgentMarkdown(rawHtml = '', sourceUrl = '') {
  const html = String(rawHtml || '');
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripHtml(titleMatch[1]) : '';

  const contentRegion =
    (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] ||
    (html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) || [])[1] ||
    (html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i) || [])[1] ||
    html;

  const body = renderBlocks(contentRegion);
  const frontmatter = [
    '---',
    title ? `title: "${title.replace(/"/g, '\\"')}"` : null,
    sourceUrl ? `source: "${sourceUrl}"` : null,
    '---'
  ]
    .filter(Boolean)
    .join('\n');

  const markdown = `${frontmatter}\n\n${body}\n`;
  const rawHtmlTokens = Math.max(1, Math.ceil(html.length / 4));
  const markdownTokens = Math.max(1, Math.ceil(markdown.length / 4));
  const tokenSavingsPct = Math.max(0, Math.round(((rawHtmlTokens - markdownTokens) / rawHtmlTokens) * 100));

  return {
    markdown,
    rawHtmlBytes: Buffer.byteLength(html, 'utf8'),
    markdownBytes: Buffer.byteLength(markdown, 'utf8'),
    rawHtmlTokens,
    markdownTokens,
    tokenSavingsPct
  };
}
