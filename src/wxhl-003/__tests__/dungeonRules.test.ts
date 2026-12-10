import { describe, expect, it } from 'vitest';
import type { BuildRoll, RewardSet } from '../dice';
import { 晋升奖励前缀 } from '../dice';
import {
  点名缺席者,
  晋升奖励表,
  DungeonGenResultSchema,
  assemblePanelText,
  mapToVariables,
  clamp固有角色等级,
  剥离成就前缀,
  type DungeonGenResult,
} from '../dungeonRules';
import { buildEnemyPrompt } from '../dungeonGen';
import { 基准等级, 敌人锚定 } from '../crTable';

const build: BuildRoll = {
  副本类型: '血腥',
  副本类型骰: 3,
  媒介来源: '单机游戏',
  题材大类: '科幻',
  来源地域: '日本',
  核心特色标签: '赛博朋克/矩阵空间',
  核心特色标签骰: 8,
  队友标签: '诡异民俗/中、日式恐怖',
  队友标签骰: 5,
  副模块: '大逃杀',
  副模块骰: 1,
  IP热度: '世界知名',
  IP热度骰: 38,
  时间限制天: 7,
  是新手副本: false,
  是日常副本: false,
};

const 奖励 = (up: number, exp: number, rp: number): any => ({ up, exp, rp, quality: '金色', itemType: '装备' });

const rewards: RewardSet = {
  主线: 奖励(342, 187, 0),
  支线: [奖励(120, 40, 0), 奖励(130, 45, 0), 奖励(140, 50, 0)],
  隐藏: [奖励(400, 220, 2), 奖励(410, 230, 3)],
  成就: [奖励(30, 20, 1), 奖励(60, 40, 2), 奖励(100, 60, 3), 奖励(200, 100, 4), 奖励(400, 180, 5), 奖励(800, 300, 6)],
};

const result = {
  副本名称: '夜雨霓虹',
  副本来源: '《赛博朋克2077》（电子游戏）',
  副本背景: '一段背景描述',
  日常调和说明: '',
  初始身份: '公司职员',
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
    { 名称: '摩根·黑手', 位阶: '四阶' as const, 等级: 70 },
    { 名称: '强尼·银手', 位阶: '三阶' as const, 等级: 55 },
  ],
  其他契约者: [
    { 真名: '陈默', 称号: '无', 等级: 11, 阵营: '中立' },
    { 真名: '林晚', 称号: '夜莺', 等级: 12, 阵营: '特管局' },
  ],
  事件点名角色: [],
};

const player = { 姓名: '刘林', 等级: 11, 阶位: '一阶', CR: 4.5, 军衔: '列兵', 晋升试炼: false };

describe('DungeonGenResultSchema', () => {
  it('接受合法结果', () => {
    expect(() => DungeonGenResultSchema.parse(result)).not.toThrow();
  });

  it('数组长度不对时拒绝', () => {
    expect(() => DungeonGenResultSchema.parse({ ...result, 支线任务: result.支线任务.slice(0, 2) })).toThrow();
    expect(() => DungeonGenResultSchema.parse({ ...result, 副本成就: result.副本成就.slice(0, 5) })).toThrow();
  });

  it('拒绝越界的 AI 等级', () => {
    const 改等级 = (n: number) => ({
      ...result,
      其他契约者: [{ ...result.其他契约者[0], 等级: n }, result.其他契约者[1]],
    });
    expect(() => DungeonGenResultSchema.parse(改等级(0))).toThrow();
    expect(() => DungeonGenResultSchema.parse(改等级(201))).toThrow();
    expect(() => DungeonGenResultSchema.parse(改等级(11.5))).toThrow();
    expect(() => DungeonGenResultSchema.parse(改等级(11))).not.toThrow();
  });

  it('拒绝不在枚举里的位阶', () => {
    const 坏 = { ...result, 固有角色: [{ 名称: '某人', 位阶: '三阶·战略兵器级', 等级: 50 }, result.固有角色[1]] };
    expect(() => DungeonGenResultSchema.parse(坏)).toThrow();
  });
});

