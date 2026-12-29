const m=Array.from({length:20},(_,i)=>50+Math.round(100*i/19))
const samples=[
['低闪对照',1,20,10,15,4],['初期普攻手',1,15,10,25,6],['普通敏捷',1,20,10,30,8],['精英两件极轻',1,20,10,35,12],['精英三件极轻',1,20,10,35,18],['契约者四件蓝极轻',1,25,10,45,24],['较弱攻击者',1,15,10,35,12],['一阶白露露',1,25,10,29,20],['一阶灰雨',1,25,10,36,92],['二阶轻装',2,35,10,45,24],['二阶高闪',2,40,10,55,48]]
const tests=samples.concat([['三阶',3,60,20,90,72],['四阶',4,100,25,160,120],['五阶',5,200,40,300,180]]);
function calc([name,t,x,a,b,g],c=35,limit=80,skill=true){
 const k=[0,1,2,4,7,11][t],e=(10+g)*100+(b-5)*k*c,h=1000+20*k*(a-5)+20*k*(x-5)*(5+(skill?t:0))
 let full=0,graze=0,perfect=0
 for(let r=1;r<=20;r++){
 if(r===1)continue
 const v=m[r-1]*h
 if(r===20||v>=e*100)full+=5
 else if(v>=e*limit)graze+=5
 else perfect+=5
 }
 return {name,t,e:e/100,h:h/100,full,graze,perfect,empty:perfect+5,land:full+graze,eff:full+graze*.5}
}

const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const cols=['样本','双方阶位','攻击方出力属性','攻击方AGI','守方AGI','装备和额外闪避','攻击方式','档位','AGI系数','擦伤门槛比','基础命中','最终闪避','正常命中%','勉强闪避%','完美闪避%','自然1落空%','正中或擦伤%','等伤害权重%','独立三次至少一次正中或擦伤%']
const csv=[cols.join(',')]
for(const x of tests)for(const skill of [false,true]){
  const c=[0,35,40,50,50,50][x[1]]
  for(const [label,k,z] of [['现行',50,100],['仅调系数',c,100],['仅加擦伤',50,80],['建议',c,80],['系数对照A',40,80],['系数对照B',35,80],['系数对照C',30,80],['宽阈值',c,75],['窄阈值',c,85]]){
    const r=calc(x,k,z,skill)
    assert.equal(r.land+r.empty,100)
    assert.equal(r.full+r.graze+r.perfect,95)
    csv.push([...x,skill?'同阶技能':'普攻',label,k/100,z/100,r.h,r.e,r.full,r.graze,r.perfect,5,r.land,r.eff,(100*(1-(1-r.land/100)**3)).toFixed(2)].join(','))
  }
}
const sample=tests[4]
assert.deepEqual([calc(sample,50,100).full,calc(sample).full,calc(sample).graze,calc(sample).perfect],[5,20,25,50])
assert.equal(calc(sample,35,80,false).graze,25)
assert.equal(calc(tests[8]).land,5)
assert.equal(calc(tests[10],40).full,60)
assert.equal(csv.length,253)
fs.writeFileSync(path.join(__dirname,'闪避V2-逐档对照.csv'),'\uFEFF'+csv.join('\r\n')+'\r\n')
console.log(csv.length-1,calc(sample))
