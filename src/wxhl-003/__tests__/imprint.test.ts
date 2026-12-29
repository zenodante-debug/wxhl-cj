import { describe, expect, it } from 'vitest';
import {
  IMPRINT_BY_ID,
  IMPRINT_ITEMS,
  blockedImprint,
  identifyImprint,
  imprintConflict,
  imprintGrade,
  makeImprintOrder,
  readImprintSheet,
  tallyImprint,
} from '../imprint/mount';

function makeActorData() {
  return {
    stat_data: {
      系统日志: [] as any[],
      契约者: {
        头部: { 姓名: '测试者', 阶位: '一阶' },
        属性: { 基础: { STR: 5, AGI: 5, CON: 5, PER: 5 }, 属性修正值: { STR: 0, AGI: 0, CON: 0, PER: 0 } },
        装备: {},
        衍生属性: {
          HP_当前: 75,
          HP_最大: 75,
          MP_当前: 20,
          MP_最大: 20,
          耐力_当前: 50,
          耐力_最大: 50,
          防御: 10,
          减伤率: 9,
          闪避值: 10,
          移动距离: 5,
          负重_上限: 40,
          暴击率: 10,
          暴击倍率: 1.5,
          韧性: 10,
        },
        通用技能: {} as Record<string, any>,
        特殊资源: {
          特质: {} as Record<string, any>,
          其他: {} as Record<string, any>,
        },
      },
    },
  };
}

