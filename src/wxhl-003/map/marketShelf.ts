import { applyWriting, writing, hasDirection } from './marketWriting';
import { checkDiscovery } from './marketInspiration';
import { customShelf, type Assessment } from './marketCustom';
import { fit, marketPrompt, offer, type Offer, type Query } from './market';
import { checkLot, drawLots, type Lot } from './marketRules';

export type Listing = Offer & { raw: any; query: Query };
export type Options = {
  query: Query;
  actor: any;
  smart: boolean;
  rules: string;
  previous: string[];
  request: (prompt: string) => Promise<unknown>;
  parse: (reply: unknown) => unknown;
  lots?: Lot[];
  references?: string[];
};

export async function fillShelf(options: Options): Promise<{ valid: Listing[]; note: string; report?: Assessment }> {
  if(options.references) options={...options,query:{...options.query,inspired:true}};
  return options.query.custom ? customShelf(options) : regularShelf(options);
}

async function regularShelf({
  query,
  actor,
  smart,
  rules,
  previous,
  request,
  parse,
  references,
  lots = drawLots(query, smart),
}: Options) {
  const order: Query = { ...query, version: 2 };
  const w=writing(query);
  const count=w.name ? 1 : 6;
  const valid: Listing[] = [];
  const errors = new Set<string>();
  const selected = new Set<number>();
  const openings = new Set<string>();
  for (let attempt = 0; attempt < 2 && valid.length < count; attempt++) {
    const remaining = lots.filter(l => !selected.has(l.序号));
    const prompt = marketPrompt(
      order,
      actor,
      smart,
      rules,
      w.name ? [] : [...previous, ...valid.map(x => x.item.名称)],
      remaining,
      count - valid.length,
      references,
    );
    const hint = attempt
      ? '\n仅补齐剩余' +
        (count - valid.length) +
        '件，保留已验收商品。指定原文照用，其他简介与机制避免重复：' +
        JSON.stringify(valid.map(x => [x.raw.描述, x.raw.技能?.机制])).slice(0, 1250) +
        '。纠正：' +
        ([...errors].slice(0, 6).join('；') || '商品数量不足')
      : '';
    let response;
    try {
      response = await request(prompt + hint);
    } catch (e) {
      if (!valid.length) throw e;
      errors.add('补货请求失败');
      break;
    }
    let rows: any[];
    try {
      const data: any = parse(response);
      rows = Array.isArray(data) ? data : data?.商品;
      if (!Array.isArray(rows)) throw Error();
    } catch {
      errors.add('应返回商品数组及合法JSON');
      continue;
    }
    for (const row of rows.slice(0, 6)) {
      if (valid.length === count) break;
      try {
        const raw=applyWriting(order,row);
        const lot = remaining.find(x => x.序号 === Number(raw?.序号));
        if (lots.length) {
          if (!lot || selected.has(lot.序号)) throw Error('按指定序号供货，不得重号');
          checkLot(lot, raw);
        }
        const result = offer(raw, order, actor.头部.军衔);
        checkDiscovery(
          query,
          raw,
          valid.map(x => x.raw),
        );
        if (valid.some(x => x.item.名称 === result.item.名称)) throw Error('商品名重复');
        const start = raw.描述
          .trim()
          .replace(/[\s，。！？“”「」]/g, '')
          .slice(0, 8);
        if (!w.description && openings.has(hasDirection(order) ? raw.描述.trim() : start)) throw Error('简介不要套用同一句式');
        openings.add(hasDirection(order) ? raw.描述.trim() : start);
        if (lot) selected.add(lot.序号);
        valid.push({ ...result, raw, query: order, lot });
      } catch (e) {
        errors.add(e instanceof Error ? e.message.slice(0, 100) : '商品结构不符');
      }
    }
  }
  if (!valid.length) throw Error(([...errors].slice(0, 3).join('；') || '没有符合条件的商品') + '，原货架已保留');
  if (smart) {
    const score = (x: Listing) => Number(fit(actor, x).includes('暂不能')) * 2 + Number(x.price > actor.经济.UP);
    valid.sort((a, b) => score(a) - score(b));
  }
  return {
    valid,
    note: valid.length === count ? '' : '实际上架 ' + valid.length + ' / ' + count + ' 件。' + [...errors].slice(0, 2).join('；'),
  };
}
