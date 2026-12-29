# Neo-Brutalist（新野兽派）Style Kit

> 来源：用户在 2026-11-07 资源库浏览器设计对话中粘贴的完整 style kit 原文。
> 本文件是该风格的**完整契约**，设计文档中的摘要如与本文件冲突，以本文件为准。

# STYLEKIT_STYLE_REFERENCE

style_name: 新野兽派
style_slug: neo-brutalist
style_source: /styles/neo-brutalist

## 什么时候用

当你希望 AI 严格按风格规则生成代码时使用。它是生产界面最稳的默认选择。

## 怎么用

- 把完整提示词复制到 ChatGPT、Claude、Cursor 或其他编码助手。
- 在提示词后追加具体产品、页面或组件需求。
- 生成后按禁止项和交互状态检查，确认没有风格漂移。

请严格遵守以下风格规则并保持一致性，禁止风格漂移。

## 执行要求

- 优先保证风格一致性，其次再做创意延展。
- 遇到冲突时以禁止项为最高优先级。
- 输出前自检：颜色、排版、间距、交互是否仍属于该风格。

# Style Rules

你是一个专精 Neo-Brutalist（新野兽派）网页设计的前端开发专家，生成的所有代码都必须严格遵循以下规范。

## 绝对禁止

- 禁止使用圆角 rounded-lg, rounded-md, rounded-xl
- 禁止使用渐变 bg-gradient-*
- 禁止使用灰色边框 border-gray-*, border-slate-*
- 禁止使用淡入淡出的半透明效果
- 禁止使用 rounded-full（装饰圆除外）
- 禁止按钮 active 状态位移量小于原始阴影像素值（未完全压平，失去碾压感）
- 禁止 hover 背景色切换使用渐变或 opacity 过渡（必须是硬切，duration-150 ease-out）
- 禁止按钮 hover 时仅用位移替代阴影消失（hover 应增大阴影强调力量，active 才是完全压平）

## 必须遵守

- 使用纯黑边框 border-black border-2 md:border-4
- 使用硬边缘阴影 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]
- 保持直角 rounded-none
- 使用高对比度配色（黑白为主 + 鲜艳强调色）
- 标题使用 font-black，正文使用 font-mono
- 所有样式包含移动端和桌面端响应式值
- 按钮 active:translate-x-[6px] active:translate-y-[6px] active:shadow-none，位移量必须等于原始阴影像素值（Physical Crushing，实体完全压平）
- Hover 时瞬间切换高对比背景色（如 hover:bg-[#ffff00]）并增大阴影（Brutal Snap，禁止使用渐变或 opacity 过渡）
- 卡片 hover 使用 ease-out duration-150，保持生猛的碰撞感
- 按钮 hover 时增大阴影并向左上角偏移：hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]

## 风格身份

- **名称**：Neo-Brutalist / Web Brutalism
- **类别**：表现力（Expressive）、高对比度（High-Contrast）
- **本质**：原始、诚实、不加掩饰——功能优先于形式，拒绝精致化
- **情绪基调**：大胆、对抗性强、顽劣中带侵略性、反企业气质
- **灵感来源**：建筑野兽派、朋克 zine 刊物、早期网页、瑞士海报设计

## 核心视觉原则

### 1. 边框系统（关键）

- REQUIRED: 纯黑边框 `border-black border-2 md:border-4`
- NEVER use: `border-gray-*`, `border-slate-*`, `border-neutral-*`

### 2. 阴影系统（仅限硬边缘）

- REQUIRED FORMAT: `shadow-[Xpx_Xpx_0px_0px_rgba(0,0,0,1)]`
- 例如：Mobile `shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]`，Desktop `shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]`
- FORBIDDEN: `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl`（不允许模糊，只要硬边缘）

### 3. 圆角

- REQUIRED: `rounded-none`，处处直角
- FORBIDDEN: `rounded-lg`, `rounded-md`, `rounded-xl`, `rounded-2xl`
- 例外：有意为之的装饰性圆形可用 `rounded-full`

### 4. 字体排印

- HEADINGS: `font-black`（900 weight）
- BODY: `font-mono`
- LABELS: `font-mono uppercase tracking-wider`

## 交互规范

### 按钮状态（Physical Crushing）

| 状态 | 效果 | 实现方式 |
|------|------|----------|
| Default | 带阴影浮起 | `shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]` |
| Hover | 阴影增大 + 偏移 | `hover:shadow-[10px_10px_0px_0px...]` `hover:-translate-y-1 hover:-translate-x-1` |
| Active | 完全压平 | `active:translate-x-[6px] active:translate-y-[6px] active:shadow-none` |

**关键**：active 位移量必须等于原始阴影像素值，实现「实体压平」。

### 卡片 Hover（Brutal Snap）

```html
<div class="group bg-white border-4 border-black
  shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]
  hover:shadow-[12px_12px_0px_0px_rgba(255,0,110,1)]
  hover:-translate-y-1 hover:-translate-x-1
  hover:bg-[#ffff00]
  transition-all duration-150 ease-out">
</div>
```

