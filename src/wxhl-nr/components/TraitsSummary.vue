<script setup lang="ts">
import { FEAT_BY_ID, TRAIT_BY_ID } from '../traitsData';
import type { PointsSummary, TraitsIds } from '../traitsRules';

const props = withDefaults(
  defineProps<{
    ids: TraitsIds;
    summary: PointsSummary;
    /** 窄屏切到「已选」整页时隐藏底部重复的横向标签条 */
    hideCompactChips?: boolean;
  }>(),
  { hideCompactChips: false },
);

const emit = defineEmits<{
  remove: [kind: 'positive' | 'negative' | 'feat', id: string];
  inspect: [];
}>();

const total = computed(() => props.ids.positive.length + props.ids.negative.length + props.ids.feats.length);

interface PickedChip {
  kind: 'positive' | 'negative' | 'feat';
  id: string;
  name: string;
  price: string;
}

const pickedChips = computed<PickedChip[]>(() => [
  ...props.ids.positive.map(id => ({
    kind: 'positive' as const,
    id,
    name: TRAIT_BY_ID[id]?.name ?? id,
    price: TRAIT_BY_ID[id]?.priceLabel ?? '',
  })),
  ...props.ids.negative.map(id => ({
    kind: 'negative' as const,
    id,
    name: TRAIT_BY_ID[id]?.name ?? id,
    price: TRAIT_BY_ID[id]?.priceLabel ?? '',
  })),
  ...props.ids.feats.map(id => ({
    kind: 'feat' as const,
    id,
    name: FEAT_BY_ID[id]?.name ?? id,
    price: FEAT_BY_ID[id] ? `${FEAT_BY_ID[id].cost}点` : '',
  })),
]);

function nameOf(id: string): string {
  return TRAIT_BY_ID[id]?.name ?? FEAT_BY_ID[id]?.name ?? id;
}

function priceOf(kind: 'positive' | 'negative' | 'feat', id: string): string {
  if (kind === 'feat') return FEAT_BY_ID[id] ? `${FEAT_BY_ID[id].cost}点` : '';
  return TRAIT_BY_ID[id]?.priceLabel ?? '';
}
</script>