describe('clamp固有角色等级', () => {
  it('把越界的固有角色等级夹进该阶位区间', () => {
    expect(clamp固有角色等级('三阶', 5)).toBe(41);
    expect(clamp固有角色等级('三阶', 999)).toBe(60);
    expect(clamp固有角色等级('三阶', 50)).toBe(50);
    expect(clamp固有角色等级('凡人极限', 77)).toBe(1);
    expect(clamp固有角色等级('超脱', 3)).toBe(101);
  });
});

describe('mapToVariables', () => {
  const vars = mapToVariables(result, build, rewards, player);

  it('写入基准等级 = 玩家当前等级 + CR 档偏移（不再是裸的玩家等级）', () => {
    // player: 等级 11, CR 4.5 → 关注档（4.1~6.0）→ +4
    expect((vars.当前副本元数据 as any).基准等级).toBe(15);
  });

  it('存档里的基准等级 === 敌人生成收到的基准等级（两处同源）', () => {
    // store.generateEnemies 走的就是同组函数: 敌人锚定(player.等级, player.阶位, player.CR) 内的
    // 保底/偏移与写进存档的基准等级同源。分开写两遍偏移时, 这里会红。
    const 写给存档 = (vars.当前副本元数据 as any).基准等级;
    const 给敌人 = 基准等级(player.等级, player.阶位, player.CR);
    expect(写给存档).toBe(给敌人);
    const 锚定 = 敌人锚定(player.等级, player.阶位, player.CR); // 保底 11 / 偏移 +4 / 封顶 20
    const p = buildEnemyPrompt(build, '契约者: 刘林', '', 锚定);
    expect(p).toContain('保底等级 = Lv.11');
    expect(p).toContain('CR 偏移 = +4');
    expect(p).toContain('封顶 = Lv.20');
    expect(p).toContain('杂兵 Lv.11'); // round(11 × 0.6) + 4
    expect(p).toContain('精英 Lv.14'); // round(11 × 0.9) + 4
    expect(p).toContain('BOSS Lv.17'); // round(11 × 1.2) + 4
    // 反退化: 若某处退回「偏移不加」的旧口径, 杂兵会变成 7
    expect(p).not.toContain('杂兵 Lv.7');
  });

  it('副本类型取构建骰的有效值', () => {
    expect((vars.当前副本元数据 as any).副本类型).toBe('血腥');
  });

  it('时间限制取已锁定的骰值, 而不是 AI 返回的字符串', () => {
    // fixture 里 build.时间限制天 === 7
    expect((vars.当前副本元数据 as any).时间限制).toBe('7天');
  });

  it('主线任务奖励由骰值拼装, 状态为进行中', () => {
    const 主线 = (vars.当前副本任务 as any).主线任务;
    expect(主线.奖励).toBe('342 UP + 187 EXP');
    expect(主线.状态).toBe('进行中');
  });

  it('支线任务以任务名为键', () => {
    const 支线 = (vars.当前副本任务 as any).支线任务;
    expect(Object.keys(支线)).toEqual(['支线一', '支线二', '支线三']);
    expect(支线.支线一.奖励).toBe('120 UP + 40 EXP + 【金色】装备：接入仓');
  });

  it('世界事件把「影响」写进变量的奖励字段', () => {
    const 世界事件 = (vars.当前副本任务 as any).世界事件;
    expect(世界事件.事件一.奖励).toBe('影响一');
    expect(世界事件.事件一.状态).toBe('进行中');
  });

  it('隐藏任务初始状态为未触发', () => {
    const 隐藏 = (vars.当前副本任务 as any).隐藏任务;
    expect(隐藏.隐藏一.状态).toBe('未触发');
    expect(隐藏.隐藏一.奖励).toBe('400 UP + 220 EXP + 2 RP + 【金色】装备：黑墙碎片');
  });

  it('成就带梯度星级的难度字段, 初始未达成', () => {
    const 成就 = (vars.当前副本任务 as any).副本成就;
    const keys = Object.keys(成就);
    expect(keys[0]).toBe('成就一');
    expect(成就.成就一.难度).toBe('★ 探索级 · 顺路可完成');
    expect(成就.成就六.难度).toBe('★★★★★★ 世界天花板 · 触碰世界底层规则');
    expect(成就.成就一.状态).toBe('未达成');
  });

  it('称号为「无」的契约者写成「无称号」', () => {
    const 名单 = vars.其他契约者名单 as any;
    expect(名单.陈默.称号).toBe('无称号');
    expect(名单.林晚.称号).toBe('夜莺');
    expect(名单.陈默.状态).toBe('存活');
  });

  it('固有角色名单带位阶与等级', () => {
    const 名单 = vars.固有角色名单 as any;
    expect(名单['摩根·黑手']).toEqual({ 位阶: '四阶', 等级: 70, 状态: '存活' });
  });

  it('落库时等级已被夹进区间', () => {
    const 低 = { ...result, 固有角色: [{ 名称: '弱者', 位阶: '五阶', 等级: 3 }, result.固有角色[1]] };
    const v = mapToVariables(DungeonGenResultSchema.parse(低), build, rewards, player);
    expect((v.固有角色名单 as any).弱者.等级).toBe(81);
  });

  it('超脱的极大等级被夹进区间而不是让整次生成失败', () => {
    // 3000 落在超脱区间 [101, 99999] 内 → 原样保留; 关键是上限放宽后不再拒绝整次生成
    // (上限为旧值 999 时, 这里会抛 ZodError 让整次生成失败)
    const 大 = { ...result, 固有角色: [{ 名称: '背景板', 位阶: '超脱' as const, 等级: 3000 }, result.固有角色[1]] };
    const v = mapToVariables(DungeonGenResultSchema.parse(大), build, rewards, player);
    expect((v.固有角色名单 as any).背景板.等级).toBe(3000);
    // 低于区间下界的超脱值 → 夹到 101
    const 小 = { ...result, 固有角色: [{ 名称: '背景板', 位阶: '超脱' as const, 等级: 3 }, result.固有角色[1]] };
    const v2 = mapToVariables(DungeonGenResultSchema.parse(小), build, rewards, player);
    expect((v2.固有角色名单 as any).背景板.等级).toBe(101);
  });
});

