import { describe, expect, test } from 'vitest';
import type { Background } from '../background';
import { backgroundPresets, presetDesc, SYS_PRESETS } from '../preset';

function bg(overrides: Partial<Background> = {}): Background {
  return {
    swipeId: 3,
    title: '古武传人',
    text: '',
    summary: '生前身份：纽约地下拳场的古武者。\n关键羁绊：黑帮头目「屠夫」。',
    arrival: 'death',
    ...overrides,
  };
}

describe('backgroundPresets', () => {
  test('把全部背景（含新增 swipe 16）映射为跳转卡片，num 取 swipeId', () => {
    const cards = backgroundPresets([
      bg(),
      bg({ swipeId: 16, title: '林千尺168亿债主', summary: '生前身份：林千尺 168 亿债务的唯一债权人。' }),
    ]);
    expect(cards.map(card => card.num)).toEqual(['03', '16']);
    expect(cards[1].name).toBe('林千尺168亿债主');
    expect(cards[1].swipeId).toBe(16);
  });

  test('描述取摘要首行并去掉字段名', () => {
    expect(presetDesc(bg())).toBe('纽约地下拳场的古武者。');
  });

  test('描述过长时截断', () => {
    const long = `生前身份：${'甲'.repeat(100)}`;
    expect(presetDesc(bg({ summary: long }))).toHaveLength(71);
    expect(presetDesc(bg({ summary: long })).endsWith('…')).toBe(true);
  });

  test('颜色：夺取资格绿、预设副本蓝、其余黄', () => {
    const cards = backgroundPresets([
      bg({ arrival: 'usurp' }),
      bg({ swipeId: 4, dungeon: '疾速追杀' }),
      bg({ swipeId: 5 }),
    ]);
    expect(cards.map(card => card.color)).toEqual(['green', 'blue', 'yellow']);
  });

  test('系统进程仍固定为 swipe 1 / 2', () => {
    expect(SYS_PRESETS.map(preset => preset.swipeId)).toEqual([1, 2]);
  });
});
