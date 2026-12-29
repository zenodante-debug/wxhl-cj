// 资源库图鉴 · 手机布局与触摸拖动兼容补丁（webpack 外壳机制自动注入产物尾部，参照 wxhl-003 mobile-compat.js）
(() => {
  const hostWindow = window.parent;
  const hostDocument = hostWindow.document;
  const runtimeKey = '__WXZYK_MOBILE_PATCH__';
  const positionKey = 'wxhl-zyk-orb-pos';

  if (typeof hostWindow[runtimeKey] === 'function') {
    hostWindow[runtimeKey]();
  }

  const isPhone = () => {
    const coarse = hostWindow.matchMedia?.('(pointer: coarse)')?.matches;
    const noHover = hostWindow.matchMedia?.('(hover: none)')?.matches;
    const viewportWidth = hostWindow.visualViewport?.width || hostWindow.innerWidth || 9999;
    return Boolean(coarse || noHover || viewportWidth <= 768);
  };

  const getViewport = () => {
    const viewport = hostWindow.visualViewport;
    return {
      left: viewport?.offsetLeft || 0,
      top: viewport?.offsetTop || 0,
      width: viewport?.width || hostWindow.innerWidth,
      height: viewport?.height || hostWindow.innerHeight,
    };
  };

  const setImportant = (element, values) => {
    for (const [name, value] of Object.entries(values)) {
      element.style.setProperty(name, value, 'important');
    }
  };

  const readSavedPosition = () => {
    try {
      const value = JSON.parse(hostWindow.localStorage.getItem(positionKey));
      return Number.isFinite(value?.left) && Number.isFinite(value?.top) ? value : null;
    } catch (_) {
      return null;
    }
  };

  const savePosition = (left, top) => {
    try {
      hostWindow.localStorage.setItem(positionKey, JSON.stringify({ left, top }));
    } catch (_) {
      /* 忽略 */
    }
  };

  const clampPosition = (left, top, width, height) => {
    const viewport = getViewport();
    const gap = 10;
    return {
      left: Math.min(Math.max(left, viewport.left + gap), viewport.left + viewport.width - width - gap),
      top: Math.min(Math.max(top, viewport.top + gap), viewport.top + viewport.height - height - gap),
    };
  };

  /**
   * 把元素定位到「视口坐标」(targetVL, targetVT)，对 fixed 包含块偏移免疫。
   * 手机端 fixed 的包含块可能不是视口（祖先 transform/filter/backdrop-filter 或 pinch-zoom），
   * 先按视口坐标设一次，再用 getBoundingClientRect 量出实际偏差并抵消。
   */
  const placeAtViewport = (el, targetVL, targetVT) => {
    setImportant(el, {
      left: `${targetVL}px`,
      top: `${targetVT}px`,
      right: 'auto',
      bottom: 'auto',
      transform: 'none',
    });
    const rect = el.getBoundingClientRect();
    const dx = targetVL - rect.left;
    const dy = targetVT - rect.top;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
      setImportant(el, { left: `${targetVL + dx}px`, top: `${targetVT + dy}px` });
    }
  };

  const placeButton = button => {
    if (!isPhone() || button.dataset.wxzykDragging === '1') return;
    const viewport = getViewport();
    const width = 64;
    const height = 64;
    const saved = readSavedPosition();
    const initial = saved || {
      left: viewport.left + viewport.width - width - 14,
      top: viewport.top + viewport.height * 0.55 - height / 2,
    };
    const position = clampPosition(initial.left, initial.top, width, height);
    setImportant(button, {
      position: 'fixed',
      width: `${width}px`,
      height: `${height}px`,
      'pointer-events': 'auto',
      'touch-action': 'none',
      'z-index': '2147483640',
    });
    placeAtViewport(button, position.left, position.top);
  };

  const bindTouchDrag = button => {
    if (button.dataset.wxzykDragBound === '1') return;
    button.dataset.wxzykDragBound = '1';
    let drag = null;
    let suppressClickUntil = 0;

    button.addEventListener(
      'pointerdown',
      event => {
        if (!isPhone() || event.button > 0) return;
        const rect = button.getBoundingClientRect();
        drag = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          moved: false,
        };
        button.dataset.wxzykDragging = '1';
        placeAtViewport(button, rect.left, rect.top);
        try {
          button.setPointerCapture(event.pointerId);
        } catch (_) {
          /* 忽略 */
        }
      },
      { capture: true },
    );

    button.addEventListener(
      'pointermove',
      event => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        const deltaX = event.clientX - drag.startX;
        const deltaY = event.clientY - drag.startY;
        if (Math.hypot(deltaX, deltaY) >= 5) drag.moved = true;
        if (!drag.moved) return;
        event.preventDefault();
        const position = clampPosition(drag.left + deltaX, drag.top + deltaY, drag.width, drag.height);
        placeAtViewport(button, position.left, position.top);
      },
      { capture: true, passive: false },
    );

    const finishDrag = event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const moved = drag.moved;
      drag = null;
      delete button.dataset.wxzykDragging;
      try {
        button.releasePointerCapture(event.pointerId);
      } catch (_) {
        /* 忽略 */
      }
      if (moved) {
        const rect = button.getBoundingClientRect();
        savePosition(rect.left, rect.top);
        suppressClickUntil = Date.now() + 500;
        event.preventDefault();
        placeButton(button);
      }
      // 干净点按（未拖动）：原生 click 正常触发 index.ts 的开窗逻辑
    };
    button.addEventListener('pointerup', finishDrag, { capture: true });
    button.addEventListener('pointercancel', finishDrag, { capture: true });
    button.addEventListener(
      'click',
      event => {
        if (Date.now() < suppressClickUntil) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      { capture: true },
    );
  };

  const fitOpenWindow = () => {
    if (!isPhone()) return;
    const win = hostDocument.querySelector('#wxhl-zyk-win');
    if (!win) return;
    const viewport = getViewport();
    const margin = 6;
    const width = viewport.width - margin * 2;
    const height = viewport.height - margin * 2;
    setImportant(win, {
      position: 'fixed',
      width: `${width}px`,
      height: `${height}px`,
      'max-width': `${width}px`,
      'max-height': `${height}px`,
      margin: '0',
    });
    placeAtViewport(win, viewport.left + margin, viewport.top + margin);
  };

  const update = () => {
    if (!isPhone()) return;
    const button = hostDocument.querySelector('#wxhl-zyk-orb');
    if (button) {
      bindTouchDrag(button);
      placeButton(button);
    }
    fitOpenWindow();
  };

  const observer = new hostWindow.MutationObserver(update);
  observer.observe(hostDocument.documentElement, { childList: true, subtree: true });
  const timer = hostWindow.setInterval(update, 700);
  hostWindow.addEventListener('resize', update);
  hostWindow.visualViewport?.addEventListener('resize', update);
  hostWindow.visualViewport?.addEventListener('scroll', update);
  update();

  const cleanup = () => {
    observer.disconnect();
    hostWindow.clearInterval(timer);
    hostWindow.removeEventListener('resize', update);
    hostWindow.visualViewport?.removeEventListener('resize', update);
    hostWindow.visualViewport?.removeEventListener('scroll', update);
  };
  hostWindow[runtimeKey] = cleanup;
  window.addEventListener(
    'pagehide',
    () => {
      if (hostWindow[runtimeKey] === cleanup) {
        cleanup();
        delete hostWindow[runtimeKey];
      }
    },
    { once: true },
  );
})();
