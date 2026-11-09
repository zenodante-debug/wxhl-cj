import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useDungeonGenStore, useForumStore } from '../store';

/**
 * 复现「一生成副本就卡死」: 在酒馆接口全桩的环境下跑 doRoll → generate 全链路。
 * 每一步打日志 —— 挂住时 vitest 超时会打出最后走到哪一步。
 */
const 结果JSON = JSON.stringify({
  副本名称: '夜雨霓虹',
  副本来源: '《赛博朋克2077》（电子游戏）',
  副本背景: '一段背景描述',
  日常调和说明: '',
  主线任务: { 名称: '主线名', 说明: '主线说明' },
  支线任务: [
    { 名称: '支线一', 说明: '说明一', 物品名: '接入仓' },
    { 名称: '支线二', 说明: '说明二', 物品名: '义体' },
    { 名称: '支线三', 说明: '说明三', 物品名: '芯片' },
  ],
  世界事件: [
    { 名称: '事件一', 说明: '说明一', 影响: '影响一' },
    { 名称: '事件二', 说明: '说明二', 影响: '影响二' },
  ],
  隐藏任务: [
    { 名称: '隐藏一', 说明: '说明一', 物品名: '黑墙碎片' },
    { 名称: '隐藏二', 说明: '说明二', 物品名: '灵魂杀手' },
  ],
  副本成就: [
    { 名称: '成就一', 说明: '说明一', 难度: '顺路可完成', 物品名: '挂件' },
    { 名称: '成就二', 说明: '说明二', 难度: '需特定规划', 物品名: '挂件' },
    { 名称: '成就三', 说明: '说明三', 难度: '改变局部战局', 物品名: '挂件' },
    { 名称: '成就四', 说明: '说明四', 难度: '深度介入', 物品名: '挂件' },
    { 名称: '成就五', 说明: '说明五', 难度: '直面核心灾难', 物品名: '挂件' },
    { 名称: '成就六', 说明: '说明六', 难度: '触碰世界底层规则', 物品名: '挂件' },
  ],
  固有角色: [
    { 名称: '摩根·黑手', 位阶: '四阶', 等级: 70 },
    { 名称: '强尼·银手', 位阶: '三阶', 等级: 55 },
  ],
  其他契约者: [
    { 真名: '陈默', 称号: '无', 等级: 11, 阵营: '中立' },
    { 真名: '林晚', 称号: '夜莺', 等级: 12, 阵营: '特管局' },
  ],
  事件点名角色: [],
});

const 存档 = () => ({
  stat_data: {
    契约者: {
      头部: { 姓名: '刘林', 等级: 11, 阶位: '一阶', CR: 4.5 },
      属性: { 基础: { STR: 10, AGI: 10, CON: 10, PER: 10 } },
      赛季信息: { 当前副本周期: 3 },
      背包: {},
    },
  },
});

const 桩键 = [
  'getVariables', 'getCurrentMessageId', 'generateRaw', 'toastr',
  'SillyTavern', 'localStorage', 'confirm', 'EjsTemplate', 'eventOn', 'waitGlobalInitialized',
] as const;

describe('store 级复现: doRoll → generate（排查卡死）', () => {
  let 原值: Record<string, unknown> = {};
  beforeEach(() => {
    setActivePinia(createPinia());
    原值 = {};
    for (const k of 桩键) 原值[k] = (globalThis as any)[k];
    const 数据 = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => 数据.get(k) ?? null,
      setItem: (k: string, v: string) => { 数据.set(k, v); },
      removeItem: (k: string) => { 数据.delete(k); },
    };
    (globalThis as any).getVariables = () => 存档();
    (globalThis as any).getCurrentMessageId = () => -1;
    (globalThis as any).toastr = new Proxy({}, { get: () => () => {} });
    (globalThis as any).SillyTavern = { getCurrentChatId: () => 'chat-1' };
    (globalThis as any).generateRaw = vi.fn(async () => 结果JSON);
    // EjsTemplate 不设 → generate 走「未安装插件」降级分支
    useForumStore().settings.primary = { url: 'http://test', apiKey: 'k', model: 'm', timeout: 1, maxRetries: 0 };
  });
  afterEach(() => {
    for (const k of 桩键) {
      if (原值[k] === undefined) delete (globalThis as any)[k];
      else (globalThis as any)[k] = 原值[k];
    }
  });

  it('legacy 全开（默认配置）: 全链路完成', async () => {
    const store = useDungeonGenStore();
    console.log('step: doRoll');
    store.doRoll();
    expect(store.rolledDungeons).toHaveLength(1);
    console.log('step: generate');
    await store.generate();
    console.log('step: done');
    expect(store.lastError).not.toContain('生成失败');
  }, 10000);

  it('tagged 模式: 全链路完成', async () => {
    (globalThis as any).localStorage.setItem(
      'wxhl003_dungeon_rules_v1:' + encodeURIComponent('chat-1'),
      JSON.stringify({ mode: 'tagged', enabled: {} }),
    );
    const store = useDungeonGenStore();
    expect(store.dungeonRuleConfig.mode).toBe('tagged');
    console.log('step: doRoll tagged');
    store.doRoll();
    expect(store.rolledDungeons).toHaveLength(1);
    expect(store.rolledDungeons[0].build.规则版本).toBe('tagged');
    console.log('step: generate tagged');
    await store.generate();
    console.log('step: done');
    expect(store.lastError).not.toContain('生成失败');
  }, 10000);
});
