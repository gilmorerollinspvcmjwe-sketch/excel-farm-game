
import { ExpeditionStatus, ItemType } from './enums';

export interface BaseStats {
    str: number; // Strength - Physical Dmg
    vit: number; // Vitality - HP/Def
    dex: number; // Dexterity - Hit/Crit
    agi: number; // Agility - Speed/Dodge
    int: number; // Intelligence - Magic/Skill
    luk: number; // Luck - Drops/Crit Resist
}

export interface EquipmentAffix {
    id: string; 
    effect: string; 
    value: number; 
}

export interface CombatStats {
    hp: number;
    maxHp: number;
    atk: number;
    def: number;
    matk: number;
    mdef: number;
    spd: number;
    critRate: number; // 0-100
    critDmg: number; // Multiplier (e.g. 1.5)
    hitRate: number; // 0-100
    dodgeRate: number; // 0-100
    
    // Final aggregated attributes (Base + Job + Equip)
    attributes: BaseStats; 
}

export interface EquipmentDef {
    id: string;
    name: string;
    type: 'WEAPON' | 'ARMOR' | 'ACCESSORY';
    slot: 'MAIN_HAND' | 'OFF_HAND' | 'HEAD' | 'BODY' | 'ACC';
    rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
    baseStats: Partial<CombatStats>; // Direct combat stats (ATK, DEF)
    bonusStats?: Partial<BaseStats>; // Attribute bonuses (STR, VIT)
    efficiency?: number; // Tool Efficiency (e.g., 1.2 for 20% bonus)
    warmth?: number; // NEW: Environmental Protection
    iconName?: string;
    description?: string;
    cost: number;
}

export interface EquipmentInstance {
    uid: string;
    defId: string;
    rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
    level: number;
    durability: number;
    maxDurability: number;
    baseStats: Partial<CombatStats>; // Copied from Def + RNG
    bonusStats: Partial<BaseStats>;  // Copied from Def + RNG
    efficiency?: number; // Instance specific efficiency
    warmth?: number; // Instance specific warmth
    affixes: EquipmentAffix[];
}

export interface WorkerEquipment {
    mainHand: EquipmentInstance | null;
    offHand: EquipmentInstance | null;
    head: EquipmentInstance | null;
    body: EquipmentInstance | null;
    accessory1: EquipmentInstance | null;
    accessory2: EquipmentInstance | null;
}

export interface WorkerRPGData {
    level: number;
    exp: number;
    pendingPoints: number; // NEW: Unassigned attribute points
    jobId: string; // e.g. "NOVICE"
    baseStats: BaseStats; // Naked stats
    equipment: WorkerEquipment;
    activeSkills: string[];
    passiveSkills: string[];
}

// --- SKILLS & EFFECTS (NEW) ---

export type SkillTarget = 'SINGLE_ENEMY' | 'ALL_ENEMY' | 'SELF' | 'SINGLE_ALLY' | 'ALL_ALLY' | 'LOWEST_HP_ALLY';
export type SkillType = 'PHYSICAL' | 'MAGICAL' | 'HEAL' | 'BUFF' | 'DEBUFF';

export interface SkillDef {
    id: string;
    name: string;
    description: string;
    type: SkillType;
    cost: number; // TP Cost
    power: number; // Multiplier (e.g., 1.5 for 150% dmg)
    target: SkillTarget;
    cooldown?: number; // Turns
    statusEffect?: {
        id: string;
        chance: number; // 0-1
        duration: number;
    };
    iconName?: string;
}

export interface StatusEffectDef {
    id: string;
    name: string;
    description: string;
    type: 'BUFF' | 'DEBUFF' | 'CONTROL'; // CONTROL = Stun, Sleep
    // Effects per turn or on stat calc
    isDot?: boolean; // Damage over time
    dotPower?: number; // % of Max HP or fixed
    statMod?: Partial<CombatStats>; // Temporary stat changes
    skipTurn?: boolean;
}

