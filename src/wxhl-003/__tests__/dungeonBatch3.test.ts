import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { DUNGEON_MATCH_POOL } from '../data';
import type { BuildRoll, RollRecord } from '../dice';
import { buildDungeonPrompt, buildEnterPrompt, buildFreeTextPrompt } from '../dungeonGen';
import { DungeonGenResultSchema, type DungeonGenResult } from '../dungeonRules';
import { formatContractorCountLine, normalizeDungeonRuleConfig } from '../dungeonTagged';
import { bloodySeatRuleText, checkDesignatedOverflow, validateDungeonRoster } from '../dungeonRoster';
import {
  normalizeSameSessionTarget,
  resolveSameSessionTargets,
  splitCharacterNames,
} from '../dungeonTarget';
import { useDungeonGenStore, useForumStore } from '../store';

const rankPerson = DUNGEON_MATCH_POOL[0].items[0];

function makeBuild(over: Partial<BuildRoll> = {}): BuildRoll {
  return {
    副本类型: '和平',
    媒介来源: '单机游戏',
    题材大类: '科幻',
    来源地域: '日本',
    核心特色标签: '赛博朋克/矩阵空间',
    核心特色标签骰: 8,
    队友标签: '规则怪谈/怪异模因',
    队友标签骰: 7,
    副模块: '密室解谜',
    副模块骰: 11,
    IP热度: '中等',
    IP热度骰: 20,
    时间限制天: 7,
    契约者人数: '8人',
    契约者人数骰: 5,
    契约者人数数: 8,
    是新手副本: false,
    是日常副本: false,
    ...over,
  };
}

function makeResult(over: Partial<DungeonGenResult> = {}): DungeonGenResult {
  return DungeonGenResultSchema.parse({
    副本名称: '苍穹试炼',
    副本来源: '《某作品》（单机游戏）',
    副本背景: '背景说明',
    日常调和说明: '',
    初始身份: '底层探员',
    主线任务: { 名称: '回收核心', 说明: '7天内取回3枚能源核心并送达撤离点，失败抹杀。' },
    支线任务: [
      { 名称: '支线一', 说明: '回收日志', 物品名: '加密芯片' },
      { 名称: '支线二', 说明: '排查内鬼', 物品名: '识别卡' },
      { 名称: '支线三', 说明: '守住电站', 物品名: '脉冲电池' },
    ],
    世界事件: [
      { 名称: '事件一', 说明: '停电危机', 影响: '照明失效' },
      { 名称: '事件二', 说明: '封锁升级', 影响: '巡逻翻倍' },
    ],
    隐藏任务: [
      { 名称: '隐藏一', 说明: '在地下三层密室破译旧终端并取回原型机', 物品名: '原型核心' },
      { 名称: '隐藏二', 说明: '不触发任何警报完成总控室渗透', 物品名: '静默模组' },
    ],
    副本成就: [
      { 名称: '初次潜入', 说明: '抵达旧港区', 难度: '顺路完成的环境探索', 物品名: '旧徽章' },
      { 名称: '无声潜行', 说明: '无警报穿过防线', 难度: '需要提前侦查路线', 物品名: '消音环' },
      { 名称: '反客为主', 说明: '逆转据点控制权', 难度: '改写局部阵营态势', 物品名: '密钥卡' },
      { 名称: '风暴核心', 说明: '瓦解幕后阴谋', 难度: '深度介入核心主事件', 物品名: '黑匣子' },
      { 名称: '孤胆破局', 说明: '击溃高危清道夫', 难度: '直面中后期强敌', 物品名: '破甲刃' },
      { 名称: '登顶之证', 说明: '正面击败该世界战力上限', 难度: '击败世界观战力天花板', 物品名: '冠冕碎片' },
    ],
    固有角色: [{ 名称: '守门人阿兰', 位阶: '二阶', 等级: 30 }],
    其他契约者: Array.from({ length: 7 }, (_, i) => ({
      真名: `契约者${i + 1}`,
      称号: '无',
      等级: 25,
      阵营: i % 2 === 0 ? '秩序方' : '中立方',
    })),
    事件点名角色: [],
    ...over,
  });
}

const records: RollRecord[] = [
  { 标签: '副本类型', 表达式: '1d4', 骰值: 1, 映射: '和平' },
  { 标签: '契约者人数', 表达式: '1d5+3', 骰值: 5, 映射: '8人' },
];

