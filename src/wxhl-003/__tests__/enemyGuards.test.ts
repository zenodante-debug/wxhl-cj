import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EnemyGenRequestSchema,
  applyEmptySlotRepair,
  assertRawAttributes,
  normalizeEnemyEquipment,
  planEmptySlotRepair,
  prepareEnemyResponse,
  计算成长裸值,
} from '../enemyRules';
import { 成长定级 } from '../crTable';

// 空槽的标准形状（与主卡 装备槽Schema 的 prefault 值一致）
const 空槽 = () => ({
  名称: '无', 类型: '无', 品质: '无', 阶位: '无', 穿戴门槛: '无', 强化等级: 0,
  伤害骰: '无', 倍率: 0, 主属性: '无', 副属性: '无', 主属性加成: 0, 副属性加成: 0,
  装备防御: 0, 装备闪避: 0, 负重: 0, 效果: {}, 描述: '无', 数量: 1,
});

const 槽序 = ['头部', '躯干', '手部', '下装', '饰品', '主武器', '副武器'] as const;

/** 七槽全空装备 */
const 空装备 = () => Object.fromEntries(槽序.map(s => [s, 空槽()]));

/** 造一个按 05 成长公式生成裸基础属性的敌人 */
function 造敌人(
  类型: '杂兵' | '精英' | 'BOSS' = '杂兵',
  阶位 = '一阶',
  等级 = 5,
  构筑 = 'STR_CON 重装堡垒',
  增幅 = 0,
) {
  const 属性基础 = 计算成长裸值(类型, 等级, 构筑, 增幅) ?? { STR: 10, AGI: 5, CON: 8, PER: 5 };
  return {
    名称: '测试' + 类型,
    类型,
    构筑,
    等级,
    阶位,
    属性基础,
    属性自定义加成: { STR: 0, AGI: 0, CON: 0, PER: 0 },
    装备: 空装备(),
  };
}

describe('EnemyGenRequestSchema（发给 AI 的生成约束）', () => {
  it('四维自定义加成在 JSON Schema 中硬性 const 0', () => {
    const json = z.toJSONSchema(EnemyGenRequestSchema, { io: 'input' }) as any;
    const 加成 = json.properties.敌人.items.properties.属性自定义加成.properties;
    for (const 维 of ['STR', 'AGI', 'CON', 'PER']) {
      expect(加成[维].const).toBe(0);
    }
  });

  it('装备必须是完整七槽对象：缺槽直接被拒', () => {
    const 敌 = 造敌人();
    const 缺槽 = { ...敌, 装备: { 头部: 空槽() } };
    expect(() => EnemyGenRequestSchema.parse({ 敌人: [缺槽, 敌, 敌] })).toThrow();
    expect(() => EnemyGenRequestSchema.parse({ 敌人: [敌, 敌, 敌] })).not.toThrow();
  });

  it('非空槽必须是完整字段对象：缺字段直接被拒', () => {
    const 敌 = 造敌人();
    const 残槽 = { ...敌, 装备: { ...空装备(), 主武器: { 名称: '断剑' } } };
    expect(() => EnemyGenRequestSchema.parse({ 敌人: [残槽, 敌, 敌] })).toThrow();
  });
});

