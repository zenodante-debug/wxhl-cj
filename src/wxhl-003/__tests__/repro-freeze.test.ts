import { describe, expect, it } from 'vitest';
import { rollBuildWithRules, normalizeDungeonRuleConfig, composeDungeonRulePrompt, dungeonRuleConfigFromRecord } from '../dungeonTagged';
import { buildDungeonPrompt, buildEnterPrompt } from '../dungeonGen';
import { assemblePanelText, DungeonGenResultSchema, mapToVariables } from '../dungeonRules';
import { validateDungeonRewards } from '../settlementValidation';
import { rollRewards } from '../dice';

const player = { 姓名: '刘林', 等级: 11, 阶位: '一阶', CR: 4.5, 晋升试炼: false };

const result = {
  副本名称: '夜雨霓虹',
  副本来源: '《赛博朋克2077》（电子游戏）',
  副本背景: '一段背景描述',
  日常调和说明: '',
  主线任务: { 名称: '主线名', 说明: '主线说明' },
  支线任务: [
    { 名称: '支线一', 说明: '说明一', 物品名: '接入仓' },
    { 名称: '支线二', 说明: '说明二', 物品名: '义体' },
    { 名称: '支线三', 说明: '说明三', 物品名: '芯片' },
  ],
  世界事件: [
    { 名称: '事件一', 说明: '说明一', 影响: '影响一' },
    { 名称: '事件二', 说明: '说明二', 影响: '影响二' },
  ],
  隐藏任务: [
    { 名称: '隐藏一', 说明: '说明一', 物品名: '黑墙碎片' },
    { 名称: '隐藏二', 说明: '说明二', 物品名: '灵魂杀手' },
  ],
  副本成就: [
    { 名称: '成就一', 说明: '说明一', 难度: '顺路可完成', 物品名: '挂件' },
    { 名称: '成就二', 说明: '说明二', 难度: '需特定规划', 物品名: '挂件' },
    { 名称: '成就三', 说明: '说明三', 难度: '改变局部战局', 物品名: '挂件' },
    { 名称: '成就四', 说明: '说明四', 难度: '深度介入', 物品名: '挂件' },
    { 名称: '成就五', 说明: '说明五', 难度: '直面核心灾难', 物品名: '挂件' },
    { 名称: '成就六', 说明: '说明六', 难度: '触碰世界底层规则', 物品名: '挂件' },
  ],
  固有角色: [
    { 名称: '摩根·黑手', 位阶: '四阶' as const, 等级: 70 },
    { 名称: '强尼·银手', 位阶: '三阶' as const, 等级: 55 },
  ],
  其他契约者: [
    { 真名: '陈默', 称号: '无', 等级: 11, 阵营: '中立' },
    { 真名: '林晚', 称号: '夜莺', 等级: 12, 阵营: '特管局' },
  ],
  事件点名角色: [],
};

describe('复现: 掷骰 → 生成 prompt → 校验 → 拼面板 全链路不卡死', () => {
  const 各模式 = [
    { mode: 'tagged' as const },
    { mode: 'legacy' as const },
    { mode: 'legacy' as const, enabled: { 时代背景: false } },
    { mode: 'tagged' as const, enabled: { 来源地域: false, 副标签: false, 时间限制: false } },
  ];
  for (const rawConfig of 各模式) {
    it(`mode=${rawConfig.mode} enabled=${JSON.stringify((rawConfig as any).enabled ?? {})}`, () => {
      for (let i = 0; i < 10; i++) {
        const { build, records } = rollBuildWithRules(3, '一阶', normalizeDungeonRuleConfig(rawConfig));
        const { rewards, records: rewardRecords } = rollRewards();
        const config = dungeonRuleConfigFromRecord({ build });
        const prompt = buildDungeonPrompt(
          build,
          [...records, ...rewardRecords],
          '玩家数据',
          '',
          '匹配池',
          '一阶',
          11,
          '正常运转',
          undefined,
          undefined,
          { 规则配置: config },
        );
        expect(prompt.length).toBeGreaterThan(100);
        const parsed = DungeonGenResultSchema.parse(result);
        validateDungeonRewards(parsed as any);
        const panel = assemblePanelText(parsed, build, rewards, player as any);
        expect(panel).toContain('<Panel Enhancement>');
        mapToVariables(parsed, build, rewards, player as any);
        const enter = buildEnterPrompt(parsed, build);
        expect(enter.length).toBeGreaterThan(10);
      }
    });
  }
});
