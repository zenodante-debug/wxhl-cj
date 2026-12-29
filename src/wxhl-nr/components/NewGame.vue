<script setup lang="ts">
import gsap from 'gsap';
import { useRouter } from 'vue-router';
import BackgroundSelect from './BackgroundSelect.vue';
import CharacterCreation from './CharacterCreation.vue';
import DifficultySelect from './DifficultySelect.vue';
import EjsControllerSelect from './EjsControllerSelect.vue';
import FanCreation from './FanCreation.vue';
import FinalSeal from './FinalSeal.vue';
import IdentitySelect from './IdentitySelect.vue';
import PresetSelect from './PresetSelect.vue';
import TraitsPanel from './TraitsPanel.vue';
import type { Background } from '../background';
import { ensureDifficultyApplied } from '../difficultyApply';
import { ensureEjsControllerApplied } from '../ejsControllerApply';
import { store } from '../store';

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  o: number;
  life: number;
}

const router = useRouter();
const stage = ref<'choice' | 'custom' | 'traits' | 'preset' | 'background' | 'identity' | 'final' | 'fan'>('choice');
const emberCanvas = ref<HTMLCanvasElement | null>(null);
let particles: Particle[] = [];
let ctx: CanvasRenderingContext2D | null = null;
let tick = 0;
let removeTicker: (() => void) | null = null;

function draw() {
  const canvas = emberCanvas.value;
  if (!canvas || !ctx) return;
  tick++;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const p of particles) {
    p.y += p.vy;
    p.x += p.vx + 0.15 * Math.sin(0.008 * tick + p.life);
    p.life -= 0.001;
    if (p.life <= 0 || p.y < -20) {
      p.y = canvas.height + 20;
      p.x = Math.random() * canvas.width;
      p.life = 1;
    }
    const alpha = p.o * Math.max(0, p.life);
    if (alpha < 0.01) continue;
    ctx.beginPath();
    ctx.fillStyle = `rgba(180,80,30,${alpha})`;
    ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = `rgba(200,100,40,${0.12 * alpha})`;
    ctx.arc(p.x, p.y, 3 * p.r, 0, 2 * Math.PI);
    ctx.fill();
  }
}

function initCanvas() {
  const canvas = emberCanvas.value;
  if (!canvas || !canvas.parentElement) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  ctx = canvas.getContext('2d');
  particles = [];
  for (let i = 0; i < 40; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1 * Math.random() + 0.2,
      vx: 0.15 * (Math.random() - 0.5),
      vy: -(0.12 * Math.random() + 0.03),
      o: 0.3 * Math.random() + 0.06,
      life: Math.random(),
    });
  }
}

function backToTitle() {
  store.pullBack();
  router.push('/');
}

/** 契约发送完成：淡出整个界面，露出楼下正文 */
function onContractComplete() {
  console.info('[NewGame] Contract sent.');
  document.body.style.background = 'transparent';
  const appEl = document.getElementById('app');
  if (appEl) {
    appEl.style.transition = 'opacity 0.5s';
    appEl.style.opacity = '0';
    setTimeout(() => (appEl.style.display = 'none'), 500);
  }
}

/** 背景选定（含跳过）：快照进表单，进入身份序列选择 */
function onBackgroundSelect(bg: Background | null) {
  store.form.background = bg;
  stage.value = 'identity';
}

/** 进门前兜底写入难度与 EJS 控制器；任一失败停在选择屏，由对应状态行红字报错 */
async function openStage(next: 'custom' | 'preset' | 'fan') {
  try {
    await ensureDifficultyApplied();
    await ensureEjsControllerApplied();
    stage.value = next;
  } catch (error) {
    console.error('[捏人] 难度或 EJS 控制器写入失败，已阻止进入', error);
  }
}

