import { describe, expect, it } from 'vitest';
import { checkEquipThreshold, targetPathToSegments } from '../statusbar/equipThreshold';

function makeEntity(base: Record<string, number>, actual: Record<string, number>) {
  return {
    属性: {
      基础: base,
      实际: actual,
    },
  };
}

describe('equipThreshold · 装备双轨穿戴门槛校验', () => {
  it('双轨校验：主属性核裸基础、副属性核实际值（支持显式「基础/实际」标注）', () => {
    const entity = makeEntity(
      { STR: 15, AGI: 42, CON: 10, PER: 12 },
      { STR: 25, AGI: 55, CON: 18, PER: 26 },
    );
    // AGI 基础 42 < 43 应拦截（不得因为字符串里有「实际」就拿实际值 55 放行主属性）
    expect(checkEquipThreshold(entity, { 穿戴门槛: 'AGI基础≥43 / PER实际≥26' })).toEqual([
      'AGI≥43（当前基础42）',
    ]);
    // AGI 基础 43 达标、PER 实际 26 达标 -> 放行
    entity.属性.基础.AGI = 43;
    expect(checkEquipThreshold(entity, { 穿戴门槛: 'AGI基础≥43 / PER实际≥26' })).toEqual([]);
  });

  it('无显式前后缀时：第1项核裸基础，第2项核实际值（支持中英文属性名）', () => {
    const entity = makeEntity(
      { STR: 16, AGI: 8, CON: 10, PER: 10 },
      { STR: 22, AGI: 14, CON: 15, PER: 12 },
    );
    expect(checkEquipThreshold(entity, { 穿戴门槛: '力量≥16 / 敏捷≥14' })).toEqual([]);
    expect(checkEquipThreshold(entity, { 穿戴门槛: 'STR≥18 / AGI≥15' })).toEqual([
      'STR≥18（当前基础16）',
      'AGI≥15（当前实际14）',
    ]);
  });

  it('特例免检：灵魂绑定 / 免门槛 / 无视门槛 / 伴生 / 压阶 / 无门槛 / 不限 均直接放行', () => {
    const weak = makeEntity({ STR: 5, AGI: 5, CON: 5, PER: 5 }, { STR: 5, AGI: 5, CON: 5, PER: 5 });
    expect(checkEquipThreshold(weak, { 穿戴门槛: 'STR≥65 / CON≥39', 描述: '已铭刻【灵魂绑定】' })).toEqual([]);
    expect(checkEquipThreshold(weak, { 穿戴门槛: 'STR≥65', 效果: { 特性: '伴生武器无视门槛' } })).toEqual([]);
    expect(checkEquipThreshold(weak, { 穿戴门槛: 'STR≥65（压阶）' })).toEqual([]);
    expect(checkEquipThreshold(weak, { 穿戴门槛: '无门槛' })).toEqual([]);
    expect(checkEquipThreshold(weak, { 穿戴门槛: '无' })).toEqual([]);
    expect(checkEquipThreshold(weak, { 穿戴门槛: '二阶' })).toEqual([]);
  });

  it('未写入「属性.实际」时回退为 基础 + 属性修正值', () => {
    const entity = {
      属性: {
        基础: { STR: 20, PER: 8 },
        属性修正值: { STR: 5, PER: 6 },
      },
    };
    expect(checkEquipThreshold(entity, { 穿戴门槛: 'STR≥20 / PER≥14' })).toEqual([]);
    expect(checkEquipThreshold(entity, { 穿戴门槛: 'STR≥20 / PER≥15' })).toEqual([
      'PER≥15（当前实际14）',
    ]);
  });

  it('targetPathToSegments 正确保留含点号的队友姓名', () => {
    expect(targetPathToSegments('契约者')).toEqual(['契约者']);
    expect(targetPathToSegments('小队成员.Dr.K')).toEqual(['小队成员', 'Dr.K']);
  });
});