describe('normalizeEnemyEquipment（生成阶段的七槽归一）', () => {
  it('缺省装备 → 七槽标准空对象', () => {
    expect(normalizeEnemyEquipment(undefined)).toEqual(空装备());
  });

  it('槽为 undefined / 文本「无」/ 空对象 → 标准空对象', () => {
    const 装 = normalizeEnemyEquipment({ 头部: '无', 躯干: {}, 手部: undefined }) as any;
    expect(装.头部).toEqual(空槽());
    expect(装.躯干).toEqual(空槽());
    expect(装.手部).toEqual(空槽());
  });

  it('名称为「无」但夹带非空数据 → 拒绝并且不静默清空', () => {
    const 脏槽 = { ...空槽(), 装备防御: 5 };
    expect(() => normalizeEnemyEquipment({ 头部: 脏槽 })).toThrow(/名称为“无”但仍有非空装备数据/);
    const 脏效果 = { ...空槽(), 效果: { 增幅: '伤害+3' } };
    expect(() => normalizeEnemyEquipment({ 躯干: 脏效果 })).toThrow(/名称为“无”但仍有非空装备数据/);
  });

  it('槽不是对象（数字/数组） → 拒绝', () => {
    expect(() => normalizeEnemyEquipment({ 头部: 5 })).toThrow(/必须是完整装备对象/);
    expect(() => normalizeEnemyEquipment({ 头部: [] })).toThrow(/必须是完整装备对象/);
  });

  it('整体装备是文本 / null / 数组 → 拒绝', () => {
    expect(() => normalizeEnemyEquipment('无')).toThrow(/必须是七槽装备对象/);
    expect(() => normalizeEnemyEquipment(null)).toThrow(/必须是七槽装备对象/);
    expect(() => normalizeEnemyEquipment([])).toThrow(/必须是七槽装备对象/);
  });

  it('非空槽原样保留（含未声明的额外字段），不剥离、不补值', () => {
    const 武器 = {
      ...空槽(), 名称: '骨刃', 类型: '武器', 品质: '蓝色', 阶位: '一阶',
      伤害骰: '1d6', 倍率: 1.2, 主属性: 'STR', 装备防御: 3, 描述: '锈蚀的骨刃',
      效果: { 增幅: '造成STR修正×0.3的伤害' }, 自定义扩展: '保留我',
    };
    const 装 = normalizeEnemyEquipment({ 主武器: 武器 }) as any;
    expect(装.主武器).toEqual(武器);
    expect(装.主武器).not.toBe(武器); // 返回深拷贝, 不共享引用
  });

  it('缺少数值/文本字段的装备 → 按主卡 prefault 补齐并通过（DS 常漏写 数量/强化等级/穿戴门槛）', () => {
    const 残 = {
      名称: '残响匕首', 类型: '武器', 品质: '蓝色', 阶位: '二阶', 伤害骰: '1d6', 倍率: 1.2,
      主属性: 'AGI', 效果: {}, 描述: '一把薄刃',
      // 缺: 穿戴门槛 / 强化等级 / 副属性 / 主属性加成 / 副属性加成 / 装备防御 / 装备闪避 / 负重 / 数量
    };
    const 装 = normalizeEnemyEquipment({ 主武器: 残 }) as any;
    expect(装.主武器.数量).toBe(1);
    expect(装.主武器.强化等级).toBe(0);
    expect(装.主武器.穿戴门槛).toBe('无');
  });

  it('名称缺失但带数据 → 补齐后视为「无」带数据, 响亮拒绝', () => {
    const 无名 = { 类型: '武器', 品质: '蓝色', 阶位: '二阶', 伤害骰: '1d6' };
    expect(() => normalizeEnemyEquipment({ 主武器: 无名 })).toThrow(/名称为“无”但仍有非空装备数据/);
  });

  it('字段类型错误仍拒绝（补齐不改变已有值）', () => {
    const 坏 = { 名称: '匕首', 类型: '武器', 品质: '蓝色', 阶位: '二阶', 数量: 'abc' };
    expect(() => normalizeEnemyEquipment({ 主武器: 坏 })).toThrow(/数量/);
  });

  it('错误信息带角色名与槽位名', () => {
    expect(() => normalizeEnemyEquipment({ 头部: 5 }, '腐化游民')).toThrow(/腐化游民 → 装备 → 头部/);
  });
});

