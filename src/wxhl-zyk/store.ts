/** 资源库图鉴的共享状态（plain reactive 单例，无变量双向同步需求，不用 pinia） */

import { GENERIC_TAG, type ResourceEntry } from './resource';

export const CATEGORIES = ['全部', '血统', '改造', '瞳术', '称号', '流派', '技艺', '修真', '魔导书', '能量池', '物品', '专长'] as const;

/** 筛选条件与过滤逻辑：分类 ∩ 构筑（通用资源在任意构筑筛选下保留）∩ 全文搜索 */
export function filterEntries(
  entries: ResourceEntry[],
  filter: { category: string; base: string; search: string },
): ResourceEntry[] {
  const keyword = filter.search.trim().toLowerCase();
  return entries.filter(entry => {
    if (filter.category !== '全部' && entry.category !== filter.category) return false;
    if (filter.base !== '全部' && !entry.tags.includes(filter.base) && !entry.tags.includes(GENERIC_TAG)) return false;
    if (keyword && !entry.name.toLowerCase().includes(keyword) && !entry.content.toLowerCase().includes(keyword)) {
      return false;
    }
    return true;
  });
}

const FONT_SCALE_KEY = 'wxhl-zyk-font-scale';

function readFontScale(): number {
  try {
    const value = Number(localStorage.getItem(FONT_SCALE_KEY));
    return Number.isFinite(value) && value >= 0.8 && value <= 1.5 ? value : 1;
  } catch {
    return 1;
  }
}

export const store = reactive({
  open: false,
  loading: false,
  /** 空态/错误文案；'' 表示正常 */
  error: '',
  entries: [] as ResourceEntry[],
  fontScale: readFontScale(),
  view: 'list' as 'list' | 'detail',
  selected: null as ResourceEntry | null,
  search: '',
  filterCategory: '全部',
  filterBase: '全部',
  page: 1,
});

/** 把字号倍率写到悬浮窗 iframe 的文档根（16px 基准）并持久化；doc 必须是悬浮窗自身的 document（组件代码运行在脚本 iframe realm，全局 document 不是悬浮窗的） */
export function applyFontScale(doc: Document): void {
  doc.documentElement.style.fontSize = `${16 * store.fontScale}px`;
  try {
    localStorage.setItem(FONT_SCALE_KEY, String(store.fontScale));
  } catch {
    /* 隐私模式等场景下忽略 */
  }
}
