import { describe, expect, it } from 'vitest';
import type { BuildRoll, RollRecord } from '../dice';
import { buildDungeonPrompt, buildFreeTextPrompt, buildEnemyPrompt, buildEnterPrompt } from '../dungeonGen';
import { 敌人锚定 } from '../crTable';

/** 测试通用锚定: 一阶 Lv.11 @ CR 4.5 → 保底 11 / 偏移 +4 / 封顶 20 */
const 锚定 = 敌人锚定(11, '一阶', 4.5);

const build: BuildRoll = {
  副本类型: '和平',
  媒介来源: '民俗·神话传说',
  题材大类: '都市',
  来源地域: '日本',
  核心特色标签: '规则怪谈/怪异模因',
  核心特色标签骰: 7,
  队友标签: '赛博朋克/矩阵空间',
  队友标签骰: 8,
  副模块: '密室解谜',
  副模块骰: 11,
  IP热度: '中等',
  IP热度骰: 20,
  时间限制天: 5,
  是新手副本: false,
  是日常副本: false,
};

const records: RollRecord[] = [
  { 标签: '副本类型', 表达式: '1d4', 骰值: 1, 映射: '和平' },
  { 标签: '核心特色标签', 表达式: '1d50', 骰值: 7, 映射: '规则怪谈/怪异模因' },
  { 标签: '主线·UP', 表达式: '1d100+250', 骰值: 92, 映射: '342' },
];

describe('职业支线与新手主线保护', () => {
  const generate = (职业名: string, 新手 = false, 晋升试炼 = false) => {
    const args = [{ ...build, 是新手副本: 新手 }, records, '', '', '', '一阶', 1, ''] as const;
    const extra = { 职业名, 晋升试炼 };
    return [
      buildDungeonPrompt(...args, undefined, undefined, extra),
      buildFreeTextPrompt('设定', ...args, extra),
    ];
  };
  it.each(['', '   ', ' 无 '])('职业名为「%s」时不加职业支线，常规场无新手限制', job => {
    for (const p of generate(job)) {
      expect(p).not.toContain('自然嵌入 1 条职业专属支线');
      expect(p).not.toContain('防具上限 ≤ 2 件');
    }
  });
  it('职业专属支线自然占用既有名额，晋升试炼保留第 3 条', () => {
    for (const p of generate(' 铁卫 ', true, true)) {
      expect(p).toContain('既有 3 条支线中自然嵌入 1 条职业专属支线');
      expect(p).toContain('第 1 或第 2 条');
      expect(p).toContain('本职【铁卫】');
      expect(p).toContain('50~100 PEXP');
      expect(p).toContain('主线 BOSS 防具上限 ≤ 2 件，防御与闪避均按精英级封顶');
    }
    for (const p of generate('铁卫')) {
      expect(p).toContain('本职【铁卫】');
      expect(p).not.toContain('第 3 条留给晋升试炼');
    }
  });
});

describe('buildDungeonPrompt', () => {
  const p = buildDungeonPrompt(build, records, '契约者: 刘林\n等级: Lv.11', '世界书内容', '人榜候选…', '二阶', 11, '危机四伏');

  it('包含规则原文的关键节', () => {
    expect(p).toContain('副本生成');
    expect(p).toContain('日常副本调和规则');
  });

  it('包含全部锁定骰值与其映射', () => {
    expect(p).toContain('1d100+250');
    expect(p).toContain('342');
    expect(p).toContain('规则怪谈/怪异模因');
  });

  it('带禁止改动骰值的死命令', () => {
    expect(p).toContain('严禁');
    expect(p).toContain('改动、重掷、忽略、四舍五入或自行编造');
  });

  it('带上玩家数据与匹配池原文', () => {
    expect(p).toContain('契约者: 刘林');
    expect(p).toContain('人榜候选…');
  });

  it('要求只返回 JSON', () => {
    expect(p).toContain('JSON');
  });

  it('含「规则原文格式不适用本次生成」的优先级声明', () => {
    expect(p).toContain('不适用于本次生成');
  });

  it('时间限制天数写进 prompt', () => {
    expect(p).toContain('时间限制: 5 天');
  });

  it('把契约者阶位作为物品的硬性约束写进 prompt', () => {
    const p2 = buildDungeonPrompt(build, records, '契约者: 刘林', '世界书内容', '人榜候选…', '三阶', 47, '九死一生');
    expect(p2).toContain('阶位固定为【三阶】');
  });

  it('把 CR 档的生机评估注入 prompt（氛围上下文, 不给数值）', () => {
    const p4 = buildDungeonPrompt(build, records, '契约者: 刘林', '世界书内容', '人榜候选…', '三阶', 47, '九死一生');
    expect(p4).toContain('回廊难度评估');
    expect(p4).toContain('生机评估: 【九死一生】');
    // 反退化: 换一档就必须跟着换 —— 断言钉在**带标签的那一行**上
    // （prompt 正文里也举例提过「九死一生」, 只断「不包含九死一生」会被正文顶绿）
    const p5 = buildDungeonPrompt(build, records, '契约者: 刘林', '世界书内容', '人榜候选…', '三阶', 47, '正常运转');
    expect(p5).toContain('生机评估: 【正常运转】');
    expect(p5).not.toContain('生机评估: 【九死一生】');
  });

  it('把固有角色锚定规则与玩家进本等级写进 prompt', () => {
    const p3 = buildDungeonPrompt(build, records, '契约者: 刘林', '世界书内容', '人榜候选…', '三阶', 47, '九死一生');
    expect(p3).toContain('固有角色锚定与战力表现');
    expect(p3).toContain('玩家进本等级】Lv.47');
    expect(p3).toContain('严格低于玩家进本等级');
    expect(p3).toContain('相等不升维');
    expect(p3).not.toContain('队伍最高等级');
    expect(p3).toContain('本次副本剧情实际牵涉到');
    expect(p3).toContain('不要一律挑该世界观');
    expect(p3).toContain('不代表该档就该是这些名角色');
  });
});

