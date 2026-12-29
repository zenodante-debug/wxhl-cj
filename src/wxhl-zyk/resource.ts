/** 无限回廊资源库条目解析：条目名、元数据、摘要、构筑基底标签 */

export const RESOURCE_PREFIX = '资源·';

export interface ResourceEntry {
  /** 世界书名 + '::' + 条目名 */
  id: string;
  /** '鬼剑士（含四分支）' */
  name: string;
  /** '血统'（11 大类之一） */
  category: string;
  /** '白 → 蓝 → 金 → 紫 → 银'，缺省 '' */
  quality: string;
  /** '一阶 → 五阶'，缺省 '' */
  tiers: string;
  /** 获取方式，缺省 '' */
  acquire: string;
  /** 元数据之后第一行有效文本，截断 */
  summary: string;
  /** 构筑基底名列表或 ['通用'] */
  tags: string[];
  /** 分支名 → 构筑基底（无分支结构的条目为 null） */
  branches: Record<string, string> | null;
  /** 绿灯触发词（仅字符串 keys），供契约「档案调阅」行使用 */
  keys: string[];
  /** 从系列条目拆出时的出处条目名（非系列子项为 undefined） */
  series?: string;
  /** 条目正文原文 */
  content: string;
}

/**
 * 把系列条目（如「D 级系列武器·手枪」）拆成独立可选项：
 * 匹配 `### 装备：{名}` 小节，且小节正文有独立 `## 元数据` 块并能解出品质；
 * 无独立元数据的小节（交叉引用，如只写了个名字的）跳过。
 * 伪条目继承系列条目的 keys/category/tags 等，series 记出处。
 * 拆不出任何子物品时原样返回 [entry]。
 */
