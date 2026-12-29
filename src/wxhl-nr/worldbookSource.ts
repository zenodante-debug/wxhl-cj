/** 楼层 iframe 环境的世界书数据源：双路径兜底（响亮失败，两条都断才抛错） */

import type { WorldbookSource } from '../wxhl-zyk/worldbook';

/** 世界书条目的原始形态（酒馆助手已把原生 comment/disable 归一为 name/enabled） */
export interface RawWorldbookEntry {
  uid?: number;
  name: string;
  enabled?: boolean;
  content?: string;
  strategy?: { keys?: (string | RegExp)[] };
  [key: string]: unknown;
}

interface TavernHelperBridge {
  getCharWorldbookNames?: (name: 'current') => { primary: string | null; additional: string[] };
  getWorldbook?: (name: string) => Promise<RawWorldbookEntry[]>;
  getWorldbookNames?: () => string[];
  getGlobalWorldbookNames?: () => string[];
  getChatWorldbookName?: (name: 'current') => string | null;
  updateWorldbookWith?: (
    name: string,
    updater: (entries: RawWorldbookEntry[]) => RawWorldbookEntry[],
    options?: { render?: 'debounced' | 'immediate' },
  ) => Promise<RawWorldbookEntry[]>;
}

/** 优先 iframe 桥接的裸全局函数，缺失时回退宿主页面的 TavernHelper；任何一侧抛错都只降级、不炸整条链路 */
function bridgeFn<K extends keyof TavernHelperBridge>(name: K): TavernHelperBridge[K] {
  try {
    const globals: Record<string, unknown> = {
      getCharWorldbookNames: typeof getCharWorldbookNames !== 'undefined' ? getCharWorldbookNames : undefined,
      getWorldbook: typeof getWorldbook !== 'undefined' ? getWorldbook : undefined,
      getWorldbookNames: typeof getWorldbookNames !== 'undefined' ? getWorldbookNames : undefined,
      getGlobalWorldbookNames: typeof getGlobalWorldbookNames !== 'undefined' ? getGlobalWorldbookNames : undefined,
      getChatWorldbookName: typeof getChatWorldbookName !== 'undefined' ? getChatWorldbookName : undefined,
      updateWorldbookWith: typeof updateWorldbookWith !== 'undefined' ? updateWorldbookWith : undefined,
    };
    if (typeof globals[name] === 'function') return globals[name] as TavernHelperBridge[K];
  } catch (error) {
    console.warn(`[捏人] iframe 桥接「${name}」不可用，尝试宿主 TavernHelper`, error);
  }
  try {
    return (window.parent as unknown as { TavernHelper?: TavernHelperBridge }).TavernHelper?.[name];
  } catch (error) {
    console.warn(`[捏人] 无法访问宿主 TavernHelper（${name}）`, error);
    return undefined;
  }
}

function safeCall<T>(fn: (() => T) | undefined): T | undefined {
  if (!fn) return undefined;
  try {
    return fn();
  } catch (error) {
    console.warn('[捏人] 读取世界书信息失败，已跳过该来源', error);
    return undefined;
  }
}

/** 名称像资源库的世界书（资源库 / 无限回廊 mod 等） */
const RESOURCE_BOOK_PATTERN = /资源|回廊/;
/** 真正的资源库命名（主书通常叫「无限回廊…_主书」，不能算资源库命中） */
const RESOURCE_LIBRARY_PATTERN = /资源/;
/** 书总量不超过这个数时，名称不匹配也允许全量兜底扫描 */
const SMALL_LIBRARY_LIMIT = 12;

/** 合并角色卡主要/附加、全局、聊天链接，去重并排除 primary */
export function mergeWorldbookNames(parts: {
  primary?: string | null;
  additional?: string[] | null;
  globals?: string[] | null;
  chatBook?: string | null;
}): { primary: string | null; additional: string[] } {
  const primary = parts.primary ?? null;
  const merged = [
    ...(Array.isArray(parts.additional) ? parts.additional : []),
    ...(Array.isArray(parts.globals) ? parts.globals : []),
    ...(parts.chatBook ? [parts.chatBook] : []),
  ];
  return {
    primary,
    additional: [...new Set(merged)].filter(
      (name): name is string => typeof name === 'string' && name.length > 0 && name !== primary,
    ),
  };
}

/**
 * 绑定读取没有命中资源库时的候选世界书：
 * 优先挑未绑定且名称含「资源/回廊」的书；小书库（≤12 本）再允许全量兜底。
 */
export function candidateWorldbookNames(
  all: string[],
  bound: { primary: string | null; additional: string[] },
  options: { fallbackToAll?: boolean } = {},
): string[] {
  const boundSet = new Set(
    [bound.primary, ...bound.additional].filter((name): name is string => typeof name === 'string' && name.length > 0),
  );
  const unbound = all.filter(name => typeof name === 'string' && name.length > 0 && !boundSet.has(name));
  const named = unbound.filter(name => RESOURCE_BOOK_PATTERN.test(name));
  if (named.length > 0) return named;
  if (options.fallbackToAll && all.length <= SMALL_LIBRARY_LIMIT) return unbound;
  return [];
}

