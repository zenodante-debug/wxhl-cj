/** 使用宿主的正常发送流程，等到玩家楼层确实写入才报告成功。 */
interface Context {
  chatId?: string;
  getCurrentChatId?: () => string;
  chat: { is_user?: boolean; mes?: string }[];
  isGenerating?: boolean | (() => boolean);
  streamingProcessor?: { isFinished?: boolean };
}

function context(): Context {
  const host = window.parent as Window & { SillyTavern?: { getContext(): Context } };
  const ctx = host.SillyTavern?.getContext();
  if (!ctx || !Array.isArray(ctx.chat)) throw new Error('无法读取当前聊天，档案已保留。');
  return ctx;
}

function sameChat(originalChat: string | undefined) {
  const ctx = context();
  if (originalChat && (ctx.chatId ?? ctx.getCurrentChatId?.()) !== originalChat)
    throw new Error('聊天已切换，请回到原聊天。');
  return ctx;
}

export function checkIdle(originalChat: string | undefined) {
  const ctx = sameChat(originalChat);
  const doc = window.parent.document;
  const busy = typeof ctx.isGenerating === 'function' ? ctx.isGenerating() : ctx.isGenerating;
  if (
    busy ||
    ctx.streamingProcessor?.isFinished === false ||
    doc.body.hasAttribute('data-generating') ||
    doc.querySelector('#mes_stop')?.getClientRects().length
  ) {
    throw new Error('酒馆仍在生成，请等本轮结束后再试。');
  }
  return ctx;
}

export async function sendFanOpening(text: string, originalChat: string | undefined) {
  const doc = window.parent.document;
  const ctx = checkIdle(originalChat);
  const field = doc.querySelector<HTMLTextAreaElement>('#send_textarea');
  const button = doc.querySelector<HTMLElement>('#send_but');
  if (!field || field.disabled || !button || button.matches(':disabled') || !button.getClientRects().length)
    throw new Error('酒馆暂时无法发送，请检查连接。');
  if (field.value && field.value !== text) throw new Error('酒馆输入框已有草稿，请先保存并清空。');
  if (ctx.chat.some(m => m.is_user)) throw new Error('聊天已有玩家消息，请先核对楼层，避免重复开局。');
  const start = ctx.chat.length;
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  button.click();

  // 点击可能被酒馆的生成锁直接忽略，输入框清空也不等于发出。
  for (let i = 0; i < 60; i++) {
    const added = sameChat(originalChat)
      .chat.slice(start)
      .find(m => m.is_user);
    if (added) {
      if (added.mes?.trim() === text.trim()) return;
      throw new Error('检测到不同的玩家消息，请核对聊天内容，避免重复发送。');
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('未检测到开局楼层，档案已保留。请核对聊天，若尚未发出可重试。');
}
