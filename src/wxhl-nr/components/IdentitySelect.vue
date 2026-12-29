<script setup lang="ts">
import { IDENTITY_OPTIONS, identityMeta, type IdentityId } from '../identity';
import { ensureIdentityApplied, identityState, selectIdentity } from '../identityApply';
import { store } from '../store';

const emit = defineEmits<{ confirm: [] }>();

const options = IDENTITY_OPTIONS;
const busy = computed(() => identityState.applying);

const statusText = computed(() => {
  if (identityState.applying) return '正在写入世界书……';
  if (identityState.error) return identityState.error;
  const name = identityMeta(store.form.identity).name;
  if (identityState.appliedId === store.form.identity) return `已应用：${name}`;
  return `待应用：${name}（确认时自动写入世界书）`;
});

function pick(id: IdentityId) {
  void selectIdentity(id).catch(() => {
    /* 错误已写入 identityState.error，由状态行展示 */
  });
}

async function confirm() {
  if (busy.value) return;
  try {
    await ensureIdentityApplied();
    emit('confirm');
  } catch (error) {
    console.error('[捏人] 身份写入失败，已阻止进入', error);
  }
}
</script>

<template>
  <div class="id-root">
    <div class="id-scroll">
      <header class="id-header">
        <h1>身 份 序 列</h1>
        <div class="id-divider">◆ 两套法则，只能择一 ◆</div>
      </header>
      <p class="id-whisper">
        回廊并行运转着两套截然不同的试炼体系。选择入侵者会开启世界书条目「入侵者_扮演_独狼覆写宪法」「入侵者_扮演_副本生成」「入侵者_扮演_副本结算」，关闭常规副本条目「副本生成3」「副本结算」，并自动启用「EJS/主线事件控制器（纯机制版）」；选择守约者则切换回常规副本条目，并把对应规则注入开场契约。
      </p>

      <div class="id-cards" role="radiogroup" aria-label="身份序列">
        <button
          v-for="option in options"
          :key="option.id"
          type="button"
          class="id-card"
          :class="{ 'is-active': store.form.identity === option.id }"
          :style="{ '--id-accent': option.accent }"
          :disabled="busy"
          role="radio"
          :aria-checked="store.form.identity === option.id"
          @click="pick(option.id)"
        >
          <span class="id-card-head">
            <span class="id-name">
              <span v-if="store.form.identity === option.id" class="id-diamond">◆</span>{{ option.name }}
            </span>
            <span class="id-sub">{{ option.subtitle }}</span>
            <span class="id-badge">{{ option.badge }}</span>
          </span>
          <span class="id-blurb">{{ option.blurb }}</span>
          <span class="id-desc">{{ option.desc }}</span>
          <span class="id-facts">
            <span v-for="fact in option.facts" :key="fact.label" class="id-fact">
              <span class="id-fact-label">{{ fact.label }}</span>
              <span class="id-fact-value">{{ fact.value }}</span>
            </span>
          </span>
        </button>
      </div>

      <p class="id-status" :class="{ 'is-error': Boolean(identityState.error) }">{{ statusText }}</p>
    </div>

    <div class="id-actions">
      <button type="button" class="id-btn id-btn-primary" :disabled="busy" @click="confirm">
        {{ busy ? '写入中…' : '确认序列' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.id-root {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  width: 100%;
}
.id-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px 14px 20px;
}
.id-scroll::-webkit-scrollbar {
  width: 3px;
}
.id-scroll::-webkit-scrollbar-thumb {
  background: rgba(120, 50, 20, 0.3);
  border-radius: 2px;
}
.id-header {
  text-align: center;
  margin-bottom: 14px;
}
.id-header h1 {
  font-family: var(--font-display);
  font-size: 1.6rem;
  letter-spacing: 6px;
  color: var(--blood-bright);
  margin: 0 0 6px;
  text-shadow: 0 0 16px rgba(160, 30, 20, 0.5);
}
.id-divider {
  font-family: var(--font-display);
  font-size: 0.85rem;
  color: var(--amber-dim);
  letter-spacing: 4px;
  opacity: 0.7;
}
.id-whisper {
  font-family: var(--font-body);
  font-size: 0.86rem;
  color: var(--chalk-dim);
  font-style: italic;
  line-height: 1.7;
  margin: 0 0 14px;
  padding-left: 12px;
  border-left: 2px solid rgba(120, 50, 20, 0.3);
}
.id-cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.id-card {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  padding: 13px 14px;
  background: rgba(10, 6, 4, 0.82);
  border: 1px solid var(--iron);
  border-left: 2px solid var(--id-accent);
  color: var(--chalk);
  text-align: left;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.id-card:hover:not(:disabled) {
  border-color: var(--blood-bright);
  border-left-color: var(--id-accent);
  transform: translateX(3px);
  box-shadow: 0 0 14px rgba(160, 30, 20, 0.2);
}
.id-card:active:not(:disabled) {
  transform: scale(0.985);
  transition: all 0.1s;
}
.id-card:disabled {
  cursor: wait;
  opacity: 0.65;
}
.id-card.is-active {
  border-color: var(--blood-bright);
  border-left-color: var(--id-accent);
  box-shadow:
    0 0 16px rgba(160, 30, 20, 0.28),
    inset 0 0 20px rgba(160, 30, 20, 0.1);
}
.id-card.is-active .id-name {
  color: var(--emerge);
  text-shadow: 0 0 10px rgba(224, 192, 128, 0.25);
}
.id-card-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}
.id-name {
  font-family: var(--font-display);
  font-size: 1.12rem;
  font-weight: bold;
  letter-spacing: 2px;
  color: var(--chalk);
}
.id-diamond {
  color: var(--blood-bright);
  font-size: 0.66rem;
  margin-right: 4px;
}
.id-sub {
  font-family: var(--font-body);
  font-size: 0.78rem;
  color: var(--amber-dim);
}
.id-badge {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 1px;
  color: var(--id-accent);
  border: 1px solid var(--id-accent);
  padding: 0 5px;
  line-height: 1.5;
  flex-shrink: 0;
}
.id-blurb {
  font-family: var(--font-body);
  font-size: 0.8rem;
  font-style: italic;
  color: var(--amber);
}
.id-desc {
  font-family: var(--font-body);
  font-size: 0.82rem;
  color: var(--chalk-dim);
  line-height: 1.6;
}
.id-facts {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 4px;
  padding-top: 7px;
  border-top: 1px dashed rgba(120, 50, 20, 0.28);
}
.id-fact {
  display: flex;
  gap: 8px;
  align-items: baseline;
}
.id-fact-label {
  flex-shrink: 0;
  width: 2.4em;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--id-accent);
}
.id-fact-value {
  flex: 1;
  min-width: 0;
  font-family: var(--font-body);
  font-size: 0.78rem;
  color: var(--chalk-dim);
  line-height: 1.55;
}
.id-status {
  margin: 12px 2px 0;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--amber-dim);
  line-height: 1.45;
  word-break: break-all;
}
.id-status.is-error {
  color: var(--blood-wet);
}
.id-actions {
  flex-shrink: 0;
  display: flex;
  padding: 10px 14px 14px;
  border-top: 1px solid rgba(120, 50, 20, 0.2);
}
.id-btn {
  flex: 1;
  padding: 12px 0;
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
.id-btn:active:not(:disabled) {
  transform: scale(0.98);
}
.id-btn-primary {
  border-color: var(--blood-bright);
  color: var(--blood-bright);
  text-shadow: 0 0 10px rgba(160, 30, 20, 0.3);
}
.id-btn-primary:hover:not(:disabled) {
  box-shadow: 0 0 18px rgba(160, 30, 20, 0.3);
}
.id-btn:disabled {
  opacity: 0.45;
  cursor: wait;
}
@media (max-width: 620px) {
  .id-scroll {
    padding: 12px 10px 16px;
  }
  .id-header h1 {
    font-size: 1.3rem;
    letter-spacing: 4px;
  }
  .id-whisper {
    font-size: 0.8rem;
    margin: 0 0 10px;
  }
  .id-name {
    font-size: 1.14rem;
  }
  .id-desc {
    font-size: 0.86rem;
  }
  .id-fact-label {
    font-size: 0.78rem;
  }
  .id-fact-value {
    font-size: 0.84rem;
  }
  .id-actions {
    padding: 8px 10px 12px;
  }
  .id-btn {
    padding: 12px 0;
    font-size: 1rem;
  }
}
</style>
