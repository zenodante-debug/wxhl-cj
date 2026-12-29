<script setup lang="ts">
import {
  extractAttrGates,
  extractPrerequisites,
  parseAttrDirection,
  parseCarrier,
  type AttrKey,
  type ResourceEntry,
} from '../../wxhl-zyk/resource';
import { slotCandidates, type SlotDef, type SlotSelection } from '../picker';
import { store } from '../store';

const props = withDefaults(
  defineProps<{
    def: SlotDef;
    /** 当前四维分配，用于属性门槛实时比对 */
    attrs: { str: number; agi: number; con: number; per: number };
    freePlaceholder?: string;
    /** 自由输入使用多行文本框 */
    freeMultiline?: boolean;
  }>(),
  { freePlaceholder: '', freeMultiline: false },
);

const model = defineModel<SlotSelection>({ required: true });

const search = ref('');
/** 每屏渲染条数，「显示更多」逐屏追加 */
const shown = ref(50);

const candidates = computed(() => slotCandidates(store.entries, props.def.id));
const filtered = computed(() => {
  const keyword = search.value.trim().toLowerCase();
  if (!keyword) return candidates.value;
  return candidates.value.filter(entry => entry.name.toLowerCase().includes(keyword));
});

/** 单个条目的展示数据：解析失败的条目不拖垮整个列表（响亮失败：渲染降级 + console 报错） */
interface DisplayRow {
  entry: ResourceEntry;
  /** 属性分配方向（主·副属性），无则回退构筑基底名 */
  direction: string;
  carrier: string;
  hasPrereq: boolean;
  parseError: boolean;
}

const displayRows = computed<DisplayRow[]>(() =>
  filtered.value.map(entry => {
    try {
      return {
        entry,
        direction: parseAttrDirection(entry.content) || entry.tags[0] || '',
        carrier: parseCarrier(entry.content),
        hasPrereq: extractPrerequisites(entry.content).length > 0,
        parseError: false,
      };
    } catch (error) {
      console.error('[捏人] 条目解析失败（已从列表降级渲染）:', entry.id, error);
      return { entry, direction: '', carrier: '', hasPrereq: false, parseError: true };
    }
  }),
);

const visibleRows = computed(() => displayRows.value.slice(0, shown.value));

watch(search, () => {
  shown.value = 50;
});

function showMore() {
  shown.value += 100;
}

const picked = computed(() =>
  model.value.pickedId ? (store.entries.find(entry => entry.id === model.value.pickedId) ?? null) : null,
);

const pickedDirection = computed(() => {
  if (!picked.value) return '';
  try {
    return parseAttrDirection(picked.value.content) || picked.value.tags[0] || '';
  } catch {
    return '';
  }
});

function pick(entry: ResourceEntry) {
  model.value = { mode: 'pick', freeText: model.value.freeText, pickedId: entry.id, pickedName: entry.name };
  search.value = '';
}

function unpick() {
  model.value = { ...model.value, pickedId: null, pickedName: '' };
}

function carrierOf(entry: ResourceEntry): string {
  return parseCarrier(entry.content);
}

function prerequisitesOf(entry: ResourceEntry): string[] {
  return extractPrerequisites(entry.content);
}

const ATTR_LABEL: Record<AttrKey, 'str' | 'agi' | 'con' | 'per'> = { STR: 'str', AGI: 'agi', CON: 'con', PER: 'per' };

/** 与当前四维实时比对，返回不满足的门槛列表（如 ['STR 8/5']） */
function unmetGatesOf(entry: ResourceEntry): string[] {
  const { gates } = extractAttrGates(entry.content);
  return (Object.entries(gates) as Array<[AttrKey, number]>)
    .filter(([key, need]) => props.attrs[ATTR_LABEL[key]] < need)
    .map(([key, need]) => `${key} ${need}/${props.attrs[ATTR_LABEL[key]]}`);
}

function hasGateInfo(entry: ResourceEntry): boolean {
  return extractAttrGates(entry.content).source !== '';
}
</script>

