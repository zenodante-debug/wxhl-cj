"""14.0 反应提案第二轮。Python 3.10+，只写独立的试算 CSV。"""
import sys
from fractions import Fraction as F
from math import ceil

sys.dont_write_bytecode = True
from enumerate_reactions import BONUS, D20, M, evaluate, replace, sample, scenarios
from reaction_rework import NAMED, export, hits, interrupt, resolution


def grade(c, y, x=None):
    """x 为已采用的攻骰。打断时不借用未来的骰，x 留空。"""
    if y == 1:
        return 0
    if y == 20:
        return 2
    a = 50 + c.atk * (5+c.skill)  # A、B 各乘 5，消除浮点误差
    b = 50 + c.guard * (5+c.defense)
    gap = max(0, c.a-c.d)
    s = min(25, max(0, c.bonus)) - BONUS[c.defense]
    value = M[y]*b*(100+s)*c.buff
    if x is None:
        goal = ((96+13*gap)*b + 4*a)*10_000
    else:
        goal = ((55+20*gap)*100*b + 8*M[x]*a)*100
    if value >= goal:
        return 2
    return int(10*value >= 7*goal)


def block(c):
    q = (100,80,60)[min(2,max(0,c.d-c.defense))]
    n = [0,0,0]
    crit = [0,0,0]
    total = saved = 0
    for x in D20:
        if not hits(c,x):
            continue
        critical = x > 20-c.faces
        w = round(100*c.crit) if critical else 100
        for y in D20:
            i = grade(c,y,x)
            n[i] += 1
            crit[i] += critical
            total += w
            saved += w*((25,40,50)[i]*q//100)
    return dict(格挡全效=F(n[2],sum(n)), 格挡部分=F(n[1],sum(n)), 格挡基础=F(n[0],sum(n)),
                暴击时全效=F(crit[2],sum(crit)) if sum(crit) else None,
                格挡期望减伤=F(saved,100*total), 全效组数=n[2], 部分组数=n[1], 命中组数=sum(n))


def stop(c):
    n = [0,0,0]
    for y in D20:
        n[grade(c,y)] += 1
    return dict(打断全效=F(n[2],20), 干扰=F(n[1],20), 失手=F(n[0],20),
                全效起点=21-n[2], 干扰或更好起点=n[0]+1)


def panel(c):
    return dict(守阶=c.d,攻阶=c.a,攻技阶普攻为0=c.skill,反应技阶=c.defense,攻修正=c.atk,
                攻敏修正=c.agi,守修正=c.guard,补正=c.bonus,闪避=c.ev,暴击骰面数=c.faces,
                暴倍=c.crit,守检定百分数=c.buff,命中百分数=c.hit_buff)


def compare():
    rows = []
    for name,c,changes in scenarios():
        if changes:
            continue
        legal = c.skill and name not in NAMED
        old = evaluate(c)
        v1 = resolution(c)
        v2 = stop(c)
        rows.append(dict(样本=name, **panel(c), 命中率=old["命中"], 原格挡全效=old["全效"],
                         上案格挡全效=v1["全效"], 上案格挡期望=v1["招架格挡"], **block(c),
                         原打断全效=old["打断成功"] if legal else None,
                         上案打断全效=interrupt(c)["打断全效"] if legal else None,
                         **(v2 if legal else dict.fromkeys(v2))))
    return rows


def risk(c, d, t, extra, policy, raw=1000):
    """只测打断者本人。一次可打断单段施法，之后另有 extra 个独立确定命中的普通段。
    raw 为常态下非暴击、减防及其他区后、终末扣 T 前的普通量。Pass 1。
    """
    assert 0 <= t <= d
    # 相对正常的增量，清常规防御保留 T。清一区只用于极端对照。
    loss = F(d-t,100+t)
    if policy == "清一区":
        loss = F(d,100)
    elif policy == "整轮削三成":
        loss = F(3*(d-t),1000+7*d+3*t)
    elif policy == "整轮减半":
        loss = F(d-t,200+d+t)
    elif policy == "有限破绽":
        loss = min(loss,F(3,10))
    elif policy in ("旧罚","无罚","仅大失败清常防"):
        loss = 0
    elif policy not in ("整轮清常防","首段清常防"):
        raise ValueError(policy)
    chain = policy in ("整轮清常防","清一区","整轮削三成","整轮减半","仅大失败清常防")
    def net(amount, penalty=0):
        return max(0,ceil(amount*(1+penalty))-t)
    base = normal = ultimate = 0
    outcomes = [grade(c,y) for y in D20]
    for x in D20:
        amount = round(raw*c.crit) if x > 20-c.faces else raw
        incoming = net(amount) if hits(c,x) else 0
        follow = extra*net(raw)
        base += 20*(incoming+follow)
        for y,level in enumerate(outcomes,1):
            if level == 2:
                n, u = 0, (incoming+1)//2
            elif level == 1:
                n = u = (incoming*7+9)//10
            elif policy == "无罚":
                n = u = incoming
            else:
                # 保留原攻击自然 1 落空。打断骰 1 的罚伤仅对原攻击受击时生效。
                cur = F(d-t,100+t) if policy == "仅大失败清常防" and y == 1 else loss
                n = u = net(amount*(F(13,10) if y == 1 else 1), cur) if x != 1 else 0
                exposed = extra if chain else min(extra,int(x == 1))
                n += exposed*(net(raw,cur)-net(raw))
                u = n
            normal += n+follow
            ultimate += u+follow
    assert base > 0
    return F(base-normal,base), F(base-ultimate,base)


def net_block(c, t, raw=1000):
    # 同一伤害条件下格挡首击，后续独立命中不计全效的加防，故只列单击收益。
    base = final = 0
    for x in D20:
        if not hits(c,x):
            continue
        amount = round(raw*c.crit) if x > 20-c.faces else raw
        for y in D20:
            base += max(0,amount-t)
            kept = (75,60,50)[grade(c,y,x)]
            final += max(0,(amount*kept+99)//100-t)
    return 1-F(final,base)


def stress():
    rows = []
    for a in (3,4,5):
        for ev in (530,1300,1800):
            c = replace(sample(3,a),ev=ev)
            for d,t in [(50,0),(400,50),(1000,100),(1215,255),(2000,200)]:
                for extra in (0,2):
                    row = dict(**panel(c),有效防御D=d,真防T=t,另受独立命中段数=extra,
                               原命中率=F(sum(hits(c,x) for x in D20),20),
                               清常防时普通量倍率=str(round((100+d)/(100+t),4)),
                               只格挡首击的单击净减伤=net_block(c,t) if not extra else None)
                    for mode in ("无罚","旧罚","整轮清常防","清一区","首段清常防","仅大失败清常防","整轮减半","整轮削三成","有限破绽"):
                        normal,ult = risk(c,d,t,extra,mode)
                        row[mode+"普通净减伤"] = normal
                        row[mode+"大招净减伤"] = ult
                    rows.append(row)
    return rows


def verify(rows, risks):
    for r in rows:
        assert r['格挡全效']+r['格挡部分']+r['格挡基础']==1
        if r['打断全效'] is not None:
            assert r['打断全效']+r['干扰']+r['失手']==1
    for d in range(1,6):
        for skill in (d,0):
            c = replace(sample(d,d),skill=skill)
            assert 80 <= 100*block(c)["格挡全效"] <= 90
        assert stop(sample(d,d))["打断全效"] == F(1,2)
        if d<5:
            c=sample(d,d+1)
            assert 48 <= 100*block(c)["格挡全效"] <= 52
            assert stop(c)["打断全效"] == F(3,10)
    for r in risks:
        for k in ("普通净减伤","大招净减伤"):
            assert r["无罚"+k] >= r["旧罚"+k] >= r["有限破绽"+k] >= r["首段清常防"+k]
            assert r["首段清常防"+k] >= r["整轮清常防"+k] >= r["清一区"+k]
            assert r["旧罚"+k] >= r["整轮削三成"+k] >= r["整轮减半"+k] >= r["整轮清常防"+k]
    assert risk(sample(3,3),400,0,0,"有限破绽") == (F(5105,10000),F(2605,10000))
    assert risk(sample(3,4),400,0,0,"有限破绽") == (F(2805,10000),F(1305,10000))


if __name__ == "__main__":
    comparisons, risks = compare(), stress()
    verify(comparisons,risks)
    export("第二轮-格挡与打断概率.csv",comparisons)
    export("第二轮-打断失手代价.csv",risks)
    print(len(comparisons),"probability cases,",len(risks),"penalty cases passed")