<template>
  <aside class="tss-root">
    <!-- 窄屏/手机常驻底栏：实时点数 + 一键看全部已选 + 横向可见已选标签条 -->
    <div class="tss-compact">
      <div class="tss-compact-top">
        <span class="tss-compact-math">
          剩余 <b :class="{ bad: summary.remaining < 0 }">{{ summary.remaining }}</b> 点 · {{ summary.up }} UP
        </span>
        <span v-if="summary.remaining < 0" class="tss-compact-bad">超额!</span>
        <button type="button" class="tss-toggle" @click="emit('inspect')">
          已选 {{ total }} 项 ▸
        </button>
      </div>
      <div v-if="!hideCompactChips && total > 0" class="tss-ribbon" aria-label="已选特质与专长">
        <button
          v-for="chip in pickedChips"
          :key="`${chip.kind}-${chip.id}`"
          type="button"
          class="tss-pill"
          :class="`is-${chip.kind}`"
          :title="`点击移除：${chip.name}`"
          @click="emit('remove', chip.kind, chip.id)"
        >
          <span class="tss-pill-name">{{ chip.name }}</span>
          <span class="tss-pill-price">{{ chip.price }}</span>
          <span class="tss-pill-x">✕</span>
        </button>
      </div>
    </div>

    <!-- 桌面端右侧栏 -->
    <div class="tss-detail">
      <div class="tss-head">已 选（{{ total }}）</div>
      <p v-if="total === 0" class="tss-empty">尚未选择任何特质或专长</p>
      <template v-else>
        <div v-if="ids.positive.length" class="tss-group">
          <div class="tss-group-title">正面特质（{{ ids.positive.length }}）</div>
          <button
            v-for="id in ids.positive"
            :key="id"
            type="button"
            class="tss-chip tss-chip-cost"
            @click="emit('remove', 'positive', id)"
          >
            <span class="tss-chip-x">✕</span>
            <span class="tss-chip-name">{{ nameOf(id) }}</span>
            <span class="tss-chip-price">{{ priceOf('positive', id) }}</span>
          </button>
        </div>
        <div v-if="ids.negative.length" class="tss-group">
          <div class="tss-group-title">负面特质（{{ ids.negative.length }}）</div>
          <button
            v-for="id in ids.negative"
            :key="id"
            type="button"
            class="tss-chip tss-chip-gain"
            @click="emit('remove', 'negative', id)"
          >
            <span class="tss-chip-x">✕</span>
            <span class="tss-chip-name">{{ nameOf(id) }}</span>
            <span class="tss-chip-price is-gain">{{ priceOf('negative', id) }}</span>
          </button>
        </div>
        <div v-if="ids.feats.length" class="tss-group">
          <div class="tss-group-title">开局专长（{{ ids.feats.length }}）</div>
          <button
            v-for="id in ids.feats"
            :key="id"
            type="button"
            class="tss-chip tss-chip-feat"
            @click="emit('remove', 'feat', id)"
          >
            <span class="tss-chip-x">✕</span>
            <span class="tss-chip-name">{{ nameOf(id) }}</span>
            <span class="tss-chip-price">{{ priceOf('feat', id) }}</span>
          </button>
        </div>
      </template>

      <div class="tss-math">
        <div class="tss-row"><span>初始</span><span class="tss-num">5</span></div>
        <div class="tss-row">
          <span>负面</span><span class="tss-num tss-gain">+{{ summary.neg }}</span>
        </div>
        <div class="tss-row">
          <span>正面</span><span class="tss-num tss-cost">−{{ summary.pos }}</span>
        </div>
        <div class="tss-row">
          <span>专长</span><span class="tss-num tss-cost">−{{ summary.feat }}</span>
        </div>
        <div class="tss-row tss-row-total">
          <span>剩余</span>
          <span class="tss-num" :class="{ bad: summary.remaining < 0 }">{{ summary.remaining }} 点</span>
        </div>
        <div class="tss-row tss-row-up">
          <span>折算</span><span class="tss-num">{{ summary.up }} UP</span>
        </div>
      </div>
      <p v-if="summary.remaining < 0" class="tss-warn">点数超额：请减少正面特质或专长</p>
    </div>
  </aside>
</template>

