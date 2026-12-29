import { checkEffects, FORBIDDEN_PATTERNS, type EffectEntry } from './effectRules';
import { Q_ORDER, TIER_NAMES } from './equipTables';
import { isBlueprintName, 技能要求表, 配方Schema, type 配方 } from './recipes';
import type { CraftResult } from './craft';

const 必填 = z.string().trim().min(1);
export const AmmoSchema = z.object({
  名称: 必填, 阶位: z.number().int().min(1).max(5), 品质: z.enum(Q_ORDER),
  口径弹型: 必填, 适配枪械: 必填, 效果描述: 必填, 触发条件: 必填, 消耗: 必填, 限制: 必填, 核心材料: 必填,
});
export type AmmoDesign = z.infer<typeof AmmoSchema>;

export function matchesAmmoRecipe(design: AmmoDesign, r: 配方): boolean {
  return r.成品类型 === '道具' && r.道具类型 === '弹药' && r.行业 === '工程' &&
    r.阶位 === design.阶位 && r.品质 === design.品质 &&
    [r.名称, r.成品名].includes(design.名称.trim());
}

/** 文本中可量化的增益逐项交给效果表，替换原文，避免只钳数字而遗留超限描述。 */
function clampText(text: string, entry: EffectEntry, tier: number, warnings: string[]) {
  const pattern = /(命中(?:率)?|闪避(?:率)?|暴击(?:率)?|穿甲(?:率)?|伤害|增伤|攻击力|属性|防御|力量|敏捷|感知|体质|STR|AGI|PER|CON)(\s*(?:增加|提升|提高|加成|增强|额外)?\s*[+＋]?\s*)(\d+(?:\.\d+)?)(\s*[%％]?)/gi;
  return text.replace(pattern, (_, name: string, prefix: string, value: string, unit: string) => {
    const field = /命中|闪避|暴击|穿甲/.test(name) ? '命中闪避' : /伤害|增伤|攻击力/.test(name) ? '伤害百分比' : '属性加成';
    const checked = checkEffects([{ ...entry, [field]: Number(value) }], tier);
    if (!checked.ok) throw new Error(checked.reasons.join('；'));
    warnings.push(...checked.clamped);
    return name + prefix + checked.效果[0][field] + unit;
  });
}

export function prepareAmmo(raw: AmmoDesign) {
  const parsed = AmmoSchema.safeParse(raw);
  if (!parsed.success) throw new Error('请正确填写弹药的' + parsed.error.issues.map(i => i.path.join('.')).join('、'));
  const design = parsed.data;
  if (isBlueprintName(design.名称) || Object.hasOwn(Object.prototype, design.名称)) throw new Error('弹药名称不可用');
  for (const text of Object.values(design)) {
    if (typeof text !== 'string') continue;
    const forbidden = FORBIDDEN_PATTERNS.find(rule => rule.test.test(text));
    if (forbidden) throw new Error('铭刻含违禁项：' + forbidden.名);
  }
  const entry: EffectEntry = { 类型: '触发', 描述: design.效果描述, 触发条件: design.触发条件, 消耗: design.消耗 };
  const checked = checkEffects([entry], design.阶位);
  if (!checked.ok) throw new Error(checked.reasons.join('；'));
  for (const field of ['效果描述', '触发条件', '消耗', '限制'] as const) {
    design[field] = clampText(design[field], entry, design.阶位, checked.clamped);
  }
  const recipe = 配方Schema.parse({
    名称: design.名称, 来源: '自定义', 行业: '工程', 成品类型: '道具', 道具类型: '弹药',
    品质: design.品质, 阶位: design.阶位, 技能要求: 技能要求表[design.品质],
    材料: [{ 类别: '任意', 数量: 1, 核心: true }],
  });
  return { design, recipe, clamped: checked.clamped };
}

export function buildAmmo(prepared: ReturnType<typeof prepareAmmo>, result: CraftResult, maker: string) {
  const { design: d, recipe } = prepared;
  const clauses = `触发：${d.触发条件}｜消耗：${d.消耗}｜限制：${d.限制}`;
  return {
    名称: d.名称, 阶位: TIER_NAMES[d.阶位 - 1], 品质: recipe.品质, 类型: '消耗品', 数量: 1,
    效果: { 铭刻: d.效果描述 + '｜' + clauses },
    描述: [
      `特种弹药｜口径/弹型：${d.口径弹型}｜适配枪械：${d.适配枪械}｜核心材料：${d.核心材料}`,
      `铭刻：${d.效果描述}｜${clauses}`,
      '发射即扣，落空照扣。科技枪械 100% 继承暴击与穿甲，仍守通用上限。',
      result === '杰作' ? `署名：${maker}` : '',
    ].filter(Boolean).join('\n'),
  };
}
