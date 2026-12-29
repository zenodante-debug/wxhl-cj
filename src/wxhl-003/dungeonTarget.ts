import { DUNGEON_MATCH_POOL } from './data';
import type { WorldbookEntry } from './dungeonEvents';

// ================================================================
// 同场指定互动对象（Feature 07）
// 精确姓名/称号匹配 + 榜单与世界书同人去重 + 重名辨别 + 缺人明报 + 动态遭遇隔离
// ================================================================

export const SAME_SESSION_RELATIONS = ['竞技', '合作', '猎杀', '不限'] as const;
export type SameSessionRelation = (typeof SAME_SESSION_RELATIONS)[number];

export interface SameSessionTarget {
  名称: string;
  关系: SameSessionRelation;
}

export type TargetIdentityKind = 'contractor' | 'inherent';

export interface ResolvedTargetPerson {
  输入名: string;
  规范名: string;
  身份: TargetIdentityKind;
  称号?: string;
  等级?: string;
  势力?: string;
  职业?: string;
  榜单摘要?: string;
  世界书摘录: Array<{ 名称: string; 正文: string }>;
  重名候选?: string[];
}

export interface TargetLookupResult {
  关系: SameSessionRelation;
  已解析: ResolvedTargetPerson[];
  缺失: string[];
  重名提示: string[];
  段落: string;
}

const MAX_EXCERPT_CHARS = 1200;
const MAX_EXCERPTS_PER_PERSON = 2;
const MAX_TOTAL_BLOCK_CHARS = 4800;

const TITLE_PREFIX_RE = /^(?:人物|角色|档案|契约者|固有角色|固有|原住民|NPC|BOSS|敌人|榜单|势力人物)[_：:\-\s/]+/i;
const TRAILING_PAREN_RE = /[（(][^）)]+[）)]$/;

export function stripBrackets(text: string): string {
  return String(text ?? '')
    .trim()
    .replace(/^[「『【\[（(]+/, '')
    .replace(/[」』】\]）)]+$/, '')
    .trim();
}

export function normNameKey(text: string): string {
  return stripBrackets(text).normalize('NFKC').toLowerCase().replace(/\s+/g, '');
}

/** 规范化同场目标输入；名称为空返回 undefined，非法关系回退为「竞技」 */
export function normalizeSameSessionTarget(
  raw?: { 名称?: string; 关系?: string } | null,
): SameSessionTarget | undefined {
  const 名称 = String(raw?.名称 ?? '').trim();
  if (!名称) return undefined;
  const rel = String(raw?.关系 ?? '').trim();
  const 关系: SameSessionRelation = (SAME_SESSION_RELATIONS as readonly string[]).includes(rel)
    ? (rel as SameSessionRelation)
    : '竞技';
  return { 名称, 关系 };
}

/** 拆分多位人物名：支持顿号/逗号/分号/斜杠/竖线/换行，以及中文名之间的空格；保留英文名内空格与间隔号「·」 */
export function splitCharacterNames(raw?: string): string[] {
  const text = String(raw ?? '').trim();
  if (!text) return [];
  const rough = text.split(/[,，、;；/|\r\n]+/);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of rough) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    // 仅在中文/全角字符之间按空白拆开，避免拆碎 "John Doe" 等西文姓名
    const pieces = trimmed.split(/(?<=[\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])/);
    for (const p of pieces) {
      const name = p.trim();
      const key = normNameKey(name);
      if (!name || !key || seen.has(key)) continue;
      seen.add(key);
      out.push(name);
    }
  }
  return out;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface RankCandidate {
  boardTitle: string;
  rank: string;
  name: string;
  realName: string;
  lv: string;
  team: string;
  className: string;
  identity: string;
  bio: string;
}

function findExactRankMatches(query: string): RankCandidate[] {
  const q = normNameKey(query);
  if (!q) return [];
  const hits: RankCandidate[] = [];
  for (const board of DUNGEON_MATCH_POOL) {
    for (const item of board.items) {
      const realKey = normNameKey(item.realName);
      const titleKey = normNameKey(item.name);
      if ((realKey && realKey === q) || (titleKey && titleKey === q)) {
        hits.push({
          boardTitle: board.title,
          rank: item.rank,
          name: item.name,
          realName: item.realName,
          lv: item.lv,
          team: item.team,
          className: item.className,
          identity: item.identity,
          bio: item.bio,
        });
      }
    }
  }
  return hits;
}

