/**
 * iframe 失焦与非 HTTPS 环境下安全写入剪贴板。
 * 顺序：window.parent.navigator.clipboard -> window.navigator.clipboard ->
 *       父/当前窗口临时只读 textarea + document.execCommand('copy')（复制后立即清理 DOM 并恢复焦点）。
 */
export async function copyText(text: unknown): Promise<void> {
  const str = String(text ?? '');
  let lastErr: unknown = null;
  const wins: Window[] = [];

  if (typeof window !== 'undefined') {
    try {
      if (window.parent && window.parent !== window) wins.push(window.parent);
    } catch (_) {
      /* 跨域 parent 不可访问 */
    }
    wins.push(window);
  }

  for (const w of wins) {
    try {
      const cb = w?.navigator?.clipboard;
      if (cb && typeof cb.writeText === 'function') {
        await cb.writeText(str);
        return;
      }
    } catch (e) {
      lastErr = e;
    }
  }

  for (const w of wins) {
    let doc: Document | null = null;
    try {
      doc = w?.document ?? null;
    } catch (_) {
      doc = null;
    }
    if (!doc || !doc.body || typeof doc.execCommand !== 'function') continue;
    const prevActive = doc.activeElement as HTMLElement | null;
    const ta = doc.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', '');
    ta.setAttribute('inputmode', 'none');
    ta.style.cssText =
      'position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;outline:none;box-shadow:none;background:transparent;opacity:0;pointer-events:none;font-size:16px;';
    doc.body.appendChild(ta);
    try {
      try {
        ta.focus({ preventScroll: true });
      } catch (_) {
        try {
          ta.focus();
        } catch (_) {
          /* ignore */
        }
      }
      ta.select();
      if (typeof ta.setSelectionRange === 'function') ta.setSelectionRange(0, str.length);
      if (doc.execCommand('copy')) return;
    } catch (e) {
      lastErr = e;
    } finally {
      ta.remove();
      if (prevActive && typeof prevActive.focus === 'function' && prevActive !== doc.body) {
        try {
          prevActive.focus({ preventScroll: true });
        } catch (_) {
          /* ignore */
        }
      }
    }
  }

  throw lastErr || new Error('当前浏览器环境不支持剪贴板写入');
}
