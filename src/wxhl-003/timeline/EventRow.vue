<template>
  <details class="entry" :class="{ active }">
    <summary>
      <span class="meta"
        ><time>{{ period }}</time
        ><span>{{ event.kind }}</span
        ><b v-if="active">当期</b></span
      >
      <strong>{{ event.title }}</strong>
      <span v-if="show" class="abstract">{{ event.summary }}</span>
    </summary>
    <div class="extra">
      <p v-if="!show">{{ event.summary }}</p>
      <p><em>触发</em>{{ event.condition }}</p>
      <p v-for="route in event.routes" :key="route">{{ route }}</p>
      <p v-for="task in event.tasks" :key="task">{{ task }}</p>
      <small>世界书　#{{ event.id }}</small>
    </div>
  </details>
</template>
<script setup lang="ts">
import type { StoryEvent } from './catalog';
defineProps<{ event: StoryEvent; period: string; active: boolean; show: boolean }>();
</script>
<style scoped>
.entry {
  position: relative;
  margin-left: 5px;
  border-left: 1px solid #704536;
  padding: 0 0 14px 15px;
}
.entry:before {
  content: '';
  position: absolute;
  top: 6px;
  left: -4px;
  width: 6px;
  height: 6px;
  border: 1px solid #cf9056;
  background: #261b14;
  transform: rotate(45deg);
}
.entry.active:before {
  background: #ffbe76;
  box-shadow: 0 0 8px #ed6930;
}
summary {
  cursor: pointer;
  list-style: none;
  position: relative;
}
summary::-webkit-details-marker {
  display: none;
}
summary:after {
  content: '＋';
  position: absolute;
  right: 0;
  top: 1px;
  color: #cda37c;
}
.entry[open] > summary:after {
  content: '−';
}
.meta {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 11px;
  line-height: 19px;
  color: #c0a795;
  flex-wrap: wrap;
  padding-right: 16px;
}
time {
  font: 12px monospace;
  color: #dfa672;
}
.meta b {
  color: #ffd59f;
  background: #702c1c;
  border-radius: 3px;
  font-weight: 400;
  padding: 0 5px;
}
strong {
  display: block;
  margin: 4px 0;
  color: #f7e7cd;
  font-size: 14px;
  letter-spacing: 0.04em;
}
.abstract,
.extra {
  display: block;
  line-height: 1.7;
  color: #cbb9ac;
  font-size: 12px;
  overflow-wrap: anywhere;
}
.extra {
  background: #36221988;
  border-radius: 4px;
  padding: 9px 10px;
  margin-top: 8px;
  color: #e4d1b8;
}
.extra p {
  margin: 0 0 6px;
}
.extra em {
  color: #efae75;
  font-style: normal;
  margin-right: 8px;
}
.extra small {
  color: #bd9373;
}
</style>
