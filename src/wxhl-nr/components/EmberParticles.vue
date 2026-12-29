<script setup lang="ts">
import gsap from 'gsap';

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  o: number;
  life: number;
}

const props = withDefaults(defineProps<{ particleCount?: number; baseColor?: string; speed?: number }>(), {
  particleCount: 50,
  baseColor: '180,80,30',
  speed: 0.1,
});

const canvasRef = ref<HTMLCanvasElement | null>(null);
let particles: Particle[] = [];
let ctx: CanvasRenderingContext2D | null = null;
let tick = 0;

function resize() {
  const canvas = canvasRef.value;
  if (!canvas || !canvas.parentElement) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

function initParticles() {
  const canvas = canvasRef.value;
  if (!canvas) return;
  particles = [];
  for (let i = 0; i < props.particleCount; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.2 * Math.random() + 0.2,
      vx: (Math.random() - 0.5) * (2 * props.speed),
      vy: -(Math.random() * props.speed * 1.5 + 0.4 * props.speed),
      o: 0.35 * Math.random() + 0.08,
      life: Math.random(),
    });
  }
  tick = 0;
}

function draw() {
  const canvas = canvasRef.value;
  if (!canvas || !ctx) return;
  tick++;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const color = props.baseColor;
  for (const p of particles) {
    p.y += p.vy;
    p.x += p.vx + 0.2 * Math.sin(0.008 * tick + p.life);
    p.life -= 0.001;
    if (p.life <= 0 || p.y < -20) {
      p.y = canvas.height + 20;
      p.x = Math.random() * canvas.width;
      p.life = 1;
    }
    const alpha = p.o * Math.max(0, p.life);
    if (alpha < 0.01) continue;
    ctx.beginPath();
    ctx.fillStyle = `rgba(${color},${alpha})`;
    ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = `rgba(${color},${0.15 * alpha})`;
    ctx.arc(p.x, p.y, 3.5 * p.r, 0, 2 * Math.PI);
    ctx.fill();
  }
}

onMounted(() => {
  if (!canvasRef.value) return;
  ctx = canvasRef.value.getContext('2d');
  resize();
  initParticles();
  window.addEventListener('resize', resize);
  gsap.ticker.add(draw);
});

onUnmounted(() => {
  window.removeEventListener('resize', resize);
  gsap.ticker.remove(draw);
});
</script>

<template>
  <canvas ref="canvasRef" class="ember-canvas"></canvas>
</template>

<style scoped>
.ember-canvas {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
</style>
