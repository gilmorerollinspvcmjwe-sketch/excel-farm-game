
import { EquipmentInstance, EquipmentDef, WorkerData, WorkerEquipment } from '../../types';
import { EQUIPMENT_DEFS } from '../../data/equipment';
import { ResourceState } from '../../types';

export const createEquipmentInstance = (defId: string): EquipmentInstance | null => {
    const def = EQUIPMENT_DEFS[defId];
    if (!def) return null;

    return {
        uid: `EQ-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        defId: def.id,
        rarity: def.rarity,
        level: 1,
        durability: 100,
        maxDurability: 100,
        baseStats: { ...def.baseStats },
        bonusStats: { ...def.bonusStats },
        efficiency: def.efficiency,
        warmth: def.warmth,
        affixes: [] // Future: Generate random affixes based on rarity
    };
};

export const equipItem = (
    resources: ResourceState, 
    worker: WorkerData, 
    equipmentUid: string, 
    slot: keyof WorkerEquipment
): { success: boolean; newResources: ResourceState; newWorker: WorkerData; message: string } => {
    
    // 1. Find item in Vault
    const itemIndex = resources.equipment.findIndex(e => e.uid === equipmentUid);
    if (itemIndex === -1) {
        return { success: false, newResources: resources, newWorker: worker, message: "物品不存在于库存中。" };
    }
    const item = resources.equipment[itemIndex];
    const def = EQUIPMENT_DEFS[item.defId];

    // 2. Validate Slot
    let validSlot = false;
    if (slot === 'mainHand' && def.slot === 'MAIN_HAND') validSlot = true;
    if (slot === 'offHand' && def.slot === 'OFF_HAND') validSlot = true;
    if (slot === 'head' && def.slot === 'HEAD') validSlot = true;
    if (slot === 'body' && def.slot === 'BODY') validSlot = true;
    if ((slot === 'accessory1' || slot === 'accessory2') && def.slot === 'ACC') validSlot = true;

    if (!validSlot) {
        return { success: false, newResources: resources, newWorker: worker, message: "该物品无法装备到此槽位。" };
    }

    // 3. Swap logic
    const newEquipment = { ...worker.rpg.equipment };
    const oldItem = newEquipment[slot];
    
    // Remove from vault
    const newVault = [...resources.equipment];
    newVault.splice(itemIndex, 1);
    
    // If there was an old item, put it back in vault
    if (oldItem) {
        newVault.push(oldItem);
    }

    // Equip new item
    newEquipment[slot] = item;

    return {
        success: true,
        newResources: { ...resources, equipment: newVault },
        newWorker: {
            ...worker,
            rpg: { ...worker.rpg, equipment: newEquipment }
        },
        message: `装备了 ${def.name}。`
    };
};

export const unequipItem = (
    resources: ResourceState, 
    worker: WorkerData, 
    slot: keyof WorkerEquipment
): { success: boolean; newResources: ResourceState; newWorker: WorkerData; message: string } => {
    
    const item = worker.rpg.equipment[slot];
    if (!item) {
        return { success: false, newResources: resources, newWorker: worker, message: "槽位为空。" };
    }

    // 1. Check Vault Space (Optional, usually vault is unlimited or large, let's assume limit 100 for now)
    if (resources.equipment.length >= 50) {
        return { success: false, newResources: resources, newWorker: worker, message: "装备库已满 (50/50)。" };
    }

    // 2. Move to Vault
    const newVault = [...resources.equipment, item];
    
    // 3. Clear Slot
    const newEquipment = { ...worker.rpg.equipment };
    newEquipment[slot] = null;

    return {
        success: true,
        newResources: { ...resources, equipment: newVault },
        newWorker: {
            ...worker,
            rpg: { ...worker.rpg, equipment: newEquipment }
        },
        message: `卸下了 ${EQUIPMENT_DEFS[item.defId]?.name || "装备"}。`
    };
};
