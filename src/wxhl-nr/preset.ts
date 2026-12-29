/** 预设开局卡片：系统进程固定，身世卡从消息 0 的 swipes 动态生成 */

import type { Background } from './background';

export interface PresetCard {
  id: string;
  num: string;
  name: string;
  desc: string;
  swipeId: number;
  color: string;
  tag?: string;
  tagColor?: string;
}

/** 系统进程分支（swipe 1 / 2 固定） */
export const SYS_PRESETS: PresetCard[] = [
  {
    id: 'memory',
    num: '01',
    name: '记忆覆写',
    desc: '跳过引导，直接载入已有数据或完全自定义属性。',
    swipeId: 1,
    color: 'green',
    tag: '导入',
    tagColor: 'green',
  },
  {
    id: 'companion',
    num: '02',
    name: '陪玩选择',
    desc: '作为高维存在，选择你的专属陪玩。',
    swipeId: 2,
    color: 'green',
    tag: '捏人',
    tagColor: 'green',
  },
];

/** 卡片描述：摘要首行（身份），去掉字段名；过长截断 */
export function presetDesc(background: Background): string {
  const first = background.summary.split('\n').find(line => line.trim()) ?? '';
  const plain = first.replace(/^[^：:]*[：:]\s*/, '').trim() || first;
  return plain.length > 70 ? `${plain.slice(0, 70)}…` : plain;
}

/** 身世卡：swipe 3 起全部动态生成（新增开场白自动出现） */
export function backgroundPresets(backgrounds: Background[]): PresetCard[] {
  return backgrounds.map(background => ({
    id: `p${background.swipeId}`,
    num: String(background.swipeId).padStart(2, '0'),
    name: background.title,
    desc: presetDesc(background),
    swipeId: background.swipeId,
    color: background.arrival === 'usurp' ? 'green' : background.dungeon ? 'blue' : 'yellow',
  }));
}
