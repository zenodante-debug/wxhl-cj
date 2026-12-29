import { describe, expect, it } from 'vitest';
import type { ResourceEntry } from '../../wxhl-zyk/resource';
import { createHaremBackground } from '../background';
import { auditBuild, checkEntryWearThreshold } from '../buildAudit';
import { defaultForm } from '../store';

function makeEntry(id: string, name: string, content: string): ResourceEntry {
  return {
    id,
    name,
    category: '装备',
    quality: '蓝',
    tiers: '一阶',
    acquire: '',
    summary: '',
    tags: ['通用'],
    branches: null,
    keys: [name],
    content,
  };
}

describe('buildAudit', () => {
  it('checkEntryWearThreshold 按 07 双轨规则区分主项裸基础与副项实际门槛', () => {
    const sword = makeEntry('g1', '重刃', '品质: 蓝色\n穿戴门槛: STR ≥ 12, AGI ≥ 10');
    const fails = checkEntryWearThreshold(sword, { str: 8, agi: 8, con: 8, per: 6 });
    expect(fails).toHaveLength(2);
    expect(fails[0]).toContain('主项裸基础');
    expect(fails[1]).toContain('副项实际');
  });

  it('灵魂绑定或免门槛装备跳过穿戴门槛告警', () => {
    const bound = makeEntry('g2', '伴生刃', '穿戴门槛: STR ≥ 20\n特效：灵魂绑定，无视门槛');
    expect(checkEntryWearThreshold(bound, { str: 5, agi: 5, con: 5, per: 5 })).toEqual([]);
  });

  it('auditBuild 检测红灵与预设小队冲突，并支持 skipSquadSync 消除告警', () => {
    const form = defaultForm();
    form.attrs = { str: 10, agi: 10, con: 10, per: 5 };
    form.identity = 'invader';
    form.background = {
      swipeId: 14,
      title: '凌绯同桌本帕克（笑）',
      text: '',
      summary: '摘要',
      arrival: 'death',
      initialPatches: [
        { op: 'replace', path: '/契约者/小队/名称', value: '绯红双星', category: 'squad' },
        { op: 'insert', path: '/契约者/小队/成员/凌绯', value: { 好感度: 100 }, category: 'squad' },
      ],
    };
    const issues = auditBuild(form, []);
    const conflict = issues.find(i => i.id === 'invader-squad-conflict');
    expect(conflict).toBeDefined();
    expect(conflict?.fixAction).toBe('skip-squad');

    form.skipSquadSync = true;
    expect(auditBuild(form, []).find(i => i.id === 'invader-squad-conflict')).toBeUndefined();
  });

  it('auditBuild 对红灵 × 元旦后宫给出温和提醒', () => {
    const form = defaultForm();
    form.attrs = { str: 10, agi: 10, con: 10, per: 5 };
    form.identity = 'invader';
    form.background = createHaremBackground({
      characters: [{ name: '凌绯', title: '赤足凶虎', affection: 79 }],
      date: '2026年1月1日',
      time: '清晨08:00',
      location: '回廊个人空间·元旦清晨',
      halfYearNote: '',
    });
    const issues = auditBuild(form, []);
    expect(issues.some(i => i.id === 'invader-harem-notice')).toBe(true);
  });
});
