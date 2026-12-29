<script setup lang="ts">
import { renderResourceMarkdown } from './markdown';
import { store } from './store';

const rendered = computed(() => (store.selected ? renderResourceMarkdown(store.selected.content) : ''));

function back() {
  store.view = 'list';
  store.selected = null;
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <div class="flex flex-none items-center gap-2.5 border-b-[3px] border-black px-3 py-2">
      <button
        class="border-[3px] border-black bg-[#ff006e] px-3 py-1 text-sm font-black text-white shadow-[4px_4px_0_0_#000] transition-all duration-150 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
        @click="back"
      >
        ← 返回
      </button>
      <span class="min-w-0 text-sm font-black">{{ store.selected?.category }}｜{{ store.selected?.name }}</span>
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto p-3.5 text-[0.85em] leading-relaxed" v-html="rendered"></div>
  </div>
</template>

<style scoped>
/* v-html 内容的标题与列表样式（表格与 .md-tagline 在 index.css 全局定义） */
:deep(h3) {
  font-weight: 900;
  font-size: 1.15em;
  margin: 1.1em 0 0.4em;
  border-bottom: 3px solid #000;
  padding-bottom: 3px;
}
:deep(h3:first-child) {
  margin-top: 0;
}
:deep(h4) {
  font-weight: 900;
  font-size: 1em;
  margin: 0.9em 0 0.3em;
}
:deep(p) {
  margin: 0.5em 0;
}
:deep(ul) {
  margin: 0.4em 0;
  padding-left: 1.4em;
  list-style: disc;
}
</style>
