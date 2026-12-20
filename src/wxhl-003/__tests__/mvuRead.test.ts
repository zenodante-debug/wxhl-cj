import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hasContractorData, readLatestValidMvuData } from '../mvuRead';
import { canUseHubFacility, currentWorld } from '../hubGate';

describe('mvuRead · 最新楼层流式输出时向前追溯有效楼层', () => {
  let origMvu: unknown;
  let origMid: unknown;

  beforeEach(() => {
    origMvu = (globalThis as any).Mvu;
    origMid = (globalThis as any).getCurrentMessageId;
    (globalThis as any).getCurrentMessageId = () => -1;
  });

  afterEach(() => {
    if (origMvu === undefined) delete (globalThis as any).Mvu;
    else (globalThis as any).Mvu = origMvu;
    if (origMid === undefined) delete (globalThis as any).getCurrentMessageId;
    else (globalThis as any).getCurrentMessageId = origMid;
  });

  it('hasContractorData 识别有效契约者结构并过滤空壳', () => {
    expect(hasContractorData(null)).toBe(false);
    expect(hasContractorData({})).toBe(false);
    expect(hasContractorData({ stat_data: {} })).toBe(false);
    expect(hasContractorData({ stat_data: { 契约者: {} } })).toBe(false);
    expect(hasContractorData({ stat_data: { 契约者: { 头部: {} } } })).toBe(false);
    expect(hasContractorData({ stat_data: { 契约者: { 头部: { 姓名: '林默' } } } })).toBe(true);
    expect(hasContractorData({ stat_data: { 契约者: { 属性: { 基础: { STR: 5 } } } } })).toBe(true);
  });

  it('最新楼层已就绪时直接返回，不回退', () => {
    const latestData = { stat_data: { 契约者: { 头部: { 姓名: '最新角色', 等级: 5 } } } };
    const calls: any[] = [];
    (globalThis as any).Mvu = {
      getMvuData: (opt: any) => {
        calls.push(opt.message_id);
        return latestData;
      },
    };
    const res = readLatestValidMvuData();
    expect(res).toEqual({ data: latestData, isFallback: false, messageId: 'latest', backSteps: 0 });
    expect(calls).toEqual(['latest']);
  });

  it('最新楼层流式输出中（无变量）+ 倒数第二楼为用户消息（无变量）→ 自动回退到倒数第三楼', () => {
    const prevAiData = { stat_data: { 契约者: { 头部: { 姓名: '上一轮角色', 等级: 4 } } } };
    const floors: Record<string, any> = {
      latest: { stat_data: {} }, // 正在流式输出的 AI 楼层
      '-2': {},                  // 玩家刚发的消息楼层
      '-3': prevAiData,          // 上一轮已完成的 AI 楼层
    };
    (globalThis as any).Mvu = {
      getMvuData: (opt: any) => {
        const k = String(opt.message_id);
        if (!(k in floors)) throw new Error('out of range');
        return floors[k];
      },
    };
    const res = readLatestValidMvuData();
    expect(res.data).toBe(prevAiData);
    expect(res.isFallback).toBe(true);
    expect(res.messageId).toBe(-3);
    expect(res.backSteps).toBe(2);
  });

  it('最新楼层读取抛错时仍能向前追溯上一楼', () => {
    const prevData = { stat_data: { 契约者: { 衍生属性: { HP_最大: 100 } } } };
    (globalThis as any).Mvu = {
      getMvuData: (opt: any) => {
        if (opt.message_id === 'latest') throw new Error('streaming');
        if (opt.message_id === -2) return prevData;
        throw new Error('out of range');
      },
    };
    const res = readLatestValidMvuData();
    expect(res.data).toBe(prevData);
    expect(res.isFallback).toBe(true);
    expect(res.messageId).toBe(-2);
    expect(res.backSteps).toBe(1);
  });

  it('所有楼层都无有效数据时安全停止，不抛错', () => {
    (globalThis as any).Mvu = {
      getMvuData: (opt: any) => {
        if (opt.message_id === 'latest') return { stat_data: {} };
        if (opt.message_id === -2) return {};
        throw new Error('out of range');
      },
    };
    const res = readLatestValidMvuData();
    expect(res).toEqual({ data: { stat_data: {} }, isFallback: false, messageId: 'latest', backSteps: 0 });
  });

  it('副本内最新楼层流式输出时，hubGate 仍按上一有效楼层识别为副本而非误放行', () => {
    const floors: Record<string, any> = {
      latest: { stat_data: {} },
      '-2': {},
      '-3': { stat_data: { 契约者: { 当前世界: '血色钟楼' } } },
    };
    (globalThis as any).Mvu = {
      getMvuData: (opt: any) => {
        const k = String(opt.message_id);
        if (!(k in floors)) throw new Error('out of range');
        return floors[k];
      },
    };
    expect(currentWorld()).toBe('血色钟楼');
    expect(canUseHubFacility()).toBe(false);
  });
});
