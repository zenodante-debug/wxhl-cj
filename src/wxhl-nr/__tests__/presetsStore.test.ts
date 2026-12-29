import { beforeEach, describe, expect, it } from 'vitest';
import { createCustomBackground, createHaremBackground } from '../background';
import {
  decodeBuildCode,
  deleteBuildSlot,
  encodeBuildCode,
  listBuildSlots,
  saveBuildSlot,
} from '../presetsStore';
import { defaultForm } from '../store';

function installMemoryStorage() {
  const map = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => map.set(k, String(v)),
    removeItem: (k: string) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('presetsStore', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('构筑码编解码完整保留中文名、自定义/后宫背景与偏好设置，并剔除冗余原文', () => {
    const form = defaultForm();
    form.name = '林默';
    form.attrs = { str: 10, agi: 10, con: 8, per: 7 };
    form.openingStyle = 'serious';
    form.guidePacing = 'concise';
    form.background = createHaremBackground({
      characters: [{ name: '凌绯', title: '赤足凶虎', affection: 79 }],
      date: '2026年1月1日',
      time: '清晨08:00',
      location: '回廊个人空间·元旦清晨',
      halfYearNote: '半年并肩作战',
    });
    form.background.text = '很长的原文不应打进构筑码';

    const code = encodeBuildCode(form);
    expect(code.startsWith('WXHL1:')).toBe(true);
    const decoded = decodeBuildCode(code);
    expect(decoded.name).toBe('林默');
    expect(decoded.attrs).toEqual({ str: 10, agi: 10, con: 8, per: 7 });
    expect(decoded.openingStyle).toBe('serious');
    expect(decoded.guidePacing).toBe('concise');
    expect(decoded.background?.source).toBe('harem');
    expect(decoded.background?.haremConfig?.characters[0].affection).toBe(79);
    expect(decoded.background?.text).toBe('');
  });

  it('非法构筑码明确抛出错误', () => {
    expect(() => decodeBuildCode('INVALID')).toThrow(/WXHL1:/);
    expect(() => decodeBuildCode('WXHL1:!!!bad!!!')).toThrow(/解析失败/);
  });

  it('多槽位存档支持保存、列出、覆盖与删除', () => {
    const form = defaultForm();
    form.name = '测试号';
    form.background = createCustomBackground({
      title: '法医',
      summary: '解剖室遇袭',
      arrival: 'death',
    });
    saveBuildSlot(0, '法医档', form);
    saveBuildSlot(2, '二号档', form);
    expect(listBuildSlots().map(s => s.slot)).toEqual([0, 2]);
    expect(listBuildSlots()[0].label).toBe('法医档');
    deleteBuildSlot(0);
    expect(listBuildSlots().map(s => s.slot)).toEqual([2]);
  });
});
