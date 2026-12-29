/** 悬浮窗控制接口：index.ts（脚本 iframe realm）在挂载时注入实现，App.vue 直接调用 */

/** 桌面端窗口拖动：坐标来自悬浮窗 iframe 视口；dragStart 立即把 left/top 钉到当前像素位置，
 *  否则只按不拖时 transform 被清、left/top 还停在 50%，窗口会跳移 */
export function createWindowDrag(winEl: HTMLElement, hostWin: { innerWidth: number; innerHeight: number }) {
  let start: { left: number; top: number; ox: number; oy: number } | null = null;

  return {
    dragStart(ox: number, oy: number) {
      const rect = winEl.getBoundingClientRect();
      winEl.style.transform = 'none';
      winEl.style.left = `${rect.left}px`;
      winEl.style.top = `${rect.top}px`;
      start = { left: rect.left, top: rect.top, ox, oy };
    },
    dragMove(x: number, y: number) {
      if (!start) return;
      winEl.style.left = `${Math.min(Math.max(start.left + x - start.ox, 0), hostWin.innerWidth - 60)}px`;
      winEl.style.top = `${Math.min(Math.max(start.top + y - start.oy, 0), hostWin.innerHeight - 40)}px`;
    },
    dragEnd() {
      start = null;
    },
  };
}

export const windowCtl = {
  close: () => {},
  /** 开始拖动：ox/oy 为按下点相对悬浮窗 iframe 视口的坐标 */
  dragStart: (_ox: number, _oy: number) => {},
  /** 拖动中：x/y 为当前指针相对悬浮窗 iframe 视口的坐标（标题栏已 setPointerCapture，事件不会丢） */
  dragMove: (_x: number, _y: number) => {},
  dragEnd: () => {},
};