<style scoped>
.tss-root {
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(120, 50, 20, 0.28);
  background: rgba(8, 4, 3, 0.6);
  overflow: hidden;
}
.tss-compact {
  display: none;
}
.tss-detail {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 8px 10px 10px;
}
.tss-detail::-webkit-scrollbar {
  width: 3px;
}
.tss-detail::-webkit-scrollbar-thumb {
  background: rgba(120, 50, 20, 0.3);
  border-radius: 2px;
}
.tss-head {
  font-family: var(--font-display);
  font-size: 0.95rem;
  letter-spacing: 3px;
  color: var(--amber);
  padding-bottom: 5px;
  margin-bottom: 7px;
  border-bottom: 1px solid rgba(180, 120, 60, 0.22);
}
.tss-empty {
  font-family: var(--font-body);
  font-size: 0.76rem;
  color: var(--chalk-dim);
  font-style: italic;
  margin: 0 0 8px;
}
.tss-group {
  margin-bottom: 7px;
}
.tss-group-title {
  font-family: var(--font-mono);
  font-size: 0.66rem;
  letter-spacing: 1px;
  color: var(--amber-dim);
  margin-bottom: 4px;
}
.tss-chip {
  display: flex;
  align-items: center;
  gap: 5px;
  width: 100%;
  padding: 5px 6px;
  margin-bottom: 4px;
  background: rgba(10, 6, 4, 0.7);
  border: 1px solid var(--iron);
  color: var(--chalk);
  font-family: var(--font-body);
  font-size: 0.78rem;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s;
}
.tss-chip:hover {
  border-color: var(--blood-bright);
  color: var(--emerge);
}
.tss-chip-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tss-chip-price {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--blood-wet);
}
.tss-chip-price.is-gain {
  color: var(--amber);
}
.tss-chip-x {
  color: var(--blood-bright);
  font-size: 0.68rem;
  flex-shrink: 0;
}
.tss-chip-cost {
  border-left: 2px solid rgba(160, 32, 32, 0.55);
}
.tss-chip-gain {
  border-left: 2px solid rgba(224, 192, 128, 0.55);
}
.tss-chip-feat {
  border-left: 2px solid rgba(180, 120, 60, 0.55);
}
.tss-math {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid rgba(180, 120, 60, 0.22);
}
.tss-row {
  display: flex;
  justify-content: space-between;
  font-family: var(--font-body);
  font-size: 0.76rem;
  color: var(--chalk-dim);
  padding: 1px 0;
}
.tss-num {
  font-family: var(--font-mono);
  color: var(--chalk);
}
.tss-gain {
  color: var(--amber);
}
.tss-cost {
  color: var(--blood-wet);
}
.tss-row-total {
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px dashed rgba(120, 50, 20, 0.25);
  font-size: 0.82rem;
}
.tss-row-up {
  color: var(--amber-dim);
}
.tss-num.bad {
  color: var(--blood-wet);
}
.tss-warn {
  margin: 6px 0 0;
  font-family: var(--font-body);
  font-size: 0.72rem;
  color: var(--blood-wet);
  font-style: italic;
}
@media (max-width: 900px) {
  .tss-root {
    border-left: none;
    border-right: none;
    border-bottom: none;
    border-top: 1px solid rgba(180, 120, 60, 0.32);
    background: rgba(10, 5, 4, 0.96);
    box-shadow: 0 -6px 16px rgba(0, 0, 0, 0.5);
  }
  .tss-compact {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 7px 10px;
  }
  .tss-compact-top {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .tss-compact-math {
    font-family: var(--font-mono);
    font-size: 0.82rem;
    color: var(--amber);
    white-space: nowrap;
  }
  .tss-compact-math b {
    color: var(--emerge);
    font-size: 0.94rem;
  }
  .tss-compact-math b.bad {
    color: var(--blood-wet);
  }
  .tss-compact-bad {
    font-family: var(--font-mono);
    font-size: 0.7rem;
    color: var(--emerge);
    background: var(--blood-bright);
    padding: 1px 6px;
  }
  .tss-toggle {
    margin-left: auto;
    flex-shrink: 0;
    font-family: var(--font-body);
    font-size: 0.76rem;
    color: var(--amber);
    background: rgba(34, 14, 10, 0.8);
    border: 1px solid rgba(180, 120, 60, 0.45);
    padding: 4px 9px;
    min-height: 30px;
    cursor: pointer;
  }
  /* 横向可滑的已选胶囊条：浏览列表时随时一眼看到已选了哪些，点一下就能取消 */
  .tss-ribbon {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    padding-bottom: 2px;
    scrollbar-width: none;
  }
  .tss-ribbon::-webkit-scrollbar {
    display: none;
  }
  .tss-pill {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 8px;
    background: rgba(20, 11, 8, 0.95);
    border: 1px solid var(--iron);
    border-left: 3px solid var(--amber-dim);
    color: var(--emerge);
    font-family: var(--font-body);
    font-size: 0.76rem;
    cursor: pointer;
    white-space: nowrap;
  }
  .tss-pill.is-positive {
    border-left-color: var(--blood-wet);
  }
  .tss-pill.is-negative {
    border-left-color: var(--amber);
  }
  .tss-pill.is-feat {
    border-left-color: var(--rust-light);
  }
  .tss-pill-price {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    color: var(--amber-dim);
  }
  .tss-pill-x {
    color: var(--blood-wet);
    font-size: 0.7rem;
  }
  .tss-detail {
    display: none;
  }
}
</style>