<template>
  <div class="rp-slot">
    <div class="rp-toggle" role="tablist">
      <button
        class="rp-toggle-btn"
        :class="{ 'rp-toggle-active': model.mode === 'free' }"
        @click="model = { ...model, mode: 'free' }"
      >
        自由输入
      </button>
      <button
        class="rp-toggle-btn"
        :class="{ 'rp-toggle-active': model.mode === 'pick' }"
        @click="model = { ...model, mode: 'pick' }"
      >
        库选取
      </button>
    </div>

    <template v-if="model.mode === 'free'">
      <textarea
        v-if="freeMultiline"
        v-model="model.freeText"
        class="cc-textarea cc-textarea-lg"
        :placeholder="freePlaceholder"
      ></textarea>
      <input v-else v-model="model.freeText" type="text" class="cc-input" :placeholder="freePlaceholder" />
    </template>

    <template v-else>
      <p v-if="store.loading" class="rp-note">读取世界书中…</p>
      <div v-else-if="store.error" class="rp-error">
        {{ store.error }}
        <div class="rp-note">可切回「自由输入」继续捏人。</div>
      </div>
      <template v-else>
        <!-- 已选中 -->
        <div v-if="picked" class="rp-picked">
          <div class="rp-picked-head">
            <span class="rp-picked-name">{{ picked.name }}</span>
            <span v-if="pickedDirection" class="rp-chip rp-chip-dir">{{ pickedDirection }}</span>
            <span class="rp-chip">{{ carrierOf(picked) }}</span>
            <span v-if="picked.series" class="rp-series">出自 {{ picked.series }}</span>
          </div>
          <div v-for="line in prerequisitesOf(picked)" :key="line" class="rp-warn">⚠ {{ line }}</div>
          <div v-if="unmetGatesOf(picked).length > 0" class="rp-warn">
            ⚠ 属性门槛不足：{{ unmetGatesOf(picked).join('、') }}（当前四维达不到，拾取后可能无法发挥）
          </div>
          <div v-else-if="hasGateInfo(picked)" class="rp-ok">✓ 属性门槛已满足</div>
          <button class="rp-repick" @click="unpick">重新选择</button>
        </div>
        <!-- 未选中：搜索 + 列表 -->
        <template v-else>
          <input v-model="search" type="text" class="cc-input" :placeholder="`搜索${def.label}条目名…（共 ${candidates.length} 项可选）`" />
          <div v-if="model.pickedId && !picked" class="rp-warn">⚠ 先前选择的「{{ model.pickedName }}」已不在资源库中，请重新选择</div>
          <div class="rp-list">
            <button v-for="row in visibleRows" :key="row.entry.id" class="rp-option" @click="pick(row.entry)">
              <span class="rp-option-name">
                {{ row.entry.name }}
                <span v-if="row.entry.series" class="rp-series">{{ row.entry.series }}</span>
              </span>
              <template v-if="row.parseError">
                <span class="rp-chip rp-chip-error">⚠ 解析失败</span>
              </template>
              <template v-else>
                <span v-if="row.direction" class="rp-chip rp-chip-dir">{{ row.direction }}</span>
                <span class="rp-chip">{{ row.carrier }}</span>
                <span v-if="row.hasPrereq" class="rp-flag" title="有前置要求">⚠</span>
              </template>
            </button>
            <div v-if="filtered.length === 0" class="rp-note">没有命中的{{ def.label }}条目</div>
          </div>
          <button v-if="displayRows.length > shown" class="rp-more" @click="showMore">
            显示更多（还有 {{ displayRows.length - shown }} 项，可输入关键词过滤）
          </button>
        </template>
        <p class="rp-hint">条目详细数据请在酒馆助手脚本「资源库图鉴」中查看。</p>
      </template>
    </template>
  </div>
</template>

