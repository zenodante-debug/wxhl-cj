import { expect, it, vi } from 'vitest';
import { fillShelf, type Options } from '../map/marketShelf';
import { offer, type Query } from '../map/market';
import { transfer } from '../map/exchange';
import { applyWriting, referencePool, selectReferences, writing, referenceBrief } from '../map/marketWriting';
import { drawLots } from '../map/marketRules';

const actor=()=>({
  头部:{姓名:'不外发姓名',军衔:'少尉',阶位:'一阶',天赋:{名称:'冬行',效果:{留痕:'结霜'}},血统:{名称:'雪民'}},
  经济:{UP:10000},背包:{无关私人物品:{描述:'无关背包内容'}},其他契约者:{张三:'队伍秘密'},
  特殊资源:{其他:{交易:'交易明细'},职业:{寒气:{说明:'每次反击获得寒气'}},特质:{破冰:{说明:'穿透薄冰'}}},
  装备:{主武器:{名称:'霜庭·朔风',描述:'门前只有一双脚印。\n【规格】略',效果:{冬痕:'命中后施加寒印'}},副武器:{名称:'无'}},
  职业:{名称:'守门人',职业技能:{'霜庭·扣关':{关联属性:'STR',效果:{敲门:'反击消耗寒印'}}},
    传承技能:{旧日钟声:{效果:'鸣钟'}},职业特性:{冰棱:{效果:'保留标记'}}},
  通用技能:{横扫:{类型:'主动',效果:{挥击:'横向挥刀'}},寒狱:{效果:'消耗寒印回复耐力'}},
});
const q:Query={kind:'卷轴',tier:'一阶',quality:'蓝色',budget:0,need:'我要一个和霜庭·扣关配套的技能'};
const scroll={
  类型:'卷轴',阶位:'一阶',品质:'蓝色',名称:'随便改名',描述:'教官摘下手套，檐下的冰却还在响。',理由:'以反击配合已有的剑术。',
  技能:{类型:'主动',行动类型:'主要',关联属性:'STR',门槛:9,前置专长:'一阶剑术',范围:'单体',射程:'近战',目标:'单体',倍率:.7,冷却:1,标尺:'倍率',机制:'攻击造成#物理伤害，若目标已耗反应则击退1米'}
};
const sword={名称:'随便改名',描述:scroll.描述,类型:'武器',阶位:'一阶',品质:'蓝色',基价:500,型号:'中型近战',部位:'主武器',主属性:'STR',副属性:'AGI',理由:'格挡后反击再追击对手。',词条:[
  {名称:'回锋',类型:'触发',条件:'成功招架后',标尺:'伤害',机制:'对攻击者反击一次，造成普通攻击#的伤害',冷却:1},
  {名称:'追袭',类型:'常驻',标尺:'命中',机制:'命中+#'},
]};
const response=(商品:any[])=>({原规格评估:{可行:true,理由:'反击机制可用一阶正常倍率支持。',要点:['反击']},商品});
const run=(query:Query, request:Options['request'],references?:string[])=>fillShelf({query,request,references,actor:actor(),smart:false,previous:['曾用名字'],rules:'面板文案双轨制 千物千面\n保留的硬规则',parse:r=>r});