describe('assertRawAttributes（05 裸基础属性写入前校验）', () => {
  it('合法 05 裸值通过（含 CR 增幅档），且对象不被改写', () => {
    const 敌 = 造敌人('杂兵', '一阶', 5, 'STR_CON 重装堡垒', 0);
    const 快照 = JSON.parse(JSON.stringify(敌));
    expect(() => assertRawAttributes(敌)).not.toThrow();
    expect(敌).toEqual(快照);
    for (const 增幅 of [0, 10, 20, 25, 30]) {
      const 增幅敌 = 造敌人('BOSS', '二阶', 30, 'AGI_AGI 神速暗影', 增幅);
      expect(() => assertRawAttributes(增幅敌)).not.toThrow();
      expect(() => assertRawAttributes(增幅敌, 增幅)).not.toThrow();
    }
  });

  it('把装备加成提前塞进基础值 → 拦截且不改写原对象', () => {
    const 敌 = 造敌人('杂兵', '一阶', 5);
    const 快照 = JSON.parse(JSON.stringify(敌));
    敌.属性基础.STR += 10;
    expect(() => assertRawAttributes(敌)).toThrow(/05 等级成长公式期望/);
    expect(敌.属性基础.STR).toBe(快照.属性基础.STR + 10); // 不猜测扣减
  });

  it('把修正值（×(阶位系数)）当作基础四维 → 拦截', () => {
    const 敌 = 造敌人('精英', '三阶', 50);
    for (const k of ['STR', 'AGI', 'CON', 'PER'] as const) 敌.属性基础[k] = (敌.属性基础[k] - 5) * 4;
    expect(() => assertRawAttributes(敌)).toThrow(/05 等级成长公式期望/);
  });

  it('缺少构筑主副属性配对 → 拦截', () => {
    const 敌 = { ...造敌人('杂兵', '一阶', 5), 构筑: '狂暴冲锋' };
    expect(() => assertRawAttributes(敌)).toThrow(/主副属性配对/);
  });

  it('夹带前端计算字段 → 逐个明确拒绝', () => {
    for (const 键 of ['属性', '属性加成', '实际属性', '属性修正值', '修正值', 'HP_最大', 'MP_最大', '耐力_最大', '防御', '闪避值', '移动距离', '负重_上限', 'HP_当前', 'MP_当前', '耐力_当前']) {
      const 敌: any = 造敌人();
      敌[键] = 99;
      expect(() => assertRawAttributes(敌)).toThrow(new RegExp('出现前端计算字段“' + 键 + '”'));
    }
  });

  it('属性基础夹带额外键（如 STR修正） → 拒绝，不被 schema 静默丢弃', () => {
    const 敌: any = 造敌人();
    敌.属性基础.STR修正 = 20;
    expect(() => assertRawAttributes(敌)).toThrow(/属性基础只能包含四个裸值/);
  });

  it('属性自定义加成必须为 0（非对象也拒绝）', () => {
    const 非零 = { ...造敌人(), 属性自定义加成: { STR: 5, AGI: 0, CON: 0, PER: 0 } };
    expect(() => assertRawAttributes(非零)).toThrow(/属性自定义加成必须为 0/);
    const 非对象 = { ...造敌人(), 属性自定义加成: 'STR+5' };
    expect(() => assertRawAttributes(非对象)).toThrow(/属性自定义加成必须为 0/);
  });

  it('缺 属性基础 / 非对象 → 拒绝', () => {
    const { 属性基础: _, ...无基础 } = 造敌人();
    expect(() => assertRawAttributes(无基础)).toThrow(/属性基础/);
    expect(() => assertRawAttributes({ ...造敌人(), 属性基础: 'STR12' })).toThrow(/属性基础/);
  });

  it('阶位不可识别且预算可算 → 拒绝（不能默默跳过预算）', () => {
    expect(() => assertRawAttributes({ ...造敌人(), 阶位: '无' })).toThrow(/无法识别阶位/);
    expect(() => assertRawAttributes({ ...造敌人(), 阶位: '六阶' })).toThrow(/无法识别阶位/);
  });

  it('错误信息带角色名', () => {
    const 敌 = { ...造敌人(), 名称: '腐化游民', 属性基础: { STR: 999, AGI: 0, CON: 0, PER: 0 } };
    expect(() => assertRawAttributes(敌)).toThrow(/腐化游民 → 裸基础属性/);
  });
});

describe('prepareEnemyResponse（敌人生成结果预检）', () => {
  it('合法结果：装备被归一为完整七槽，其余字段原样保留', () => {
    const 敌 = 造敌人();
    const 结果 = prepareEnemyResponse({ 敌人: [敌, 敌, 敌] }) as any;
    expect(结果.敌人).toHaveLength(3);
    expect(结果.敌人[0].装备.头部).toEqual(空槽());
    expect(结果.敌人[0].属性基础).toEqual(敌.属性基础);
  });

  it('缺少「敌人」数组 → 拒绝', () => {
    expect(() => prepareEnemyResponse({})).toThrow(/缺少“敌人”数组/);
    expect(() => prepareEnemyResponse({ 敌人: {} })).toThrow(/缺少“敌人”数组/);
  });

  it('任一敌人含前端计算字段 → 整批拒绝', () => {
    const 第二只: any = 造敌人();
    第二只.HP_最大 = 500;
    expect(() => prepareEnemyResponse({ 敌人: [造敌人(), 第二只, 造敌人()] })).toThrow(/HP_最大/);
  });

  it('任一敌人装备赃数据 → 整批拒绝', () => {
    const 第二只: any = 造敌人();
    第二只.装备.头部 = { ...空槽(), 装备防御: 5 };
    expect(() => prepareEnemyResponse({ 敌人: [造敌人(), 第二只, 造敌人()] })).toThrow(/名称为“无”/);
  });

  it('传入 成长定级 计划时：自动锁定等级、阶位与 05 成长裸值', () => {
    const 计划 = 成长定级(null, { 等级: 20, 阶位: '一阶', CR: 4.5 }, []);
    const 杂 = { ...造敌人('杂兵', '一阶', 1), 属性基础: { STR: 99, AGI: 99, CON: 99, PER: 99 } };
    const 精 = { ...造敌人('精英', '一阶', 1), 构筑: 'AGI_STR 游击猎手' };
    const 王 = { ...造敌人('BOSS', '一阶', 1), 构筑: 'PER_PER 奥源主宰' };
    const 结果 = prepareEnemyResponse({ 敌人: [杂, 精, 王] }, 计划) as any;
    expect(结果.敌人[0].等级).toBe(计划.杂兵);
    expect(结果.敌人[0].属性基础).toEqual(计算成长裸值('杂兵', 计划.杂兵, 杂.构筑, 计划.增幅));
    expect(结果.敌人[2].等级).toBe(计划.BOSS);
    expect(结果.敌人[2].阶位).toBe('一阶');
    expect(结果.敌人[2].属性基础).toEqual(计算成长裸值('BOSS', 计划.BOSS, 王.构筑, 计划.增幅));
  });
});

