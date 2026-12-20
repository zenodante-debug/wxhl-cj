/**
 * 桌面端小手机展开窗口位置计算与持久化。
 * - 初始无记忆位置时居中显示；
 * - 用户拖动后记忆 { left, top }，下次打开自动恢复；
 * - 视口变化、缩放变化或宽屏页（状态栏/回廊刻印）展开时自动夹取在视口内，确保窗口不会跑出屏幕。
 */

export const PANEL_POS_KEY = 'wxhl003_panel_pos';

export interface PanelPos {
  left: number;
  top: number;
}

export interface PanelSize {
  width: number;
  height: number;
}

export function estimatePanelSize(isWide: boolean, phoneScale: number, vw: number, vh: number): PanelSize {
  const ps = Number.isFinite(phoneScale) && phoneScale > 0 ? phoneScale : 1;
  if (isWide) {
    return {
      width: Math.min(980, vw * 0.94),
      height: Math.min(920, vh * 0.92),
    };
  }
  return {
    width: Math.min(320 * ps, vw * 0.92),
    height: Math.min(640 * ps, vh * 0.88),
  };
}

export function centerPanelPos(panelW: number, panelH: number, vw: number, vh: number): PanelPos {
  return {
    left: Math.max(0, Math.round((vw - panelW) / 2)),
    top: Math.max(0, Math.round((vh - panelH) / 2)),
  };
}

export function clampPanelPos(
  left: number,
  top: number,
  panelW: number,
  panelH: number,
  vw: number,
  vh: number,
  margin = 8,
): PanelPos {
  const maxLeft = vw - panelW - margin;
  const maxTop = vh - panelH - margin;
  const clampedLeft =
    maxLeft < margin
      ? Math.max(0, Math.round((vw - panelW) / 2))
      : Math.round(Math.min(Math.max(margin, left), maxLeft));
  const clampedTop =
    maxTop < margin
      ? Math.max(0, Math.round((vh - panelH) / 2))
      : Math.round(Math.min(Math.max(margin, top), maxTop));
  return { left: clampedLeft, top: clampedTop };
}

export function resolvePanelPos(
  saved: PanelPos | null,
  panelW: number,
  panelH: number,
  vw: number,
  vh: number,
): PanelPos {
  if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
    return clampPanelPos(saved.left, saved.top, panelW, panelH, vw, vh);
  }
  return centerPanelPos(panelW, panelH, vw, vh);
}

export function loadSavedPanelPos(storage?: Pick<Storage, 'getItem'> | null): PanelPos | null {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    const raw = store?.getItem(PANEL_POS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Number.isFinite(parsed?.left) && Number.isFinite(parsed?.top)) {
      return { left: Math.round(parsed.left), top: Math.round(parsed.top) };
    }
    return null;
  } catch (_) {
    return null;
  }
}

export function savePanelPos(pos: PanelPos, storage?: Pick<Storage, 'setItem'> | null): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.setItem(PANEL_POS_KEY, JSON.stringify({ left: Math.round(pos.left), top: Math.round(pos.top) }));
  } catch (_) {
    /* ignore storage failures */
  }
}

export function clearSavedPanelPos(storage?: Pick<Storage, 'removeItem'> | null): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.removeItem(PANEL_POS_KEY);
  } catch (_) {
    /* ignore storage failures */
  }
}
