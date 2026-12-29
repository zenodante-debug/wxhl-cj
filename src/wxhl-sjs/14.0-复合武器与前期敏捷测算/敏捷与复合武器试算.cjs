const fs=require("node:fs"), path=require("node:path");
// V3 六档装备与 14.0 技能、战斗公式。tier, quality, size, band 使用零基索引。
const tiers=['一','二','三','四','五'], qualities=['白','绿','蓝','金','紫','黑'], sizes=['微型','轻型','中型','大型','重型','超重型'];
const K=[1,2,4,7,11], N=[0,2,4,6,10], naked=[25,40,55,70,85], job=[10,15,30,75,225], cap=[5,15,30,50,70,70];
const bonus=[[1,1,2,3,4,6],[1,2,3,5,7,11],[2,4,5,8,11,17],[4,6,9,13,17,26],[6,9,12,18,24,36]];
const skills=[[30,60,90],[90,135,180],[180,240,300],[300,360,420],[420,510,600]];
const faces=[4,6,8,10,12,20,40], distCache=new Map();
function distribution(n,d){
  const key=n+'d'+d;
  if(!distCache.has(key)){
    const prev=n===1?[1]:distribution(n-1,d), a=Array(prev.length+d).fill(0);
    prev.forEach((p,x)=>{for(let j=1;j<=d;j++) a[x+j]+=p/d});
    distCache.set(key,a);
  }
  return distCache.get(key)
}
function weapon(t,q,s,mode){
  // 聚魔在法器面板基础上升1档骰面并多掷一颗。同规格下其骰面和溢出倍率恰好与物理相同。
  const n=N[t]+[1,2,2,3,3,4][s]+Number(mode==='focus');
  const index=[1,1,2,2,3,3][s]-Number(mode!=='physical')+Number(mode==='focus')+Math.min(q,4);
  const d=faces[Math.min(6,index)];
  const rate=([60,80,100,120,150,180][s]+15*Math.max(index-6,0))*(q===5?12:10)/10;
  return {n,d,rate,label:n+'d'+d+' ×'+(rate/100)}
}
function evaluate(t,q,s,L,band=1,external=naked[t]+job[t],modelArmor=false){
  const k=K[t], main=bonus[t][q], attr=external+main+Math.floor(L/5), sub=external+Math.floor(main/2);
  const stat=Math.max(0,attr-5)*k, subStat=Math.max(0,sub-5)*k, skillRate=skills[t][band];
  const skill=x=>Math.ceil(x*skillRate*(2+t)/200);
  const B=skill(stat), Bs=skill(subStat);
  let hitPhys=0,hitMage=0,hitFocus=0,hitHybrid=0;
  function w(mode,x,callback){
    const {n,d,rate}=weapon(t,q,s,mode);
    return distribution(n,d).reduce((sum,p,z)=>{
      if(!p) return sum;
      const rolled=Math.ceil(((z+L*k)*(2+t)+2*x)*rate/200);
      if(callback)callback(rolled,p);
      return sum+rolled*p
    },0)
  }
  // 示例靶的实际防御200、真防0。三阶大型剑70kg，裸STR55或15。逐骰结算最终上取整。
  const wp=w('physical',stat,modelArmor?(x,p)=>{
    hitPhys+=p*Math.ceil((B+x)*107/260);
    hitHybrid+=p*Math.ceil((100*B+35*x)/300)
  }:null);
  const wm=w('magic',stat,modelArmor?(x,p)=>{hitMage+=p*Math.ceil((B+x)/3)}:null);
  const wf=w('focus',stat,modelArmor?(x,p)=>{hitFocus+=p*Math.ceil((B+x)/3)}:null);
  const ws=w('physical',subStat);
  const physical=B+wp, magic=B+wm, focus=B+wf, hybrid=B+.35*wp, strHybrid=Bs+.35*ws;
  return {t,q,s,L,band,external,attr,sub,stat,skillRate,B,Bs,wp,wm,wf,physical,magic,focus,hybrid,strHybrid,old:B+.35*wm,oldFocus:B+.35*wf,delta:focus-magic,breakEven:(physical-magic)/(focus-magic),hitPhys,hitMage,hitFocus,hitHybrid}
}
const f=x=>x.toFixed(2), pc=x=>(x*100).toFixed(2)+'%', change=(x,y)=>(x>=y?'+':'')+pc(x/y-1);

