
import { CellData, CellType, ItemType, ResourceState } from '../../types';
import { ITEMS } from '../../data/items';
import { ToolResult, consumeFromInventory, addToInventory, deductStamina, createEffect } from './utils';

export const handleFeed = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    if (cell.item && ITEMS[cell.item].isAnimal) {
        if (cell.fedToday) return { success: false, newCell, newResources: resources, actionLog: "今天已经喂过了。" };
        
        const feedCost = (ITEMS[cell.item].feedConsumption || 1) * mergeSize;
        const consumeRes = consumeFromInventory(resources, ItemType.FEED, feedCost);
        
        if (consumeRes.success) {
            const newResources = deductStamina(consumeRes.newResources, staminaCost);
            newCell.fedToday = true;
            const effects = [createEffect(cell.id, `❤️`, 'EMOJI')];
            
            // QUEST TRIGGER
            const questEvents = [{ type: 'ACTION', targetId: 'FEED', amount: 1 }] as any;

            return { success: true, newCell, newResources, actionLog: "喂食成功。", effects, questEvents };
        } else {
            return { success: false, newCell, newResources: resources, actionLog: `饲料不足 (需要 ${feedCost})！` };
        }
    }
    return { success: false, newCell, newResources: resources, actionLog: "这里没有动物。" };
};

export const handleInteract = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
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

    if (cell.item && ITEMS[cell.item].isAnimal) {
        if (cell.interactedToday) return { success: false, newCell, newResources: resources, actionLog: "今天已经抚摸过了。" };
        newCell.interactedToday = true;
        newCell.happiness = Math.min(100, (newCell.happiness || 0) + 10);
        effects.push(createEffect(cell.id, `💕`, 'EMOJI'));
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "心情变好了。", effects };
    }
    return { success: false, newCell, newResources: resources };
};
