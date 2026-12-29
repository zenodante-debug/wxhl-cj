import { describe, expect, test } from 'vitest';
import { expandSeriesItems, parseInitialForm, type ResourceEntry } from '../resource';

function makeSeries(): ResourceEntry {
  return {
    id: '资源库::资源·物品｜D 级系列武器·手枪',
    name: 'D 级系列武器·手枪',
    category: '物品',
    quality: '',
    tiers: '',
    acquire: '',
    summary: '',
    tags: ['通用'],
    branches: null,
    keys: ['查看D级系列武器·手枪'],
    content: `（资源包：D 级系列武器·手枪）

### 装备：高斯手枪

---

### 装备：高能粒子脉冲手枪

<高能粒子脉冲手枪>

## 元数据

  原名: 高能粒子脉冲手枪
  载体: 装备（科技本质，手枪）
  穿戴门槛: STR≥8，AGI≥8
  阶位: 一阶
  品质: 白

## 效果

1. 粒子脉冲：攻击命中+4%。

</高能粒子脉冲手枪>

---

### 装备：爆矢手枪

<爆矢手枪>

## 元数据

  原名: 爆矢手枪
  载体: 装备（科技本质，手枪）
  穿戴门槛: STR≥9，AGI≥8
  阶位: 二阶
  品质: 蓝

</爆矢手枪>`,
  };
}

const STANDALONE: ResourceEntry = {
  id: '资源库::资源·血统｜鬼剑士（含四分支）',
  name: '鬼剑士（含四分支）',
  category: '血统',
  quality: '',
  tiers: '',
  acquire: '',
  summary: '',
  tags: ['通用'],
  branches: null,
  keys: ['查看鬼剑士'],
  content: `## 元数据
  载体: 血统
  品质序列: 白 → 蓝

## 阶位表
| 阶位 | 品质 |
| --- | --- |
| 一阶 | 白 |`,
};

describe('expandSeriesItems', () => {
  test('系列条目拆成独立子物品：无元数据的交叉引用小节跳过', () => {
    const items = expandSeriesItems(makeSeries());
    expect(items.map(i => i.name)).toEqual(['高能粒子脉冲手枪', '爆矢手枪']);
  });

  test('伪条目继承系列 id/keys/category，series 记录出处', () => {
    const [item] = expandSeriesItems(makeSeries());
    expect(item.id).toBe('资源库::资源·物品｜D 级系列武器·手枪#高能粒子脉冲手枪');
    expect(item.keys).toEqual(['查看D级系列武器·手枪']);
    expect(item.category).toBe('物品');
    expect(item.series).toBe('D 级系列武器·手枪');
  });

  test('伪条目正文自带元数据，初始形态独立解析', () => {
    const items = expandSeriesItems(makeSeries());
    expect(parseInitialForm(items[0].content)).toEqual({ quality: '白', tier: '一阶' });
    expect(parseInitialForm(items[1].content)).toEqual({ quality: '蓝', tier: '二阶' });
  });

  test('无有效子物品的条目原样返回（含独立条目）', () => {
    expect(expandSeriesItems(STANDALONE)).toEqual([STANDALONE]);
  });
});
