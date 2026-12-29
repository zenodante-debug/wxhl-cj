import { describe, expect, test } from 'vitest';
import { createWindowDrag } from '../windowCtl';

/** 最小可用的宿主窗口元素桩 */
function makeEl(rect: { left: number; top: number }) {
  return {
    style: {} as Record<string, string>,
    getBoundingClientRect: () => rect,
  } as unknown as HTMLElement;
}

const hostWin = { innerWidth: 1366, innerHeight: 768 };

describe('createWindowDrag', () => {
  test('dragStart 立即把 left/top 钉到当前像素位置（防止只按不拖时窗口因 transform 清除而跳移）', () => {
    const el = makeEl({ left: 243, top: 74 }); // 居中 transform 时的实际位置
    const drag = createWindowDrag(el, hostWin);
    drag.dragStart(100, 20);
    expect(el.style.transform).toBe('none');
    expect(el.style.left).toBe('243px');
    expect(el.style.top).toBe('74px');
  });

  test('dragMove 以拖动起点为基准位移并夹紧到视口内', () => {
    const el = makeEl({ left: 243, top: 74 });
    const drag = createWindowDrag(el, hostWin);
    drag.dragStart(100, 20);
    drag.dragMove(150, 70); // 指针右移 50、下移 50
    expect(el.style.left).toBe('293px');
    expect(el.style.top).toBe('124px');
  });

  test('拖出视口时夹紧', () => {
    const el = makeEl({ left: 243, top: 74 });
    const drag = createWindowDrag(el, hostWin);
    drag.dragStart(100, 20);
    drag.dragMove(-9999, 9999);
    expect(el.style.left).toBe('0px');
    expect(el.style.top).toBe('728px'); // innerHeight - 40
  });

  test('dragEnd 后再 move 不再生效', () => {
    const el = makeEl({ left: 243, top: 74 });
    const drag = createWindowDrag(el, hostWin);
    drag.dragStart(100, 20);
    drag.dragEnd();
    drag.dragMove(500, 500);
    expect(el.style.left).toBe('243px');
  });
});
