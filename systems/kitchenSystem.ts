
import { ResourceState, ItemType } from '../types';
import { RECIPES } from '../data/recipes';
import { ITEMS } from '../data/items';
import { EQUIPMENT_DEFS } from '../data/equipment';
import { addToInventory, consumeFromInventory } from './actions/utils';

export interface CraftingResult {
    success: boolean;
    newResources: ResourceState;
    message: string;
    producedItem?: ItemType;
}

export const canCraftRecipe = (recipeId: string, resources: ResourceState): { allowed: boolean; missing: string[] } => {
    const recipe = RECIPES[recipeId];
    if (!recipe) return { allowed: false, missing: ["未知配方"] };

    const missing: string[] = [];
    
    // Check Inputs
    for (const input of recipe.inputs) {
        const currentCount = resources.inventory[input.item] || 0;
        if (currentCount < input.count) {
            missing.push(`${ITEMS[input.item].name} (${currentCount}/${input.count})`);
        }
    }

    // Check Output Storage
    // FIX: Distinguish between Equipment (Vault) and Generic Items (Storage)
    const isEquipment = !!EQUIPMENT_DEFS[recipe.outputItemId];
    
    if (isEquipment) {
        // Check Equipment Vault Capacity (Hardcoded 50 for now, same as reducer limit)
        if (resources.equipment.length >= 50) {
            missing.push("装备库已满 (50/50)");
        }
    } else {
        // Check General Storage
        if (resources.storageUsed + 1 > resources.storageCapacity) {
            missing.push("仓库已满");
        }
    }

    return { allowed: missing.length === 0, missing };
};

export const craftRecipe = (recipeId: string, resources: ResourceState): CraftingResult => {
    const check = canCraftRecipe(recipeId, resources);
    if (!check.allowed) {
        return { 
            success: false, 
            newResources: resources, 
            message: `制作失败: ${check.missing.join(', ')}` 
        };
    }

    const recipe = RECIPES[recipeId];
    let currentRes = { ...resources };

    // 1. Consume Ingredients
    for (const input of recipe.inputs) {
        const consumeRes = consumeFromInventory(currentRes, input.item, input.count);
        if (consumeRes.success) {
            currentRes = consumeRes.newResources;
        } else {
            return { success: false, newResources: resources, message: "库存同步错误" };
        }
    }

    // 2. Add Output
    const outputItemName = ITEMS[recipe.outputItemId]?.name || "未知料理";
    const addRes = addToInventory(currentRes, recipe.outputItemId, 1);
    
    if (addRes.success) {
        return {
            success: true,
            newResources: addRes.newResources,
            message: `烹饪成功：${outputItemName}`,
            producedItem: recipe.outputItemId
        };
    } else {
        return { success: false, newResources: resources, message: "仓库已满" };
    }
};
