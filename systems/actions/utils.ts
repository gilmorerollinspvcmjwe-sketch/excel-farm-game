
import { ResourceState, ItemType, EffectEvent, ToolType, CellData, SeasonalStats } from '../../types';
import { QuestGoalType } from '../../type/quests'; // Import properly
import { EQUIPMENT_DEFS } from '../../data/equipment';
import { createEquipmentInstance } from '../rpg/equipmentSystem';

export interface QuestEvent {
    type: QuestGoalType;
    targetId: string; 
    amount: number;
}

export interface ToolResult {
    newCell: CellData;
    newResources: ResourceState;
    actionLog?: string;
    success: boolean;
    effects?: EffectEvent[];
    statsUpdate?: Partial<SeasonalStats>; 
    questEvents?: QuestEvent[]; 
    extraCells?: CellData[]; // NEW: For updating neighbors (e.g. destroy merge)
}

// Fixed missing RELOCATE and UPGRADE tool types in STAMINA_COSTS
export const STAMINA_COSTS: Record<ToolType, number> = {
    [ToolType.CURSOR]: 0,
    [ToolType.HOE]: 3,
    [ToolType.WATER]: 2,
    [ToolType.SEED]: 2,
    [ToolType.FEED]: 2,
    [ToolType.FERTILIZE]: 2,
    [ToolType.GATHER]: 4,
    [ToolType.INTERACT]: 1,
    [ToolType.HARVEST]: 3,
    [ToolType.DESTROY]: 5,
    [ToolType.BUILD]: 10,
    [ToolType.ZONE]: 0,
    [ToolType.MERGE]: 0,
    [ToolType.RELOCATE]: 10,
    [ToolType.UPGRADE]: 15
};

export const createEffect = (cellId: string, content: string, type: 'RESOURCE' | 'CHAT' | 'EMOJI' = 'RESOURCE'): EffectEvent => ({
    id: `eff-${Date.now()}-${Math.random()}`,
    cellId,
    type,
    content,
    createdAt: Date.now()
});

export const addToInventory = (resources: ResourceState, item: ItemType, amount: number): { success: boolean, newResources: ResourceState } => {
    // --- EQUIPMENT AUTO-INSTANTIATION ---
    // If the item is defined as equipment, create instances immediately instead of stacking.
    if (EQUIPMENT_DEFS[item]) {
        // Hard limit for equipment vault to prevent bloat (50 items)
        if (resources.equipment.length + amount > 50) {
             return { success: false, newResources: resources };
        }
        
        const newEquipment = [...resources.equipment];
        for(let i=0; i<amount; i++) {
            const inst = createEquipmentInstance(item);
            if (inst) newEquipment.push(inst);
        }
        
        return {
            success: true,
            newResources: {
                ...resources,
                equipment: newEquipment
            }
        };
    }

    // --- STANDARD STACKABLE ITEMS ---
    const currentUsed = resources.storageUsed;
    if (currentUsed + amount > resources.storageCapacity) {
        return { success: false, newResources: resources };
    }
    
    let newWood = resources.wood;
    if (item === 'WOOD') {
        newWood += amount;
    }

    const newInventory = { ...resources.inventory };
    newInventory[item] = (newInventory[item] || 0) + amount;
    
    return {
        success: true,
        newResources: {
            ...resources,
            wood: newWood,
            inventory: newInventory,
            storageUsed: currentUsed + amount
        }
    };
};

export const consumeFromInventory = (resources: ResourceState, item: ItemType, amount: number): { success: boolean, newResources: ResourceState } => {
    const currentCount = resources.inventory[item] || 0;
    if (currentCount < amount) return { success: false, newResources: resources };

    const newInventory = { ...resources.inventory };
    newInventory[item] = currentCount - amount;
    if (newInventory[item] === 0) delete newInventory[item];

    return {
        success: true,
        newResources: {
            ...resources,
            inventory: newInventory,
            storageUsed: resources.storageUsed - amount
        }
    };
};

export const deductStamina = (res: ResourceState, cost: number): ResourceState => {
    return { ...res, stamina: res.stamina - cost };
};

export const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