const m=Array.from({length:20},(_,i)=>50+Math.round(100*i/19))
function ini(a,b,t=1,base=10){let w=0;for (const x of m)for(const y of m){const d=x*(base+(b-5)*t)-y*(base+(a-5)*t);w+=d>0?1:d<0?0:b>a?1:b<a?0:.5}return w/4}
function hit(H,E,r=1){let dc=E>H?H+(E-H)*r:E;return (1+m.slice(1,19).filter(x=>H*x+1e-8>=100*dc).length)*5}
const samples=[
['低闪对照',1,20,10,15,4],['初期普攻手',1,15,10,25,6],['普通敏捷',1,20,10,30,8],['精英两件极轻',1,20,10,35,12],['精英三件极轻',1,20,10,35,18],['契约者四件蓝极轻',1,25,10,45,24],['较弱攻击者',1,15,10,35,12],['一阶白露露',1,25,10,29,20],['一阶灰雨',1,25,10,36,92],['二阶轻装',2,35,10,45,24],['二阶高闪',2,40,10,55,48]]
function sim([name,t,x,a,b,g]){
let H=10+(x-5)*t+(a-5)*t*.2,S=H+(x-5)*t*t/5,E=10+(b-5)*t*.5+g,r=t===1?1/3:.5
return {name,t,x,a,b,g,E,H,S,before:ini(a,b,t),after:ini(a,b,t,40*t),o:[hit(H,E),hit(S,E)],nerf:[hit(H,E-(b-5)*t*.15),hit(S,E-(b-5)*t*.15)],n:[hit(H,E,r),hit(S,E,r)]}}

function combo(t,q,s,L,per,str){
const comp=evaluate(t,q,s,L,1,per),phy=evaluate(t,q,s,L,1,str),wr=(comp.strHybrid-comp.Bs)/.35
const result={t:t+1,q:qualities[q],size:sizes[s],L,per,str,physical:phy.physical,magic:comp.magic,charged:comp.magic*1.15,dual:comp.strHybrid,half:comp.Bs+.5*wr,more:comp.Bs+.6*wr,perm:comp.hybrid,pureSkill:comp.B,hySkill:comp.Bs,w:wr}
return result}
let hy=[[0,2,3,10,15,25],[1,2,3,10,30,45],[2,2,3,10,45,75],[3,2,3,10,60,135],[4,2,3,10,85,310],[2,4,3,10,50,80],[2,2,3,30,45,75]].map(r=>combo(...r))

