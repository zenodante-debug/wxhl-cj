<script setup lang="ts">
import DetailView from './DetailView.vue';
import FilterBar from './FilterBar.vue';
import ResourceCard from './ResourceCard.vue';
import type { ResourceEntry } from './resource';
import { applyFontScale, filterEntries, store } from './store';
import { windowCtl } from './windowCtl';

const PAGE_SIZE = 48;

/** 悬浮窗 iframe 自身的 document（index.ts 挂载时 provide；组件代码运行在脚本 iframe realm，全局 document 不是悬浮窗的） */
const iframeDoc = inject<Document>('iframeDoc')!;

watchEffect(() => applyFontScale(iframeDoc));

const filtered = computed(() =>
  filterEntries(store.entries, { category: store.filterCategory, base: store.filterBase, search: store.search }),
);
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)));
const pagedEntries = computed(() => {
  const page = Math.min(store.page, pageCount.value);
  return filtered.value.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
});

/** 多分支条目在当前构筑筛选下命中的分支名 */
function hitBranchesOf(entry: ResourceEntry): string[] {
  if (store.filterBase === '全部' || !entry.branches) return [];
  return Object.entries(entry.branches)
    .filter(([, base]) => base === store.filterBase)
    .map(([branch]) => branch);
}

function openDetail(entry: ResourceEntry) {
  store.selected = entry;
  store.view = 'detail';
}

function adjustFont(delta: number) {
  store.fontScale = Math.min(1.5, Math.max(0.8, Number((store.fontScale + delta).toFixed(2))));
}

/** 桌面端标题栏拖动：setPointerCapture 保证指针移出 iframe 后事件仍到达（指回 index.ts 操作宿主页面上的 iframe 元素） */
let dragging = false;

function onTitlebarPointerDown(event: PointerEvent) {
  if ((event.target as HTMLElement).closest('button')) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;
  dragging = true;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  windowCtl.dragStart(event.clientX, event.clientY);
}

function onTitlebarPointerMove(event: PointerEvent) {
  if (!dragging) return;
  windowCtl.dragMove(event.clientX, event.clientY);
}

function onTitlebarPointerUp() {
  if (!dragging) return;
  dragging = false;
  windowCtl.dragEnd();
}
</script>

<template>
  <div class="flex h-full flex-col border-4 border-black bg-white font-mono text-black">
    <div
      class="flex flex-none select-none items-center gap-2 bg-black px-3 py-2 text-white"
      style="cursor: grab; touch-action: none"
      @pointerdown="onTitlebarPointerDown"
      @pointermove="onTitlebarPointerMove"
      @pointerup="onTitlebarPointerUp"
      @pointercancel="onTitlebarPointerUp"
    >
      <span class="min-w-0 flex-1 text-base font-black tracking-widest">资源库图鉴</span>
      <button
        class="border-2 border-white bg-white px-2 py-0.5 text-xs font-black text-black transition-all duration-150 ease-out hover:bg-[#ffff00] active:translate-x-[2px] active:translate-y-[2px]"
        title="缩小字体"
        @click="adjustFont(-0.1)"
      >
        A-
      </button>
      <button
        class="border-2 border-white bg-white px-2 py-0.5 text-xs font-black text-black transition-all duration-150 ease-out hover:bg-[#ffff00] active:translate-x-[2px] active:translate-y-[2px]"
        title="放大字体"
        @click="adjustFont(0.1)"
      >
        A+
      </button>
      <button
        class="border-2 border-white bg-white px-2 py-0.5 text-xs font-black text-black transition-all duration-150 ease-out hover:bg-[#ff006e] hover:text-white active:translate-x-[2px] active:translate-y-[2px]"
        title="关闭"
        @click="windowCtl.close()"
      >
        ✕
      </button>
    </div>

    <template v-if="store.view === 'list'">
      <div v-if="store.loading" class="flex-1 p-4 font-black">读取世界书中…</div>
      <div
        v-else-if="store.error"
        class="m-4 border-4 border-black bg-[#ff9500] p-4 font-black shadow-[4px_4px_0_0_#000]"
      >
        {{ store.error }}
      </div>
      <template v-else>
        <FilterBar />
        <div class="flex-none px-3 pt-1.5 text-[0.72em] tracking-wider text-neutral-600">
          命中 {{ filtered.length }} / {{ store.entries.length }} 条
        </div>
        <div
          class="grid min-h-0 flex-1 auto-rows-min grid-cols-1 gap-3.5 overflow-y-auto p-3 md:grid-cols-2 lg:grid-cols-3"
        >
          <ResourceCard
            v-for="entry in pagedEntries"
            :key="entry.id"
            :entry="entry"
            :hit-branches="hitBranchesOf(entry)"
            @click="openDetail(entry)"
          />
          <div v-if="filtered.length === 0" class="col-span-full p-10 text-center font-black">
            没有命中的资源
            <div class="mt-2 text-sm font-normal">换个关键词或筛选条件试试</div>
          </div>
        </div>
        <div class="flex flex-none items-center justify-center gap-3 border-t-[3px] border-black px-3 py-2">
          <button
            class="border-[3px] border-black bg-white px-3 py-1 text-xs font-black shadow-[3px_3px_0_0_#000] transition-all duration-150 ease-out hover:bg-[#ffff00] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="store.page <= 1"
            @click="store.page--"
          >
            ← 上一页
          </button>
          <span class="text-xs font-bold">{{ Math.min(store.page, pageCount) }} / {{ pageCount }}</span>
          <button
            class="border-[3px] border-black bg-white px-3 py-1 text-xs font-black shadow-[3px_3px_0_0_#000] transition-all duration-150 ease-out hover:bg-[#ffff00] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="store.page >= pageCount"
            @click="store.page++"
          >
            下一页 →
          </button>
        </div>
      </template>
    </template>

    <DetailView v-else />
  </div>
</template>
