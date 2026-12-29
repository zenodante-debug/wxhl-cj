import { INITIAL_THREADS, type ForumThread } from './data';
import { validInfluenceEvents, THREAD_TARGET, type InfluenceEvent } from './forumParser';

export const FORUM_KEY = 'wxhl003_forum';
export const MAX_FORUM_BYTES = 512 * 1024;
export type CachedThread = ForumThread & { tag?: string };
export interface ForumCache {
  version: 1;
  threads: CachedThread[];
  influenceEvents: InfluenceEvent[];
  requirePlayerPosts: boolean;
}

// “我”是手发内容的保留昵称，AI 输出在入口处归一化。
export function hasPlayerContent(t: ForumThread) {
  return t.author === '我' || t.posts?.some(p => p.author === '我');
}

function limitFloors(thread: CachedThread): CachedThread {
  const posts = thread.posts;
  if (!posts || posts.length <= 30) return thread;
  let excess = posts.length - 30;
  const kept = posts.filter((p, i) => {
    if (!i || p.author === '我' || !excess) return true;
    excess--;
    return false;
  });
  if (excess) throw new Error('本帖已有 30 楼，无法再保存新回复');
  return { ...thread, posts: kept.map((p, i) => ({ ...p, floor: i + 1 })), replies: kept.length - 1 };
}

const encoder = new TextEncoder();
const bytes = (value: unknown) => encoder.encode(JSON.stringify(value)).byteLength;

/** 使用单调递增的帖子 id 判定新旧，保留界面排序，不修改输入或共享的初始帖子。 */
export function limitForumCache(input: ForumCache): ForumCache {
  const threads = input.threads.map(limitFloors);
  const ai = threads.filter(t => t.author !== '我').sort((a, b) => a.id - b.id);
  const counts = new Map<string, number>();
  const removed = new Set<CachedThread>();
  for (const t of ai) counts.set(t.section, (counts.get(t.section) ?? 0) + 1);
  for (const t of ai) {
    const count = counts.get(t.section)!;
    if (count > THREAD_TARGET && !hasPlayerContent(t)) {
      removed.add(t);
      counts.set(t.section, count - 1);
    }
  }
  if ([...counts.values()].some(n => n > THREAD_TARGET)) throw new Error('该分区已存满含手发回复的帖子');

  const cache: ForumCache = {
    version: 1,
    threads: threads.filter(t => !removed.has(t)),
    influenceEvents: validInfluenceEvents(input.influenceEvents),
    requirePlayerPosts: input.requirePlayerPosts === true,
  };
  let total = bytes(cache);
  if (total <= MAX_FORUM_BYTES) return cache;

  // 先清最旧的 AI 详情。含手发回复时留下原帖摘要和玩家楼层，手发主帖始终保留全文。
  const oldest = cache.threads.map((_, i) => i).sort((a, b) => cache.threads[a].id - cache.threads[b].id);
  for (const i of oldest) {
    const t = cache.threads[i];
    if (!t.posts?.length) continue;
    const playerReplies = t.posts.slice(1).filter(p => p.author === '我');
    if (t.author === '我' && playerReplies.length === t.posts.length - 1) continue;
    const compact = { ...t };
    if (t.author === '我' || playerReplies.length) {
      const first = t.posts[0];
      const op = t.author === '我' || bytes(first.content) <= bytes(t.preview) ? first : { ...first, content: t.preview };
      compact.posts = [op, ...playerReplies.map((p, i) => ({ ...p, floor: i + 2 }))];
      compact.replies = playerReplies.length;
    } else {
      delete compact.posts;
    }
    total -= bytes(t) - bytes(compact);
    cache.threads[i] = compact;
    if (total <= MAX_FORUM_BYTES) return cache;
  }
  // 每移除一个数组元素还会减少一个逗号，最后一项除外。避免每次重编码整个缓存。
  const drop = new Set<number>();
  for (const i of oldest) {
    const t = cache.threads[i];
    if (hasPlayerContent(t)) continue;
    drop.add(i);
    total -= bytes(t) + Number(drop.size < cache.threads.length);
    if (total <= MAX_FORUM_BYTES) {
      cache.threads = cache.threads.filter((_, index) => !drop.has(index));
      return cache;
    }
  }
  throw new Error('论坛缓存超过 512 KiB，已保留原存档，请缩短内容');
}

function readChatVariables() {
  const vars = getVariables({ type: 'chat' });
  if (!vars || typeof vars !== 'object' || Array.isArray(vars)) throw new Error('聊天变量尚未就绪');
  return vars;
}

export function loadForumCache(): ForumCache {
  const saved = readChatVariables()[FORUM_KEY];
  const threads = saved?.version === 1 && Array.isArray(saved.threads) ? saved.threads : INITIAL_THREADS;
  return limitForumCache({
    version: 1,
    threads: klona(threads.filter((t: CachedThread) =>
      t && Number.isSafeInteger(t.id) && typeof t.section === 'string' && typeof t.title === 'string' &&
      typeof t.preview === 'string' && (!t.posts || Array.isArray(t.posts) && t.posts.every(p => typeof p?.content === 'string')),
    )),
    influenceEvents: saved?.version === 1 ? saved.influenceEvents : [],
    requirePlayerPosts: saved?.version === 1 && saved.requirePlayerPosts,
  });
}

/** 裁剪及校验均在写入前完成。每次重新读聊天变量，避免回写旧的 MVU 或制造数据。 */
export function saveForumCache(input: ForumCache, validate?: (cache: ForumCache) => void): ForumCache {
  const cache = limitForumCache(input);
  validate?.(cache);
  const vars = readChatVariables();
  replaceVariables({ ...vars, [FORUM_KEY]: klona(cache) }, { type: 'chat' });
  return cache;
}
