// ================================================================
// 结算掉落校验（移植自 v9 R2 区 __wxhlReward* / __wxhlDrop* 系列）
//
// 目标: AI 生成的掉落物品在入包**之前**完成归一与硬校验 ——
//   · 禁止发放残缺/投影/带不出副本的物品（名称与描述双向判定）
//   · 装备必须是完整字段对象（缺数值即拒绝, 不猜、不补）
//   · 数量/属性/效果统一归一（全角、别名、键值对文本）
//   · 同名掉落先聚合再写; 同名不同属性 / 与背包已有装备不一致 → 拒绝覆盖
// ================================================================

export const EQUIPMENT_TYPES = ['武器', '防具', '饰品'] as const;

/** 装备的完整字段集合（与主卡 装备槽Schema 对齐; 同名覆盖检查逐字段比对） */
export const EQUIPMENT_FIELDS = [
  '名称', '类型', '品质', '阶位', '穿戴门槛', '强化等级', '伤害骰', '倍率', '主属性', '副属性',
  '主属性加成', '副属性加成', '装备防御', '装备闪避', '负重', '效果', '描述', '数量',
] as const;

export function isEquipment(item: any): boolean {
  return (EQUIPMENT_TYPES as readonly string[]).includes(item?.类型);
}

export function rewardError(name: unknown, reason: string): never {
  throw new Error(`奖励「${name || '未命名'}」${reason}；请重新生成物品，本次未写入存档`);
}

/** 禁止发放残缺 / 投影类物品（名称与描述双向判定; 投影仪/投影魔术等真实物品放行） */
export function validateRewardName(name: unknown, description = ''): void {
  const text = String(name ?? '').trim();
  // 只判物品状态: 「投影仪」「投影魔术卷轴」是真实物品, 不是投影
  if (
    /残缺|不完整|投影(?:版|体|品|复制品)|(?:之|的)投影$|[（(【]投影[）)】]|^(?:临时)?投影(?!仪|机|设备|装置|魔术|术式|技能|卷轴|教材)/u.test(
      text,
    )
  ) {
    rewardError(text, '属于禁止发放的残缺或投影物品');
  }
  if (
    /(?:本品|该物品|此物|该装备|此装备|该奖励|此奖励)(?:为|是|属于|系)(?:一个|一件|本体的)?(?:残缺|不完整|临时投影|投影(?!仪|机|设备|装置|魔术|术式|技能))|(?:离开|带离|退出)副本(?:后|即|就)?(?:会|将|便)?(?:消失|消散|失效)/u.test(
      String(description),
    )
  ) {
    rewardError(text, '描述表明其为残缺、投影或无法带离副本的物品');
  }
}

/** 副本生成结果的奖励名预检（支线 / 隐藏 / 成就的「物品名」字段） */
export function validateDungeonRewards<T extends Record<string, any>>(dungeon: T): T {
  for (const group of ['支线任务', '隐藏任务', '副本成就'] as const) {
    for (const task of (dungeon?.[group] ?? []) as any[]) validateRewardName(task?.物品名);
  }
  return dungeon;
}

const 是普通对象 = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** 全角 → 半角并去首尾空白 */
export function asciiText(value: unknown): string {
  return String(value)
    .replace(/[！-～]/g, char => String.fromCharCode(char.charCodeAt(0) - 65248))
    .trim();
}

/** 数值归一: 数字原样; 字符串按纯数字/千分位/「零」解析, 认不出保持原值（由 schema 报错） */
export function rewardNumber(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const text = asciiText(value);
  if (text === '零') return 0;
  if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) return Number(text);
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(text)) return Number(text.replace(/,/g, ''));
  return value;
}

const 数量单位 = '个|件|枚|本|份|瓶|张|把|套|支|颗|块|袋';
const 汉字数量: Record<string, number> = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };

