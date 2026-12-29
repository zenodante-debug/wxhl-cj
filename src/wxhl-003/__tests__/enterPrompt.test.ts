import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { buildEnterPrompt } from '../dungeonGen';
import { DungeonGenResultSchema } from '../dungeonRules';
import { resolveContractorCount } from '../dungeonTagged';
import { useDungeonGenStore, useForumStore, type RolledDungeon } from '../store';

const 结果JSON = JSON.stringify({
  副本名称: '夜雨霓虹',
  副本来源: '《赛博朋克2077》（电子游戏）',
  副本背景: '一段背景描述',
  日常调和说明: '',
  初始身份: '荒坂公司底层雇员',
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
  固有角色: [{ 名称: '摩根·黑手', 位阶: '四阶', 等级: 70 }],
  其他契约者: [],
  事件点名角色: [],
});

const 存档 = () => ({
  stat_data: {
    契约者: {
      头部: { 姓名: '刘林', 等级: 11, 阶位: '一阶', CR: 4.5, 军衔: '列兵' },
      属性: { 基础: { STR: 10, AGI: 10, CON: 10, PER: 10 } },
      赛季信息: { 当前副本周期: 3 },
      经济: { UP: 5000 },
      背包: {},
    },
  },
});

const 桩键 = [
  'getVariables', 'getCurrentMessageId', 'generateRaw', 'toastr',
  'SillyTavern', 'localStorage', 'EjsTemplate', 'Mvu', 'waitGlobalInitialized', '$', 'triggerSlash',
] as const;

describe('副本生成 · 偏向生成期生效 / 初始身份 / 战前货币进填入文本', () => {
  let 原值: Record<string, unknown> = {};
  let 存档对象: any;
  let 输入框: string;
  let 数据: Map<string, string>;

  beforeEach(() => {
    setActivePinia(createPinia());
    原值 = {};
    for (const k of 桩键) 原值[k] = (globalThis as any)[k];
    存档对象 = 存档();
    输入框 = '';
    数据 = new Map();
    (globalThis as any).localStorage = {
      getItem: (k: string) => 数据.get(k) ?? null,
      setItem: (k: string, v: string) => { 数据.set(k, v); },
      removeItem: (k: string) => { 数据.delete(k); },
    };
    (globalThis as any).getVariables = () => 存档对象;
    (globalThis as any).getCurrentMessageId = () => -1;
    (globalThis as any).toastr = new Proxy({}, { get: () => () => {} });
    (globalThis as any).SillyTavern = { getCurrentChatId: () => 'chat-1' };
    (globalThis as any).generateRaw = vi.fn(async () => {
      const base = JSON.parse(结果JSON);
      const build = useDungeonGenStore().current?.build;
      if (build) {
        const expected =
          build.规则版本 === 'tagged' && build.主标签编号 === '7-6'
            ? 0
            : build.是新手副本
              ? 1
              : Math.max(0, resolveContractorCount(build) - 1);
        base.其他契约者 = Array.from({ length: expected }, (_, i) => ({
          真名: `同行契约者${i + 1}`,
          称号: '无',
          等级: 11,
          阵营: '中立方',
        }));
      }
      return JSON.stringify(base);
    });
    (globalThis as any).Mvu = {
      getMvuData: () => 存档对象,
      replaceMvuData: async (mvu: any) => { 存档对象 = mvu; },
    };
    (globalThis as any).waitGlobalInitialized = async () => {};
    (globalThis as any).$ = () => ({ length: 0 });
    (globalThis as any).triggerSlash = async (cmd: string) => {
      if (cmd.startsWith('/setinput ')) 输入框 = cmd.slice(10);
    };
    useForumStore().settings.primary = { url: 'http://test', apiKey: 'k', model: 'm', timeout: 1, maxRetries: 0 };
  });
  afterEach(() => {
    for (const k of 桩键) {
      if (原值[k] === undefined) delete (globalThis as any)[k];
      else (globalThis as any)[k] = 原值[k];
    }
  });

  it('偏向是生成时的当前选择: 掷骰后改偏向, 生成用新值（不是掷骰快照）', async () => {
    const store = useDungeonGenStore();
    store.doRoll(); // 此刻是绝对中立（默认）
    store.setAlignment('守序邪恶');
    await store.generate();
    const prompt = ((globalThis as any).generateRaw.mock.calls.at(-1)![0] as any).user_input as string;
    expect(prompt).toContain('守序邪恶');
    expect(prompt).not.toContain('绝对中立');
  });

  it('偏向指引是主线死命令（不只是建议）', async () => {
    const store = useDungeonGenStore();
    store.setAlignment('守序邪恶');
    store.doRoll();
    await store.generate();
    const prompt = ((globalThis as any).generateRaw.mock.calls.at(-1)![0] as any).user_input as string;
    expect(prompt).toContain('主线任务');
    expect(prompt).toMatch(/死命令|强制/);
    expect(prompt).toContain('守序邪恶');
  });

  it('生成结果带初始身份字段; 旧数据缺该字段也能解析', () => {
    const parsed = DungeonGenResultSchema.parse(JSON.parse(结果JSON));
    expect(parsed.初始身份).toBe('荒坂公司底层雇员');
    const 旧 = JSON.parse(结果JSON);
    delete 旧.初始身份;
    expect(DungeonGenResultSchema.parse(旧).初始身份).toBe('');
  });

  it('填入输入框文本: 含初始身份与战前兑换的货币（生成后兑换也要写进去）', async () => {
    const store = useDungeonGenStore();
    store.doRoll();
    await store.generate();
    const entry = store.rolledDungeons[0];
    entry.written = { at: 'x', messageId: -1 };
    // 生成之后才兑换 20 个货币
    expect(await store.exchangeDungeonCurrency(20)).toBe(true);
    // 兑换是整体替换条目（不可变更新）, 要重读
    expect(store.rolledDungeons[0].兑换数量).toBe(20);
    await store.fillInput(store.rolledDungeons[0].id);
    expect(输入框).toContain('荒坂公司底层雇员');
    expect(输入框).toContain('通用货币（夜雨霓虹）');
    expect(输入框).toContain('20');
  });

  it('未购买/无身份时填入文本不含这两段', () => {
    const result = DungeonGenResultSchema.parse(JSON.parse(结果JSON));
    const out = buildEnterPrompt(result, { 副本类型: '和平', 副模块: '大逃杀', 时间限制天: 8 } as any);
    expect(out).toContain('荒坂公司底层雇员'); // 身份总写（生成结果自带）
    expect(out).not.toContain('通用货币');
  });
});
