<script setup lang="ts">
import {
  applyBackgroundPatchesToMvu,
  collectBackgroundPatches,
  summarizeInitialPatches,
} from '../backgroundVars';
import { auditBuild } from '../buildAudit';
import { buildContract, type GuidePacing, type OpeningStyle } from '../contract';
import { persistForm, persistOutput, store } from '../store';

const emit = defineEmits<{
  complete: [text: string];
  back: [];
  reselect: [];
}>();

const sending = ref(false);
const sendError = ref('');
const syncNotice = ref('');
const manuallyEdited = ref(false);

const STYLE_OPTIONS: Array<{ id: OpeningStyle; label: string }> = [
  { id: 'humor', label: '黑色幽默轻小说' },
  { id: 'serious', label: '冷峻正剧' },
  { id: 'slice', label: '轻松日常' },
];

const PACING_OPTIONS: Array<{ id: GuidePacing; label: string }> = [
  { id: 'standard', label: '标准引导' },
  { id: 'concise', label: '精简直奔传送门' },
];

const isHarem = computed(() => store.form.background?.source === 'harem');
const auditIssues = computed(() => auditBuild(store.form, store.entries));
const pendingPatches = computed(() =>
  collectBackgroundPatches(store.form.background, { skipSquad: store.form.skipSquadSync }),
);
const pendingSummary = computed(() => summarizeInitialPatches(pendingPatches.value));

function regenerateContract() {
  store.output = buildContract(store.form, store.entries);
  manuallyEdited.value = false;
  persistOutput();
}

function setStyle(id: OpeningStyle) {
  store.form.openingStyle = id;
  persistForm();
  regenerateContract();
}

function setPacing(id: GuidePacing) {
  store.form.guidePacing = id;
  persistForm();
  regenerateContract();
}

function applyQuickFix(action: 'skip-squad' | 'switch-contractee') {
  if (action === 'skip-squad') {
    store.form.skipSquadSync = true;
  } else if (action === 'switch-contractee') {
    store.form.identity = 'contractee';
    store.form.skipSquadSync = false;
  }
  persistForm();
  regenerateContract();
}

function onManualEdit(event: Event) {
  store.output = (event.target as HTMLTextAreaElement).value;
  manuallyEdited.value = true;
  persistOutput();
}

/** 进入本屏时按当前表单 + 背景重建契约 */
onMounted(() => {
  regenerateContract();
});

/** 拓印并发送：先同步初始背景变量到 MVU，再写入酒馆输入框并触发发送 */
async function sendContract() {
  const text = store.output;
  if (!text || sending.value) return;
  sending.value = true;
  sendError.value = '';
  syncNotice.value = '';
  try {
    if (pendingPatches.value.length > 0) {
      const res = await applyBackgroundPatchesToMvu(pendingPatches.value);
      if (res.applied > 0) {
        syncNotice.value = `已同步 ${res.applied} 项初始背景变量至 MVU`;
      } else if (res.skippedReason) {
        syncNotice.value = res.skippedReason;
      }
    }
    const host = (window.parent || window) as Window & { $?: JQueryStatic };
    const textarea = host.document.getElementById('send_textarea') as HTMLTextAreaElement | null;
    const sendButton = host.document.getElementById('send_but') as HTMLElement | null;
    if (textarea && sendButton) {
      if (host.$) {
        host.$(textarea).val(text).trigger('input');
      } else {
        textarea.value = text;
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      }
      setTimeout(() => {
        try {
          sendButton.click();
          emit('complete', text);
        } catch (error) {
          sendError.value = `发送失败：${error}`;
        } finally {
          sending.value = false;
        }
      }, 150);
      return;
    }
    if (typeof triggerSlash === 'function') {
      triggerSlash('/send ' + text.replace(/\n/g, ' '));
      emit('complete', text);
      sending.value = false;
      return;
    }
    throw new Error('未找到输入框 #send_textarea / 发送按钮 #send_but，且 triggerSlash 不可用');
  } catch (error) {
    sendError.value = `发送失败：${error}`;
    sending.value = false;
  }
}

/** 失败兜底：契约复制到剪贴板，玩家可手动粘贴发送 */
async function copyContract() {
  try {
    await navigator.clipboard.writeText(store.output);
  } catch {
    /* 剪贴板不可用时预览框本就可手动复制 */
  }
}
</script>

