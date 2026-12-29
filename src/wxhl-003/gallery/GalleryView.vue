<template>
  <div class="gallery-page" @keydown.stop @keyup.stop>
    <div class="gallery-header">
      <button class="hdr-btn" aria-label="返回桌面" @click="emit('close')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <span class="hdr-title">角色图鉴</span>
      <span class="hdr-total">{{ headerTotal }}</span>
      <button class="hdr-btn" aria-label="刷新立绘" :disabled="loading" @click="load">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" :class="{ spinning: loading }">
          <polyline points="23 4 23 10 17 10" />
          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </svg>
      </button>
    </div>

    <div v-if="error" class="sync-message">{{ error }} <button @click="load">重试</button></div>
    <template v-if="current">
      <div class="detail-bar">
        <button class="hdr-btn" aria-label="返回角色列表" @click="backToGrid">‹</button>
        <span class="detail-name">{{ current.name }}</span>
        <button v-if="currentImage && current.profile" class="mode" @click="imageOnly = !imageOnly">
          {{ imageOnly ? '显示简介' : '只看立绘' }}
        </button>
        <span v-if="currentImage" class="detail-idx">{{ idx + 1 }} / {{ current.images.length }}</span>
      </div>
      <div v-if="currentImage" class="detail-stage" @touchstart.passive="onTouchStart" @touchend="onTouchEnd">
        <button
          v-if="current.images.length > 1"
          class="nav-btn prev"
          aria-label="上一张"
          :disabled="idx === 0"
          @click="prev"
        >
          ‹
        </button>
        <img
          :key="currentImage.full"
          class="detail-img"
          :src="currentImage.full"
          :alt="currentImage.title || current.name"
          @error="onImgError"
        />
        <button
          v-if="current.images.length > 1"
          class="nav-btn next"
          aria-label="下一张"
          :disabled="idx === current.images.length - 1"
          @click="next"
        >
          ›
        </button>
      </div>
      <div v-else class="seal large">
        <span>{{ current.name[0] }}</span
        >{{ loading ? '正在同步立绘' : '尚未收录立绘' }}
      </div>
      <div v-if="imageOnly && currentImage" class="detail-caption">{{ currentImage.title || current.name }}</div>
      <section v-else-if="current.profile" class="dossier" :class="{ expanded: !currentImage }">
        <div class="rubric">人物档案　/　初登场 · {{ current.profile.tier }}</div>
        <h2>{{ current.profile.name }}</h2>
        <strong>{{ current.profile.role }}</strong>
        <p>{{ current.profile.bio }}</p>
        <button class="mode" v-for="source in manualSources" :key="source" @click="bind(source, 0)">
          解除图组关联 · {{ source }}
        </button>
      </section>
      <section v-else class="dossier">
        <label
          >图组「{{ current.name }}」尚未关联档案
          <select
            aria-label="关联人物档案"
            @change="bind(current.name, Number(($event.target as HTMLSelectElement).value))"
          >
            <option value="">选择角色…</option>
            <option v-for="p in profiles" :value="p.id" :key="p.id">{{ p.name }}</option>
          </select>
        </label>
      </section>
    </template>
    <template v-else>
      <input
        v-model.trim="query"
        class="lookup"
        aria-label="搜索角色"
        type="search"
        placeholder="搜索姓名、别称或身份"
        @keydown.stop
      />
      <div class="char-grid" ref="grid">
        <button v-for="c in filtered" :key="c.key" class="char-card" @click="openChar(c)">
          <div class="char-cover">
            <img
              v-if="c.images.length"
              :key="c.images[0].full"
              :src="c.images[0].thumb || c.images[0].full"
              :alt="c.name"
              loading="lazy"
              @error="onImgError"
            />
            <div v-else class="seal">
              <span>{{ c.name[0] }}</span>
            </div>
            <span class="char-count">{{
              c.images.length ? c.images.length + ' 张' : loading ? '同步中' : '待收录'
            }}</span>
          </div>
          <span class="char-name">{{ c.name }}</span>
          <span class="char-role">{{ c.profile?.role || '待关联档案' }}</span>
        </button>
        <div v-if="!filtered.length" class="no-results">没有找到对应角色</div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { fetchGallery, type GalleryManifest } from './api';
import { buildEntries, profiles, type Entry } from './profiles';
const emit = defineEmits<{ close: [] }>();
const storageKey = 'wxhl003.gallery.links.13';
function readLinks(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  } catch {}
  return {};
}
const links = ref(readLinks());
const manifest = ref<GalleryManifest | null>(null);
const loading = ref(false),
  error = ref(''),
  query = ref(''),
  selected = ref(''),
  idx = ref(0),
  imageOnly = ref(false);
