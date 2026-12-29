import { afterEach, describe, expect, test, vi } from 'vitest';
import { applyDifficulty, difficultyState, resetDifficultyStateForTest, selectDifficulty } from '../difficultyApply';

interface Entry {
  uid: number;
  name: string;
  enabled: boolean;
}

const TARGETS = (): Entry[] => [
  { uid: 1, name: '难度_超脱者父亲', enabled: false },
  { uid: 2, name: '难度_默认', enabled: true },
  { uid: 3, name: '难度_现实回廊', enabled: false },
];

interface SetupOptions {
  primary?: string;
  additional?: string[];
  all?: string[];
  books: Record<string, Entry[]>;
  failBook?: string;
}

function setup({ primary = '主书', additional = ['回廊书'], all, books, failBook }: SetupOptions) {
  const update = vi.fn(async (name: string, updater: (entries: Entry[]) => Entry[]) => {
    if (failBook && name === failBook) throw new Error(`写入 ${name} 失败`);
    const next = updater(structuredClone(books[name] ?? []));
    books[name] = next;
    return next;
  });
  vi.stubGlobal(
    'getCharWorldbookNames',
    vi.fn(() => ({ primary, additional })),
  );
  vi.stubGlobal(
    'getWorldbookNames',
    vi.fn(() => all ?? [primary, ...additional]),
  );
  vi.stubGlobal(
    'getGlobalWorldbookNames',
    vi.fn(() => []),
  );
  vi.stubGlobal(
    'getChatWorldbookName',
    vi.fn(() => null),
  );
  vi.stubGlobal(
    'getWorldbook',
    vi.fn(async (name: string) => structuredClone(books[name] ?? [])),
  );
  vi.stubGlobal('updateWorldbookWith', update);
  return { update };
}

function enabledTargets(entries: Entry[]): string[] {
  return entries.filter(entry => entry.name.startsWith('难度_') && entry.enabled).map(entry => entry.name);
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetDifficultyStateForTest();
});

describe('applyDifficulty', () => {
  test('选中一档后三档恰好一条 enabled', async () => {
    const books = { 主书: [], 回廊书: TARGETS() };
    setup({ books });

    await applyDifficulty('reality');

    expect(enabledTargets(books['回廊书'])).toEqual(['难度_现实回廊']);
    expect(difficultyState.appliedId).toBe('reality');
    expect(difficultyState.error).toBe('');
  });

  test('缺任一条目时零写入并报出缺失名', async () => {
    const books = { 主书: [], 回廊书: TARGETS().filter(entry => entry.name !== '难度_现实回廊') };
    const { update } = setup({ books });

    await expect(applyDifficulty('reality')).rejects.toThrow(/难度_现实回廊/);

    expect(update).not.toHaveBeenCalled();
    expect(difficultyState.appliedId).toBeNull();
    expect(difficultyState.error).toContain('难度_现实回廊');
  });

  test('条目只在未绑定书时拒绝写入并提示绑定', async () => {
    const books = { 主书: [], 未绑定书: TARGETS() };
    const { update } = setup({ primary: '主书', additional: [], all: ['主书', '未绑定书'], books });

    await expect(applyDifficulty('reality')).rejects.toThrow(/未绑定/);

    expect(update).not.toHaveBeenCalled();
    expect(difficultyState.appliedId).toBeNull();
  });

  test('酒馆助手写入接口缺失时响亮报错', async () => {
    const books = { 主书: [], 回廊书: TARGETS() };
    setup({ books });
    vi.stubGlobal('getWorldbook', undefined);
    vi.stubGlobal('updateWorldbookWith', undefined);

    await expect(applyDifficulty('reality')).rejects.toThrow(/接口不可用/);
    expect(difficultyState.appliedId).toBeNull();
  });

  test('第二本书写入失败时回滚第一本', async () => {
    const books = {
      甲书: [
        { uid: 1, name: '难度_超脱者父亲', enabled: true },
        { uid: 2, name: '难度_默认', enabled: false },
      ],
      乙书: [{ uid: 3, name: '难度_现实回廊', enabled: false }],
    };
    setup({ primary: '甲书', additional: ['乙书'], books, failBook: '乙书' });

    await expect(applyDifficulty('reality')).rejects.toThrow(/乙书/);

    // 甲书被回滚：超脱者父亲恢复为开启
    expect(books['甲书'].find(entry => entry.name === '难度_超脱者父亲')!.enabled).toBe(true);
    expect(difficultyState.appliedId).toBeNull();
    expect(difficultyState.error).toContain('乙书');
  });
});

describe('并发串行', () => {
  test('快速连选两档，最终只保留后一档', async () => {
    const books = { 主书: [], 回廊书: TARGETS() };
    setup({ books });

    const first = selectDifficulty('transcendent');
    const second = selectDifficulty('reality');
    await Promise.all([first, second]);

    expect(enabledTargets(books['回廊书'])).toEqual(['难度_现实回廊']);
    expect(difficultyState.appliedId).toBe('reality');
    expect(difficultyState.applying).toBe(false);
  });
});