describe('buildDungeonPrompt · 队友来源锚定段', () => {
  const p = buildDungeonPrompt(build, records, '契约者: 刘林', '', '人榜候选…', '一阶', 11, '危机四伏');

  it('写明本次队友标签', () => {
    expect(p).toContain('赛博朋克/矩阵空间');
    expect(p).toContain('队友来源锚定');
  });

  it('写明「不得与本次副本世界观相同」', () => {
    expect(p).toContain('不得与本次副本世界观相同');
  });

  it('写明等级锚定与新手例外', () => {
    expect(p).toContain('资深契约者');
    expect(p).toContain('Lv.1 新人');
  });

  it('旧条目缺「队友标签」→ 整段不注入, 也绝不出现字面量 undefined', () => {
    // base 版本掷出的旧 localStorage 条目没有这个键（store.ts 的 JSON.parse **无迁移**）,
    // 而 `current` 在未选中时回落到 rolledDungeons[0] → 这条路径日常可达。
    // 缺标签 ⇒ 没有 IP 范围可圈, 诚实降级（整段不注入）比给 AI 一段「= undefined」强。
    const 旧条目 = { ...build, 队友标签: undefined } as any;
    const p旧 = buildDungeonPrompt(旧条目, records, 'c', '', '池', '一阶', 11, '危机四伏');
    expect(p旧).not.toContain('队友来源锚定');
    expect(p旧).not.toContain('undefined');
    expect(p旧).not.toContain('本次【队友标签】=');
  });

  it('上文有「队友指定」时, 本段写明以队友指定为准（阶梯: 指定压过标签）', () => {
    const p指定 = buildDungeonPrompt(build, records, '契约者: 刘林', '', '池', '一阶', 11, '危机四伏',
      undefined, { 来源世界观: '原神', 人物: '刻晴' });
    expect(p指定).toContain('队友指定');
    // 这句例外是**条件句**（「若上文…」）, 故它常驻在本段里 —— 无论有没有指定都不会误导:
    // 没指定时条件不成立。断言钉在整句上, 防止后来者把它删掉又只留「本段只约束…」。
    expect(p指定).toContain('上文「队友指定」若已指定来源世界观或人物，**以它为准**');
    expect(p指定).toContain('本段只约束其余未被指定的 IP 队友');
    // 指定段本身必须先出现, 否则「上文」就没有指向
    expect(p指定.indexOf('队友指定（契约者自选, 强制）')).toBeGreaterThan(-1);
    expect(p指定.indexOf('队友指定（契约者自选, 强制）')).toBeLessThan(p指定.indexOf('队友来源锚定（强制）'));
  });

  it('同人开关关闭时, 不出现「恰好 1 名同人契约者」', () => {
    const 关 = buildDungeonPrompt(build, records, '契约者: 刘林', '', '池', '一阶', 11, '危机四伏',
      undefined, undefined, { 同人契约者: { 开关: false, 性别: '不限' } });
    expect(关).not.toContain('恰好匹配 1 名同人契约者');

    const 开 = buildDungeonPrompt(build, records, '契约者: 刘林', '', '池', '一阶', 11, '危机四伏',
      undefined, undefined, { 同人契约者: { 开关: true, 性别: '女' } });
    expect(开).toContain('恰好匹配 1 名同人契约者');
    expect(开).toContain('女');
  });
});

