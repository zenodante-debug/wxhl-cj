/** 资源正文的轻量 markdown 渲染：## 标题 / 管道表格 / - 列表 / <标签> 行 / **粗体** */

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function inlineFormat(escaped: string): string {
  return escaped.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
}

function splitRow(line: string): string[] {
  return line.split('|').slice(1, -1).map(cell => cell.trim());
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.every(cell => /^:?-+:?$/.test(cell.replace(/\s/g, '')));
}

function renderTable(lines: string[]): string {
  const rows = lines.map(splitRow).filter(cells => cells.length > 0);
  if (rows.length === 0) return '';
  const [header, ...rest] = rows;
  const body = rest.filter(cells => !isSeparatorRow(cells)).filter(cells => cells.length === header.length);
  const thead = `<thead><tr>${header.map(cell => `<th>${inlineFormat(cell)}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>${body.map(cells => `<tr>${cells.map(cell => `<td>${inlineFormat(cell)}</td>`).join('')}</tr>`).join('')}</tbody>`;
  return `<div class="tbl-wrap"><table>${thead}${tbody}</table></div>`;
}

/** 渲染为 HTML 字符串，供 v-html 使用。所有文本先转义再插标签。 */
export function renderResourceMarkdown(content: string): string {
  // 先整体转义，后续规则只处理转义后的文本
  const lines = escapeHtml(content).split('\n');
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    // 管道表格块
    if (trimmed.startsWith('|')) {
      const block: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        block.push(lines[i].trim());
        i++;
      }
      const html = renderTable(block);
      if (html) out.push(html);
      continue;
    }

    // 标题
    const heading = trimmed.match(/^(#{2,4})\s+(.+)$/);
    if (heading) {
      const level = Math.min(heading[1].length + 1, 4); // ## → h3
      out.push(`<h${level}>${inlineFormat(heading[2])}</h${level}>`);
      i++;
      continue;
    }

    // 整行 <标签名>（转义后是 &lt;标签名&gt;）
    if (/^&lt;[^&]+&gt;$/.test(trimmed)) {
      out.push(`<div class="md-tagline">${trimmed}</div>`);
      i++;
      continue;
    }

    // 列表块
    if (/^[-•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-•]\s+/.test(lines[i])) {
        items.push(`<li>${inlineFormat(lines[i].trim().replace(/^[-•]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // 普通段落
    out.push(`<p>${inlineFormat(trimmed)}</p>`);
    i++;
  }

  return out.join('');
}
