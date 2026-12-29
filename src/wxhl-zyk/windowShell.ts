/**
 * 悬浮窗外壳：自包含 srcdoc —— 零外部资源 + html/body 撑满。
 *
 * 不能用共享的 createScriptIdIframe：它的 srcdoc 面向 slash-runner 场景，内嵌 6 个
 * jsdelivr 资源（jquery / jquery-ui / tailwind 运行时 / lodash / fontawesome /
 * adjust_iframe_height），对本项目有两重实害：
 * ① iframe 的 load 事件要等全部子资源就绪——无代理用户连不通 jsdelivr 时 load 永不触发，
 *    vue 不挂载，入口按钮已隐藏、透明 iframe 盖住屏幕吞点击（用户感知为「点不开/闪退」）；
 * ② adjust_iframe_height.js 用 ResizeObserver 持续把 iframe 元素高度改写成文档内容高度，
 *    窗口随内容不断长高、超出屏幕（且与 mobile-compat 的定位补丁互相打架）。
 * 本悬浮窗是自包含 vue 应用（样式由 teleportStyle 注入编译产物），外壳只需要一个
 * 干净文档 + 完整高度链（html/body 100%，根节点 h-full 才能解析，内容在内部滚动）。
 */
export const WINDOW_SRCDOC = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
*,*::before,*::after{box-sizing:border-box;}
html,body{margin:0;padding:0;height:100%;overflow:hidden;}
</style>
</head>
<body></body>
</html>`;

/** 创建悬浮窗 iframe（script_id 标记便于酒馆助手在脚本重载时清理） */
export function createWindowShell(): JQuery<HTMLIFrameElement> {
  return $(`<iframe>`).attr({
    script_id: getScriptId(),
    frameborder: 0,
    srcdoc: WINDOW_SRCDOC,
  }) as JQuery<HTMLIFrameElement>;
}
