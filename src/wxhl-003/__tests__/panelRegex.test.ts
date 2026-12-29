import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rollBuild, rollRewards } from '../dice';
import { assemblePanelText, type DungeonGenResult } from '../dungeonRules';
import { assembleEnemyPanelFromEntity } from '../enemyRules';
import { assembleSettlementPanel, computeSettlement, SettlementGenResultSchema, type SettlementSnapshot } from '../settlementRules';

// 从无限回廊13.1.png 的 chara / data.extensions.regex_scripts 原样提取。
// 有原卡时直接执行原卡正则，并核对快照。无本地 PNG 的测试机使用同一份 findRegex。
const 原始正则 = {
  7: String.raw`<副本任务>\s*##\s*副本名称:\s*([^\n]*)\s*##\s*副本背景:\s*([^\n]*)\s*##\s*副本来源:\s*([^\n]*)\s*##\s*副本类型:\s*([^\n]*)\s*##\s*时间限制:\s*([^\n]*)\s*##\s*主线任务\s*名称:\s*([^\n]*)\s*描述:\s*([^\n]*)\s*奖励:\s*([^\n]*)\s*惩罚:\s*([^\n]*)\s*##\s*支线任务1\s*名称:\s*([^\n]*)\s*描述:\s*([^\n]*)\s*奖励:\s*([^\n]*)\s*##\s*支线任务2\s*名称:\s*([^\n]*)\s*描述:\s*([^\n]*)\s*奖励:\s*([^\n]*)\s*##\s*支线任务3\s*名称:\s*([^\n]*)\s*描述:\s*([^\n]*)\s*奖励:\s*([^\n]*)\s*##\s*隐藏任务1\s*名称:\s*([^\n]*)\s*描述:\s*([^\n]*)\s*奖励:\s*([^\n]*)\s*##\s*隐藏任务2\s*名称:\s*([^\n]*)\s*描述:\s*([^\n]*)\s*奖励:\s*([^\n]*)\s*<\/副本任务>`,
  8: String.raw`<副本世界事件和成就列表>\s*##\s*世界事件1\s*名称:\s*([^\n]*)\s*描述:\s*([^\n]*)\s*影响:\s*([^\n]*)\s*##\s*世界事件2\s*名称:\s*([^\n]*)\s*描述:\s*([^\n]*)\s*影响:\s*([^\n]*)\s*##\s*副本成就奖励梯度\s*(★[^\n]*)\s*(★★[^\n]*)\s*(★★★[^\n]*)\s*(★★★★[^\n]*)\s*(★★★★★[^\n]*)\s*(★★★★★★[^\n]*)\s*<\/副本世界事件和成就列表>`,
  9: String.raw`<副本人物生成>\s*##\s*契约者名单\s*契约者:\s*([^\n]*)\s*##\s*固有角色\s*角色列表:\s*([^\n]*)\s*<\/副本人物生成>`,
  10: String.raw`<基础结算奖励>\s*##\s*最终评价:\s*([^\n]*)\s*##\s*评价倍率:\s*([^\n]*)\s*##\s*CR态度:\s*([^\n]*)\s*##\s*CR奖励倍率:\s*([^\n]*)\s*##\s*位阶修正:\s*([^\n]*)\s*##\s*基础EXP汇总:\s*([^\n]*)\s*##\s*基础UP汇总:\s*([^\n]*)\s*##\s*最终EXP:\s*([^\n]*)\s*##\s*最终UP:\s*([^\n]*)\s*##\s*RP获得:\s*([^\n]*)\s*##\s*当前RP余额:\s*([^\n]*)\s*##\s*军衔状态:\s*([^\n]*)\s*</基础结算奖励>`,
  11: String.raw`<特殊结算奖励>\s*##\s*PEXP获得:\s*([^\n]*)\s*##\s*当前PEXP:\s*([^\n]*)\s*##\s*职业进度:\s*([^\n]*)\s*##\s*称号获得:\s*([^\n]*)\s*##\s*称号效果:\s*([^\n]*)\s*##\s*称号选择:\s*([^\n]*)\s*##\s*掉落清单:\s*([\s\S]*?)##\s*副本成就已达成:\s*([\s\S]*?)##\s*副本成就未达成:\s*([\s\S]*?)##\s*隐藏任务公示:\s*([\s\S]*?)##\s*CR变动:\s*([^\n]*)\s*##\s*更新后CR:\s*([^\n]*)\s*##\s*回廊态度:\s*([^\n]*)\s*##\s*史诗记录:\s*([^\n]*)\s*##\s*副本周期:\s*([^\n]*)\s*##\s*现实时间:\s*([^\n]*)\s*</特殊结算奖励>`,
  28: String.raw`/<enemy>(?=(?:[^<]|<(?!\/?enemy>))*<\/enemy>)\s*\[名称\|((?:[^\[\]]|\[[^\[\]|]*\])*)\]\s*\[类型\|((?:[^\[\]]|\[[^\[\]|]*\])*)\]\s*(?:\[外观\|((?:[^\[\]]|\[[^\[\]|]*\])*)\]\s*)?\[生命\|([^|\]]+?)(?:\s*\|\s*MP\s*[:：]?\s*(?:(?:0\/0|无)(?=\s*\])|([^\]]+?)))?\s*\]\s*(?:\[威胁\|((?:[^\[\]]|\[[^\[\]|]*\])*)\]\s*)?(?:\[属性\|(?:【等级】([^|\]]+?)\s*\|\s*【阶位】([^|\]]+?)\s*\|\s*STR[:：]\s*([^|\]]+?)\s*\|\s*AGI[:：]\s*([^|\]]+?)\s*\|\s*CON[:：]\s*([^|\]]+?)\s*\|\s*PER[:：]\s*([^\]]+?)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\]\s*)?(?:\[衍生属性\|(?:【HP】([^|\]]+?)\s*\|\s*【MP】\s*(?:(?:0\/0|无)(?=\s*\|)|([^|\]]+?))\s*\|\s*【耐力】\s*(?:(?:0\/0|无)(?=\s*\|)|([^|\]]+?))\s*\|\s*【防御】([^|\]]+?)\s*\|\s*【减伤率】([^|\]]+?)\s*\|\s*【闪避】([^|\]]+?)\s*\|\s*【移动】([^|\]]+?)\s*\|\s*【负重】([^|\]]+?)\s*\|\s*【暴击率】([^|\]]+?)\s*\|\s*【暴击倍率】([^|\]]+?)\s*\|\s*【行动次数】([^|\]]+?)\s*\|\s*【韧性】([^\]]+?)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\]\s*)?(?:\[防御\|(?:【防御】([^|\]]+?)\s*\|\s*【闪避】([^\]]+?)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\]\s*)?(?:\[底牌\|(?:【称号】((?:[^\[\]]|\[[^\[\]|]*\])*?)\s*\/\s*【天赋】((?:[^\[\]]|\[[^\[\]|]*\])*?)\s*\/\s*【血统】((?:[^\[\]]|\[[^\[\]|]*\])*?)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\]\s*)?(?:\[职业\|(?:【职业名称】((?:[^\[\]]|\[[^\[\]|]*\])*?)\s*\/\s*【职业特性】((?:[^\[\]]|\[[^\[\]|]*\])*?)\s*\/\s*【职业技能】((?:[^\[\]]|\[[^\[\]|]*\])*?)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\]\s*)?(?:\[装备\|(?:【头部】\s*(?:无(?=\s*\/)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\/\s*【躯干】\s*(?:无(?=\s*\/)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\/\s*【手部】\s*(?:无(?=\s*\/)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\/\s*【下装】\s*(?:无(?=\s*\/)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\/\s*【饰品】\s*(?:无(?=\s*\/)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\/\s*【主武器】\s*(?:无(?=\s*\/)|((?:[^\[\]]|\[[^\[\]|]*\])*?))\s*\/\s*【副武器】\s*(?:无(?=\s*\])|((?:[^\[\]]|\[[^\[\]|]*\])*?))|(?:无(?=\s*\])|((?:[^\[\]]|\[[^\[\]|]*\])*?)))\s*\]\s*)?(?:\[技能\|((?:[^\[\]]|\[[^\[\]|]*\])*)\]\s*)?<\/enemy>/gi`,
};

