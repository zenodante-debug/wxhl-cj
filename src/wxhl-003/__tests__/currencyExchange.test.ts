import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useDungeonGenStore, useForumStore, type RolledDungeon } from '../store';
import { CURRENCY_PER_UP, currencyItemName } from '../dungeonRules';

const 桩键 = ['getVariables', 'getCurrentMessageId', 'toastr', 'Mvu', 'waitGlobalInitialized', 'localStorage'] as const;

/** 造一条已生成的副本条目 */
function 条目(副本名称: string): RolledDungeon {
  return {
    id: 1,
    createdAt: '2026-11-10T00:00:00',
    buildRecords: [],
    rewardRecords: [],
    build: {
      副本类型: '和平', 媒介来源: '', 题材大类: '', 时代背景: '', 核心特色标签: '',
      核心特色标签骰: 1, 队友标签: '', 队友标签骰: 1, 副模块: '', 副模块骰: 1,
      IP热度: '', IP热度骰: 1, 时间限制天: 5, 是新手副本: false, 是日常副本: false,
    },
    rewards: { 主线: {} as any, 支线: [], 隐藏: [], 成就: [] },
    result: { 副本名称, 副本来源: '《测试世界》', 副本背景: '', 日常调和说明: '', 主线任务: { 名称: '主', 说明: '' }, 支线任务: [], 世界事件: [], 隐藏任务: [], 副本成就: [], 固有角色: [], 其他契约者: [], 事件点名角色: [] } as any,
  };
}

describe('UP 兑换副本通用货币', () => {
  let 原值: Record<string, unknown> = {};
  let 存档: any;
  let 数据: Map<string, string>;

  beforeEach(() => {
    setActivePinia(createPinia());
    原值 = {};
    for (const k of 桩键) 原值[k] = (globalThis as any)[k];
    存档 = {
      stat_data: {
        契约者: {
          头部: { 姓名: '刘林', 等级: 11, 阶位: '一阶', CR: 4.5 },
          经济: { UP: 5000 },
          背包: {},
        },
      },
    };
    数据 = new Map();
    (globalThis as any).localStorage = {
      getItem: (k: string) => 数据.get(k) ?? null,
      setItem: (k: string, v: string) => { 数据.set(k, v); },
      removeItem: (k: string) => { 数据.delete(k); },
    };
    (globalThis as any).getCurrentMessageId = () => -1;
    (globalThis as any).toastr = new Proxy({}, { get: () => () => {} });
    (globalThis as any).Mvu = {
      getMvuData: () => 存档,
      replaceMvuData: async (mvu: any) => { 存档 = mvu; },
    };
    (globalThis as any).waitGlobalInitialized = async () => {};
  });
  afterEach(() => {
    for (const k of 桩键) {
      if (原值[k] === undefined) delete (globalThis as any)[k];
      else (globalThis as any)[k] = 原值[k];
    }
  });

  it('兑换比例 100:1, 物品名按副本名区分', () => {
    expect(CURRENCY_PER_UP).toBe(100);
    expect(currencyItemName('夜雨霓虹')).toBe('通用货币（夜雨霓虹）');
  });

  it('成功: 扣 UP + 背包货币累加 + 回读生效', async () => {
    const store = useDungeonGenStore();
    store.rolledDungeons.unshift(条目('夜雨霓虹'));
    store.select(1);
    expect(await store.exchangeDungeonCurrency(20)).toBe(true);
    expect(存档.stat_data.契约者.经济.UP).toBe(5000 - 2000);
    const item = 存档.stat_data.契约者.背包['通用货币（夜雨霓虹）'];
    expect(item.数量).toBe(20);
    expect(item.类型).toBe('材料');
    // 再换一次: 数量累加而不是覆盖
    expect(await store.exchangeDungeonCurrency(5)).toBe(true);
    expect(存档.stat_data.契约者.背包['通用货币（夜雨霓虹）'].数量).toBe(25);
    expect(存档.stat_data.契约者.经济.UP).toBe(2500);
  });

  it('UP 不足 / 数量非法 / 未生成副本 → 拒绝且不动存档', async () => {
    const store = useDungeonGenStore();
    store.rolledDungeons.unshift(条目('夜雨霓虹'));
    store.select(1);
    expect(await store.exchangeDungeonCurrency(100)).toBe(false); // 需 10000, 只有 5000
    expect(await store.exchangeDungeonCurrency(0)).toBe(false);
    expect(await store.exchangeDungeonCurrency(-3)).toBe(false);
    expect(await store.exchangeDungeonCurrency(1.5)).toBe(false);
    expect(存档.stat_data.契约者.经济.UP).toBe(5000);
    expect(Object.keys(存档.stat_data.契约者.背包)).toHaveLength(0);
    const 空店 = useDungeonGenStore();
    空店.rolledDungeons.unshift({ ...条目('夜雨霓虹'), result: undefined } as any);
    空店.select(1);
    expect(await 空店.exchangeDungeonCurrency(1)).toBe(false);
  });

  it('回读核对不上 → 失败提示且不谎报成功', async () => {
    const store = useDungeonGenStore();
    store.rolledDungeons.unshift(条目('夜雨霓虹'));
    store.select(1);
    // replaceMvuData 吞掉写入 → 回读没有货币 → 必须报错。
    // getMvuData 每次给独立克隆, 否则「改的是同一个对象」会让假成功蒙混过关。
    (globalThis as any).Mvu = {
      getMvuData: () => JSON.parse(JSON.stringify(存档)),
      replaceMvuData: async (_mvu: any) => {},
    };
    expect(await store.exchangeDungeonCurrency(1)).toBe(false);
    expect(store.lastError).toContain('写入未生效');
  });
});
