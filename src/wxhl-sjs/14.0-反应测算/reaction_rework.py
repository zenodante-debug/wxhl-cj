"""14.0 反应重构试算，不读写世界书。Python 3.10+，与 enumerate_reactions.py 同目录。"""
import csv
import sys
from collections import defaultdict
from fractions import Fraction as F
from pathlib import Path

sys.dont_write_bytecode = True
from enumerate_reactions import D20, M, check, evaluate, replace, sample, scenarios

BASE = Path(__file__).resolve().parent
NAMED = {"娜塔莎对燕琉璃", "娜塔莎对洛希尔", "伊芙琳对缇娅"}


def protection(c, attack, reaction, slope=30):
    # A、B 各放大 5 倍。补正 +n 作为 +n%，与专属百分比各算一次。
    # attack=None 为打断，此处先定打断再取命中骰，不绑定未来骰点。
    a = 50 + c.atk * (5 + c.skill)
    b = 50 + c.guard * (5 + c.defense)
    s = min(25, max(0, c.bonus))
    v = M[reaction] * b * (100 + s) * c.buff
    if attack is None:
        goal = (70*b + 20*a)*10000
    else:
        goal = ((90-slope)*100*b + slope*M[attack]*a)*100
    if reaction == 1:
        return 0
    if reaction == 20 or v >= goal:
        return 2
    return int(10*v >= 7*goal)


def hits(c, x):
    a = 50 + c.atk * (5+c.skill)
    return x == 20 or (x != 1 and M[x]*(a+c.agi)*c.hit_buff >= 50000*c.ev)


