
import { EquipmentDef } from '../types';

export const EQUIPMENT_DEFS: Record<string, EquipmentDef> = {
    // --- WEAPONS ---
    'RUSTY_SWORD': {
        id: 'RUSTY_SWORD',
        name: '生锈的铁剑',
        type: 'WEAPON',
        slot: 'MAIN_HAND',
        rarity: 'COMMON',
        baseStats: { atk: 5 },
        bonusStats: { str: 1 },
        description: '一把老旧的剑，勉强能砍东西。',
        iconName: 'Sword',
        cost: 50
    },
    'SLIME_SWORD': {
        id: 'SLIME_SWORD',
        name: '史莱姆粘液剑',
        type: 'WEAPON',
        slot: 'MAIN_HAND',
        rarity: 'UNCOMMON',
        baseStats: { atk: 8, hitRate: 105 },
        bonusStats: { dex: 2 },
        description: '用凝固的粘液制成，虽然软但韧性极佳。',
        iconName: 'Sword',
        cost: 200
    },
    'POISON_DAGGER': {
        id: 'POISON_DAGGER',
        name: '剧毒匕首',
        type: 'WEAPON',
        slot: 'MAIN_HAND',
        rarity: 'RARE',
        baseStats: { atk: 12, critRate: 10 },
        bonusStats: { agi: 3 },
        description: '涂抹了毒液史莱姆毒素的匕首。',
        iconName: 'Sword',
        cost: 500
    },
    'WOODEN_STAFF': {
        id: 'WOODEN_STAFF',
        name: '枯木法杖',
        type: 'WEAPON',
        slot: 'MAIN_HAND',
        rarity: 'COMMON',
        baseStats: { matk: 4, atk: 1 },
        bonusStats: { int: 2 },
        description: '散发着微弱的魔力。',
        iconName: 'Wand',
        cost: 50
    },
    'IRON_DAGGER': {
        id: 'IRON_DAGGER',
        name: '精铁匕首',
        type: 'WEAPON',
        slot: 'MAIN_HAND',
        rarity: 'UNCOMMON',
        baseStats: { atk: 8, spd: 2 },
        bonusStats: { agi: 3 },
        description: '轻便且锋利。',
        iconName: 'Sword',
        cost: 150
    },
    'FARM_SCYTHE': {
        id: 'FARM_SCYTHE',
        name: '战斗镰刀',
        type: 'WEAPON',
        slot: 'MAIN_HAND',
        rarity: 'UNCOMMON',
        baseStats: { atk: 10 },
        bonusStats: { str: 2, dex: 1 },
        description: '既能收割庄稼，也能收割敌人。',
        iconName: 'Axe',
        cost: 200
    },

    // --- OFF-HAND ---
    'WOODEN_SHIELD': {
        id: 'WOODEN_SHIELD',
        name: '木锅盖',
        type: 'ARMOR',
        slot: 'OFF_HAND',
        rarity: 'COMMON',
        baseStats: { def: 3 },
        description: '甚至还能闻到饭菜香。',
        iconName: 'Shield',
        cost: 40
    },
    'SLIME_SHIELD': {
        id: 'SLIME_SHIELD',
        name: '凝胶圆盾',
        type: 'ARMOR',
        slot: 'OFF_HAND',
        rarity: 'UNCOMMON',
        baseStats: { def: 6, hp: 20 },
        description: '具有弹性的盾牌，能吸收冲击。',
        iconName: 'Shield',
        cost: 180
    },
    'OLD_TOME': {
        id: 'OLD_TOME',
        name: '泛黄的笔记',
        type: 'ARMOR',
        slot: 'OFF_HAND',
        rarity: 'COMMON',
        baseStats: { mdef: 2 },
        bonusStats: { int: 1 },
        description: '记录了一些基础咒语。',
        iconName: 'Book',
        cost: 40
    },

    // --- HEAD ---
    'STRAW_HAT': {
        id: 'STRAW_HAT',
        name: '草帽',
        type: 'ARMOR',
        slot: 'HEAD',
        rarity: 'COMMON',
        baseStats: { def: 1, hp: 5 },
        description: '遮阳挡雨，农夫标配。',
        iconName: 'Sun', 
        cost: 30
    },
    'LEATHER_CAP': {
        id: 'LEATHER_CAP',
        name: '皮帽',
        type: 'ARMOR',
        slot: 'HEAD',
        rarity: 'COMMON',
        baseStats: { def: 2, hp: 10 },
        description: '提供基本的头部防护。',
        iconName: 'HardHat',
        cost: 60
    },
    'SLIME_HELMET': {
        id: 'SLIME_HELMET',
        name: '果冻头盔',
        type: 'ARMOR',
        slot: 'HEAD',
        rarity: 'UNCOMMON',
        baseStats: { def: 4, hp: 30 },
        description: '戴在头上凉凉的。',
        iconName: 'Smile',
        cost: 120
    },

    // --- BODY ---
    'CLOTH_TUNIC': {
        id: 'CLOTH_TUNIC',
        name: '亚麻长袍',
        type: 'ARMOR',
        slot: 'BODY',
        rarity: 'COMMON',
        baseStats: { def: 2, mdef: 2 },
        description: '舒适透气，防御力聊胜于无。',
        iconName: 'Shirt',
        cost: 50
    },
    'LEATHER_ARMOR': {
        id: 'LEATHER_ARMOR',
        name: '硬皮甲',
        type: 'ARMOR',
        slot: 'BODY',
        rarity: 'UNCOMMON',
        baseStats: { def: 8, hp: 20 },
        bonusStats: { agi: 1 },
        description: '轻便灵活的护甲。',
        iconName: 'ShieldCheck',
        cost: 200
    },
    'SLIME_ARMOR': {
        id: 'SLIME_ARMOR',
        name: '史莱姆战甲',
        type: 'ARMOR',
        slot: 'BODY',
        rarity: 'UNCOMMON',
        baseStats: { def: 10, hp: 50 },
        bonusStats: { vit: 2 },
        description: '用硬化粘液编织的护甲，防御力不俗。',
        iconName: 'ShieldCheck',
        cost: 300
    },

    // --- ACCESSORIES ---
    'LUCKY_COIN': {
        id: 'LUCKY_COIN',
        name: '幸运硬币',
        type: 'ACCESSORY',
        slot: 'ACC',
        rarity: 'RARE',
        baseStats: {},
        bonusStats: { luk: 5 },
        description: '正面朝上，今天运势不错。',
        iconName: 'Coins',
        cost: 500
    },
    'WORK_GLOVES': {
        id: 'WORK_GLOVES',
        name: '劳保手套',
        type: 'ACCESSORY',
        slot: 'ACC',
        rarity: 'COMMON',
        baseStats: { def: 1 },
        bonusStats: { str: 1 },
        description: '防止磨出水泡。',
        iconName: 'Hand',
        cost: 50
    }
};
