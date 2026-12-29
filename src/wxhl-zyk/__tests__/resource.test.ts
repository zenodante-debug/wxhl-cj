import { describe, expect, test } from 'vitest';
import { extractSummary, isResourceName, parseMetadata, parseResourceName } from '../resource';
import { loadFullSamples, loadSamples, sampleByName } from './samples';

const full = loadFullSamples();

describe('资源条目名解析', () => {
  test.skipIf(!full)('真实世界书样本规模兜底（>1000 条资源条目）', () => {
    expect(full!.length).toBeGreaterThan(1000);
  });

  test('解析 资源·大类｜名称 格式', () => {
    expect(parseResourceName('资源·血统｜鬼剑士（含四分支）')).toEqual({ category: '血统', name: '鬼剑士（含四分支）' });
  });

  test('目录条目与非资源条目返回 null', () => {
    expect(parseResourceName('资源库·血统目录')).toBeNull();
    expect(parseResourceName('[mvu_plot]构筑设计思路')).toBeNull();
  });

  test('isResourceName 只认 资源· 前缀', () => {
    expect(isResourceName('资源·血统｜血族')).toBe(true);
    expect(isResourceName('资源库·血统目录')).toBe(false);
    expect(isResourceName('事件_火影')).toBe(false);
  });
});

describe('元数据解析', () => {
  test('鬼剑士元数据字段齐全', () => {
    const meta = parseMetadata(sampleByName('鬼剑士').content);
    expect(meta.quality).toContain('白');
    expect(meta.quality).toContain('银');
    expect(meta.tiers).toContain('一阶');
    expect(meta.acquire).not.toBe('');
  });

  test.skipIf(!full)('全量样本解析不抛错', () => {
    for (const e of full!) {
      expect(() => parseMetadata(e.content)).not.toThrow();
    }
  });
});

describe('摘要提取', () => {
  test('鬼剑士摘要干净且截断', () => {
    const summary = extractSummary(sampleByName('鬼剑士').content);
    expect(summary.length).toBeGreaterThan(4);
    expect(summary.length).toBeLessThanOrEqual(70);
    expect(summary).not.toMatch(/^[#|<]/);
  });

  test('全量样本摘要提取不抛错', () => {
    for (const e of loadSamples()) {
      expect(() => extractSummary(e.content)).not.toThrow();
    }
  });
});
