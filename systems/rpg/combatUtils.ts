
import { CombatStats, CombatEntity, WorkerData, MonsterDef, BaseStats } from '../../types';
import { calculateCombatStats } from './rpgSystem';

const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

// --- 1. Entity Creation ---

export const createCombatEntityFromWorker = (worker: WorkerData, currentHp?: number): CombatEntity => {
    const stats = calculateCombatStats(worker.rpg);
    // Use stored active skills, fallback to empty array
    const skills = worker.rpg.activeSkills || [];
    
    return {
        id: worker.id,
        defId: 'WORKER',
        name: worker.name,
        isEnemy: false,
        level: worker.rpg.level,
        maxHp: stats.maxHp,
        // If currentHp is not provided (first enter), use full HP. Otherwise carry over.
        currentHp: currentHp !== undefined ? currentHp : stats.maxHp,
        tp: 50, // Start with 50 TP
        stats: stats,
        ct: 0,
        skills: skills,
        statusEffects: [],
        cooldowns: {}
    };
};

export const createCombatEntityFromMonster = (def: MonsterDef, idSuffix: number, levelOffset: number = 0): CombatEntity => {
    // Scaling Logic: Base + (Level * Growth)
    const level = Math.max(1, def.level + levelOffset);
    // Exponential scaling: 10% stats growth per level
    const scaleMult = Math.pow(1.1, level - 1); 

    // Base Attributes Scaling
    const baseStats: BaseStats = {
        str: Math.floor((def.baseStats.str || 1) * scaleMult),
        vit: Math.floor((def.baseStats.vit || 1) * scaleMult),
        dex: Math.floor((def.baseStats.dex || 1) * scaleMult),
        agi: Math.floor((def.baseStats.agi || 1) * scaleMult),
        int: Math.floor((def.baseStats.int || 1) * scaleMult),
        luk: Math.floor((def.baseStats.luk || 1) * scaleMult),
    };

    // Combat Stats Scaling (Simplified for monsters, pre-calculated)
    const combatStats: CombatStats = {
        hp: 0, // placeholder
        maxHp: Math.floor((def.combatStats.hp || 30) * scaleMult),
        atk: Math.floor((def.combatStats.atk || 5) * scaleMult),
        def: Math.floor((def.combatStats.def || 0) * scaleMult),
        matk: Math.floor((def.combatStats.matk || 0) * scaleMult),
        mdef: Math.floor((def.combatStats.mdef || 0) * scaleMult),
        // Speed grows slower (2% per level) to prevent "infinite turn" scenarios for high level mobs
        spd: Math.floor((def.combatStats.spd || 100) * (1 + (level * 0.02))), 
        critRate: def.combatStats.critRate || 5,
        critDmg: 1.5,
        hitRate: 95,
        dodgeRate: def.combatStats.dodgeRate || 5,
        attributes: baseStats
    };
    combatStats.hp = combatStats.maxHp;

    return {
        id: `${def.id}_${idSuffix}`,
        defId: def.id,
        name: `${def.name}${levelOffset > 0 ? `(Lv.${level})` : ''}`,
        isEnemy: true,
        level: level,
        maxHp: combatStats.maxHp,
        currentHp: combatStats.maxHp,
        tp: 0, // Monsters start with 0 TP but maybe gain fast? Or just cooldowns. Let's give them 50 too.
        stats: combatStats,
        ct: getRandomInt(0, 200), // Random start CT to stagger turns
        skills: def.skills || [],
        statusEffects: [],
        cooldowns: {}
    };
};

// --- 2. Combat Formulas ---

export interface DamageResult {
    value: number;
    isCrit: boolean;
    isHit: boolean;
    type: 'PHYSICAL' | 'MAGICAL';
}

export const calculateHit = (attacker: CombatEntity, defender: CombatEntity): boolean => {
    // Formula: Hit Chance = 95% + (Attacker Hit - Defender Dodge)
    const attackerHitBonus = Math.max(0, attacker.stats.hitRate - 100);
    const effectiveDodge = Math.max(0, defender.stats.dodgeRate - attackerHitBonus);
    
    // Cap hit rate between 5% and 100% (Always 5% chance to miss/hit)
    const finalHitChance = Math.min(100, Math.max(5, 95 - effectiveDodge));
    
    return Math.random() * 100 < finalHitChance;
};

export const calculateDamage = (attacker: CombatEntity, defender: CombatEntity, powerMulti: number = 1.0, type: 'PHYSICAL' | 'MAGICAL' | 'AUTO' = 'AUTO'): DamageResult => {
    // Determine Type
    let isMagic = type === 'MAGICAL';
    if (type === 'AUTO') {
        isMagic = attacker.stats.matk > attacker.stats.atk * 1.2;
    }
    
    let rawDmg = 0;
    
    // Buff Check
    let atkMod = 1.0;
    let defMod = 1.0;
    
    if (attacker.statusEffects.some(e => e.defId === 'ATK_UP')) atkMod = 1.2;
    if (defender.statusEffects.some(e => e.defId === 'DEF_UP')) defMod = 1.2;

    if (isMagic) {
        // Magic penetrates 20% of DEF usually, but here use MDEF
        rawDmg = Math.max(1, (attacker.stats.matk * atkMod) - (defender.stats.mdef * defMod));
    } else {
        rawDmg = Math.max(1, (attacker.stats.atk * atkMod) - (defender.stats.def * defMod));
    }

    // Apply Power
    rawDmg *= powerMulti;

    // Variance +/- 10%
    const variance = 0.9 + Math.random() * 0.2;
    let finalDmg = rawDmg * variance;

    // Crit Check
    const critResist = defender.stats.attributes.luk * 0.2;
    const critChance = Math.max(0, attacker.stats.critRate - critResist);
    const isCrit = Math.random() * 100 < critChance;

    if (isCrit) {
        finalDmg *= attacker.stats.critDmg;
    }

    return {
        value: Math.floor(finalDmg),
        isCrit,
        isHit: true,
        type: isMagic ? 'MAGICAL' : 'PHYSICAL'
    };
};
