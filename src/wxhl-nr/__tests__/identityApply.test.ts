import { afterEach, describe, expect, test, vi } from 'vitest';
import { ejsControllerState, resetEjsControllerStateForTest } from '../ejsControllerApply';
import { IDENTITY_OPTIONS, INVADER_EJS_ENTRY_NAME } from '../identity';
import { applyIdentity, identityState, resetIdentityStateForTest, selectIdentity } from '../identityApply';
import { store } from '../store';

interface Entry {
  uid: number;
  name: string;
  enabled: boolean;
}

const INVADER = '入侵者_扮演_独狼覆写宪法';
const GEN = '入侵者_扮演_副本生成';
const SETTLE = '入侵者_扮演_副本结算';
const INVADER_ENTRIES = [INVADER, GEN, SETTLE];
const BASE_GEN = '[mvu_plot]副本生成3（新版，有标签）';
const BASE_SETTLE = '副本结算';
const BASE_ENTRIES = [BASE_GEN, BASE_SETTLE];
const EJS_FULL = 'EJS/主线事件控制器';
const EJS_MECH = 'EJS/主线事件控制器（纯机制版）';
const EJS_PURE = 'EJS/主线事件控制器（纯纯机制版）';
const ANTI_OOC = '核心角色反OOC速查锚点';
const UNRELATED = '入侵者_基础_总纲与称号进化';

