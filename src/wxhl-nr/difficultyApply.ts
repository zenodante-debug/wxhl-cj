/** 难度世界书写入：一热互斥 + 缺条目零写入 + 绑定书校验 + 失败回滚 + 串行队列 */

import { reactive } from 'vue';
import { DIFFICULTY_OPTIONS, difficultyMeta, type DifficultyId } from './difficulty';
import { persistDifficulty, store } from './store';
import {
  hasWorldbookReadBridge,
  hasWorldbookWriteBridge,
  listAllWorldbookNames,
  readWorldbookRaw,
  resolveBoundWorldbookNames,
  writeWorldbookEntries,
  type RawWorldbookEntry,
} from './worldbookSource';

export const difficultyState = reactive({
  applying: false,
  appliedId: null as DifficultyId | null,
  error: '',
});

const ENTRY_NAMES = DIFFICULTY_OPTIONS.map(option => option.entryName);
const ENTRY_SET = new Set(ENTRY_NAMES);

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
      if (ENTRY_SET.has(entry.name) && !owners.has(entry.name)) owners.set(entry.name, { book, uid: entry.uid });
    }
  }
  return owners;
}

/** 只改三条目标条目：owner 的 uid 副本按是否选中置 enabled，其余同名副本一律关闭 */
function retagEntries(
  entries: RawWorldbookEntry[],
  book: string,
  selected: string,
  owners: Map<string, Owner>,
): RawWorldbookEntry[] {
  return entries.map(entry => {
    const owner = owners.get(entry.name);
    if (!owner) return entry;
    const isOwner = owner.book === book && (owner.uid == null || owner.uid === entry.uid);
    return { ...entry, enabled: isOwner && entry.name === selected };
  });
}

async function scanBook(book: string): Promise<RawWorldbookEntry[] | null> {
  try {
    return await readWorldbookRaw(book);
  } catch (error) {
    console.warn(`[难度] 读取世界书「${book}」失败，已跳过`, error);
    return null;
  }
}

export async function applyDifficulty(id: DifficultyId): Promise<void> {
  difficultyState.error = '';
  try {
    if (!hasWorldbookReadBridge() || !hasWorldbookWriteBridge()) {
      throw new Error('酒馆助手接口不可用：无法读取或写入世界书，难度未能应用。');
    }
    const selected = difficultyMeta(id).entryName;
    const bound = resolveBoundWorldbookNames();
    const boundNames = [bound.primary, ...bound.additional].filter((name): name is string => Boolean(name));

    const boundScans: BookScan[] = [];
    for (const book of boundNames) {
      const entries = await scanBook(book);
      if (entries) boundScans.push({ book, entries });
    }
    const owners = findOwners(boundScans);
    const missingInBound = ENTRY_NAMES.filter(name => !owners.has(name));

    if (missingInBound.length > 0) {
      // 诊断：是否只是没绑定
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
        throw new Error(`难度条目位于未绑定的世界书「${books.join('、')}」，请先把它绑定到角色卡或当前聊天后再试。`);
      }
      throw new Error(
        `世界书中缺少难度条目：${missingInBound.join('、')}。未写入任何改动，请确认《无限回廊》世界书已完整导入。`,
      );
    }

    // 按书分组
    const bookEntries = new Map<string, RawWorldbookEntry[]>();
    for (const name of ENTRY_NAMES) {
      const owner = owners.get(name)!;
      if (!bookEntries.has(owner.book)) {
        bookEntries.set(owner.book, boundScans.find(scan => scan.book === owner.book)!.entries);
      }
    }

    const written: Array<{ book: string; before: RawWorldbookEntry[] }> = [];
    for (const [book, entries] of bookEntries) {
      const before = entries.map(entry => ({ ...entry }));
      try {
        const updated = await writeWorldbookEntries(book, entries => retagEntries(entries, book, selected, owners));
        written.push({ book, before });
        const bad = updated
          .filter(entry => ENTRY_SET.has(entry.name))
          .filter(entry => {
            const owner = owners.get(entry.name);
            const expected =
              Boolean(owner) &&
              owner!.book === book &&
              (owner!.uid == null || owner!.uid === entry.uid) &&
              entry.name === selected;
            return Boolean(entry.enabled) !== expected;
          });
        if (bad.length > 0) throw new Error(`世界书「${book}」写入后校验失败：三档难度未形成单选状态。`);
      } catch (writeError) {
        for (const done of [...written].reverse()) {
          try {
            await writeWorldbookEntries(done.book, () => done.before);
          } catch (rollbackError) {
            console.warn(`[难度] 回滚世界书「${done.book}」失败`, rollbackError);
          }
        }
        throw writeError;
      }
    }

    difficultyState.appliedId = id;
  } catch (error) {
    difficultyState.appliedId = null;
    difficultyState.error = errorText(error);
    throw error;
  }
}

let queue: Promise<void> = Promise.resolve();
let pending = 0;

function schedule(id: DifficultyId): Promise<void> {
  pending++;
  difficultyState.applying = true;
  const task = queue.then(async () => {
    if (difficultyState.appliedId === id && !difficultyState.error) return;
    await applyDifficulty(id);
  });
  queue = task
    .catch(() => {
      /* 队列吞掉错误，调用方仍拿到原始 rejection */
    })
    .finally(() => {
      pending--;
      if (pending === 0) difficultyState.applying = false;
    });
  return task;
}

export function selectDifficulty(id: DifficultyId): Promise<void> {
  store.difficulty = id;
  persistDifficulty(id);
  return schedule(id);
}

export function ensureDifficultyApplied(): Promise<void> {
  return schedule(store.difficulty);
}

export function resetDifficultyStateForTest(): void {
  queue = Promise.resolve();
  pending = 0;
  difficultyState.applying = false;
  difficultyState.appliedId = null;
  difficultyState.error = '';
}