function 读取角色卡() {
  const path = '../无限回廊13.1.png';
  if (!fs.existsSync(path)) return;
  // latin1 保持字节偏移，按 PNG 块长度读取，避免把校验码拼进 base64。
  const png = fs.readFileSync(path, 'latin1');
  const lengthAt = (off: number) => new DataView(
    Uint8Array.from(png.slice(off, off + 4), c => c.charCodeAt(0)).buffer,
  ).getUint32(0);
  for (let off = 8; off < png.length; off += 12 + lengthAt(off)) {
    if (png.slice(off + 4, off + 14) !== 'tEXtchara\0') continue;
    const data = atob(png.slice(off + 14, off + 8 + lengthAt(off)));
    const json = new TextDecoder().decode(Uint8Array.from(data, c => c.charCodeAt(0)));
    return JSON.parse(json).data.extensions.regex_scripts;
  }
  throw new Error('角色卡中缺少 chara');
}
const 脚本 = 读取角色卡();

function 匹配(index: keyof typeof 原始正则, text: string) {
  const source = 脚本 ? 脚本[index].findRegex : 原始正则[index];
  expect(source).toBe(原始正则[index]);
  const rx = index === 28 ? new RegExp(source.slice(1, source.lastIndexOf('/')), 'gi') : new RegExp(source);
  const m = rx.exec(text);
  expect(m, `RX[${index}]`).not.toBeNull();
  return m!;
}