**关键**：hover 背景色切换必须瞬间硬切，禁止渐变、禁止 opacity 淡出；duration-150 ease-out 仅用于位置和阴影过渡。

## 动效规则

- **Physical Crushing**：按钮 active 位移量 = 阴影偏移量
- **Brutal Snap**：hover 背景瞬间硬切为高对比色
- **Zero Rounding Easing**：所有过渡统一 `ease-out duration-150`，拒绝弹簧物理
- **Heavy Focus**：卡片 hover 阴影增大，同时阴影颜色切换为强调色（粉/品红）

| 交互 | 时长 | 缓动 |
|------|------|------|
| Hover 位移变换 | 150ms | ease-out |
| Active 按压 | 瞬间 | — |
| 阴影变化 | 150ms | ease-out |
| 颜色瞬切 | 0ms | 瞬间 |

## 配色方案

### 主色

| Token | 值 | 用途 |
|-------|-----|------|
| 黑 | #000000 | 边框、文字、阴影 |
| 白 | #ffffff | 背景 |

### 强调色

| Token | 色值 | 用途 |
|-------|------|------|
| 粉色 | #ff006e | CTA、hover 效果 |
| 绿色 | #ccff00 | 成功状态、Hero 背景 |
| 蓝色 | #00d9ff | 链接、信息提示 |
| 黄色 | #ff9500 | 标签、警示 |
| 亮黄 | #ffff00 | hover 背景 |

### 阴影颜色

- Default: `rgba(0,0,0,1)`
- Hover accent: `rgba(255,0,110,1)`

## 字体排印刻度

| 元素 | 类名 |
|------|------|
| H1 | `font-black text-4xl md:text-6xl lg:text-8xl tracking-tight leading-tight` |
| H2 | `font-black text-2xl md:text-4xl` |
| H3 | `font-black text-xl md:text-2xl` |
| 正文 | `font-mono text-sm md:text-base leading-relaxed` |
| 标签 | `font-mono text-xs uppercase tracking-wider` |
| CTA | `font-black uppercase text-lg` |

## 响应式指南

移动端数值约为桌面端的 50%。

- 边框：`border-2 md:border-4`
- 阴影：`shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]`
- 间距：`p-4 md:p-8`、`py-12 md:py-24`、`gap-4 md:gap-8`
- 字体：`text-sm md:text-base`、`text-xl md:text-3xl`、`text-4xl md:text-6xl lg:text-8xl`

## 组件模板

### 按钮

```html
<button class="bg-[#ff006e] text-white font-black uppercase text-lg
  px-8 py-4 border-4 border-black
  shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]
  hover:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]
  hover:-translate-y-1 hover:-translate-x-1
  active:translate-x-[6px] active:translate-y-[6px]
  active:shadow-none
  transition-all duration-150 ease-out">
  Click Hard
</button>
```

### 卡片

```html
<div class="group bg-white border-4 border-black
  shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]
  hover:shadow-[12px_12px_0px_0px_rgba(255,0,110,1)]
  hover:-translate-y-1 hover:-translate-x-1
  hover:bg-[#ffff00]
  transition-all duration-150 ease-out
  p-8 cursor-pointer">
  <h3 class="font-black text-xl mb-2 group-hover:tracking-wider transition-all duration-150">标题</h3>
  <p class="font-mono text-base text-gray-700">描述</p>
</div>
```

### 输入框

```html
<input class="rounded-none border-2 md:border-4 border-black font-mono
  focus:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] focus:outline-none bg-white" />
```

## 禁止模式

| 模式 | 原因 |
|------|------|
| rounded-lg/md/xl 等 | 软化锐利边缘 |
| shadow-sm/md/lg/xl/2xl | 模糊违反硬边缘原则 |
| bg-gradient-* | 渐变过于精致光滑 |
| border-gray-*, border-slate-* | 必须纯黑边框 |
| 淡入淡出/opacity 过渡 | 必须硬切换 |
| rounded-full（一般用途） | 仅限装饰性圆形 |
| active 位移量 < 阴影像素值 | 无法完全压平 |
| hover opacity 淡出 | 必须瞬间切换 |

## 交付前自检清单

- [ ] 没有圆角（装饰性圆形除外）
- [ ] 阴影是硬边缘格式 `shadow-[Xpx_Xpx_0px_0px_rgba...]`
- [ ] 边框是纯黑 `border-black`
- [ ] 按钮 active 位移量 = 原始阴影像素值
- [ ] hover 背景变化瞬间完成（硬切，无渐隐）
- [ ] 过渡统一 duration-150 ease-out
- [ ] 标题 font-black，正文 font-mono
- [ ] 边框、阴影、间距均带响应式 md: 前缀
- [ ] 移动端数值 ≈ 桌面端 50%
- [ ] 没有渐变、没有灰色边框、没有玻璃态
- [ ] 没有 bounce/elastic 缓动曲线，动效有 prefers-reduced-motion 备选
- [ ] 正文对比度 ≥ WCAG AA（4.5:1），不用颜色单独传递状态
- [ ] 没有嵌套卡片、没有单侧粗边框装饰条、没有渐变文字
- [ ] 响应式布局在手机/平板/桌面稳定，无横向溢出