<style scoped>
.rp-slot {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rp-toggle {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
.rp-toggle-btn {
  font-family: var(--font-body);
  font-size: 0.72rem;
  letter-spacing: 2px;
  padding: 3px 10px;
  background: transparent;
  border: 1px solid var(--iron);
  color: var(--chalk-dim);
  cursor: pointer;
  transition: all 0.2s;
}
.rp-toggle-btn:hover {
  border-color: var(--amber-dim);
  color: var(--amber);
}
.rp-toggle-active {
  border-color: var(--blood-bright);
  color: var(--blood-bright);
  text-shadow: 0 0 8px rgba(160, 30, 20, 0.4);
}
.rp-list {
  max-height: 220px;
  overflow-y: auto;
  border: 1px solid rgba(180, 120, 60, 0.2);
  background: rgba(5, 2, 1, 0.5);
}
.rp-list::-webkit-scrollbar {
  width: 3px;
}
.rp-list::-webkit-scrollbar-thumb {
  background: rgba(120, 50, 20, 0.3);
  border-radius: 2px;
}
.rp-option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: transparent;
  border: none;
  border-bottom: 1px solid rgba(120, 50, 20, 0.15);
  color: var(--chalk);
  font-family: var(--font-body);
  font-size: 0.85rem;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s;
}
.rp-option:hover {
  background: rgba(160, 30, 20, 0.12);
}
.rp-option-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rp-chip {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 0.65rem;
  padding: 1px 6px;
  border: 1px solid rgba(180, 120, 60, 0.3);
  color: var(--chalk-dim);
}
.rp-chip-form {
  border-color: rgba(160, 30, 20, 0.5);
  color: var(--amber);
}
.rp-chip-dir {
  border-color: rgba(74, 158, 255, 0.5);
  color: #9ec5ff;
}
.rp-flag {
  flex-shrink: 0;
  color: var(--blood-wet);
  font-size: 0.8rem;
}
.rp-chip-error {
  border-color: var(--blood-bright);
  color: var(--blood-wet);
}
.rp-more {
  width: 100%;
  padding: 6px 0;
  background: transparent;
  border: 1px dashed rgba(180, 120, 60, 0.4);
  color: var(--amber-dim);
  font-family: var(--font-body);
  font-size: 0.75rem;
  letter-spacing: 2px;
  cursor: pointer;
}
.rp-more:hover {
  border-color: var(--blood-bright);
  color: var(--blood-bright);
}

/* 窄屏（手机）：选项行改两行——名字独占一行可换行，放大切换与输入触控区 */
@media (max-width: 620px) {
  .rp-toggle {
    justify-content: stretch;
  }
  .rp-toggle-btn {
    flex: 1;
    min-height: 36px;
    font-size: 0.82rem;
    padding: 6px 10px;
  }
  .rp-list {
    max-height: 240px;
    -webkit-overflow-scrolling: touch;
  }
  .rp-option {
    flex-wrap: wrap;
    row-gap: 4px;
    padding: 10px 10px;
    min-height: 44px;
  }
  .rp-option-name {
    flex: 1 1 100%;
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
    line-height: 1.4;
    font-size: 0.9rem;
  }
  .rp-option .rp-chip:not(.rp-chip-dir):not(.rp-chip-error) {
    display: none;
  }
  .rp-picked-head .rp-chip:not(.rp-chip-dir) {
    display: none;
  }
  .rp-repick,
  .rp-more {
    min-height: 38px;
    padding: 8px 12px;
    font-size: 0.8rem;
  }
  .cc-input,
  .cc-textarea {
    font-size: 16px;
  }
}
.rp-series {
  display: block;
  font-size: 0.65rem;
  color: var(--chalk-dim);
  opacity: 0.8;
}
.rp-picked {
  border: 1px solid rgba(160, 30, 20, 0.4);
  background: rgba(10, 6, 4, 0.6);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.rp-picked-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.rp-picked-name {
  font-family: var(--font-display);
  font-size: 0.95rem;
  color: var(--emerge);
  letter-spacing: 1px;
}
.rp-warn {
  font-size: 0.75rem;
  color: var(--blood-wet);
  border-left: 2px solid var(--blood-bright);
  padding-left: 8px;
  line-height: 1.5;
}
.rp-ok {
  font-size: 0.72rem;
  color: #6a9a6a;
}
.rp-repick {
  align-self: flex-start;
  font-family: var(--font-body);
  font-size: 0.72rem;
  letter-spacing: 2px;
  padding: 3px 10px;
  background: transparent;
  border: 1px solid var(--iron);
  color: var(--amber-dim);
  cursor: pointer;
}
.rp-repick:hover {
  border-color: var(--blood-bright);
  color: var(--blood-bright);
}
.rp-hint {
  font-size: 0.7rem;
  color: var(--chalk-dim);
  font-style: italic;
}
.rp-note {
  font-size: 0.78rem;
  color: var(--chalk-dim);
}
.rp-error {
  font-size: 0.8rem;
  color: var(--blood-wet);
  border: 1px solid var(--blood-bright);
  padding: 10px 12px;
  line-height: 1.6;
}
/* 复用 CharacterCreation 的输入框样式（非 scoped 继承不到，重新定义） */
.cc-input,
.cc-textarea {
  width: 100%;
  background: rgba(10, 6, 4, 0.6);
  border: none;
  border-bottom: 1px solid rgba(180, 120, 60, 0.3);
  color: var(--emerge);
  font-family: var(--font-body);
  font-size: 1rem;
  padding: 9px 5px;
  outline: none;
  resize: none;
  transition: border-color 0.3s;
  line-height: 1.6;
}
.cc-textarea-lg {
  height: 80px;
  min-height: 80px;
}
.cc-input::placeholder,
.cc-textarea::placeholder {
  color: rgba(160, 140, 120, 0.35);
  font-style: italic;
  font-size: 0.85rem;
}
.cc-input:focus,
.cc-textarea:focus {
  border-bottom-color: var(--blood-bright);
}
</style>