describe('Feature 06：队友指定保留剩余名额与统一名单校验', () => {
  it('formatContractorCountLine 与 buildDungeonPrompt 明确要求先包含指定人物并补足剩余名额', () => {
    const build = makeBuild({ 契约者人数: '8人', 契约者人数数: 8 });
    const line = formatContractorCountLine(build);
    expect(line).toContain('含玩家本人共 8 人，「其他契约者」数组须恰好包含 7 名其他契约者');
    expect(line).toContain('先全部包含这些指定人物，剩余名额仍须按常规匹配参考补足至共 7 名');
    expect(line).toContain('不得因只指定了 1~2 人就缩减总人数');

    const prompt = buildDungeonPrompt(build, records, '玩家', '', '池', '二阶', 25, '危机四伏', undefined, {
      来源世界观: '原神',
      人物: '刻晴、甘雨',
    });
    expect(prompt).toContain('刻晴、甘雨（2 名）');
    expect(prompt).toContain('剩余 5 名其他契约者名额仍须按常规匹配参考/队友标签补足');
    expect(prompt).toContain('「其他契约者」总数仍恰好为 7 名');
    expect(prompt).not.toContain('必须恰好是他们, 不多不少');
  });

  it('checkDesignatedOverflow 正确拦住超额、新手>1、7-6 与去重同人', () => {
    const b8 = makeBuild({ 契约者人数: '8人', 契约者人数数: 8 });
    // 队友与同场含同一人，去重后为 7 人刚好不超额
    expect(
      checkDesignatedOverflow({
        build: b8,
        队友人物: '甲、乙、丙、丁、戊、己、庚',
        同场契约者: ['甲'],
      }),
    ).toBeNull();
    // 去重后 8 人 > 非玩家上限 7 人 -> 报错
    expect(
      checkDesignatedOverflow({
        build: b8,
        队友人物: '甲、乙、丙、丁、戊、己、庚',
        同场契约者: ['辛'],
      }),
    ).toContain('超过当前「8人」场次的非玩家名额上限（7名）');
    // 新手副本 > 1 人报错
    expect(
      checkDesignatedOverflow({ build: makeBuild({ 是新手副本: true }), 队友人物: '甲、乙' }),
    ).toContain('新手副本仅匹配 1 名非玩家队友');
    // 7-6 标签禁止指定契约者
    expect(
      checkDesignatedOverflow({
        build: makeBuild({ 规则版本: 'tagged', 主标签编号: '7-6' }),
        规则配置: normalizeDungeonRuleConfig({ mode: 'tagged' }),
        队友人物: '甲',
      }),
    ).toContain('主标签 7-6 强制不匹配其他契约者');
    // 关闭契约者人数时不因上限拦截
    expect(
      checkDesignatedOverflow({
        build: makeBuild({ 契约者人数: '', 契约者人数数: undefined }),
        规则配置: normalizeDungeonRuleConfig({ mode: 'tagged', enabled: { 契约者人数: false } }),
        队友人物: '甲、乙、丙、丁、戊、己、庚、辛',
      }),
    ).toBeNull();
  });

  it('validateDungeonRoster 拦截缺员、重名、混入玩家本人、缺阵营与漏指定人物；放行显式自由文本名单与事件接管', () => {
    const b8 = makeBuild({ 契约者人数: '8人', 契约者人数数: 8 });
    expect(validateDungeonRoster(makeResult(), { build: b8, playerName: '刘林' }).ok).toBe(true);

    // 缺员（1人 vs 7人）
    const shortRes = makeResult({
      其他契约者: [{ 真名: '刻晴', 称号: '霆霓快雨', 等级: 25, 阵营: '璃月' }],
    });
    const r1 = validateDungeonRoster(shortRes, { build: b8, playerName: '刘林', 队友人物: '刻晴' });
    expect(r1.ok).toBe(false);
    expect(r1.errors.join(' ')).toContain('应恰好为 7 名，实际生成 1 名');

    // 漏指定人物、含玩家本人、重名、缺阵营
    const badRes = makeResult({
      其他契约者: [
        { 真名: '刘林', 称号: '无', 等级: 25, 阵营: '中立' },
        { 真名: '阿甲', 称号: '无', 等级: 25, 阵营: '' },
        { 真名: '阿甲', 称号: '无', 等级: 25, 阵营: '中立' },
        { 真名: '阿乙', 称号: '无', 等级: 25, 阵营: '中立' },
        { 真名: '阿丙', 称号: '无', 等级: 25, 阵营: '中立' },
        { 真名: '阿丁', 称号: '无', 等级: 25, 阵营: '中立' },
        { 真名: '阿戊', 称号: '无', 等级: 25, 阵营: '中立' },
      ],
    });
    const r2 = validateDungeonRoster(badRes, { build: b8, playerName: '刘林', 队友人物: '刻晴' });
    expect(r2.ok).toBe(false);
    expect(r2.errors.join(' ')).toContain('不应包含玩家本人');
    expect(r2.errors.join(' ')).toContain('重复角色');
    expect(r2.errors.join(' ')).toContain('缺失阵营');
    expect(r2.errors.join(' ')).toContain('指定队友未出现在「其他契约者」名单中：刻晴');

    // 自由文本显式完整名单 -> 放行并给 warning
    const r3 = validateDungeonRoster(shortRes, {
      build: b8,
      playerName: '刘林',
      队友人物: '刻晴',
      自由文本: '本场仅有 2 名契约者（玩家与刻晴），完整名单如下。',
    });
    expect(r3.ok).toBe(true);
    expect(r3.warnings.join(' ')).toContain('自由文本显式指定了名单/人数');

    // 动态事件明确接管名单 -> 不被默认人数骰误伤
    const r4 = validateDungeonRoster(
      makeResult({ 其他契约者: [{ 真名: '塞拉菲娜', 称号: '无', 等级: 25, 阵营: '教会' }], 事件点名角色: ['塞拉菲娜'] }),
      { build: b8, playerName: '刘林', 有动态事件: true },
    );
    expect(r4.ok).toBe(true);
  });
});

