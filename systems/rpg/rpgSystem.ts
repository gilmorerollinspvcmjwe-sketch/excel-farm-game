
import { WorkerRPGData, BaseStats, CombatStats, WorkerEquipment } from '../../types';
import { TRAITS } from '../../data/traits';

export const JOB_MODIFIERS: Record<string, Partial<BaseStats>> = {
    'NOVICE': { str: 0, vit: 0, dex: 0, agi: 0, int: 0, luk: 0 },
    'FARMER': { str: 2, vit: 3, dex: 1 },
    'WARRIOR': { str: 5, vit: 4, agi: -1 },
    'ROGUE': { agi: 5, dex: 3, str: 1, vit: -1 },
    'SCHOLAR': { int: 6, luk: 2, str: -2 }
};

export const generateBaseStats = (): BaseStats => {
    const roll = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
    return {
        str: roll(3, 10),
        vit: roll(3, 10),
        dex: roll(3, 10),
        agi: roll(3, 10),
        int: roll(3, 10),
        luk: roll(1, 10)
    };
};

export const calculateCombatStats = (rpgData: WorkerRPGData, workerTraits: string[] = []): CombatStats => {
    const { baseStats, level, jobId, equipment } = rpgData;
    
    // 1. Calculate Total Base Stats (Natural + Job + Equipment)
    const jobMod = JOB_MODIFIERS[jobId] || {};
    
    let str = baseStats.str + (jobMod.str || 0);
    let vit = baseStats.vit + (jobMod.vit || 0);
    let dex = baseStats.dex + (jobMod.dex || 0);
    let agi = baseStats.agi + (jobMod.agi || 0);
    let int = baseStats.int + (jobMod.int || 0);
    let luk = baseStats.luk + (jobMod.luk || 0);

    // Add Equipment Bonus Stats
    Object.values(equipment).forEach(item => {
        if (item && item.bonusStats) {
            str += (item.bonusStats.str || 0);
            vit += (item.bonusStats.vit || 0);
            dex += (item.bonusStats.dex || 0);
            agi += (item.bonusStats.agi || 0);
            int += (item.bonusStats.int || 0);
            luk += (item.bonusStats.luk || 0);
        }
    });

    // Ensure non-negative
    str = Math.max(1, str);
    vit = Math.max(1, vit);
    dex = Math.max(1, dex);
    agi = Math.max(1, agi);
    int = Math.max(1, int);
    luk = Math.max(1, luk);

    // 2. Base Formulas for Combat Stats
    // Scaling: Level contributes flat bonuses to ensure base growth
    let maxHp = Math.floor(vit * 10 + level * 20);
    let atk = Math.floor(str * 2 + level * 2);
    let def = Math.floor(vit * 1 + level * 1);
    let matk = Math.floor(int * 2 + level * 1);
    let mdef = Math.floor(int * 1 + vit * 0.5);
    // Agi contributes to speed (Action bar filling rate)
    let spd = Math.floor(100 + agi * 1.5); 
    
    // 3. Add Equipment Direct Combat Stats
    Object.values(equipment).forEach(item => {
        if (item && item.baseStats) {
            maxHp += (item.baseStats.maxHp || item.baseStats.hp || 0); 
            atk += (item.baseStats.atk || 0);
            def += (item.baseStats.def || 0);
            matk += (item.baseStats.matk || 0);
            mdef += (item.baseStats.mdef || 0);
            spd += (item.baseStats.spd || 0);
        }
    });

    // 4. Apply Trait Modifiers
    let atkMod = 1.0;
    let defMod = 1.0;
    let hpMod = 1.0;
    let critFlat = 0;
    let dodgeFlat = 0;

    workerTraits.forEach(tid => {
        const t = TRAITS[tid];
        if (t && t.effects.combatStatsMod) {
            const mods = t.effects.combatStatsMod;
            if (mods.atk) atkMod += (mods.atk / 100);
            if (mods.def) defMod += (mods.def / 100);
            if (mods.hp) hpMod += (mods.hp / 100);
            if (mods.crit) critFlat += mods.crit;
            if (mods.dodge) dodgeFlat += mods.dodge;
        }
    });

    maxHp = Math.floor(maxHp * hpMod);
    atk = Math.floor(atk * atkMod);
    def = Math.floor(def * defMod);

    // Derived Rates (0-100 scale)
    // Dex increases Crit and Hit
    let critRate = Math.floor(dex * 0.2 + luk * 0.1) + critFlat;
    critRate = Math.min(100, Math.max(0, critRate));

    const critDmg = 1.5;
    // Base Hit 90% + Dex bonus
    const hitRate = Math.floor(90 + dex * 0.5);
    // Agi increases Dodge
    let dodgeRate = Math.floor(agi * 0.5 + luk * 0.1) + dodgeFlat;
    dodgeRate = Math.min(75, Math.max(0, dodgeRate));

    return {
        hp: maxHp, 
        maxHp,
        atk,
        def,
        matk,
        mdef,
        spd,
        critRate,
        critDmg,
        hitRate,
        dodgeRate,
        attributes: { str, vit, dex, agi, int, luk }
    };
};

export const createInitialRPGData = (jobId: string = 'NOVICE'): WorkerRPGData => {
    return {
        level: 1,
        exp: 0,
        pendingPoints: 0,
        jobId,
        baseStats: generateBaseStats(),
        equipment: {
            mainHand: null,
            offHand: null,
            head: null,
            body: null,
            accessory1: null,
            accessory2: null
        },
        activeSkills: [],
        passiveSkills: []
    };
};