const grid = ref<HTMLElement>();
let top = 0;
const entries = computed(() => buildEntries(manifest.value?.characters ?? [], links.value));
const filtered = computed(() =>
  entries.value.filter(c =>
    [c.name, c.profile?.name, c.profile?.role, c.profile?.tier, ...(c.profile?.aliases ?? []), ...c.sources]
      .join(' ')
      .toLowerCase()
      .includes(query.value.toLowerCase()),
  ),
);
const current = computed(() => entries.value.find(c => c.key === selected.value));
const currentImage = computed(() => current.value?.images[idx.value]);
const manualSources = computed(
  () => current.value?.sources.filter(s => links.value[s] === current.value?.profile?.id) ?? [],
);
const headerTotal = computed(
  () =>
    entries.value.length +
    ' 人 · ' +
    (loading.value ? '同步中' : entries.value.reduce((sum, c) => sum + c.images.length, 0) + ' 图'),
);
function bind(source: string, id: number) {
  if (id && !profiles.some(p => p.id === id)) return;
  const next = { ...links.value, [source]: id };
  if (!id) delete next[source];
  links.value = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    error.value = '关联仅在本次打开期间有效';
  }
  selected.value = id ? String(id) : 'album:' + source;
  idx.value = 0;
  imageOnly.value = false;
}
async function load() {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const result = await fetchGallery();
    if (
      !Array.isArray(result?.characters) ||
      result.characters.some(
        c => typeof c.name !== 'string' || !Array.isArray(c.images) || c.images.some(i => !i?.full),
      )
    )
      throw Error();
    const id = currentImage.value?.id;
    manifest.value = result;
    idx.value = Math.max(0, current.value?.images.findIndex(img => img.id === id) ?? 0);
    if (!current.value) selected.value = '';
  } catch {
    error.value = '图床同步失败，仍可查看简介';
  } finally {
    loading.value = false;
  }
}
function openChar(c: Entry) {
  top = grid.value?.scrollTop ?? 0;
  selected.value = c.key;
  idx.value = 0;
  imageOnly.value = false;
}
async function backToGrid() {
  selected.value = '';
  await nextTick();
  if (grid.value) grid.value.scrollTop = top;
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
  min-height: 0;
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

.char-grid {
  flex: 1;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding: 12px;
  align-content: start;
}

.char-card {
  padding: 0;
  border: none;
  background: none;
  color: inherit;
  min-width: 0;
  align-items: stretch;
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
}

.char-cover {
  position: relative;
  width: 100%;
  border-radius: 8px;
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

.lookup,
.dossier select {
  min-width: 0;
  background: #16171c;
  color: #eee6df;
  border: 1px solid #55433d;
  border-radius: 6px;
  padding: 8px 10px;
  font-size: 13px;
  line-height: 1.4;
}
.lookup {
  margin: 10px 12px 0;
  flex: none;
  font-size: 13px;
}
.char-role {
  font-size: 11px;
  color: #d3ae87;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.char-name {
  font-size: 14px;
  font-weight: 600;
}
.no-results {
  grid-column: 1/-1;
  color: #bcaaa1;
  padding: 18px;
  text-align: center;
}
.seal {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  height: 100%;
  color: #aa8f79;
  font-size: 12px;
  background: radial-gradient(ellipse at center, #523531, #241d20 60%, #15171a);
}
.seal.large {
  height: auto;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.seal span {
  display: grid;
  place-items: center;
  border: 1px solid #ab806454;
  outline: 1px solid #ab80643d;
  outline-offset: 5px;
  color: #dcb690;
  font: 30px/1.2 serif;
  width: 58px;
  height: 68px;
}
.sync-message {
  padding: 6px 12px;
  color: #dfb290;
  background: #322326;
  font-size: 12px;
}
.sync-message button,
.mode {
  border: 1px solid #775446;
  color: #e0b88e;
  padding: 4px 7px;
  background: #281f20;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
}
.dossier {
  flex: none;
  box-sizing: border-box;
  max-height: 41%;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 14px 16px 18px;
  background: linear-gradient(118deg, #2d2425, #1e1e24 70%);
  border-top: 1px solid #795343;
  color: #e8e0da;
  font-size: 13px;
  line-height: 1.75;
}
.dossier.expanded {
  max-height: 65%;
}
.dossier select {
  display: block;
  width: 100%;
  margin-top: 7px;
}
.rubric {
  color: #cdab88;
  letter-spacing: 1.2px;
  font-size: 11px;
}
.dossier h2 {
  color: #fff0de;
  font: 600 18px/1.45 serif;
  margin: 5px 0 2px;
}
.dossier strong {
  color: #e0ae84;
  font-weight: 500;
  font-size: 12px;
}
.dossier p {
  margin: 7px 0 0;
  white-space: normal;
}
.detail-bar .hdr-btn {
  font-size: 23px;
}
</style>
