
import { GameState, ItemType } from '../types';
import { ITEMS } from '../data/items';
import { addToInventory, consumeFromInventory } from './actions/utils';

interface LootEntry {
    itemId: string;
    min: number;
    max: number;
    chance: number; // 0-1
}

const LOOT_TABLES: Record<string, LootEntry[]> = {
    [ItemType.SLIME_KING_BOX]: [
        { itemId: ItemType.BLUEPRINT_SLIME_GEAR, min: 1, max: 1, chance: 0.8 },
        { itemId: ItemType.SLIME_GEL, min: 10, max: 20, chance: 1.0 },
        { itemId: 'LUCKY_COIN', min: 1, max: 1, chance: 0.05 },
        { itemId: ItemType.SKILL_BOOK_HEAL, min: 1, max: 1, chance: 0.3 }, 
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
        { itemId: ItemType.BLUEPRINT_SLIME_GEAR, min: 1, max: 1, chance: 0.02 }, // 极低概率
        { itemId: ItemType.SKILL_BOOK_HEAL, min: 1, max: 1, chance: 0.03 } // 极低概率
    ]
};

export const openLootBox = (state: GameState, boxItemId: string): { newState: GameState, success: boolean, message: string, rewards: string[] } => {
    const table = LOOT_TABLES[boxItemId];
    if (!table) return { newState: state, success: false, message: "该物品无法打开。", rewards: [] };

    // Consume Box
    const consumeRes = consumeFromInventory(state.resources, boxItemId, 1);
    if (!consumeRes.success) return { newState: state, success: false, message: "物品不足。", rewards: [] };

    let newResources = consumeRes.newResources;
    const rewardsLog: string[] = [];

    // Process Drops
    table.forEach(entry => {
        if (Math.random() <= entry.chance) {
            const amount = Math.floor(Math.random() * (entry.max - entry.min + 1)) + entry.min;
            
            if (entry.itemId === 'GOLD') { // Mock ID for direct gold
                newResources.gold += amount;
                rewardsLog.push(`金币 x${amount}`);
            } else {
                const addRes = addToInventory(newResources, entry.itemId as any, amount);
                if (addRes.success) {
                    newResources = addRes.newResources;
                    rewardsLog.push(`${ITEMS[entry.itemId]?.name || entry.itemId} x${amount}`);
                } else {
                    rewardsLog.push(`${ITEMS[entry.itemId]?.name || entry.itemId} (仓库满)`);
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