describe('13.1 角色卡实际正则', () => {
  it('RX[7..9] 锁档与正文分离，所有展示字段压平，存档原文保持多行', () => {
    const 任务 = (名称: string) => ({ 名称, 说明: '第一步\r\n第二步', 物品名: '剑\n鞘', 影响: '城门\n关闭', 难度: '探\n索' });
    const result: DungeonGenResult = {
      副本名称: '回\n响', 副本背景: '风\r\n雪', 副本来源: '原\n创', 日常调和说明: '', 初始身份: '旅人',
      主线任务: { 名称: '取\n剑', 说明: '【本场 S49 C5 中期 R1 CR43 T1 L18 在场】\n【战绩 精英2 首领1 隐藏0 濒死0】\n【主线完美】\n【RP已领=影狼2】\n取剑\n归来' },
      支线任务: ['一','二','三'].map(任务), 隐藏任务: ['甲','乙'].map(任务), 世界事件: ['雪','风'].map(任务),
      副本成就: Array.from('一二三四五六', 任务), 固有角色: [{ 名称: '旅\n者', 位阶: '二阶', 等级: 30 }],
      其他契约者: [{ 真名: '月\n影', 称号: '无', 等级: 15, 阵营: '中立' }], 事件点名角色: [],
    };
    const panel = assemblePanelText(result, rollBuild(5, '一阶').build, rollRewards().rewards,
      { 姓名: '零\n号', 等级: 18, 阶位: '一阶', CR: 4.3, 军衔: '列兵', 晋升试炼: false });
    const task = 匹配(7, panel);
    expect(task[7]).toBe('取剑 归来');
    expect(匹配(8, panel)[3]).toBe('城门 关闭');
    expect(匹配(9, panel)[2]).toContain('旅 者');
    expect(panel).not.toMatch(/【本场|【战绩|【主线完美|已领/);
    expect(result.主线任务.说明).toContain('【战绩');
  });

  it('RX[10..11] 所有 ## 字段单行，整数 CR 也固定一位小数', () => {
    const snapshot = {
      副本名称: '雪\n原', 当前RP: 2, 当前PEXP: 10, 军衔: '上\n士', 职业等级: 2, PEXP_升级所需: 80,
      当前现实日期: '2025年5月10日', 当前现实时间: '深夜\n23:59',
      成就清单: [{ 名称: '风雪', 难度: '★', 说明: '冒雪\n出门', 奖励: '10\nUP' }],
      隐藏任务清单: [{ 名称: '归\n来', 说明: '到\n家', 奖励: '5\nUP' }],
    } as SettlementSnapshot;
    const ai = SettlementGenResultSchema.parse({ 评价等级: 'S', 达成的成就: ['风雪'], 史诗记录: '穿越\n风雪',
      称号: { 名称: '旅\n人', 效果: { 雪: '不\n冷' } } });
    const result = computeSettlement({
      评价等级: 'S', 击杀: ai.击杀, 副本天数: 2, 基础EXP汇总: 20, 基础UP汇总: 50, 完成的支线数: 3,
      隐藏任务数: 2, 成就星数: [5, 6, 4], 天赋试炼次数: 0, 职业专属支线条数: 0,
      CR: 3.5, 阶位: '一阶', 旧周期: 1, 旧资格分: 100, 现实日期: snapshot.当前现实日期,
    });
    const panel = assembleSettlementPanel(result, ai, snapshot);
    expect(匹配(10, panel)[12]).toBe('上 士');
    expect(匹配(11, panel)[12]).toBe('4.0');
    for (const block of panel.matchAll(/<(?:基础|特殊)结算奖励>\n([\s\S]+?)\n<\//g)) {
      expect(block[1].split('\n').every(s => s.startsWith('## '))).toBe(true);
    }
    expect(panel).toContain('冒雪 出门');
    expect(panel).toContain('穿越 风雪');
  });

  it('RX[28] 命中整卡及结构化分组，实算四维和 12 项衍生属性，无回写', () => {
    const mob = { 类型: 'BOSS', 头部: { 等级: 20, 阶位: '一阶' }, 外貌: '白发[夜|雪]\n长衣',
      属性: { 基础: { STR: 11, AGI: 8, CON: 34, PER: 8 } },
      装备: { 头部: { 名称: '铁冠', 主属性: 'CON', 主属性加成: 2 } },
      通用技能: { '暴击[破甲]': { 效果: { 刺穿: '1|2' } } } };
    const copy = _.cloneDeep(mob);
    const panel = assembleEnemyPanelFromEntity('影狼', mob, '威胁高', { 赛季信息: { 当前赛季: 49, 当前副本周期: 1 } });
    const groups = 匹配(28, panel);
    expect(groups[0]).toBe(panel);
    expect(groups.slice(4, 7)).toEqual(['360/360', '30/30', '威胁高']);
    expect(groups.slice(7, 13)).toEqual(['Lv.20', '一阶', '11', '8', '36', '8']);
    expect(groups[13]).toBeUndefined();
    expect(groups.slice(14, 17)).toEqual(['360/360', '30/30', '360/360']);
    expect(groups.slice(14, 26).every(Boolean)).toBe(true);
    expect(groups[26]).toBeUndefined();
    expect(mob).toEqual(copy);
  });
});
