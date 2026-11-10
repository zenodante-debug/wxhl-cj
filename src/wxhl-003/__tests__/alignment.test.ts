import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { buildDungeonPrompt } from '../dungeonGen';
import { ALIGNMENTS, 默认阵营偏向 } from '../dungeonRules';
import { useDungeonGenStore, useForumStore } from '../store';

const 桩键 = ['getVariables', 'getCurrentMessageId', 'generateRaw', 'toastr', 'SillyTavern', 'localStorage'] as const;

describe('阵营偏向九宫格（prompt 注入与按聊天持久化）', () => {
  let 原值: Record<string, unknown> = {};
  let 数据: Map<string, string>;

  beforeEach(() => {
    setActivePinia(createPinia());
    原值 = {};
    for (const k of 桩键) 原值[k] = (globalThis as any)[k];
    数据 = new Map();
    (globalThis as any).localStorage = {
      getItem: (k: string) => 数据.get(k) ?? null,
      setItem: (k: string, v: string) => { 数据.set(k, v); },
      removeItem: (k: string) => { 数据.delete(k); },
    };
    (globalThis as any).SillyTavern = { getCurrentChatId: () => 'chat-1' };
    (globalThis as any).getVariables = () => ({
      stat_data: {
        契约者: {
          头部: { 姓名: '刘林', 等级: 11, 阶位: '一阶', CR: 4.5 },
          属性: { 基础: { STR: 10, AGI: 10, CON: 10, PER: 10 } },
          赛季信息: { 当前副本周期: 3 },
          背包: {},
        },
      },
    });
    (globalThis as any).getCurrentMessageId = () => -1;
    (globalThis as any).toastr = new Proxy({}, { get: () => () => {} });
    (globalThis as any).generateRaw = vi.fn(async () => '{}');
    useForumStore().settings.primary = { url: 'http://test', apiKey: 'k', model: 'm', timeout: 1, maxRetries: 0 };
  });
  afterEach(() => {
    for (const k of 桩键) {
      if (原值[k] === undefined) delete (globalThis as any)[k];
      else (globalThis as any)[k] = 原值[k];
    }
  });

  it('九宫格常量是 9 项, 默认绝对中立', () => {
    expect(ALIGNMENTS).toHaveLength(9);
    expect(ALIGNMENTS).toContain('守序善良');
    expect(ALIGNMENTS).toContain('混乱邪恶');
    expect(默认阵营偏向).toBe('绝对中立');
  });

  it('选了非默认偏向 → prompt 注入指导段; 默认绝对中立不注入', () => {
    const 假build = {
      副本类型: '和平', 媒介来源: '', 题材大类: '', 时代背景: '', 核心特色标签: '',
      副模块: '', IP热度: '', 时间限制天: 5, 是新手副本: false, 是日常副本: false,
    } as any;
    const 有 = buildDungeonPrompt(假build, [], '玩家数据', '', '匹配池', '一阶', 11, '正常运转', undefined, undefined, {
      阵营偏向: '守序善良',
    });
    expect(有).toContain('阵营偏向');
    expect(有).toContain('守序善良');
    expect(有).toContain('善良守序');
    const 无 = buildDungeonPrompt(假build, [], '玩家数据', '', '匹配池', '一阶', 11, '正常运转', undefined, undefined, {});
    expect(无).not.toContain('阵营偏向：');
  });

  it('store: 设置即落盘到当前聊天, 换聊天读不到', () => {
    const store = useDungeonGenStore();
    store.setAlignment('混乱邪恶');
    expect(数据.get('wxhl003_alignment_v1:' + encodeURIComponent('chat-1'))).toBe('混乱邪恶');
    (globalThis as any).SillyTavern = { getCurrentChatId: () => 'chat-2' };
    const store2 = useDungeonGenStore();
    store2.refreshDungeonRuleConfig();
    expect(store2.阵营偏向).toBe('绝对中立');
  });

  it('掷骰仍记快照供审计; 但生成读面板当前值（一次性指引口径）', () => {
    const store = useDungeonGenStore();
    store.setAlignment('守序善良');
    store.doRoll();
    expect(store.rolledDungeons[0].阵营偏向).toBe('守序善良');
    // 掷骰后改偏向: 条目快照不动, 生成用新值（见 enterPrompt.test.ts 的生成期用例）
    store.setAlignment('混乱邪恶');
    expect(store.rolledDungeons[0].阵营偏向).toBe('守序善良');
    expect(store.阵营偏向).toBe('混乱邪恶');
  });
});
