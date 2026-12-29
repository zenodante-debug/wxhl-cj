<script setup lang="ts">
import { store, persistForm } from '../store';
import {
  FEATS,
  FEAT_BY_ID,
  FEAT_GROUPS,
  NEGATIVE_GROUPS,
  NEGATIVE_TRAITS,
  POSITIVE_GROUPS,
  POSITIVE_TRAITS,
  TRAIT_BY_ID,
} from '../traitsData';
import { randomValidTraits } from '../randomizer';
import { emptyTraits, pointsSummary, toggleFeat, toggleTrait, traitMatchesQuery } from '../traitsRules';
import TraitSection from './TraitSection.vue';
import TraitsSummary from './TraitsSummary.vue';

const emit = defineEmits<{ confirm: [] }>();

const summary = computed(() => pointsSummary(store.form.traits));

const query = ref('');

const positiveGroups = computed(() =>
  POSITIVE_GROUPS.map(name => ({
    name,
    items: POSITIVE_TRAITS.filter(trait => trait.group === name && traitMatchesQuery(trait, query.value)),
  })).filter(group => group.items.length > 0),
);
const negativeGroups = computed(() =>
  NEGATIVE_GROUPS.map(name => ({
    name,
    items: NEGATIVE_TRAITS.filter(trait => trait.group === name && traitMatchesQuery(trait, query.value)),
  })).filter(group => group.items.length > 0),
);
const featGroups = computed(() =>
  FEAT_GROUPS.map(name => ({
    name,
    items: FEATS.filter(feat => feat.group === name && traitMatchesQuery(feat, query.value)),
  })).filter(group => group.items.length > 0),
);

const filteredCounts = computed(() => ({
  positive: positiveGroups.value.reduce((sum, group) => sum + group.items.length, 0),
  negative: negativeGroups.value.reduce((sum, group) => sum + group.items.length, 0),
  feat: featGroups.value.reduce((sum, group) => sum + group.items.length, 0),
}));

const totalSelected = computed(
  () => store.form.traits.positive.length + store.form.traits.negative.length + store.form.traits.feats.length,
);

const selectedEntries = computed(() => ({
  positive: store.form.traits.positive.map(id => TRAIT_BY_ID[id]).filter(Boolean),
  negative: store.form.traits.negative.map(id => TRAIT_BY_ID[id]).filter(Boolean),
  feats: store.form.traits.feats.map(id => FEAT_BY_ID[id]).filter(Boolean),
}));

const collapsed = reactive({ positive: false, negative: false, feats: false });

type Kind = 'positive' | 'negative' | 'feat';
type TabKind = Kind | 'selected';

/** 窄屏（含手机酒馆楼层）：四页签切换（正面/负面/专长/已选），避免 332 条正面特质把其他池与已选清单淹没 */
const TRAITS_NARROW = '(max-width: 900px)';
const media = window.matchMedia(TRAITS_NARROW);
const narrow = ref(media.matches);
function onMediaChange(event: MediaQueryListEvent) {
  narrow.value = event.matches;
}
media.addEventListener('change', onMediaChange);
onUnmounted(() => media.removeEventListener('change', onMediaChange));

const activeTab = ref<TabKind>('positive');
const poolsRef = ref<HTMLElement | null>(null);

function pickTab(kind: TabKind) {
  activeTab.value = kind;
  if (poolsRef.value) poolsRef.value.scrollTop = 0;
}

function poolVisible(kind: Kind): boolean {
  if (narrow.value) return activeTab.value === kind;
  return !query.value.trim() || filteredCounts.value[kind] > 0;
}

function selectedCount(kind: TabKind): number {
  if (kind === 'selected') return totalSelected.value;
  if (kind === 'feat') return store.form.traits.feats.length;
  return store.form.traits[kind].length;
}

