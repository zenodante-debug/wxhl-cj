import type { Listing } from './api';
import { categoryOf, parseQuality, tierIndexOfItem } from './priceTable';

// ================================================================
// 逛市场 · 列表过滤纯逻辑（类型/阶位/品质 + 搜索词）
// 从 MarketView.vue 抽出，保持组件薄；规则改动在这里改、测试在这里守。
// ================================================================

/** 逛市场每次渲染的条数：初始 50，点「展示更多」再扩 50 */
export const BROWSE_PAGE_SIZE = 50;

export interface BrowseQuery {
  /** 类型筛选键：'all' 或 武器/防具/饰品/道具 */
  category: string;
  /** 阶位筛选键：'all' 或 '0'..'5'（0=一阶 … 5=超脱） */
  tier: string;
  /** 品质筛选键：'all' 或 白色/绿色/红封/蓝色/金色/紫色/银色/红解/黑色 */
  quality: string;
  /** 搜索词：同时匹配物品名称 / 描述 / 卖家名 */
  q: string;
}

/**
 * 搜索命中：物品名称 / 描述 / 卖家名 任一包含搜索词即命中。
 * 忽略大小写与首尾空格；空搜索词不淘汰任何挂单。
 */
export function matchesSearch(l: Listing, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [l.item.名称, l.item.描述, l.seller].some(v =>
    String(v ?? '').toLowerCase().includes(needle),
  );
}

/** 逛市场列表过滤：类型 + 阶位 + 品质 + 搜索词，全部条件 AND */
export function filterListings(listings: Listing[], q: BrowseQuery): Listing[] {
  return listings.filter(l => {
    if (q.category !== 'all' && categoryOf(l.item) !== q.category) return false;
    if (q.tier !== 'all' && tierIndexOfItem(l.item, l.tier) !== Number(q.tier)) return false;
    if (q.quality !== 'all' && parseQuality(l.item.品质)?.quality !== q.quality) return false;
    return matchesSearch(l, q.q);
  });
}
