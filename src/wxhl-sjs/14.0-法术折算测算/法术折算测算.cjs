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
const assert=require('node:assert/strict')
let runs=0, mainRows=[],lo=Infinity,hi=0;
for(let t=0;t<5;t++) for(let q=0;q<6;q++) for(let s=0;s<6;s++)for(let L=0;L<=cap[q];L++)for(let band=0;band<3;band++){
  let a=evaluate(t,q,s,L,band);
  assert(a.hybrid<a.magic&&a.magic<a.physical&&a.physical<a.focus)
  assert(a.strHybrid<=a.hybrid+1e-7)
  assert(a.focus>a.magic && a.breakEven>0&&a.breakEven<1);
  if(band===1)mainRows.push(a);
  lo=Math.min(lo,a.breakEven);hi=Math.max(hi,a.breakEven);runs++
}
for(const [key,dist] of distCache){
  const [n,d]=key.split('d').map(Number);
  assert(Math.abs(dist.reduce((a,b)=>a+b,0)-1)<1e-10)
  assert(Math.abs(dist.reduce((a,b,i)=>a+i*b,0)-n*(d+1)/2)<1e-9)
}
assert.equal(runs,22140)
assert.equal(f(evaluate(2,2,3,5,1,39).oldFocus-768),'127.82')
const series=[0,5,10,20,30].map(L=>evaluate(2,2,3,L,1,85,true))
const main=series[2], grades=tiers.map((x,t)=>evaluate(t,2,3,10))
const colors=qualities.map((x,q)=>evaluate(2,q,3,Math.min(5,cap[q])))
function renderCalculator(){
  const find=id=>document.getElementById(id), val=id=>Number(find(id).value);
  for(const [id,labels,i] of [['tier',tiers.map(t=>t+'阶'),2],['q',qualities.map(q=>q+'色'),2],['size',sizes,3],['skill',['区间下限','区间中点','区间上限'],1]]){
    labels.forEach((x,j)=>find(id).add(new Option(x,j)));find(id).value=i;
  }
  const fmt=x=>x.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
  function update(e){
    const t=val('tier'),q=val('q'),s=val('size'),b=val('skill')
    if(!e||e.target.id==='tier')find('base').value=naked[t]+job[t]
    find('plus').max=cap[q]
    const L=val('plus'),ext=Math.min(9999,Math.max(5,Math.floor(val('base'))))
    const a=evaluate(t,q,s,L,b,ext),zero=evaluate(t,q,s,0,b,ext)
    find('mark').textContent='+'+L+' / '+cap[q]
    find('explain').textContent='实际主属性 '+a.attr+'　修正 '+a.stat+'　技能倍率 ×'+a.skillRate/100+'　技能本体 '+a.B+'　主 STR 副 PER 的大剑按实际 PER '+a.sub+' 单算。'
    const rows=[['物理兵器','physical','physical',1],['纯法器 · 直放','magic','magic',1],['纯法器 · 聚魔','focus','focus',1],['复合 · 主 PER','hybrid','physical',.35],['复合 · 副 PER','strHybrid','physical',.35],['旧折算 · 直放','old','magic',.35],['旧折算 · 聚魔','oldFocus','focus',.35]]
    find('body').innerHTML=rows.map(([name,k,mode,r],i)=>{
      const B=k==='strHybrid'?a.Bs:a.B, w=a[k]-B
      return '<tr><th>'+name+'<small>'+weapon(t,q,s,mode).label+' · '+pc(r).replace(".00","")+'</small></th><td>'+fmt(w)+'<div class="track"><i style="width:'+B/a.focus*100+'%"></i><b style="width:'+w/a.focus*100+'%"></b></div></td><td><strong>'+fmt(a[k])+'</strong></td><td>'+(i?change(a[k],a.physical):'基准')+'</td><td>+'+fmt(a[k]-zero[k])+'</td></tr>'
    }).join('')
    find('focus').textContent=change(a.focus,a.magic)
    find('floor').textContent=pc(a.breakEven)
    find('improve').textContent=change(a.magic,a.old)
  }
  document.querySelectorAll('select,input').forEach(x=>x.oninput=update)
  find('reset').onclick=()=>{for(const [id,n] of Object.entries({tier:2,q:2,size:3,skill:1})) find(id).value=n;update();find('plus').value=10;update()}
  update()
}
const fs=require('fs'),path=require('path'),destination=__dirname;
function save(name,data){fs.writeFileSync(path.join(destination,name),data,'utf8')}
const columns=['阶位','品质','规格','强化','技能倍率','未计武器属性','主属性终值','主属性修正','技能本体','物理面板','魔法面板','聚魔面板','物理武器段','直放武器段','聚魔武器段','复合折后武器段_主PER','物理总伤','直放总伤','聚魔总伤','复合总伤_主PER','复合总伤_副PER','旧35直放总伤','旧35聚魔总伤','聚魔增加','聚魔相对直放','纯直放相对物理','聚魔相对物理','复合主PER相对物理','追平物理所需聚魔率'];
const csv=[columns.join(',')];
for(const a of mainRows){
 const {t,q,s,L}=a;
 const line=[tiers[t]+'阶',qualities[q],sizes[s],L,a.skillRate/100,a.external,a.attr,a.stat,a.B,...['physical','magic','focus'].map(mode=>weapon(t,q,s,mode).label),...[a.wp,a.wm,a.wf,.35*a.wp,a.physical,a.magic,a.focus,a.hybrid,a.strHybrid,a.old,a.oldFocus,a.delta].map(f),...[a.focus/a.magic-1,a.magic/a.physical-1,a.focus/a.physical-1,a.hybrid/a.physical-1,a.breakEven].map(pc)];
 assert.equal(line.length,columns.length);csv.push(line.join(','))
}
save('技能倍率中点-7380组.csv','\uFEFF'+csv.join('\r\n')+'\r\n')
const html="<!doctype html><html lang=\"zh-CN\"><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>无限回廊 · 法术折算试算</title>\n<style>\n*{box-sizing:border-box}body{margin:0;background:#f3f4ef;color:#172d32;font:15px/1.6 system-ui,\"Microsoft YaHei\",sans-serif}main{max-width:1060px;margin:auto;padding:32px 20px}header{display:flex;align-items:center;justify-content:space-between;gap:14px}h1{font-size:clamp(23px,4vw,35px);margin:0 0 10px;line-height:1.4}small,p{color:#4a6366}small{display:block;font-weight:400}p{margin:8px 0 16px}header small{letter-spacing:.12em;font-weight:700;color:#207568}.controls,.high{display:grid;gap:14px;grid-template-columns:repeat(3,1fr)}.controls,section{background:white;border:1px solid #dae2da;padding:18px;border-radius:12px}select,input,button{font:inherit;color:inherit;width:100%;display:block;background:#f7f9f7;border:1px solid #c7d7cf;border-radius:6px;padding:7px;margin-top:5px;accent-color:#18826f}button{width:auto;white-space:nowrap;cursor:pointer;padding:7px 15px}input[type=range]{margin:12px 0;padding:0}label{font-size:14px}.high{margin:16px 0}.high div{background:#123d40;color:#d5eee8;padding:15px;border-radius:10px}.high strong{font-size:clamp(20px,3.5vw,30px);display:block;color:#fff;font-variant-numeric:tabular-nums}section{overflow:auto}table{border-collapse:collapse;width:100%;min-width:680px;text-align:right;font-variant-numeric:tabular-nums}td,th{padding:10px;border-bottom:1px solid #e2e9e4}th:first-child{text-align:left}td:nth-child(2){width:27%}tr:nth-child(3){background:#edfaf6}.track{display:flex;margin-top:4px;background:#f0f3ef;height:7px;border-radius:3px;overflow:hidden}.track i{background:#88b5bf}.track b{background:#d78332}details{margin:16px 0}summary{cursor:pointer;font-weight:600}@media(max-width:640px){main{padding:20px 10px}.controls{grid-template-columns:repeat(2,1fr)}.high{gap:4px}.high div{padding:9px;font-size:12px}.high strong{font-size:17px}section{padding:8px}}</style>\n<main><header><div><small>无限回廊　14.0 / V3</small><h1>法术武器段折算试算</h1></div><button id=\"reset\">恢复示例</button></header>\n<p>按命中后、减伤前的单段期望比较。纯魔法 100%，复合导魔 35%。所有计算仅在本页进行。</p>\n<div class=\"controls\"><label>阶位<select id=\"tier\"></select></label><label>品质<select id=\"q\"></select></label><label>规格<select id=\"size\"></select></label><label>技能倍率<select id=\"skill\"></select></label><label>装备这件武器前的出力属性<input id=\"base\" type=\"number\" min=5 max=9999></label><label>强化　<span id=\"mark\"></span><input id=\"plus\" type=\"range\" min=0 max=30 value=10></label></div>\n<div class=\"high\"><div>聚魔比直放多<strong id=\"focus\"></strong></div><div>追平物理所需聚魔率<strong id=\"floor\"></strong></div><div>直放比旧折算多<strong id=\"improve\"></strong></div></div>\n<section><small id=\"explain\"></small><table><thead><tr><th>出力方式</th><th>计入的武器段</th><th>总伤害</th><th>相对物理</th><th>比 +0 多</th></tr></thead><tbody id=\"body\"></tbody></table><p><span style=\"color:#487f89\">■ 技能本体</span>　<span style=\"color:#b15b13\">■ 武器贡献</span>　横条均以本次聚魔总伤为满格。</p></section>\n<details open><summary>如何解读</summary><p>聚魔额外消耗一次次要行动，提升一档骰面并多掷一颗。追平率指多次同条件命中中，需要多少比例享受聚魔才能达到物理期望。旧折算只把纯法器改回 35%，其余沿用 V3。</p><p>默认裸主属性 25 / 40 / 55 / 70 / 85，职业主属性 +10 / 15 / 30 / 75 / 225。主属性每强化 5 级再加 1，副属性不加。副 PER 行只改变这件武器的属性分配。可修改输入，未自动核验穿戴与超重。</p><p>技能基础取出力属性修正乘技能倍率。按骰和分布分别向上取整武器伤害与技能本体，再折算武器段。未计命中概率、暴击、重装势能、穿甲、防御、词条与轮次等。普通 STR 近战同 PER 法术对照，未含 AGI、科技与固伤。</p></details></main><script>__CODE__</script></html>";
const script=fs.readFileSync(__filename,'utf8').split("const assert=require")[0]+renderCalculator.toString()+'\nrenderCalculator();';
save('法术折算试算.html',html.replace('__CODE__',()=>script))
console.log(runs,csv.length,series.map(r=>[r.L,r.magic,r.focus,r.physical,r.strHybrid]))