<template>
  <div class="fs-root">
    <div class="fs-scroll">
      <header class="fs-header">
        <h1>最 终 刻 印</h1>
        <div class="fs-divider">◆ 凝望你的命运 ◆</div>
      </header>
      <p class="fs-whisper">契约已成，下方文本可直接微调。拓印发送时将自动同步初始人际关系与时空变量。</p>

      <!-- 合规与冲突体检栏 -->
      <section v-if="auditIssues.length > 0" class="fs-audit">
        <div v-for="item in auditIssues" :key="item.id" class="fs-audit-item" :class="`is-${item.severity}`">
          <div class="fs-audit-title">{{ item.severity === 'error' ? '✕' : item.severity === 'warn' ? '⚠' : 'ℹ' }} {{ item.title }}</div>
          <div class="fs-audit-detail">{{ item.detail }}</div>
          <div v-if="item.fixAction" class="fs-audit-acts">
            <button
              v-if="item.fixAction === 'skip-squad'"
              type="button"
              class="fs-mini-btn"
              @click="applyQuickFix('skip-squad')"
            >
              跳过小队写入（保持红灵）
            </button>
            <button type="button" class="fs-mini-btn" @click="applyQuickFix('switch-contractee')">
              切回常规守约者
            </button>
          </div>
        </div>
      </section>

      <!-- 初始变量同步预告 -->
      <div v-if="pendingPatches.length > 0" class="fs-sync-preview">
        <strong>将同步 {{ pendingPatches.length }} 项背景变量：</strong>
        <span v-if="pendingSummary.relations.length">人际关系 {{ pendingSummary.relations.length }} 人</span>
        <span v-if="pendingSummary.squadMembers.length"> · 小队（{{ pendingSummary.squadMembers.join('、') }}）</span>
        <span v-if="pendingSummary.timeParts.现实日期 || pendingSummary.timeParts.地点">
          · {{ [pendingSummary.timeParts.现实日期, pendingSummary.timeParts.现实时间, pendingSummary.timeParts.地点].filter(Boolean).join(' ') }}
        </span>
      </div>

      <!-- 开场文风 & 引导篇幅 -->
      <div class="fs-prefs">
        <div class="fs-pref-row">
          <span class="fs-pref-label">开场文风：</span>
          <button
            v-for="opt in STYLE_OPTIONS"
            :key="opt.id"
            type="button"
            class="fs-chip"
            :class="{ 'is-on': store.form.openingStyle === opt.id }"
            @click="setStyle(opt.id)"
          >
            {{ opt.label }}
          </button>
        </div>
        <div v-if="!isHarem" class="fs-pref-row">
          <span class="fs-pref-label">引导篇幅：</span>
          <button
            v-for="opt in PACING_OPTIONS"
            :key="opt.id"
            type="button"
            class="fs-chip"
            :class="{ 'is-on': store.form.guidePacing === opt.id }"
            @click="setPacing(opt.id)"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <div class="fs-edit-bar">
        <span class="fs-edit-status">
          {{ manuallyEdited ? '已手动微调契约文本' : '自动生成契约文本（可直接编辑）' }}
        </span>
        <button type="button" class="fs-mini-btn" @click="regenerateContract">重置为自动生成</button>
      </div>

      <textarea :value="store.output" class="fs-output" @input="onManualEdit"></textarea>

      <div v-if="syncNotice" class="fs-sync-note">{{ syncNotice }}</div>
      <div v-if="sending" class="fs-sealing">正在将契约送入回廊……</div>
      <div v-else-if="sendError" class="fs-error">
        {{ sendError }}
        <button class="fs-copy" @click="copyContract">复制契约文本（可手动粘贴发送）</button>
      </div>

      <div class="fs-buttons">
        <button class="cc-btn cc-btn-primary" :disabled="sending" @click="sendContract">
          {{ sending ? '拓印中…' : '拓印并发送' }}
        </button>
        <button class="cc-btn" :disabled="sending" @click="emit('reselect')">重选羁绊</button>
        <button class="cc-btn" :disabled="sending" @click="emit('back')">返回修改</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fs-root {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  width: 100%;
}
.fs-scroll {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px 16px 28px;
}
.fs-header {
  text-align: center;
  margin-bottom: 12px;
}
.fs-header h1 {
  font-family: var(--font-display);
  font-size: 1.6rem;
  letter-spacing: 6px;
  color: var(--blood-bright);
  margin: 0 0 6px;
  text-shadow: 0 0 16px rgba(160, 30, 20, 0.5);
}
.fs-divider {
  font-family: var(--font-display);
  font-size: 0.85rem;
  color: var(--amber-dim);
  letter-spacing: 4px;
  opacity: 0.7;
}
.fs-whisper {
  font-family: var(--font-body);
  font-size: 0.82rem;
  color: var(--chalk-dim);
  font-style: italic;
  line-height: 1.6;
  margin: 0 0 12px;
  padding-left: 12px;
  border-left: 2px solid rgba(120, 50, 20, 0.3);
}
.fs-audit {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 10px;
}
.fs-audit-item {
  padding: 8px 10px;
  border: 1px solid rgba(180, 120, 60, 0.35);
  background: rgba(20, 12, 6, 0.85);
  font-size: 0.76rem;
  line-height: 1.5;
}
.fs-audit-item.is-error {
  border-color: var(--blood-bright);
  background: rgba(100, 18, 14, 0.25);
}
.fs-audit-item.is-warn {
  border-color: rgba(230, 165, 60, 0.6);
}
.fs-audit-title {
  font-weight: bold;
  color: var(--amber);
}
.fs-audit-item.is-error .fs-audit-title {
  color: var(--blood-wet);
}
.fs-audit-detail {
  color: var(--chalk-dim);
  margin-top: 2px;
}
.fs-audit-acts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.fs-sync-preview {
  margin-bottom: 10px;
  padding: 7px 10px;
  background: rgba(30, 20, 10, 0.75);
  border-left: 2px solid var(--amber);
  font-size: 0.75rem;
  color: #f3c57a;
  line-height: 1.5;
}
.fs-prefs {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}
.fs-pref-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.fs-pref-label {
  font-size: 0.74rem;
  color: var(--chalk-dim);
}
.fs-chip,
.fs-mini-btn {
  padding: 3px 9px;
  font-size: 0.73rem;
  background: rgba(18, 10, 6, 0.85);
  border: 1px solid var(--iron);
  color: var(--chalk-dim);
  cursor: pointer;
}
.fs-chip.is-on {
  border-color: var(--amber);
  color: var(--amber);
  background: rgba(80, 45, 15, 0.3);
}
.fs-mini-btn:hover {
  border-color: var(--amber-dim);
  color: var(--emerge);
}
.fs-edit-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.fs-edit-status {
  font-size: 0.73rem;
  color: var(--chalk-dim);
}
.fs-output {
  width: 100%;
  background: rgba(5, 2, 1, 0.9);
  color: #d1bfae;
  border: 1px solid rgba(160, 30, 20, 0.4);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  padding: 12px;
  height: 300px;
  resize: vertical;
  white-space: pre-wrap;
  word-wrap: break-word;
  line-height: 1.5;
  outline: none;
}
.fs-output:focus {
  border-color: var(--amber);
}
.fs-sync-note {
  margin-top: 8px;
  font-size: 0.75rem;
  color: #9de0b5;
}
.fs-sealing {
  margin-top: 12px;
  text-align: center;
  font-family: var(--font-display);
  font-size: 0.9rem;
  letter-spacing: 3px;
  color: var(--amber);
  animation: fs-breathe 2s ease-in-out infinite;
}
@keyframes fs-breathe {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}
.fs-error {
  margin-top: 12px;
  font-size: 0.8rem;
  color: var(--blood-wet);
  border: 1px solid var(--blood-bright);
  padding: 10px 12px;
  line-height: 1.6;
}
.fs-copy {
  display: block;
  margin-top: 8px;
  font-size: 0.75rem;
  padding: 4px 10px;
  background: transparent;
  border: 1px solid var(--iron);
  color: var(--amber-dim);
  cursor: pointer;
}
.fs-buttons {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid rgba(120, 50, 20, 0.2);
}
.cc-btn {
  width: 100%;
  padding: 14px 0;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: bold;
  letter-spacing: 4px;
  cursor: pointer;
  background: transparent;
  border: 1px solid var(--iron);
  color: var(--amber-dim);
  transition: all 0.25s;
}
.cc-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.cc-btn:active {
  transform: scale(0.98);
}
.cc-btn-primary {
  border-color: var(--blood-bright);
  color: var(--blood-bright);
  text-shadow: 0 0 10px rgba(160, 30, 20, 0.3);
}
.cc-btn-primary:hover {
  box-shadow: 0 0 20px rgba(160, 30, 20, 0.3);
}
@media (max-width: 620px) {
  .fs-scroll {
    padding: 12px 12px 22px;
    -webkit-overflow-scrolling: touch;
  }
  .fs-header h1 {
    font-size: 1.35rem;
    letter-spacing: 4px;
  }
  .fs-output {
    height: 260px;
    font-size: 0.78rem;
  }
  .fs-buttons {
    gap: 8px;
    margin-top: 14px;
  }
  .cc-btn {
    padding: 12px 0;
    min-height: 44px;
  }
}
</style>
