
import { MonsterDef, ItemType } from '../types';

export const MONSTERS: Record<string, MonsterDef> = {
    // --- SLIME PLAINS ---
    // Common
    'SLIME_TINY': {
        id: 'SLIME_TINY',
        name: '小小史莱姆',
        type: 'BUG',
        level: 1,
        baseStats: { vit: 2, dex: 3, agi: 3 },
        combatStats: { hp: 30, atk: 5, def: 0, spd: 90 },
        skills: [],
        description: '最小最弱的史莱姆，新手练习对象。',
        xpReward: 5,
        lootTable: [
            { itemId: ItemType.SLIME_GEL, chance: 1.0, min: 1, max: 1 },
            { itemId: ItemType.WOOD, chance: 0.3, min: 1, max: 1 }
        ]
    },
    'SLIME_WIND': {
        id: 'SLIME_WIND',
        name: '风史莱姆',
        type: 'BUG',
        level: 2,
        baseStats: { agi: 8, dex: 5 },
        combatStats: { hp: 50, atk: 8, def: 1, spd: 120, dodgeRate: 15 },
        skills: ['DOUBLE_STRIKE'],
        description: '随风飘浮，动作敏捷。',
        xpReward: 10,
        lootTable: [
            { itemId: ItemType.SLIME_GEL, chance: 1.0, min: 1, max: 1 },
            { itemId: ItemType.WHEAT_SEED, chance: 0.4, min: 1, max: 1 }
        ]
    },
    'SLIME_WATER': {
        id: 'SLIME_WATER',
        name: '水史莱姆',
        type: 'BUG',
        level: 2,
        baseStats: { vit: 5, int: 3 },
        combatStats: { hp: 60, atk: 6, def: 2, spd: 95 },
        skills: ['HEAL_SMALL'], // Assuming we add self heal later, using placeholder
        description: '身体由纯净水构成。',
        xpReward: 10,
        lootTable: [
            { itemId: ItemType.SLIME_GEL, chance: 1.0, min: 1, max: 1 },
            { itemId: ItemType.WATER, chance: 0.5, min: 1, max: 1 }
        ]
    },
    'SLIME_JELLY': {
        id: 'SLIME_JELLY',
        name: '果冻史莱姆',
        type: 'BUG',
        level: 3,
        baseStats: { vit: 8 },
        combatStats: { hp: 80, atk: 5, def: 3, spd: 80 },
        skills: [],
        description: '看起来很好吃，但实际上是工业废料。',
        xpReward: 12,
        lootTable: [
            { itemId: ItemType.SLIME_GEL, chance: 1.0, min: 2, max: 2 }
        ]
    },
    'SLIME_ANGRY': {
        id: 'SLIME_ANGRY',
        name: '生气史莱姆',
        type: 'BUG',
        level: 3,
        baseStats: { str: 6, dex: 4 },
        combatStats: { hp: 50, atk: 12, def: 1, spd: 105 },
        skills: ['DOUBLE_STRIKE'],
        description: '它看起来心情很差，离它远点。',
        xpReward: 15,
        lootTable: [
            { itemId: ItemType.SLIME_GEL, chance: 1.0, min: 1, max: 1 },
            { itemId: ItemType.FIBER, chance: 0.4, min: 1, max: 1 }
        ]
    },
    
    // Elite
    'SLIME_ROCK': {
        id: 'SLIME_ROCK',
        name: '岩石史莱姆',
        type: 'OBSTACLE',
        level: 5,
        baseStats: { vit: 12, str: 8 },
        combatStats: { hp: 150, atk: 10, def: 15, spd: 70 },
        skills: ['HARDEN'],
        description: '外壳坚硬如铁，普通的攻击难以奏效。',
        xpReward: 40,
        lootTable: [
            { itemId: ItemType.SLIME_GEL, chance: 1.0, min: 2, max: 2 },
            { itemId: ItemType.STONE, chance: 0.8, min: 1, max: 2 },
            { itemId: ItemType.IRON_ORE, chance: 0.3, min: 1, max: 1 },
            { itemId: ItemType.COAL, chance: 0.3, min: 1, max: 1 },
            { itemId: ItemType.COPPER_ORE, chance: 0.3, min: 1, max: 1 }
        ]
    },
    'SLIME_FIRE': {
        id: 'SLIME_FIRE',
        name: '火焰史莱姆',
        type: 'BUG',
        level: 5,
        baseStats: { int: 10, dex: 8 },
        combatStats: { hp: 90, atk: 15, matk: 10, def: 2, spd: 110 },
        skills: ['DOUBLE_STRIKE'], // Placeholder
        description: '燃烧着的史莱姆，靠近会被灼伤。',
        xpReward: 45,
        lootTable: [
            { itemId: ItemType.SLIME_GEL, chance: 1.0, min: 2, max: 2 },
            { itemId: ItemType.WHEAT_SEED, chance: 0.3, min: 1, max: 2 },
            { itemId: ItemType.CARROT_SEED, chance: 0.3, min: 1, max: 1 },
            { itemId: ItemType.CORN_SEED, chance: 0.3, min: 1, max: 1 }
        ]
    },
    'SLIME_POISON': {
        id: 'SLIME_POISON',
        name: '毒液史莱姆',
        type: 'BUG',
        level: 5,
        baseStats: { vit: 10, int: 8 },
        combatStats: { hp: 120, atk: 10, def: 5, spd: 100 },
        skills: ['POISON_SPIT'],
        description: '浑身散发着紫色的毒气。',
        xpReward: 50,
        lootTable: [
            { itemId: ItemType.SLIME_GEL, chance: 1.0, min: 2, max: 2 },
            { itemId: ItemType.POISON_SAC, chance: 0.5, min: 1, max: 1 }
        ]
    },

    // Boss
    'BOSS_SLIME_RAINBOW': {
        id: 'BOSS_SLIME_RAINBOW',
        name: '彩虹史莱姆王',
        type: 'BOSS',
        level: 8,
        baseStats: { str: 15, vit: 20, int: 10, dex: 10, agi: 10, luk: 10 },
        combatStats: { hp: 500, atk: 25, def: 10, mdef: 10, spd: 90 },
        skills: ['KINGS_STOMP', 'HARDEN'], 
        description: '史莱姆平原的霸主，闪耀着五彩光芒。',
        xpReward: 200,
        lootTable: [
            { itemId: ItemType.SLIME_GEL, chance: 1.0, min: 8, max: 12 },
            { itemId: ItemType.SLIME_KING_BOX, chance: 1.0, min: 1, max: 1 }
        ]
    },

    // --- OLD SERVER (Keep existing) ---
    'BUG_SLIME': {
        id: 'BUG_SLIME',
        name: '野生 Bug',
        type: 'BUG',
        level: 1,
        baseStats: { vit: 3, dex: 5, agi: 5 },
        combatStats: { hp: 30, atk: 5, def: 0, spd: 100 },
        skills: [],
        description: '系统中最常见的低级错误，看起来黏糊糊的。',
        xpReward: 10,
        lootTable: [
            { itemId: ItemType.MANURE, chance: 0.5, min: 1, max: 1 }
        ]
    },
    'ZOMBIE_PROCESS': {
        id: 'ZOMBIE_PROCESS',
        name: '僵尸进程',
        type: 'OBSTACLE',
        level: 2,
        baseStats: { vit: 8, str: 4, agi: 1 },
        combatStats: { hp: 60, atk: 8, def: 5, spd: 80 },
        skills: [],
        description: '应该早就被杀死的进程，依然在占用资源。',
        xpReward: 20,
        lootTable: [
            { itemId: ItemType.IRON_ORE, chance: 0.3, min: 1, max: 2 }
        ]
    },
    'DATA_GHOST': {
        id: 'DATA_GHOST',
        name: '数据幽灵',
        type: 'BUG',
        level: 3,
        baseStats: { int: 8, luk: 5 },
        combatStats: { hp: 40, matk: 12, mdef: 10, spd: 110, dodgeRate: 20 },
        skills: [],
        description: '偶尔出现的乱码，难以捕捉。',
        xpReward: 30,
        lootTable: [
            { itemId: ItemType.COAL, chance: 0.4, min: 1, max: 3 }
        ]
    }
};

export const overrideMonsters = (newMonsters: Record<string, MonsterDef>) => {
    Object.assign(MONSTERS, newMonsters);
};
