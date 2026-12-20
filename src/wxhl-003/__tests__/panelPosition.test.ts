import { describe, expect, it } from 'vitest';
import {
  PANEL_POS_KEY,
  centerPanelPos,
  clampPanelPos,
  clearSavedPanelPos,
  estimatePanelSize,
  loadSavedPanelPos,
  resolvePanelPos,
  savePanelPos,
} from '../panelPosition';

describe('panelPosition · 桌面悬浮窗定位与记忆', () => {
  it('无记忆位置时默认居中，有记忆位置时恢复并夹取在视口内', () => {
    expect(centerPanelPos(320, 640, 1440, 900)).toEqual({ left: 560, top: 130 });
    expect(resolvePanelPos(null, 320, 640, 1440, 900)).toEqual({ left: 560, top: 130 });
    expect(resolvePanelPos({ left: 100, top: 80 }, 320, 640, 1440, 900)).toEqual({ left: 100, top: 80 });
    // 超出右/下边界时自动夹取到视口内
    expect(resolvePanelPos({ left: 2000, top: 2000 }, 320, 640, 1440, 900)).toEqual({ left: 1112, top: 252 });
    // 负值被夹取到留边距 8px
    expect(clampPanelPos(-50, -20, 320, 640, 1440, 900)).toEqual({ left: 8, top: 8 });
  });

  it('宽屏页（状态栏/回廊刻印）估算尺寸更大且不越界', () => {
    const narrow = estimatePanelSize(false, 1, 1440, 900);
    const wide = estimatePanelSize(true, 1, 1440, 900);
    expect(narrow).toEqual({ width: 320, height: 640 });
    expect(wide.width).toBe(980);
    expect(wide.height).toBeCloseTo(828, 0);
  });

  it('持久化读写与清空正常工作，非法 JSON 静默返回 null', () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => { map.set(k, v); },
      removeItem: (k: string) => { map.delete(k); },
    };
    expect(loadSavedPanelPos(storage)).toBeNull();
    savePanelPos({ left: 42.6, top: 88.2 }, storage);
    expect(map.has(PANEL_POS_KEY)).toBe(true);
    expect(loadSavedPanelPos(storage)).toEqual({ left: 43, top: 88 });
    clearSavedPanelPos(storage);
    expect(loadSavedPanelPos(storage)).toBeNull();
    map.set(PANEL_POS_KEY, '{bad json');
    expect(loadSavedPanelPos(storage)).toBeNull();
  });
});