const TARGETS = (): Entry[] => [
  { uid: 1, name: ANTI_OOC, enabled: false },
  { uid: 213, name: INVADER, enabled: false },
  { uid: 215, name: UNRELATED, enabled: false },
  { uid: 218, name: GEN, enabled: false },
  { uid: 219, name: SETTLE, enabled: false },
  { uid: 137, name: BASE_GEN, enabled: false },
  { uid: 64, name: BASE_SETTLE, enabled: false },
  { uid: 190371, name: EJS_FULL, enabled: true },
  { uid: 170, name: EJS_MECH, enabled: false },
  { uid: 205, name: EJS_PURE, enabled: false },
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

afterEach(() => {
  vi.unstubAllGlobals();
  resetIdentityStateForTest();
  resetEjsControllerStateForTest();
  store.ejsController = 'full';
});

describe('identity 元数据', () => {
  test('两档身份：守约者（常规契约者）与入侵者（红灵），入侵者对应世界书条目名及纯机制版 EJS', () => {
    expect(IDENTITY_OPTIONS.map(option => option.id)).toEqual(['contractee', 'invader']);
    const invader = IDENTITY_OPTIONS.find(option => option.id === 'invader')!;
    expect(invader.name).toBe('入侵者');
    expect(invader.entryNames).toEqual(INVADER_ENTRIES);
    expect(INVADER_EJS_ENTRY_NAME).toBe(EJS_MECH);
    const contractee = IDENTITY_OPTIONS.find(option => option.id === 'contractee')!;
    expect(contractee.name).toBe('守约者');
    expect(contractee.entryNames).toEqual(BASE_ENTRIES);
  });
});

describe('applyIdentity', () => {
  test('选入侵者：开启三条扮演条目与 EJS 纯机制版，关闭副本生成3/副本结算及其他两档 EJS，同步 store.ejsController', async () => {
    const books = {
      主书: [],
      回廊书: [
        { uid: 9001, name: INVADER, enabled: false },
        { uid: 214, name: UNRELATED, enabled: false },
        { uid: 777, name: GEN, enabled: false },
        { uid: 1, name: SETTLE, enabled: false },
        { uid: 137, name: BASE_GEN, enabled: true },
        { uid: 64, name: BASE_SETTLE, enabled: true },
        { uid: 190371, name: EJS_FULL, enabled: true },
        { uid: 170, name: EJS_MECH, enabled: false },
        { uid: 205, name: EJS_PURE, enabled: true },
        { uid: 1, name: ANTI_OOC, enabled: false },
      ],
    };
    setup({ books });

    await applyIdentity('invader');

    expect(books['回廊书'].filter(entry => entry.enabled).map(entry => entry.name)).toEqual([
      ...INVADER_ENTRIES,
      EJS_MECH,
      ANTI_OOC,
    ]);
    expect(books['回廊书'].find(entry => entry.name === UNRELATED)!.enabled).toBe(false);
    expect(books['回廊书'].find(entry => entry.name === BASE_GEN)!.enabled).toBe(false);
    expect(books['回廊书'].find(entry => entry.name === BASE_SETTLE)!.enabled).toBe(false);
    expect(books['回廊书'].find(entry => entry.name === EJS_FULL)!.enabled).toBe(false);
    expect(books['回廊书'].find(entry => entry.name === EJS_PURE)!.enabled).toBe(false);
    expect(identityState.appliedId).toBe('invader');
    expect(identityState.error).toBe('');
    expect(store.ejsController).toBe('mech');
    expect(ejsControllerState.appliedId).toBe('mech');
  });

  test('选入侵者的判定只看条目名：uid 全部不同、乱序也能开启并关闭常规条目与多余 EJS', async () => {
    const books = {
      主书: [],
      回廊书: [
        { uid: 5555, name: SETTLE, enabled: false },
        { uid: 42, name: INVADER, enabled: false },
        { uid: 31337, name: GEN, enabled: false },
        { uid: 888, name: BASE_GEN, enabled: true },
        { uid: 999, name: BASE_SETTLE, enabled: true },
        { uid: 1001, name: EJS_MECH, enabled: false },
        { uid: 1002, name: EJS_FULL, enabled: true },
      ],
    };
    setup({ books });

    await applyIdentity('invader');

    expect(
      books['回廊书']
        .filter(entry => entry.enabled)
        .map(entry => entry.name)
        .sort(),
    ).toEqual([...INVADER_ENTRIES, EJS_MECH].sort());
  });

  test('选守约者：开启副本生成3与副本结算，关闭三条入侵者扮演条目，不覆盖用户当前 EJS 控制器状态', async () => {
    const books = {
      主书: [],
      回廊书: [
        { uid: 213, name: INVADER, enabled: true },
        { uid: 215, name: UNRELATED, enabled: true },
        { uid: 218, name: GEN, enabled: true },
        { uid: 219, name: SETTLE, enabled: false },
        { uid: 137, name: BASE_GEN, enabled: false },
        { uid: 64, name: BASE_SETTLE, enabled: false },
        { uid: 190371, name: EJS_FULL, enabled: false },
        { uid: 170, name: EJS_MECH, enabled: false },
        { uid: 205, name: EJS_PURE, enabled: true },
      ],
    };
    setup({ books });

    await applyIdentity('contractee');

    expect(books['回廊书'].filter(entry => entry.enabled).map(entry => entry.name)).toEqual([
      UNRELATED,
      BASE_GEN,
      BASE_SETTLE,
      EJS_PURE,
    ]);
    expect(identityState.appliedId).toBe('contractee');
    expect(identityState.error).toBe('');
  });

  test('选守约者缺少副本生成3或副本结算时响亮报错且零写入', async () => {
    const books = {
      主书: [],
      回廊书: [
        { uid: 213, name: INVADER, enabled: true },
        { uid: 137, name: BASE_GEN, enabled: false },
      ],
    };
    const { update } = setup({ books });

    await expect(applyIdentity('contractee')).rejects.toThrow(BASE_SETTLE);

    expect(update).not.toHaveBeenCalled();
    expect(identityState.appliedId).toBeNull();
    expect(identityState.error).toContain(BASE_SETTLE);
  });

  test('缺少任一条扮演条目或 EJS 纯机制版时选入侵者响亮报错且零写入，并列出缺失条目', async () => {
    const books = {
      主书: [],
      回廊书: [
        { uid: 213, name: INVADER, enabled: false },
        { uid: 218, name: GEN, enabled: false },
        { uid: 219, name: SETTLE, enabled: false },
      ],
    };
    const { update } = setup({ books });

    await expect(applyIdentity('invader')).rejects.toThrow(EJS_MECH);

    expect(update).not.toHaveBeenCalled();
    expect(identityState.appliedId).toBeNull();
    expect(identityState.error).toContain(EJS_MECH);
    expect(identityState.error).not.toContain(INVADER);
  });

  test('缺失的扮演条目只在未绑定书时选入侵者拒绝写入并提示绑定', async () => {
    const books = {
      主书: [
        { uid: 213, name: INVADER, enabled: false },
        { uid: 218, name: GEN, enabled: false },
        { uid: 170, name: EJS_MECH, enabled: false },
      ],
      未绑定书: [{ uid: 219, name: SETTLE, enabled: false }],
    };
    const { update } = setup({ primary: '主书', additional: [], all: ['主书', '未绑定书'], books });

    await expect(applyIdentity('invader')).rejects.toThrow(/未绑定/);

    expect(update).not.toHaveBeenCalled();
    expect(identityState.appliedId).toBeNull();
  });

  test('选守约者时入侵者扮演条目缺失视为已关闭，仍开启常规条目', async () => {
    const books = {
      主书: [],
      回廊书: [
        { uid: 137, name: BASE_GEN, enabled: false },
        { uid: 64, name: BASE_SETTLE, enabled: false },
      ],
    };
    const { update } = setup({ books });

    await applyIdentity('contractee');

    expect(update).toHaveBeenCalledTimes(1);
    expect(books['回廊书'].filter(entry => entry.enabled).map(entry => entry.name)).toEqual(BASE_ENTRIES);
    expect(identityState.appliedId).toBe('contractee');
  });

  test('条目只在未绑定书时选入侵者拒绝写入并提示绑定', async () => {
    const books = { 主书: [], 未绑定书: TARGETS() };
    const { update } = setup({ primary: '主书', additional: [], all: ['主书', '未绑定书'], books });

    await expect(applyIdentity('invader')).rejects.toThrow(/未绑定/);

    expect(update).not.toHaveBeenCalled();
    expect(identityState.appliedId).toBeNull();
  });

  test('酒馆助手写入接口缺失时响亮报错', async () => {
    const books = { 主书: [], 回廊书: TARGETS() };
    setup({ books });
    vi.stubGlobal('getWorldbook', undefined);
    vi.stubGlobal('updateWorldbookWith', undefined);

    await expect(applyIdentity('invader')).rejects.toThrow(/接口不可用/);
    expect(identityState.appliedId).toBeNull();
  });

  test('第二本书写入失败时回滚第一本', async () => {
    const books = {
      甲书: [
        { uid: 213, name: INVADER, enabled: false },
        { uid: 190371, name: EJS_FULL, enabled: true },
      ],
      乙书: [
        { uid: 218, name: GEN, enabled: false },
        { uid: 219, name: SETTLE, enabled: false },
        { uid: 170, name: EJS_MECH, enabled: false },
      ],
    };
    setup({ primary: '甲书', additional: ['乙书'], books, failBook: '乙书' });

    await expect(applyIdentity('invader')).rejects.toThrow(/乙书/);

    expect(books['甲书'].find(entry => entry.name === INVADER)!.enabled).toBe(false);
    expect(books['甲书'].find(entry => entry.name === EJS_FULL)!.enabled).toBe(true);
    expect(books['乙书'].every(entry => !entry.enabled)).toBe(true);
    expect(identityState.appliedId).toBeNull();
    expect(identityState.error).toContain('乙书');
  });
});

describe('并发串行', () => {
  test('快速连选入侵者再选守约者，最终只保留后一档（常规副本条目开启、入侵者关闭）', async () => {
    const books = { 主书: [], 回廊书: TARGETS() };
    setup({ books });

    const first = selectIdentity('invader');
    const second = selectIdentity('contractee');
    await Promise.all([first, second]);

    expect(books['回廊书'].filter(entry => entry.enabled).map(entry => entry.name)).toEqual([
      ANTI_OOC,
      ...BASE_ENTRIES,
      EJS_MECH,
    ]);
    expect(identityState.appliedId).toBe('contractee');
    expect(identityState.applying).toBe(false);
  });
});