/** 数量归一: 缺省 1; 「×3」「数量：2」「３个」「三件」都归成数字 */
export function rewardQuantity(value: unknown): unknown {
  if (value === undefined) return 1;
  if (typeof value !== 'string') return value;
  const text = asciiText(value).replace(/^数量\s*[:：]\s*/, '');
  const match = new RegExp(`^(?:[xX×]\\s*)?([+-]?\\d+(?:\\.\\d+)?)\\s*(?:${数量单位})?$`).exec(text);
  if (match) return Number(match[1]);
  const chinese = new RegExp(`^([一二两三四五六七八九十])(?:${数量单位})?$`).exec(text);
  return chinese ? 汉字数量[chinese[1]] : value;
}

const 属性别名: Record<string, string> = {
  STR: 'STR', 力量: 'STR',
  AGI: 'AGI', 敏捷: 'AGI',
  CON: 'CON', 体质: 'CON',
  PER: 'PER', 感知: 'PER',
  无: '无', 无属性: '无', NONE: '无', 'N/A': '无', 不适用: '无', '-': '无',
};

/** 主/副属性归一: 中文/英文/「AGI（敏捷）」混写都能认; 认不出保持原值（由 schema 报错） */
export function rewardAttribute(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const text = asciiText(value)
    .replace(/^(?:主|副)属性\s*[:：]?\s*/, '')
    .replace(/\s+/g, '')
    .toUpperCase();
  if (Object.prototype.hasOwnProperty.call(属性别名, text)) return 属性别名[text];
  const parts = text.split(/[()（）/·:：]/).filter(Boolean).map(part => 属性别名[part]);
  return parts.length && parts.every(part => part && part === parts[0]) ? parts[0] : value;
}

/**
 * 效果归一为「效果名 → 效果正文」字典。
 *
 * 接受: 字符串（含「【流血】…；【灼烧】…」具名文本、JSON 文本、"无"）、数组（显式条目或键值对象）、
 * 词典。结构不合法或条目缺正文 → 响亮拒绝（不静默丢弃）。
 */