onMounted(() => {
  gsap.fromTo(
    '.choice-inner',
    { opacity: 0, y: 20 },
    { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', delay: 0.4 },
  );
  if (stage.value === 'choice') {
    setTimeout(() => {
      initCanvas();
      gsap.ticker.add(draw);
      removeTicker = () => gsap.ticker.remove(draw);
    }, 100);
  }
});

onUnmounted(() => {
  removeTicker?.();
});
</script>

<template>
  <div class="newgame-root">
    <!-- Choice Screen -->
    <div v-if="stage === 'choice'" class="choice-screen">
      <div class="behind-doors-bg">
        <div class="ambient-mist"></div>
      </div>
      <!-- Ember particles overlay -->
      <canvas ref="emberCanvas" class="choice-ember-canvas"></canvas>
      <!-- Content -->
      <a class="back-link" style="position: absolute; z-index: 20" @click="backToTitle">← 退回门外</a>
      <div class="choice-inner doors-wrapper">
        <div class="choice-controls">
          <DifficultySelect />
          <EjsControllerSelect />
        </div>
        <div class="doors-row">
          <div class="big-door door-white" @click="openStage('custom')">
            <div class="door-glow"></div>
            <div class="door-inner">
              <div class="door-text">自主捏人</div>
              <div class="door-sub">无尽的可能</div>
            </div>
          </div>
          <div class="big-door door-black" @click="openStage('preset')">
            <div class="door-glow"></div>
            <div class="door-inner">
              <div class="door-text">预设开局</div>
              <div class="door-sub">既定的宿命</div>
            </div>
          </div>
          <button class="big-door door-fan" @click="openStage('fan')">
            <span class="door-glow"></span>
            <span class="door-inner">
              <span class="door-text">同人契约者</span>
              <span class="door-sub">异世的来客</span>
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- Character Creation Screen -->
    <div v-else-if="stage === 'custom'" class="custom-screen">
      <div class="screen-header">
        <a class="back-link" @click="stage = 'choice'">← 返回选择</a>
      </div>
      <CharacterCreation @seal="stage = 'traits'" />
    </div>

    <!-- Traits & Feats Screen -->
    <div v-else-if="stage === 'traits'" class="custom-screen">
      <div class="screen-header">
        <a class="back-link" @click="stage = 'custom'">← 返回刻印</a>
      </div>
      <TraitsPanel @confirm="stage = 'background'" />
    </div>

    <!-- Background Selection Screen -->
    <div v-else-if="stage === 'background'" class="custom-screen">
      <div class="screen-header">
        <a class="back-link" @click="stage = 'traits'">← 返回特质</a>
      </div>
      <BackgroundSelect @select="onBackgroundSelect" />
    </div>

    <!-- Identity Screen -->
    <div v-else-if="stage === 'identity'" class="custom-screen">
      <div class="screen-header">
        <a class="back-link" @click="stage = 'background'">← 重选羁绊</a>
      </div>
      <IdentitySelect @confirm="stage = 'final'" />
    </div>

    <!-- Final Seal Screen -->
    <div v-else-if="stage === 'final'" class="custom-screen">
      <div class="screen-header">
        <a class="back-link" @click="stage = 'identity'">← 重选身份</a>
      </div>
      <FinalSeal @complete="onContractComplete" @back="stage = 'custom'" @reselect="stage = 'background'" />
    </div>

    <!-- Preset Selection Screen -->
    <div v-else-if="stage === 'preset'" class="preset-screen">
      <div class="screen-header">
        <a class="back-link" @click="stage = 'choice'">← 返回选择</a>
      </div>
      <PresetSelect />
    </div>
    <KeepAlive>
      <FanCreation
        v-if="stage === 'fan'"
        class="custom-screen"
        @back="stage = 'choice'"
        @complete="onContractComplete"
      />
    </KeepAlive>
  </div>
</template>

<style scoped>
.newgame-root {
  width: 100%;
  aspect-ratio: 9/16;
  min-height: 660px;
  max-height: 920px;
  overflow: hidden;
  position: relative;
  background: var(--bg-void);
}
.choice-screen,
.custom-screen,
.preset-screen {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
  z-index: 5;
}
.back-link {
  font-family: var(--font-display);
  font-size: 0.85rem;
  color: var(--amber-dim);
  cursor: pointer;
  text-decoration: none;
  transition: color 0.2s;
  padding: 10px 14px;
  display: inline-block;
  flex-shrink: 0;
  z-index: 10;
  position: relative;
}
.back-link:hover {
  color: var(--amber);
}
.screen-header {
  flex-shrink: 0;
  position: relative;
  z-index: 10;
  border-bottom: 1px solid rgba(120, 50, 20, 0.22);
  background: rgba(6, 4, 3, 0.85);
}
.choice-ember-canvas {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}
.custom-screen,
.preset-screen {
  background:
    radial-gradient(ellipse at 50% 0%, rgba(180, 60, 20, 0.08) 0%, transparent 40%),
    linear-gradient(180deg, #0a0705 0%, #060403 50%, #0a0705 100%);
}

/* 抉择界面的三扇门 */
.behind-doors-bg {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 40%, #150604 0%, #030101 100%);
  z-index: 1;
  overflow: hidden;
}
.ambient-mist {
  position: absolute;
  inset: -20%;
  background: radial-gradient(circle, rgba(160, 30, 20, 0.1) 0%, transparent 60%);
  opacity: 0.5;
  animation: mistDrift 15s ease-in-out infinite alternate;
}
@keyframes mistDrift {
  0% {
    transform: scale(1) translate(0, 0);
  }
  100% {
    transform: scale(1.2) translate(-20px, 10px);
  }
}
.doors-wrapper {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 20px;
  justify-content: safe center;
  align-items: center;
  padding: 52px 20px 24px;
  perspective: 1200px;
  overflow-y: auto;
  overflow-x: hidden;
}
.choice-controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  width: 100%;
  flex-shrink: 0;
}
.doors-row {
  display: flex;
  gap: 4%;
  justify-content: center;
  align-items: center;
  width: 100%;
  flex-shrink: 0;
}
.big-door {
  width: 280px;
  height: clamp(320px, 55vw, 480px);
  max-height: 480px;
  border-radius: 6px 6px 0 0;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
  overflow: hidden;
}

/* 文字所在的绝对容器 */
.door-inner {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: row-reverse; /* 右边大字，左边小字 */
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  pointer-events: none;
  z-index: 2;
}

.door-text {
  writing-mode: vertical-rl;
  font-size: 2.4rem;
  letter-spacing: 0.5em;
  text-align: center;
}

.door-sub {
  writing-mode: vertical-rl;
  font-size: 0.9rem;
  letter-spacing: 0.4em;
  text-align: center;
  opacity: 0.8;
}

.door-glow {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.5s;
}
.big-door:hover .door-glow {
  opacity: 1;
}

/* 白门：自主捏人（黑色衬线字，苍白石碑质感） */
.door-white {
  background: linear-gradient(180deg, #e6ded5 0%, #b8a898 100%);
  border: 2px solid #8a7868;
  box-shadow:
    0 15px 40px rgba(0, 0, 0, 0.6),
    inset 0 0 50px rgba(0, 0, 0, 0.2);
}
.door-white::before {
  content: '';
  position: absolute;
  inset: 12px;
  border: 1px solid rgba(0, 0, 0, 0.2);
  border-radius: 3px 3px 0 0;
  transition: border-color 0.4s;
}
.door-white:hover {
  transform: translateY(-15px) scale(1.03);
  border-color: #ffffff;
  box-shadow:
    0 25px 60px rgba(255, 255, 255, 0.2),
    inset 0 0 60px rgba(255, 255, 255, 0.4);
}
.door-white:hover::before {
  border-color: rgba(0, 0, 0, 0.5);
}

.door-white .door-text {
  font-family: var(--font-display);
  color: #0a0705;
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.8);
}
.door-white .door-sub {
  font-family: var(--font-display);
  color: #332211;
}
.door-white .door-glow {
  background: radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.6) 0%, transparent 65%);
}