it('只抽取角色已掌握的样本，自动选入点名的职业技能，保留技能效果及装备原简介',()=>{
  const pool=referencePool(actor()), ids=pool.map(r=>r.id);
  for (const id of ['通用技能·横扫','职业技能·霜庭·扣关','传承技能·旧日钟声','职业特性·冰棱','天赋·冬行','血统·雪民','特质·破冰','资源·寒气','装备·霜庭·朔风'])expect(ids).toContain(id);
  expect(ids).not.toContain('装备·无');
  const picks=selectReferences(pool,q,[]);
  expect(picks[0].name).toBe('霜庭·扣关');
  expect(picks.length).toBeLessThanOrEqual(6);
  const brief=referenceBrief(actor(),q,[]);
  expect(brief).toContain('反击消耗寒印');
  expect(brief).toContain('门前只有一双脚印');
  expect(brief).not.toMatch(/不外发姓名|无关背包内容|交易明细|队伍秘密|【规格】/);
  expect(()=>referenceBrief({},q,[])).toThrow('MVU');
  expect(()=>referenceBrief(actor(),q,['未知'])).toThrow('重选');
});
it('默认关闭，手选时只发选择项，定制允许完全根据样本推断，不把样本落进收藏',async()=>{
  const request=vi.fn().mockResolvedValue(response([scroll]));
  await run({...q,need:'击退',custom:'固定规格'},request);
  expect(request.mock.calls[0][0]).not.toContain('霜庭');
  const out=await run({...q,need:'',custom:'固定规格'},request,['装备·霜庭·朔风']);
  const prompt=request.mock.calls[1][0];
  expect(prompt).toContain('霜庭·朔风');
  expect(prompt).toContain('推断');
  expect(prompt).not.toMatch(/霜庭·扣关|冬行|千物千面|趣闻|队伍秘密/);
  expect(out.valid).toHaveLength(1);
  expect(JSON.stringify(out.valid[0].query)).not.toContain('霜庭');
});
it.each(['装备','卷轴'])('固定%s原文可短于9字，展示、重新报价与入包一致', async kind=>{
  const query={...q,kind,writing:{name:'【霜庭】归客',description:'今夜，无雪。'}};
  const request=vi.fn().mockResolvedValue(response([kind==='装备'?sword:scroll]));
  const out=await run(query,request,[]);
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).not.toMatch(/千物千面|每件挑一种|至少9字/);
  const item=out.valid[0];
  expect(item.raw.名称).toBe(query.writing.name);
  expect(item.raw.描述).toBe(query.writing.description);
  const restored=offer(item.raw,item.query,'少尉');
  expect(restored.item.名称).toBe(query.writing.name);
  expect(restored.item.描述.split('【规格】')[0].trim()).toBe(query.writing.description);
  const a=actor();
  transfer(a,restored,false,'m111');
  expect(a.背包).toHaveProperty([query.writing.name],restored.item);
});
it('固定原文仍受结算与安全校验约束',async()=>{
  const request=vi.fn().mockResolvedValue(response([scroll]));
  await expect(run({...q,writing:{name:'测试',description:'伤害提升70%'}},request)).rejects.toThrow('数值');
  await expect(run({...q,writing:{name:'__proto__'}},request)).rejects.toThrow();
});
it('定制同名跨规格不会强行改名，保留两套报价',async()=>{
  const upper={...scroll,阶位:'二阶',技能:{...scroll.技能,门槛:22,倍率:1.4}};
  const request=vi.fn().mockResolvedValue(response([upper,scroll,scroll]));
  const out=await run({...q,need:'命名为「归客」，简介为“今夜无雪”',custom:'向上推荐'},request);
  expect(out.valid.map(x=>[x.item.名称,x.item.描述,x.item.阶位])).toEqual([['归客','今夜无雪','一阶'],['归客','今夜无雪','二阶']]);
  expect(request.mock.calls[0][0]).not.toContain('不同规格名称也要有区别');
});
it('显式前缀和简介用词未命中时自动纠正，提交不丢样本',async()=>{
  const request=vi.fn().mockResolvedValueOnce(response([scroll])).mockResolvedValue(response([{...scroll,名称:'霜庭·归客',描述:'今夜无雪。'}]));
  const out=await run({...q,custom:'固定规格',writing:{style:'名称以「霜庭·」开头，简介必须包含「无雪」'}},request,['天赋·冬行']);
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1][0]).toContain('请纠正名称');
  expect(request.mock.calls[1][0]).toContain('天赋·冬行');
  expect(out.valid[0].item.名称).toBe('霜庭·归客');
});
it('明确字段、字数与禁词校验，纯风格不锁字面，只有参考时不误抽随机骰',()=>{
  expect(writing({...q,need:'名称：空庭\n简介：今夜无雪'})).toMatchObject({name:'空庭',description:'今夜无雪'});
  expect(writing({...q,need:'名称：空庭，描述：今夜，无雪。'})).toMatchObject({name:'空庭',description:'今夜，无雪。'});
  expect(writing({...q,need:'不要命名为「冰柱」'}).name).toBeUndefined();
  expect(writing({...q,need:'名字像「冬日」，描述用古文'}).name).toBeUndefined();
  expect(()=>applyWriting({...q,need:'名字两个字，描述不能出现「教官」'},scroll)).toThrow('不能出现');
  expect(()=>applyWriting({...q,need:'名字二字'},scroll)).toThrow('二字');
  expect(drawLots({...q,need:'',inspired:true},false)).toEqual([]);
});