describe('Feature 07：同场对象精确检索、去重、动态遭遇隔离与 reroll 保留', () => {
  it('精确姓名/称号匹配 + 同人去重 + 禁止宽泛子串误命中 + 缺人明报 + 原住民/契约者分流', () => {
    expect(splitCharacterNames('刻晴、甘雨，John Doe / 刻晴')).toEqual(['刻晴', '甘雨', 'John Doe']);
    expect(normalizeSameSessionTarget({ 名称: '  ', 关系: '猎杀' })).toBeUndefined();
    expect(normalizeSameSessionTarget({ 名称: '刻晴', 关系: '非法' })).toEqual({ 名称: '刻晴', 关系: '竞技' });

    const wb = [
      { 名称: `档案 - ${rankPerson.realName}`, 正文: '这是榜单强者的补充人设'.repeat(120) },
      { 名称: '无关设定总览', 正文: `这里顺口提到过不存在的人「林岚」和「${rankPerson.realName}」的传闻` },
      { 名称: '固有角色：星见雅', 正文: '原住民强者，非契约者，持无尾妖刀。' },
    ];
    // 同时输入真名和称号 -> 同人去重只产出一个人物；星见雅归固有角色；林岚虽在无关正文出现但非精确条目 -> 判缺失
    const lookup = resolveSameSessionTargets(
      { 名称: `${rankPerson.realName}、${rankPerson.name}、星见雅、林岚`, 关系: '猎杀' },
      wb,
    );
    expect(lookup.缺失).toEqual(['林岚']);
    expect(lookup.已解析).toHaveLength(2);
    const contractor = lookup.已解析.find(p => p.规范名 === rankPerson.realName)!;
    const inherent = lookup.已解析.find(p => p.规范名 === '星见雅')!;
    expect(contractor.身份).toBe('contractor');
    expect(contractor.世界书摘录).toHaveLength(1);
    expect(contractor.世界书摘录[0].正文.length).toBeLessThanOrEqual(1200);
    expect(inherent.身份).toBe('inherent');
    expect(lookup.段落).toContain('契约者专属动态遭遇隔离');
    expect(lookup.段落).toContain('严禁**写入主线任务、支线任务、世界事件、副本成就或隐藏任务');
    expect(lookup.段落).toContain('不得挤占其余契约者名额');
  });

  it('buildEnterPrompt 在存在同场目标时输出同场互动提醒', () => {
    const enter = buildEnterPrompt(makeResult(), makeBuild(), 0, {
      途径键: 'freeText',
      途径名: '途径四·自由文本',
      费用说明: '0 UP',
      同场目标: { 名称: rankPerson.realName, 关系: '合作' },
    });
    expect(enter).toContain(`【同场指定互动对象】本场包含指定同场人物「${rankPerson.realName}」（互动关系倾向：合作）`);
  });
});

