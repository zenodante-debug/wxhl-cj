import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { CONTRACTOR_COUNTS, applyBuildOverrides, rollBuild } from '../dice';
import {
  ORIGINAL_MODE_OPTION,
  PARTIAL_KEEP_RULE_KEYS,
  applyTaggedOverrides,
  composeDungeonRulePrompt,
  dungeonRuleCustomFields,
  normalizeDungeonRuleConfig,
  rollBuildWithRules,
} from '../dungeonTagged';
import {
  buildDungeonPrompt,
  buildEnterPrompt,
  buildFreeTextPrompt,
  buildThreeChoicePrompt,
} from '../dungeonGen';
import { DungeonGenResultSchema, parsePastDungeons } from '../dungeonRules';
import { useDungeonGenStore, useForumStore } from '../store';

const 样本结果 = {
  副本名称: '夜雨回响',
  副本来源: '《赛博朋克2077》（单机游戏）',
  副本背景: '承接上次风暴后的夜之城衍生线',
  日常调和说明: '',
  初始身份: '荒坂安保顾问',
  主线任务: { 名称: '主线', 说明: '完成任务' },
  支线任务: [
    { 名称: '支线一', 说明: '说明一', 物品名: '义眼' },
    { 名称: '支线二', 说明: '说明二', 物品名: '芯片' },
    { 名称: '支线三', 说明: '说明三', 物品名: '手枪' },
  ],
  世界事件: [
    { 名称: '事件一', 说明: '说明一', 影响: '影响一' },
    { 名称: '事件二', 说明: '说明二', 影响: '影响二' },
  ],
  隐藏任务: [
    { 名称: '隐藏一', 说明: '说明一', 物品名: '黑墙钥匙' },
    { 名称: '隐藏二', 说明: '说明二', 物品名: '矩阵核' },
  ],
  副本成就: ['一', '二', '三', '四', '五', '六'].map(k => ({
    名称: '成就' + k,
    说明: '说明',
    难度: '难度' + k,
    物品名: '徽章' + k,
  })),
  固有角色: [{ 名称: '强尼·银手', 位阶: '三阶' as const, 等级: 50 }],
  其他契约者: [{ 真名: '陈默', 称号: '无', 等级: 25, 阵营: '中立' }],
  事件点名角色: [],
};

describe('14.0 契约者人数与原著自选模式', () => {
  it('CONTRACTOR_COUNTS 为 4人~8人；自选覆盖同步骰值与人数', () => {
    expect(CONTRACTOR_COUNTS).toEqual(['4人', '5人', '6人', '7人', '8人']);
    const { build, records } = rollBuild(3, '二阶');
    const out = applyBuildOverrides(build, records, { 契约者人数: '7人' });
    expect(out.build.契约者人数).toBe('7人');
    expect(out.build.契约者人数骰).toBe(4);
    expect(out.build.契约者人数数).toBe(7);
    expect(out.records.find(r => r.标签 === '契约者人数')?.表达式).toBe('自选');
  });

  it('tagged 自选列表为四项插入「原著」并支持契约者人数', () => {
    const fields = dungeonRuleCustomFields(normalizeDungeonRuleConfig({ mode: 'tagged' }));
    for (const k of ['核心特色标签', '副标签', '队友标签', '副模块']) {
      const f = fields.find(x => x.key === k)!;
      expect(f.values![0]).toBe(ORIGINAL_MODE_OPTION);
    }
    const cntField = fields.find(x => x.key === '契约者人数')!;
    expect(cntField.values).toEqual(['4人', '5人', '6人', '7人', '8人']);
  });

  it('tagged 选中原著：清零骰值与主/副标签编号及 7-6 覆盖，并注入原著总控与队友原著锚定', () => {
    const cfg = normalizeDungeonRuleConfig({ mode: 'tagged' });
    const rolled = rollBuildWithRules(3, '二阶', cfg);
    // 先设 7-6，再改回原著，验证 7-6 覆盖记录被清除
    const step76 = applyTaggedOverrides(rolled.build, rolled.records, { 核心特色标签: '7-6 里番向/R18 成人' });
    const out = applyTaggedOverrides(step76.build, step76.records, {
      核心特色标签: '原著',
      副标签: '原著',
      队友标签: '原著',
      副模块: '原著',
      契约者人数: '6人',
    });
    expect(out.build.核心特色标签).toBe('原著');
    expect(out.build.核心特色标签骰).toBe(0);
    expect(out.build.主标签编号).toBeUndefined();
    expect(out.build.副标签编号).toBeUndefined();
    expect(out.build.契约者人数数).toBe(6);
    expect(out.records.some(r => r.标签 === '副本类型（标签7-6覆盖）')).toBe(false);
    expect(out.records.find(r => r.标签 === '核心特色标签')?.映射).toBe('原著（依原著发展，不生成特殊变量）');

    const prompt = buildDungeonPrompt(out.build, out.records, '玩家', '', '匹配池', '二阶', 25, '危机四伏', undefined, undefined, {
      同人契约者: { 开关: true, 性别: '女' },
      规则配置: cfg,
    });
    expect(prompt).toContain('【原著模式（强制）】');
    expect(prompt).toContain('队友来源锚定（原著模式 · 强制）');
    expect(prompt).toContain('按常规真实 IP 角色匹配');
    expect(prompt).toContain('含玩家本人共 6 人，「其他契约者」数组须恰好包含 5 名其他契约者');

    const enter = buildEnterPrompt(DungeonGenResultSchema.parse(样本结果), out.build);
    expect(enter).toContain('副模块为【原著】（依原著发展，不附加副模块特殊机制）');
    expect(enter).toContain('已锁定为原著模式');
  });

  it('composeDungeonRulePrompt 关闭契约者人数时写明已关闭', () => {
    const cfg = normalizeDungeonRuleConfig({ mode: 'tagged', enabled: { 契约者人数: false } });
    const { build, records } = rollBuildWithRules(3, '二阶', cfg);
    expect(build.契约者人数).toBe('');
    const p = composeDungeonRulePrompt(
      '头\n【本次锁定骰值】\n- 副本类型: 和平\n\n【全部掷骰明细】',
      build,
      records,
      cfg,
    );
    expect(p).toContain('- 契约者人数: 已关闭，不补投、不套用该项限制');
  });
});

