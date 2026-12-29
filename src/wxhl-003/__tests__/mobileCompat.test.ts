import { describe, expect, it, vi } from 'vitest';
import loader from '../cdn-loader.js?raw';
import patch from '../mobile-compat.js?raw';

describe('手机端外壳', () => {
  it('三组依赖同时启动，各自回退镜像，所有依赖可用后挂载 Vue', async () => {
    const scope: Record<string, unknown> = {};
    const vue = {};
    const load = vi.fn(async (url: string) => {
      if (url.startsWith('https://cdn.')) throw Error('模拟主镜像离线');
      return url.includes('/vue@') ? vue : {};
    });
    const run = new Function('globalThis', 'load', 'console',
      'return (async () => {' + loader.replace('import(url)', 'load(url)') + '})();');
    const pending = run(scope, load, { info() {}, warn() {} });
    expect(load).toHaveBeenCalledTimes(3);
    await pending;
    expect(load).toHaveBeenCalledTimes(6);
    expect(scope.Vue).toBe(vue);
  });

  it('悬浮球缓存随拖动和跨页更新，同根节点下移除按钮也解绑', () => {
    const listeners = new Map<string, (e?: any) => void>();
    const pointers = new Map<string, (e: any) => void>();
    const css: Record<string, string> = {};
    const button = {
      isConnected: true, dataset: {},
      getBoundingClientRect: () => ({ left: parseFloat(css.left), top: parseFloat(css.top), width: 52, height: 52 }),
      style: {
        getPropertyValue: (k: string) => css[k], getPropertyPriority: () => '',
        setProperty: (k: string, v: string) => { css[k] = v; }, removeProperty: (k: string) => { delete css[k]; },
      },
      addEventListener: pointers.set.bind(pointers), removeEventListener: pointers.delete.bind(pointers),
    };
    const root = { querySelector: (q: string) => q === '.float-btn' && button.isConnected ? button : null };
    const body = {};
    const observe = vi.fn();
    let raw = '{"left":30,"top":50}';
    const key = 'wxhl-mobile-orb-position-v2';
    let draw!: () => void;
    const host = {
      innerWidth: 400, innerHeight: 800, document: { body, getElementById: () => root },
      MutationObserver: class { observe = observe; disconnect() {} },
      requestAnimationFrame: (fn: () => void) => { draw = fn; return 1; },
      cancelAnimationFrame() {},
      addEventListener: listeners.set.bind(listeners), removeEventListener: listeners.delete.bind(listeners),
      localStorage: { getItem: () => raw, setItem: (_key: string, value: string) => { raw = value; } },
    };
    const parse = vi.fn(JSON.parse);
    new Function('window', 'JSON', patch)({ parent: host, addEventListener: host.addEventListener }, { parse, stringify: JSON.stringify });
    expect(observe).toHaveBeenCalledWith(body, { childList: true });
    expect(css.left).toBe('30px');
    listeners.get('resize')!();
    draw();
    expect(parse).toHaveBeenCalledTimes(1);

    const pointer = { pointerId: 1, clientX: 30, clientY: 50, preventDefault() {}, stopPropagation() {} };
    pointers.get('pointerdown')!(pointer);
    pointers.get('pointermove')!({ ...pointer, clientX: 75 });
    pointers.get('pointerup')!({ ...pointer, clientX: 75 });
    draw();
    expect(JSON.parse(raw)).toEqual({ left: 75, top: 50 });
    expect(parse).toHaveBeenCalledTimes(1);

    raw = '{"left":100,"top":160}';
    listeners.get('storage')!({ key, newValue: raw });
    draw();
    expect(css.left).toBe('100px');
    expect(parse).toHaveBeenCalledTimes(2);
    button.isConnected = false;
    listeners.get('resize')!();
    draw();
    expect(pointers.size).toBe(0);
    listeners.get('pagehide')!();
    expect(listeners.has('storage')).toBe(false);
  });
});
