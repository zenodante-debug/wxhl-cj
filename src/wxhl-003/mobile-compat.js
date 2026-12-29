// 手机布局、面板尺寸与触摸拖动兼容补丁（v9 R8 重写版）。
//
// 相对旧实现（MutationObserver 逐次更新 + 700ms 轮询）：
//   - 所有更新经 rAF 合帧，并按「悬浮球 / 面板」各自签名去重 —— 尺寸或界面没变就不重算；
//   - 拖动只在移动中提交 transform（rAF 合帧），抬手时才落 left/top 并保存位置；
//   - 不再有定时器；根节点更新用 MutationObserver，宿主 DOM 变化与 storage 设置变更都会触发。
// 契约不变：localStorage `wxhl-mobile-orb-position-v2`、共享 `wxhl003_settings.phoneScale`、
// 手机端点按悬浮球统一触发 `__WXHL_OPEN_PHONE__`。
(() => {
  const hostWindow = window.parent;
  const hostDocument = hostWindow.document;
  const runtimeKey = '__WXHL_MOBILE_LAYOUT_ONLY_PATCH__';
  const positionKey = 'wxhl-mobile-orb-position-v2';
  if (typeof hostWindow[runtimeKey] === 'function') hostWindow[runtimeKey]();
  const raf = hostWindow.requestAnimationFrame?.bind(hostWindow) || (fn => hostWindow.setTimeout(fn, 16));
  const caf = hostWindow.cancelAnimationFrame?.bind(hostWindow) || hostWindow.clearTimeout.bind(hostWindow);
  let frameId = null, disposed = false, root = null, button = null;
  let buttonSignature = '', panelSignature = '', panelElement = null;
  let settingsRaw, phoneScale = 1;
  let posRaw, posCached = null;
  const bindings = new Map();
  const isPhone = () => Boolean(hostWindow.matchMedia?.('(pointer: coarse)')?.matches || hostWindow.matchMedia?.('(hover: none)')?.matches || (hostWindow.visualViewport?.width || hostWindow.innerWidth || 9999) <= 768);
  const viewport = () => ({left:hostWindow.visualViewport?.offsetLeft || 0, top:hostWindow.visualViewport?.offsetTop || 0, width:hostWindow.visualViewport?.width || hostWindow.innerWidth, height:hostWindow.visualViewport?.height || hostWindow.innerHeight});
  const setImportant = (el, values) => {
    for (const [name, value] of Object.entries(values))
      if (el.style.getPropertyValue(name) !== value || el.style.getPropertyPriority(name) !== 'important')
        el.style.setProperty(name, value, 'important');
  };
  const clamp = (left, top, width, height, view = viewport()) => ({
    left:Math.min(Math.max(left, view.left + 10), Math.max(view.left + 10, view.left + view.width - width - 10)),
    top:Math.min(Math.max(top, view.top + 10), Math.max(view.top + 10, view.top + view.height - height - 10)),
  });
  const place = (el, left, top) => {
    setImportant(el, {left:`${left}px`, top:`${top}px`, right:'auto', bottom:'auto', transform:'none'});
    const rect = el.getBoundingClientRect();
    const dx = left - rect.left, dy = top - rect.top;
    if (Math.abs(dx) > .5 || Math.abs(dy) > .5) setImportant(el, {left:`${left + dx}px`, top:`${top + dy}px`});
  };
  const cachePosition = raw => {
    if (raw !== posRaw) {
      posRaw = raw;
      try {
        const value = JSON.parse(raw);
        posCached = Number.isFinite(value?.left) && Number.isFinite(value?.top) ? value : null;
      } catch (_) { posCached = null; }
    }
    return posCached;
  };
  const savedPosition = () => {
    try { return cachePosition(hostWindow.localStorage.getItem(positionKey)); } catch (_) { return posCached; }
  };
  const scale = () => {
    try {
      const raw = hostWindow.localStorage.getItem('wxhl003_settings');
      if (raw !== settingsRaw) {
        settingsRaw = raw;
        const value = Number(JSON.parse(raw)?.phoneScale);
        phoneScale = Number.isFinite(value) && value > 0 ? Math.min(Math.max(value, .5), 2) : 1;
      }
    } catch (_) { phoneScale = 1; }
    return phoneScale;
  };
  const schedule = () => {
    if (disposed || frameId !== null) return;
    frameId = raf(() => { frameId = null; if (!disposed) update(); });
  };
  const bindDrag = el => {
    if (bindings.has(el)) return;
    let drag = null, drawFrame = null, suppressClickUntil = 0;
    const flushDraw = () => {
      drawFrame = null;
      if (!drag?.moved) return;
      setImportant(el, {transform:`translate3d(${drag.left - drag.baseLeft}px,${drag.top - drag.baseTop}px,0)`});
    };
    const down = event => {
      if (!isPhone() || drag || event.button > 0 || event.isPrimary === false) return;
      const rect = el.getBoundingClientRect();
      const view = viewport();
      place(el, rect.left, rect.top);
      drag = {id:event.pointerId, x:event.clientX, y:event.clientY, baseLeft:rect.left, baseTop:rect.top, left:rect.left, top:rect.top, width:rect.width, height:rect.height, view, moved:false, transition:el.style.getPropertyValue('transition'), transitionPriority:el.style.getPropertyPriority('transition'), willChange:el.style.getPropertyValue('will-change'), willChangePriority:el.style.getPropertyPriority('will-change')};
      el.dataset.wxhlTouchDragging = '1';
      setImportant(el, {'will-change':'transform', transition:'none'});
      event.stopPropagation();
      try { el.setPointerCapture(event.pointerId); } catch (_) {}
    };
    const move = event => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) >= 5) drag.moved = true;
      if (!drag.moved) return;
      event.preventDefault();
      event.stopPropagation();
      Object.assign(drag, clamp(drag.baseLeft + dx, drag.baseTop + dy, drag.width, drag.height, drag.view));
      if (drawFrame === null) drawFrame = raf(flushDraw);
    };
    const finish = event => {
      if (!drag || event.pointerId !== drag.id) return;
      if (drawFrame !== null) { caf(drawFrame); drawFrame = null; }
      const state = drag;
      if (state.moved && Number.isFinite(event.clientX) && Number.isFinite(event.clientY) && event.type !== 'pointercancel')
        Object.assign(state, clamp(state.baseLeft + event.clientX - state.x, state.baseTop + event.clientY - state.y, state.width, state.height, state.view));
      drag = null;
      delete el.dataset.wxhlTouchDragging;
      try { el.releasePointerCapture(event.pointerId); } catch (_) {}
      if (state.moved) {
        place(el, state.left, state.top);
        posCached = {left:state.left, top:state.top};
        posRaw = JSON.stringify(posCached);
        try { hostWindow.localStorage.setItem(positionKey, posRaw); } catch (_) {}
        suppressClickUntil = Date.now() + 500;
        event.preventDefault();
        buttonSignature = '';
      } else if (event.type !== 'pointercancel') {
        // 干净点按（未拖动）：统一由本补丁触发打开小手机（手机端不再走 Vue 的点按判定）
        try { hostWindow.__WXHL_OPEN_PHONE__?.(); } catch (_) {}
      }
      for (const [name, value, priority] of [['transition',state.transition,state.transitionPriority],['will-change',state.willChange,state.willChangePriority]]) {
        if (value) el.style.setProperty(name, value, priority); else el.style.removeProperty(name);
      }
      event.stopPropagation();
      schedule();
    };
    const click = event => { if (Date.now() < suppressClickUntil) { event.preventDefault(); event.stopImmediatePropagation(); } };
    el.addEventListener('pointerdown', down, true);
    el.addEventListener('pointermove', move, {capture:true, passive:false});
    el.addEventListener('pointerup', finish, true);
    el.addEventListener('pointercancel', finish, true);
    el.addEventListener('click', click, true);
    el.dataset.wxhlTouchDragBound = '1';
    bindings.set(el, () => {
      if (drawFrame !== null) caf(drawFrame);
      drag = null;
      delete el.dataset.wxhlTouchDragging;
      delete el.dataset.wxhlTouchDragBound;
      el.removeEventListener('pointerdown', down, true);
      el.removeEventListener('pointermove', move, true);
      el.removeEventListener('pointerup', finish, true);
      el.removeEventListener('pointercancel', finish, true);
      el.removeEventListener('click', click, true);
    });
  };
  const fitPanel = view => {
    const overlay = root?.querySelector('.panel-overlay');
    if (!overlay || overlay.style.display === 'none') { panelElement = null; panelSignature = ''; return; }
    const frame = overlay.querySelector('.phone-frame');
    if (!frame) return;
    const statusbar = frame.classList.contains('sb-open'), ps = scale();
    const signature = [view.left,view.top,view.width,view.height,statusbar,ps].join('|');
    if (overlay === panelElement && signature === panelSignature) return;
    panelElement = overlay; panelSignature = signature;
    setImportant(overlay, {position:'fixed', inset:'auto', width:`${view.width}px`, height:`${view.height}px`, padding:'0', 'box-sizing':'border-box', overflow:'hidden', 'backdrop-filter':'none', '-webkit-backdrop-filter':'none'});
    place(overlay, view.left, view.top);
    const fw = statusbar ? view.width - 12 : Math.max(240, Math.min(320 * ps, view.width - 20));
    const fh = statusbar ? view.height - 12 : Math.max(320, Math.min(640 * ps, view.height - 20));
    setImportant(frame, {position:'fixed', width:`${fw}px`, height:`${fh}px`, 'max-width':`${fw}px`, 'max-height':`${fh}px`, margin:'0', 'border-radius':statusbar ? '14px' : '28px', transition:'opacity 140ms ease'});
    place(frame, view.left + (view.width - fw) / 2, view.top + (view.height - fh) / 2);
    const minimize = overlay.querySelector('.minimize-btn');
    if (minimize) setImportant(minimize, {top:'12px', right:'12px'});
  };
  const rootObserver = new hostWindow.MutationObserver(records => {
    if (records.some(record => record.type === 'childList' || record.target.matches?.('.phone-frame,.panel-overlay,.float-btn,#wxhl003-root'))) schedule();
  });
  const update = () => {
    for (const [el, unbind] of bindings) if (!el.isConnected) { unbind(); bindings.delete(el); }
    const nextRoot = hostDocument.getElementById('wxhl003-root');
    if (nextRoot !== root) {
      rootObserver.disconnect(); root = nextRoot; button = null; buttonSignature = ''; panelElement = null; panelSignature = '';
      if (root) rootObserver.observe(root, {childList:true, subtree:true, attributes:true, attributeFilter:['class','style']});
    }
    if (!isPhone() || !root) return;
    const view = viewport();
    const nextButton = root.querySelector('.float-btn');
    if (nextButton !== button) { button = nextButton; buttonSignature = ''; }
    if (button) {
      bindDrag(button);
      if (button.dataset.wxhlTouchDragging !== '1') {
        const saved = savedPosition();
        const signature = [view.left,view.top,view.width,view.height,saved?.left,saved?.top].join('|');
        if (signature !== buttonSignature) {
          buttonSignature = signature;
          const position = clamp(saved?.left ?? view.left + view.width - 66, saved?.top ?? view.top + view.height * .42 - 26, 52, 52, view);
          setImportant(button, {position:'fixed', width:'52px', height:'52px', visibility:'visible', opacity:'1', display:'flex', 'pointer-events':'auto', 'touch-action':'none', 'z-index':'2147483647'});
          place(button, position.left, position.top);
        }
      }
    }
    fitPanel(view);
  };
  const hostObserver = new hostWindow.MutationObserver(schedule);
  hostObserver.observe(hostDocument.body || hostDocument.documentElement, { childList: true });
  const resize = () => { buttonSignature = ''; panelSignature = ''; schedule(); };
  const storage = event => {
    if (event.key === positionKey || event.key === null) cachePosition(event.newValue);
    if (event.key === 'wxhl003_settings' || event.key === positionKey || event.key === null) schedule();
  };
  hostWindow.addEventListener('resize', resize);
  hostWindow.addEventListener('storage', storage);
  hostWindow.visualViewport?.addEventListener('resize', resize);
  hostWindow.visualViewport?.addEventListener('scroll', resize);
  update();
  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    if (frameId !== null) caf(frameId);
    hostObserver.disconnect(); rootObserver.disconnect();
    for (const unbind of bindings.values()) unbind();
    bindings.clear();
    hostWindow.removeEventListener('resize', resize);
    hostWindow.removeEventListener('storage', storage);
    hostWindow.visualViewport?.removeEventListener('resize', resize);
    hostWindow.visualViewport?.removeEventListener('scroll', resize);
  };
  hostWindow[runtimeKey] = cleanup;
  window.addEventListener('pagehide', () => { if (hostWindow[runtimeKey] === cleanup) { cleanup(); delete hostWindow[runtimeKey]; } }, { once:true });
})();