describe('14.0 提示词与档案解析', () => {
  it('parsePastDungeons 兼容对象与数组两种存档结构', () => {
    const fromObj = parsePastDungeons({
      夜之城: { 评价等级: 'S', 简要说明: '炸了荒坂塔' },
      $meta: { ignore: true },
    });
    expect(fromObj).toEqual([{ 名称: '夜之城', 评价等级: 'S', 简要说明: '炸了荒坂塔' }]);
    const fromArr = parsePastDungeons([{ 名称: '冬木市', 评价等级: 'A', 简要说明: '圣杯终结' }]);
    expect(fromArr).toEqual([{ 名称: '冬木市', 评价等级: 'A', 简要说明: '圣杯终结' }]);
  });

  it('buildThreeChoicePrompt 输出 3 组候选与避开旧本清单', () => {
    const b = rollBuild(3, '二阶').build;
    const p = buildThreeChoicePrompt(3, '二阶', [{ 编号: 1, build: b }, { 编号: 2, build: b }, { 编号: 3, build: b }], ['夜之城']);
    expect(p).toContain('途径二：世界调度·三选一');
    expect(p).toContain('夜之城');
    expect(p).toContain('【候选 1】');
    expect(p).toContain('【候选 3】');
  });

  it('buildFreeTextPrompt 包含用户输入文本、已启用规则骰与奖励明细', () => {
    const cfg = normalizeDungeonRuleConfig({
      mode: 'tagged',
      enabled: { 媒介来源: false, 题材大类: false, 来源地域: false, 核心特色标签: false, 副标签: false, 副模块: false, IP热度: false },
    });
    const { build, records } = rollBuildWithRules(3, '二阶', cfg);
    const p = buildFreeTextPrompt('自建蒸汽都市悬疑案', build, records, '玩家', '', '池', '二阶', 25, '危机四伏', {
      军衔: '少校',
      阵营偏向: '守序善良',
      同人契约者: { 开关: true, 性别: '不限' },
      规则配置: cfg,
    });
    expect(p).toContain('途径四：自由文本模式');
    expect(p).toContain('自建蒸汽都市悬疑案');
    expect(p).toContain('玩家军衔：少校（第 4 档/共 8 档）');
    expect(p).toContain('守序善良');
  });
});

