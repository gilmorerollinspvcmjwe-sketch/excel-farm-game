
import { GameState, ItemType } from '../../types';
import { RECIPES } from '../../data/recipes';
import { ITEMS } from '../../data/items';
import { EQUIPMENT_DEFS } from '../../data/equipment';
import { consumeFromInventory } from '../actions/utils';
import { createEquipmentInstance } from './equipmentSystem';

export interface EquipmentCraftResult {
    success: boolean;
    newState: GameState;
    message: string;
}

export const craftEquipment = (state: GameState, recipeId: string): EquipmentCraftResult => {
    const recipe = RECIPES[recipeId];
    if (!recipe) return { success: false, newState: state, message: "配方不存在。" };

    // 1. Check Ingredients
    for (const input of recipe.inputs) {
        const stock = state.resources.inventory[input.item] || 0;
        if (stock < input.count) {
            return { success: false, newState: state, message: `材料不足: ${ITEMS[input.item].name}` };
        }
    }

    // 2. Consume
    let newResources = { ...state.resources };
    for (const input of recipe.inputs) {
        const res = consumeFromInventory(newResources, input.item, input.count);
        if (res.success) {
            newResources = res.newResources;
        } else {
            return { success: false, newState: state, message: "扣除材料失败。" };
        }
    }

    // 3. Generate Equipment
    // Map Recipe Output (e.g. SLIME_SWORD) to EquipmentDef ID
    // Our recipes use `outputItemId` which matches EquipmentDef ID for equipment recipes
    const equipId = recipe.outputItemId;
    if (!EQUIPMENT_DEFS[equipId]) {
        return { success: false, newState: state, message: "装备定义错误。" };
    }

    const newEquip = createEquipmentInstance(equipId);
    if (!newEquip) {
        return { success: false, newState: state, message: "生成装备失败。" };
    }

    // 4. Add to Vault
    newResources.equipment = [...newResources.equipment, newEquip];

    return {
        success: true,
        newState: { ...state, resources: newResources },
        message: `打造成功: ${EQUIPMENT_DEFS[equipId].name}！`
    };
};
