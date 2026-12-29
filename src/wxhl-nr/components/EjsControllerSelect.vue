<script setup lang="ts">
import { EJS_CONTROLLER_OPTIONS, ejsControllerMeta, type EjsControllerId } from '../ejsController';
import { ejsControllerState, selectEjsController } from '../ejsControllerApply';
import { store } from '../store';

const options = EJS_CONTROLLER_OPTIONS;

const statusText = computed(() => {
  if (ejsControllerState.applying) return '正在写入世界书……';
  if (ejsControllerState.error) return ejsControllerState.error;
  const name = ejsControllerMeta(store.ejsController).name;
  if (ejsControllerState.appliedId === store.ejsController) return `已应用：${name}`;
  return `待写入：进入任一门前自动应用「${name}」`;
});

function pick(id: EjsControllerId) {
  void selectEjsController(id).catch(() => {
    /* 错误已写入 ejsControllerState.error，由状态行展示 */
  });
}
</script>

<template>
  <div class="ejs-root">
    <div class="ejs-caption">◆ 事件流控制（EJS 控制器） ◆</div>
    <div class="ejs-row" role="radiogroup" aria-label="EJS 控制器">
      <button
        v-for="option in options"
        :key="option.id"
        type="button"
        class="ejs-seg"
        :class="{ 'is-active': store.ejsController === option.id }"
        :style="{ '--seg-accent': option.accent }"
        role="radio"
        :aria-checked="store.ejsController === option.id"
        :disabled="ejsControllerState.applying"
        @click="pick(option.id)"
      >
        <span class="ejs-name">{{ option.name }}</span>
        <span class="ejs-meta">
          <span class="ejs-badge">{{ option.badge }}</span>
          <span class="ejs-blurb">{{ option.blurb }}</span>
        </span>
      </button>
    </div>
    <p class="ejs-desc">{{ ejsControllerMeta(store.ejsController).desc }}</p>
    <p class="ejs-status" :class="{ 'is-error': Boolean(ejsControllerState.error) }">{{ statusText }}</p>
  </div>
</template>

<style scoped>
.ejs-root {
  width: 100%;
  max-width: 560px;
  flex-shrink: 0;
  padding: 0;
}
.ejs-caption {
  text-align: center;
  font-family: var(--font-display);
  font-size: 0.92rem;
  letter-spacing: 5px;
  color: var(--amber-dim);
  margin-bottom: 10px;
  text-shadow: 0 0 10px rgba(160, 30, 20, 0.28);
}
.ejs-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  width: 100%;
}
.ejs-seg {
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
.ejs-seg:hover:not(:disabled) {
  border-color: var(--blood-bright);
  transform: translateY(-2px);
  box-shadow: 0 0 14px rgba(160, 30, 20, 0.2);
}
.ejs-seg:active:not(:disabled) {
  transform: scale(0.98);
}
.ejs-seg:disabled {
  opacity: 0.55;
  cursor: wait;
}
.ejs-seg.is-active {
  border-color: var(--blood-bright);
  box-shadow:
    0 0 16px rgba(160, 30, 20, 0.3),
    inset 0 0 20px rgba(160, 30, 20, 0.12);
}
.ejs-seg.is-active .ejs-name {
  color: var(--emerge);
  text-shadow: 0 0 10px rgba(224, 192, 128, 0.25);
}
.ejs-name {
  font-family: var(--font-display);
  font-size: 0.98rem;
  letter-spacing: 1px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.ejs-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
}
.ejs-badge {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 1px;
  color: var(--seg-accent);
  border: 1px solid var(--seg-accent);
  padding: 0 5px;
  line-height: 1.5;
  flex-shrink: 0;
}
.ejs-blurb {
  font-family: var(--font-body);
  font-size: 0.72rem;
  font-style: italic;
  color: var(--chalk-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ejs-desc {
  width: 100%;
  margin: 8px auto 0;
  text-align: center;
  font-family: var(--font-body);
  font-size: 0.8rem;
  color: var(--chalk-dim);
  line-height: 1.45;
}
.ejs-status {
  width: 100%;
  margin: 4px auto 0;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--amber-dim);
  line-height: 1.4;
  word-break: break-all;
}
.ejs-status.is-error {
  color: var(--blood-wet);
}
@media (max-width: 620px) {
  .ejs-root {
    max-width: 100%;
  }
  .ejs-caption {
    font-size: 0.78rem;
    letter-spacing: 2px;
    margin-bottom: 6px;
  }
  /* 手机：三列紧凑分段按钮，与难度选择条对齐 */
  .ejs-row {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .ejs-seg {
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 3px;
    padding: 8px 4px;
    min-height: 46px;
    border-left-width: 1px;
    border-top: 2px solid var(--seg-accent);
  }
  .ejs-name {
    font-size: 0.82rem;
    letter-spacing: 0;
    white-space: nowrap;
  }
  .ejs-meta {
    justify-content: center;
    gap: 0;
  }
  .ejs-badge {
    font-size: 0.56rem;
    letter-spacing: 0.5px;
    padding: 0 4px;
    line-height: 1.35;
  }
  .ejs-blurb {
    display: none;
  }
  .ejs-desc {
    font-size: 0.76rem;
    margin-top: 5px;
    line-height: 1.4;
  }
  .ejs-status {
    font-size: 0.7rem;
    margin-top: 2px;
  }
}
</style>