export function rewardEffectObject(value: unknown, name?: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  const genericKey = (key: unknown) =>
    /^[;；\s]*(?:效果|特效|词条|能力|effect)\s*(?:[0-9０-９一二三四五六七八九十]+)?\s*[:：]?\s*$/i.test(String(key));
  const emptyEffect = (text: string) => /^(?:无|无特殊效果|无效果|none|null)?$/i.test(text.trim());
  const cleanName = (text: unknown) => String(text).trim().replace(/^[【[]\s*|\s*[】\]]$/g, '').trim();
  const plausibleName = (text: unknown): boolean => {
    const title = cleanName(text);
    if (!title || title.length > 40 || genericKey(title)) return false;
    if (/[，,。！？!?；;\r\n%％<>≤≥=]/u.test(title)) return false;
    if (
      /^(?:触发条件|条件|效果说明|说明|描述|伤害|持续时间|冷却时间|冷却|范围|射程|目标|概率|消耗|倍率|属性加成|等级|次数|攻击力|暴击率|防御|闪避|击退|护盾|恢复量|属性|类型|持续|效果|能力|数值)$/u.test(
        title,
      )
    ) {
      return false;
    }
    if (/^(?:当|若|如果|每当|每次|每回合|每场战斗|在.+时|生命值?[低高]|HP\s*[低高]|MP\s*[低高]|On\s|When\s|If\s)/iu.test(title)) return false;
    if (/^(?:命中|攻击|击杀|受击|受到).*(?:时|后|敌人|目标)$/u.test(title)) return false;
    return true;
  };
  const append = (key: unknown, content: unknown): void => {
    const title = String(key).trim();
    if (content == null) rewardError(name, `的「${title}」缺少效果说明`);
    const text = typeof content === 'object' ? JSON.stringify(content) : String(content);
    if (Object.prototype.hasOwnProperty.call(result, title)) {
      if (result[title] !== text) result[title] += '；' + text;
    } else result[title] = text;
  };
  const explicitEntry = (entry: unknown): { title: string; content: unknown } | null => {
    if (!是普通对象(entry)) return null;
    const title = entry.名称 ?? entry.效果名 ?? entry.效果名称;
    if (typeof title !== 'string' || !title.trim()) return null;
    const rest = { ...entry };
    delete rest.名称;
    delete rest.效果名;
    delete rest.效果名称;
    const fields = Object.keys(rest);
    if (!fields.length) rewardError(name, `的「${title}」缺少效果说明`);
    const content =
      fields.length === 1 && ['效果', '描述', '说明', '效果能力', '能力说明', '能力'].includes(fields[0])
        ? rest[fields[0]]
        : rest;
    return { title: cleanName(title), content };
  };
  const namedText = (text: string, fallback: string): void => {
    const source = text.trim();
    const headers: { title: string; start: number; end: number }[] = [];
    const pattern =
      /(^|[\r\n;；])\s*(?:[;；]\s*)?(?:(?:效果|特效|词条|能力|effect)\s*[0-9０-９一二三四五六七八九十]+\s*[:：]\s*)?(?:【([^【】\r\n]{1,40})】|\[([^[\]\r\n]{1,40})\]|([^:：;；\r\n]{1,40}))\s*[:：]\s*/giu;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(source))) {
      const title = cleanName(match[2] ?? match[3] ?? match[4]);
      if (plausibleName(title)) headers.push({ title, start: match.index, end: pattern.lastIndex });
    }
    if (!headers.length) {
      if (!emptyEffect(source)) append(fallback, source);
      return;
    }
    const prefix = source.slice(0, headers[0].start).trim();
    if (prefix && !/^(?:装备)?(?:效果|特效|词条)(?:如下|说明)?[:：]?$/u.test(prefix)) append(fallback, prefix);
    headers.forEach((header, index) => {
      const description = source.slice(header.end, headers[index + 1]?.start ?? source.length).trim();
      if (!description) rewardError(name, `的「${header.title}」缺少效果说明`);
      append(header.title, description);
    });
  };
  const consume = (content: unknown, key: string): void => {
    if (content == null) rewardError(name, `的「${key}」缺少效果说明`);
    const entry = explicitEntry(content);
    if (entry) {
      consume(entry.content, entry.title);
      return;
    }
    if (typeof content === 'string') {
      if (genericKey(key)) {
        namedText(content, key);
        return;
      }
      const text = content.trim();
      // 已具名的条目保留正文, 只去掉重复的标题
      const match = /^(?:【([^】]+)】|\[([^\]]+)\]|([^:：\r\n]+))\s*[:：]\s*([\s\S]*)$/u.exec(text);
      if (match && cleanName(match[1] ?? match[2] ?? match[3]) === cleanName(key)) append(key, match[4]);
      else append(key, content);
    } else append(key, content);
  };
  if (value == null) return result;
  if (typeof value === 'string') {
    const text = value.trim();
    if (emptyEffect(text)) return result;
    if (text.startsWith('{') || text.startsWith('[')) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {}
      if (Array.isArray(parsed) || 是普通对象(parsed)) return rewardEffectObject(parsed, name);
    }
    namedText(text, '效果1');
    return result;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      const explicit = explicitEntry(entry);
      if (explicit) consume(explicit.content, explicit.title);
      else if (是普通对象(entry)) for (const [key, content] of Object.entries(entry)) consume(content, key);
      else consume(entry, `效果${index + 1}`);
    });
    return result;
  }
  if (是普通对象(value)) {
    const entry = explicitEntry(value);
    if (entry) {
      consume(entry.content, entry.title);
      return result;
    }
    for (const [key, content] of Object.entries(value)) consume(content, key);
    return result;
  }
  return result;
}

