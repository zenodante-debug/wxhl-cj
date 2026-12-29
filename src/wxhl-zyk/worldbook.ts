/** 运行时从酒馆世界书读取资源条目（单一真相源：玩家导入哪个版本就显示哪个版本） */

import {
  extractSummary,
  inferBuildTags,
  isResourceName,
  parseMetadata,
  parseResourceName,
  type ResourceEntry,
} from './resource';

export interface WorldbookSource {
  charWorldbookNames(): { primary: string | null; additional: string[] };
  getWorldbook(name: string): Promise<Array<{ name: string; content: string; keys?: string[] }>>;
}

/** 过滤 资源· 前缀 → 解析结构化字段 → 按条目名去重（保留先出现的） */
export function buildEntries(
  books: Array<{ book: string; entries: Array<{ name: string; content: string; keys?: string[] }> }>,
): ResourceEntry[] {
  const seen = new Set<string>();
  const result: ResourceEntry[] = [];
  for (const { book, entries } of books) {
    for (const entry of entries) {
      if (!isResourceName(entry.name)) continue;
      if (seen.has(entry.name)) continue;
      seen.add(entry.name);
      const parsed = parseResourceName(entry.name);
      if (!parsed) continue;
      const metadata = parseMetadata(entry.content);
      const { tags, branches } = inferBuildTags(entry.content);
      result.push({
        id: `${book}::${entry.name}`,
        name: parsed.name,
        category: parsed.category,
        quality: metadata.quality,
        tiers: metadata.tiers,
        acquire: metadata.acquire,
        summary: extractSummary(entry.content),
        tags,
        branches,
        keys: entry.keys ?? [],
        content: entry.content,
      });
    }
  }
  return result;
}

/** 读取指定世界书名单（单本失败 console.warn 后继续），合并构建资源列表 */
export async function loadResourcesFromNames(source: WorldbookSource, names: string[]): Promise<ResourceEntry[]> {
  const books: Array<{ book: string; entries: Array<{ name: string; content: string }> }> = [];
  for (const name of names) {
    try {
      const entries = await source.getWorldbook(name);
      books.push({ book: name, entries });
    } catch (error) {
      console.warn(`[资源库图鉴] 读取世界书「${name}」失败，已跳过:`, error);
    }
  }
  return buildEntries(books);
}

/** 读取角色卡绑定的全部世界书（primary + additional），合并构建资源列表 */
export async function loadResources(source: WorldbookSource): Promise<ResourceEntry[]> {
  const info = source.charWorldbookNames() ?? { primary: null, additional: [] };
  const names = [info.primary, ...(info.additional ?? [])].filter((name): name is string => Boolean(name));
  return loadResourcesFromNames(source, names);
}