const TABS: Array<{ kind: TabKind; label: string; shortLabel: string; total?: number }> = [
  { kind: 'positive', label: '正面特质', shortLabel: '正面', total: POSITIVE_TRAITS.length },
  { kind: 'negative', label: '负面特质', shortLabel: '负面', total: NEGATIVE_TRAITS.length },
  { kind: 'feat', label: '开局专长', shortLabel: '专长', total: FEATS.length },
  { kind: 'selected', label: '已选清单', shortLabel: '已选' },
];

function tabCount(tab: { kind: TabKind; total?: number }): string {
  if (tab.kind === 'selected') return `${totalSelected.value} 项`;
  if (query.value.trim()) return `${filteredCounts.value[tab.kind]} 命中`;
  return `${selectedCount(tab.kind)}/${tab.total}`;
}

/** 搜索时回到顶部；窄屏下如果在已选页或当前页无命中，则跳去第一个有结果的池 */
watch(query, value => {
  if (poolsRef.value) poolsRef.value.scrollTop = 0;
  if (!narrow.value || !value.trim()) return;
  if (activeTab.value === 'selected' || filteredCounts.value[activeTab.value] === 0) {
    const next = (['positive', 'negative', 'feat'] as Kind[]).find(kind => filteredCounts.value[kind] > 0);
    if (next) activeTab.value = next;
  }
});

function toggle(kind: Kind, id: string) {
  store.form.traits = kind === 'feat' ? toggleFeat(store.form.traits, id) : toggleTrait(store.form.traits, id);
  persistForm();
}

function remove(kind: Kind, id: string) {
  toggle(kind, id);
}

function rollRandomTraits() {
  store.form.traits = randomValidTraits();
  persistForm();
}

function reset() {
  if (!confirm('清空全部特质与专长选择？')) return;
  store.form.traits = emptyTraits();
  persistForm();
}

function confirmTraits() {
  if (!summary.value.valid) return;
  persistForm();
  emit('confirm');
}
</script>

