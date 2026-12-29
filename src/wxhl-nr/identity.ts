/** 身份序列元数据：守约者（常规契约者）/ 入侵者（红灵） */

import { INVADER_EJS_CONTROLLER, ejsControllerMeta } from './ejsController';

export type IdentityId = 'contractee' | 'invader';

export interface IdentityFact {
  label: string;
  value: string;
}

export interface IdentityOption {
  id: IdentityId;
  /** 界面显示名 */
  name: string;
  /** 副标题 */
  subtitle: string;
  /** 选择该身份时需要开启的世界书条目精确名列表（按名称匹配，不依赖 uid）；另一方条目会被关闭 */
  entryNames: string[];
  /** mono 徽章 */
  badge: string;
  /** 卡片短句 */
  blurb: string;
  /** 卡片说明 */
  desc: string;
  /** 两者差别对照 */
  facts: IdentityFact[];
  /** 强调色，仅用 index.css 调色板变量 */
  accent: string;
}

/** 入侵者扮演模式世界书条目（按精确条目名匹配，选择入侵者时全部开启、守约者时全部关闭） */
export const INVADER_ENTRY_NAMES = ['入侵者_扮演_独狼覆写宪法', '入侵者_扮演_副本生成', '入侵者_扮演_副本结算'];

/** 入侵者模式自动衔接开启的 EJS 控制器条目名（纯机制版） */
export const INVADER_EJS_ENTRY_NAME = ejsControllerMeta(INVADER_EJS_CONTROLLER).entryName;

/** 守约者常规副本世界书条目（按精确条目名匹配，选择守约者时开启、入侵者时关闭，由入侵者专属条目替代） */
export const CONTRACTEE_ENTRY_NAMES = ['[mvu_plot]副本生成3（新版，有标签）', '副本结算'];

export const IDENTITY_OPTIONS: IdentityOption[] = [
  {
    id: 'contractee',
    name: '守约者',
    subtitle: '常规契约者',
    entryNames: [...CONTRACTEE_ENTRY_NAMES],
    badge: 'COVENANT',
    blurb: '以契约为凭，循原著而行',
    desc: '隶属回廊常规试炼序列。在副本原著的主线、支线与世界事件中推进，通关赚取经验、UP 与 RP，按常规试炼逐阶晋升。',
    facts: [
      { label: '任务', value: '推进副本原著主线、支线、世界事件与副本成就' },
      { label: '收益', value: '副本评价与常规结算（EXP / UP / RP / 血腥钥匙）' },
      { label: '晋升', value: '满级后参加常规晋升试炼' },
      { label: '危机', value: '血腥副本中可能遭到红灵猎杀；反杀可爆双倍血腥钥匙并领取反猎杀悬赏' },
    ],
    accent: 'var(--amber)',
  },
  {
    id: 'invader',
    name: '入侵者',
    subtitle: '红灵 · 第二法则序列',
    entryNames: [...INVADER_ENTRY_NAMES],
    badge: 'INVADER',
    blurb: '以猩红为名，以猎杀为业',
    desc: '回廊第二套独立法则序列的纯 PVP 猎手。彻底剥离一切原著任务与成就，唯一使命是被投放进他人副本猎杀常规契约者——高风险，高回报。',
    facts: [
      {
        label: '身份',
        value:
          '永久锁死六阶进化称号【入侵者】：随累计猎杀 30 / 100 / 250 / 500 / 1000 人进阶为【猩红猎犬】【裂界凶星】【绯红死神】【诸界血灾】【猩红君王】，不受常规称号顶替',
      },
      {
        label: '任务',
        value:
          '绝对独狼，无原著主线/支线/成就与资格分；进本强制为【血腥】猎场，仅生成【猩红猎杀指令】，猎杀被入侵的常规契约者与同场同行红灵宿敌',
      },
      {
        label: '掠夺',
        value:
          '亲手击杀必掉血腥钥匙，并触发【猩红掠夺二选一】：完整夺取死者的天赋/血统/职业/技能/装备，或本源吞噬叠加永久【猩红渴血】（每层伤害与基础HP 按称号阶位 +1.0%～+3.0%，无上限）',
      },
      {
        label: '结算',
        value:
          '人头赏金 400×阶位系数 UP / 200×位阶修正 EXP / 80 PEXP / 1 RP；全灭清场锁定 S 级 ×1.5 并追加 +3 RP 与随机金/紫/银战利品',
      },
      { label: '晋升', value: 'Lv.20/40/60/80 满级卡点自动升格为【猩红晋升狩猎】' },
    ],
    accent: 'var(--blood-wet)',
  },
];

export const DEFAULT_IDENTITY: IdentityId = 'contractee';
export const IDENTITY_IDS: IdentityId[] = IDENTITY_OPTIONS.map(option => option.id);

export function isIdentityId(value: unknown): value is IdentityId {
  return typeof value === 'string' && (IDENTITY_IDS as string[]).includes(value);
}

/** 未知值回落守约者，保证 UI 永远有可渲染项 */
export function identityMeta(id: IdentityId): IdentityOption {
  return IDENTITY_OPTIONS.find(option => option.id === id) ?? IDENTITY_OPTIONS[0];
}
