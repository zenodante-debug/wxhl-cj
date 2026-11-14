<template>
  <div class="gwp">
    <div v-if="loading" class="gwp-state">读取相册中…</div>
    <div v-else-if="error" class="gwp-state error">
      <span>{{ error }}</span>
      <button class="gwp-retry" @click="load">重试</button>
    </div>
    <div v-else-if="images.length === 0" class="gwp-state">相册暂无立绘</div>
    <div v-else class="gwp-grid">
      <div
        v-for="img in images"
        :key="img.id"
        class="gwp-item"
        :class="{ selected: modelValue === img.full }"
        @click="emit('select', img.full)"
      >
        <img :src="img.thumb" :alt="img.label" loading="lazy" @error="onImgError" />
        <span class="gwp-label">{{ img.label }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { fetchGallery } from './api';

defineProps<{ modelValue: string }>();
const emit = defineEmits<{ select: [url: string] }>();

const manifest = ref<Awaited<ReturnType<typeof fetchGallery>> | null>(null);
const loading = ref(false);
const error = ref('');

interface PickerImage {
  id: string;
  thumb: string;
  full: string;
  label: string;
}

const images = computed<PickerImage[]>(() =>
  (manifest.value?.characters ?? []).flatMap(c =>
    c.images.map(i => ({ id: i.id, thumb: i.thumb, full: i.full, label: i.title || c.name })),
  ),
);

async function load() {
  loading.value = true;
  error.value = '';
  try {
    manifest.value = await fetchGallery();
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    loading.value = false;
  }
}

const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#2a2d35"/><text x="12" y="13" font-size="3.5" fill="#8a8f99" text-anchor="middle">加载失败</text></svg>',
  );
function onImgError(e: Event) {
  const img = e.target as HTMLImageElement;
  if (img.src !== PLACEHOLDER) img.src = PLACEHOLDER;
}

onMounted(load);
</script>

<style scoped>
.gwp-state {
  padding: 16px;
  text-align: center;
  font-size: 12px;
  color: #8a8f99;
}

.gwp-state.error {
  color: #e08a8a;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
}

.gwp-retry {
  padding: 4px 16px;
  border: none;
  border-radius: 6px;
  background: #3d5a99;
  color: #fff;
  font-size: 12px;
  cursor: pointer;
}

.gwp-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.gwp-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  cursor: pointer;
  border-radius: 8px;
  padding: 2px;
  border: 1.5px solid transparent;
}

.gwp-item.selected {
  border-color: #9484c8;
  background: rgba(148, 132, 200, 0.12);
}

.gwp-item img {
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border-radius: 6px;
  display: block;
  background: #2a2d35;
}

.gwp-label {
  font-size: 10px;
  color: #8a8f99;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