<template>
  <div class="tp-root">
    <header class="tp-header">
      <h1>特 质 与 专 长</h1>
      <div class="tp-divider">◆ 初始 5 点 · 余点折算 UP（上限 300） ◆</div>
    </header>
    <p class="tp-whisper">
      负面特质赠点，正面特质与开局专长耗点；同链唯一，正负死锁。剩余点数按 1 点 = 100 初始 UP 折算（上限 300）。
    </p>

    <div class="tp-search">
      <input
        v-model="query"
        class="tp-search-input"
        type="search"
        inputmode="search"
        placeholder="搜索特质/专长名称或效果…"
        aria-label="搜索特质与专长"
      />
      <button v-if="query" type="button" class="tp-search-clear" @click="query = ''">✕</button>
    </div>

    <div v-if="narrow" class="tp-tabs" role="tablist" aria-label="特质分栏">
      <button
        v-for="tab in TABS"
        :key="tab.kind"
        type="button"
        class="tp-tab"
        :class="{
          'is-active': activeTab === tab.kind,
          'is-selected-tab': tab.kind === 'selected' && totalSelected > 0,
        }"
        role="tab"
        :aria-selected="activeTab === tab.kind"
        @click="pickTab(tab.kind)"
      >
        <span class="tp-tab-name">{{ tab.shortLabel }}</span>
        <span class="tp-tab-count">{{ tabCount(tab) }}</span>
      </button>
    </div>

    <div class="tp-body">
      <div ref="poolsRef" class="tp-pools">
        <TraitSection
          v-show="poolVisible('positive')"
          title="壹 · 正面特质"
          tone="cost"
          :count="POSITIVE_TRAITS.length"
          :groups="positiveGroups"
          :selected="store.form.traits.positive"
          :ids="store.form.traits"
          :collapsed="narrow ? false : collapsed.positive"
          :hide-head="narrow"
          @toggle="id => toggle('positive', id)"
          @update:collapsed="value => (collapsed.positive = value)"
        />
        <TraitSection
          v-show="poolVisible('negative')"
          title="贰 · 负面特质"
          tone="gain"
          :count="NEGATIVE_TRAITS.length"
          :groups="negativeGroups"
          :selected="store.form.traits.negative"
          :ids="store.form.traits"
          :collapsed="narrow ? false : collapsed.negative"
          :hide-head="narrow"
          @toggle="id => toggle('negative', id)"
          @update:collapsed="value => (collapsed.negative = value)"
        />
        <TraitSection
          v-show="poolVisible('feat')"
          title="叁 · 开局专长"
          tone="feat"
          :count="FEATS.length"
          :groups="featGroups"
          :selected="store.form.traits.feats"
          :ids="store.form.traits"
          :collapsed="narrow ? false : collapsed.feats"
          :hide-head="narrow"
          @toggle="id => toggle('feat', id)"
          @update:collapsed="value => (collapsed.feats = value)"
        />

        <!-- 窄屏独立「已选」清单页：完整展示已选条目、效果与点数明细，一键移除 -->
        <section v-if="narrow && activeTab === 'selected'" class="tp-selected-view">
          <div class="tp-sel-math">
            <div class="tp-sel-stat">
              <span class="tp-sel-k">初始</span><span class="tp-sel-v">5</span>
            </div>
            <div class="tp-sel-stat">
              <span class="tp-sel-k">负面</span><span class="tp-sel-v is-gain">+{{ summary.neg }}</span>
            </div>
            <div class="tp-sel-stat">
              <span class="tp-sel-k">正面</span><span class="tp-sel-v is-cost">−{{ summary.pos }}</span>
            </div>
            <div class="tp-sel-stat">
              <span class="tp-sel-k">专长</span><span class="tp-sel-v is-cost">−{{ summary.feat }}</span>
            </div>
            <div class="tp-sel-stat">
              <span class="tp-sel-k">剩余</span>
              <span class="tp-sel-v" :class="{ 'is-bad': summary.remaining < 0 }">{{ summary.remaining }}</span>
            </div>
            <div class="tp-sel-stat">
              <span class="tp-sel-k">初始UP</span><span class="tp-sel-v is-gain">{{ summary.up }}</span>
            </div>
          </div>

          <p v-if="summary.remaining < 0" class="tp-sel-warn">
            ⚠ 点数超额 {{ -summary.remaining }} 点：请取消部分正面特质/专长，或补充负面特质。
          </p>

          <div v-if="totalSelected === 0" class="tp-sel-empty">
            <p>尚未选择任何特质或专长。</p>
            <p class="tp-sel-empty-sub">点击上方「正面 / 负面 / 专长」标签开始挑选，不选也会把 5 点折算为 300 初始 UP。</p>
          </div>

          <template v-else>
            <div v-if="selectedEntries.positive.length" class="tp-sel-group">
              <div class="tp-sel-group-head">正面特质（{{ selectedEntries.positive.length }}）</div>
              <div v-for="item in selectedEntries.positive" :key="item.id" class="tp-sel-card is-cost">
                <div class="tp-sel-card-main">
                  <div class="tp-sel-card-top">
                    <span class="tp-sel-card-name">{{ item.name }}</span>
                    <span v-if="item.points <= -10" class="tp-sel-mythic">{{ item.points <= -30 ? '神话' : item.points <= -20 ? '破格' : '异数' }}</span>
                    <span class="tp-sel-card-price is-cost">{{ item.priceLabel }}</span>
                  </div>
                  <div class="tp-sel-card-effect">{{ item.effect }}</div>
                </div>
                <button type="button" class="tp-sel-remove" aria-label="移除" @click="remove('positive', item.id)">
                  移除
                </button>
              </div>
            </div>

            <div v-if="selectedEntries.negative.length" class="tp-sel-group">
              <div class="tp-sel-group-head">负面特质（{{ selectedEntries.negative.length }}）</div>
              <div v-for="item in selectedEntries.negative" :key="item.id" class="tp-sel-card is-gain">
                <div class="tp-sel-card-main">
                  <div class="tp-sel-card-top">
                    <span class="tp-sel-card-name">{{ item.name }}</span>
                    <span class="tp-sel-card-price is-gain">{{ item.priceLabel }}</span>
                  </div>
                  <div class="tp-sel-card-effect">{{ item.effect }}</div>
                </div>
                <button type="button" class="tp-sel-remove" aria-label="移除" @click="remove('negative', item.id)">
                  移除
                </button>
              </div>
            </div>

            <div v-if="selectedEntries.feats.length" class="tp-sel-group">
              <div class="tp-sel-group-head">开局专长（{{ selectedEntries.feats.length }}）</div>
              <div v-for="item in selectedEntries.feats" :key="item.id" class="tp-sel-card is-feat">
                <div class="tp-sel-card-main">
                  <div class="tp-sel-card-top">
                    <span class="tp-sel-card-name">{{ item.name }}</span>
                    <span class="tp-sel-card-price is-feat">{{ item.cost }}点</span>
                  </div>
                  <div class="tp-sel-card-effect">
                    {{ item.tier === 1 ? '一阶基础专长' : `二阶进阶 · ${item.advancesFrom.join('/')}` }}
                  </div>
                </div>
                <button type="button" class="tp-sel-remove" aria-label="移除" @click="remove('feat', item.id)">
                  移除
                </button>
              </div>
            </div>
          </template>
        </section>
      </div>

      <TraitsSummary
        :ids="store.form.traits"
        :summary="summary"
        :hide-compact-chips="narrow && activeTab === 'selected'"
        @remove="remove"
        @inspect="pickTab('selected')"
      />
    </div>

    <div class="tp-actions">
      <button type="button" class="tp-btn tp-btn-primary" :disabled="!summary.valid" @click="confirmTraits">
        {{ summary.valid ? '确认刻印' : `超额 ${-summary.remaining} 点` }}
      </button>
      <button type="button" class="tp-btn tp-btn-clear" @click="rollRandomTraits">随机合规</button>
      <button type="button" class="tp-btn tp-btn-clear" @click="reset">清空</button>
    </div>
  </div>
