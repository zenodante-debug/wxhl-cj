<script setup lang="ts">
import type { FeatItem, TraitItem } from '../traitsData';
import { disabledReason, type TraitsIds } from '../traitsRules';

interface PoolGroup {
  name: string;
  items: Array<TraitItem | FeatItem>;
}

const props = withDefaults(
  defineProps<{
    title: string;
    tone: 'cost' | 'gain' | 'feat';
    count: number;
    groups: PoolGroup[];
    selected: string[];
    ids: TraitsIds;
    collapsed: boolean;
    /** 窄屏切页签模式已由顶部页签承担池名，隐藏重复段头省出纵向高度 */
    hideHead?: boolean;
  }>(),
  { hideHead: false },
);

defineEmits<{ toggle: [id: string]; 'update:collapsed': [value: boolean] }>();

/** 分组筛选：'' 表示全部，选中某个维度名则只看该维度（332 条正面特质时手机单手快速定位） */
const activeGroup = ref('');

const cleanName = (raw: string) => raw.replace(/^第[一二三四五六七八九十]+(?:维度|组)_/, '');

const groupChips = computed(() =>
  props.groups.map(group => ({
    raw: group.name,
    label: cleanName(group.name),
    count: group.items.length,
    picked: group.items.filter(item => props.selected.includes(item.id)).length,
  })),
);

watch(
  () => props.groups,
  next => {
    if (activeGroup.value && !next.some(group => group.name === activeGroup.value)) {
      activeGroup.value = '';
    }
  },
);

const visibleGroups = computed(() =>
  activeGroup.value ? props.groups.filter(group => group.name === activeGroup.value) : props.groups,
);

const rows = computed(() =>
  visibleGroups.value.map(group => ({
    name: cleanName(group.name),
    items: group.items.map(item => {
      const feat = 'tier' in item;
      const mythicTier = !feat
        ? item.points <= -30
          ? '神话'
          : item.points <= -20
            ? '破格'
            : item.points <= -10
              ? '异数'
              : ''
        : '';
      return {
        id: item.id,
        name: item.name,
        effect: feat ? (item.tier === 1 ? '一阶基础专长' : `二阶进阶 · ${item.advancesFrom.join('/')}`) : item.effect,
        price: feat ? `${item.cost}点` : item.priceLabel,
        tier2: feat && item.tier === 2,
        mythic: Boolean(mythicTier),
        mythicTier,
        disabled: disabledReason(props.ids, item),
        selected: props.selected.includes(item.id),
      };
    }),
  })),
);

function toggleGroupFilter(raw: string) {
  activeGroup.value = activeGroup.value === raw ? '' : raw;
}
</script>