/** 绑定来源里是否已经有「资源库」类世界书；只有主书（…回廊…主书）不算 */
export function needsResourceCandidateScan(bound: { primary: string | null; additional: string[] }): boolean {
  const names = [bound.primary, ...bound.additional].filter((name): name is string => Boolean(name));
  return !names.some(name => RESOURCE_LIBRARY_PATTERN.test(name));
}

/** 全部世界书名（用于附加书未被 getCharWorldbookNames 返回时兜底） */
export function listAllWorldbookNames(): string[] {
  const fn = bridgeFn('getWorldbookNames');
  const names = safeCall(() => fn?.());
  return Array.isArray(names) ? names : [];
}

/** 仅角色卡绑定/全局/聊天书（不含名称候选兜底），供难度写入使用 */
export function resolveBoundWorldbookNames(): { primary: string | null; additional: string[] } {
  const charNames = bridgeFn('getCharWorldbookNames');
  const charBooks = safeCall(() => charNames?.('current'));
  const globals = safeCall(() => bridgeFn('getGlobalWorldbookNames')?.()) ?? [];
  const chatBook = safeCall(() => bridgeFn('getChatWorldbookName')?.('current')) ?? null;
  return mergeWorldbookNames({
    primary: charBooks?.primary,
    additional: charBooks?.additional,
    globals,
    chatBook,
  });
}

/** 世界书来源全并集：角色卡主要 + 角色卡附加 + 全局绑定 + 当前聊天链接 + 资源库候选兜底 */
export function resolveWorldbookNames(): { primary: string | null; additional: string[] } {
  const bound = resolveBoundWorldbookNames();

  // 只有绑定来源里完全没有「资源库」类世界书时才扫描候选，避免重复读取多个大版本
  const extras = needsResourceCandidateScan(bound)
    ? candidateWorldbookNames(listAllWorldbookNames(), bound, { fallbackToAll: true })
    : [];
  if (extras.length > 0) {
    console.info('[捏人] 绑定世界书未命中资源库，追加候选世界书:', extras);
  }

  return { primary: bound.primary, additional: [...bound.additional, ...extras] };
}

export function hasWorldbookReadBridge(): boolean {
  return typeof bridgeFn('getWorldbook') === 'function';
}

export function hasWorldbookWriteBridge(): boolean {
  return typeof bridgeFn('updateWorldbookWith') === 'function';
}

/** 读取原始条目（保留 uid/enabled 等字段），供难度一热开关使用 */
export async function readWorldbookRaw(name: string): Promise<RawWorldbookEntry[]> {
  const getBook = bridgeFn('getWorldbook');
  if (!getBook) throw new Error('酒馆助手接口不可用：无法读取世界书，难度未能应用。');
  const entries = await getBook(name);
  return (entries ?? []).filter(
    (entry): entry is RawWorldbookEntry => Boolean(entry) && typeof entry.name === 'string',
  );
}

/** 写入原始条目；桥缺失时响亮失败 */
export async function writeWorldbookEntries(
  name: string,
  updater: (entries: RawWorldbookEntry[]) => RawWorldbookEntry[],
): Promise<RawWorldbookEntry[]> {
  const update = bridgeFn('updateWorldbookWith');
  if (!update) throw new Error('酒馆助手接口不可用：无法写入世界书，难度未能应用。');
  const entries = await update(name, updater, { render: 'immediate' });
  return (entries ?? []) as RawWorldbookEntry[];
}

export const nrSource: WorldbookSource = {
  charWorldbookNames: resolveWorldbookNames,
  getWorldbook: async name => {
    const entries = await resolveBridge().getWorldbook(name);
    return (entries ?? [])
      .filter(entry => entry && typeof entry.name === 'string')
      .map(entry => ({
        name: entry.name,
        content: entry.content ?? '',
        keys: (entry.strategy?.keys ?? []).filter((key): key is string => typeof key === 'string'),
      }));
  },
};

/** 必需接口（角色卡绑定 + 读书）；缺一则抛出明确错误 */
function resolveBridge(): {
  getCharWorldbookNames: NonNullable<TavernHelperBridge['getCharWorldbookNames']>;
  getWorldbook: NonNullable<TavernHelperBridge['getWorldbook']>;
} {
  const charNames = bridgeFn('getCharWorldbookNames');
  const getBook = bridgeFn('getWorldbook');
  if (!charNames || !getBook) {
    throw new Error('酒馆助手接口不可用：当前环境既无 iframe 桥接，也无法访问宿主页面的 TavernHelper');
  }
  return { getCharWorldbookNames: charNames, getWorldbook: getBook };
}

export default nrSource;
