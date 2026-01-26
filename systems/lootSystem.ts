
import { GameState, ItemType, ItemCategory, LootEntry } from '../types';
import { ITEMS } from '../data/items';
import { addToInventory, consumeFromInventory } from './actions/utils';

// 当前运行时的掉落规则存储，初始值为原有的本地逻辑（Fallback）
let CURRENT_LOOT_TABLES: Record<string, LootEntry[]> = {
    [ItemType.SLIME_KING_BOX]: [
        { itemId: ItemType.BLUEPRINT_SLIME_GEAR, min: 1, max: 1, chance: 0.8 },
        { itemId: ItemType.SLIME_GEL, min: 10, max: 20, chance: 1.0 },
        { itemId: 'LUCKY_COIN', min: 1, max: 1, chance: 0.05 },
        { itemId: 'RANDOM_SKILL_BOOK', min: 1, max: 1, chance: 0.4 },
        { itemId: ItemType.IRON_ORE, min: 5, max: 10, chance: 0.5 },
        { itemId: 'GOLD', min: 100, max: 300, chance: 1.0 } 
    ],
    [ItemType.SLIME_PLAINS_COMPLETION_BOX]: [
        { itemId: ItemType.SLIME_GEL, min: 3, max: 6, chance: 1.0 },
        { itemId: 'GOLD', min: 30, max: 80, chance: 1.0 },
        { itemId: ItemType.WHEAT_SEED, min: 1, max: 2, chance: 0.3 },
        { itemId: ItemType.CORN_SEED, min: 1, max: 1, chance: 0.2 },
        { itemId: ItemType.CARROT_SEED, min: 1, max: 1, chance: 0.2 },
        { itemId: ItemType.IRON_ORE, min: 1, max: 2, chance: 0.3 },
        { itemId: 'RANDOM_SKILL_BOOK', min: 1, max: 1, chance: 0.05 },
        { itemId: ItemType.BLUEPRINT_SLIME_GEAR, min: 1, max: 1, chance: 0.02 }
    ]
};

/**
 * 从数据库配置同步掉落表
 * @param newTables 数据库解析出的新掉落规则
 */
export const overrideLootTables = (newTables: Record<string, LootEntry[]>) => {
    // 采用合并模式：数据库中定义的规则优先，未定义的保留本地规则
    CURRENT_LOOT_TABLES = { ...CURRENT_LOOT_TABLES, ...newTables };
    console.log("Loot tables synchronized from database.");
};

export const openLootBox = (state: GameState, boxItemId: string): { newState: GameState, success: boolean, message: string, rewards: string[] } => {
    // 始终从 CURRENT_LOOT_TABLES 读取，确保如果是数据库同步后的就是数据库规则
    const table = CURRENT_LOOT_TABLES[boxItemId];
    if (!table) return { newState: state, success: false, message: "该物品无法打开。", rewards: [] };

    const consumeRes = consumeFromInventory(state.resources, boxItemId, 1);
    if (!consumeRes.success) return { newState: state, success: false, message: "物品不足。", rewards: [] };

    let newResources = consumeRes.newResources;
    const rewardsLog: string[] = [];
    const skillBookPool = Object.keys(ITEMS).filter(key => ITEMS[key].category === ItemCategory.LEARNING);

    table.forEach(entry => {
        if (Math.random() <= entry.chance) {
            let finalItemId = entry.itemId;
            const amount = Math.floor(Math.random() * (entry.max - entry.min + 1)) + entry.min;
            
            if (finalItemId === 'RANDOM_SKILL_BOOK') {
                if (skillBookPool.length > 0) {
                    finalItemId = skillBookPool[Math.floor(Math.random() * skillBookPool.length)];
                } else {
                    return; 
                }
            }

            if (finalItemId === 'GOLD') {
                newResources.gold += amount;
                rewardsLog.push(`金币 x${amount}`);
            } else {
                const addRes = addToInventory(newResources, finalItemId as any, amount);
                if (addRes.success) {
                    newResources = addRes.newResources;
                    rewardsLog.push(`${ITEMS[finalItemId]?.name || finalItemId} x${amount}`);
                } else {
                    rewardsLog.push(`${ITEMS[finalItemId]?.name || finalItemId} (仓库满)`);
                }
            }
        }
    });

    if (rewardsLog.length === 0) rewardsLog.push("什么也没有...");

    return {
        newState: { ...state, resources: newResources },
        success: true,
        message: "打开了宝箱！",
        rewards: rewardsLog
    };
};