export function expandSeriesItems(entry: ResourceEntry): ResourceEntry[] {
  const items: ResourceEntry[] = [];
  for (const section of entry.content.split(/^### /m).slice(1)) {
    const headerEnd = section.indexOf('\n');
    const header = (headerEnd >= 0 ? section.slice(0, headerEnd) : section).trim();
    const match = header.match(/^装备[：:]\s*(.+)$/);
    if (!match) continue;
    const name = match[1].trim();
    const body = headerEnd >= 0 ? section.slice(headerEnd + 1) : '';
    if (!/##\s*元数据/.test(body)) continue;
    if (!parseInitialForm(body).quality) continue;
    items.push({ ...entry, id: `${entry.id}#${name}`, name, series: entry.name, content: body });
  }
  return items.length > 0 ? items : [entry];
}

export function isResourceName(name: string): boolean {
  return name.startsWith(RESOURCE_PREFIX);
}

/** '资源·血统｜鬼剑士（含四分支）' → { category: '血统', name: '鬼剑士（含四分支）' }；不匹配返回 null */
export function parseResourceName(name: string): { category: string; name: string } | null {
  const match = name.match(/^资源·([^｜]+)｜(.+)$/);
  if (!match) return null;
  return { category: match[1].trim(), name: match[2].trim() };
}

/** 解析正文「## 元数据」小节的品质序列 / 阶位序列 / 获取 */
export function parseMetadata(content: string): { quality: string; tiers: string; acquire: string } {
  const block = (content.match(/##\s*元数据([\s\S]*?)(?=\n##\s|$)/) ?? [])[1] ?? '';
  const get = (key: string): string => {
    const match = block.match(new RegExp(`${key}\\s*[:：]\\s*(.+)`));
    return match?.[1]?.trim() ?? '';
  };
  return { quality: get('品质序列'), tiers: get('阶位序列'), acquire: get('获取') };
}

/** 元数据之后第一行有效文本（非标题/表格行/标签行），去掉 markdown 记号后截断 */
export function extractSummary(content: string, maxLen = 70): string {
  const after = content.replace(/##\s*元数据[\s\S]*?(?=\n##\s)/, '');
  for (const line of after.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('|') || trimmed.startsWith('<')) continue;
    const text = trimmed.replace(/[*`>]/g, '').trim();
    if (text.length > 4 && !/^[-—\s]*$/.test(text)) return text.slice(0, maxLen);
  }
  return '';
}

/** 16 种构筑基底：STR/AGI/CON/PER 主副配对（来自本体世界书 [mvu_plot]构筑设计思路） */
export const BUILD_BASES: ReadonlyArray<{ key: string; name: string; primary: string; secondary: string }> = [
  { key: 'STR_STR', name: '极道力士', primary: 'STR', secondary: 'STR' },
  { key: 'STR_CON', name: '重装堡垒', primary: 'STR', secondary: 'CON' },
  { key: 'STR_AGI', name: '突击尖刀', primary: 'STR', secondary: 'AGI' },
  { key: 'STR_PER', name: '魔能战技', primary: 'STR', secondary: 'PER' },
  { key: 'CON_CON', name: '不灭图腾', primary: 'CON', secondary: 'CON' },
  { key: 'CON_STR', name: '反制先锋', primary: 'CON', secondary: 'STR' },
  { key: 'CON_AGI', name: '游走诱饵', primary: 'CON', secondary: 'AGI' },
  { key: 'CON_PER', name: '生命转换', primary: 'CON', secondary: 'PER' },
  { key: 'AGI_AGI', name: '神速暗影', primary: 'AGI', secondary: 'AGI' },
  { key: 'AGI_STR', name: '游击猎手', primary: 'AGI', secondary: 'STR' },
  { key: 'AGI_CON', name: '坚韧行者', primary: 'AGI', secondary: 'CON' },
  { key: 'AGI_PER', name: '诡变射手', primary: 'AGI', secondary: 'PER' },
  { key: 'PER_PER', name: '奥源主宰', primary: 'PER', secondary: 'PER' },
  { key: 'PER_STR', name: '战地法师', primary: 'PER', secondary: 'STR' },
  { key: 'PER_AGI', name: '高频法核', primary: 'PER', secondary: 'AGI' },
  { key: 'PER_CON', name: '源血法师', primary: 'PER', secondary: 'CON' },
];

export const GENERIC_TAG = '通用';

/** 元数据块原文（与 parseMetadata 同一提取套路：必须在块内取字段，防止被正文「载体拆分」表格污染） */
function metadataBlock(content: string): string {
  return (content.match(/##\s*元数据([\s\S]*?)(?=\n##\s|$)/) ?? [])[1] ?? '';
}

function metadataField(block: string, key: string): string {
  const match = block.match(new RegExp(`${key}\\s*[:：]\\s*(.+)`));
  return match?.[1]?.trim() ?? '';
}

/** 解析元数据块内「载体」字段（条目真实类型，比世界书分类更可靠）；缺省 '' */
export function parseCarrier(content: string): string {
  return metadataField(metadataBlock(content), '载体');
}

/** 初始形态：序列字段取「→」第一段，无序列则取单值字段（装备条目是 品质:/阶位: 单值）；缺省 '' */
export function parseInitialForm(content: string): { quality: string; tier: string } {
  const block = metadataBlock(content);
  const first = (seq: string): string =>
    (seq.split(/[→>]/)[0] ?? '').replace(/[（(].*$/, '').trim();
  const quality = first(metadataField(block, '品质序列')) || first(metadataField(block, '品质'));
  const tier = first(metadataField(block, '阶位序列')) || first(metadataField(block, '阶位'));
  return { quality, tier };
}

/** 提取正文中含「前置」的行（剔除「无前置」这类反义行），去重，每行截断 80 字 */
export function extractPrerequisites(content: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.includes('前置') || /无前置/.test(trimmed)) continue;
    const cut = trimmed.slice(0, 80);
    if (seen.has(cut)) continue;
    seen.add(cut);
    result.push(cut);
  }
  return result;
}

export type AttrKey = 'STR' | 'AGI' | 'CON' | 'PER';
type AttrSums = Record<AttrKey, number>;

/** 汇总一段文本中的属性加成数值（兼容全角＋与空格） */
function sumAttributes(text: string): AttrSums {
  const sums: AttrSums = { STR: 0, AGI: 0, CON: 0, PER: 0 };
  for (const match of text.matchAll(/(STR|AGI|CON|PER)\s*[+＋]\s*(\d+)/g)) {
    sums[match[1] as AttrKey] += Number(match[2]);
  }
  return sums;
}

/** 加成总值第一为主属性；第二 >0 取为副属性，否则主=副；全 0 返回 null */
function attributesToBaseName(sums: AttrSums): string | null {
  const sorted = (Object.entries(sums) as Array<[AttrKey, number]>).sort((a, b) => b[1] - a[1]);
  if (sorted[0][1] <= 0) return null;
  const secondary = sorted[1][1] > 0 ? sorted[1][0] : sorted[0][0];
  return BUILD_BASES.find(b => b.primary === sorted[0][0] && b.secondary === secondary)?.name ?? null;
}

/** 属性分配方向：元数据块内 主属性/副属性 字段，显示为 'AGI·PER'；仅有主属性时单值；都没有返回 '' */
export function parseAttrDirection(content: string): string {
  const block = metadataBlock(content);
  const primary = metadataField(block, '主属性').replace(/\s*\|.*$/, '').trim();
  const secondary = metadataField(block, '副属性').replace(/\s*\|.*$/, '').trim();
  if (primary && secondary) return `${primary}·${secondary}`;
  return primary || secondary;
}

function splitTableRows(tableBlock: string): string[][] {
  return tableBlock
    .split('\n')
    .filter(line => /^\s*\|/.test(line))
    .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
}

/** 解析 'STR≥8，AGI≥8' / 'STR >= 50' 形式的属性门槛；同一属性多处提及取最大 */
export function parseAttrGates(text: string): Partial<Record<AttrKey, number>> {
  const gates: Partial<Record<AttrKey, number>> = {};
  for (const match of text.matchAll(/(STR|AGI|CON|PER)\s*(?:≥|>=|=>)\s*(\d+)/g)) {
    const key = match[1] as AttrKey;
    gates[key] = Math.max(gates[key] ?? 0, Number(match[2]));
  }
  return gates;
}

/**
 * 提取初始形态档位的属性门槛：优先元数据块的 穿戴门槛/属性要求 字段，
 * 否则取「## 阶位表」首个数据行。source 为原文（用于警告展示），无则 ''。
 */
export function extractAttrGates(content: string): { gates: Partial<Record<AttrKey, number>>; source: string } {
  const block = metadataBlock(content);
  const metaSource = metadataField(block, '穿戴门槛') || metadataField(block, '属性要求');
  if (metaSource) return { gates: parseAttrGates(metaSource), source: metaSource };

  const tableBlock = (content.match(/##\s*阶位表[^\n]*\n([\s\S]*?)(?=\n##\s|$)/) ?? [])[1] ?? '';
  const rows = splitTableRows(tableBlock);
  const isSeparator = (cells: string[]) => cells.every(cell => /^:?-+:?$/.test(cell.replace(/\s/g, '')));
  const firstData = rows.slice(1).find(cells => !isSeparator(cells));
  if (!firstData) return { gates: {}, source: '' };
  const line = firstData.join(' | ');
  const gates = parseAttrGates(line);
  return Object.keys(gates).length > 0 ? { gates, source: line } : { gates: {}, source: '' };
}

/**
 * 从正文「## 阶位表」推断构筑基底标签。
 * 表头含「分支」列时逐分支推断（1:N）；否则整表汇总推断单标签。
 * 打不上标签的条目归 ['通用']。
 */
export function inferBuildTags(content: string): { tags: string[]; branches: Record<string, string> | null } {
  const tableBlock = (content.match(/##\s*阶位表[^\n]*\n([\s\S]*?)(?=\n##\s|$)/) ?? [])[1] ?? '';
  const rows = splitTableRows(tableBlock);
  if (rows.length < 2) return { tags: [GENERIC_TAG], branches: null };

  const [header, ...body] = rows;
  const isSeparator = (cells: string[]) => cells.every(cell => /^:?-+:?$/.test(cell.replace(/\s/g, '')));
  const dataRows = body.filter(cells => !isSeparator(cells));

  if (header.some(cell => cell.includes('分支'))) {
    const branches: Record<string, string> = {};
    for (const cells of dataRows) {
      const branchName = cells[0];
      if (!branchName) continue;
      const base = attributesToBaseName(sumAttributes(cells.slice(1).join(' ')));
      if (base) branches[branchName] = base;
    }
    const tags = [...new Set(Object.values(branches))];
    return { tags: tags.length > 0 ? tags : [GENERIC_TAG], branches };
  }

  const base = attributesToBaseName(sumAttributes(dataRows.map(cells => cells.join(' ')).join(' ')));
  return { tags: base ? [base] : [GENERIC_TAG], branches: null };
}
