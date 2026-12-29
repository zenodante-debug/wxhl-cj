import { teleportStyle } from '@util/script';
import App from './App.vue';
import './index.css';
import { store } from './store';
import { windowCtl, createWindowDrag } from './windowCtl';
import { createWindowShell } from './windowShell';
import { loadResources, type WorldbookSource } from './worldbook';

/** 宿主（酒馆）页面文档；脚本自身运行在隐藏 iframe 里，操作酒馆页面 DOM 必须用它 */
const hostDoc = window.parent.document;
const hostWin = window.parent;

/** 真实酒馆环境的世界书数据源：角色卡主要+附加、全局绑定、当前聊天链接全并集（任一位置绑了资源库都能读到） */
const tavernSource: WorldbookSource = {
  charWorldbookNames: () => {
    const { primary, additional } = getCharWorldbookNames('current');
    const globals = getGlobalWorldbookNames();
    const chatBook = getChatWorldbookName('current');
    const merged = [...new Set([...additional, ...globals, ...(chatBook ? [chatBook] : [])])].filter(
      name => name !== primary,
    );
    return { primary, additional: merged };
  },
  getWorldbook: async name =>
    (await getWorldbook(name)).map(entry => ({
      name: entry.name,
      content: entry.content,
      keys: entry.strategy.keys.filter((key): key is string => typeof key === 'string'),
    })),
};

let vueApp: ReturnType<typeof createApp> | null = null;
let $win: JQuery<HTMLIFrameElement> | null = null;
let destroyTeleportedStyle: (() => void) | null = null;

/** 每次开窗都重读世界书，保证与玩家实际导入的版本一致 */
async function fillEntries() {
  store.loading = true;
  store.error = '';
  try {
    const entries = await loadResources(tavernSource);
    store.entries = entries;
    if (entries.length === 0) {
      store.error = '未在当前角色卡绑定的世界书中找到资源条目，请确认已导入《无限回廊》世界书';
    }
  } catch (error) {
    store.error = `读取世界书失败：${error}`;
    console.error('[资源库图鉴] 读取世界书失败', error);
  } finally {
    store.loading = false;
  }
}

/** 桌面端拖动实现：坐标来自悬浮窗 iframe 视口，位移叠加到拖动起点的窗口位置上 */
function setupWindowCtl() {
  let drag: ReturnType<typeof createWindowDrag> | null = null;

  windowCtl.close = () => closeWindow();
  windowCtl.dragStart = (ox, oy) => {
    const el = $win?.[0];
    if (!el) return;
    drag = createWindowDrag(el, hostWin);
    drag.dragStart(ox, oy);
  };
  windowCtl.dragMove = (x, y) => drag?.dragMove(x, y);
  windowCtl.dragEnd = () => {
    drag?.dragEnd();
    drag = null;
  };
}

function openWindow() {
  if ($win) return;
  store.open = true;

  const $iframe = createWindowShell().attr('id', 'wxhl-zyk-win').css({
    position: 'fixed',
    left: '50%',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    width: 'min(880px, calc(100% - 32px))',
    height: 'min(620px, calc(100% - 48px))',
    'z-index': '2147483641',
    border: 'none',
    background: 'transparent',
  });

  $win = $iframe;
  $iframe.on('load', () => {
    try {
      const doc = $iframe[0].contentDocument!;
      destroyTeleportedStyle = teleportStyle(doc.head).destroy;
      vueApp = createApp(App);
      vueApp.provide('iframeDoc', doc);
      vueApp.mount(doc.body);
    } catch (error) {
      // 挂载失败必须响亮收场：关窗还回入口按钮，绝不留一个吞点击的透明 iframe 在屏幕上
      console.error('[资源库图鉴] 悬浮窗挂载失败', error);
      closeWindow();
    }
  });
  $iframe.appendTo('body');

  $('#wxhl-zyk-orb').hide();
  void fillEntries();
}

function closeWindow() {
  vueApp?.unmount();
  vueApp = null;
  destroyTeleportedStyle?.();
  destroyTeleportedStyle = null;
  $win?.remove();
  $win = null;
  store.open = false;
  store.view = 'list';
  store.selected = null;
  $('#wxhl-zyk-orb').show();
}

/** 新野兽派方块入口按钮：酒馆页面 DOM，只能内联样式（样式隔离），触摸拖动由 mobile-compat.js 接管 */
function buildOrb() {
  if (hostDoc.getElementById('wxhl-zyk-orb')) return;
  const orb = hostDoc.createElement('button');
  orb.id = 'wxhl-zyk-orb';
  orb.type = 'button';
  orb.textContent = '资源库';
  orb.title = '打开资源库图鉴';
  Object.assign(orb.style, {
    position: 'fixed',
    right: '14px',
    bottom: '14px',
    zIndex: '2147483640',
    width: '64px',
    height: '64px',
    padding: '0',
    border: '3px solid #000',
    background: '#fff',
    color: '#000',
    fontSize: '14px',
    fontWeight: '900',
    fontFamily: '"Courier New", ui-monospace, monospace',
    boxShadow: '4px 4px 0 0 #000',
    cursor: 'pointer',
  });
  orb.addEventListener('click', () => openWindow());
  hostDoc.body.appendChild(orb);
}

/** 重载按钮：原生 DOM 兜底，即使 vue 渲染半死也点得到（参照 wxhl-003） */
function buildReloadButton() {
  if (hostDoc.getElementById('wxhl-zyk-reload')) return;
  const btn = hostDoc.createElement('button');
  btn.id = 'wxhl-zyk-reload';
  btn.type = 'button';
  btn.textContent = '↻';
  btn.title = '重载资源库图鉴';
  Object.assign(btn.style, {
    position: 'fixed',
    left: '12px',
    bottom: '12px',
    zIndex: '2147483640',
    width: '34px',
    height: '34px',
    padding: '0',
    border: '3px solid #000',
    background: '#fff',
    color: '#000',
    fontSize: '16px',
    lineHeight: '1',
    cursor: 'pointer',
    boxShadow: '3px 3px 0 0 #000',
    opacity: '.5',
  });
  btn.addEventListener('mouseenter', () => (btn.style.opacity = '1'));
  btn.addEventListener('mouseleave', () => (btn.style.opacity = '.5'));
  btn.addEventListener('click', () => window.location.reload());
  hostDoc.body.appendChild(btn);
}

function init() {
  setupWindowCtl();
  buildOrb();
  buildReloadButton();
  console.info('[资源库图鉴] 已加载');
}

$(() => {
  errorCatched(init)();
});

$(window).on('pagehide', () => {
  closeWindow();
  $('#wxhl-zyk-orb').remove();
  $('#wxhl-zyk-reload').remove();
});