describe('assemblePanelText', () => {
  const text = assemblePanelText(result, build, rewards, player);

  it('以 <Panel Enhancement> 包裹并闭合', () => {
    expect(text.startsWith('<Panel Enhancement>')).toBe(true);
    expect(text.trimEnd().endsWith('</Panel Enhancement>')).toBe(true);
  });

  it('包含三块子标签', () => {
    expect(text).toContain('<副本任务>');
    expect(text).toContain('</副本任务>');
    expect(text).toContain('<副本世界事件和成就列表>');
    expect(text).toContain('<副本人物生成>');
  });

  it('成就梯度输出全部 6 行且按 ★→★★★★★★ 顺序', () => {
    const idx = ['★ 探索级', '★★ 挑战级', '★★★ 破局级', '★★★★ 史诗级', '★★★★★ 传说级', '★★★★★★ 世界天花板'].map(s =>
      text.indexOf(s),
    );
    expect(idx.every(i => i >= 0)).toBe(true);
    for (let i = 1; i < idx.length; i++) expect(idx[i]).toBeGreaterThan(idx[i - 1]);
  });

  it('契约者名单格式为 [称号]真名 Lv.X', () => {
    expect(text).toContain('[无称号]陈默 Lv.11');
    expect(text).toContain('[夜莺]林晚 Lv.12');
  });

  it('固有角色格式为 名称 (Lv.X | 阶位)', () => {
    expect(text).toContain('摩根·黑手 (Lv.70 | 四阶)');
  });
});

