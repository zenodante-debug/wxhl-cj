import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copyText } from '../clipboard';

describe('clipboard · copyText 安全剪贴板回退链', () => {
  let origWindow: unknown;

  beforeEach(() => {
    origWindow = (globalThis as any).window;
  });

  afterEach(() => {
    if (origWindow === undefined) delete (globalThis as any).window;
    else (globalThis as any).window = origWindow;
  });

  it('优先使用 window.parent.navigator.clipboard.writeText', async () => {
    const parentWrite = vi.fn(async () => {});
    const selfWrite = vi.fn(async () => {});
    const fakeParent = { navigator: { clipboard: { writeText: parentWrite } } };
    (globalThis as any).window = { parent: fakeParent, navigator: { clipboard: { writeText: selfWrite } } };

    await copyText('hello');
    expect(parentWrite).toHaveBeenCalledWith('hello');
    expect(selfWrite).not.toHaveBeenCalled();
  });

  it('parent clipboard 失焦拒写时回退到临时 textarea + execCommand 并清理 DOM、恢复焦点', async () => {
    const removed = vi.fn();
    const prevFocus = vi.fn();
    const taFocus = vi.fn();
    const taSelect = vi.fn();
    const taSetSel = vi.fn();
    const created: any[] = [];

    const fakeDoc = {
      activeElement: { focus: prevFocus },
      body: {
        appendChild: (el: any) => created.push(el),
      },
      createElement: () => ({
        value: '',
        style: { cssText: '' },
        setAttribute: vi.fn(),
        focus: taFocus,
        select: taSelect,
        setSelectionRange: taSetSel,
        remove: removed,
      }),
      execCommand: vi.fn(() => true),
    };
    const fakeWin: any = {
      navigator: { clipboard: { writeText: vi.fn(async () => { throw new Error('Document is not focused'); }) } },
      document: fakeDoc,
    };
    fakeWin.parent = fakeWin;
    (globalThis as any).window = fakeWin;

    await copyText('回退文本');
    expect(created.length).toBe(1);
    expect(created[0].value).toBe('回退文本');
    expect(fakeDoc.execCommand).toHaveBeenCalledWith('copy');
    expect(removed).toHaveBeenCalledTimes(1);
    expect(prevFocus).toHaveBeenCalledTimes(1);
  });
});