/* 黑门：预设开局（白色无衬线粗体，深渊金属质感） */
.door-black {
  background: linear-gradient(180deg, #100604 0%, #050201 100%);
  border: 2px solid #4a1010;
  box-shadow:
    0 15px 40px rgba(0, 0, 0, 0.9),
    inset 0 0 50px rgba(0, 0, 0, 0.8);
}
.door-black::before {
  content: '';
  position: absolute;
  inset: 12px;
  border: 1px dashed rgba(160, 30, 20, 0.3);
  border-radius: 3px 3px 0 0;
  transition: border-color 0.4s;
}
.door-black:hover {
  transform: translateY(-15px) scale(1.03);
  border-color: var(--blood-bright);
  box-shadow:
    0 25px 60px rgba(160, 30, 20, 0.3),
    inset 0 0 60px rgba(160, 30, 20, 0.2);
}
.door-black:hover::before {
  border-color: rgba(200, 50, 30, 0.6);
}

.door-black .door-text {
  font-family: var(--font-body);
  font-weight: 900;
  color: #f0e8d8;
  text-shadow: 0 0 10px rgba(160, 30, 20, 0.8);
}
.door-black .door-sub {
  font-family: var(--font-mono);
  color: var(--amber-dim);
}
.door-black .door-glow {
  background: radial-gradient(circle at 50% 50%, rgba(180, 40, 20, 0.2) 0%, transparent 65%);
}

.door-fan {
  border: 2px solid #b48b56;
  background: radial-gradient(ellipse at 50% 0%, #704526, transparent 68%), linear-gradient(#29160c, #130904);
  box-shadow:
    inset 0 0 32px #120805,
    0 12px 32px #0009;
  font-family: var(--font-display);
  color: #f5d79e;
}
.door-fan::before {
  content: '';
  position: absolute;
  inset: 9px;
  border: 1px solid #bb905777;
}
.door-fan:hover {
  transform: translateY(-12px);
  border-color: #f4d49a;
}
.door-fan .door-glow {
  background: radial-gradient(ellipse, #e8af5926, transparent 70%);
}
/* 响应式：针对手机等较窄的屏幕排版 */
@media (max-width: 620px) {
  .newgame-root {
    aspect-ratio: auto;
    height: 740px;
    min-height: 680px;
    max-height: none;
  }
  .back-link {
    padding: 8px 12px;
    font-size: 0.88rem;
  }
  .doors-wrapper {
    gap: 14px;
    justify-content: flex-start;
    padding: 44px 12px 18px;
  }
  .choice-controls {
    gap: 12px;
  }
  .doors-row {
    flex-direction: row;
    gap: 6px;
    margin-top: 2px;
  }
  .big-door {
    flex: 1;
    min-width: 0;
    width: auto;
    max-width: none;
    height: 102px;
    max-height: none;
    border-radius: 4px;
  }
  .door-white::before,
  .door-black::before,
  .door-fan::before {
    inset: 6px;
  }
  .door-inner {
    flex-direction: column;
    gap: 4px;
    padding: 0 4px;
  }
  .door-text,
  .door-sub {
    writing-mode: horizontal-tb;
    letter-spacing: 3px;
  }
  .door-text {
    font-size: clamp(12px, 3.75vw, 20px);
    letter-spacing: 0.05em;
  }
  .door-sub {
    font-size: clamp(10px, 2.85vw, 12px);
    letter-spacing: 0.08em;
  }
}
</style>
