import { ranks, recycle, stock, type Offer } from './market';

export function current() {
  const ctx = (window.parent as any).SillyTavern?.getContext?.();
  const chat = ctx?.chatId ?? ctx?.getCurrentChatId?.();
  if (!chat || ctx.groupId || !Array.isArray(ctx.chat)) throw Error('请打开无限回廊单人聊天');
  let floor = ctx.chat.length - 1;
  while (floor >= 0 && ctx.chat[floor]?.is_system) floor--;
  const msg = ctx.chat[floor];
  if (
    !msg ||
    msg.is_user ||
    ctx.streamingProcessor?.isFinished === false ||
    (typeof ctx.isGenerating === 'function' ? ctx.isGenerating() : ctx.isGenerating) === true
  )
    throw Error('请等待本轮回复结束');
  const api = typeof Mvu !== 'undefined' ? Mvu : (window.parent as any).Mvu;
  if (!api?.getMvuData || !api.replaceMvuData) throw Error('请等待 MVU 加载完成');
  const scope = { type: 'message' as const, message_id: floor };
  const data = api.getMvuData(scope);
  const actor = data?.stat_data?.契约者;
  if (
    !actor?.头部?.姓名 ||
    !Number.isSafeInteger(actor.经济?.UP) ||
    typeof actor.背包 !== 'object' ||
    !actor.背包 ||
    Array.isArray(actor.背包)
  )
    throw Error('当前楼层缺少契约者、UP 或背包数据');
  const key = 'wxhl003.market.1.' + JSON.stringify([ctx.characterId, chat, actor.头部.姓名]);
  const cycle = String(actor.赛季信息?.当前副本周期 ?? 0);
  const signature = JSON.stringify([key, cycle, floor, msg.swipe_id, msg.send_date, msg.mes, actor]);
  return { actor, key, cycle, signature, data, api, scope };
}

export function transfer(actor: any, o: Offer, selling: boolean, tradeId: string, quantity = 1) {
  if (!ranks.includes(actor.头部.军衔)) throw Error('少尉及以上军衔开放');
  const name = o.item.名称,
    bag = actor.背包,
    balance = actor.经济.UP;
  if (!Number.isSafeInteger(o.price) || o.price <= 0 || !Number.isSafeInteger(balance)) throw Error('请核对余额与报价');
  if (!Number.isSafeInteger(quantity) || quantity < 1 || (!selling && quantity !== 1)) throw Error('请核对交易数量');
  const total = o.price * quantity;
  const next = balance + (selling ? total : -total);
  if (!Number.isSafeInteger(next) || next < 0) throw Error('UP 余额不足');
  const other = ((actor.特殊资源 ??= {}).其他 ??= {});
  const ledger = (other.高级市场 ??= {});
  if (typeof ledger !== 'object' || Array.isArray(ledger) || Object.hasOwn(ledger, tradeId))
    throw Error('交易记录异常或已成交');
  if (selling) {
    const item = bag[name];
    const remaining = stock(item) - quantity;
    if (!Object.hasOwn(bag, name) || remaining < 0 || recycle(item, name) !== o.price)
      throw Error('背包数量或报价已改变');
    if (!remaining) delete bag[name];
    else if (typeof item === 'number') bag[name] = remaining;
    else bag[name] = { ...item, 数量: remaining };
  } else {
    if (name in bag) throw Error('背包中已有同名物品，未覆盖原物品');
    bag[name] = JSON.parse(JSON.stringify(o.item));
  }
  actor.经济.UP = next;
  ledger[tradeId] = { 名称: name, 交易: selling ? '回收' : '购入', 数量: quantity, 金额: total, 余额: next };
}
let writing = false;
export async function pay(signature: string, o: Offer, selling: boolean, id: string, quantity = 1) {
  if (writing) throw Error('交易处理中');
  const s = current();
  if (s.signature !== signature) throw Error('楼层或角色状态已改变，请同步后重新核对');
  const data = _.cloneDeep(s.data);
  transfer(data.stat_data.契约者, o, selling, id, quantity);
  writing = true;
  try {
    await s.api.replaceMvuData(data, s.scope);
    const check = current();
    const bag = check.actor.背包,
      expected = data.stat_data.契约者;
    if (
      check.key !== s.key ||
      check.scope.message_id !== s.scope.message_id ||
      check.actor.经济.UP !== expected.经济.UP ||
      !check.actor.特殊资源?.其他?.高级市场?.[id] ||
      stock(bag[o.item.名称]) !== stock(expected.背包[o.item.名称])
    )
      throw Error();
    return check;
  } catch {
    throw Error('交易结果未能核实，请先检查当前楼层余额、背包与交易记录，勿重复提交。');
  } finally {
    writing = false;
  }
}
