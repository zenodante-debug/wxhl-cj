import { describe, expect, it } from 'vitest';
import { activeShield, armorStats, SIZES, weaponStats, wearLimits, templateMark, Q_ORDER, weaponTemplates } from '../equipTables';
import { upgradeEquipment, inferTemplate } from '../upgrade';
import { equipmentEffects } from '../../map/marketDesign';
import { checkLot } from '../../map/marketRules';

describe('六档规格、复合及变形', () => {
  it('一阶白色各大类中型基准与六档换算', () => {
    for (const [kind, expected] of Object.entries({
      近战:['1d6','2d6','2d8','3d8','3d10','4d10'],
      魔法:['1d4','2d4','2d6','3d6','3d8','4d8'],
      弓:['2d4','3d4','3d6','4d6','4d8','5d8'],
      弩:['2d6','3d6','3d8','4d8','4d10','5d10'],
    })) {
      expect(SIZES.map(size=>weaponStats(size+kind,1,'白色').伤害骰)).toEqual(expected);
      expect(SIZES.map(size=>weaponStats(size+kind,1,'白色').倍率)).toEqual([.6,.8,1,1.2,1.5,1.8]);
    }
    expect(SIZES.map(x=>weaponStats(x+'盾牌',1,'白色').装备防御)).toEqual([1,2,6,12,18,24]);
    expect(SIZES.map(x=>weaponStats(x+'近战',1,'白色').负重)).toEqual([2,5,15,35,80,200]);
    expect(weaponStats('超重型近战',5,'紫色')).toMatchObject({伤害骰:'14d40',倍率:1.95});
    expect(weaponStats('超重型弩',5,'紫色')).toMatchObject({伤害骰:'15d50',倍率:1.8});
  });
  it('强化盾、负防和门槛', () => {
    expect(weaponStats('重型盾牌',3,'蓝色',5)).toEqual({伤害骰:'无',倍率:0,装备防御:104,负重:160});
    expect(armorStats('微型防具',2,'白色')).toEqual({装备防御:-2,装备闪避:6,负重:.8});
    expect(wearLimits('大型防具',1,'蓝色')).toEqual([15,9]);
    expect(wearLimits('轻型防具',1,'白色')).toEqual([5,5]);
  });
  it('各档各阶同阶升品保留原重和强化', () => {
    for (const key of weaponTemplates) for (let tier=1;tier<=5;tier++) for (let q=0;q<4;q++){
      const item={名称:'测试',类型:'武器',阶位:'一二三四五'[tier-1]+'阶',品质:Q_ORDER[q],强化等级:5,描述:templateMark(key),...weaponStats(key,tier,Q_ORDER[q],5)};
      expect(upgradeEquipment(item)).toMatchObject({...weaponStats(key,tier,Q_ORDER[q+1],5),强化等级:5});
    }
  });
  it('按当前形态升品，保留基础规格和实际重量', () => {
    const sword={类型:'武器',名称:'镜剑',品质:'绿色',阶位:'一阶',描述:templateMark('大型近战')+'【当前：中型魔法】',负重:1};
    expect(inferTemplate(sword)).toBe('大型近战');
    expect(upgradeEquipment(sword)).toMatchObject({负重:1,伤害骰:'2d10',倍率:1});
    expect(activeShield({...sword,描述:templateMark('中型盾牌')+'【当前：大型近战】'})).toBe(false);
  });
  it('跨模板导魔独占一条，法系CON可随机生成盾',()=>{
    const raw={类型:'武器',型号:'大型近战',词条:[{名称:'导魔',类型:'导魔'},{名称:'锻刃',类型:'常驻',标尺:'伤害',机制:'伤害+#'}]};
    expect(equipmentEffects(raw,0,1).导魔).toContain('60%');
    expect(()=>equipmentEffects({...raw,型号:'重型盾牌'},0,1)).toThrow();
    const shield={类型:'武器',型号:'中型盾牌',主属性:'CON'};
    const lot={序号:1,体系:'',方向:'法系武器',属性:'CON',骰点:''};
    expect(()=>checkLot(lot,shield)).not.toThrow();
    expect(()=>checkLot({...lot,方向:'近战武器'},shield)).toThrow();
  });
});
