import { describe, expect, it } from 'vitest';
import { prepareSpecialResources } from '../statusbar/specialResources';

describe('prepareSpecialResources · 概念吞噬平铺与兼容投影', () => {
  it('普通存档无概念吞噬数据时原样返回源对象引用', () => {
    const res = { 灵气: { 当前: 10, 上限: 100 } };
    const out = prepareSpecialResources(res, { 剑术: { 等级: 2 } });
    expect(out).toBe(res);
  });

  it('拍平 特殊资源.概念吞噬 中的嵌套对象与数组', () => {
    const res = {
      概念吞噬: {
        当前: 1,
        上限: 8,
        虚无之刃: {
          阶段: { 一段: '切割', 二段: '湮灭' },
          标签: ['斩击', '概念'],
        },
      },
    };
    const out = prepareSpecialResources(res, {});
    expect(out.概念吞噬.虚无之刃.阶段).toBe('【一段】切割；【二段】湮灭');
    expect(out.概念吞噬.虚无之刃.标签).toBe('斩击；概念');
  });

  it('兼容旧版 特殊资源.天赋.概念吞噬槽 并投影误写进 通用技能 的条目', () => {
    const res = {
      天赋: {
        概念吞噬槽: { 当前: 0, 上限: 6, 单位: '槽', 说明: '吞噬概念能力' },
      },
    };
    const skills = {
      '【概念吞噬】引力折射': {
        阶位: '二阶',
        等级: 1,
        来源: '副本掉落',
        效果: '偏转弹道',
      },
      普通技能: { 效果: '不该被投影' },
    };
    const out = prepareSpecialResources(res, skills);
    expect(out.天赋).toBeUndefined();
    expect(out.概念吞噬.上限).toBe(6);
    expect(out.概念吞噬.当前).toBe(1);
    expect(out.概念吞噬.规则说明).toEqual({ 说明: '吞噬概念能力' });
    expect(out.概念吞噬.引力折射.效果).toBe('偏转弹道');
    expect(out.概念吞噬.普通技能).toBeUndefined();
  });
});
