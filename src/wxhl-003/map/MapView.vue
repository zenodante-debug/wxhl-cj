<template>
  <MarketView v-if="market" :initial="market" @back="market = ''" />
  <iframe
    v-show="!market"
    ref="frame"
    class="map-frame"
    title="回廊与现实地图"
    sandbox="allow-scripts"
    :srcdoc="page"
  ></iframe>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import plaza from './assets/plaza.webp?url';
import terrain from './assets/terrain.webp?url';
import clinic from './assets/clinic.webp?url';
import dispatch from './assets/dispatch.webp?url';
import shops from './assets/shops.webp?url';
import residence from './assets/residence.webp?url';
import layout from './map.html?raw';
import styles from './map.css?raw';
import runtime from './runtime.js?raw';
import factions from './factions.json';
import { appendAction, facilityAction } from './actions';

import MarketView from './MarketView.vue';
const market = ref('');
const emit = defineEmits<{ close: [] }>();
const frame = ref<HTMLIFrameElement>();
const images: Record<string, string> = { plaza, terrain, clinic, dispatch, shops, residence };
// 仅在打开地图时组装独立文档，地图没有访问酒馆变量及宿主 DOM 的权限。
const page = layout
  .replace('/* MAP_STYLES */', () => styles.replace(/asset:(\w+)/g, (_, name) => images[name]))
  .replace(
    '/* MAP_SCRIPT */',
    () => 'const factions=' + JSON.stringify(factions).replaceAll('<', '\\u003c') + ';\n' + runtime,
  );

function receive(event: MessageEvent) {
  const root = frame.value;
  if (!root || !event.source || event.source !== root.contentWindow) return;
  if (event.data === 'wxhl-003:map:close') return emit('close');
  if (event.data?.type !== 'wxhl-003:map:action') return;
  if (event.data.room === 9) {
    const index = event.data.action;
    if (Number.isInteger(index) && !market.value) market.value = ['装备', '消耗品', '职业书', '卷轴'][index] ?? '';
    return;
  }
  const text = facilityAction(event.data.room, event.data.action);
  if (!text) return;
  const field =
    root.ownerDocument.querySelector<HTMLTextAreaElement>('#send_textarea') ??
    window.parent.document.querySelector<HTMLTextAreaElement>('#send_textarea');
  if (field) appendAction(field, text);
  root.contentWindow.postMessage({ type: 'wxhl-003:map:result', ok: !!field }, '*');
}
let host: Window | null = null;
onMounted(() => {
  host = frame.value?.ownerDocument.defaultView ?? null;
  host?.addEventListener('message', receive);
});
onUnmounted(() => host?.removeEventListener('message', receive));
</script>

<style scoped>
.map-frame {
  display: block;
  width: 100%;
  flex: 1 1 0;
  min-height: 0;
  border: 0;
  background: #161415;
}
</style>