describe('planEmptySlotRepair / applyEmptySlotRepair（旧存档空槽修复）', () => {
  const 快照 = () => ({
    stat_data: {
      契约者: {
        副本角色: {
          腐化游民: {
            装备: {
              头部: '无',
              主武器: { ...空槽(), 名称: '骨刃' },
              副武器: undefined,
            },
            衍生属性: { HP_当前: 3 },
          },
          无装备的: { 属性: {} },
        },
      },
    },
  });

  it('只把文本「无」的槽列为修改；合法对象、缺失容器不动', () => {
    const changes = planEmptySlotRepair(快照());
    expect(changes).toEqual([{ name: '腐化游民', slot: '头部', before: '无', after: 空槽() }]);
  });

  it('没有副本角色容器 → 空计划（不抛）', () => {
    expect(planEmptySlotRepair({ stat_data: { 契约者: {} } })).toEqual([]);
    expect(planEmptySlotRepair(undefined)).toEqual([]);
  });

  it('容器或实体或装备格式异常 → 拒绝修复', () => {
    expect(() => planEmptySlotRepair({ stat_data: { 契约者: { 副本角色: '坏' } } })).toThrow(/容器格式异常/);
    expect(() => planEmptySlotRepair({ stat_data: { 契约者: { 副本角色: { A: '坏' } } } })).toThrow(/不是对象/);
    expect(() => planEmptySlotRepair({ stat_data: { 契约者: { 副本角色: { A: { 装备: '坏' } } } } })).toThrow(/不是对象/);
  });

  it('槽里是其他格式问题（非「无」文本） → 拒绝并指出原因，不擅自清空', () => {
    const 坏 = { stat_data: { 契约者: { 副本角色: { A: { 装备: { 头部: 42 } } } } } };
    expect(() => planEmptySlotRepair(坏)).toThrow(/存在其他格式问题/);
  });

  it('apply 只替换计划内的槽，保留 HP 和其他字段，且不改原快照', () => {
    const 原 = 快照();
    const 原副本 = JSON.parse(JSON.stringify(原));
    const next = applyEmptySlotRepair(原, planEmptySlotRepair(原)) as any;
    expect(next.stat_data.契约者.副本角色.腐化游民.装备.头部).toEqual(空槽());
    expect(next.stat_data.契约者.副本角色.腐化游民.装备.主武器.名称).toBe('骨刃');
    expect(next.stat_data.契约者.副本角色.腐化游民.衍生属性.HP_当前).toBe(3);
    expect(原).toEqual(原副本); // 原快照未被改写
    // 修复后重扫应为空（幂等）
    expect(planEmptySlotRepair(next)).toEqual([]);
  });

  it('apply 前数据已变化 → 拒绝（防止写错已变更的存档）', () => {
    const 原 = 快照();
    const changes = planEmptySlotRepair(原);
    const 变了 = 快照();
    (变了.stat_data.契约者.副本角色.腐化游民.装备 as any).头部 = '有人改过';
    expect(() => applyEmptySlotRepair(变了, changes)).toThrow(/已改变/);
  });
});

describe('store 接线（两条写入入口都过裸值校验）', () => {
  it('敌人生成交给 AI 的是收紧的请求侧 schema', () => {
    const 源码 = readFileSync(resolve(__dirname, '../store.ts'), 'utf8');
    const 生成段 = 源码.slice(源码.indexOf('async function generateEnemies'));
    expect(生成段.slice(0, 生成段.indexOf('const parsed'))).toContain('EnemyGenRequestSchema');
  });

  it('generateEnemies 与 writeEnemies 都走 05 校验与世界敌意写入', () => {
    const 源码 = readFileSync(resolve(__dirname, '../store.ts'), 'utf8');
    expect(源码).toContain('prepareEnemyResponse(extractJSON(raw), 成长锚定)'); // 生成入口
    const 写入段 = 源码.slice(源码.indexOf('async function writeEnemies'));
    expect(写入段).toContain('assertRawAttributes(slot.数据)'); // 批量写入入口
    expect(写入段).toContain('应用世界敌意到敌人变量');
  });
});