export interface AppliedStatus {
    defId: string;
    duration: number; // Turns remaining
    sourceId: string;
}

// --- NEW MONSTER & DUNGEON TYPES ---

export type MonsterType = 'BUG' | 'OBSTACLE' | 'MANAGER' | 'BOSS';

export interface MonsterDef {
    id: string;
    name: string;
    type: MonsterType;
    level: number;
    baseStats: Partial<BaseStats>;
    combatStats: Partial<CombatStats>; // Flat bonuses
    skills: string[]; // Skill IDs
    description: string;
    xpReward: number;
    lootTable: {
        itemId: string;
        chance: number; // 0-1.0
        min: number;
        max: number;
    }[];
    imageUrl?: string;
}

// Runtime Instance of a Monster
export interface CombatEntity {
    id: string; // Instance ID
    defId: string;
    name: string;
    isEnemy: boolean;
    level: number;
    currentHp: number;
    maxHp: number;
    tp: number; // Tech Points (0-100)
    stats: CombatStats;
    ct: number; // Charge Time (0-1000) for turn order
    skills: string[]; // NEW: Available active skills
    statusEffects: AppliedStatus[]; // NEW: Active buffs/debuffs
    cooldowns: Record<string, number>; // NEW: Skill CD tracking
}

export type DungeonNodeType = 'COMBAT' | 'ELITE' | 'BOSS' | 'RESOURCE' | 'EVENT' | 'REST';

export interface DungeonNodeDef {
    id: string;
    type: DungeonNodeType;
    name: string;
    description?: string;
    enemies?: { mobId: string, count: number, levelOffset?: number }[];
    lootTableId?: string;
}

export type DungeonDifficulty = 'NORMAL' | 'HARD' | 'HELL';

export interface DungeonDef {
    id: string;
    name: string;
    description: string;
    theme: 'TECH' | 'NATURE' | 'OFFICE';
    recommendedLevel: number;
    minTeamSize: number;
    maxTeamSize: number;
    cost: {
        stamina: number;
        gold: number;
        items?: { id: ItemType, count: number }[];
    };
    stages: DungeonNodeDef[]; // Static definition (fallback)
    enemyPool?: { mobId: string, weight: number, minDifficulty: DungeonDifficulty }[]; // NEW: For dynamic gen
    bossPool?: { mobId: string, weight: number }[]; // NEW
    rewardsPreview: string[]; // List of item IDs
}

export interface CombatLog {
    tick: number; // Order index
    day: number; // NEW: Which day of expedition
    stageIndex?: number; 
    message: string;
    type: 'ATTACK' | 'SKILL' | 'DAMAGE' | 'HEAL' | 'DEATH' | 'LOOT' | 'SYSTEM' | 'BUFF' | 'DEBUFF';
    sourceName?: string;
    targetName?: string;
    value?: number;
    isCrit?: boolean;
    sourceId?: string; // NEW: For visual identification
    targetId?: string; // NEW: For visual identification
}

// Active Expedition State
export interface Expedition {
    id: string;
    dungeonId: string;
    difficulty: DungeonDifficulty; // NEW
    startTime: number; // Game Day
    duration: number; // Estimated days (from config, used for pacing)
    
    workerIds: string[]; // Who is in
    loadout?: { itemId: string, count: number }[]; // NEW: Items brought into dungeon
    
    // Runtime State
    currentStageIndex: number;
    currentNodeProgress: number; // 0-100% of current node
    
    // Team Snapshot (Health persistence)
    // Map WorkerID -> CurrentHP. If 0, they are "KO" for this run.
    workerHealth: Record<string, number>; 
    
    // Generated Stages for this run
    dynamicStages: DungeonNodeDef[]; // NEW

    lootBag: { itemId: string, count: number }[];
    logs: CombatLog[];
    
    status: ExpeditionStatus;
    resultSummary?: string;
}