describe('Feature 08 & 09：途径四主线优化、4人血腥2席例外与成就/固有角色规范', () => {
  it('bloodySeatRuleText：普通 4 人血腥局单列 2 席例外，其余按 25%~40%', () => {
    const r4 = bloodySeatRuleText(4);
    expect(r4).toContain('普通 4 人血腥局单列例外');
    expect(r4).toContain('2 个有效通关席位');
    expect(r4).toContain('同一固定小队共享 1 席');
    expect(r4).toContain('严禁仅活 1 人');
    expect(r4).toContain('特殊剧本');

    const r8 = bloodySeatRuleText(8);
    expect(r8).toContain('2~3 个');
    expect(r8).toContain('推荐 3 个');
  });

  it('buildFreeTextPrompt 按血腥/阵营/和平注入具体主线细则、禁止攻略分步与自创成就头衔、保持玩家进本等级升维口径', () => {
    const cfg = normalizeDungeonRuleConfig({
      mode: 'tagged',
      enabled: { 媒介来源: false, 题材大类: false, 来源地域: false, 核心特色标签: false, 副标签: false, 副模块: false, IP热度: false },
    });
    const bBloody4 = makeBuild({ 副本类型: '血腥', 契约者人数: '4人', 契约者人数数: 4 });
    const pBloody = buildFreeTextPrompt('雾都列车大逃杀', bBloody4, records, '玩家', '', '池', '二阶', 25, '危机四伏', {
      规则配置: cfg,
    });
    expect(pBloody).toContain('【血腥模式主线规则（强制）】');
    expect(pBloody).toContain('普通 4 人血腥局单列例外');
    expect(pBloody).toContain('2 个有效通关席位');
    expect(pBloody).toContain('①②③');
    expect(pBloody).toContain('【血腥阵营对抗·硬门槛】');
    expect(pBloody).toContain('主线完美');
    expect(pBloody).toContain('探索者/挑战者/破局者/史诗者/传说者/神话者');
    expect(pBloody).toContain('玩家进本等级 Lv.25 时才升维，相等不升维');
    expect(pBloody).not.toContain('队伍最高等级');

    const bCamp = makeBuild({ 副本类型: '阵营', 契约者人数: '6人', 契约者人数数: 6 });
    const pCamp = buildFreeTextPrompt('城邦攻防战', bCamp, records, '玩家', '', '池', '二阶', 25, '危机四伏', {
      规则配置: cfg,
    });
    expect(pCamp).toContain('【阵营模式主线规则（强制）】');

    const bPeace = makeBuild({ 副本类型: '和平', 契约者人数: '6人', 契约者人数数: 6 });
    const pPeace = buildFreeTextPrompt('雪山庄园迷案', bPeace, records, '玩家', '', '池', '二阶', 25, '危机四伏', {
      规则配置: cfg,
    });
    expect(pPeace).toContain('【和平模式主线规则（强制）】');
  });

  it('validateDungeonRoster 对自创成就头衔前缀给出告警', () => {
    const res = makeResult();
    res.副本成就[3].名称 = '史诗者·终末逆转';
    const check = validateDungeonRoster(res, { build: makeBuild(), playerName: '刘林' });
    expect(check.ok).toBe(true);
    expect(check.warnings.join(' ')).toContain('疑似自创头衔前缀');
  });
});

