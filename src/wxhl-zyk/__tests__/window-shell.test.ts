import { describe, expect, test } from 'vitest';
import { WINDOW_SRCDOC } from '../windowShell';

describe('悬浮窗 srcdoc 外壳', () => {
  test('零外部资源：不含任何 http(s) 引用、script、link（无代理用户的 iframe load 事件不能被 CDN 连接卡死）', () => {
    expect(WINDOW_SRCDOC).not.toMatch(/https?:\/\//);
    expect(WINDOW_SRCDOC).not.toMatch(/<script/i);
    expect(WINDOW_SRCDOC).not.toMatch(/<link/i);
  });

  test('html/body 撑满高度：vue 根节点 h-full 可解析，内容在内部滚动而不是把窗口撑出屏幕', () => {
    const normalized = WINDOW_SRCDOC.replace(/\s+/g, '');
    expect(normalized).toContain('height:100%');
  });

  test('完整文档骨架：doctype + head + body（vue 挂载点必须存在）', () => {
    expect(WINDOW_SRCDOC).toMatch(/<!DOCTYPE html>/i);
    expect(WINDOW_SRCDOC).toMatch(/<head>/i);
    expect(WINDOW_SRCDOC).toMatch(/<body>/i);
  });
});