<template>
  <section class="ts-root" :class="[`ts-tone-${tone}`, { 'is-collapsed': collapsed }]">
    <button v-if="!hideHead" type="button" class="ts-head" @click="$emit('update:collapsed', !collapsed)">
      <span class="ts-title">{{ title }}</span>
      <span class="ts-count">{{ count }}</span>
      <span class="ts-chevron">{{ collapsed ? '▸' : '▾' }}</span>
    </button>
    <div v-if="!collapsed" class="ts-body">
      <div v-if="groupChips.length > 1" class="ts-filter-bar" role="region" aria-label="分组筛选">
        <button
          type="button"
          class="ts-filter-chip"
          :class="{ 'is-active': activeGroup === '' }"
          @click="activeGroup = ''"
        >
          全部
        </button>
        <button
          v-for="chip in groupChips"
          :key="chip.raw"
          type="button"
          class="ts-filter-chip"
          :class="{ 'is-active': activeGroup === chip.raw, 'has-picked': chip.picked > 0 }"
          @click="toggleGroupFilter(chip.raw)"
        >
          {{ chip.label }}<span v-if="chip.picked > 0" class="ts-filter-badge">{{ chip.picked }}</span>
        </button>
      </div>

      <div v-if="rows.length === 0" class="ts-empty">没有匹配的条目</div>
      <div v-for="group in rows" :key="group.name" class="ts-group">
        <div class="ts-group-head">{{ group.name }}</div>
        <button
          v-for="row in group.items"
          :key="row.id"
          type="button"
          class="ts-item"
          :class="{ 'is-selected': row.selected, 'is-disabled': Boolean(row.disabled), 'is-mythic': row.mythic }"
          :disabled="Boolean(row.disabled)"
          :title="row.effect"
          @click="$emit('toggle', row.id)"
        >
          <span class="ts-main">
            <span class="ts-name">
              <span v-if="row.selected" class="ts-diamond">◆</span>{{ row.name }}
              <span v-if="row.tier2" class="ts-t2">二阶</span>
              <span v-if="row.mythicTier" class="ts-mythic">{{ row.mythicTier }}</span>
            </span>
            <span class="ts-effect">{{ row.effect }}</span>
            <span v-if="row.disabled" class="ts-reason">{{ row.disabled }}</span>
          </span>
          <span class="ts-right">
            <span class="ts-price" :class="{ 'is-t2': row.tier2, 'is-mythic': row.mythic }">{{ row.price }}</span>
            <span v-if="row.selected" class="ts-picked-tag">已选</span>
          </span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ts-root {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(120, 50, 20, 0.28);
  background: rgba(8, 4, 3, 0.55);
  overflow: hidden;
}
.ts-root.is-collapsed {
  flex: 0 0 auto;
}
.ts-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  background: rgba(5, 2, 1, 0.6);
  border: none;
  border-bottom: 1px solid rgba(120, 50, 20, 0.25);
  cursor: pointer;
  text-align: left;
}
.ts-title {
  font-family: var(--font-display);
  font-size: 1rem;
  letter-spacing: 2px;
  color: var(--amber);
}
.ts-count {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--chalk-dim);
  border: 1px solid rgba(120, 50, 20, 0.35);
  padding: 0 6px;
  line-height: 1.5;
}
.ts-chevron {
  margin-left: auto;
  font-size: 0.8rem;
  color: var(--amber-dim);
}
.ts-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 6px 8px 8px;
}
.ts-body::-webkit-scrollbar {
  width: 3px;
}
.ts-body::-webkit-scrollbar-thumb {
  background: rgba(120, 50, 20, 0.3);
  border-radius: 2px;
}
.ts-filter-bar {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  padding: 2px 0 8px;
  margin-bottom: 4px;
  scrollbar-width: none;
}
.ts-filter-bar::-webkit-scrollbar {
  display: none;
}
.ts-filter-chip {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  background: rgba(12, 7, 5, 0.82);
  border: 1px solid var(--iron);
  color: var(--chalk-dim);
  font-family: var(--font-body);
  font-size: 0.74rem;
  cursor: pointer;
  white-space: nowrap;
}
.ts-filter-chip.has-picked {
  border-color: rgba(224, 192, 128, 0.45);
  color: var(--amber-dim);
}
.ts-filter-chip.is-active {
  border-color: var(--blood-bright);
  background: rgba(42, 14, 10, 0.92);
  color: var(--emerge);
}
.ts-filter-badge {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  color: var(--bg-void);
  background: var(--amber);
  padding: 0 4px;
  line-height: 1.4;
}
.ts-group + .ts-group {
  margin-top: 6px;
}
.ts-empty {
  padding: 14px 8px;
  font-family: var(--font-body);
  font-size: 0.8rem;
  font-style: italic;
  color: var(--chalk-dim);
  text-align: center;
}
.ts-group-head {
  font-family: var(--font-mono);
  font-size: 0.76rem;
  letter-spacing: 1px;
  color: var(--amber-dim);
  opacity: 0.9;
  padding: 3px 2px 4px;
  border-bottom: 1px dashed rgba(120, 50, 20, 0.25);
  margin-bottom: 5px;
}
.ts-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  padding: 8px 10px;
  margin-bottom: 5px;
  background: rgba(10, 6, 4, 0.72);
  border: 1px solid var(--iron);
  border-left: 2px solid rgba(180, 120, 60, 0.35);
  color: var(--chalk);
  cursor: pointer;
  text-align: left;
  transition: all 0.16s;
}
.ts-tone-gain .ts-item {
  border-left-color: rgba(224, 192, 128, 0.4);
}
.ts-tone-feat .ts-item {
  border-left-color: rgba(160, 30, 20, 0.45);
}
.ts-item:hover:not(:disabled) {
  border-color: var(--blood-bright);
  transform: translateX(2px);
  box-shadow: 0 0 8px rgba(160, 30, 20, 0.18);
}
.ts-item.is-selected {
  border-color: var(--amber);
  border-left: 3px solid var(--amber);
  background: rgba(46, 20, 12, 0.86);
  box-shadow:
    0 0 10px rgba(160, 30, 20, 0.24),
    inset 0 0 14px rgba(224, 192, 128, 0.1);
}
.ts-item.is-selected .ts-name {
  color: var(--emerge);
}
.ts-item:disabled {
  cursor: not-allowed;
}
.ts-item.is-disabled {
  opacity: 0.42;
}
.ts-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ts-name {
  font-family: var(--font-display);
  font-size: 0.95rem;
  letter-spacing: 1px;
  color: var(--chalk);
}
.ts-diamond {
  color: var(--amber);
  font-size: 0.66rem;
  margin-right: 4px;
}
.ts-t2 {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: var(--blood-wet);
  border: 1px solid rgba(160, 32, 32, 0.5);
  padding: 0 3px;
  margin-left: 4px;
}
.ts-mythic {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: var(--bg-void);
  background: var(--amber);
  border: 1px solid var(--amber);
  padding: 0 4px;
  margin-left: 5px;
  letter-spacing: 1px;
  vertical-align: middle;
}
.ts-item.is-mythic {
  border-left: 3px solid var(--amber);
  background: rgba(28, 16, 8, 0.78);
}
.ts-item.is-mythic .ts-effect {
  -webkit-line-clamp: 3;
}
.ts-price.is-mythic {
  color: var(--amber);
  text-shadow: 0 0 8px rgba(224, 192, 128, 0.32);
}
.ts-effect {
  font-family: var(--font-body);
  font-size: 0.82rem;
  line-height: 1.42;
  color: var(--chalk-dim);
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  word-break: break-word;
}
.ts-item.is-selected .ts-effect {
  -webkit-line-clamp: unset;
  color: var(--chalk);
}
.ts-reason {
  font-family: var(--font-body);
  font-size: 0.74rem;
  font-style: italic;
  color: var(--blood-wet);
}
.ts-right {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  padding-top: 1px;
}
.ts-price {
  font-family: var(--font-mono);
  font-size: 0.86rem;
  font-weight: bold;
  color: var(--blood-wet);
}
.ts-picked-tag {
  font-family: var(--font-mono);
  font-size: 0.62rem;
  color: var(--bg-void);
  background: var(--amber);
  padding: 1px 5px;
  line-height: 1.3;
}
.ts-tone-gain .ts-price {
  color: var(--amber);
}
.ts-tone-feat .ts-price {
  color: var(--amber);
}
.ts-price.is-t2 {
  color: var(--blood-wet);
}
@media (max-width: 900px) {
  .ts-filter-bar {
    position: sticky;
    top: 0;
    z-index: 6;
    background: rgba(8, 5, 3, 0.96);
    padding: 4px 0 6px;
    border-bottom: 1px solid rgba(120, 50, 20, 0.22);
  }
  .ts-filter-chip {
    padding: 5px 10px;
    min-height: 32px;
    font-size: 0.78rem;
  }
  .ts-group-head {
    font-size: 0.82rem;
    padding: 6px 2px 4px;
  }
  .ts-item {
    gap: 8px;
    padding: 10px 10px;
    margin-bottom: 6px;
  }
  .ts-item:hover:not(:disabled) {
    transform: none;
  }
  .ts-name {
    font-size: 0.98rem;
    line-height: 1.35;
  }
  .ts-effect {
    font-size: 0.84rem;
    line-height: 1.45;
    -webkit-line-clamp: 3;
  }
  .ts-reason {
    font-size: 0.78rem;
  }
  .ts-price {
    font-size: 0.9rem;
  }
  .ts-t2 {
    font-size: 0.64rem;
  }
}
</style>
