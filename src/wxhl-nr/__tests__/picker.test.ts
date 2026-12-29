import { describe, expect, test } from 'vitest';
import type { ResourceEntry } from '../../wxhl-zyk/resource';
import { emptySlot, expandEntriesForCreation, slotCandidates, slotContractText, SLOTS } from '../picker';

function makeEntry(name: string, category: string, content: string): ResourceEntry {
  return {
    id: `测试书::资源·${category}｜${name}`,
    name,
    category,
    quality: '',
    tiers: '',
    acquire: '',
    summary: '',
    tags: ['通用'],
    branches: null,
    keys: [`查看${name}`],
    content,
  };
}

const 鬼剑士 = makeEntry(
  '鬼剑士（含四分支）',
  '血统',
  `## 元数据
  原名: 鬼剑士
  载体: 血统
  品质序列: 白 → 蓝 → 金 → 紫 → 银
  阶位序列: 一阶 → 五阶`,
);
const 赛亚人 = makeEntry(
  '赛亚人',
  '血统',
  `## 元数据
  原名: 赛亚人
  载体: 血统
  品质序列: 金 → 紫 → 银
  阶位序列: 一阶 → 三阶`,
);
const 能量池强化 = makeEntry(
  '能量池强化',
  '专长',
  `## 元数据
  原名: 能量池强化
  载体: 天赋
  品质序列: 白 → 蓝 → 金
  阶位序列: 一阶 → 三阶`,
);
const 高斯手枪 = makeEntry(
  '高斯手枪系列',
  '物品',
  `## 元数据
  原名: 高斯手枪
  载体: 装备（主武器/副武器，手枪）
  品质: 白
  阶位: 一阶`,
);
const 蓝起始步枪 = makeEntry(
  '电磁步枪',
  '物品',
  `## 元数据
  原名: 电磁步枪
  载体: 装备（主武器，步枪）
  品质: 蓝
  阶位: 一阶`,
);
const 八卦掌 = makeEntry(
  '八卦掌',
  '流派',
  `## 元数据
  原名: 八卦掌
  载体: 副本职业 / 道途
  转职阶段: 0~2 转`,
);
const 非装备物品 = makeEntry(
  '越野房车',
  '物品',
  `## 元数据
  原名: 越野房车
  载体: 载具（科技本质，重型载具）
  品质: 白
  阶位: 一阶`,
);

const ALL = [鬼剑士, 赛亚人, 能量池强化, 高斯手枪, 蓝起始步枪, 八卦掌, 非装备物品];

describe('slotCandidates', () => {
  test('血统槽：载体血统开头且白起始', () => {
    expect(slotCandidates(ALL, 'bloodline').map(e => e.name)).toEqual(['鬼剑士（含四分支）']);
  });

  test('天赋槽：载体天赋且白起始', () => {
    expect(slotCandidates(ALL, 'talent').map(e => e.name)).toEqual(['能量池强化']);
  });

  test('装备槽：物品类装备载体，白或蓝起始', () => {
    expect(slotCandidates(ALL, 'gear').map(e => e.name)).toEqual(['高斯手枪系列', '电磁步枪']);
  });

  test('职业槽：载体含职业/道途，不看品质', () => {
    expect(slotCandidates(ALL, 'profession').map(e => e.name)).toEqual(['八卦掌']);
  });
});

describe('SLOTS.initialForm', () => {
  test('血统/天赋/装备标注 品质·阶位', () => {
    expect(SLOTS.bloodline.initialForm(鬼剑士)).toBe('白·一阶');
    expect(SLOTS.talent.initialForm(能量池强化)).toBe('白·一阶');
    expect(SLOTS.gear.initialForm(蓝起始步枪)).toBe('蓝·一阶');
  });

  test('职业恒为 0 转', () => {
    expect(SLOTS.profession.initialForm(八卦掌)).toBe('0 转');
  });
});

describe('slotContractText', () => {
  test('库选命中：正式名 + 初始形态', () => {
    const sel = { mode: 'pick' as const, freeText: '', pickedId: 高斯手枪.id, pickedName: 高斯手枪.name };
    expect(slotContractText(SLOTS.gear, sel, ALL, '赤手空拳')).toBe('高斯手枪系列（白·一阶，回廊初始形态）');
  });

  test('库选但条目已变更：警告标注', () => {
    const sel = { mode: 'pick' as const, freeText: '', pickedId: '不存在的id', pickedName: '旧条目名' };
    expect(slotContractText(SLOTS.gear, sel, ALL, '赤手空拳')).toBe('旧条目名（⚠条目已变更，请重新确认）');
  });

  test('自由输入非空：原文', () => {
    const sel = { mode: 'free' as const, freeText: '一把锰钢战术砍刀', pickedId: null, pickedName: '' };
    expect(slotContractText(SLOTS.gear, sel, ALL, '赤手空拳')).toBe('一把锰钢战术砍刀');
  });

  test('留空：emptyText', () => {
    expect(slotContractText(SLOTS.bloodline, emptySlot(), ALL, '凡人之躯（无血统）')).toBe('凡人之躯（无血统）');
  });
});

describe('emptySlot', () => {
  test('默认自由模式、全空', () => {
    expect(emptySlot()).toEqual({ mode: 'free', freeText: '', pickedId: null, pickedName: '' });
  });
});

describe('expandEntriesForCreation', () => {
  const 系列手枪 = makeEntry(
    'D 级系列武器·手枪',
    '物品',
    `（资源包：D 级系列武器·手枪）

### 装备：高能粒子脉冲手枪

<高能粒子脉冲手枪>

## 元数据
  载体: 装备（科技本质，手枪）
  品质: 白
  阶位: 一阶

</高能粒子脉冲手枪>`,
  );

  test('物品类系列条目拆成子物品，非物品类不动', () => {
    const expanded = expandEntriesForCreation([系列手枪, 鬼剑士]);
    expect(expanded.map(e => e.name)).toEqual(['高能粒子脉冲手枪', '鬼剑士（含四分支）']);
  });

  test('拆分后的子物品进入装备槽候选', () => {
    const expanded = expandEntriesForCreation([系列手枪]);
    expect(slotCandidates(expanded, 'gear').map(e => e.name)).toEqual(['高能粒子脉冲手枪']);
  });

  test('slotContractText：系列子物品标注出处', () => {
    const [item] = expandEntriesForCreation([系列手枪]);
    const sel = { mode: 'pick' as const, freeText: '', pickedId: item.id, pickedName: item.name };
    expect(slotContractText(SLOTS.gear, sel, [item], '赤手空拳')).toBe(
      '高能粒子脉冲手枪（白·一阶，回廊初始形态，出自 D 级系列武器·手枪）',
    );
  });
});
