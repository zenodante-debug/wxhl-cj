import { describe, expect, it, vi } from 'vitest';
import { DUNGEON_GENERATION_RULES } from '../data';
import { FEATURE_TAGS, rollBuild } from '../dice';
import {
  TAGGED_MEDIA,
  TAGGED_REGIONS,
  TAGGED_TAGS,
  TAGGED_THEMES,
  TAGGED_DUNGEON_RULES,
} from '../dungeonTaggedData';
import {
  applyTaggedOverrides,
  composeDungeonRulePrompt,
  drawTaggedTag,
  dungeonRuleEnabled,
  normalizeDungeonRuleConfig,
  rollBuildWithRules,
  type DungeonRuleConfig,
} from '../dungeonTagged';

const 全开 = (mode: 'tagged' | 'legacy'): DungeonRuleConfig => normalizeDungeonRuleConfig({ mode });
const 关 = (mode: 'tagged' | 'legacy', ...keys: string[]): DungeonRuleConfig => {
  const c = 全开(mode);
  for (const k of keys) c.enabled[k as keyof typeof c.enabled] = false;
  return c;
};

const 期待任务提示词 = (text: string) => {
  expect(text).toContain('局部、相对简单且可验证目标');
  expect(text).toContain('摧毁一个食死徒据点');
  expect(text).toContain('固有角色不得成为主线的击杀、护送、求助或最终阻碍对象');
  expect(text).toContain('25%~40%的主线完成名额');
  expect(text).toContain('一个固定小队算作同一个完成名额');
  expect(text).toContain('天下第一武道大会');
  expect(text).toContain('进入8强算完成');
  expect(text).toContain('3个金苹果');
  expect(text).toContain('PVP只是竞争手段');
  expect(text).toContain('一至五星成就只按探索深度、技巧与叙事影响分级');
  expect(text).toContain('六项成就至少覆盖三种不同达成方式');
  expect(text).toContain('击败代表该世界观战力上限的敌人');
  expect(text).toContain('单纯承受伤害存活');
  expect(text).not.toContain('实际承受代表该世界观上限的输出并存活');
  expect(text).not.toContain('动态博弈主线：主线围绕"生存名额"与"猎杀指标"展开');
  expect(text).not.toContain('触碰并逆转世界底层规则');
};

describe('带标签版常量', () => {
  it('100 项标签 / 13 题材 / 21 媒介 / 12 地域, 7-6 在表内', () => {
    expect(TAGGED_TAGS).toHaveLength(100);
    expect(TAGGED_THEMES).toHaveLength(13); // 世界书 10.3: 题材移除「轻小说」
    expect(TAGGED_THEMES).not.toContain('轻小说');
    expect(TAGGED_MEDIA).toHaveLength(21); // 世界书 10.3: 媒介末尾加「轻小说」
    expect(TAGGED_MEDIA.at(-1)).toBe('轻小说');
    expect(TAGGED_REGIONS).toHaveLength(12);
    expect(TAGGED_TAGS.some(t => t.id === '7-6')).toBe(true);
    expect(TAGGED_DUNGEON_RULES).toContain('{{roll:');
  });

  it('规则文本与世界书 10.3 一致: 含「核心规则」禁战术物品, 标签示例已删', () => {
    expect(TAGGED_DUNGEON_RULES).toContain('禁止一切“战术xx”的物品');
    expect(TAGGED_DUNGEON_RULES).not.toContain('知名：生化危机');
    expect(TAGGED_DUNGEON_RULES).toContain('题材大类（D13');
    expect(TAGGED_DUNGEON_RULES).toContain('媒介来源（D21');
  });
  it('标签 id 与 category/detail 自洽', () => {
    for (const t of TAGGED_TAGS) expect(t.id).toBe(`${t.category}-${t.detail}`);
  });
});

describe('normalizeDungeonRuleConfig', () => {
  it('缺省 → legacy 且全部模块开启', () => {
    const c = normalizeDungeonRuleConfig(undefined);
    expect(c.mode).toBe('legacy');
    expect(Object.values(c.enabled).every(Boolean)).toBe(true);
  });
  it('未知 mode 归 legacy, 开关只认显式 false', () => {
    const c = normalizeDungeonRuleConfig({ mode: 'wat', enabled: { 来源地域: false, 核心特色标签: 'no' } });
    expect(c.mode).toBe('legacy');
    expect(c.enabled.来源地域).toBe(false);
    expect(c.enabled.核心特色标签).toBe(true);
  });
});

