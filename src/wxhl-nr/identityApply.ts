/** 身份世界书写入：按条目名开启所选身份条目并关闭另一方条目（入侵者三条扮演 / 守约者副本生成3与副本结算）；选入侵者同时自动切换 EJS 控制器为纯机制版；绑定书校验 + 失败回滚 + 串行队列 */

import { reactive } from 'vue';
import {
  ANTI_OOC_ENTRY_NAME,
  EJS_CONTROLLER_ENTRY_NAMES,
  INVADER_EJS_CONTROLLER,
  ejsControllerMeta,
} from './ejsController';
import { ejsControllerState } from './ejsControllerApply';
import { CONTRACTEE_ENTRY_NAMES, INVADER_ENTRY_NAMES, identityMeta, type IdentityId } from './identity';
import { persistEjsController, persistForm, store } from './store';
import {
  hasWorldbookReadBridge,
  hasWorldbookWriteBridge,
  listAllWorldbookNames,
  readWorldbookRaw,
  resolveBoundWorldbookNames,
  writeWorldbookEntries,
  type RawWorldbookEntry,
} from './worldbookSource';

export const identityState = reactive({
  applying: false,
  appliedId: null as IdentityId | null,
  error: '',
});

const IDENTITY_TARGET_NAMES = [...INVADER_ENTRY_NAMES, ...CONTRACTEE_ENTRY_NAMES];
const ALL_TARGET_NAMES = [...IDENTITY_TARGET_NAMES, ...EJS_CONTROLLER_ENTRY_NAMES, ANTI_OOC_ENTRY_NAME];
const INVADER_EJS_ENTRY = ejsControllerMeta(INVADER_EJS_CONTROLLER).entryName;

interface Owner {
  book: string;
  uid?: number;
}