describe('14.0 useDungeonGenStore 四途径完整链路', () => {
  const 桩键 = ['getVariables', 'getCurrentMessageId', 'generateRaw', 'toastr', 'SillyTavern', 'localStorage', 'confirm', 'fetch'] as const;
  let 原值: Record<string, unknown> = {};
  let ls: Map<string, string>;

  beforeEach(() => {
    setActivePinia(createPinia());
    原值 = {};
    for (const k of 桩键) 原值[k] = (globalThis as any)[k];
    ls = new Map();
    (globalThis as any).localStorage = {
      getItem: (k: string) => ls.get(k) ?? null,
      setItem: (k: string, v: string) => { ls.set(k, v); },
      removeItem: (k: string) => { ls.delete(k); },
    };
    (globalThis as any).SillyTavern = { getCurrentChatId: () => 'chat-14' };
    (globalThis as any).getCurrentMessageId = () => -1;
    (globalThis as any).toastr = new Proxy({}, { get: () => () => {} });
    (globalThis as any).confirm = () => true;
    (globalThis as any).fetch = vi.fn(async () => { throw new Error('network disabled in test'); });
    (globalThis as any).getVariables = () => ({
      stat_data: {
        契约者: {
          头部: { 姓名: '刘林', 等级: 25, 阶位: '二阶', CR: 4.5, 军衔: '少校' },
          小队: { 成员: { 高阶队友: { 头部: { 等级: 87 } } } },
          属性: { 基础: { STR: 15, AGI: 15, CON: 15, PER: 15 } },
          赛季信息: { 当前副本周期: 3 },
          经济: { UP: 3000 },
          副本经历: {
            夜雨霓虹: { 评价等级: 'S', 简要说明: '击破荒坂支线' },
          },
        },
      },
    });
    useForumStore().settings.primary = { url: 'http://test', apiKey: 'k', model: 'm', timeout: 1, maxRetries: 0 };
  });

  afterEach(() => {
    for (const k of 桩键) {
      if (原值[k] === undefined) delete (globalThis as any)[k];
      else (globalThis as any)[k] = 原值[k];
    }
  });

  it('refreshRouteMeta 正确核算少校及以上、阶位系数、旧本费用与副本经历', () => {
    const store = useDungeonGenStore();
    const meta = store.refreshRouteMeta();
    expect(meta.阶位系数).toBe(2);
    expect(meta.旧本费用).toBe(1000);
    expect(meta.少校及以上).toBe(true);
    expect(meta.当前UP).toBe(3000);
    expect(meta.副本经历).toHaveLength(1);
    expect(meta.副本经历[0].名称).toBe('夜雨霓虹');
  });

  it('syncModeRuleState 在途径三/四仅保留 4 模块，切回随机后自动恢复原开关', () => {
    const store = useDungeonGenStore();
    store.toggleDungeonRuleModule('来源地域'); // 手动关掉来源地域
    expect(store.dungeonRuleConfig.enabled.来源地域).toBe(false);
    store.syncModeRuleState('oldDungeon');
    for (const k of PARTIAL_KEEP_RULE_KEYS) {
      expect(store.dungeonRuleConfig.enabled[k]).toBe(true);
    }
    expect(store.dungeonRuleConfig.enabled.核心特色标签).toBe(false);
    expect(store.dungeonRuleConfig.enabled.副模块).toBe(false);
    store.syncModeRuleState('random');
    expect(store.dungeonRuleConfig.enabled.核心特色标签).toBe(true);
    expect(store.dungeonRuleConfig.enabled.来源地域).toBe(false); // 恢复之前的用户开关
  });

  const 造契约者 = (人数: number) =>
    Array.from({ length: Math.max(0, 人数) }, (_, i) => ({
      真名: `契约者${i + 1}`,
      称号: '无',
      等级: 25,
      阵营: i % 2 === 0 ? '秩序方' : '中立方',
    }));

  it('途径二·三选一：少校首抽免费、二次 100 UP，锚定后注入简报并进开场提示词', async () => {
    const threeJson = JSON.stringify({
      候选: [
        { 编号: 1, 世界观名: '进击的巨人', 副本来源: '《进击的巨人》（动漫）', 背景梗概: '玛利亚之墙夺还前夜', 切入时段: '第3季前夕' },
        { 编号: 2, 世界观名: '诡秘之主', 副本来源: '《诡秘之主》（网文）', 背景梗概: '廷根市迷雾涌动', 切入时段: '第一卷中段' },
        { 编号: 3, 世界观名: '只狼', 副本来源: '《只狼》（单机游戏）', 背景梗概: '苇名国战火将起', 切入时段: '苇名城初雪' },
      ],
    });
    const store = useDungeonGenStore();
    (globalThis as any).generateRaw = vi.fn(async (req: any) => {
      if (String(req.user_input).includes('【候选 1】')) return threeJson;
      const count = Math.max(0, (store.current?.build.契约者人数数 ?? 4) - 1);
      return JSON.stringify({ ...样本结果, 其他契约者: 造契约者(count) });
    });
    store.refreshRouteMeta();
    expect(store.t3NextCost).toBe(0);
    expect(await store.drawThreeOptions()).toBe(true);
    expect(store.threeChoiceSlots).toHaveLength(3);
    expect(store.t3DrawCount).toBe(1);
    expect(store.t3NextCost).toBe(100);

    expect(store.selectThreeOption(1, '诡秘之主·廷根篇')).toBe(true);
    const entry = store.current!;
    expect(entry.customWorld).toBe('诡秘之主·廷根篇');
    expect(entry.途径信息?.费用说明).toContain('0 UP');

    await store.generate();
    const genCall = (globalThis as any).generateRaw.mock.calls.at(-1)![0].user_input as string;
    expect(genCall).toContain('世界调度·三选一锚定简报');
    expect(genCall).toContain('第一卷中段');
    expect(entry.途径信息?.途径名).toBe('途径二·三选一');
    expect(store.current!.enterPrompt).toContain('【本次进入途径】途径二·三选一');
  });

  it('途径三·旧本：默认 8人、核算 1000 UP、注入旧本回归块并在开场提示词输出回归说明', async () => {
    (globalThis as any).generateRaw = vi.fn(async () =>
      JSON.stringify({ ...样本结果, 其他契约者: 造契约者(7) }),
    );
    const store = useDungeonGenStore();
    expect(store.lockOldDungeon('夜雨霓虹', '荒坂塔事件三个月后', '8人')).toBe(true);
    expect(store.current!.build.契约者人数).toBe('8人');
    expect(store.current!.build.契约者人数数).toBe(8);
    expect(store.current!.途径信息?.费用说明).toContain('1000 UP');
    await store.generate();
    const prompt = (globalThis as any).generateRaw.mock.calls.at(-1)![0].user_input as string;
    expect(prompt).toContain('旧本衍生线锚定（回归世界 · 强制）');
    expect(prompt).toContain('玩家进本等级】Lv.25');
    expect(prompt).not.toContain('队伍最高等级');
    expect(prompt).toContain('击破荒坂支线');
    expect(prompt).toContain('荒坂塔事件三个月后');
    expect(store.current!.enterPrompt).toContain('本次为回归旧本《夜雨霓虹》的衍生线篇章（切入方向：荒坂塔事件三个月后）');
    expect(store.current!.enterPrompt).toContain('【本次进入途径】途径三·旧本');
  });

  it('途径四·自由文本：改走自由文本提示词且开场不输出调度途径费用，clearAllHistory 可一键清空', async () => {
    (globalThis as any).generateRaw = vi.fn(async () =>
      JSON.stringify({ ...样本结果, 其他契约者: 造契约者(4) }),
    );
    const store = useDungeonGenStore();
    expect(store.doFreeTextRoll('维多利亚雾都里的机械钟表谋杀案', '5人')).toBe(true);
    expect(store.current!.build.契约者人数).toBe('5人');
    await store.generate();
    const prompt = (globalThis as any).generateRaw.mock.calls.at(-1)![0].user_input as string;
    expect(prompt).toContain('途径四：自由文本模式');
    expect(prompt).toContain('玩家进本等级】Lv.25');
    expect(prompt).toContain('严格低于玩家进本等级');
    expect(prompt).toContain('相等不升维');
    expect(prompt).toContain('不下调原有更高等级');
    expect(store.current!.enterPrompt).toContain('禁止重复初始化');
    expect(store.current!.enterPrompt).toContain('【战绩 精英0 首领0 隐藏0 濒死0】');
    expect(prompt).toContain('维多利亚雾都里的机械钟表谋杀案');
    expect(store.current!.enterPrompt).not.toContain('【本次进入途径】');
    expect(store.clearAllHistory()).toBe(true);
    expect(store.rolledDungeons).toHaveLength(0);
  });
});
