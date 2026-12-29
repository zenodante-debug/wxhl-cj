import { afterEach, expect, test, vi } from 'vitest';
import { sendFanOpening } from '../fanSend';

const opening = '【无限回廊 · 同人契约者开局】\n最终版';

function mockTavern() {
  vi.useFakeTimers();
  const ctx = { chatId: '当前聊天', chat: [{ is_user: false, mes: '开场白' }], isGenerating: false };
  const field = { value: '', dispatchEvent: vi.fn() };
  const button = { matches: () => false, getClientRects: () => [{}], click: vi.fn() };
  const document = {
    body: { hasAttribute: () => false },
    querySelector: (s: string) => (s === '#send_but' ? button : s === '#send_textarea' ? field : null),
  };
  vi.stubGlobal('window', { parent: { document, SillyTavern: { getContext: () => ctx } } });
  return { ctx, field, button };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('发送键可见却被生成锁忽略时保留草稿，不误报成功，解除后可重试', async () => {
  const { ctx, button, field } = mockTavern();
  const result = expect(sendFanOpening(opening, ctx.chatId)).rejects.toThrow('未检测到开局楼层');
  await vi.advanceTimersByTimeAsync(6100);
  await result;
  expect(field.value).toBe(opening);
  expect(button.click).toHaveBeenCalledTimes(1);
  button.click.mockImplementation(() => setTimeout(() => ctx.chat.push({ is_user: true, mes: field.value }), 400));
  const retry = sendFanOpening(opening, ctx.chatId);
  await vi.advanceTimersByTimeAsync(500);
  await expect(retry).resolves.toBeUndefined();
  await expect(sendFanOpening(opening, ctx.chatId)).rejects.toThrow('重复开局');
  expect(button.click).toHaveBeenCalledTimes(2);
});

test('正常生成、切换聊天、已有草稿均不触发发送', async () => {
  const { ctx, button, field } = mockTavern();
  ctx.isGenerating = true;
  await expect(sendFanOpening(opening, ctx.chatId)).rejects.toThrow('仍在生成');
  ctx.isGenerating = false;
  await expect(sendFanOpening(opening, '其他聊天')).rejects.toThrow('切换');
  field.value = '已有草稿';
  await expect(sendFanOpening(opening, ctx.chatId)).rejects.toThrow('草稿');
  expect(button.click).not.toHaveBeenCalled();
  expect(field.value).toBe('已有草稿');
});

test('输入框已清空、其他楼层写入都不能替代开局回执', async () => {
  const { ctx, button, field } = mockTavern();
  button.click.mockImplementation(() => {
    field.value = '';
    ctx.chat.push({ is_user: false, mes: '系统提示' });
  });
  const result = expect(sendFanOpening(opening, ctx.chatId)).rejects.toThrow('未检测到开局楼层');
  await vi.advanceTimersByTimeAsync(6100);
  await result;
});