const 类型别名: Record<string, string> = {
  主武器: '武器', 副武器: '武器', 头部: '防具', 躯干: '防具', 手部: '防具', 下装: '防具',
  护甲: '防具', 盔甲: '防具', 首饰: '饰品', 消耗道具: '消耗品', 技能卷轴: '卷轴',
};

/** 掉落条目归一: 类型别名、数量、属性、效果、装备数值字段（字符串数字转数字） */
export function normalizeDrop(value: unknown): unknown {
  if (!是普通对象(value)) return value;
  const item: Record<string, any> = { ...value };
  if (typeof item.类型 === 'string') {
    const type = asciiText(item.类型);
    const category = /^(武器|防具|饰品)(?:类|[（(·/：:].*)?$/.exec(type);
    item.类型 = 类型别名[type] ?? category?.[1] ?? type;
  }
  item.数量 = rewardQuantity(item.数量);
  if (item.属性 == null) item.属性 = '';
  if (isEquipment(item)) {
    for (const key of ['强化等级', '倍率', '主属性加成', '副属性加成', '装备防御', '装备闪避', '负重']) {
      if (Object.prototype.hasOwnProperty.call(item, key)) item[key] = rewardNumber(item[key]);
    }
    for (const key of ['主属性', '副属性'] as const) {
      const original = item[key];
      const bonusKey = key + '加成';
      let attribute = original;
      if (是普通对象(original)) {
        attribute = original.属性;
        if (original.值 !== undefined) {
          const explicit = rewardNumber(original.值);
          if (item[bonusKey] !== undefined && item[bonusKey] !== explicit) {
            rewardError(item.名称, `的「${key}」与「${bonusKey}」数值冲突`);
          }
          item[bonusKey] = explicit;
        }
      }
      item[key] = rewardAttribute(attribute);
      if (item[key] == null && item[bonusKey] === 0) item[key] = '无';
    }
    item.效果 = rewardEffectObject(item.效果, item.名称);
    if (item.描述 == null || (typeof item.描述 === 'string' && !item.描述.trim())) {
      item.描述 =
        typeof item.属性 === 'string' && item.属性.trim()
          ? item.属性
          : [item.名称, item.品质, item.阶位, item.类型].filter(part => typeof part === 'string' && part).join('·');
    }
  } else if (item.效果 == null) item.效果 = '';
  return item;
}

/** 掉落条目 schema: 装备（完整字段）或普通物品（字符串效果） */
const 效果字典Schema = z.record(z.string(), z.string());

const 普通物品Schema = z.looseObject({
  名称: z.string().trim().min(1),
  品质: z.string().min(1).prefault('无'),
  属性: z.string().prefault(''),
  数量: z.coerce.number().int().min(1).prefault(1),
  类型: z.enum(['消耗品', '材料', '技能书', '卷轴', '职业书', '钥匙', '图纸', '道具', '其他']).prefault('道具'),
  效果: z.union([z.string(), 效果字典Schema]).prefault(''),
  描述: z.string().prefault(''),
});

const 装备物品Schema = z.looseObject({
  名称: z.string().trim().min(1),
  品质: z.string().min(1).prefault('无'),
  属性: z.string().prefault(''),
  数量: z.coerce.number().int().min(1).prefault(1),
  类型: z.enum(EQUIPMENT_TYPES),
  阶位: z.string().min(1),
  穿戴门槛: z.string().min(1),
  强化等级: z.number(),
  伤害骰: z.string().min(1),
  倍率: z.number(),
  主属性: z.enum(['STR', 'AGI', 'CON', 'PER', '无']),
  副属性: z.enum(['STR', 'AGI', 'CON', 'PER', '无']),
  主属性加成: z.number(),
  副属性加成: z.number(),
  装备防御: z.number(),
  装备闪避: z.number(),
  负重: z.number(),
  效果: 效果字典Schema,
  描述: z.string().min(1),
});

export const DropItemSchema = z.union([装备物品Schema, 普通物品Schema]);
export type DropItem = z.output<typeof DropItemSchema>;

/** zod issue → 可读的字段级原因（只取前 5 条） */
export function dropIssueText(issues: readonly any[], item: any = {}): string {
  const all: string[] = [];
  const visit = (list: readonly any[], prefix: string[] = []) => {
    for (const issue of list ?? []) {
      const path = [...prefix, ...(issue.path ?? [])];
      if (issue.code === 'invalid_union' && Array.isArray(issue.errors)) {
        const branches: any[][] = issue.errors;
        const preferred =
          branches.length === 2 && !path.length
            ? branches[isEquipment(item) ? 0 : 1]
            : branches.reduce((best, branch) => (branch.length < best.length ? branch : best), branches[0] ?? []);
        visit(preferred, path);
        continue;
      }
      const field = path.join('.') || '物品结构';
      let reason = '格式不正确';
      if (field === '数量') reason = '须为至少1的整数';
      else if (field === '主属性' || field === '副属性') reason = '须为STR、AGI、CON、PER或无';
      else if (issue.expected === 'number') reason = '缺少数值或不是有效数字';
      else if (issue.expected === 'string') reason = '缺少文字或不是字符串';
      else if (field === '类型') reason = '请填写武器、防具、饰品或普通物品的真实类别';
      all.push(`${field}：${reason}`);
    }
  };
  visit(issues);
  return [...new Set(all)].slice(0, 5).join('；') || '返回格式不完整';
}

/**
 * 逐条校验掉落: 归一 → schema → 名称禁令 → 属性自洽。
 * 任一条不合法整批拒绝 —— 绝不「跳过坏物品只写好的」, 那会让玩家拿着半份掉落实然不觉。
 */
export function validateDrops(items: unknown): DropItem[] {
  if (!Array.isArray(items)) throw new Error('掉落物品必须是数组；本次未写入存档');
  const parsed = items.map((raw, index) => {
    const item = normalizeDrop(raw);
    const result = DropItemSchema.safeParse(item);
    if (!result.success) {
      throw new Error(
        `第${index + 1}项「${(item as any)?.名称 || '未命名'}」：${dropIssueText(result.error.issues, item)}；请重新生成物品，本次未写入存档`,
      );
    }
    return result.data;
  });
  for (const item of parsed as any[]) {
    validateRewardName(item.名称, item.描述);
    if (isEquipment(item)) {
      for (const key of ['主属性', '副属性']) {
        if (item[key] === '无' && item[key + '加成'] !== 0) {
          rewardError(item.名称, `的「${key}」为无，但加成不为0，不能猜测属性`);
        }
      }
    }
    if (
      !isEquipment(item) &&
      ['伤害骰', '穿戴门槛', '主属性', '副属性'].some(key => typeof item[key] === 'string' && !['', '无'].includes(item[key]))
    ) {
      rewardError(item.名称, '含有装备字段却标成普通物品，不能降格入包');
    }
  }
  return parsed;
}

/** 效果字典 → 文本（`名：正文` 用 `；` 分隔） */
export function effectText(effect: unknown): string {
  return 是普通对象(effect)
    ? Object.entries(effect).map(([key, value]) => `${key}：${value}`).join('；')
    : String(effect ?? '');
}

/** 装备的完整数值描述（面板/清单用） */
export function rewardAttributesText(item: any): string {
  if (!isEquipment(item)) return item?.属性 ?? '';
  const stats = [
    `${item.阶位}·${item.类型}`,
    `门槛:${item.穿戴门槛}`,
    `强化:${item.强化等级}`,
    `伤害:${item.伤害骰}×${item.倍率}`,
    `主属性:${item.主属性}+${item.主属性加成}`,
    `副属性:${item.副属性}+${item.副属性加成}`,
    `防御:${item.装备防御}`,
    `闪避:${item.装备闪避}`,
    `负重:${item.负重}`,
  ];
  return [item.属性, ...stats].filter(Boolean).join('｜');
}

/** 掉落展示文本: `名称（品质｜属性或装备数值｜效果）×数量` */
export function dropDisplayText(item: any): string {
  const 主体 = isEquipment(item)
    ? [item.品质, rewardAttributesText(item), effectText(item.效果)]
    : [item.品质, item.属性, effectText(item.效果)];
  return `${item.名称}（${主体.filter(Boolean).join('｜')}）×${item.数量}`;
}

/** 同名同属性才可合并; 数量之外的字段全同才算同一件物品 */
export function rewardSignature(item: any): string {
  const { 数量, ...rest } = item;
  return JSON.stringify(
    Object.keys(rest)
      .sort()
      .map(key => [key, rest[key]]),
  );
}

/** 按名称聚合掉落; 同名不同属性 → 拒绝（不能静默合并覆盖） */
export function groupDrops(items: unknown): Map<string, any> {
  const grouped = new Map<string, any>();
  for (const item of validateDrops(items) as any[]) {
    const previous = grouped.get(item.名称);
    if (previous) {
      if (rewardSignature(previous) !== rewardSignature(item)) {
        rewardError(item.名称, '出现同名不同属性，不能合并覆盖');
      }
      previous.数量 += item.数量;
    } else grouped.set(item.名称, { ...item });
  }
  return grouped;
}

export interface DropWrite {
  路径: string[];
  值: unknown;
}

/**
 * 掉落写入清单（路径相对 `契约者`）。
 * 数量 = 背包已有数量 + 本次数量（覆盖语义下的绝对累加值）; 其余字段整件写入。
 */
export function dropWrites(items: unknown, existingCounts?: Record<string, number>): DropWrite[] {
  const writes: DropWrite[] = [];
  for (const [name, item] of groupDrops(items)) {
    const saved = { ...item };
    if (!isEquipment(item) && !saved.描述) {
      saved.描述 = [item.品质, item.属性, effectText(item.效果)].filter(Boolean).join('｜');
    }
    for (const [field, value] of Object.entries(saved)) {
      writes.push({
        路径: ['背包', name, field],
        值: field === '数量' ? (existingCounts?.[name] ?? 0) + (item.数量 as number) : value,
      });
    }
  }
  return writes;
}

/**
 * 写入前的同名覆盖检查:
 *   - 背包数量若在预览后发生变化 → 拒绝（避免覆盖预览时没算进去的数量）;
 *   - 同名装备的每个字段必须与背包里已有的那件完全一致 → 否则拒绝覆盖（保留玩家原有物品, 要求人工改名区分）。
 */
export function checkExistingDrops(
  items: unknown,
  bag?: Record<string, any> | null,
  expectedCounts?: Record<string, number>,
): void {
  for (const [name, item] of groupDrops(items)) {
    const old = bag?.[name];
    if ((Number(old?.数量) || 0) !== (expectedCounts?.[name] ?? 0)) {
      rewardError(name, '在预览后数量发生变化，请重新读取结算，避免覆盖已有数量');
    }
    if (!old || !(Number(old.数量) > 0)) continue;
    // 同名但类别不一致（旧装备 vs 新普通物品 / 反之）→ 拒绝, 不能写出带装备字段的「混合体」
    const 旧是装备 = isEquipment(old);
    if (旧是装备 !== isEquipment(item)) {
      rewardError(name, '与背包同名物品的类别不一致（装备/普通物品），已阻止覆盖，请先手动区分物品名称');
    }
    if (旧是装备) {
      for (const key of EQUIPMENT_FIELDS) {
        if (key === '数量') continue;
        if (!Object.prototype.hasOwnProperty.call(old, key) || !_.isEqual(old[key], item[key])) {
          rewardError(name, `与背包同名物品的「${key}」不一致，已阻止覆盖，请先手动区分物品名称`);
        }
      }
    }
  }
}
