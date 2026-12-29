// node scripts/wxhl-sjs/build-14-equipment.cjs <original 14.0.json>
// Only writes the import copy, never the active world or the input.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'../../src/wxhl-sjs');
const output = path.join(root, '14.0-六档装备与闪避');
const file = path.join(output, '14.0-六档装备与闪避.json');
const source = path.resolve(process.argv[2] || '.wxhl-equip-14-backup/14.0.json');
assert.notEqual(source,file);
const original = JSON.parse(fs.readFileSync(source,'utf8').replace(/^\uFEFF/,''));
const world=structuredClone(original);
const entry=(id,w=world)=>Object.values(w.entries).find(e=>e.uid===id);
const change=(id,from,to)=>{
  const e=entry(id);
  assert(e.content.includes(from),id+' missing '+from.slice(0,45));
  e.content=e.content.replace(from,()=>to);
};
const clauses=fs.readFileSync(path.join(root,'14.0-复合武器与前期敏捷测算/闪避V2-试行条款.txt'),'utf8').trim().replaceAll('\r','');
const dodge=clauses.split('【核心战斗系统 · 闪避判定】\n')[1].trim().split('\n');
const equipment=entry(377745);
equipment.content=fs.readFileSync(path.join(root,'14.0-装备与消耗品系统-复合与变形V3.txt'),'utf8').trim().replaceAll('\r','');
const general='【设计原则】技能、装备与聚魔模板均为常规参照。依来源、构筑及代价自由设计机制，可调整动作、时长、消耗、范围与收益，同阶同品质校准强度。例外须在生成时明写替换内容；成品按明文结算，不临场加能力。保留槽位、字段与判定顺序。';
const rates='本类兵器技、魔法模板的媒介法术或能量技100%，复合武器跨模板出力60%，纯精神/诅咒/毒素0%';
change(377745,'【定型】',general+'\n【定型】');
change(377745,'描述记大类、规格、原重W','描述记【模板：规格接大类】（如【模板：大型近战】）、原重W，防具注明部位');
change(377745,equipment.content.split('\n').find(l=>l.startsWith('· 聚魔')),'· 聚魔（通用参考）　仅魔法形态。耗1次要行动，本小回合紧接的一次法术直接伤害+15%，计入效果乘区一次，不叠加。落空、打断或切形照耗。可自创快速、深度、持续等变体，成品明文替换默认效果，不再升骰或加骰。');
change(377745,'兵器技100%、媒介法术及能量技35%、纯精神/诅咒/毒素0%',rates);
change(377745,'（含聚魔）','');
change(377745,'均取剑骰及倍率','均取剑骰及倍率，兵器技取100%，借导魔施法取60%。反向借用同理');
change(377745,'目标模板自带功能随形态启停','切到魔法形态可聚魔，媒介法术取100%。目标模板自带功能随形态启停');
change(377745,'描述记基础与当前形态','保留基础模板，描述记【当前：大型魔法】等当前模板');
change(6,'100%/35%/0%','100%/60%/0%，普通闪避分正中、勉强闪避、完美闪避');
change(76,'物理/兵器技100%，经法器或媒介释放的法术与能量技35%，纯精神/诅咒/毒素类0%',rates);
change(76,'各阶位技能数值区间表（严禁超界','各阶位技能数值参考表（同代价校准，特殊机制可按<装备与消耗品系统>设计原则调整，反应专表与顶层准入另守');
change(78,'物理/兵器技100%，经法器或媒介释放的法术与能量技35%，纯精神/诅咒/毒素类0%',rates+'。看当前形态，变形后按目标模板，复合借用只折武器贡献一次。普通法杖等既有纯法器按魔法模板。聚魔依成品，默认增伤进第四步');
change(78,'命中/闪避/先攻仍按100%','命中、闪避、先攻各按自身公式，不受算伤折半影响');
change(78,'达到目标闪避值或指定命中DC即中。','指定DC仍按达到即中；对闪避按下列三档。\n    · '+dodge[0]+'H指乘m后的本次最终命中值，E含本段部位与机动修正，判定前不取整。\n'+dodge.slice(1).map(l=>'    '+l).join('\n'));
change(78,'H指乘m后的本次最终命中值','此三档的H专指乘m后的本次最终命中值（科技基础H也须先乘m）');
change(78,'命中后乘部位倍率','仅正常命中后乘部位倍率');
change(78,'命中后才可作受击反应','正中或有直接伤害的擦中才可作受击反应');
change(78,'未命中或被打断取消则本段停止','完全落空或被打断取消则本段停止');
change(78,'命中后、伤害骰前查防御','正中或有直接伤害的擦中后、伤害骰前查防御');
change(78,'未命中不查受击反应','完全落空不查受击反应，擦中仅开放受击防御窗口，不计命中或完美闪避奖励');
change(78,'防御（已命中、取伤害骰前）','防御（正中或直接段擦中、取伤害骰前）');
change(78,'只对已命中段判定','只对正常命中段判定，擦中不暴击');
change(78,'命中所用d20落入','正常命中所用d20落入');
change(78,'抵扣后，仅破坏生效的直接段乘0.5、干扰的直接段乘0.7，向上取整一次','抵扣后、扣盾前，直接段取破坏生效×0.5或干扰×0.7，勉强闪避另×0.5。适用系数相乘后向上取整一次，前文均指此处，不重复结算');
change(138,'防御在命中后判','防御在正中或有直接伤害的擦中后判');
change(360058,'AGI修正 × 0.5 + Σ装备闪避 + 闪避额外加成`','AGI修正 × 闪避系数 + Σ装备闪避 + 闪避额外加成`（守方一阶0.35、二阶0.40、三阶及以上0.50）');
change(360058,'保留半点闪避','保留闪避小数，不提前取整');
change(14,'闪避的AGI修正×0.5保留半点','闪避的AGI修正按守方一阶×0.35、二阶×0.40、三阶及以上×0.50，保留小数');
const npcArmor='副本角色专用防具系数(防/闪)按微型至超重型依次为0.3/1.2、0.5/0.7、0.8/0.5、1.15/0.15、1.5/−0.2、2/−0.5。存量极轻/轻装/中装/重装/极重对应微型/轻型/中型/重型/超重型。仅本条生成的副本防具使用该防闪公式，不叠通用防闪。';
change(14,entry(14).content.split('\n').find(l=>l.includes('防具系数(防/闪)')).trim(),npcArmor);
change(211,'6=近战武器（匕首/短剑/长剑/战斧/巨剑）','6=近战武器（外形自由，六档定型）');
change(211,'仅部位8且主属性3=CON','复合及变形按基础模板判部位。仅部位8且主属性3=CON');
change(92323,'盾牌按武器入包和穿戴','变形只替换原槽当前面板，描述保留基础模板、原重及当前形态，共用强化、次数与冷却。聚魔增伤与擦中系数不写常驻。盾牌按武器入包和穿戴');
change(32,'装备防御与负重按盾型写实','装备防御与负重按规格写实');
// Preserve each profile's fixed bonuses. Two percentage-based passives need recomputing.
for(const id of [130,134,145,147,148,150,164,176,177,232,233,234,239,245,989016]){
  const s=entry(id).content;
  const mod=Number(s.match(/AGI: \d+\(修正(\d+)/)[1]);
  const level=Number(s.match(/Lv\.(\d+)/)[1]);
  const old=Number(s.match(/闪避: (\d+(?:\.\d+)?)/)[1]);
  const delta=id===134?-1:id===177?-7:0;
  const now=Number((old-mod*(level<=20 ? 0.15 : 0.1)+delta).toFixed(2));
  change(id,'闪避: '+old,'闪避: '+now);
  if(delta) {const x=Number(s.match(/闪避额外加成: (\d+)/)[1]);change(id,'闪避额外加成: '+x,'闪避额外加成: '+(x+delta))}
}
change(134,'闪避67×25%','闪避61.9×25%');
change(177,'闪避262×25%','闪避232×25%');
change(177,'AGI修正×0.5','AGI修正×当前阶闪避系数');
change(177,'装备闪82时，一阶段为285＋71＋45＋30＋30＝461。退出后若热情20、衣服未修，为255＋63＋60＋30＝408。','');
change(234,'解放态升至245','解放态升至223.6');
const changed=Object.values(world.entries).filter(e=>entry(e.uid,original).content!==e.content);
const init=w=>entry(78,w).content.split('\n').find(l=>l.includes('先攻检定：'));
assert(init(world)&&init(world)===init(original));
for(const e of changed){const old=entry(e.uid,original); assert.deepEqual({...e,content:old.content},old);assert(!/武器段100%\/35%|能量技35%|再折35%|闪避的AGI修正×0.5|升1档骰面并加1颗/.test(e.content),e.comment)}
for(const marker of ['0.8E≤H<E','H<0.8E','H≥E','复合武器跨模板出力60%','勉强闪避另×0.5'])assert(entry(78).content.includes(marker));
for(const marker of ['本小回合紧接的一次法术直接伤害+15%','切到魔法形态可聚魔','借导魔施法取60%','魔法　2d6','魔弹','盾牌通用模板'])assert(equipment.content.includes(marker));
assert.deepEqual(Object.keys(world.entries),Object.keys(original.entries));
fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(file, JSON.stringify(world,null,4));
assert.deepEqual(JSON.parse(fs.readFileSync(file)),world);
console.log(changed.length,changed.map(e=>e.uid),file);