describe('imprint · 回廊刻印目录与结算逻辑', () => {
  it('目录完整载入 672 项（136负面 / 408正面 / 128专长），所有专长均有被动预览', () => {
    expect(IMPRINT_ITEMS.length).toBe(672);
    expect(IMPRINT_ITEMS.filter(x => x.kind === 'negative').length).toBe(136);
    expect(IMPRINT_ITEMS.filter(x => x.kind === 'positive').length).toBe(408);
    const feats = IMPRINT_ITEMS.filter(x => x.kind === 'feat');
    expect(feats.length).toBe(128);
    for (const tier of [1, 2]) expect(feats.filter(f => f.tier === tier)).toHaveLength(64);
    expect(IMPRINT_BY_ID.get('f42')?.effect).toContain('+8%');
    expect(IMPRINT_BY_ID.get('x64')).toMatchObject({ points: -5, advancesFrom: ['灵兽驯养'] });
    expect(IMPRINT_BY_ID.get('x64')?.effect).toContain('效果乘区增伤+10%');
    expect(IMPRINT_BY_ID.get('x31')?.effect).toContain('材料损耗率-15%');
    expect(imprintConflict(IMPRINT_BY_ID.get('x40')!, IMPRINT_BY_ID.get('n22')!)).toBe('互斥');
    expect(feats.every(x => Boolean(x.attr) && Boolean(x.effect))).toBe(true);
  });

  it('新版高点数分档、好感链和互斥关系与捏人目录一致', () => {
    for (const [label, count] of [['异数', 19], ['破格', 22], ['神话', 14]] as const) {
      expect(IMPRINT_ITEMS.filter(row => imprintGrade(row) === label)).toHaveLength(count);
    }
    const beauty = IMPRINT_BY_ID.get('p131')!;
    expect(beauty.points).toBe(-5);
    expect(imprintConflict(beauty, IMPRINT_BY_ID.get('p356')!)).toContain('同链');
    expect(imprintConflict(IMPRINT_BY_ID.get('n132')!, IMPRINT_BY_ID.get('p363')!)).toBe('互斥');
    expect(imprintConflict(IMPRINT_BY_ID.get('n133')!, IMPRINT_BY_ID.get('p366')!)).toBe('互斥');
    expect(imprintConflict(IMPRINT_BY_ID.get('p395')!, IMPRINT_BY_ID.get('p397')!)).toBe('互斥');
    expect(IMPRINT_BY_ID.get('p405')?.group).toBe('第十九维度_经典彩蛋与整活奇谈');
    for (const row of IMPRINT_ITEMS) {
      expect(identifyImprint(row.name)?.id).toBe(row.id);
      for (const id of row.exclusive ?? []) expect(IMPRINT_BY_ID.has(id)).toBe(true);
    }
  });

  it('新增特质按新点价结算，保留条件效果原文', () => {
    const cost = IMPRINT_BY_ID.get('p355')!;
    const gain = IMPRINT_BY_ID.get('n127')!;
    expect(() => makeImprintOrder(makeActorData(), [IMPRINT_BY_ID.get('n126')!, cost])).toThrow('还差 1 点');
    const order = makeImprintOrder(makeActorData(), [gain, cost]);
    const resources = order.next.stat_data.契约者.特殊资源;
    expect(resources.其他.刻印点.当前).toBe(0);
    expect(resources.特质[cost.name].说明).toContain(cost.effect);
  });

  it('identifyImprint 支持前缀/阶位括号归一匹配', () => {
    const p1 = IMPRINT_BY_ID.get('p1')!;
    const f1 = IMPRINT_BY_ID.get('f1')!;
    expect(identifyImprint('【正面特质】' + p1.name)?.id).toBe('p1');
    expect(identifyImprint(f1.name + '（一阶）')?.id).toBe('f1');
  });

  it('imprintConflict 检出同链冲突与禁用专长互斥', () => {
    const p1 = IMPRINT_BY_ID.get('p1')!;
    const p2 = IMPRINT_BY_ID.get('p2')!;
    expect(imprintConflict(p1, p2)).toContain('同链');
    const n10 = IMPRINT_BY_ID.get('n10')!;
    const f29 = IMPRINT_BY_ID.get('f29')!;
    expect(imprintConflict(n10, f29)).toBe('互斥');
  });

  it('readImprintSheet 校验刻印点账本一致性，篡改上限时拒绝写入', () => {
    const data = makeActorData();
    data.stat_data.契约者.特殊资源.其他.刻印点 = {
      来源: '回廊刻印',
      当前: 5,
      上限: 999,
      已结算负面: ['n1'],
    };
    expect(() => readImprintSheet(data)).toThrow(/不符/);
  });

  it('blockedImprint 正确拦截点数不足与通用技能 8 槽上限', () => {
    const data = makeActorData();
    const sheet = readImprintSheet(data);
    const p1 = IMPRINT_BY_ID.get('p1')!;
    expect(blockedImprint(sheet, [], p1)).toContain('还差');

    for (let i = 0; i < 8; i++) data.stat_data.契约者.通用技能['已有技能' + i] = {};
    const fullSheet = readImprintSheet(data);
    const n6 = IMPRINT_BY_ID.get('n6')!;
    const f1 = IMPRINT_BY_ID.get('f1')!;
    expect(blockedImprint(fullSheet, [n6], f1)).toBe('通用技能槽已满');
  });

  it('makeImprintOrder 结算负面+正面+专长并同步更新刻印点与衍生属性', () => {
    const data = makeActorData();
    const n18 = IMPRINT_BY_ID.get('n18')!;
    const n20 = IMPRINT_BY_ID.get('n20')!;
    const p1 = IMPRINT_BY_ID.get('p1')!;
    const f1 = IMPRINT_BY_ID.get('f1')!;
    const chosen = [n18, n20, p1, f1];
    const sheet = readImprintSheet(data);
    const tally = tallyImprint(sheet, chosen);
    expect(tally.left).toBeGreaterThanOrEqual(0);

    const order = makeImprintOrder(data, chosen);
    const nextActor = order.next.stat_data.契约者;
    expect(nextActor.特殊资源.特质[n18.name]).toBeDefined();
    expect(nextActor.特殊资源.特质[p1.name]).toBeDefined();
    expect(nextActor.通用技能[f1.name]?.来源).toBe('回廊刻印');
    expect(nextActor.特殊资源.其他.刻印点.当前).toBe(tally.left);
    expect(nextActor.特殊资源.其他.刻印点.上限).toBe(tally.earned);
    expect(nextActor.特殊资源.其他.刻印点.已结算负面).toEqual([n18.id, n20.id]);
    // p1 使负重_上限 +25%（40 -> 50）
    expect(nextActor.衍生属性.负重_上限).toBe(50);
    expect(nextActor.衍生属性.负重额外加成).toBe(10);
    // n18 使 HP_最大 -25%（05 口径：绝对值向下取整后恢复符号 -floor(75×25/100)=-18 → 75-18=57）
    expect(nextActor.衍生属性.HP_最大).toBe(57);
    expect(nextActor.衍生属性.HP_当前).toBe(57);
  });

  it('主 CON 职业契约者刻印百分比按裸基数折算并重算主 CON 倍率', () => {
    const data = makeActorData() as any;
    data.stat_data.契约者.头部.阶位 = '二阶';
    data.stat_data.契约者.职业 = { 名称: '盾卫', 主属性加成: { 属性: 'CON', 值: 5 } };
    data.stat_data.契约者.属性.属性修正值.CON = 10;
    // 裸基数 (10+5)*15 = 225, 二阶主CON ×1.20 = 270
    data.stat_data.契约者.衍生属性.HP_最大 = 270;
    data.stat_data.契约者.衍生属性.HP_当前 = 270;
    const n18 = IMPRINT_BY_ID.get('n18')!; // HP -25%
    const order = makeImprintOrder(data, [n18]);
    const next = order.next.stat_data.契约者;
    // diff = -floor(225 * 25 / 100) = -56; (225 - 56) = 169; floor(169 * 12 / 10) = 202
    expect(next.衍生属性.HP额外加成).toBe(-56);
    expect(next.衍生属性.HP_最大).toBe(202);
    expect(next.衍生属性.HP_当前).toBe(202);
  });
});