const results=samples.map(sim)
const assert=require('node:assert/strict')
assert.deepEqual(results[4].o,[5,5])
assert.deepEqual(results[4].n,[30,35])
assert.equal(results[4].before,98.75)
assert.equal(results[4].after,82)
assert.deepEqual(results[0].o,results[0].n)
assert.equal(results[8].E,117.5)
assert.equal(f(hy[2].dual),'949.52')
function table(header,rows){
  const line=a=>'| '+a.join(' | ')+' |'
  return [line(header),line(header.map(()=>'---')),...rows.map(line)].join('\n')
}
const mix=table(['阶位 / 大型','武器外STR / PER','大剑物理','纯法器直放','导魔35%','导魔50%','导魔60%'],hy.map(a=>[a.t+'阶'+a.q+'+'+a.L,a.str+' / '+a.per,f(a.physical),f(a.magic),...[a.dual,a.half,a.more].map(x=>f(x)+'（'+pc(x/a.magic)+'）')]))
const raw=table(['样本','阶','出力','敌AGI','其余闪避','总闪避','原普攻 / 技能','只减AGI系数','按差值折算'],results.map(a=>[a.name,a.t,a.x,a.b,a.g,a.E,...[a.o,a.nerf,a.n].map(x=>x.join('% / ')+'%')]))
const init=table(['阶','对方实际AGI','原先攻概率','试算后'],results.filter((a,i)=>[1,2,3,5,9,10].includes(i)).map(a=>[a.t,a.b,a.before+'%',a.after+'%']))
const ratio=table(['阶','原35%直放 / 物理','纯法器直放 / 物理','旧聚魔骰式改用100% / 物理','参考聚魔+15% / 物理'],[0,1,2,3,4].map(t=>{const r=evaluate(t,2,3,10);return [t+1,...[r.old,r.magic,r.focus,1.15*r.magic].map(x=>pc(x/r.physical))]}))
const report="# 无限回廊 14.0 · 复合武器和前期敏捷\n\n[试行条款](试行条款.txt)仅供讨论。战斗公式取酒馆14.0，装备取V3草案。纯法器100%、复合导魔35%和新的聚魔都属于试算。世界书、前端及旧草案均未改动。\n\n## 一件导魔大剑能换来多少伤害\n\n同一名角色在大剑和纯法器之间换装。大剑主STR副PER，物理取STR，导魔取PER。法器主PER，取PER。强化每5级只加主属性。用同阶普通单体技能的倍率中点，算命中后、减伤前的技能总伤害期望。武器外属性是装备该武器前的实际值，假定门槛满足，未计暴击、重装势能、穿甲与其他特效。括号表示该角色用复合武器施法相对换纯法器直放的比例。表中各行是独立构筑样本。\n\n{mix}\n\n三阶蓝色大型+10的例子中，大剑使PER从45升到47，纯法器则升到52。导魔的技能本体807，未折算武器段407.2。纯法器的技能本体903，武器段414.4。35%升到60%只多101.8点，仍未追上纯法器。主STR继续强化到+30时，导魔技能本体不涨，差距又会扩大。\n\n**建议先试60%。** 一阶付一个效果槽换导魔，35%时只能打出41.64%的法器直放总伤，50%时为54.31%，60%时为62.76%。若目标只是为剑士提供补盲手段，35%仍可用。五阶35%已经能到85.33%，所以60%应作为常见模板参考，附带其他强效果时结合代价下调。\n\n比较变形时还要看动作。若从大剑起手，当次变成法器耗掉一次次要行动，下一次要恢复剑形还得付一次。复合导魔不用切换，适合斩击与施法交替。若连续多轮只施法，变形开销会被摊薄。变形共用大剑主副属性，不能直接抄上表独立法器换装后的PER。\n\n## 聚魔只给一个参考\n\n表格采用上一轮的等出力主属性方案，保持双方武器外主属性相等，分别为35、55、85、145、310。全为蓝色大型+10，未计其他增伤。以下为相对同阶物理技能的总伤害，旧聚魔骰式取临时升一档并加一颗骰子。参考聚魔只计效果乘区+15%，不同时升骰。\n\n{ratio}\n\n+15%是供设计时比价的常见量级，其他增伤会稀释边际收益。快慢、次数、持续引导、变更范围或消耗等均可由生成者设计，在成品里写清启动、收益、结束和中断后果。未对任意自创效果做穷举。\n\n## 为什么前期会只剩自然20\n\n常规命中取m＝0.5＋(D20−1)/19，保留两位。实际出力属性为X，本表进攻方实际AGI固定10，无被动、盾牌或优势。H为乘m前命中，普攻H＝10＋出力修正＋0.2×AGI修正，同阶技能仅将出力修正乘1＋阶位/5。自然1失败、自然20命中。枚举全部20面。原闪避E＝10＋0.5×敌AGI修正＋装备及其他闪避。\n\n对照A将0.5直接改0.35。对照B只在同阶且E>H时把差额一阶计1/3、二阶计1/2，E≤H及其他情况原样。每格为普攻 / 技能命中率。过门槛后不再重复折算。\n\n{raw}\n\n- 一阶精英的极轻装单件闪避按副本角色生成规则取floor(7×0.9²×1.2)＝6。用两件或三件测试。一阶契约者四件蓝色极轻按当前14.0原表每件6。以上是构造样本，不代表所有敌人都穿满。白露露与灰雨取档案中常态闪避终值，只测闪避门槛，忽略角色其他能力。\n- 对三件极轻装精英，H为26或29，E为43。即使自然19，技能只有1.45×29＝42.05。原命中率5%，连续三次独立攻击至少一次命中为14.26%。对照B后普攻30%、技能35%，连续三次对应65.70%、72.54%。\n- 对照B会双向帮助低命中者，也会降低装备闪避、被动和闪避增益堆叠后的边际收益。它保留高闪角色优势，没有硬性保底。面对灰雨117.5闪避时，例中攻击者仍须靠自然20或专门反制。\n\n## 先攻单独测\n\n己方实际AGI为10，每组枚举400对D20。高敏一方同分先动。原式m×(10＋AGI修正)。试算仅在同场全一阶或全二阶时用m×(40×本阶系数＋AGI修正)，即把先攻底数调至40或80。混阶及高阶沿用原值。\n\n{init}\n\n基础AGI20同时获得第二个Pass和暴击倍率提升。若能连续打两次同伤害攻击，轮次系数1＋0.7合计1.7。交错Pass下，抢到先攻只保证本轮先手，第二次行动仍在其他单位的第一个Turn之后。建议先只动先攻与高闪命中门槛，再观察行动次数。对照B属于判定时规则，不能改写角色闪避面板或据此重算反应。\n\n## 复算\n\n脚本复用相邻目录《14.0-法术折算测算》的骰和概率分布与装备参数。结果按显示精度取近似值。没有实际玩家战斗记录，所列均为规则推算。".replace('{raw}',raw).replace('{mix}',mix).replace('{init}',init).replace('{ratio}',ratio);
fs.writeFileSync(path.join(__dirname,'对比与建议.md'),report+'\n','utf8');
console.log(mix,ratio,init)
