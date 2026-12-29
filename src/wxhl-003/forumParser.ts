import type { ForumThread } from './data';

export type ForumDraft = Omit<ForumThread, 'id' | 'section' | 'posts'> & { tag?: string };
export const THREAD_TARGET = 8;
export const THREAD_MIN = 6;

export interface PlayerSlot {
  angle: string;
  names: string[];
  event: string;
  impact: string;
  story: string;
}

export type InfluenceEvent = { event: string; impact: string; section: string; nickname?: string };

export function forumText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  const key = text.replace(/[\s\p{P}\p{S}\u200b]/gu, '');
  return /^(?:无标题|无内容|暂无标题|暂无内容|标题待定|待定|待补充|占位符?|空白|暂无|无|空|null|undefined|na|tbd|untitled)?$/i.test(key)
    ? ''
    : text;
}

export function validInfluenceEvents(rows: unknown): InfluenceEvent[] {
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  const events: InfluenceEvent[] = [];
  for (const row of rows) {
    const event = forumText(row?.event).slice(0, 300);
    const key = normalize(event);
    if (key.length < 2 || seen.has(key) || /^(?:无事发生|暂无事件|无影响|无事件)$/.test(key)) continue;
    seen.add(key);
    const nickname = forumText(row.nickname).slice(0, 50);
    events.push({
      event, section: forumText(row.section).slice(0, 40), impact: forumText(row.impact).slice(0, 150),
      ...(nickname ? { nickname } : {}),
    });
  }
  return events.slice(-30);
}

const listKeys = ['threads', 'posts', 'list', '帖子'];

// 只接收列表。模型截断了结尾时，逐项读取已经闭合的元素，绝不补写残缺字符串。
function forumRows(input: unknown): unknown[] {
  if (Array.isArray(input)) return input;
  if (input && typeof input === 'object') {
    for (const key of listKeys) {
      const rows = (input as Record<string, unknown>)[key];
      if (Array.isArray(rows)) return rows;
    }
  }
  if (typeof input !== 'string') return [];
  const text = (input.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] ?? input).trim();
  try {
    const parsed = JSON.parse(text);
    return typeof parsed === 'object' ? forumRows(parsed) : [];
  } catch {
    const match = /"(?:threads|posts|list|帖子)"\s*:\s*\[/.exec(text);
    const start = match ? match.index + match[0].length : text.indexOf('[') + 1;
    if (!start || (!match && text.slice(0, start).includes('{'))) return [];
    const rows: unknown[] = [];
    let from = start, depth = 0, quoted = false;
    for (let i = start; i < text.length; i++) {
      const char = text[i];
      if (quoted && char === '\\') { i++; continue; }
      if (char === '"') quoted = !quoted;
      if (quoted) continue;
      if (depth === 0 && (char === ',' || char === ']')) {
        try {
          rows.push(JSON.parse(text.slice(from, i)));
        } catch {
          rows.push(null);
        }
        if (char === ']') return rows;
        from = i + 1;
      } else if (char === '{' || char === '[') depth++;
      else if (char === '}' || char === ']') depth--;
    }
    try {
      rows.push(JSON.parse(text.slice(from)));
    } catch {
      // 最后一项未结束。
    }
    return rows;
  }
}

function parseRow(row: unknown): ForumDraft | null {
  if (!row || typeof row !== 'object') return null;
  const data = row as Record<string, unknown>;
  const pick = (...keys: string[]) => keys.map(key => forumText(data[key])).find(Boolean) ?? '';
  const count = (...keys: string[]) => {
    for (const key of keys) {
      const raw = data[key];
      if (typeof raw !== 'number' && (typeof raw !== 'string' || !raw.trim())) continue;
      if (Number.isFinite(Number(raw))) return Math.max(0, Math.floor(Number(raw)));
    }
    return 0;
  };

  const preview = pick('preview', 'summary', 'content', '摘要', '正文', '内容', '预览');
  if (!preview) return null;
  const title = pick('title', '标题') || preview.split(/[。！？!?；;\n]|\.\s/).map(forumText).find(Boolean)?.slice(0, 48);
  if (!title) return null;
  const tag = pick('tag', '标签');
  const author = pick('author', '作者', '楼主');
  return {
    title, preview,
    author: author && author !== '我' ? author : '匿名',
    replies: count('replies', 'replyCount', '回复数', '回复'),
    time: pick('time', '时间') || '刚刚',
    hotComment: pick('hotComment', '热评', '热门评论'),
    hotAuthor: pick('hotAuthor', '热评作者') || '匿名',
    hotLikes: count('hotLikes', '热评点赞数', '热评点赞', '点赞数'),
    ...(tag ? { tag } : {}),
  };
}

function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
}

/** 只看标题和正文，不接受作者、热评或标签中的偶然提及。 */
export function matchesPlayer(draft: ForumDraft, slot: PlayerSlot) {
  const content = [normalize(draft.title), normalize(draft.preview)];
  const contains = (word: string) => word.length > 0 && content.some(text => text.includes(word));
  const names = slot.names.map(normalize);
  if (!slot.event && names.some(contains)) return true;
  // 事件模式须提及该槽的事迹，单写玩家名字不能把另一条事迹冒充本槽。
  let fact = normalize(slot.event || slot.story);
  // 同一人物的两条事件常有完全相同的开头，剔除「某某最近在副本中」这类套话。
  for (const name of names) fact = fact.replaceAll(name, '');
  fact = fact.replace(/^(?:(?:该)?(?:玩家|契约者)|最近|刚刚|在副本中?|成功|完成了?|获得了?)+/, '');
  const length = Math.min(slot.event ? 4 : 8, fact.length);
  if (length < 2) return false;
  for (let i = 0; i <= fact.length - length; i++) {
    const part = fact.slice(i, i + length);
    if (contains(part)) return true;
  }
  return false;
}

export function duplicateThread(draft: ForumDraft, accepted: ForumDraft[]) {
  return accepted.some(other =>
    normalize(other.title) === normalize(draft.title) ||
    (draft.preview.length >= 20 && normalize(other.preview) === normalize(draft.preview)),
  );
}

/** 保留空位，玩家帖校验和跨轮去重必须在原槽位上完成。 */
export function parseForumSlots(raw: unknown): (ForumDraft | null)[] {
  return forumRows(raw).map(parseRow);
}

export function parseForumThreads(raw: unknown): ForumDraft[] {
  const accepted: ForumDraft[] = [];
  for (const draft of parseForumSlots(raw)) {
    if (draft && !duplicateThread(draft, accepted)) accepted.push(draft);
    if (accepted.length === THREAD_TARGET) break;
  }
  return accepted;
}
