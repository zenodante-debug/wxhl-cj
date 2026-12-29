/** 三档难度元数据（纯模块，零 import，避免与 store 形成循环依赖） */

export type DifficultyId = 'transcendent' | 'default' | 'reality';

export interface DifficultyOption {
  id: DifficultyId;
  /** 界面显示名 */
  name: string;
  /** 世界书条目精确名 */
  entryName: string;
  /** mono 徽章（呼应 PROCESS / PRESET） */
  badge: string;
  /** 按钮下一行短句 */
  blurb: string;
  /** 选中后的说明 */
  desc: string;
  /** 强调色，仅用 index.css 调色板变量 */
  accent: string;
}

export const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  {
    id: 'transcendent',
    name: '我的超脱者父亲',
    entryName: '难度_超脱者父亲',
    badge: 'EASE',
    blurb: '祂为你铺平了路',
    desc: '常驻超游模式：以超越者的目光俯瞰回廊，规则为你让路。',
    accent: 'var(--emerge)',
  },
  {
    id: 'default',
    name: '默认难度',
    entryName: '难度_默认',
    badge: 'NORM',
    blurb: '回廊本来的模样',
    desc: '回廊本来的规则、节奏与恶意，生死自负。',
    accent: 'var(--amber)',
  },
  {
    id: 'reality',
    name: '现实回廊',
    entryName: '难度_现实回廊',
    badge: 'HARD',
    blurb: '没有庇护，唯有挣扎',
    desc: '最真实的回廊：无限流的恶意与黑暗不再被修饰。',
    accent: 'var(--blood-wet)',
  },
];

export const DEFAULT_DIFFICULTY: DifficultyId = 'default';
export const DIFFICULTY_IDS: DifficultyId[] = DIFFICULTY_OPTIONS.map(option => option.id);

export function isDifficultyId(value: unknown): value is DifficultyId {
  return typeof value === 'string' && (DIFFICULTY_IDS as string[]).includes(value);
}

/** 未知值回落默认档，保证 UI 永远有可渲染项 */
export function difficultyMeta(id: DifficultyId): DifficultyOption {
  return DIFFICULTY_OPTIONS.find(option => option.id === id) ?? DIFFICULTY_OPTIONS[1];
}
