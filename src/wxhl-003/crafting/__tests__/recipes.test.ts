import { describe, expect, it } from 'vitest';
import {
  BLUEPRINT_PREFIX,
  BlueprintDataSchema,
  blueprintItemName,
  isBlueprintName,
  启发式归类,
  配方Schema,
  STANDARD_GOODS_RECIPES,
  TEMPLATE_RECIPES,
  道具基准价,
} from '../recipes';

describe('启发式归类 · 材料分类词典', () => {
  it('怪物素材/草药/金属/火药', () => {
    expect(启发式归类('深渊魔狼王的牙')).toBe('怪物素材');
    expect(启发式归类('月光草')).toBe('草药');
    expect(启发式归类('精铁')).toBe('金属');
    expect(启发式归类('振金')).toBe('金属');
    expect(启发式归类('秘制火药')).toBe('火药');
  });
  it('无法归类返回未分类', () => {
    expect(启发式归类('？？？')).toBe('未分类');
  });
});

describe('内置配方合法性', () => {
  it('模板配方全部通过配方Schema', () => {
    for (const r of TEMPLATE_RECIPES) expect(() => 配方Schema.parse(r)).not.toThrow();
  });
  it('标准道具配方全部通过配方Schema', () => {
    for (const r of STANDARD_GOODS_RECIPES) expect(() => 配方Schema.parse(r)).not.toThrow();
  });
  it('行业覆盖：模板管锻造/裁缝，标准管炼金/工程/烹饪', () => {
    expect(new Set(TEMPLATE_RECIPES.map(r => r.行业))).toEqual(new Set(['锻造', '裁缝']));
    expect(new Set(STANDARD_GOODS_RECIPES.map(r => r.行业))).toEqual(new Set(['炼金', '工程', '烹饪']));
  });
  it('基础配方只有白/绿品质，且无银色', () => {
    for (const r of [...TEMPLATE_RECIPES, ...STANDARD_GOODS_RECIPES]) {
      expect(['白色', '绿色']).toContain(r.品质);
    }
  });
  it('绿色配方要求基础技能 Lv.3，白色 Lv.1', () => {
    for (const r of [...TEMPLATE_RECIPES, ...STANDARD_GOODS_RECIPES]) {
      expect(r.技能要求.分类).toBe('基础');
      expect(r.技能要求.等级).toBe(r.品质 === '白色' ? 1 : 3);
    }
  });
  it('标准道具配方均带结构化数值，可算出正的一阶基准价', () => {
    for (const r of STANDARD_GOODS_RECIPES) {
      expect(r.成品类型, r.名称).toBe('道具');
      expect(道具基准价(r.道具类型, r.道具固定值), r.名称).toBeGreaterThan(0);
    }
  });
});

describe('图纸数据与命名', () => {
  it('图纸物品名前缀', () => {
    expect(blueprintItemName('狼王牙刃')).toBe('图纸·狼王牙刃');
    expect(isBlueprintName('图纸·狼王牙刃')).toBe(true);
    expect(isBlueprintName('精铁')).toBe(false);
    expect(BLUEPRINT_PREFIX).toBe('图纸·');
  });
  it('图纸数据承载完整配方并通过校验', () => {
    const data = BlueprintDataSchema.parse({
      配方: {
        名称: '狼王牙刃', 来源: '图纸', 行业: '锻造', 成品类型: '装备', 装备子类: '武器',
        品质: '金色', 阶位: 3, 装备基础: '短剑',
        材料: [{ 类别: '怪物素材', 数量: 1, 核心: true }, { 类别: '金属', 数量: 2, 核心: false }],
        技能要求: { 分类: '高级', 等级: 1 },
        效果: [{ 类型: '触发', 描述: '撕咬：攻击附加流血', 伤害百分比: 10, 触发条件: '命中时', 消耗: '每场3次' }],
      },
      制作者: 'AI',
    });
    expect(data.配方.品质).toBe('金色');
    expect(data.配方.效果[0].类型).toBe('触发');
    expect(data.补全).toBe(false);
    expect(data.版本).toBe(1);
  });
  it('金色配方可含效果，白色配方效果为空', () => {
    expect(配方Schema.parse({ ...TEMPLATE_RECIPES[0] }).效果).toEqual([]);
  });
});

describe('v2.1 数据模型修订', () => {
  it('成品类型枚举为 装备/道具，不含 消耗品', () => {
    const 道具配方 = STANDARD_GOODS_RECIPES[0];
    expect(道具配方.成品类型).toBe('道具');
    expect(配方Schema.parse({ ...道具配方 }).成品类型).toBe('道具');
    expect(() => 配方Schema.parse({ ...道具配方, 成品类型: '消耗品' })).toThrow();
  });
  it('标准道具配方带结构化数值，且与旧 GOODS_BASE 取值一致', () => {
    const 治疗 = STANDARD_GOODS_RECIPES.find(r => r.名称 === '基础治疗药剂')!;
    expect(治疗.道具类型).toBe('恢复HP');
    expect(治疗.道具固定值).toBe(20);
    expect(治疗.关联属性).toBe('PER');
  });
  it('配方可承载多个核心材料', () => {
    const r = 配方Schema.parse({
      名称: 'x', 来源: '自定义', 行业: '锻造', 成品类型: '装备', 品质: '蓝色',
      材料: [
        { 类别: '金属', 数量: 1, 核心: true },
        { 类别: '怪物素材', 数量: 1, 核心: true },
        { 类别: '任意', 数量: 2, 核心: false },
      ],
      技能要求: { 分类: '基础', 等级: 3 },
    });
    expect(r.材料.filter(m => m.核心).length).toBe(2);
  });
  it('道具基准价随类型与固定值变化', () => {
    expect(道具基准价('恢复HP', 40)).toBeGreaterThan(道具基准价('恢复HP', 20));
    expect(道具基准价('状态', 0)).toBeGreaterThan(0);
  });
  it('参照模板与设计要求默认空串', () => {
    expect(TEMPLATE_RECIPES[0].参照模板).toBe('');
    expect(TEMPLATE_RECIPES[0].设计要求).toBe('');
  });
});
