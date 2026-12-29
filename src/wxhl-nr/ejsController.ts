/** 三档 EJS 主线事件控制器元数据（纯模块，零 import，避免与 store 形成循环依赖） */

export type EjsControllerId = 'full' | 'mech' | 'pure';

export interface EjsControllerOption {
  id: EjsControllerId;
  /** 界面显示名 */
  name: string;
  /** 世界书条目精确名（按名称匹配，不依赖 uid） */
  entryName: string;
  /** mono 徽章 */
  badge: string;
  /** 按钮下一行短句 */
  blurb: string;
  /** 选中后的说明 */
  desc: string;
  /** 强调色，仅用 index.css 调色板变量 */
  accent: string;
}

export const EJS_CONTROLLER_OPTIONS: EjsControllerOption[] = [
  {
    id: 'full',
    name: '完整事件版',
    entryName: 'EJS/主线事件控制器',
    badge: 'FULL',
    blurb: '固定角色·好感·势力全开',
    desc: '有固定角色副本事件、角色好感度事件和势力事件。',
    accent: 'var(--emerge)',
  },
  {
    id: 'mech',
    name: '纯机制版',
    entryName: 'EJS/主线事件控制器（纯机制版）',
    badge: 'MECH',
    blurb: '无固定角色·留好感与势力',
    desc: '无固定角色副本事件，保留角色好感度事件和势力事件（纯机制版）。',
    accent: 'var(--amber)',
  },
  {
    id: 'pure',
    name: '纯纯机制版',
    entryName: 'EJS/主线事件控制器（纯纯机制版）',
    badge: 'PURE',
    blurb: '无角色无势力·关反OOC',
    desc: '无角色事件、无势力事件，同时关闭「核心角色反OOC速查锚点」，只保留副本底层机制（纯纯机制版）。',
    accent: 'var(--blood-wet)',
  },
];

/** 纯纯机制版须同步关闭的防 OOC 条目精确名（切回完整版/纯机制版时自动重新开启） */
export const ANTI_OOC_ENTRY_NAME = '核心角色反OOC速查锚点';

export const DEFAULT_EJS_CONTROLLER: EjsControllerId = 'full';
export const INVADER_EJS_CONTROLLER: EjsControllerId = 'mech';
export const EJS_CONTROLLER_IDS: EjsControllerId[] = EJS_CONTROLLER_OPTIONS.map(option => option.id);
export const EJS_CONTROLLER_ENTRY_NAMES: string[] = EJS_CONTROLLER_OPTIONS.map(option => option.entryName);

export function isEjsControllerId(value: unknown): value is EjsControllerId {
  return typeof value === 'string' && (EJS_CONTROLLER_IDS as string[]).includes(value);
}

/** 未知值回落默认档，保证 UI 永远有可渲染项 */
export function ejsControllerMeta(id: EjsControllerId): EjsControllerOption {
  return EJS_CONTROLLER_OPTIONS.find(option => option.id === id) ?? EJS_CONTROLLER_OPTIONS[0];
}
