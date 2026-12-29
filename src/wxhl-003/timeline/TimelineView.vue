<template>
  <div class="chronicle">
    <div class="bar">
      <button type="button" aria-label="返回桌面" @click="emit('close')">‹ 桌面</button>
      <strong>事件时间线</strong>
      <button type="button" :aria-pressed="show" @click="show = !show">{{ show ? '藏梗概' : '看梗概' }}</button>
    </div>
    <div class="calendar">
      <label
        >{{ manual ? '预览日期' : live ? '剧情日期' : '选择日期' }}
        <input type="date" aria-label="预览剧情日期" :value="date" @input="setDate" />
      </label>
      <button v-if="manual" @click="manual = ''">{{ live ? '回到剧情' : '清除日期' }}</button>
      <span v-else>{{ count }} / {{ catalog.length }} 条</span>
    </div>
    <input
      class="search"
      v-model="query"
      type="search"
      placeholder="搜索事件、人物、势力或世界"
      aria-label="搜索事件"
    />
    <nav aria-label="时间线筛选">
      <button v-for="item in filters" :key="item" :aria-pressed="item === filter" @click="filter = item">
        {{ item }}
      </button>
    </nav>
    <div class="stream" ref="stream">
      <p class="note">{{ notice }}</p>
      <div v-if="!groups.length" class="empty">
        {{ filter === '当期' && !date ? '请选择日期，或等待剧情日期载入。' : '没有匹配的事件。' }}
        <button @click="reset">查看全部</button>
      </div>
      <template v-for="(group, index) in groups" :key="group.id">
        <h3 v-if="!index || season(group.start) !== season(groups[index - 1].start)">
          <span>{{ season(group.start) }}</span
          ><small>{{ group.start ? '2025' : '无固定日期' }}</small>
        </h3>
        <details v-if="group.trials" class="trials" :open="!!query.trim() || filter === '试炼'">
          <summary>
            {{ displayDate(group.start) }}　{{
              ['06', '09'].includes(group.start.slice(5, 7)) ? '中期' : '终期'
            }}候选世界 · {{ group.entries.length }}
          </summary>
          <p>每场只锁定一条路线。两条中期路线均可通往顶上战争。</p>
          <EventRow v-for="row in group.entries" :key="row.event.id" v-bind="row" :show="show" />
        </details>
        <template v-else>
          <EventRow v-for="row in group.entries" :key="row.event.id" v-bind="row" :show="show" />
        </template>
      </template>
      <button v-if="groups.length" class="top" @click="toTop">↑　返回开头</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { buildTimeline, catalog, displayDate, filters, parseDate, season, type Filter } from './catalog';
import EventRow from './EventRow.vue';

const props = defineProps<{ storyDate: string }>();
const emit = defineEmits<{ close: [] }>();
const filter = ref<Filter>('全部');
const query = ref('');
const show = ref(true);
const manual = ref('');
const stream = ref<HTMLElement>();
const live = computed(() => parseDate(props.storyDate));
const date = computed(() => manual.value || live.value);
const groups = computed(() => buildTimeline(date.value, filter.value, query.value));
const count = computed(() => new Set(groups.value.flatMap(g => g.entries.map(r => r.event.id))).size);
const notice = computed(() => {
  if (filter.value === '当期') return '按日期列出可能发生的事件，仍需满足各自条件。';
  if (filter.value === '条件') return '人物与势力委托在终局前开放。羁绊终选需尚未完成。';
  if (filter.value === '试炼') return '按开门日排列，资格分和已锁定的场次决定参赛路线。';
  return '按开放时间排列，含未来剧情。点标题查看条件。';
});
function setDate(e: Event) {
  manual.value = (e.target as HTMLInputElement).value;
  if (manual.value) filter.value = '当期';
}
function reset() {
  query.value = '';
  filter.value = '全部';
}
function toTop() {
  if (stream.value) stream.value.scrollTop = 0;
}
watch([filter, query, manual], toTop);
</script>

<style scoped>
.chronicle {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: radial-gradient(ellipse at 70% 0, #392118, transparent 50%), #140f0d;
  color: #ebddcc;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: dark;
}
.chronicle button,
.chronicle input {
  font: inherit;
  color: inherit;
  border: 0;
  background: none;
  min-width: 0;
  box-sizing: border-box;
}
.chronicle button {
  cursor: pointer;
  padding: 8px 4px;
  color: #d2ab81;
}
.chronicle button:hover {
  color: #ffe0a8;
}
.bar,
.calendar,
nav,
h3 {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.bar {
  padding: 3px 10px;
  border-bottom: 1px solid #674130;
}
.bar strong {
  font: 600 16px serif;
  letter-spacing: 0.12em;
  color: #f5ddac;
}
.calendar {
  padding: 6px 14px;
  min-height: 30px;
  font-size: 11px;
  color: #c6aa92;
  gap: 3px;
  flex-wrap: wrap;
}
.calendar input {
  color: #efce94;
  font-size: 12px;
  padding: 4px;
  margin-left: 4px;
  width: 119px;
  cursor: pointer;
}
.calendar button {
  padding: 4px;
}
.chronicle .search {
  border: 1px solid #654432;
  background: #110d0aaa;
  border-radius: 5px;
  margin: 0 13px;
  padding: 7px 10px;
  width: calc(100% - 26px);
  font-size: 12px;
  flex: none;
}
.search::placeholder {
  color: #b9a392;
}
nav {
  padding: 1px 10px;
  border-bottom: 1px solid #503126;
}
nav button {
  flex: 1;
}
nav button[aria-pressed='true'] {
  color: #ffdfab;
  box-shadow: inset 0 -2px #d46548;
}
.stream {
  overflow: auto;
  min-height: 0;
  flex: 1;
  padding: 0 14px 28px;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #71513e transparent;
}
.note,
.trials p {
  font-size: 11px;
  color: #beaa98;
  margin: 9px 0;
}
h3 {
  font-size: 14px;
  color: #f4d397;
  letter-spacing: 2px;
  margin: 14px 0 9px;
  gap: 10px;
}
h3:after {
  content: '';
  height: 1px;
  flex: 1;
  background: linear-gradient(90deg, #99604b, transparent);
}
h3 small {
  font-size: 11px;
  letter-spacing: 1px;
  color: #ba8a63;
}
.trials {
  border-left: 1px solid #714334;
  margin-left: 5px;
  padding: 5px 0 10px 12px;
}
.trials > summary {
  cursor: pointer;
  background: #37241b;
  padding: 9px;
  color: #f0cb92;
  font-size: 12px;
  border: 1px solid #66412e;
  border-radius: 4px;
}
.top,
.empty button {
  display: block;
  margin: 12px auto;
}
.empty {
  text-align: center;
  padding: 24px 0;
}
</style>