const 最小结果 = (over: Partial<DungeonGenResult> = {}) =>
  DungeonGenResultSchema.parse({
    副本名称: '血色黎明', 副本来源: '《某作品》（动漫作品）', 副本背景: '…',
    主线任务: { 名称: '主线', 说明: '…' },
    支线任务: [
      { 名称: '支线甲', 说明: '…', 物品名: '甲' },
      { 名称: '支线乙', 说明: '…', 物品名: '乙' },
      { 名称: '支线丙', 说明: '…', 物品名: '丙' },
    ],
    世界事件: [ { 名称: 'E1', 说明: '…', 影响: '…' }, { 名称: 'E2', 说明: '…', 影响: '…' } ],
    隐藏任务: [ { 名称: 'H1', 说明: '…', 物品名: '' }, { 名称: 'H2', 说明: '…', 物品名: '' } ],
    副本成就: ['★', '★★', '★★★', '★★★★', '★★★★★', '★★★★★★'].map((_, i) => ({
      名称: 'A' + i, 说明: '…', 难度: '…', 物品名: '',
    })),
    固有角色: [],
    其他契约者: [],
    ...over,
  });

describe('晋升奖励前缀 · 字面值契约', () => {
  it('前缀的字面值被钉死', () => {
    // 其余测试都用常量自身构造载荷, 所以把常量改成别的字符串全仓仍然全绿;
    // 而结算侧 parseRewardText、以及外部按字面量产出的奖励文本会**静默失配**。
    expect(晋升奖励前缀).toBe('【晋升试炼】');
  });
});

describe('晋升试炼 · 第 3 条支线奖励覆盖', () => {
  // ⚠️ 四组奖励都要给全 —— `mapToVariables` 会按 result 的条数逐条取
  // `rewards.隐藏[i]` / `rewards.成就[i]`，给空数组会取到 `undefined` 并在 `composeRewardText` 里抛错。
  const 一条 = { up: 10, exp: 5, rp: 0, quality: '白色' as const, itemType: '消耗品' as const };
  const 假奖励 = {
    主线: { up: 1, exp: 1, rp: 0, quality: '金色' as const, itemType: '装备' as const },
    支线: [0, 1, 2].map(() => ({ ...一条 })),
    隐藏: [0, 1].map(() => ({ ...一条 })),
    成就: [0, 1, 2, 3, 4, 5].map(() => ({ ...一条 })),
  };

  it('晋升试炼=true → 第 3 条支线奖励是晋升前缀, 且不含 UP/EXP 字样', () => {
    const r = 最小结果();
    const v: any = mapToVariables(r, { 队友标签: 'x', 队友标签骰: 1 } as any, 假奖励 as any,
      { 姓名: '刘林', 等级: 20, 阶位: '一阶', CR: 3, 军衔: '列兵', 晋升试炼: true });
    const 三条: any[] = Object.values(v.当前副本任务.支线任务);
    expect(三条[2].奖励.startsWith(晋升奖励前缀)).toBe(true);
    expect(三条[2].奖励).not.toContain('UP');
    expect(三条[2].奖励).not.toContain('EXP');
    expect(三条[2].奖励).toContain('等级上限+20');
  });

  it('覆盖的**恰好**是第 3 条 —— 前两条不得被晋升奖励顶掉', () => {
    // 「恰好是第 3 条」是这个功能的契约本身（prompt 里也写着「且**恰好是第 3 条**（不改条数）」）。
    // 删掉 `下标 === 2 &&` 守卫会让三条奖励全被晋升奖励覆盖, 而只看 [2] 的断言发现不了。
    const r = 最小结果();
    const v: any = mapToVariables(r, { 队友标签: 'x', 队友标签骰: 1 } as any, 假奖励 as any,
      { 姓名: '刘林', 等级: 20, 阶位: '一阶', CR: 3, 军衔: '列兵', 晋升试炼: true });
    const 三条: any[] = Object.values(v.当前副本任务.支线任务);
    expect(三条[0].奖励).not.toContain(晋升奖励前缀);
    expect(三条[1].奖励).not.toContain(晋升奖励前缀);
    expect(三条[0].奖励).toBe('10 UP + 5 EXP + 【白色】消耗品：甲');
  });

  it('面板文本的第 3 条支线奖励同样带前缀（与存档同源, 不给两份打架的事实）', () => {
    // 存档说「【晋升试炼】一阶→二阶…」而复制出去的面板印数值奖励 = 同一次生成给出两份打架的事实
    const r = 最小结果();
    const player = { 姓名: '刘林', 等级: 20, 阶位: '一阶', CR: 3, 军衔: '列兵', 晋升试炼: true };
    const text = assemblePanelText(r, { 队友标签: 'x' } as any, 假奖励 as any, player);
    const 奖励行 = [...text.matchAll(/^奖励: (.*)$/gm)].map(m => m[1]);
    // 顺序: [0] 主线, [1..3] 支线 1~3, [4..5] 隐藏 1~2
    expect(奖励行[3]).toBe(晋升奖励前缀 + 晋升奖励表[0]);
    expect(奖励行[1]).not.toContain(晋升奖励前缀);
    expect(奖励行[2]).not.toContain(晋升奖励前缀);
  });

  it('晋升试炼=false → 第 3 条支线走原 composeRewardText 路径', () => {
    const r = 最小结果();
    const v: any = mapToVariables(r, { 队友标签: 'x', 队友标签骰: 1 } as any, 假奖励 as any,
      { 姓名: '刘林', 等级: 11, 阶位: '一阶', CR: 3, 军衔: '列兵', 晋升试炼: false });
    expect(Object.values(v.当前副本任务.支线任务)[2]).toMatchObject({ 奖励: '10 UP + 5 EXP + 【白色】消耗品：丙' });
  });

  it('四阶玩家的晋升奖励是「完全体形态」那条', () => {
    const r = 最小结果();
    const v: any = mapToVariables(r, { 队友标签: 'x', 队友标签骰: 1 } as any, 假奖励 as any,
      { 姓名: '刘林', 等级: 80, 阶位: '四阶', CR: 9, 军衔: '列兵', 晋升试炼: true });
    const 第三条: any = Object.values(v.当前副本任务.支线任务)[2];
    expect(第三条.奖励).toBe(晋升奖励前缀 + 晋升奖励表[3]);
  });
});

