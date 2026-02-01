
import { CellData, CellType, ItemType, ResourceState, ItemCategory } from '../../types';
import { ITEMS } from '../../data/items';
import { ANIMAL_TAGS } from '../../data/animalTags';
import { ToolResult, consumeFromInventory, addToInventory, deductStamina, createEffect } from './utils';

export const handleFeed = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    if (cell.item && (ITEMS[cell.item].isAnimal || ITEMS[cell.item].category === ItemCategory.ANIMAL)) {
        // Init Trough
        const capacity = cell.troughCapacity || (20 * mergeSize); 
        const current = cell.troughAmount || 0;
        
        if (current >= capacity) {
            return { success: false, newCell, newResources: resources, actionLog: "食槽已经满了。" };
        }
        
        // Calculate needed
        const needed = capacity - current;
        const available = resources.inventory[ItemType.FEED] || 0;
        
        // Fill as much as possible
        const toAdd = Math.min(needed, available);

        if (toAdd <= 0) {
            return { success: false, newCell, newResources: resources, actionLog: `饲料不足！` };
        }

        const consumeRes = consumeFromInventory(resources, ItemType.FEED, toAdd);
        
        if (consumeRes.success) {
            const newResources = deductStamina(consumeRes.newResources, staminaCost);
            newCell.troughAmount = current + toAdd;
            newCell.troughCapacity = capacity;
            
            let extraLog = "";
            const effects = [createEffect(cell.id, `🥣 +${toAdd}`, 'RESOURCE')];

            // Immediate Feed Bonus: If animal is hungry NOW, they eat immediately from the fresh pile
            if (!newCell.fedToday) {
                newCell.fedToday = true;
                newCell.troughAmount = Math.max(0, newCell.troughAmount - 1); // Consume 1 immediately
                
                // Manual feeding bonus (Fresh food happiness)
                newCell.happiness = Math.min(100, (newCell.happiness || 50) + 5);
                effects.push(createEffect(cell.id, `💕 +5`, 'EMOJI'));
                extraLog = " 动物开心地吃到了新鲜饲料。";
            }

            // QUEST TRIGGER
            const questEvents = [{ type: 'ACTION', targetId: 'FEED', amount: 1 }] as any;

            return { 
                success: true, 
                newCell, 
                newResources, 
                actionLog: `食槽已补充 (${toAdd} 单位)。${extraLog}`, 
                effects, 
                questEvents 
            };
        } else {
            return { success: false, newCell, newResources: resources, actionLog: `饲料扣除失败。` };
        }
    }
    return { success: false, newCell, newResources: resources, actionLog: "这里没有动物。" };
};

export const handleInteract = (cell: CellData, resources: ResourceState, staminaCost: number, workerTraits?: string[]): ToolResult => {
    const newCell = { ...cell };
    const effects = [];

    // SPECIAL: Compost Interaction
    if (cell.type === CellType.COMPOST) {
            const cost = 2; // Need 2 Manure to make 1 Fertilizer
            const consumeRes = consumeFromInventory(resources, ItemType.MANURE, cost);
            if (consumeRes.success) {
                const addRes = addToInventory(consumeRes.newResources, ItemType.FERTILIZER, 1);
                if (addRes.success) {
                    const newResources = deductStamina(addRes.newResources, staminaCost);
                    effects.push(createEffect(cell.id, `+1 化肥`));
                    return { success: true, newCell, newResources, actionLog: "堆肥成功：制造了1袋化肥。", effects };
                } else {
                    return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
                }
            } else {
                return { success: false, newCell, newResources: resources, actionLog: "缺少原料：需要2份粪便。" };
            }
    }

    if (cell.item && (ITEMS[cell.item].isAnimal || ITEMS[cell.item].category === ItemCategory.ANIMAL)) {
        if (cell.interactedToday) return { success: false, newCell, newResources: resources, actionLog: "今天已经抚摸过了。" };
        
        const itemDef = ITEMS[cell.item];
        const tags = itemDef.animalTags || [];
        
        let happinessGain = 10;
        tags.forEach(tagId => {
            const def = ANIMAL_TAGS[tagId];
            if (def && def.effects?.interact_happiness) {
                happinessGain = Math.max(happinessGain, def.effects.interact_happiness);
            }
        });

        // --- TRAIT BONUS: TAMER ---
        if (workerTraits && workerTraits.includes('TAMER')) {
            happinessGain = Math.ceil(happinessGain * 1.5); // 50% bonus
        }

        newCell.interactedToday = true;
        newCell.happiness = Math.min(100, (newCell.happiness || 0) + happinessGain);
        effects.push(createEffect(cell.id, `💕 +${happinessGain}`, 'EMOJI'));
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "心情变好了。", effects };
    }
    return { success: false, newCell: cell, newResources: resources };
};

// NEW: Assist Processing (Generic for Kitchen/Smithy/Slaughter)
export const handleAssist = (cell: CellData, resources: ResourceState, staminaCost: number = 5): ToolResult => {
    // Note: Stamina check is handled by caller (toolHandler or UI hook), 
    // but deductStamina will apply the cost provided.
    
    if (!cell.processingData || !cell.processingData.isWorking) {
        return { success: false, newCell: cell, newResources: resources, actionLog: "当前没有进行中的工作。" };
    }

    const newCell = { ...cell };
    const proc = { ...newCell.processingData };
    
    // Manual/Worker assist adds fixed progress
    // TODO: This could scale with worker stats if passed, but currently it's a fixed assist action.
    const WORK_POINTS = 20; 
    proc.currentProgress += WORK_POINTS;
    
    // Check completion
    if (proc.currentProgress >= proc.maxProgress) {
        proc.isWorking = false;
        newCell.productReady = true;
        newCell.productCount = 1;
    }
    
    newCell.processingData = proc;
    
    const newResources = deductStamina(resources, staminaCost);
    const effects = [createEffect(cell.id, `⚡ 加速`, 'EMOJI')];

    const verb = proc.recipeId === 'SLAUGHTER' ? '屠宰' : '制作';
    const log = proc.isWorking ? `协助推进了${verb}进度。` : `${verb}工作已完成！`;

    return {
        success: true,
        newCell,
        newResources,
        actionLog: log,
        effects
    };
};
