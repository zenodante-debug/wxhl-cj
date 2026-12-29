import { createMemoryHistory, createRouter } from 'vue-router';
import App from './App.vue';
import MainGame from './components/MainGame.vue';
import NewGame from './components/NewGame.vue';
import TitleScreen from './components/TitleScreen.vue';
import './index.css';
import { expandEntriesForCreation, slotCandidates } from './picker';
import { store } from './store';
import nrSource, { candidateWorldbookNames, listAllWorldbookNames, resolveWorldbookNames } from './worldbookSource';
import { loadResources, loadResourcesFromNames } from '../wxhl-zyk/worldbook';

const routes = [
  { path: '/', component: TitleScreen },
  { path: '/new-game', component: NewGame },
  { path: '/main', component: MainGame },
];

/** 载入资源库；失败写 store.error（槽位选取器显示错误态并允许回退自由输入） */
async function fillResources() {
  store.loading = true;
  store.error = '';
  try {
    const names = resolveWorldbookNames();
    const bookList = [names.primary, ...names.additional].filter((name): name is string => Boolean(name));
    console.info('[捏人] 世界书来源（角色卡主要+附加+全局+聊天链接+资源库候选）:', bookList);
    let entries = await loadResources(nrSource);
    if (entries.length === 0) {
      // 附加世界书可能在 iframe 刚挂载时尚未注册；稍等重试一次（会重新解析世界书来源）
      console.info('[捏人] 首次未读到资源条目，500ms 后重试（附加世界书可能尚未就绪）');
      await new Promise(resolve => setTimeout(resolve, 500));
      entries = await loadResources(nrSource);
    }
    let fallbackNote = '';
    let fallbackTried: string[] = [];
    if (entries.length === 0) {
      // 最后兜底：不依赖绑定关系，按名称扫描全部候选世界书（含附加书未返回的情况）
      fallbackTried = candidateWorldbookNames(
        listAllWorldbookNames(),
        { primary: null, additional: [] },
        {
          fallbackToAll: true,
        },
      );
      if (fallbackTried.length > 0) {
        console.info('[捏人] 绑定来源仍无资源，扫描候选世界书:', fallbackTried);
        entries = await loadResourcesFromNames(nrSource, fallbackTried);
        if (entries.length > 0) fallbackNote = `（已从候选世界书兜底：${fallbackTried.join('、')}）`;
      }
    }
    store.entries = expandEntriesForCreation(entries);
    if (entries.length === 0) {
      const tried = fallbackTried.length > 0 ? `；候选兜底：${fallbackTried.join('、')}` : '';
      store.error = `未找到资源条目（已读取世界书：${bookList.join('、') || '无'}${tried}）。请确认《无限回廊》主书或资源库已绑定：角色卡主要/附加世界书、全局世界书、或当前聊天链接，任一位置均可`;
    } else {
      if (fallbackNote) console.info(`[捏人] 资源库已载入（兜底）${fallbackNote}`);
      console.info(`[捏人] 资源库已载入 ${entries.length} 条（系列展开后 ${store.entries.length} 条）；槽位候选:`, {
        血统: slotCandidates(store.entries, 'bloodline').length,
        天赋: slotCandidates(store.entries, 'talent').length,
        装备: slotCandidates(store.entries, 'gear').length,
        职业: slotCandidates(store.entries, 'profession').length,
      });
    }
  } catch (error) {
    store.error = `读取世界书失败：${error}`;
    console.error('[捏人] 读取世界书失败', error);
  } finally {
    store.loading = false;
  }
}

function boot() {
  const appEl = document.getElementById('app');
  if (!appEl) throw new Error('#app 挂载点缺失');

  // CDN vendor 缺失 → 白屏前留下血红错误文案（不依赖 Vue 渲染）
  const win = window as unknown as { Vue?: unknown; VueRouter?: unknown; $?: unknown };
  const missing = [!win.Vue && 'vue', !win.VueRouter && 'vue-router', !win.$ && 'jquery'].filter(Boolean).join('、');
  if (missing) {
    appEl.innerHTML = `<div style="margin:32px;padding:16px;border:2px solid #7a1818;color:#a02020;font-family:serif;background:#0a0705">CDN 依赖加载失败（${missing}）。请检查网络后刷新本楼层。</div>`;
    console.error(`[捏人] CDN 依赖加载失败：${missing}`);
    return;
  }

  // createRouter 放 boot 内而非模块顶层：vendor 检查必须先于任何 vue/vue-router 调用，
  // 否则 CDN 缺失时模块求值阶段就崩溃，上面的错误文案来不及渲染
  const router = createRouter({ history: createMemoryHistory(), routes });
  createApp(App).use(router).mount(appEl);
  void fillResources();
  console.info('[捏人] 界面已加载');
}

$(() => {
  errorCatched(boot)();
});