describe('点名缺席者', () => {
  it('点名人出现在其他契约者 → 不算缺席', () => {
    const r = 最小结果({ 事件点名角色: ['塞拉菲娜'], 其他契约者: [{ 真名: '塞拉菲娜', 称号: '无', 等级: 20, 阵营: '教会' }] });
    expect(点名缺席者(r)).toEqual([]);
  });

  it('点名人出现在固有角色 → 也不算缺席', () => {
    const r = 最小结果({ 事件点名角色: ['弗尔弗尔'], 固有角色: [{ 名称: '弗尔弗尔', 位阶: '一阶', 等级: 20 }] });
    expect(点名缺席者(r)).toEqual([]);
  });

  it('两边都没有 → 进缺席名单', () => {
    const r = 最小结果({ 事件点名角色: ['塞拉菲娜', '弗尔弗尔'] });
    expect(点名缺席者(r)).toEqual(['塞拉菲娜', '弗尔弗尔']);
  });

  it('事件点名角色缺省（AI 没回）→ 缺席名单为空, 不误报', () => {
    expect(点名缺席者(最小结果())).toEqual([]);
  });
});

describe('剥离成就前缀（R1b, 移植自 v9）', () => {
  it('剥掉 ★ 与档位名及其分隔符', () => {
    expect(剥离成就前缀('★ 探索级：顺路可完成的环境交互')).toBe('顺路可完成的环境交互');
    expect(剥离成就前缀('【★★★ 破局级】改变局部战局')).toBe('改变局部战局');
    expect(剥离成就前缀('世界天花板 · 逆转世界底层规则')).toBe('逆转世界底层规则');
    expect(剥离成就前缀('⭐⭐ 挑战级｜需特定规划')).toBe('需特定规划');
  });
  it('多重前缀循环剥离', () => {
    expect(剥离成就前缀('★ 探索级 ★ 挑战级：真正的名字')).toBe('真正的名字');
  });
  it('普通文本原样保留', () => {
    expect(剥离成就前缀('顺路可完成的环境交互')).toBe('顺路可完成的环境交互');
    expect(剥离成就前缀('里番向')).toBe('里番向');
    expect(剥离成就前缀('')).toBe('');
  });
});
