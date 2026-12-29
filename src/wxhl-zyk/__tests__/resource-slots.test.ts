import { describe, expect, test } from 'vitest';
import {
  extractAttrGates,
  extractPrerequisites,
  parseAttrGates,
  parseCarrier,
  parseAttrDirection,
  parseInitialForm,
} from '../resource';
import { buildEntries } from '../worldbook';

const BLOODLINE_CONTENT = `### 载体拆分
| 载体 | 说明 |
| --- | --- |
| 血统 | 表格里的垃圾载体 |

## 元数据
  原名: 鬼剑士
  载体: 血统
  品质序列: 白 → 蓝 → 金 → 紫 → 银
  阶位序列: 一阶 → 五阶
  获取: 副本内觉醒

## 阶位表
| 阶位 | 品质 |
| --- | --- |
| 一阶 | 白 |`;

const ITEM_CONTENT = `## 元数据
  原名: 高斯手枪
  载体: 装备（主武器/副武器，手枪）
  品质: 白
  阶位: 一阶
  穿戴门槛: STR≥8，AGI≥8
  描述: 制式手枪`;

const TIER_GATE_CONTENT = `## 元数据
  原名: 示现流
  载体: 副本职业 / 道途
  阶位序列: 一阶 → 四阶

## 阶位表
| 阶位 | 属性要求 | 效果 |
| --- | --- | --- |
| 一阶 | STR >= 12 | 壹式 |
| 二阶 | STR >= 30 | 贰式 |`;

describe('parseCarrier', () => {
  test('提取元数据块内的载体字段', () => {
    expect(parseCarrier(BLOODLINE_CONTENT)).toBe('血统');
    expect(parseCarrier(ITEM_CONTENT)).toBe('装备（主武器/副武器，手枪）');
  });

  test('元数据块无载体时返回空串，不被正文载体拆分表格污染', () => {
    const polluted = `### 载体拆分
| 载体 | 说明 |
| --- | --- |
| 血统 | 垃圾 |

## 元数据
  原名: 某条目
  品质序列: 白`;
    expect(parseCarrier(polluted)).toBe('');
  });
});

describe('parseInitialForm', () => {
  test('品质序列/阶位序列取第一段', () => {
    expect(parseInitialForm(BLOODLINE_CONTENT)).toEqual({ quality: '白', tier: '一阶' });
  });

  test('装备单值品质/阶位字段', () => {
    expect(parseInitialForm(ITEM_CONTENT)).toEqual({ quality: '白', tier: '一阶' });
  });

  test('蓝起始装备', () => {
    const blue = ITEM_CONTENT.replace('品质: 白', '品质: 蓝');
    expect(parseInitialForm(blue)).toEqual({ quality: '蓝', tier: '一阶' });
  });

  test('都没有时返回空串对', () => {
    expect(parseInitialForm('## 元数据\n  原名: 无')).toEqual({ quality: '', tier: '' });
  });
});

describe('extractPrerequisites', () => {
  test('提取含前置的行并剔除无前置行', () => {
    const content = `## 元数据
  获取: 直接获取，无前置

## 效果
  前置：静默之舞。启动后持续生效。
  普通描述行`;
    expect(extractPrerequisites(content)).toEqual(['前置：静默之舞。启动后持续生效。']);
  });

  test('去重且截断到 80 字', () => {
    const long = `前置：${'很长的前置描述'.repeat(20)}`;
    const content = `${long}\n${long}`;
    const result = extractPrerequisites(content);
    expect(result).toHaveLength(1);
    expect(result[0].length).toBeLessThanOrEqual(80);
  });
});

describe('parseAttrGates', () => {
  test('解析全角逗号分隔的门槛', () => {
    expect(parseAttrGates('STR≥8，AGI≥8')).toEqual({ STR: 8, AGI: 8 });
  });

  test('解析 >= 形式', () => {
    expect(parseAttrGates('STR >= 50')).toEqual({ STR: 50 });
  });
});

describe('extractAttrGates', () => {
  test('优先取元数据块的穿戴门槛', () => {
    const { gates, source } = extractAttrGates(ITEM_CONTENT);
    expect(gates).toEqual({ STR: 8, AGI: 8 });
    expect(source).toContain('STR≥8');
  });

  test('元数据无门槛时取阶位表首个数据行', () => {
    const { gates, source } = extractAttrGates(TIER_GATE_CONTENT);
    expect(gates).toEqual({ STR: 12 });
    expect(source).toContain('STR');
  });

  test('都没有时返回空', () => {
    expect(extractAttrGates('## 元数据\n  原名: 无')).toEqual({ gates: {}, source: '' });
  });
});

describe('buildEntries 携带 keys', () => {
  test('源条目的 keys 透传到 ResourceEntry，缺省为空数组', () => {
    const entries = buildEntries([
      {
        book: '测试书',
        entries: [
          { name: '资源·血统｜鬼剑士（含四分支）', content: BLOODLINE_CONTENT, keys: ['查看鬼剑士'] },
          { name: '资源·物品｜高斯手枪系列', content: ITEM_CONTENT },
        ],
      },
    ]);
    expect(entries[0].keys).toEqual(['查看鬼剑士']);
    expect(entries[1].keys).toEqual([]);
  });
});

describe('parseAttrDirection', () => {
  test('主属性+副属性 → AGI·PER', () => {
    const content = `## 元数据
  载体: 装备（主武器，步枪）
  主属性: AGI | 副属性: PER
  品质: 白`;
    expect(parseAttrDirection(content)).toBe('AGI·PER');
  });

  test('仅主属性 → 单值', () => {
    const content = `## 元数据
  载体: 血统
  主属性: STR`;
    expect(parseAttrDirection(content)).toBe('STR');
  });

  test('没有属性方向字段 → 空串', () => {
    expect(parseAttrDirection('## 元数据\n  原名: 无')).toBe('');
  });
});