interface BookScan {
  book: string;
  entries: RawWorldbookEntry[];
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function findOwners(scans: BookScan[], targetSet: Set<string>): Map<string, Owner> {
  const owners = new Map<string, Owner>();
  for (const { book, entries } of scans) {
    for (const entry of entries) {
      if (targetSet.has(entry.name) && !owners.has(entry.name)) owners.set(entry.name, { book, uid: entry.uid });
    }
  }
  return owners;
}

/** 只改本轮目标条目：owner 的 uid 副本按是否在 selectedNames 置 enabled，其余副本一律关闭 */
function retagEntries(
  entries: RawWorldbookEntry[],
  book: string,
  selectedNames: Set<string>,
  owners: Map<string, Owner>,
): RawWorldbookEntry[] {
  return entries.map(entry => {
    const owner = owners.get(entry.name);
    if (!owner) return entry;
    const isOwner = owner.book === book && (owner.uid == null || owner.uid === entry.uid);
    return { ...entry, enabled: isOwner && selectedNames.has(entry.name) };
  });
}

async function scanBook(book: string): Promise<RawWorldbookEntry[] | null> {
  try {
    return await readWorldbookRaw(book);
  } catch (error) {
    console.warn(`[身份] 读取世界书「${book}」失败，已跳过`, error);
    return null;
  }
}

async function scanBooks(books: string[]): Promise<BookScan[]> {
  const scans: BookScan[] = [];
  for (const book of books) {
    const entries = await scanBook(book);
    if (entries) scans.push({ book, entries });
  }
  return scans;
}

export async function applyIdentity(id: IdentityId): Promise<void> {
  identityState.error = '';
  try {
    if (!hasWorldbookReadBridge() || !hasWorldbookWriteBridge()) {
      throw new Error('酒馆助手接口不可用：无法读取或写入世界书，身份未能应用。');
    }
    const toggleEjs = id === 'invader';
    const targetNames = toggleEjs ? ALL_TARGET_NAMES : IDENTITY_TARGET_NAMES;
    const targetSet = new Set(targetNames);
    const requiredNames = toggleEjs ? [...identityMeta(id).entryNames, INVADER_EJS_ENTRY] : [...identityMeta(id).entryNames];
    const selectedNames = new Set(toggleEjs ? [...requiredNames, ANTI_OOC_ENTRY_NAME] : requiredNames);
    const bound = resolveBoundWorldbookNames();
    const boundNames = [bound.primary, ...bound.additional].filter((name): name is string => Boolean(name));

    const boundScans = await scanBooks(boundNames);
    const owners = findOwners(boundScans, targetSet);

    // 所选身份需要开启的条目必须齐全（入侵者含 EJS 纯机制版）；另一方的条目及可选反 OOC 条目缺失视为忽略
    const missing = requiredNames.filter(name => !owners.has(name));
    if (missing.length > 0) {
      const allNames = listAllWorldbookNames();
      const unboundNames = allNames.filter(name => !boundNames.includes(name));
      const unboundScans = await scanBooks(unboundNames);
      const unboundOwners = findOwners(unboundScans, targetSet);
      const unboundByBook = new Map<string, string[]>();
      for (const name of missing) {
        const owner = unboundOwners.get(name);
        if (!owner) continue;
        const list = unboundByBook.get(owner.book) ?? [];
        list.push(name);
        unboundByBook.set(owner.book, list);
      }
      if (unboundByBook.size > 0) {
        const detail = [...unboundByBook.entries()]
          .map(([book, names]) => `「${book}」：${names.join('、')}`)
          .join('；');
        const who = id === 'invader' ? '入侵者' : '守约者';
        throw new Error(`${who}条目位于未绑定的世界书${detail}，请先把它绑定到角色卡或当前聊天后再试。`);
      }
      const who = id === 'invader' ? '入侵者' : '守约者';
      throw new Error(
        `世界书中缺少${who}条目：${missing.join('、')}。未写入任何改动，请确认《无限回廊》世界书已完整导入。`,
      );
    }

    // 只处理绑定书里实际存在的目标条目
    const existingNames = targetNames.filter(name => owners.has(name));
    const bookEntries = new Map<string, RawWorldbookEntry[]>();
    for (const name of existingNames) {
      const owner = owners.get(name)!;
      if (!bookEntries.has(owner.book)) {
        bookEntries.set(owner.book, boundScans.find(scan => scan.book === owner.book)!.entries);
      }
    }

    const written: Array<{ book: string; before: RawWorldbookEntry[] }> = [];
    for (const [book, entries] of bookEntries) {
      const before = entries.map(entry => ({ ...entry }));
      try {
        const updated = await writeWorldbookEntries(book, entries =>
          retagEntries(entries, book, selectedNames, owners),
        );
        written.push({ book, before });
        const bad = updated
          .filter(entry => targetSet.has(entry.name))
          .filter(entry => {
            const owner = owners.get(entry.name);
            const expected =
              Boolean(owner) &&
              owner!.book === book &&
              (owner!.uid == null || owner!.uid === entry.uid) &&
              selectedNames.has(entry.name);
            return Boolean(entry.enabled) !== expected;
          });
        if (bad.length > 0) throw new Error(`世界书「${book}」写入后校验失败：身份条目未形成预期开关状态。`);
      } catch (writeError) {
        for (const done of [...written].reverse()) {
          try {
            await writeWorldbookEntries(done.book, () => done.before);
          } catch (rollbackError) {
            console.warn(`[身份] 回滚世界书「${done.book}」失败`, rollbackError);
          }
        }
        throw writeError;
      }
    }

    if (toggleEjs) {
      store.ejsController = INVADER_EJS_CONTROLLER;
      persistEjsController(INVADER_EJS_CONTROLLER);
      ejsControllerState.appliedId = INVADER_EJS_CONTROLLER;
      ejsControllerState.error = '';
    }
    identityState.appliedId = id;
  } catch (error) {
    identityState.appliedId = null;
    identityState.error = errorText(error);
    throw error;
  }
}

let queue: Promise<void> = Promise.resolve();
let pending = 0;

function schedule(id: IdentityId): Promise<void> {
  pending++;
  identityState.applying = true;
  const task = queue.then(async () => {
    if (identityState.appliedId === id && !identityState.error) return;
    await applyIdentity(id);
  });
  queue = task
    .catch(() => {
      /* 队列吞掉错误，调用方仍拿到原始 rejection */
    })
    .finally(() => {
      pending--;
      if (pending === 0) identityState.applying = false;
    });
  return task;
}

export function selectIdentity(id: IdentityId): Promise<void> {
  store.form.identity = id;
  persistForm();
  return schedule(id);
}

export function ensureIdentityApplied(): Promise<void> {
  return schedule(store.form.identity);
}

export function resetIdentityStateForTest(): void {
  queue = Promise.resolve();
  pending = 0;
  identityState.applying = false;
  identityState.appliedId = null;
  identityState.error = '';
}
