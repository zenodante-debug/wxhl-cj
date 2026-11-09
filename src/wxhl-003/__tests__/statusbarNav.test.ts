import { describe, expect, it } from 'vitest';
import {
  STATUS_NAV_MODULES,
  STATUS_NAV_STORAGE_KEY,
  normalizeStatusbarNav,
  sanitizeTreePath,
} from '../statusbar/navigation';

describe('normalizeStatusbarNav', () => {
  it('缺省/坏数据 → 全空默认值', () => {
    expect(normalizeStatusbarNav(undefined)).toEqual({
      module: null,
      attribute: null,
      treePath: null,
      coordinate: false,
      moduleScroll: 0,
    });
    expect(normalizeStatusbarNav({ module: 'hack', attribute: 'XX', moduleScroll: -5 })).toEqual({
      module: null,
      attribute: null,
      treePath: null,
      coordinate: false,
      moduleScroll: 0,
    });
  });
  it('合法模块与属性被保留, 滚动值取非负有限数', () => {
    const nav = normalizeStatusbarNav({ module: 'tab-bag', attribute: 'PER', coordinate: true, moduleScroll: 120.5 });
    expect(nav.module).toBe('tab-bag');
    expect(nav.attribute).toBe('PER');
    expect(nav.coordinate).toBe(true);
    expect(nav.moduleScroll).toBe(120.5);
  });
  it('模块白名单来自状态栏的六个页签', () => {
    expect([...STATUS_NAV_MODULES]).toEqual([
      'tab-power', 'tab-entity', 'tab-mapjob', 'tab-bag', 'tab-dungeon', 'tab-attributes',
    ]);
  });
  it('存储键固定', () => {
    expect(STATUS_NAV_STORAGE_KEY).toBe('wxhl003_statusbar_navigation_v1');
  });
});

describe('sanitizeTreePath', () => {
  it('接受 ≤16 段、每段 ≤200 字的字符串路径', () => {
    expect(sanitizeTreePath(['战士', '剑士'])).toEqual(['战士', '剑士']);
  });
  it('超长/非字符串/段数过多 → null', () => {
    expect(sanitizeTreePath('战士')).toBeNull();
    expect(sanitizeTreePath(['a', 1])).toBeNull();
    expect(sanitizeTreePath(['x'.repeat(201)])).toBeNull();
    expect(sanitizeTreePath(Array.from({ length: 17 }, () => 'a'))).toBeNull();
  });
  it('返回副本, 不共享引用', () => {
    const input = ['战士'];
    const out = sanitizeTreePath(input)!;
    expect(out).not.toBe(input);
  });
});