/** 判断世界书条目标题是否精确指代某角色名/称号（禁止宽泛子串误匹配） */
function titleMatchesName(entryTitle: string, targetKeys: Set<string>): boolean {
  const raw = entryTitle.trim();
  if (!raw) return false;
  const candidates = new Set<string>();
  const push = (s: string) => {
    const k = normNameKey(s);
    if (k) candidates.add(k);
  };
  push(raw);
  const noPrefix = raw.replace(TITLE_PREFIX_RE, '').trim();
  push(noPrefix);
  push(raw.replace(TRAILING_PAREN_RE, '').trim());
  push(noPrefix.replace(TRAILING_PAREN_RE, '').trim());
  // 支持「榜单/人物 - 燕琉璃」「档案：叶卡捷琳娜」等分隔段精确匹配
  for (const seg of noPrefix.split(/[\-_：:|/·\s]+/)) {
    const cleaned = stripBrackets(seg);
    if (cleaned.length >= 2) push(cleaned);
  }
  for (const key of targetKeys) {
    if (candidates.has(key)) return true;
  }
  return false;
}

/** 仅在正文中出现结构化人物字段声明行时才命中，避免普通设定文里的偶然词句混人 */
function bodyHeaderMatchesName(body: string, names: string[]): boolean {
  if (!body) return false;
  for (const name of names) {
    const clean = stripBrackets(name);
    if (clean.length < 2) continue;
    const re = new RegExp(
      `(?:^|\\n)\\s*(?:[-*#]+\\s*)?(?:真名|姓名|名称|本名|角色名|人物名|称号)\\s*[：:=]\\s*[「『【\\[]?${escapeRegExp(clean)}[」』】\\]]?(?:\\s|$|[（(，,。；;])`,
      'i',
    );
    if (re.test(body)) return true;
  }
  return false;
}

function isContractorWorldbookEntry(entry: WorldbookEntry): boolean {
  const head = `${entry.名称}\n${entry.正文.slice(0, 600)}`;
  if (/固有角色|原住民|非契约者/.test(head)) return false;
  return /(?:契约者|轮回者|人榜|黄榜|玄榜|地榜|天榜|特管局|OETA|零号局|恶魔旅团|神圣教会|瑞辰基金会|EJSSA|方舟集团)/.test(head);
}

function relationDescription(rel: SameSessionRelation): string {
  switch (rel) {
    case '合作':
      return '合作/联手（优先安排为同阵营或潜在盟友，在副本中制造协力作战与并肩交互的契机）';
    case '猎杀':
      return '猎杀/清算（明确设为高危仇敌或追猎对手，在副本动态遭遇中制造正面冲突与反杀博弈）';
    case '不限':
      return '自由互动（按其原本人设与副本局势自然展开交锋、试探或合作）';
    case '竞技':
    default:
      return '竞技/对抗（作为本场核心竞争对手或对立阵营强者，围绕副本局势与稀缺资源展开博弈）';
  }
}

/**
 * 按精确姓名/称号检索榜单与世界书，完成同人去重、重名提示与缺人明报，
 * 并生成遵守「契约者动态遭遇隔离」与「固有角色主线解耦」规则的提示词段。
 */
