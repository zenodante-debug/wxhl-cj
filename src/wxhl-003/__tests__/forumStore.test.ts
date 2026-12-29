import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { directFetchChat } from '../aiTransport';
import { sanitizeJsonSchema } from '../schemaSanitize';
import { useForumStore } from '../store';
import type { ForumCache } from '../forumStorage';
import type { InfluenceEvent } from '../forumParser';
import { TIEBA_STYLE, type ForumThread } from '../data';

vi.mock('../aiTransport', () => ({ directFetchChat: vi.fn() }));
const ai = vi.mocked(directFetchChat);
const send = (rows: unknown) => ai.mockResolvedValueOnce(JSON.stringify(rows));
const prompt = (i = 0) => ai.mock.calls[i][1];
const list = (size: number, prefix = '普通') =>
  Array.from({ length: size }, (_, i) => ({ title: prefix + i, preview: '讨论如何交易' + i, author: '老张' + i }));
const first = { event: '夺回星沙城', nickname: '赤焰客', impact: '大', section: 'intel' };
const second = { event: '护送蓝鲸船队', impact: '中', section: 'trade' };
const hero1 = { title: '夺回星沙城那一战', preview: '赤焰客真有两下子' };
const hero2 = { title: '怎么看护送蓝鲸船队', preview: '大家都说说' };
function thread(name: string): ForumThread {
  return { id: 1, section: 'trade', title: name, preview: '从前的内容', author: '楼主', replies: 2,
    time: '昨天', hotAuthor: '', hotComment: '', hotLikes: 0 };
}
function snapshot(name: string): ForumCache {
  return { version: 1, threads: [thread(name)], influenceEvents: [], requirePlayerPosts: false };
}
let chatId: string;
let chats: Record<string, { wxhl003_forum: ForumCache; stat_data: any; wxhl003_crafting: unknown }>;
let onChanged: (id: string) => void;
let store: ReturnType<typeof useForumStore>;
const stop = vi.fn();
const register = vi.fn((_event, callback) => { onChanged = callback; return { stop }; });
const write = vi.fn((value, option) => {
  expect(option).toEqual({ type: 'chat' });
  chats[chatId] = value;
});
const read = vi.fn(({ type }) => type === 'chat' ? chats[chatId] : {});
const messages = vi.fn(() => [{ role: 'assistant', message: '昨夜穿过蓝色迷雾' }]);
const saved = () => chats[chatId].wxhl003_forum;
function switchChat(id: string) {
  chatId = id;
  onChanged(id);
}
function init(players = false, events: InfluenceEvent[] = []) {
  saved().requirePlayerPosts = players;
  saved().influenceEvents = events;
  store.init();
}
function deferred() {
  let resolve!: (raw: string) => void;
  let reject!: (err: Error) => void;
  const promise = new Promise<string>((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.clearAllMocks();
  ai.mockReset().mockResolvedValue('[]');
  vi.spyOn(console, 'info').mockImplementation(() => {});
  chatId = 'A';
  const actor = { 头部: { 姓名: '云澜', 称号: { 当前称号: { 名称: '孤城一剑' } } }, 职业: { 名称: '星河术士' } };
  chats = {
    A: { wxhl003_forum: snapshot('甲档旧帖'), stat_data: { 契约者: actor }, wxhl003_crafting: { 库: 1 } },
    B: { wxhl003_forum: snapshot('乙档旧帖'), stat_data: {}, wxhl003_crafting: { 库: 2 } },
  };
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', { setItem: (k: string, v: string) => storage.set(k, v), getItem: (k: string) => storage.get(k) });
  vi.stubGlobal('SillyTavern', { getCurrentChatId: () => chatId });
  vi.stubGlobal('getVariables', read);
  vi.stubGlobal('replaceVariables', write);
  vi.stubGlobal('tavern_events', { CHAT_CHANGED: 'chat_id_changed' });
  vi.stubGlobal('eventOn', register);
  vi.stubGlobal('getChatMessages', messages);
  vi.stubGlobal('getLastMessageId', () => 10);
  setActivePinia(createPinia());
  store = useForumStore();
  Object.assign(store.settings.primary, { url: 'https://test.invalid', apiKey: 'mock', model: 'mock' });
});

afterEach(() => {
  store.disposeForum();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('分区整体刷新', () => {
  it('实际发送的 JSON Schema 经过公共净化后仍有必填标题，兼容 title 和标题', async () => {
    init();
    send([{ 标题: '真正的标题', preview: '截然不同的首句' }, ...list(5)]);
    await store.refreshSection('trade');
    const schema = sanitizeJsonSchema(ai.mock.calls[0][2]!.value);
    const item = schema.properties.threads.items;
    expect(item.properties.标题).toEqual({ type: 'string' });
    expect(item.required).toContain('标题');
    expect(saved().threads[0].title).toBe('真正的标题');
    expect(saved().threads[1].title).toBe('普通0');
  });

  it('残缺列表保留完整帖，仅补缺失名额，跨轮去重，其他分区和聊天顶层键不动', async () => {
    saved().threads.push({ ...thread('别区'), id: 2, section: 'intel' });
    init();
    ai.mockResolvedValueOnce('{"threads":' + JSON.stringify(list(5)).slice(0, -1) + ',{"title":"截断');
    send({ 帖子: [list(1)[0], { 标题: '新帖', 摘要: '遗迹深处发现宝藏' }, { 内容: '一起走吗？今晚出发' }] });
    await store.refreshSection('trade');
    expect(ai).toHaveBeenCalledTimes(2);
    expect(prompt(1)).toContain('仅生成 3 条');
    expect(prompt(1)).not.toContain('要求生成 8 条');
    expect(store.threads.map(t => t.title)).toEqual([...list(5).map(t => t.title), '新帖', '一起走吗', '别区']);
    expect(saved().threads).toEqual(store.threads);
    expect(write).toHaveBeenCalledTimes(1);
    expect(chats.A.stat_data.契约者.头部.姓名).toBe('云澜');
    expect(chats.A.wxhl003_crafting).toEqual({ 库: 1 });
  });

  it.each([6, 7, 8, 11])('首轮 %i 条只请求一次，最多保留八条', async n => {
    init();
    send(list(n));
    await store.refreshSection('trade');
    expect(store.threads).toHaveLength(Math.min(n, 8));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it.each(['', '[]', '{"posts":[]}', JSON.stringify(list(1))])('空回或单条 %s 补缺仍不足时保留原帖', async raw => {
    init();
    ai.mockResolvedValue(raw);
    await store.refreshSection('trade');
    expect(ai).toHaveBeenCalledTimes(3);
    expect(prompt(1)).toContain('定向补缺');
    expect(store.lastError).toContain('已保留原列表');
    expect(store.threads[0].title).toBe('甲档旧帖');
    expect(write).not.toHaveBeenCalled();
    expect(store.refreshing).toBe(false);
  });

  it('补缺时接口失败也不提前清空原列表', async () => {
    init();
    send(list(3));
    ai.mockRejectedValueOnce(Object.assign(new Error('拒绝访问'), { __wxhlStatus: 403 }));
    await store.refreshSection('trade');
    expect(store.lastError).toContain('拒绝访问');
    expect(store.threads[0].title).toBe('甲档旧帖');
    expect(write).not.toHaveBeenCalled();
  });

  it('默认关闭，保持按分区筛选影响，不读近期剧情和档案', async () => {
    init(false, [first, second]);
    send(list(8));
    await store.refreshSection('trade');
    expect(store.requirePlayerPosts).toBe(false);
    expect(prompt()).toContain(second.event);
    expect(prompt()).not.toContain(first.event);
    expect(prompt()).not.toContain('云澜');
    expect(messages).not.toHaveBeenCalled();
  });
});

describe('固定玩家槽位', () => {
  it('同一人物的通用开头不算事迹，第三槽及以后不重复玩家主题', async () => {
    init(true, [{ ...first, event: '云澜最近在副本中夺回星沙城' }, second]);
    send([{ title: '云澜最近在副本中散步', preview: '看看风景' }, hero2, hero1, ...list(4)]);
    send([hero1]);
    await store.refreshSection('trade');
    expect(prompt(1)).toContain('仅生成 1 条');
    expect(saved().threads.map(t => t.title)).toEqual([hero1.title, hero2.title, ...list(4).map(t => t.title)]);
  });

  it('多事件跨分区分配，玩家帖计入总数，普通帖从第三条开始', async () => {
    init(true, [first, second]);
    send([hero1, hero2, ...list(6)]);
    await store.refreshSection('trade');
    expect(store.threads).toHaveLength(8);
    expect(store.threads.slice(0, 3).map(t => t.title)).toEqual([hero1.title, hero2.title, '普通0']);
    expect(prompt().indexOf(first.event)).toBeLessThan(prompt().indexOf(second.event));
    expect(messages).not.toHaveBeenCalled();
  });

  it('单事件两个不同视角，重复帖只重补第二槽', async () => {
    init(true, [first]);
    send([hero1, hero1, ...list(4)]);
    send([{ title: '攻城战值得吗', preview: '如何评估夺回星沙城的代价' }]);
    await store.refreshSection('trade');
    expect(prompt()).toContain('围观者视角');
    expect(prompt()).toContain('分析者视角');
    expect(prompt(1)).toContain('仅生成 1 条');
    expect(prompt(1)).toContain('第 2 条（玩家帖）');
    expect(prompt(1)).not.toContain('第 1 条（玩家帖）');
    expect(store.threads.map(t => t.title)).toEqual([hero1.title, '攻城战值得吗', ...list(4).map(t => t.title)]);
  });

  it.each([null, { title: '普通帖', preview: '天气晴朗', author: '赤焰客' }, { title: '无关', preview: second.event }])(
    '第一槽无效时不能以普通帖、错误事迹或第二槽左移顶替', async bad => {
      init(true, [first, second]);
      send([bad, hero2, ...list(6)]);
      send([hero1]);
      await store.refreshSection('trade');
      expect(prompt(1)).toContain('仅生成 1 条');
      expect(prompt(1)).toContain('第 1 条（玩家帖）');
      expect(prompt(1)).not.toContain('第 2 条（玩家帖）');
      expect(saved().threads.slice(0, 2).map(t => t.title)).toEqual([hero1.title, hero2.title]);
    },
  );

  it('无有效事件时使用当前档案和截短剧情，按姓名、称号、职业识别', async () => {
    init(true, [{ ...first, event: '待定' }]);
    messages.mockReturnValueOnce([{ role: 'assistant', message: '穿过蓝色迷雾' + '长'.repeat(5000) + '不该出现' }]);
    send([{ title: '云澜的近况', preview: '有谁知道' }, { title: '孤城一剑的职业', preview: '讨论下星河术士' }, ...list(4)]);
    await store.refreshSection('trade');
    expect(prompt()).toContain('云澜');
    expect(prompt()).toContain('孤城一剑');
    expect(prompt()).toContain('穿过蓝色迷雾');
    expect(prompt()).not.toContain('不该出现');
    expect(messages).toHaveBeenCalledWith('5-10');
    expect(saved().threads).toHaveLength(6);
  });

  it('完全缺少档案与剧情时不请求 AI 编造素材', async () => {
    init(true);
    chats.A.stat_data = {};
    messages.mockReturnValueOnce([]);
    await store.refreshSection('trade');
    expect(ai).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    expect(store.lastError).toContain('缺少玩家');
  });

  it('普通帖数量达标也不能跳过玩家槽校验，反复失败保留原列表', async () => {
    init(true, [first, second]);
    ai.mockResolvedValue(JSON.stringify(list(8)));
    await store.refreshSection('trade');
    expect(ai).toHaveBeenCalledTimes(3);
    expect(prompt(2)).toContain('仅生成 2 条');
    expect(store.lastError).toContain('关联校验失败');
    expect(saved().threads[0].title).toBe('甲档旧帖');
    expect(write).not.toHaveBeenCalled();
  });
});

describe('保存每项论坛操作', () => {
  it('分析、单删、清空立即写入，开关按聊天保存，删除后在途分析不能复活旧事件', async () => {
    init();
    send({ events: [first, second, { event: '待定' }] });
    await store.extractInfluence();
    expect(saved().influenceEvents).toEqual([first, second]);
    store.requirePlayerPosts = true;
    expect(saved().requirePlayerPosts).toBe(true);
    const pending = deferred();
    ai.mockReturnValueOnce(pending.promise);
    const request = store.extractInfluence();
    await Promise.resolve();
    store.removeInfluence(0);
    expect(saved().influenceEvents).toEqual([second]);
    pending.resolve(JSON.stringify({ events: [first] }));
    await request;
    expect(store.influenceEvents).toEqual([second]);
    switchChat('B');
    expect(store.requirePlayerPosts).toBe(false);
    expect(store.influenceEvents).toEqual([]);
    switchChat('A');
    expect(store.requirePlayerPosts).toBe(true);
    expect(store.influenceEvents).toEqual([second]);
    store.clearInfluence();
    expect(saved().influenceEvents).toEqual([]);
    expect(write).toHaveBeenCalledTimes(4);
  });

  it('详情、手动回复、自动回复、发帖分别保存，刷新和重载保留玩家作品', async () => {
    init();
    const original = store.threads[0];
    send({ fullContent: '帖子全文', comments: [{ author: '看客', content: '好文', replies: [{ author: '我', content: '伪装' }] }] });
    await store.generateThreadDetail(original);
    expect(saved().threads[0].posts?.map(p => p.author)).toEqual(['楼主', '看客', '匿名']);
    expect(store.addReply(original, '我来回复')).toBe(true);
    expect(saved().threads[0].posts?.at(-1)).toMatchObject({ author: '我', content: '我来回复' });
    send({ replies: [{ author: '看客', content: '欢迎' }] });
    await store.generateReplies(original);
    expect(saved().threads[0].posts?.at(-1)?.content).toBe('欢迎');
    const mine = store.createThread('trade', '原创', '我的原文'.repeat(50))!;
    expect(saved().threads[0].posts?.[0].content).toBe('我的原文'.repeat(50));
    await store.generateThreadDetail(mine);
    expect(ai).toHaveBeenCalledTimes(2);
    send(list(8));
    await store.refreshSection('trade');
    switchChat('B');
    switchChat('A');
    expect(store.threads.filter(t => t.author !== '我')).toHaveLength(8);
    expect(store.threads.find(t => t.id === mine.id)?.posts?.[0].content).toBe('我的原文'.repeat(50));
    expect(store.threads.find(t => t.id === 1)?.posts?.[3].content).toBe('我来回复');
    expect(write).toHaveBeenCalledTimes(5);
  });

  it('AI 回复失败不撤销手发楼层，写入失败不伪报成功', async () => {
    init();
    const mine = store.createThread('trade', '原创', '新正文')!;
    store.addReply(mine, '补充');
    ai.mockRejectedValueOnce(Object.assign(new Error('无权限'), { __wxhlStatus: 401 }));
    await store.generateReplies(mine);
    expect(saved().threads[0].posts?.at(-1)?.content).toBe('补充');
    expect(store.replying).toBe(false);
    expect(store.lastError).toBe('无权限');
    write.mockImplementationOnce(() => { throw new Error('写入异常'); });
    expect(store.addReply(mine, '丢失风险')).toBe(false);
    expect(mine.posts).toHaveLength(2);
    expect(store.storageError).toContain('写入异常');
  });

  it('文风随全局设置加载，三种请求都使用同一值，不进入聊天缓存', async () => {
    init();
    store.setForumStyle('  言简意赅，句末用句号  ');
    expect(JSON.parse(localStorage.getItem('wxhl003_settings')!).forumStylePrompt).toBe('言简意赅，句末用句号');
    switchChat('B');
    store.disposeForum();
    setActivePinia(createPinia());
    store = useForumStore();
    store.init();
    send(list(6));
    await store.refreshSection('trade');
    send({ fullContent: '正文' });
    await store.generateThreadDetail(store.threads[0]);
    send({ replies: [{ content: '答复' }] });
    await store.generateReplies(store.threads[0]);
    for (const i of [0, 1, 2]) expect(prompt(i)).toContain('言简意赅，句末用句号');
    expect(Object.keys(saved()).sort()).toEqual(['influenceEvents', 'requirePlayerPosts', 'threads', 'version']);
    store.setForumStyle('  ');
    send(list(6));
    await store.refreshSection('trade');
    expect(prompt(3)).toContain(TIEBA_STYLE);
  });
});

describe('CHAT_CHANGED 与请求隔离', () => {
  it('A 的定向补缺在 B 档返回后既不重试也不改动 B 的内容', async () => {
    init();
    const pending = deferred();
    send(list(2));
    ai.mockReturnValueOnce(pending.promise);
    const job = store.refreshSection('trade');
    await vi.waitFor(() => expect(ai).toHaveBeenCalledTimes(2));
    switchChat('B');
    pending.resolve('[]');
    await job;
    expect(ai).toHaveBeenCalledTimes(2);
    expect(store.lastError).toBe('');
    expect(store.threads[0].title).toBe('乙档旧帖');
    expect(write).not.toHaveBeenCalled();
  });

  it('卸载后不接受在途请求成功回包', async () => {
    init();
    const pending = deferred();
    ai.mockReturnValueOnce(pending.promise);
    const job = store.refreshSection('trade');
    await Promise.resolve();
    store.disposeForum();
    pending.resolve(JSON.stringify(list(6)));
    await job;
    expect(store.threads).toEqual([]);
    expect(store.refreshing).toBe(false);
    expect(write).not.toHaveBeenCalled();
  });

  it('先读后写，仅注册一次，切换通知清理界面，卸载解绑并阻止写入', () => {
    store.createThread('trade', '未初始化', '不能写');
    store.clearInfluence();
    expect(write).not.toHaveBeenCalled();
    const reset = vi.fn();
    store.init(reset);
    store.init();
    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith('chat_id_changed', expect.any(Function));
    expect(store.threads[0].title).toBe('甲档旧帖');
    const old = store.threads[0];
    store.lastError = '上次错误';
    store.influenceError = '旧影响错误';
    switchChat('B');
    expect(reset).toHaveBeenCalledTimes(1);
    expect(store.lastError + store.influenceError).toBe('');
    expect(store.threads[0].title).toBe('乙档旧帖');
    switchChat('A');
    expect(store.threads[0]).not.toBe(old);
    store.disposeForum();
    expect(stop).toHaveBeenCalledTimes(1);
    store.setRequirePlayerPosts(true);
    expect(write).not.toHaveBeenCalled();
  });

  it('初读失败不能用空缓存覆盖，切档后可以重新加载', () => {
    read.mockImplementationOnce(() => { throw new Error('变量未就绪'); });
    init();
    expect(store.ready).toBe(false);
    expect(store.storageError).toContain('变量未就绪');
    store.createThread('trade', '写入', '正文');
    expect(write).not.toHaveBeenCalled();
    switchChat('B');
    expect(store.ready).toBe(true);
  });

  it('世界书读取期间切档，即便回到同一档也不再发 AI 请求', async () => {
    init();
    const wb = deferred();
    store.settings.selectedWorldbooks = ['测试'];
    vi.stubGlobal('getWorldbook', () => wb.promise.then(() => []));
    const request = store.refreshSection('trade');
    switchChat('B');
    switchChat('A');
    wb.resolve('');
    await request;
    expect(ai).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it('聊天 ID 已变化但事件尚未到来时阻止写入', async () => {
    init();
    const pending = deferred();
    ai.mockReturnValueOnce(pending.promise);
    const job = store.refreshSection('trade');
    await Promise.resolve();
    chatId = 'B';
    pending.resolve(JSON.stringify(list(8)));
    await job;
    store.clearInfluence();
    expect(write).not.toHaveBeenCalled();
    expect(saved().threads[0].title).toBe('乙档旧帖');
  });

  it('同一聊天的旧请求不能覆盖新请求或提前解除忙碌状态', async () => {
    init();
    const older = deferred(), newer = deferred();
    ai.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    const oldJob = store.refreshSection('trade');
    await Promise.resolve();
    const newJob = store.refreshSection('trade');
    await Promise.resolve();
    older.resolve(JSON.stringify(list(6, '旧')));
    await oldJob;
    expect(store.refreshing).toBe(true);
    expect(write).not.toHaveBeenCalled();
    newer.resolve(JSON.stringify(list(6, '新')));
    await newJob;
    expect(saved().threads[0].title).toBe('新0');
    expect(store.refreshing).toBe(false);
  });

  const cases = [
    ['refreshing', () => store.refreshSection('trade'), JSON.stringify(list(6))],
    ['generating', () => store.generateThreadDetail(store.threads[0]), '{"fullContent":"新正文"}'],
    ['replying', () => store.generateReplies(store.threads[0]), '{"replies":[{"content":"新回复"}]}'],
    ['influenceAnalyzing', () => store.extractInfluence(), JSON.stringify({ events: [second] })],
  ] as const;
  for (const [flag, run, result] of cases) {
    it.each(['成功', '异常'])(`${flag} 的 A→B→A 旧回包%s及 finally 不干扰当前请求`, async outcome => {
      if (flag === 'replying') saved().threads[0].posts = [
        { id: 2, author: '楼主', floor: 1, time: '昨天', content: '旧正文' },
      ];
      init();
      const old = deferred(), fresh = deferred();
      ai.mockReturnValueOnce(old.promise).mockReturnValueOnce(fresh.promise);
      const a = run();
      await Promise.resolve();
      expect(store[flag]).toBe(true);
      switchChat('B');
      expect(store[flag]).toBe(false);
      expect(store.threads[0].title).toBe('乙档旧帖');
      switchChat('A');
      const b = run();
      await Promise.resolve();
      expect(ai).toHaveBeenCalledTimes(2);
      if (outcome === '成功') old.resolve(result);
      else old.reject(new Error('过期的错误'));
      await a;
      expect(store[flag]).toBe(true);
      expect(store.lastError + store.influenceError + store.storageError).toBe('');
      expect(write).not.toHaveBeenCalled();
      expect(chats.B.wxhl003_forum).toEqual(snapshot('乙档旧帖'));
      fresh.resolve(result);
      await b;
      expect(write).toHaveBeenCalledTimes(1);
      expect(store[flag]).toBe(false);
    });
  }
});
