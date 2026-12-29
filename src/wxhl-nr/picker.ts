/** 捏人表单四资源槽位：定义、候选筛选、契约文本片段（纯函数，可测） */

import { expandSeriesItems, parseCarrier, parseInitialForm, type ResourceEntry } from '../wxhl-zyk/resource';

/** 捏人用条目预处理：物品类系列条目（如「D 级系列武器·手枪」）拆成独立子物品，其余原样 */
export function expandEntriesForCreation(entries: ResourceEntry[]): ResourceEntry[] {
  return entries.flatMap(entry => (entry.category === '物品' ? expandSeriesItems(entry) : [entry]));
}

export type SlotId = 'bloodline' | 'talent' | 'gear' | 'profession';

export interface SlotDef {
  id: SlotId;
  /** 表单段名，如 '血统' */
  label: string;
  /** 可空（血统/天赋留空有语义：凡人 / 由特质凝结） */
  optional: boolean;
  /** 候选筛选 */
  match(entry: ResourceEntry): boolean;
  /** 初始形态标注，如 '白·一阶' / '0 转' */
  initialForm(entry: ResourceEntry): string;
}

/** 品质·阶位 标注；无阶位时只写品质 */
function qualityTier(entry: ResourceEntry): string {
  const { quality, tier } = parseInitialForm(entry.content);
  return tier ? `${quality}·${tier}` : quality;
}

export const SLOTS: Record<SlotId, SlotDef> = {
  bloodline: {
    id: 'bloodline',
    label: '血统',
    optional: true,
    match: entry => parseCarrier(entry.content).startsWith('血统') && parseInitialForm(entry.content).quality === '白',
    initialForm: qualityTier,
  },
  talent: {
    id: 'talent',
    label: '天赋',
    optional: true,
    match: entry => parseCarrier(entry.content) === '天赋' && parseInitialForm(entry.content).quality === '白',
    initialForm: qualityTier,
  },
  gear: {
    id: 'gear',
    label: '装备',
    optional: false,
    match: entry =>
      entry.category === '物品' &&
      parseCarrier(entry.content).startsWith('装备') &&
      ['白', '蓝'].includes(parseInitialForm(entry.content).quality),
    initialForm: qualityTier,
  },
  profession: {
    id: 'profession',
    label: '职业',
    optional: false,
    match: entry => /职业|道途/.test(parseCarrier(entry.content)),
    initialForm: () => '0 转',
  },
};

export function slotCandidates(entries: ResourceEntry[], slot: SlotId): ResourceEntry[] {
  return entries.filter(entry => SLOTS[slot].match(entry));
}

export interface SlotSelection {
  mode: 'free' | 'pick';
  freeText: string;
  /** 选中的 ResourceEntry.id；null = 未选 */
  pickedId: string | null;
  /** 选中时的条目名快照（条目日后变更时仍能响亮提示） */
  pickedName: string;
}

export function emptySlot(): SlotSelection {
  return { mode: 'free', freeText: '', pickedId: null, pickedName: '' };
}

/**
 * 槽位写入契约的文本：
 * - pick 且条目仍在库中：`名字（初始形态，回廊初始形态）`
 * - pick 但条目已变更：`快照名（⚠条目已变更，请重新确认）`
 * - free 非空：原文；其余：emptyText
 */
export function slotContractText(
  slot: SlotDef,
  sel: SlotSelection,
  entries: ResourceEntry[],
  emptyText: string,
): string {
  if (sel.mode === 'pick' && sel.pickedId) {
    const entry = entries.find(e => e.id === sel.pickedId);
    if (entry) {
      const origin = entry.series ? `，出自 ${entry.series}` : '';
      return `${entry.name}（${slot.initialForm(entry)}，回廊初始形态${origin}）`;
    }
    return `${sel.pickedName}（⚠条目已变更，请重新确认）`;
  }
  const free = sel.freeText.trim();
  return free || emptyText;
}
