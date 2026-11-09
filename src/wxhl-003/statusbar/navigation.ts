// ================================================================
// 状态栏导航记忆（移植自 v9 R5 区）
//
// 只保存「界面导航」: 当前模块页签、属性详情页、职业树展开路径、坐标浮层、模块面板滚动位置。
// 不保存任何角色数值/游戏数据 —— 那些在 MVU 变量里。
// ================================================================

export const STATUS_NAV_STORAGE_KEY = 'wxhl003_statusbar_navigation_v1';

/** 状态栏的六个模块页签（与 template.html 的 #tab-* 同源） */
export const STATUS_NAV_MODULES = [
  'tab-power',
  'tab-entity',
  'tab-mapjob',
  'tab-bag',
  'tab-dungeon',
  'tab-attributes',
] as const;

export const STATUS_NAV_ATTRIBUTES = ['STR', 'AGI', 'CON', 'PER'] as const;

export interface StatusbarNavState {
  module: string | null;
  attribute: 'STR' | 'AGI' | 'CON' | 'PER' | null;
  treePath: string[] | null;
  coordinate: boolean;
  moduleScroll: number;
}

/** 职业树展开路径: ≤16 段、每段 ≤200 字的纯字符串数组; 任何不合法都给 null（不猜） */
export function sanitizeTreePath(value: unknown): string[] | null {
  if (
    !Array.isArray(value) ||
    value.length > 16 ||
    !value.every(name => typeof name === 'string' && name.length <= 200)
  ) {
    return null;
  }
  return [...value];
}

/** 规范化从 localStorage 读到的导航状态（未知值一律回默认, 不抛错） */
export function normalizeStatusbarNav(raw: unknown): StatusbarNavState {
  const source = (raw ?? {}) as Record<string, unknown>;
  return {
    module: (STATUS_NAV_MODULES as readonly string[]).includes(String(source.module)) ? String(source.module) : null,
    attribute: (STATUS_NAV_ATTRIBUTES as readonly string[]).includes(String(source.attribute))
      ? (String(source.attribute) as StatusbarNavState['attribute'])
      : null,
    treePath: sanitizeTreePath(source.treePath),
    coordinate: source.coordinate === true,
    moduleScroll:
      typeof source.moduleScroll === 'number' && Number.isFinite(source.moduleScroll)
        ? Math.max(0, source.moduleScroll)
        : 0,
  };
}
