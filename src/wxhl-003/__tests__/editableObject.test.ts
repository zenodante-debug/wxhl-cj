import { klona } from 'klona';
import source from '../EditableObject.vue?raw';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as Vue from 'vue';
import { compileScript, parse } from 'vue/compiler-sfc';

// Vitest 配置没有 Vue 插件。直接编译本地组件，在无 DOM 的 Vue renderer 中触发真实模板事件。
const filename = 'EditableObject.vue';
const { descriptor } = parse(source, { filename });
const { content } = compileScript(descriptor, { id: 'editor', inlineTemplate: true });
const js = ts.transpileModule(content, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const component = new Function('require', 'exports', 'klona', 'ref', 'toRef', 'watch', 'onBeforeUnmount',
  js + '\nreturn exports.default;')(
  () => Vue, {}, klona, Vue.ref, Vue.toRef, Vue.watch, Vue.onBeforeUnmount,
);

function mountEditor() {
  const inputs: Record<string, any>[] = [];
  const renderer = Vue.createRenderer<any, any>({
    createElement(tag) {
      const el = {};
      if (tag === 'input') inputs.push(el);
      return el;
    },
    patchProp(el, key, _prev, next) { el[key] = next; },
    createText: () => ({}), createComment: () => ({}),
    setText() {}, setElementText() {}, insert() {}, remove() {},
    parentNode: () => null, nextSibling: () => null,
  });
  const value = Vue.ref({ 装备: { 武器: { 负重: 3 } }, 名称: '旧' });
  const update = vi.fn();
  const app = renderer.createApp(() => Vue.h(component, { value: value.value, 'onUpdate:value': update }));
  app.mount({});
  const input = (i: number, text: string) => inputs[i].onInput({ target: { value: text } });
  return { value, update, input, close: () => app.unmount() };
}

describe('EditableObject', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('多层输入合并为最后一次编辑后 150ms 的一次独立快照', () => {
    const { input, value, update, close } = mountEditor();
    input(0, '5');
    vi.advanceTimersByTime(100);
    input(1, '新');
    vi.advanceTimersByTime(149);
    expect(value.value.装备.武器.负重).toBe(3);
    expect(update).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(update).toHaveBeenCalledWith({ 装备: { 武器: { 负重: 5 } }, 名称: '新' });
    close();
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('同一轮输入后立即卸载也提交嵌套字段，且不会重复发送', () => {
    const { input, update, close } = mountEditor();
    input(0, '12');
    close();
    expect(update).toHaveBeenCalledWith({ 装备: { 武器: { 负重: 12 } }, 名称: '旧' });
    vi.advanceTimersByTime(300);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('外部替换 props 时取消旧草稿，后续编辑使用新值', async () => {
    const { input, value, update, close } = mountEditor();
    input(1, '未发送');
    value.value = { 装备: { 武器: { 负重: 7 } }, 名称: '替换' };
    await Vue.nextTick();
    vi.advanceTimersByTime(200);
    expect(update).not.toHaveBeenCalled();
    input(0, '9');
    close();
    expect(update).toHaveBeenCalledWith({ 装备: { 武器: { 负重: 9 } }, 名称: '替换' });
  });
});
