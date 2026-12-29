import { describe, expect, test } from 'vitest';
import { BUILD_BASES, GENERIC_TAG, inferBuildTags } from '../resource';
import { loadFullSamples, sampleByName } from './samples';

function sampleContent(fragment: string): string {
  return sampleByName(fragment).content;
}

const full = loadFullSamples();

describe('构筑基底表', () => {
  test('16 项，覆盖 STR/AGI/CON/PER 全排列', () => {
    expect(BUILD_BASES).toHaveLength(16);
    const keys = new Set(BUILD_BASES.map(b => b.key));
    for (const a of ['STR', 'AGI', 'CON', 'PER']) {
      for (const b of ['STR', 'AGI', 'CON', 'PER']) {
        expect(keys.has(`${a}_${b}`)).toBe(true);
      }
    }
  });
});

describe('分支结构条目（1:N 标签）', () => {
  test('鬼剑士四分支各自映射，狂战士为 STR_CON 重装堡垒', () => {
    const { tags, branches } = inferBuildTags(sampleContent('鬼剑士'));
    expect(branches).not.toBeNull();
    expect(Object.keys(branches!)).toEqual(expect.arrayContaining(['鬼泣', '狂战士', '阿修罗', '剑魂']));
    expect(branches!['狂战士']).toBe('重装堡垒');
    expect(tags).toEqual([...new Set(Object.values(branches!))]);
    expect(tags).not.toContain(GENERIC_TAG);
  });
});

describe('无分支条目', () => {
  test('血族整体映射单基底', () => {
    const { tags, branches } = inferBuildTags(sampleContent('血族'));
    expect(branches).toBeNull();
    expect(tags).toHaveLength(1);
    expect(BUILD_BASES.map(b => b.name)).toContain(tags[0]);
  });
});

describe('兜底与容错', () => {
  test('无属性加成的物品归通用', () => {
    const { tags, branches } = inferBuildTags(sampleContent('高斯手枪'));
    expect(tags).toEqual([GENERIC_TAG]);
    expect(branches).toBeNull();
  });

  test('全角加号与空格同样识别', () => {
    const { tags } = inferBuildTags('## 阶位表\n| 阶 | 加成 |\n| --- | --- |\n| 一阶 | STR＋7 / CON ＋ 5 |');
    expect(tags).toEqual(['重装堡垒']);
  });

  test('残缺行跳过不抛错', () => {
    const result = inferBuildTags('## 阶位表\n| 分支 | 一阶 |\n| --- | --- |\n| 残血 |  |');
    expect(result.tags).toEqual([GENERIC_TAG]);
  });

  test.skipIf(!full)('全量样本推断不抛错且标签非空', () => {
    for (const e of full!) {
      const { tags } = inferBuildTags(e.content);
      expect(tags.length).toBeGreaterThan(0);
    }
  });
});
