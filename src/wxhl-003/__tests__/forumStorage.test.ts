import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ForumPost, ForumThread } from '../data';
import { FORUM_KEY, MAX_FORUM_BYTES, limitForumCache, loadForumCache, saveForumCache, type ForumCache } from '../forumStorage';

function floor(i: number, author = '楼主', content = '楼层内容'): ForumPost {
  return { id: i, floor: i, author, content, time: '今天', depth: i === 1 ? 0 : 1 };
}

function thread(id: number, posts?: ForumPost[], author = '楼主'): ForumThread {
  return { id, author, section: 'intel', title: '讨论' + id, preview: '某天', time: '昨晚', replies: 1,
    hotAuthor: '', hotComment: '', hotLikes: 0, posts };
}

function cache(...threads: ForumThread[]): ForumCache {
  return { version: 1, threads, requirePlayerPosts: false, influenceEvents: [] };
}

const size = (value: ForumCache) => new TextEncoder().encode(JSON.stringify(value)).byteLength;
afterEach(() => vi.unstubAllGlobals());

describe('论坛聊天变量', () => {
  it('读取不写回，初始数据不共享，空列表不会还原默认帖', () => {
    const get = vi.fn(() => ({}));
    vi.stubGlobal('getVariables', get);
    const replace = vi.fn();
    vi.stubGlobal('replaceVariables', replace);
    const first = loadForumCache();
    expect(first.requirePlayerPosts).toBe(false);
    first.threads[0].title = '污染';
    expect(loadForumCache().threads[0].title).not.toBe('污染');
    get.mockReturnValue({ [FORUM_KEY]: cache() });
    expect(loadForumCache().threads).toEqual([]);
    expect(replace).not.toHaveBeenCalled();
  });

  it('读最新聊天变量合并写入，绝对保留 MVU、制造和其他键，存储不共享代理', () => {
    let vars: Record<string, any> = { stat_data: { 旧: 1 }, [FORUM_KEY]: cache(thread(1)) };
    const get = vi.fn(() => vars);
    const replace = vi.fn((value: Record<string, any>) => { vars = value; });
    vi.stubGlobal('getVariables', get);
    vi.stubGlobal('replaceVariables', replace);
    const loaded = reactive(loadForumCache());
    const latest = { stat_data: { 新: 2 }, wxhl003_crafting: { 配方库: { 护符: 3 } }, extra: [1, 2] };
    Object.assign(vars, latest);
    loaded.requirePlayerPosts = true;
    saveForumCache(loaded);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenLastCalledWith({ type: 'chat' });
    expect(replace).toHaveBeenCalledWith({ ...latest, wxhl003_forum: loaded }, { type: 'chat' });
    loaded.threads[0].title = '写完后再改';
    expect(vars[FORUM_KEY].threads[0].title).toBe('讨论1');
    expect(isProxy(vars[FORUM_KEY].threads[0])).toBe(false);
    expect(vars.stat_data).toEqual({ 新: 2 });
  });

  it('每分区 8 条 AI 帖，手发主帖独立，含手发回复的旧帖优先保留，事件去重后取 30 条', () => {
    const ai = Array.from({ length: 10 }, (_, i) => thread(i + 1));
    ai[0].posts = [floor(1), floor(2, '我')];
    const input = cache(...ai, thread(11, [floor(1, '我')], '我'), { ...thread(12), section: 'trade' });
    input.influenceEvents = Array.from({ length: 33 }, (_, i) => ({ event: '影响' + i, section: 'trade', impact: '' }));
    const saved = limitForumCache(input);
    expect(saved.threads.map(t => t.id)).toEqual([1, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(saved.influenceEvents).toHaveLength(30);
    expect(saved.influenceEvents[0].event).toBe('影响3');
  });

  it('只移除较老的 AI 回复，保留楼主和手发楼层，楼号连续', () => {
    const posts = Array.from({ length: 40 }, (_, i) => floor(i + 1, i === 1 ? '我' : '其他人'));
    const t = limitForumCache(cache(thread(1, posts))).threads[0];
    expect(t.posts).toHaveLength(30);
    expect(t.posts?.map(p => p.id).slice(0, 3)).toEqual([1, 2, 13]);
    expect(t.posts?.at(-1)).toMatchObject({ id: 40, floor: 30 });
    expect(t.replies).toBe(29);
    expect(posts).toHaveLength(40);
  });

  it('512 KiB 按 UTF-8 计，先裁最旧详情，较新的详情和原始快照不动', () => {
    const text = '文'.repeat(93000);
    const input = cache(thread(2, [floor(1, '乙', text)]), thread(1, [floor(1, '甲', text)]));
    expect(JSON.stringify(input).length).toBeLessThan(MAX_FORUM_BYTES);
    expect(size(input)).toBeGreaterThan(MAX_FORUM_BYTES);
    const saved = limitForumCache(input);
    expect(saved.threads[1].posts).toBeUndefined();
    expect(saved.threads[0].posts).toHaveLength(1);
    expect(size(saved)).toBeLessThanOrEqual(MAX_FORUM_BYTES);
    expect(input.threads[1].posts).toHaveLength(1);
  });

  it('详情不足以释放容量才删除最旧 AI 帖，保住手发原文和 AI 帖内的手发回复', () => {
    const input = cache(
      thread(0, [floor(1, '我', '原创长文')], '我'),
      thread(1, [floor(1, '作者', '长'.repeat(90000)), floor(2, '我', '手发回复')]),
      { ...thread(2), preview: '旧'.repeat(90000) },
      { ...thread(3), preview: '新'.repeat(90000) },
    );
    const saved = limitForumCache(input);
    expect(size(saved)).toBeLessThanOrEqual(MAX_FORUM_BYTES);
    expect(saved.threads.map(t => t.id)).toEqual([0, 1, 3]);
    expect(saved.threads[0].posts?.[0].content).toBe('原创长文');
    expect(saved.threads[1].posts?.[1].content).toBe('手发回复');
  });

  it('无法读取最新顶层变量时禁止保存，防止覆盖其他键', () => {
    const replace = vi.fn();
    vi.stubGlobal('replaceVariables', replace);
    vi.stubGlobal('getVariables', () => null);
    expect(() => saveForumCache(cache())).toThrow('聊天变量尚未就绪');
    expect(replace).not.toHaveBeenCalled();
  });

  it('玩家内容自身超限时拒绝覆盖存档', () => {
    const replace = vi.fn();
    vi.stubGlobal('replaceVariables', replace);
    const original = thread(1, [floor(1, '我', '长'.repeat(180000))], '我');
    expect(() => saveForumCache(cache(original))).toThrow('512 KiB');
    const many = thread(1, Array.from({ length: 31 }, (_, i) => floor(i + 1, '我')), '我');
    expect(() => saveForumCache(cache(many))).toThrow('30 楼');
    expect(replace).not.toHaveBeenCalled();
  });
});