describe('Batch 3 Store 端到端链路：缺人拦截、名额校验、writeToSave 复核与 reroll 保留', () => {
  const 桩键 = ['getVariables', 'getCurrentMessageId', 'generateRaw', 'toastr', 'SillyTavern', 'localStorage', 'fetch', 'waitGlobalInitialized', 'Mvu'] as const;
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
    (globalThis as any).SillyTavern = { getCurrentChatId: () => 'chat-b3' };
    (globalThis as any).getCurrentMessageId = () => -1;
    (globalThis as any).toastr = { info: vi.fn(), success: vi.fn(), error: vi.fn() };
    (globalThis as any).fetch = vi.fn(async () => { throw new Error('network disabled'); });
    (globalThis as any).waitGlobalInitialized = async () => {};
    const vars = {
      stat_data: {
        契约者: {
          头部: { 姓名: '刘林', 等级: 25, 阶位: '二阶', CR: 4.5, 军衔: '少校' },
          赛季信息: { 当前赛季: 49, 当前副本周期: 3 },
          经济: { UP: 3000 },
          副本经历: { 夜雨霓虹: { 评价等级: 'S', 简要说明: '旧本经历' } },
          当前副本元数据: {},
          当前副本任务: { 主线任务: { 说明: '' } },
        },
      },
    };
    (globalThis as any).getVariables = () => vars;
    (globalThis as any).Mvu = { getMvuData: () => vars, replaceMvuData: vi.fn() };
    useForumStore().settings.primary = { url: 'http://test', apiKey: 'k', model: 'm', timeout: 1, maxRetries: 0 };
  });

  afterEach(() => {
    for (const k of 桩键) {
      if (原值[k] === undefined) delete (globalThis as any)[k];
      else (globalThis as any)[k] = 原值[k];
    }
  });

  it('同场指定查无此人时在调 AI 前拦截，不放任 AI 捏造人设', async () => {
    const genSpy = vi.fn(async () => JSON.stringify(makeResult()));
    (globalThis as any).generateRaw = genSpy;
    const store = useDungeonGenStore();
    expect(store.doFreeTextRoll('雪原遗迹探索', '5人', undefined, false, { 名称: '完全不存在的路人甲', 关系: '猎杀' })).toBe(true);
    await store.generate();
    expect(genSpy).not.toHaveBeenCalled();
    expect(store.lastError).toContain('未在榜单或世界书中找到指定同场人物：完全不存在的路人甲');
  });

  it('同场指定命中榜单人物时：注入精确资料、校验入列、写入开场提示词；AI 缺员则拒绝落库', async () => {
    const store = useDungeonGenStore();
    // 先测 AI 缺员被拦截
    (globalThis as any).generateRaw = vi.fn(async () =>
      JSON.stringify(
        makeResult({
          其他契约者: [{ 真名: rankPerson.realName, 称号: rankPerson.name, 等级: 25, 阵营: '中立' }],
        }),
      ),
    );
    expect(store.doFreeTextRoll('雾都谜案', '5人', undefined, false, { 名称: rankPerson.realName, 关系: '竞技' })).toBe(true);
    await store.generate();
    expect(store.current!.result).toBeUndefined();
    expect(store.lastError).toContain('应恰好为 4 名，实际生成 1 名');

    // 再测补足 4 名且含指定人物 -> 成功生成与写入
    (globalThis as any).generateRaw = vi.fn(async () =>
      JSON.stringify(
        makeResult({
          其他契约者: [
            { 真名: rankPerson.realName, 称号: rankPerson.name, 等级: 25, 阵营: '竞争方' },
            { 真名: '林晚', 称号: '无', 等级: 25, 阵营: '秩序方' },
            { 真名: '陈默', 称号: '无', 等级: 25, 阵营: '中立方' },
            { 真名: '周野', 称号: '无', 等级: 25, 阵营: '中立方' },
          ],
        }),
      ),
    );
    await store.generate();
    const prompt = (globalThis as any).generateRaw.mock.calls.at(-1)![0].user_input as string;
    expect(prompt).toContain(`指定人物：${rankPerson.realName}`);
    expect(store.current!.result).toBeDefined();
    expect(store.current!.enterPrompt).toContain(rankPerson.realName);
    expect(await store.writeToSave(store.current!.id), store.lastError).toBe(true);

    // 篡改缓存让指定同场契约者消失 -> writeToSave 写入前复核拦截
    store.current!.result!.其他契约者[0].真名 = '冒名顶替者';
    store.current!.result!.其他契约者[0].称号 = '无';
    expect(await store.writeToSave(store.current!.id)).toBe(false);
    expect(store.lastError).toContain('写入前名单复核未通过');
    expect(store.lastError).toContain(rankPerson.realName);
  });

  it('reroll 保留途径三/途径四/自选模式的原始条件与同场对象，不再退回随机直入', () => {
    const store = useDungeonGenStore();
    expect(
      store.lockOldDungeon('夜雨霓虹', '三个月后', '6人', { 开关: true, 性别: '女' }, false, {
        名称: rankPerson.realName,
        关系: '合作',
      }),
    ).toBe(true);
    const firstId = store.current!.id;
    store.reroll({ 开关: true, 性别: '女' }, false);
    expect(store.current!.id).not.toBe(firstId);
    expect(store.current!.途径信息?.途径键).toBe('oldDungeon');
    expect(store.current!.途径信息?.旧本信息?.原副本名).toBe('夜雨霓虹');
    expect(store.current!.build.契约者人数).toBe('6人');
    expect(store.current!.同场目标).toEqual({ 名称: rankPerson.realName, 关系: '合作' });

    expect(
      store.doFreeTextRoll('蒸汽迷城', '5人', { 开关: false, 性别: '不限' }, true, {
        名称: rankPerson.realName,
        关系: '猎杀',
      }),
    ).toBe(true);
    store.reroll({ 开关: false, 性别: '不限' }, true);
    expect(store.current!.途径信息?.途径键).toBe('freeText');
    expect(store.current!.途径信息?.自由文本).toBe('蒸汽迷城');
    expect(store.current!.build.契约者人数).toBe('5人');
    expect(store.current!.同场目标).toEqual({ 名称: rankPerson.realName, 关系: '猎杀' });
  });
});