describe('dungeonRuleEnabled', () => {
  it('副标签依附核心特色标签: 主标签关闭时副标签一并关闭', () => {
    const c = 关('tagged', '核心特色标签');
    expect(dungeonRuleEnabled(c, '副标签')).toBe(false);
    expect(dungeonRuleEnabled(c, '队友标签')).toBe(true);
  });
});

describe('drawTaggedTag', () => {
  it('不与主标签相同/互斥; 7-6 已解禁（世界书 10.3）', () => {
    for (let i = 0; i < 300; i++) {
      const { tag } = drawTaggedTag('2-5');
      expect(tag.id).not.toBe('2-5');
      expect(tag.id).not.toBe('2-6'); // 2-5 与 2-6 互斥
    }
  });

  it('7-6 可抽中且生效语义: 强制和平', () => {
    // stub crypto 让 D10×D10 正好出 7-6
    const seq = [6, 5];
    vi.stubGlobal('crypto', {
      getRandomValues: (buf: Uint32Array) => {
        // 依次给: 类别 7 (v=6), 细分 6 (v=5); 其余骰随意小值
        const v = seq.length ? seq.shift()! : 1;
        buf[0] = v;
        return buf;
      },
    });
    try {
      const { tag } = drawTaggedTag();
      expect(tag.id).toBe('7-6');
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('跳过项被如实记录', () => {
    const { tag, skipped } = drawTaggedTag('2-5');
    expect(tag).toBeTruthy();
    expect(Array.isArray(skipped)).toBe(true);
  });
});

describe('rollBuildWithRules（legacy 回归保护）', () => {
  it('legacy 全开时与 rollBuild 的记录标签序列一致, 并落账规则版本', () => {
    for (let i = 0; i < 30; i++) {
      // 两次是各自独立的随机掷骰, 只比较字段结构（「副本类型（日常规则覆盖）」行只在命中日常时出现）
      const 去覆盖 = (rs: { 标签: string }[]) => rs.map(r => r.标签).filter(t => t !== '副本类型（日常规则覆盖）');
      const legacy = rollBuild(3, '二阶');
      const wrapped = rollBuildWithRules(3, '二阶', 全开('legacy'));
      expect(去覆盖(wrapped.records)).toEqual(去覆盖(legacy.records));
      expect(wrapped.build.规则版本).toBe('legacy');
      expect(wrapped.build.模块开关).toBeTruthy();
    }
  });

  it('legacy 关掉时代背景: 出「关闭」记录且不掷该骰', () => {
    const { build, records } = rollBuildWithRules(3, '二阶', 关('legacy', '时代背景'));
    const row = records.find(r => r.标签 === '时代背景');
    expect(row?.映射).toContain('不参与生成限制');
    expect(build.时代背景).toBe('');
    // 其他字段照常掷
    expect(records.some(r => r.标签 === '媒介来源' && r.映射.length > 0)).toBe(true);
  });

  it('legacy 日常副本概率 ≈ 20%, 且命中时强制和平并记录覆盖', () => {
    let hit = 0;
    for (let i = 0; i < 600; i++) {
      const { build, records } = rollBuildWithRules(3, '二阶', 全开('legacy'));
      if (build.是日常副本) {
        hit++;
        expect(build.副本类型).toBe('和平');
        // 原骰就是和平(1)时没有「被覆盖」可言, 覆盖行只在原骰非和平时出现
        if (build.副本类型骰 !== 1) {
          expect(records.some(r => r.标签 === '副本类型（日常规则覆盖）')).toBe(true);
        }
      }
    }
    expect(hit / 600).toBeGreaterThan(0.1);
    expect(hit / 600).toBeLessThan(0.35);
  });
});

describe('rollBuildWithRules（tagged 模式）', () => {
  it('字段全部来自新骰表, 记录顺序为 tagged 字段序', () => {
    const { build, records } = rollBuildWithRules(3, '二阶', 全开('tagged'));
    expect(TAGGED_THEMES).toContain(build.题材大类);
    expect(TAGGED_MEDIA).toContain(build.媒介来源);
    expect(TAGGED_REGIONS).toContain(build.来源地域);
    expect(TAGGED_TAGS.map(t => t.label)).toContain(build.核心特色标签);
    expect(build.规则版本).toBe('tagged');
    const labels = records.map(r => r.标签);
    expect(records.find(r => r.标签 === '题材大类')?.表达式).toBe('1d13');
    expect(records.find(r => r.标签 === '媒介来源')?.表达式).toBe('1d21');
    expect(labels.indexOf('题材大类')).toBeLessThan(labels.indexOf('媒介来源'));
    expect(labels.indexOf('来源地域')).toBeLessThan(labels.indexOf('IP热度'));
    expect(labels).toContain('特色副标签');
  });

  it('副标签按 30% 概率触发（400 次统计）', () => {
    let hit = 0;
    for (let i = 0; i < 400; i++) {
      const { build } = rollBuildWithRules(3, '二阶', 全开('tagged'));
      if (build.副标签) hit++;
    }
    expect(hit / 400).toBeGreaterThan(0.15);
    expect(hit / 400).toBeLessThan(0.45);
  });

  it('关闭来源地域/时间限制: 字段置空并明确记录', () => {
    const { build, records } = rollBuildWithRules(3, '二阶', 关('tagged', '来源地域', '时间限制'));
    expect(build.来源地域).toBe('');
    expect(build.时间限制天).toBeNull();
    expect(records.find(r => r.标签 === '来源地域')?.映射).toContain('不参与生成限制');
    expect(records.find(r => r.标签 === '时间限制')?.映射).toContain('不参与生成限制');
  });

  it('关闭副本类型: 不掷骰, 运行类型默认和平', () => {
    const { build, records } = rollBuildWithRules(3, '二阶', 关('tagged', '副本类型'));
    expect(build.副本类型).toBe('和平');
    expect(build.副本类型骰).toBeUndefined();
    expect(records.find(r => r.标签 === '副本类型')?.映射).toContain('默认和平');
  });

  it('新手副本强制和平且不投类型骰', () => {
    const { build, records } = rollBuildWithRules(1, '一阶', 全开('tagged'));
    expect(build.是新手副本).toBe(true);
    expect(build.副本类型).toBe('和平');
    expect(records.find(r => r.标签 === '副本类型')?.表达式).toBe('新手规则');
  });

  it('tagged 模式没有「日常副本」概念', () => {
    for (let i = 0; i < 100; i++) expect(rollBuildWithRules(3, '二阶', 全开('tagged')).build.是日常副本).toBe(false);
  });
});

describe('applyTaggedOverrides', () => {
  const 基准 = () => rollBuildWithRules(3, '二阶', 全开('tagged'));

  it('自选核心标签与来源地域: build 与记录同步为「自选」', () => {
    const { build, records } = 基准();
    const out = applyTaggedOverrides(build, records, { 核心特色标签: '3-4 灵气复苏/现代修仙', 来源地域: '日本' });
    expect(out.build.核心特色标签).toBe('灵气复苏/现代修仙');
    expect(out.build.来源地域).toBe('日本');
    expect(out.build.主标签编号).toBe('3-4');
    expect(out.records.find(r => r.标签 === '核心特色标签')?.表达式).toBe('自选');
  });

  it('7-6 解禁生效; 互斥组合（2-5/2-6）仍被拒绝', () => {
    // 递增掷骰: 首骰 v=2 → 副本类型骰=3(血腥), 保证覆盖记录会出现（随机掷到和平则没有可覆盖的）;
    // 不能用定值（副标签 30% 抽中后 drawTag 会反复同值命中互斥/同值, 100 次后抛错）
    let n = 2;
    vi.stubGlobal('crypto', { getRandomValues: (buf: Uint32Array) => { buf[0] = n++; return buf; } });
    const { build, records } = 基准();
    vi.unstubAllGlobals();
    // 世界书 10.3: 7-6 解禁, 自选生效为强制和平
    const 和平 = applyTaggedOverrides(build, records, { 核心特色标签: '7-6 里番向/R18 成人' });
    expect(和平.build.副本类型).toBe('和平');
    expect(和平.build.主标签编号).toBe('7-6');
    expect(和平.records.some(r => r.标签 === '副本类型（标签7-6覆盖）')).toBe(true);
    const 主25 = applyTaggedOverrides(build, records, { 核心特色标签: '2-5 虚拟网游' });
    expect(() => applyTaggedOverrides(主25.build, 主25.records, { 副标签: '2-6 完全潜行/无法登出' })).toThrow(/互斥/);
  });

  it('骰表外的自选值被拒绝', () => {
    const { build, records } = 基准();
    expect(() => applyTaggedOverrides(build, records, { 来源地域: '火星' })).toThrow(/不在当前规则/);
  });
});

describe('composeDungeonRulePrompt', () => {
  const 假Prompt = () =>
    DUNGEON_GENERATION_RULES +
    '\n============ 本次掷骰已锁定 ============\n【本次锁定骰值】\n- 副本类型: 和平\n\n【全部掷骰明细（含奖励骰, 供你核对）】\n| 表 |';

  it('legacy 全开: 原样返回（回归保护）', () => {
    const { build, records } = rollBuildWithRules(3, '二阶', 全开('legacy'));
    expect(composeDungeonRulePrompt(假Prompt(), build, records, 全开('legacy'))).toBe(假Prompt());
  });

  it('tagged: 替换规则正文、注入锁定骰值与优先级说明', () => {
    const { build, records } = rollBuildWithRules(3, '二阶', 全开('tagged'));
    const out = composeDungeonRulePrompt(假Prompt(), build, records, 全开('tagged'));
    expect(out).toContain('【当前生成规则】新规则·带标签版');
    expect(out).toContain('【副模块沿用骰表与机制】');
    expect(out).not.toContain('{{roll:'); // 奖励宏在标签版里被替换
    expect(out).toContain('题材大类: ' + build.题材大类);
    expect(out).toContain('来源地域: ' + build.来源地域);
    expect(out).toContain('- 特色副标签: ');
    expect(out).not.toContain('③ 时代背景（D6的③）'); // 旧规则正文被整段替换（legacy 独有的时代骰段不在了）
    expect(out).toContain('题材大类（D13'); // 世界书 10.3 的新版题材表在
    expect(out).toContain('媒介来源（D21');
    expect(out).toContain('动态事件仅在其明确给出副本通关条件、副本任务或原著世界事件时');
    expect(out).not.toContain('生效的动态事件、玩家手填世界观与队友的既有优先级继续适用');
    期待任务提示词(out);
  });

  it('关闭的模块在锁定骰值里写明「已关闭」并加总说明', () => {
    const config = 关('tagged', '时间限制');
    const { build, records } = rollBuildWithRules(3, '二阶', config);
    const out = composeDungeonRulePrompt(假Prompt(), build, records, config);
    expect(out).toContain('- 时间限制: 已关闭');
    expect(out).toContain('禁止另设强制通关倒计时');
  });
});

describe('IP热度（评审修复）', () => {
  const 档位 = ['较冷门', '中等', '较热门', '世界知名'];
  it('tagged 掷骰必须写入 build.IP热度（不只是骰值）', () => {
    for (let i = 0; i < 20; i++) {
      expect(档位).toContain(rollBuildWithRules(3, '二阶', 全开('tagged')).build.IP热度);
    }
  });
  it('legacy 关闭任一模块走通用掷骰路径时同样写入', () => {
    expect(档位).toContain(rollBuildWithRules(3, '二阶', 关('legacy', '时代背景')).build.IP热度);
  });
  it('tagged 自选主副标签不能相同（互斥）', () => {
    const { build, records } = rollBuildWithRules(3, '二阶', 全开('tagged'));
    const 主 = applyTaggedOverrides(build, records, { 核心特色标签: '3-4 灵气复苏/现代修仙' });
    expect(() => applyTaggedOverrides(主.build, 主.records, { 副标签: '3-4 灵气复苏/现代修仙' })).toThrow(/不能相同|互斥/);
  });
});

describe('legacy 文本与世界书 10.3 同步', () => {
  it('data.ts 副本生成规则含核心规则与 CR 长表', () => {
    expect(DUNGEON_GENERATION_RULES).toContain('禁止一切“战术xx”的物品');
    expect(DUNGEON_GENERATION_RULES).toContain('炼狱_10.0');
    expect(DUNGEON_GENERATION_RULES).toContain('险象环生');
  });

  it('legacy 与 tagged 规则都使用新的任务边界', () => {
    期待任务提示词(DUNGEON_GENERATION_RULES);
    期待任务提示词(TAGGED_DUNGEON_RULES);
  });

  it('compose 的副模块段提取正则仍能匹配（替换 legacy 文本时必须保持）', () => {
    const m = DUNGEON_GENERATION_RULES.match(/### 3\. 副模块判定[\s\S]*?(?=### 4\. IP热度判定)/);
    expect(m).toBeTruthy();
    expect(m![0].length).toBeGreaterThan(50);
  });
});
