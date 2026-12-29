/** EJS 主线事件控制器世界书写入：三档一热互斥 + 纯纯机制版同步关闭反 OOC 锚点 + 缺条目零写入 + 绑定书校验 + 失败回滚 + 串行队列 */

import { reactive } from 'vue';
import {
  ANTI_OOC_ENTRY_NAME,
  EJS_CONTROLLER_ENTRY_NAMES,
  ejsControllerMeta,
  type EjsControllerId,
} from './ejsController';
import { persistEjsController, store } from './store';
import {
  hasWorldbookReadBridge,
  hasWorldbookWriteBridge,
  listAllWorldbookNames,
  readWorldbookRaw,
  resolveBoundWorldbookNames,
  writeWorldbookEntries,
  type RawWorldbookEntry,
} from './worldbookSource';

export const ejsControllerState = reactive({
  applying: false,
  appliedId: null as EjsControllerId | null,
  error: '',
});

const CONTROLLER_NAMES = EJS_CONTROLLER_ENTRY_NAMES;
const TARGET_NAMES = [...CONTROLLER_NAMES, ANTI_OOC_ENTRY_NAME];
const TARGET_SET = new Set(TARGET_NAMES);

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

function findOwners(scans: BookScan[]): Map<string, Owner> {
  const owners = new Map<string, Owner>();
  for (const { book, entries } of scans) {
    for (const entry of entries) {
      if (TARGET_SET.has(entry.name) && !owners.has(entry.name)) owners.set(entry.name, { book, uid: entry.uid });
    }
  }
  return owners;
}

/** 只改控制器三条与反 OOC 锚点：owner 的 uid 副本按是否在 enabledNames 置 enabled，其余同名副本一律关闭 */
function retagEntries(
  entries: RawWorldbookEntry[],
  book: string,
  enabledNames: Set<string>,
  owners: Map<string, Owner>,
): RawWorldbookEntry[] {
  return entries.map(entry => {
    const owner = owners.get(entry.name);
    if (!owner) return entry;
    const isOwner = owner.book === book && (owner.uid == null || owner.uid === entry.uid);
    return { ...entry, enabled: isOwner && enabledNames.has(entry.name) };
  });
}

async function scanBook(book: string): Promise<RawWorldbookEntry[] | null> {
  try {
    return await readWorldbookRaw(book);
  } catch (error) {
    console.warn(`[EJS控制器] 读取世界书「${book}」失败，已跳过`, error);
    return null;
  }
}

export async function applyEjsController(id: EjsControllerId): Promise<void> {
  ejsControllerState.error = '';
  try {
    if (!hasWorldbookReadBridge() || !hasWorldbookWriteBridge()) {
      throw new Error('酒馆助手接口不可用：无法读取或写入世界书，EJS 控制器未能应用。');
    }
    const selected = ejsControllerMeta(id).entryName;
    const enabledNames = new Set(id === 'pure' ? [selected] : [selected, ANTI_OOC_ENTRY_NAME]);
    const bound = resolveBoundWorldbookNames();
    const boundNames = [bound.primary, ...bound.additional].filter((name): name is string => Boolean(name));

    const boundScans: BookScan[] = [];
    for (const book of boundNames) {
      const entries = await scanBook(book);
      if (entries) boundScans.push({ book, entries });
    }
    const owners = findOwners(boundScans);
    const missingInBound = CONTROLLER_NAMES.filter(name => !owners.has(name));

    if (missingInBound.length > 0) {
      const allNames = listAllWorldbookNames();
      const unboundNames = allNames.filter(name => !boundNames.includes(name));
      const unboundScans: BookScan[] = [];
      for (const book of unboundNames) {
        const entries = await scanBook(book);
        if (entries) unboundScans.push({ book, entries });
      }
      const unboundOwners = findOwners(unboundScans);
      const onlyUnbound = missingInBound.filter(name => unboundOwners.has(name));
      if (onlyUnbound.length > 0) {
        const books = [...new Set(onlyUnbound.map(name => unboundOwners.get(name)!.book))];
        throw new Error(
          `EJS 控制器条目位于未绑定的世界书「${books.join('、')}」，请先把它绑定到角色卡或当前聊天后再试。`,
        );
      }
      throw new Error(
        `世界书中缺少 EJS 控制器条目：${missingInBound.join('、')}。未写入任何改动，请确认《无限回廊》世界书已完整导入。`,
      );
    }

    const existingTargets = TARGET_NAMES.filter(name => owners.has(name));
    const bookEntries = new Map<string, RawWorldbookEntry[]>();
    for (const name of existingTargets) {
      const owner = owners.get(name)!;
      if (!bookEntries.has(owner.book)) {
        bookEntries.set(owner.book, boundScans.find(scan => scan.book === owner.book)!.entries);
      }
    }

    const written: Array<{ book: string; before: RawWorldbookEntry[] }> = [];
    for (const [book, entries] of bookEntries) {
      const before = entries.map(entry => ({ ...entry }));
      try {
        const updated = await writeWorldbookEntries(book, entries => retagEntries(entries, book, enabledNames, owners));
        written.push({ book, before });
        const bad = updated
          .filter(entry => TARGET_SET.has(entry.name))
          .filter(entry => {
            const owner = owners.get(entry.name);
            const expected =
              Boolean(owner) &&
              owner!.book === book &&
              (owner!.uid == null || owner!.uid === entry.uid) &&
              enabledNames.has(entry.name);
            return Boolean(entry.enabled) !== expected;
          });
        if (bad.length > 0) throw new Error(`世界书「${book}」写入后校验失败：EJS 控制器与反 OOC 条目未形成预期状态。`);
      } catch (writeError) {
        for (const done of [...written].reverse()) {
          try {
            await writeWorldbookEntries(done.book, () => done.before);
          } catch (rollbackError) {
            console.warn(`[EJS控制器] 回滚世界书「${done.book}」失败`, rollbackError);
          }
        }
        throw writeError;
      }
    }

    ejsControllerState.appliedId = id;
  } catch (error) {
    ejsControllerState.appliedId = null;
    ejsControllerState.error = errorText(error);
    throw error;
  }
}

let queue: Promise<void> = Promise.resolve();
let pending = 0;

function schedule(id: EjsControllerId): Promise<void> {
  pending++;
  ejsControllerState.applying = true;
  const task = queue.then(async () => {
    if (ejsControllerState.appliedId === id && !ejsControllerState.error) return;
    await applyEjsController(id);
  });
  queue = task
    .catch(() => {
      /* 队列吞掉错误，调用方仍拿到原始 rejection */
    })
    .finally(() => {
      pending--;
      if (pending === 0) ejsControllerState.applying = false;
    });
  return task;
}

export function selectEjsController(id: EjsControllerId): Promise<void> {
  store.ejsController = id;
  persistEjsController(id);
  return schedule(id);
}

export function ensureEjsControllerApplied(): Promise<void> {
  return schedule(store.ejsController);
}

export function resetEjsControllerStateForTest(): void {
  queue = Promise.resolve();
  pending = 0;
  ejsControllerState.applying = false;
  ejsControllerState.appliedId = null;
  ejsControllerState.error = '';
}