describe('buildDungeonPrompt · 动态事件段', () => {
  it('不传事件段时, 整段不出现', () => {
    const p = buildDungeonPrompt(build, records, 'c', '', '池', '一阶', 11, '危机四伏');
    expect(p).not.toContain('本次副本的动态事件');
  });

  it('传了事件段时, 插在「回廊难度评估」之后、「契约者数据」之前', () => {
    const p = buildDungeonPrompt(build, records, 'c', '', '池', '一阶', 11, '危机四伏',
      undefined, undefined, { 动态事件段: '【事件_白焰降临】\n正文在这里' });
    expect(p).toContain('正文在这里');
    expect(p.indexOf('回廊难度评估')).toBeLessThan(p.indexOf('正文在这里'));
    expect(p.indexOf('正文在这里')).toBeLessThan(p.indexOf('============ 契约者数据'));
  });

  it('事件段存在时, 锁定骰值段只给明确的副本规则例外', () => {
    const p = buildDungeonPrompt(build, records, 'c', '', '池', '一阶', 11, '危机四伏',
      undefined, undefined, { 动态事件段: 'X' });
    expect(p).toContain('以动态事件为准');
    expect(p).toContain('明确给出');
    expect(p).toContain('通关条件');
    expect(p).toContain('原著世界事件');
    expect(p).not.toContain('强制要求某个字段');
  });

  it('事件段不存在时, 那句话一个字都不出现（不给不开事件的玩家引入松动）', () => {
    const p = buildDungeonPrompt(build, records, 'c', '', '池', '一阶', 11, '危机四伏');
    expect(p).not.toContain('以动态事件为准');
  });
});

describe('buildDungeonPrompt · 晋升试炼段', () => {
  it('触发时含「第 3 条支线必须就是【专属晋升任务】」', () => {
    const p = buildDungeonPrompt(build, records, 'c', '', '池', '一阶', 11, '危机四伏',
      undefined, undefined, { 晋升试炼: true });
    expect(p).toContain('第 3 条支线任务**必须就是【专属晋升任务】');
    expect(p).toContain('不干涉淘汰赛的生存与排名规则');
  });

  it('未触发时不含该段', () => {
    const p = buildDungeonPrompt(build, records, 'c', '', '池', '一阶', 11, '危机四伏');
    expect(p).not.toContain('【专属晋升任务】');
  });
});

describe('buildDungeonPrompt · 事件点名角色输出契约', () => {
  const p = buildDungeonPrompt(build, records, 'c', '', '池', '一阶', 11, '危机四伏');

  it('JSON 契约与说明里都声明了「事件点名角色」, 且禁止把契约者本人列进去', () => {
    expect(p).toContain('事件点名角色');
    expect(p).toContain('不要把契约者本人');
  });
});

describe('buildDungeonPrompt · 任务生成边界', () => {
  const p = buildDungeonPrompt(build, records, 'c', '', '池', '一阶', 11, '危机四伏');

  it('主线是局部简单目标, 且不绑定固有角色', () => {
    expect(p).toContain('局部、相对简单且可验证目标');
    expect(p).toContain('摧毁一个食死徒据点');
    expect(p).toContain('固有角色不得成为主线的击杀、护送、求助或最终阻碍对象');
  });

  it('血腥世界使用有限主线完成名额, 不再围绕猎杀指标', () => {
    expect(p).toContain('25%~40%主线完成名额');
    expect(p).toContain('同一固定小队算1个名额');
    expect(p).toContain('武道大会/赌局/食戟');
    expect(p).toContain('源质秘宝');
    expect(p).toContain('PVP猎杀与爆【血腥钥匙】是竞争与暴富的核心手段');
    expect(p).not.toContain('动态博弈主线：主线围绕"生存名额"与"猎杀指标"展开');
  });

  it('一至五星成就多样化, 六星只保留击败世界观上限单路线（硬抗不算）', () => {
    expect(p).toContain('一至五星成就只按探索深度、技巧与叙事影响分级');
    expect(p).toContain('六项成就至少覆盖三种不同达成方式');
    expect(p).toContain('击败代表该世界观战力上限的敌人');
    expect(p).toContain('单纯承受伤害存活不算');
    expect(p).not.toContain('实际承受代表该世界观上限的输出并存活');
    expect(p).not.toContain('触碰并逆转世界底层规则');
  });

  it('最终 JSON 前有一轮任务边界复核', () => {
    expect(p).toContain('输出前任务边界复核');
    expect(p).toContain('EJS 明确给出的副本通关条件');
    expect(p.indexOf('输出前任务边界复核')).toBeLessThan(p.indexOf('只返回一个 JSON 对象'));
  });
});