export function resolveSameSessionTargets(
  target: SameSessionTarget | undefined,
  worldbookEntries: WorldbookEntry[] = [],
): TargetLookupResult {
  const rel: SameSessionRelation = target?.关系 ?? '竞技';
  const names = splitCharacterNames(target?.名称);
  if (names.length === 0) {
    return { 关系: rel, 已解析: [], 缺失: [], 重名提示: [], 段落: '' };
  }

  const merged = new Map<string, ResolvedTargetPerson>();
  const 缺失: string[] = [];
  const 重名提示: string[] = [];

  for (const nm of names) {
    const rankHits = findExactRankMatches(nm);
    const searchNames = new Set<string>([nm]);
    for (const r of rankHits) {
      searchNames.add(r.realName);
      searchNames.add(stripBrackets(r.name));
    }
    const searchKeys = new Set<string>([...searchNames].map(normNameKey).filter(Boolean));

    const titleHits = worldbookEntries.filter(w => titleMatchesName(w.名称, searchKeys));
    const headerHits =
      titleHits.length > 0 || rankHits.length > 0
        ? []
        : worldbookEntries.filter(w => bodyHeaderMatchesName(w.正文, [...searchNames]));
    const wbHits = [...titleHits, ...headerHits];

    if (rankHits.length === 0 && wbHits.length === 0) {
      缺失.push(nm);
      continue;
    }

    let 重名候选: string[] | undefined;
    if (rankHits.length > 1) {
      重名候选 = rankHits.map(r => `[${r.name}]${r.realName}（${r.boardTitle} · ${r.team}）`);
      重名提示.push(`「${nm}」命中多位榜单人物：${重名候选.join(' / ')}，建议输入更具体的真名或称号`);
    } else if (rankHits.length === 0 && wbHits.length > 1) {
      const distinctTitles = [...new Set(wbHits.map(w => w.名称.trim()))];
      if (distinctTitles.length > 1) {
        重名候选 = distinctTitles;
        重名提示.push(`「${nm}」命中多条世界书条目：${distinctTitles.slice(0, 4).join(' / ')}，已按顺序附带前 ${MAX_EXCERPTS_PER_PERSON} 条供辨别`);
      }
    }

    const primaryRank = rankHits[0];
    const 规范名 = primaryRank ? primaryRank.realName : stripBrackets(nm);
    const mergeKey = normNameKey(规范名);
    const 身份: TargetIdentityKind = primaryRank
      ? 'contractor'
      : wbHits.some(isContractorWorldbookEntry)
        ? 'contractor'
        : 'inherent';

    const 榜单摘要 = primaryRank
      ? `[${primaryRank.name}]${primaryRank.realName} Lv.${primaryRank.lv}（${primaryRank.boardTitle}第${primaryRank.rank}名 · ${primaryRank.team} · ${primaryRank.className}${primaryRank.bio ? ' · ' + primaryRank.bio : ''}）`
      : undefined;

    const pickedExcerpts = wbHits.slice(0, MAX_EXCERPTS_PER_PERSON).map(w => ({
      名称: w.名称,
      正文: w.正文.trim().slice(0, MAX_EXCERPT_CHARS),
    }));

    const existing = merged.get(mergeKey);
    if (existing) {
      // 同人去重：例如同时填了真名与称号，合并为一个槽位与一份摘录
      const seenTitles = new Set(existing.世界书摘录.map(e => e.名称));
      for (const ex of pickedExcerpts) {
        if (!seenTitles.has(ex.名称) && existing.世界书摘录.length < MAX_EXCERPTS_PER_PERSON) {
          seenTitles.add(ex.名称);
          existing.世界书摘录.push(ex);
        }
      }
      continue;
    }

    merged.set(mergeKey, {
      输入名: nm,
      规范名,
      身份,
      称号: primaryRank ? stripBrackets(primaryRank.name) : undefined,
      等级: primaryRank?.lv,
      势力: primaryRank?.team,
      职业: primaryRank?.className,
      榜单摘要,
      世界书摘录: pickedExcerpts,
      ...(重名候选 ? { 重名候选 } : {}),
    });
  }

  const 已解析 = [...merged.values()];
  if (已解析.length === 0) {
    return { 关系: rel, 已解析, 缺失, 重名提示, 段落: '' };
  }

  const header = [
    '============ 同场指定互动对象（关联榜单/世界书人设 · 强制） ============',
    `玩家指定本次副本必须与以下人物同场，互动关系倾向：**${rel}** —— ${relationDescription(rel)}。`,
    '【强制规则】',
    '1. 以下人物**必须全部登场**，严格沿用下方精确检索出的**准确姓名与人设**（严禁改名、严禁 OOC 或套用无关人设）。',
    '2. 标为【契约者】的人物必须列入「其他契约者」数组，且**不得挤占其余契约者名额**——「其他契约者」总数仍须按本场「契约者人数」骰值补足（同一人兼具队友与同场身份只计一次）；标为【原住民/固有角色】的人物必须列入「固有角色」数组。',
    '3. 【契约者专属动态遭遇隔离（强制）】契约者身份的同场互动（竞技/合作/猎杀/不限）只作为同场动态遭遇与背景局势博弈体现，**严禁**写入主线任务、支线任务、世界事件、副本成就或隐藏任务；原住民/固有角色同样服从「主线与固有角色解耦」规则，不得成为主线的击杀、护送、求助或最终阻碍对象。',
    '',
  ].join('\n');

  let used = header.length;
  const blocks: string[] = [];
  for (const p of 已解析) {
    const roleTag = p.身份 === 'contractor' ? '契约者（归入「其他契约者」）' : '原住民/固有角色（归入「固有角色」）';
    const lines: string[] = [`### 指定人物：${p.规范名}（${roleTag}）`];
    if (p.榜单摘要) lines.push('【榜单资料】' + p.榜单摘要);
    if (p.重名候选?.length) lines.push('【重名辨别提示】候选项：' + p.重名候选.join(' / '));
    for (const ex of p.世界书摘录) {
      const remaining = MAX_TOTAL_BLOCK_CHARS - used - lines.join('\n').length - 40;
      if (remaining <= 80) break;
      lines.push(`【世界书条目：${ex.名称}】\n${ex.正文.slice(0, Math.min(MAX_EXCERPT_CHARS, remaining))}`);
    }
    const block = lines.join('\n');
    used += block.length + 2;
    blocks.push(block);
  }

  return {
    关系: rel,
    已解析,
    缺失,
    重名提示,
    段落: header + blocks.join('\n\n') + '\n',
  };
}
