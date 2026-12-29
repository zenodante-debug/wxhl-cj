<script setup lang="ts">
import { BUILD_BASES, GENERIC_TAG } from './resource';
import { CATEGORIES, store } from './store';

const BASE_OPTIONS = ['全部', GENERIC_TAG, ...BUILD_BASES.map(b => b.name)];

/** 搜索防抖：1087 条 × 约 3.6KB 正文的全文匹配不跟随每次击键（低端手机会掉帧），150ms 后统一过滤 */
let searchTimer: ReturnType<typeof setTimeout> | null = null;
let searchInput = ref(store.search);

function onSearchInput(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  searchInput.value = value;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    store.search = value;
    store.page = 1;
  }, 150);
}

function resetPage() {
  store.page = 1;
}
</script>

<template>
  <div class="flex-none">
    <div class="px-3 pb-1.5 pt-2.5">
      <input
        :value="searchInput"
        class="w-full border-[3px] border-black bg-white px-2.5 py-1.5 font-mono text-sm outline-none focus:shadow-[4px_4px_0_0_#000]"
        placeholder="搜索资源名 / 正文关键词…"
        @input="onSearchInput"
      >
    </div>
    <div class="flex flex-col gap-1.5 border-b-[3px] border-black px-3 pb-2">
      <div class="flex items-start gap-1.5">
        <span class="flex-none pt-1 text-xs font-black tracking-widest">载体</span>
        <div class="flex min-w-0 flex-wrap gap-1.5">
          <button
            v-for="cat in CATEGORIES"
            :key="cat"
            class="flex-none whitespace-nowrap border-2 border-black bg-white px-2 py-0.5 text-xs font-bold transition-all duration-150 ease-out hover:-translate-x-px hover:-translate-y-px hover:bg-[#ffff00] hover:shadow-[3px_3px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            :class="{ '!bg-black !text-white hover:!bg-[#ff006e]': store.filterCategory === cat }"
            @click="((store.filterCategory = cat), resetPage())"
          >
            {{ cat }}
          </button>
        </div>
      </div>
      <div class="flex items-start gap-1.5">
        <span class="flex-none pt-1 text-xs font-black tracking-widest">构筑</span>
        <div class="flex min-w-0 flex-nowrap gap-1.5 overflow-x-auto pb-1">
          <button
            v-for="base in BASE_OPTIONS"
            :key="base"
            class="flex-none whitespace-nowrap border-2 border-black bg-white px-2 py-0.5 text-xs font-bold transition-all duration-150 ease-out hover:-translate-x-px hover:-translate-y-px hover:bg-[#ffff00] hover:shadow-[3px_3px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            :class="{ '!bg-black !text-white hover:!bg-[#ff006e]': store.filterBase === base }"
            @click="((store.filterBase = base), resetPage())"
          >
            {{ base }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
