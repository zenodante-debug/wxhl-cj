import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { buildDungeonPrompt } from '../dungeonGen';
import { RANK_TIERS, 军衔档位 } from '../dungeonRules';
import { useDungeonGenStore } from '../store';

const 桩键 = ['getVariables', 'getCurrentMessageId'] as const;

describe('军衔身份指引', () => {
  let 原值: Record<string, unknown> = {};
  beforeEach(() => {
    setActivePinia(createPinia());
    原值 = {};
    for (const k of 桩键) 原值[k] = (globalThis as any)[k];
  });
  afterEach(() => {
    for (const k of 桩键) {
      if (原值[k] === undefined) delete (globalThis as any)[k];
      else (globalThis as any)[k] = 原值[k];
    }
  });

  it('军衔档位: 列兵=1 … 元帅=8, 认不出给 undefined', () => {
    expect(RANK_TIERS).toEqual(['列兵', '上士', '少尉', '少校', '上校', '准将', '中将', '元帅']);
    expect(军衔档位('列兵')).toBe(1);
    expect(军衔档位('少校')).toBe(4);
    expect(军衔档位('元帅')).toBe(8);
    expect(军衔档位('')).toBeUndefined();
    expect(军衔档位('皇帝')).toBeUndefined();
  });

  it('prompt 注入军衔与档位映射指引', () => {
    const 假build = {
      副本类型: '和平', 媒介来源: '', 题材大类: '', 时代背景: '', 核心特色标签: '',
      副模块: '', IP热度: '', 时间限制天: 5, 是新手副本: false, 是日常副本: false,
    } as any;
    const out = buildDungeonPrompt(假build, [], '玩家数据', '', '匹配池', '一阶', 11, '正常运转', undefined, undefined, {
      军衔: '元帅',
    });
    expect(out).toContain('元帅');
    expect(out).toContain('第 8 档');
    expect(out).toContain('四皇');
  });

  it('缺省/认不出的军衔: 注入原文并注明无法识别（不静默当列兵）', () => {
    const 假build = {
      副本类型: '和平', 媒介来源: '', 题材大类: '', 时代背景: '', 核心特色标签: '',
      副模块: '', IP热度: '', 时间限制天: 5, 是新手副本: false, 是日常副本: false,
    } as any;
    const out = buildDungeonPrompt(假build, [], '玩家数据', '', '匹配池', '一阶', 11, '正常运转', undefined, undefined, {
      军衔: '皇帝',
    });
    expect(out).toContain('皇帝');
    expect(out).toContain('无法识别');
  });

  it('readPlayerBrief 读取 头部.军衔', () => {
    (globalThis as any).getVariables = () => ({
      stat_data: {
        契约者: {
          头部: { 姓名: '刘林', 等级: 11, 阶位: '一阶', CR: 4.5, 军衔: '上校' },
          属性: { 基础: { STR: 10, AGI: 10, CON: 10, PER: 10 } },
          赛季信息: { 当前副本周期: 3 },
        },
      },
    });
    (globalThis as any).getCurrentMessageId = () => -1;
    const store = useDungeonGenStore();
    expect(store.readPlayerBrief().player.军衔).toBe('上校');
  });
});
