<template>
  <div class="gallery-page">
    <div class="gallery-header">
      <button class="hdr-btn" @click="emit('close')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <span class="hdr-title">角色图鉴</span>
      <span class="hdr-total">{{ headerTotal }}</span>
      <button class="hdr-btn" :disabled="loading" @click="load">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          :class="{ spinning: loading }"
        >
          <polyline points="23 4 23 10 17 10" />
          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </svg>
      </button>
    </div>

    <div v-if="loading && !manifest" class="state-box">读取相册中…</div>

    <div v-else-if="error" class="state-box error">
      <div class="state-text">{{ error }}</div>
      <button class="retry-btn" @click="load">重试</button>
    </div>

    <div v-else-if="manifest && manifest.characters.length === 0" class="state-box">
      暂无立绘，去图床传图后点刷新
    </div>

    <!-- 详情：单角色大图浏览 -->
    <template v-else-if="current">
      <div class="detail-bar">
        <button class="hdr-btn" @click="backToGrid">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <span class="detail-name">{{ current.name }}</span>
        <span class="detail-fav">好感度 {{ favorText(current.name) }}</span>
        <span class="detail-idx">{{ idx + 1 }}/{{ current.images.length }}</span>
      </div>
      <div class="detail-stage" @touchstart.passive="onTouchStart" @touchend="onTouchEnd">
        <button class="nav-btn prev" :disabled="idx === 0" @click="prev">‹</button>
        <img
          class="detail-img"
          :src="currentImage?.full"
          :alt="currentImage?.title || current.name"
          @error="onImgError"
        />
        <button class="nav-btn next" :disabled="idx === current.images.length - 1" @click="next">›</button>
      </div>
      <div class="detail-caption">{{ currentImage?.title || current.name }}</div>
    </template>

    <!-- 角色网格 -->
    <div v-else class="char-grid">
      <div v-for="c in manifest?.characters ?? []" :key="c.name" class="char-card" @click="openChar(c)">
        <div class="char-cover">
          <img :src="c.images[0]?.thumb" :alt="c.name" loading="lazy" @error="onImgError" />
          <span class="char-count">{{ c.images.length }} 张</span>
        </div>
        <span class="char-name">{{ c.name }}</span>
        <span class="char-fav">❤ {{ favorText(c.name) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { fetchGallery, type GalleryCharacter, type GalleryImage, type GalleryManifest } from './api';
import { findRelation, readRelations, type Relation } from './relations';

const emit = defineEmits<{ close: [] }>();

const manifest = ref<GalleryManifest | null>(null);
const loading = ref(false);
const error = ref('');
const current = ref<GalleryCharacter | null>(null);
const idx = ref(0);
const relations = ref<Record<string, Relation>>({});

/** 好感度展示：读不到记录显示「没有」（简写名走唯一前缀匹配，见 relations.findRelation） */
function favorText(name: string): string {
  const rel = findRelation(relations.value, name);
  if (!rel) return '没有';
  return String(rel.好感度 ?? 0) + (rel.关系 ? ' · ' + rel.关系 : '');
}

const currentImage = computed<GalleryImage | null>(() => current.value?.images[idx.value] ?? null);
const headerTotal = computed(() => {
  if (!manifest.value) return '';
  const chars = manifest.value.characters;
  const imgs = chars.reduce((n, c) => n + c.images.length, 0);
  return `${chars.length} 角色 · ${imgs} 图`;
});

async function load() {
  loading.value = true;
  error.value = '';
  relations.value = readRelations();
  try {
    manifest.value = await fetchGallery();
    // 刷新后若正在看的角色/图片已消失，回网格
    if (current.value) {
      const again = manifest.value.characters.find(c => c.name === current.value!.name);
      current.value = again ?? null;
      if (current.value && idx.value >= current.value.images.length) idx.value = 0;
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    loading.value = false;
  }
}

function openChar(c: GalleryCharacter) {
  relations.value = readRelations();
  current.value = c;
  idx.value = 0;
}

function backToGrid() {
  current.value = null;
}

function prev() {
  if (idx.value > 0) idx.value--;
}

function next() {
  if (current.value && idx.value < current.value.images.length - 1) idx.value++;
}

let touchX = 0;
function onTouchStart(e: TouchEvent) {
  touchX = e.changedTouches[0]?.clientX ?? 0;
}
function onTouchEnd(e: TouchEvent) {
  const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX;
  if (dx > 40) prev();
  else if (dx < -40) next();
}

/** 单张图挂了换占位，不破图摆烂 */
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
.gallery-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #1a1c22;
  color: #e4e6eb;
  overflow: hidden;
}

.gallery-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: #22252d;
  border-bottom: 1px solid #33363f;
  flex-shrink: 0;
}

.hdr-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 8px;
  background: #2e323c;
  color: #cfd3dc;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.hdr-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.hdr-btn svg {
  width: 18px;
  height: 18px;
}

.hdr-title {
  font-size: 15px;
  font-weight: 600;
}

.hdr-total {
  flex: 1;
  text-align: right;
  font-size: 12px;
  color: #8a8f99;
}

.spinning {
  animation: gal-spin 1s linear infinite;
}

@keyframes gal-spin {
  to {
    transform: rotate(360deg);
  }
}

.state-box {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px;
  color: #8a8f99;
  font-size: 14px;
  text-align: center;
}

.state-box.error .state-text {
  color: #e08a8a;
  word-break: break-all;
}

.retry-btn {
  padding: 8px 24px;
  border: none;
  border-radius: 8px;
  background: #3d5a99;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

.char-grid {
  flex: 1;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  padding: 12px;
  align-content: start;
}

.char-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
}

.char-cover {
  position: relative;
  border-radius: 10px;
  overflow: hidden;
  background: #2a2d35;
  aspect-ratio: 3 / 4;
}

.char-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.char-count {
  position: absolute;
  right: 6px;
  bottom: 6px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.65);
  font-size: 11px;
  color: #e4e6eb;
}

.char-name {
  font-size: 13px;
  text-align: center;
  color: #cfd3dc;
}

.char-fav {
  font-size: 11px;
  text-align: center;
  color: #a08a90;
}

.detail-fav {
  font-size: 12px;
  color: #c08090;
}

.detail-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #22252d;
  border-bottom: 1px solid #33363f;
  flex-shrink: 0;
}

.detail-name {
  flex: 1;
  font-size: 14px;
  font-weight: 600;
}

.detail-idx {
  font-size: 12px;
  color: #8a8f99;
}

.detail-stage {
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  min-height: 0;
}

.detail-img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  display: block;
}

.nav-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 56px;
  border: none;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.45);
  color: #e4e6eb;
  font-size: 24px;
  cursor: pointer;
  z-index: 2;
}

.nav-btn:disabled {
  opacity: 0.25;
  cursor: default;
}

.nav-btn.prev {
  left: 8px;
}

.nav-btn.next {
  right: 8px;
}

.detail-caption {
  padding: 10px 12px;
  text-align: center;
  font-size: 12px;
  color: #8a8f99;
  background: #22252d;
  border-top: 1px solid #33363f;
  flex-shrink: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
