<script setup lang="ts">
import { DIFFICULTY_OPTIONS, difficultyMeta, type DifficultyId } from '../difficulty';
import { difficultyState, selectDifficulty } from '../difficultyApply';
import { store } from '../store';

const options = DIFFICULTY_OPTIONS;

const statusText = computed(() => {
  if (difficultyState.applying) return '正在写入世界书……';
  if (difficultyState.error) return difficultyState.error;
  const name = difficultyMeta(store.difficulty).name;
  if (difficultyState.appliedId === store.difficulty) return `已应用：${name}`;
  return `待写入：进入任一门前自动应用「${name}」`;
});

function pick(id: DifficultyId) {
  void selectDifficulty(id).catch(() => {
    /* 错误已写入 difficultyState.error，由状态行展示 */
  });
}
</script>

<template>
  <div class="diff-root">
    <div class="diff-caption">◆ 校准世界的刻度 ◆</div>
    <div class="diff-row" role="radiogroup" aria-label="回廊难度">
      <button
        v-for="option in options"
        :key="option.id"
        type="button"
        class="diff-seg"
        :class="{ 'is-active': store.difficulty === option.id }"
        :style="{ '--seg-accent': option.accent }"
        role="radio"
        :aria-checked="store.difficulty === option.id"
        :disabled="difficultyState.applying"
        @click="pick(option.id)"
      >
        <span class="diff-name">{{ option.name }}</span>
        <span class="diff-meta">
          <span class="diff-badge">{{ option.badge }}</span>
          <span class="diff-blurb">{{ option.blurb }}</span>
        </span>
      </button>
    </div>
    <p class="diff-desc">{{ difficultyMeta(store.difficulty).desc }}</p>
    <p class="diff-status" :class="{ 'is-error': Boolean(difficultyState.error) }">{{ statusText }}</p>
  </div>
</template>

<style scoped>
.diff-root {
  width: 100%;
  max-width: 560px;
  flex-shrink: 0;
  padding: 0;
}
.diff-caption {
  text-align: center;
  font-family: var(--font-display);
  font-size: 0.92rem;
  letter-spacing: 6px;
  color: var(--amber-dim);
  margin-bottom: 10px;
  text-shadow: 0 0 10px rgba(160, 30, 20, 0.28);
}
.diff-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  width: 100%;
}
.diff-seg {
  display: flex;
  flex-direction: column;
  gap: 5px;
  align-items: flex-start;
  min-width: 0;
  padding: 11px 12px;
  background: rgba(10, 6, 4, 0.82);
  border: 1px solid var(--iron);
  border-left: 2px solid var(--seg-accent);
  color: var(--chalk);
  cursor: pointer;
  text-align: left;
  transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
.diff-seg:hover:not(:disabled) {
  border-color: var(--blood-bright);
  transform: translateY(-2px);
  box-shadow: 0 0 14px rgba(160, 30, 20, 0.2);
}
.diff-seg:active:not(:disabled) {
  transform: scale(0.98);
}
.diff-seg:disabled {
  opacity: 0.55;
  cursor: wait;
}
.diff-seg.is-active {
  border-color: var(--blood-bright);
  box-shadow:
    0 0 16px rgba(160, 30, 20, 0.3),
    inset 0 0 20px rgba(160, 30, 20, 0.12);
}
.diff-seg.is-active .diff-name {
  color: var(--emerge);
  text-shadow: 0 0 10px rgba(224, 192, 128, 0.25);
}
.diff-name {
  font-family: var(--font-display);
  font-size: 0.98rem;
  letter-spacing: 1px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.diff-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
}
.diff-badge {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 1px;
  color: var(--seg-accent);
  border: 1px solid var(--seg-accent);
  padding: 0 5px;
  line-height: 1.5;
  flex-shrink: 0;
}
.diff-blurb {
  font-family: var(--font-body);
  font-size: 0.72rem;
  font-style: italic;
  color: var(--chalk-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.diff-desc {
  width: 100%;
  margin: 8px auto 0;
  text-align: center;
  font-family: var(--font-body);
  font-size: 0.8rem;
  color: var(--chalk-dim);
  line-height: 1.45;
}
.diff-status {
  width: 100%;
  margin: 4px auto 0;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--amber-dim);
  line-height: 1.4;
  word-break: break-all;
}
.diff-status.is-error {
  color: var(--blood-wet);
}
@media (max-width: 620px) {
  .diff-root {
    max-width: 100%;
  }
  .diff-caption {
    font-size: 0.78rem;
    letter-spacing: 3px;
    margin-bottom: 6px;
  }
  /* 手机：保持三列分段按钮，避免双选单+双门把门挤出首屏 */
  .diff-row {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .diff-seg {
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 3px;
    padding: 8px 4px;
    min-height: 46px;
    border-left-width: 1px;
    border-top: 2px solid var(--seg-accent);
  }
  .diff-name {
    font-size: 0.84rem;
    letter-spacing: 0;
    white-space: nowrap;
  }
  .diff-meta {
    justify-content: center;
    gap: 0;
  }
  .diff-badge {
    font-size: 0.56rem;
    letter-spacing: 0.5px;
    padding: 0 4px;
    line-height: 1.35;
  }
  .diff-blurb {
    display: none;
  }
  .diff-desc {
    font-size: 0.76rem;
    margin-top: 5px;
    line-height: 1.4;
  }
  .diff-status {
    font-size: 0.7rem;
    margin-top: 2px;
  }
}
</style>