def resolution(c, slope=30):
    gap = max(0, c.d - c.defense)
    q = [100, 80, 60][min(gap, 2)]
    counts = [0]*3
    crit = [0]*3
    damage = block = move = floor_only = hp = hp_block = hp_immune = 0
    for x in D20:
        if not hits(c, x):
            continue
        is_crit = x > 20-c.faces
        # ⑤前单段普通量1000，暴击依样本，Pass 1，T=50。HP列不截断剩余生命。
        raw = round(1000*(c.crit if is_crit else 1))
        for y in D20:
            level = protection(c, x, y, slope)
            counts[level] += 1
            crit[level] += is_crit
            # 比例均按百分数整数向下取整
            p = (25, 40, 50)[level]*q//100
            u = (25, 35, 45)[level]*q//100
            damage += raw
            block += raw*p
            move += raw*u
            floor_only += raw*(0 if y == 1 else p)
            hp += max(0, raw-50)
            hp_block += max(0, (raw*(100-p)+99)//100-50)
            hp_immune += max(0, (raw*65+99)//100-50)
    n = sum(counts)
    assert 0 < n <= 380
    return dict(全效=F(counts[2], n), 部分=F(counts[1], n), 基础=F(counts[0], n),
                暴击全效=F(crit[2], sum(crit)) if sum(crit) else None,
                招架格挡=F(block, 100*damage), 卸力闪烁=F(move, 100*damage),
                若自然1归零=F(floor_only, 100*damage),
                样例格挡净减伤=F(hp-hp_block, hp), 样例免检35净减伤=F(hp-hp_immune, hp),
                全效组数=counts[2], 部分组数=counts[1], 已命中组数=n)


def interrupt(c):
    counts = [0]*3
    for u in D20:
        for v in D20:
            counts[protection(c, None, min(u, v))] += 1
    fail, part, full = (F(x,400) for x in counts)
    assert fail + part + full == 1
    # 同一检定与后续命中独立。伤害缩减在真防后按本段一次，净比例列略去末位取整。
    return dict(打断全效=full, 打断干扰=part, 打断失手=fail,
                普通净减伤=full+part*F(3,10), 大招净减伤=full/2+part*F(3,10),
                打断全效组数=counts[2], 打断干扰组数=counts[1])


def six_rounds(c, basic, rounds=6):
    # 每大回合一次独立攻击。有底牌就对首个命中使用，之后两个大回合用 basic。
    # 以未出手时总期望伤害为分母。CD可用与本轮攻骰独立。
    p = F(sum(hits(c,x) for x in D20),20)
    cd = {0: F(1)}
    uses = F(0)
    for _ in range(rounds):
        new = defaultdict(F)
        for left, prob in cd.items():
            if left:
                new[left-1] += prob
            else:
                uses += prob*p
                new[2] += prob*p
                new[0] += prob*(1-p)
        cd = new
        assert sum(cd.values()) == 1
    share = uses/(rounds*p)
    return share/2 + (1-share)*basic


def percent(x):
    if x is None:
        return ""
    if isinstance(x, (int, str)):
        return x
    return f"{float(x):.4%}"


def export(name, rows):
    with (BASE/name).open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows([{k: v if k in ("闪避", "暴倍") else percent(v)
                           for k,v in r.items()} for r in rows])


def compare():
    check()
    rows = []
    for name, c, changes in scenarios():
        if changes:  # 去掉旧版备选规则，保留旧面板的所有对照
            continue
        old = evaluate(c)
        new = resolution(c)
        inter = interrupt(c)
        allow = c.skill and name not in NAMED
        if not allow:
            inter = dict.fromkeys(inter)
        row = dict(样本=name, 守阶=c.d, 攻阶=c.a, 攻技阶普攻为0=c.skill, 守技阶=c.defense,
                   攻修正=c.atk, 攻敏修正=c.agi, 守修正=c.guard, 闪避=c.ev, 补正=c.bonus,
                   暴击骰面数=c.faces, 暴倍=c.crit, 守检定百分数=c.buff, 命中百分数=c.hit_buff,
                   命中=old["命中"], 原全效=old["全效"], 原格挡=old["招架格挡"],
                   仅加旧案保底=old["试案保底格挡"], **new,
                   若攻项占20格挡=resolution(c,20)["招架格挡"],
                   若攻项占40格挡=resolution(c,40)["招架格挡"],
                   原打断全效=old["打断成功"] if allow else None,
                   原普通净减伤=old["断普通净减伤"] if allow else None,
                   原大招净减伤=old["断大招净减伤"] if allow else None, **inter,
                   六轮底牌单用=six_rounds(c, 0), 六轮底牌加纯免检=six_rounds(c, F(35,100)),
                   六轮底牌加格挡=six_rounds(c, new["招架格挡"]),
                   六轮普通打断轮换格挡=(inter["普通净减伤"]+new["招架格挡"])/2 if allow else None,
                   六轮大招打断轮换格挡=(inter["大招净减伤"]+new["招架格挡"])/2 if allow else None)
        rows.append(row)
    export("重构前后对照.csv", rows)
    return rows


def detail():
    rows = []
    for a in (3,4,5):
        c = sample(3,a)
        for x in D20:
            if not hits(c,x):
                continue
            levels = [protection(c,x,y) for y in D20]
            value = F(sum((25,40,50)[k] for k in levels), 2000)
            rows.append(dict(守阶=3, 攻阶=a, 攻骰=x, 暴击="是" if x>20-c.faces else "否",
                             全效面数=levels.count(2), 部分面数=levels.count(1),
                             保底面数=levels.count(0), 格挡期望=value,
                             纯免检=F(35,100), 需要至少40减伤时格挡保命率=F(sum(i>=1 for i in levels),20),
                             需要至少45减伤时格挡保命率=F(levels.count(2),20)))
    export("三阶逐骰决策.csv", rows)
    return rows


def verify(rows, rolls):
    for r in rows:
        assert r["全效"]+r["部分"]+r["基础"] == 1
        assert 0 < r["卸力闪烁"] <= r["招架格挡"] <= F(1,2)
        assert r["六轮底牌单用"] <= r["六轮底牌加纯免检"] <= F(1,2)
        if r["打断全效"] is not None:
            assert 0 <= r["大招净减伤"] <= r["普通净减伤"] <= 1
            assert r["普通净减伤"]-r["大招净减伤"] == r["打断全效"]/2
    # 设计目标以同档、同人物阶技能、主属性的基准为限。
    for d in range(1,6):
        for gap in range(min(3,6-d)):
            c = sample(d,d+gap)
            lo, hi = [(42,47),(31,35),(25,28)][gap]
            assert lo < 100*resolution(c)["招架格挡"] < hi
            lo, hi = [(40,55),(5,12),(0,1)][gap]
            assert lo < 100*interrupt(c)["打断全效"] < hi
    assert [r["攻骰"] for r in rolls if r["攻阶"]==4 and r["格挡期望"]>r["纯免检"]] == list(range(2,10))
    assert resolution(sample(3,3))["招架格挡"] == F(4481,10000)
    assert interrupt(sample(3,4))["打断全效组数"] == 36


if __name__ == "__main__":
    rows, detail_rows = compare(), detail()
    verify(rows, detail_rows)
    print(len(rows), "comparisons,", len(detail_rows), "attack rolls")
