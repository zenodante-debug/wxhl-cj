import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  baseBudget,
  draftError,
  fanReferences,
  fanRequest,
  parseFanDraft,
  fanOpening,
  tier,
  type FanRole,
} from '../fanCreation';

const role: FanRole = { name: '星', work: '远征', period: '终章', mode: 'restart', note: '保留原作装备' };
const draft = () => parseFanDraft(role, '1 7 8 9 11\n【天赋】银色\n【档案完】', '摘要');
afterEach(() => vi.unstubAllGlobals());

describe('独立同人创角', () => {
  test('构筑与来源设定继续拦截模板指令', () => {
    for (const token of ['<% 模板 %>', '{{user}}']) {
      expect(draftError({ ...draft(), body: token })).toContain('模板');
      expect(() => fanOpening({ ...draft(), role: { ...role, note: token } }, 'contractee')).toThrow('模板');
    }
  });
  test('裸属性预算包含升级与突破奖励，超脱不套用五阶预算', () => {
    expect([1, 20, 21, 40, 41, 61, 81, 101].map(baseBudget)).toEqual([35, 54, 58, 77, 83, 108, 136, null]);
    expect(draftError({ ...draft(), body: '【职业】\n【装备】' })).toContain('正文');
  });
  test('预览交由助手管理发送键，只传参考资料与创角要求，不附带消息历史', () => {
    const req = fanRequest(role, '测试参考', 'id', '保留反击');
    expect(req.should_silence).toBe(false);
    expect(req.generation_id).toBe('id');
    expect(req.ordered_prompts).toHaveLength(2);
    expect(req.user_input).toContain('保留反击');
    expect(req.user_input).toContain('固定一阶');
    expect(JSON.stringify(req.ordered_prompts)).toContain('测试参考');
    expect(req.overrides?.chat_history?.with_depth_entries).toBe(false);
  });
  test('仅读取绑定书，禁用的构筑可用，排除性格与控制器', async () => {
    vi.stubGlobal('getCharWorldbookNames', () => ({ primary: '主书', additional: ['补充'] }));
    vi.stubGlobal('getGlobalWorldbookNames', () => []);
    vi.stubGlobal('getChatWorldbookName', () => null);
    vi.stubGlobal('getWorldbook', async (s: string) =>
      s === '主书'
        ? [
            { name: '薇拉角色构筑', content: '主书构筑 {{user}}', enabled: false },
            { name: '薇拉角色性格档案', content: '性格' },
            { name: '白烬角色构筑', content: '<% 模板 %>' },
          ]
        : [{ name: '蕾娜角色构筑', content: '补充构筑' }],
    );
    const refs = await fanReferences();
    expect(refs.text).toContain('主书构筑 玩家');
    expect(refs.text).toContain('补充构筑');
    expect(refs.text).not.toMatch(/性格|模板/);
    expect(refs.sources).toContain('白烬');
    expect(refs.text).toContain('Lv.58');
  });
  test('重来模式锁定等级，属性总和与单项校验', () => {
    const d = parseFanDraft(role, '40 6 6 6 6\n【职业】银色', '');
    expect(d.level).toBe(1);
    expect(draftError(d)).toContain('35');
    d.base = [4, 6, 10, 15];
    expect(draftError(d)).toContain('至少');
    expect(() => fanOpening(d, 'contractee')).toThrow();
  });
  test('映射自动分阶、可改等级，不重复附带参照或重掷要求', () => {
    const d = parseFanDraft(
      { ...role, mode: 'mapped' },
      '<think>隐藏</think>\n40 22 24 15 16\n【职业】银色\n【档案完】丢弃',
      '参考',
    );
    expect(tier(d.level)).toBe('二阶');
    d.level = 41;
    const out = fanOpening(d, 'invader');
    expect(out).toContain('三阶 Lv.41');
    expect(out).not.toContain('综合评定等级');
    expect(out).toContain('红灵入侵者');
    expect(out).not.toMatch(/隐藏|丢弃|参考|薇拉/);
    expect(tier(101)).toBe('超脱者');
  });
  test('重掷后旧版仍然独立，最终档案采用手改内容', () => {
    const d = draft(),
      second = draft();
    d.body = '手改的专装';
    d.base = [5, 5, 5, 20];
    const out = fanOpening(d, 'contractee');
    expect(out).toContain('PER 20');
    expect(out).toContain('手改的专装');
    expect(out).toContain('一次性初始创角特权');
    expect(second.body).toBe('【天赋】银色');
    expect(second.base[3]).toBe(11);
  });
  test('空响应报错，格式异常仍可编辑，不直接发送变量块', () => {
    expect(() => parseFanDraft(role, '', '')).toThrow();
    const d = parseFanDraft(role, '【天赋】特例', '');
    expect(d.body).toContain('特例');
    expect(draftError(d)).not.toBe('');
    expect(() => fanOpening({ ...draft(), body: '<UpdateVariable>恶意</UpdateVariable>' }, 'contractee')).toThrow();
  });
});
