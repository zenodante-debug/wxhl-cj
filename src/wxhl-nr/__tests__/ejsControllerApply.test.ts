import { afterEach, describe, expect, test, vi } from 'vitest';
import { ANTI_OOC_ENTRY_NAME, EJS_CONTROLLER_ENTRY_NAMES, EJS_CONTROLLER_OPTIONS } from '../ejsController';
import {
  applyEjsController,
  ejsControllerState,
  resetEjsControllerStateForTest,
  selectEjsController,
} from '../ejsControllerApply';

interface Entry {
  uid: number;
  name: string;
  enabled: boolean;
}

const FULL = 'EJS/主线事件控制器';
const MECH = 'EJS/主线事件控制器（纯机制版）';
const PURE = 'EJS/主线事件控制器（纯纯机制版）';
const ANTI_OOC = '核心角色反OOC速查锚点';

const TARGETS = (): Entry[] => [
  { uid: 1, name: ANTI_OOC, enabled: true },
  { uid: 190371, name: FULL, enabled: true },
  { uid: 170, name: MECH, enabled: false },
  { uid: 205, name: PURE, enabled: false },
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
  return entries
    .filter(entry => EJS_CONTROLLER_ENTRY_NAMES.includes(entry.name) && entry.enabled)
    .map(entry => entry.name);
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetEjsControllerStateForTest();
});

describe('ejsController 元数据', () => {
  test('三档控制器精确映射世界书条目名及反 OOC 条目名', () => {
    expect(EJS_CONTROLLER_OPTIONS.map(o => [o.id, o.entryName])).toEqual([
      ['full', FULL],
      ['mech', MECH],
      ['pure', PURE],
    ]);
    expect(ANTI_OOC_ENTRY_NAME).toBe(ANTI_OOC);
  });
});

describe('applyEjsController', () => {
  test('选中纯纯机制版同时关闭反 OOC 锚点，切回纯机制版/完整版自动重新开启（与 uid 无关）', async () => {
    const books = {
      主书: [],
      回廊书: [
        { uid: 99, name: ANTI_OOC, enabled: true },
        { uid: 1, name: FULL, enabled: true },
        { uid: 2, name: MECH, enabled: true },
        { uid: 3, name: PURE, enabled: false },
      ],
    };
    setup({ books });

    await applyEjsController('pure');
    expect(enabledTargets(books['回廊书'])).toEqual([PURE]);
    expect(books['回廊书'].find(entry => entry.name === ANTI_OOC)!.enabled).toBe(false);
    expect(ejsControllerState.appliedId).toBe('pure');
    expect(ejsControllerState.error).toBe('');

    await applyEjsController('mech');
    expect(enabledTargets(books['回廊书'])).toEqual([MECH]);
    expect(books['回廊书'].find(entry => entry.name === ANTI_OOC)!.enabled).toBe(true);
    expect(ejsControllerState.appliedId).toBe('mech');

    await applyEjsController('full');
    expect(enabledTargets(books['回廊书'])).toEqual([FULL]);
    expect(books['回廊书'].find(entry => entry.name === ANTI_OOC)!.enabled).toBe(true);
    expect(ejsControllerState.appliedId).toBe('full');
  });

  test('缺任一条目时零写入并报出缺失名', async () => {
    const books = { 主书: [], 回廊书: TARGETS().filter(entry => entry.name !== PURE) };
    const { update } = setup({ books });

    await expect(applyEjsController('mech')).rejects.toThrow(PURE);

    expect(update).not.toHaveBeenCalled();
    expect(ejsControllerState.appliedId).toBeNull();
    expect(ejsControllerState.error).toContain(PURE);
  });

  test('条目只在未绑定书时拒绝写入并提示绑定', async () => {
    const books = { 主书: [], 未绑定书: TARGETS() };
    const { update } = setup({ primary: '主书', additional: [], all: ['主书', '未绑定书'], books });

    await expect(applyEjsController('mech')).rejects.toThrow(/未绑定/);

    expect(update).not.toHaveBeenCalled();
    expect(ejsControllerState.appliedId).toBeNull();
  });

  test('酒馆助手写入接口缺失时响亮报错', async () => {
    const books = { 主书: [], 回廊书: TARGETS() };
    setup({ books });
    vi.stubGlobal('getWorldbook', undefined);
    vi.stubGlobal('updateWorldbookWith', undefined);

    await expect(applyEjsController('mech')).rejects.toThrow(/接口不可用/);
    expect(ejsControllerState.appliedId).toBeNull();
  });

  test('第二本书写入失败时回滚第一本', async () => {
    const books = {
      甲书: [
        { uid: 190371, name: FULL, enabled: true },
        { uid: 170, name: MECH, enabled: false },
      ],
      乙书: [{ uid: 205, name: PURE, enabled: false }],
    };
    setup({ primary: '甲书', additional: ['乙书'], books, failBook: '乙书' });

    await expect(applyEjsController('pure')).rejects.toThrow(/乙书/);

    expect(books['甲书'].find(entry => entry.name === FULL)!.enabled).toBe(true);
    expect(books['甲书'].find(entry => entry.name === MECH)!.enabled).toBe(false);
    expect(ejsControllerState.appliedId).toBeNull();
    expect(ejsControllerState.error).toContain('乙书');
  });
});

describe('并发串行', () => {
  test('快速连选两档，最终只保留后一档', async () => {
    const books = { 主书: [], 回廊书: TARGETS() };
    setup({ books });

    const first = selectEjsController('mech');
    const second = selectEjsController('pure');
    await Promise.all([first, second]);

    expect(enabledTargets(books['回廊书'])).toEqual([PURE]);
    expect(ejsControllerState.appliedId).toBe('pure');
    expect(ejsControllerState.applying).toBe(false);
  });
});