describe('buildEnterPrompt', () => {
  const result = { 副本名称: '夜雨霓虹' } as any;
  const p = buildEnterPrompt(result, build);

  it('是玩家第一人称视角', () => {
    expect(p).toContain('我');
    expect(p).toContain('传送完成');
  });

  it('点名要 AI 读取的变量路径', () => {
    for (const k of ['当前副本元数据', '当前副本任务', '其他契约者名单', '固有角色名单']) {
      expect(p).toContain(k);
    }
  });

  it('要求输出进入副本后的场景', () => {
    expect(p).toContain('场景');
  });
});

describe('buildEnemyPrompt', () => {
  it('敌人 prompt 含三类型、等级锚定、内联规则与必需字段', () => {
    const p = buildEnemyPrompt(build, '契约者: 刘林', '世界书内容', 锚定);
    expect(p).toContain('保底等级 = Lv.11');
    expect(p).toContain('CR 偏移 = +4');
    expect(p).toContain('封顶 = Lv.20');
    expect(p).toContain('杂兵');
    expect(p).toContain('精英');
    expect(p).toContain('BOSS');
    expect(p).toContain('副本角色生成规则');   // 内联规则确实注入了
    expect(p).toContain('威胁');               // 面板靠它
    expect(p).toContain('装备防御');
  });

  it('把写入白名单铁律与装备防闪绝对值公式整段带上', () => {
    const p = buildEnemyPrompt(build, '契约者: 刘林', '', 锚定);
    expect(p).toContain('严禁写入');
    expect(p).toContain('装备防闪绝对值公式');
  });

  it('带上玩家数据与世界书参考原文', () => {
    const p = buildEnemyPrompt(build, '契约者: 刘林', '世界书内容', 锚定);
    expect(p).toContain('契约者: 刘林');
    expect(p).toContain('世界书内容');
  });

  it('按公式（round(保底×系数)+偏移, 逐档封顶）算好三者的等级并写进 prompt', () => {
    // 二阶 Lv.24 @ CR 1.0 → 保底 24 / 偏移 +0 / 封顶 40
    const p = buildEnemyPrompt(build, '契约者: 刘林', '', 敌人锚定(24, '二阶', 1.0));
    expect(p).toContain('保底等级 = Lv.24');
    expect(p).toContain('杂兵 Lv.14');   // round(24 × 0.6)
    expect(p).toContain('精英 Lv.22');   // round(24 × 0.9)
    expect(p).toContain('BOSS Lv.29');   // round(24 × 1.2)
  });

  it('封顶会把越界的三类型等级夹住', () => {
    // 一阶 Lv.11 @ CR 10.0 → 偏移 +35, 封顶 60; 三者均未越界为 42/45/48
    const p = buildEnemyPrompt(build, '契约者: 刘林', '', 敌人锚定(11, '一阶', 10.0));
    expect(p).toContain('封顶 = Lv.60');
    expect(p).toContain('杂兵 Lv.42');
    expect(p).toContain('精英 Lv.45');
    expect(p).toContain('BOSS Lv.48');
    // 封顶真正生效: 五阶 Lv.100 @ CR 2.9 → BOSS round(120) 被夹到 100
    const cap = buildEnemyPrompt(build, '契约者: 刘林', '', 敌人锚定(100, '五阶', 2.9));
    expect(cap).toContain('BOSS Lv.100');
    expect(cap).not.toContain('BOSS Lv.120');
  });

  it('敌人 prompt 声明了面板协议的优先级, 并收集剧情性加成', () => {
    const p = buildEnemyPrompt(build, '契约者: 刘林', '世界书内容', 锚定);
    expect(p).toContain('不适用于本次生成');
    expect(p).toContain('属性自定义加成');
    // 把失败模式点死: AI 若在 JSON 前后追一份面板, extractJSON 会解析失败
    expect(p).toContain('在 JSON 前后输出任何 <enemy> 面板或状态卡');
    expect(p).toContain('常驻真实防御额外加成');
  });

  it('成长锚定带连胜偏移与 S49 C1 新手标记时写进 prompt', () => {
    const p = buildEnemyPrompt(build, '契约者: 刘林', '', {
      ...锚定,
      连胜: 2,
      连胜偏移: 1,
      新手: true,
      增幅: 10,
    });
    expect(p).toContain('连胜偏移 = +1');
    expect(p).toContain('CR 裸值增幅 = +10%');
    expect(p).toContain('新手副本减负保护');
    expect(p).toContain('主线 BOSS 防具上限 ≤ 2 件，防御与闪避均按精英级封顶');
  });
});
