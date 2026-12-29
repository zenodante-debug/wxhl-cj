<script setup lang="ts">
import type { ResourceEntry } from './resource';

const props = defineProps<{
  entry: ResourceEntry;
  /** 当前构筑筛选下命中的分支名（仅多分支条目在非「全部」筛选时有值） */
  hitBranches: string[];
}>();

/** 11 个大类轮流使用 style kit 强调色 */
const CATEGORY_COLORS: Record<string, string> = {
  血统: '#ff006e',
  改造: '#00d9ff',
  瞳术: '#ff9500',
  称号: '#ccff00',
  流派: '#ffff00',
  技艺: '#ff006e',
  修真: '#00d9ff',
  魔导书: '#ff9500',
  能量池: '#ccff00',
  物品: '#ffff00',
  专长: '#00d9ff',
};

const chipColor = computed(() => CATEGORY_COLORS[props.entry.category] ?? '#ffffff');
const chipTextDark = computed(() => chipColor.value !== '#ff006e');
</script>

<template>
  <div
    class="flex cursor-pointer flex-col gap-1.5 border-[3px] border-black bg-white p-2.5 shadow-[4px_4px_0_0_#000] transition-all duration-150 ease-out hover:-translate-x-[3px] hover:-translate-y-[3px] hover:bg-[#ffff00] hover:shadow-[8px_8px_0_0_#ff006e] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
  >
    <div class="flex items-start gap-2">
      <span class="min-w-0 flex-1 break-all text-sm font-black">{{ entry.name }}</span>
      <span
        class="flex-none border-2 border-black px-1.5 py-px text-[0.68em] font-black tracking-wider"
        :style="{ background: chipColor, color: chipTextDark ? '#000' : '#fff' }"
      >
        {{ entry.category }}
      </span>
    </div>
    <div class="text-[0.72em] leading-relaxed text-neutral-700">
      <div>{{ entry.quality || '—' }}</div>
      <div>{{ entry.tiers || '—' }}</div>
    </div>
    <div class="line-clamp-2 text-[0.78em] leading-relaxed">{{ entry.summary }}</div>
    <div class="flex flex-wrap gap-1">
      <span
        v-for="tag in entry.tags"
        :key="tag"
        class="border-2 border-black bg-[#00d9ff] px-1.5 py-px text-[0.66em] font-bold tracking-wider"
      >
        {{ tag }}
      </span>
      <span
        v-for="branch in hitBranches"
        :key="branch"
        class="border-2 border-black bg-[#ff9500] px-1.5 py-px text-[0.66em] font-bold tracking-wider"
      >
        命中: {{ branch }}
      </span>
    </div>
  </div>
</template>
