
import { ResourceState, ItemType } from '../types';
import { RECIPES } from '../data/recipes';
import { ITEMS } from '../data/items';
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
    // Recipe output is 1 unit usually, but check capacity
    if (resources.storageUsed + 1 > resources.storageCapacity) {
        missing.push("仓库已满");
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
            // Should not happen if check passed, but safety fallback
            return { success: false, newResources: resources, message: "库存同步错误" };
        }
    }

    // 2. Add Output
    // Check if output item exists in ITEMS registry, if not, we rely on registerRecipe having added a placeholder or dynamic handling
    // For now assume ITEMS has it or we handle it gracefully?
    // In Step 1 we mapped recipes but maybe didn't strictly add to ITEMS if Supabase didn't have them. 
    // Let's assume they exist.
    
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