</template>

<style scoped>
.tp-root {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 50% 0%, rgba(180, 60, 20, 0.06) 0%, transparent 50%),
    linear-gradient(180deg, #0e0906 0%, #080503 50%, #0c0705 100%);
}
.tp-header {
  flex-shrink: 0;
  text-align: center;
  padding: 6px 16px 2px;
}
.tp-header h1 {
  font-family: var(--font-display);
  font-size: 1.55rem;
  letter-spacing: 6px;
  color: var(--blood-bright);
  margin: 0 0 4px;
  text-shadow: 0 0 14px rgba(160, 30, 20, 0.45);
}
.tp-divider {
  font-family: var(--font-display);
  font-size: 0.8rem;
  letter-spacing: 2px;
  color: var(--amber-dim);
  opacity: 0.85;
}
.tp-whisper {
  flex-shrink: 0;
  font-family: var(--font-body);
  font-size: 0.78rem;
  color: var(--chalk-dim);
  font-style: italic;
  line-height: 1.5;
  margin: 4px 16px 8px;
  padding-left: 10px;
  border-left: 2px solid rgba(120, 50, 20, 0.3);
}
.tp-search {
  flex-shrink: 0;
  display: flex;
  gap: 6px;
  margin: 0 14px 8px;
}
.tp-search-input {
  flex: 1;
  min-width: 0;
  padding: 8px 10px;
  background: rgba(10, 6, 4, 0.78);
  border: 1px solid var(--iron);
  color: var(--chalk);
  font-family: var(--font-body);
  font-size: 0.88rem;
  outline: none;
  transition: border-color 0.2s;
  appearance: none;
}
.tp-search-input::placeholder {
  color: var(--chalk-dim);
  opacity: 0.72;
}
.tp-search-input::-webkit-search-cancel-button {
  display: none;
}
.tp-search-input:focus {
  border-color: var(--blood-bright);
  box-shadow: 0 0 10px rgba(160, 30, 20, 0.18);
}
.tp-search-clear {
  flex-shrink: 0;
  width: 40px;
  background: rgba(10, 6, 4, 0.78);
  border: 1px solid var(--iron);
  color: var(--blood-bright);
  font-size: 0.95rem;
  cursor: pointer;
}
.tp-tabs {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
  padding: 0 10px 6px;
}
.tp-tab {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 7px 2px;
  min-height: 44px;
  background: rgba(10, 6, 4, 0.78);
  border: 1px solid var(--iron);
  border-top: 2px solid rgba(160, 32, 32, 0.35);
  color: var(--chalk-dim);
  font-family: var(--font-display);
  font-size: 0.88rem;
  letter-spacing: 1px;
  cursor: pointer;
  transition: all 0.2s;
}
.tp-tab.is-selected-tab {
  border-top-color: var(--amber);
}
.tp-tab:hover {
  border-color: var(--blood-bright);
}
.tp-tab.is-active {
  border-color: var(--blood-bright);
  border-top-color: var(--amber);
  background: rgba(34, 14, 10, 0.92);
  color: var(--emerge);
  box-shadow: inset 0 0 14px rgba(160, 30, 20, 0.22);
}
.tp-tab-name {
  white-space: nowrap;
}
.tp-tab-count {
  font-family: var(--font-mono);
  font-size: 0.66rem;
  color: var(--amber-dim);
}
.tp-tab.is-active .tp-tab-count {
  color: var(--amber);
}
.tp-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  grid-template-rows: minmax(0, 1fr);
  gap: 12px;
  padding: 0 14px;
}
.tp-pools {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: hidden;
}
/* 窄屏已选清单页 */
.tp-selected-view {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 2px 14px;
}
.tp-sel-math {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 4px;
  padding: 8px 6px;
  background: rgba(12, 6, 4, 0.9);
  border: 1px solid rgba(180, 120, 60, 0.3);
}
.tp-sel-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.tp-sel-k {
  font-family: var(--font-body);
  font-size: 0.66rem;
  color: var(--chalk-dim);
}
.tp-sel-v {
  font-family: var(--font-mono);
  font-size: 0.86rem;
  font-weight: bold;
  color: var(--emerge);
}
.tp-sel-v.is-gain {
  color: var(--amber);
}
.tp-sel-v.is-cost,
.tp-sel-v.is-bad {
  color: var(--blood-wet);
}
.tp-sel-warn {
  margin: 0;
  padding: 8px 10px;
  border: 1px solid var(--blood-bright);
  background: rgba(120, 20, 16, 0.22);
  font-size: 0.8rem;
  color: var(--emerge);
  line-height: 1.45;
}
.tp-sel-empty {
  padding: 28px 14px;
  text-align: center;
  border: 1px dashed rgba(120, 50, 20, 0.35);
  background: rgba(8, 4, 3, 0.55);
  color: var(--chalk-dim);
  font-size: 0.88rem;
  line-height: 1.6;
}
.tp-sel-empty-sub {
  margin-top: 6px;
  font-size: 0.78rem;
  color: var(--amber-dim);
}
.tp-sel-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tp-sel-group-head {
  font-family: var(--font-display);
  font-size: 0.88rem;
  letter-spacing: 2px;
  color: var(--amber);
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(180, 120, 60, 0.25);
}
.tp-sel-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  background: rgba(14, 8, 5, 0.9);
  border: 1px solid var(--iron);
  border-left: 3px solid var(--amber-dim);
}
.tp-sel-card.is-cost {
  border-left-color: var(--blood-wet);
}
.tp-sel-card.is-gain {
  border-left-color: var(--amber);
}
.tp-sel-card.is-feat {
  border-left-color: var(--rust-light);
}
.tp-sel-card-main {
  flex: 1;
  min-width: 0;
}
.tp-sel-card-top {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 3px;
}
.tp-sel-card-name {
  font-family: var(--font-display);
  font-size: 0.96rem;
  color: var(--emerge);
}
.tp-sel-mythic {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: var(--bg-void);
  background: var(--amber);
  padding: 0 4px;
  flex-shrink: 0;
}
.tp-sel-card-price {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: bold;
  flex-shrink: 0;
}
.tp-sel-card-price.is-cost {
  color: var(--blood-wet);
}
.tp-sel-card-price.is-gain,
.tp-sel-card-price.is-feat {
  color: var(--amber);
}
.tp-sel-card-effect {
  font-family: var(--font-body);
  font-size: 0.8rem;
  color: var(--chalk-dim);
  line-height: 1.45;
  word-break: break-word;
}
.tp-sel-remove {
  flex-shrink: 0;
  padding: 6px 10px;
  min-height: 36px;
  background: rgba(80, 16, 16, 0.28);
  border: 1px solid var(--blood-bright);
  color: var(--emerge);
  font-family: var(--font-body);
  font-size: 0.78rem;
  cursor: pointer;
}
.tp-actions {
  flex-shrink: 0;
  display: flex;
  gap: 8px;
  padding: 8px 14px 12px;
  border-top: 1px solid rgba(120, 50, 20, 0.25);
  background: rgba(6, 4, 3, 0.92);
}
.tp-btn {
  flex: 1;
  padding: 11px 0;
  min-height: 44px;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: bold;
  letter-spacing: 3px;
  cursor: pointer;
  background: transparent;
  border: 1px solid var(--iron);
  color: var(--amber-dim);
  transition: all 0.22s;
}
.tp-btn:active {
  transform: scale(0.98);
}
.tp-btn-primary {
  border-color: var(--blood-bright);
  color: var(--blood-bright);
  text-shadow: 0 0 10px rgba(160, 30, 20, 0.3);
}
.tp-btn-primary:hover:not(:disabled) {
  box-shadow: 0 0 18px rgba(160, 30, 20, 0.3);
}
.tp-btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.tp-btn-clear {
  flex: 0 0 28%;
  border-color: rgba(120, 50, 20, 0.35);
  color: var(--chalk-dim);
  font-size: 0.84rem;
  letter-spacing: 2px;
}
@media (max-width: 900px) {
  .tp-header {
    padding: 3px 10px 2px;
  }
  .tp-header h1 {
    display: none;
  }
  .tp-divider {
    font-size: 0.72rem;
    letter-spacing: 1px;
  }
  .tp-whisper {
    display: none;
  }
  .tp-search {
    margin: 4px 10px 6px;
  }
  .tp-search-input {
    padding: 8px 10px;
    font-size: 16px;
    min-height: 40px;
  }
  .tp-search-clear {
    width: 42px;
    font-size: 1rem;
  }
  .tp-body {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(0, 1fr) auto;
    gap: 0;
    padding: 0;
  }
  .tp-pools {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    padding: 0 10px 6px;
  }
  .tp-pools::-webkit-scrollbar {
    width: 3px;
  }
  .tp-pools::-webkit-scrollbar-thumb {
    background: rgba(120, 50, 20, 0.3);
  }
  .tp-pools :deep(.ts-root) {
    flex: none;
    overflow: visible;
    border: none;
    background: transparent;
  }
  .tp-pools :deep(.ts-body) {
    max-height: none;
    overflow: visible;
    padding: 4px 0 8px;
  }
  .tp-actions {
    padding: 8px 10px 10px;
    margin-top: 0;
  }
  .tp-btn {
    padding: 10px 0;
    font-size: 0.98rem;
  }
  .tp-btn-clear {
    font-size: 0.84rem;
  }
}
</style>
